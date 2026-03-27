#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

echo "Running observability validation..."

yaml_files=(
  "docker-compose.observability.yml"
  "observability/otel-collector/otel-collector-config.yaml"
  "observability/tempo/tempo-config.yaml"
  "observability/prometheus/prometheus.yml"
  "observability/prometheus/recording-rules.yml"
  "observability/prometheus/alerting-rules.yml"
  "observability/loki/loki-config.yaml"
  "observability/grafana/provisioning/datasources/datasources.yaml"
  "observability/grafana/provisioning/dashboards/dashboards.yaml"
  "observability/pyroscope/pyroscope-config.yaml"
)

for file in "${yaml_files[@]}"; do
  ruby -e 'require "yaml"; YAML.load_file(ARGV[0])' "${file}" >/dev/null
  echo "✅ YAML parse: ${file}"
done

ruby <<'RUBY'
require "yaml"
require "uri"

root = Dir.pwd
obs_compose = YAML.load_file(File.join(root, "docker-compose.observability.yml"))
base_compose = YAML.load_file(File.join(root, "docker-compose.yml"))
prom = YAML.load_file(File.join(root, "observability/prometheus/prometheus.yml"))
datasources = YAML.load_file(File.join(root, "observability/grafana/provisioning/datasources/datasources.yaml"))
otel = YAML.load_file(File.join(root, "observability/otel-collector/otel-collector-config.yaml"))
tempo = YAML.load_file(File.join(root, "observability/tempo/tempo-config.yaml"))

errors = []

# 1) Volume file references in observability compose must exist
obs_compose.fetch("services", {}).each do |service_name, cfg|
  Array(cfg["volumes"]).each do |vol|
    next unless vol.is_a?(String)
    src = vol.split(":").first
    next unless src&.start_with?("./")

    path = File.join(root, src.sub(%r{^\./}, ""))
    unless File.exist?(path)
      errors << "Missing bind source for service '#{service_name}': #{src}"
    end
  end
end

# 2) Prometheus scrape targets should map to known compose services (except localhost)
known_services = (
  base_compose.fetch("services", {}).keys +
  obs_compose.fetch("services", {}).keys
).uniq

Array(prom["scrape_configs"]).each do |job|
  Array(job["static_configs"]).each do |sc|
    Array(sc["targets"]).each do |target|
      host = target.to_s.split(":").first
      next if host == "localhost" || host == "127.0.0.1"
      next if known_services.include?(host)

      errors << "Prometheus job '#{job["job_name"]}' targets unknown host '#{host}'"
    end
  end
end

# 3) Grafana datasource URLs should point to known services
Array(datasources["datasources"]).each do |ds|
  url = ds["url"].to_s
  next if url.empty?
  begin
    uri = URI.parse(url)
    host = uri.host
  rescue URI::InvalidURIError
    errors << "Datasource '#{ds["name"]}' has invalid URL '#{url}'"
    next
  end

  next if host.nil? || host == "localhost" || host == "127.0.0.1"
  next if known_services.include?(host)

  errors << "Datasource '#{ds["name"]}' references unknown host '#{host}'"
end

# 4) OTel exporter endpoints must resolve to known services when hostname is present
otel_exporters = otel.fetch("exporters", {})
otel_exporters.each do |name, cfg|
  endpoint = cfg.is_a?(Hash) ? cfg["endpoint"] : nil
  next if endpoint.nil? || endpoint.empty?
  host =
    if endpoint.include?("://")
      begin
        URI.parse(endpoint).host
      rescue URI::InvalidURIError
        nil
      end
    else
      endpoint.split(":").first
    end
  if host.nil?
    errors << "OTel exporter '#{name}' has invalid endpoint '#{endpoint}'"
    next
  end
  next if host == "0.0.0.0" || host == "localhost" || host == "127.0.0.1"
  next if known_services.include?(host)

  errors << "OTel exporter '#{name}' references unknown host '#{host}'"
end

# 5) Tempo remote_write must point to known host
remote_write = tempo.dig("metrics_generator", "storage", "remote_write") || []
Array(remote_write).each do |rw|
  url = rw["url"].to_s
  next if url.empty?
  begin
    host = URI.parse(url).host
  rescue URI::InvalidURIError
    errors << "Tempo remote_write has invalid URL '#{url}'"
    next
  end
  next if host.nil? || host == "localhost" || host == "127.0.0.1"
  next if known_services.include?(host)
  errors << "Tempo remote_write references unknown host '#{host}'"
end

if errors.any?
  puts "❌ Observability validation failed:"
  errors.each { |e| puts " - #{e}" }
  exit 1
end

puts "✅ Observability graph/config validation passed."
RUBY
