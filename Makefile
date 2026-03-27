.PHONY: up down build compose-supergraph logs ps clean seed validate validate-observability

# Start all infrastructure + services
up:
	docker compose up -d

# Start with observability stack
up-full:
	docker compose -f docker-compose.yml -f docker-compose.observability.yml up -d

# Stop everything
down:
	docker compose -f docker-compose.yml -f docker-compose.observability.yml down

# Build all service images
build:
	docker compose build

# Compose the supergraph schema
compose-supergraph:
	cd gateway/router && rover supergraph compose --config supergraph-config.yaml > supergraph.graphql

# View logs for a specific service (usage: make logs SVC=product-catalog)
logs:
	docker compose logs -f $(SVC)

# Show running containers
ps:
	docker compose ps

# Clean volumes and images
clean:
	docker compose -f docker-compose.yml -f docker-compose.observability.yml down -v --rmi local

# Run seed script
seed:
	docker compose exec user node /app/scripts/seed.js

# Health check all services
health:
	@echo "Product Catalog:" && curl -sf http://localhost:4001/health | jq . || echo "DOWN"
	@echo "Order Service:" && curl -sf http://localhost:4002/health | jq . || echo "DOWN"
	@echo "User Service:" && curl -sf http://localhost:4003/health | jq . || echo "DOWN"
	@echo "Inventory Service:" && curl -sf http://localhost:4004/health | jq . || echo "DOWN"
	@echo "Apollo Router:" && curl -sf http://localhost:4000/health | jq . || echo "DOWN"
	@echo "Kong Gateway:" && curl -sf http://localhost:8001/status | jq .server || echo "DOWN"

# Deep validation across services and docs
validate:
	./scripts/deep-validate.sh

# Validate observability configs, wiring, and references
validate-observability:
	./scripts/validate-observability.sh
