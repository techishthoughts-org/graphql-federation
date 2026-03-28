#!/usr/bin/env bash

set -euo pipefail

PORT="${PORT:-3110}"
HOST="${HOST:-127.0.0.1}"
BASE_URL="http://${HOST}:${PORT}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

if [ ! -d ".next" ]; then
  echo "No .next build artifacts found. Running pnpm build first..."
  pnpm build
fi

cleanup() {
  if [[ -n "${SERVER_PID:-}" ]] && kill -0 "${SERVER_PID}" 2>/dev/null; then
    kill "${SERVER_PID}" || true
    wait "${SERVER_PID}" || true
  fi
}
trap cleanup EXIT

PORT="${PORT}" pnpm start >/tmp/frontend-smoke-start.log 2>&1 &
SERVER_PID=$!

for _ in {1..45}; do
  if curl -sf "${BASE_URL}/" >/dev/null; then
    break
  fi
  sleep 1
done

routes=(
  "/"
  "/products"
  "/products/sample-slug"
  "/cart"
  "/checkout"
  "/orders"
  "/auth/login"
  "/auth/register"
)

echo "Running frontend route smoke checks against ${BASE_URL}..."
for route in "${routes[@]}"; do
  code="$(curl -s -o /dev/null -w "%{http_code}" "${BASE_URL}${route}")"
  if [[ "${code}" != "200" ]]; then
    echo "FAIL ${route} -> HTTP ${code}"
    exit 1
  fi
  echo "PASS ${route} -> HTTP ${code}"
done

echo "All frontend route smoke checks passed."
