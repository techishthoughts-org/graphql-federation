# GraphQL Federation E-Commerce Platform

## Project Overview
Production-grade GraphQL Federation 2 e-commerce platform with hybrid protocol architecture (GraphQL + REST + gRPC) across three backend languages.

## Architecture
- **Kong API Gateway** (:8000) — JWT auth, rate limiting, CORS
- **Apollo Router** (:4000) — Federation 2 composition
- **Product Catalog** (Java/Micronaut, :4001) — Products, Categories, Meilisearch
- **Order Service** (Go/gqlgen, :4002) — Orders, Payments via Stripe
- **User/Auth + Reviews** (TypeScript/Apollo Server, :4003) — Users, Auth, Reviews
- **Inventory** (Java/Micronaut, :4004 + gRPC :50051) — Stock management
- **Frontend** (Next.js 15, :3000) — Storefront with Apollo Client

## Quick Start
```bash
cp .env.example .env  # Edit with real values
make up               # Start infrastructure + services
make up-full          # Include observability stack
make health           # Check all services
```

## Key Commands
```bash
make compose-supergraph  # Recompose federated schema
make logs SVC=user       # Tail logs for a service
make seed                # Load demo data
make clean               # Remove all volumes
```

## Development
- Each service is independently buildable via its Dockerfile
- Shared protobuf definitions in proto/
- Observability: Jaeger (:16686), Grafana (:3001), Prometheus (:9090)
- Email testing: Mailpit UI (:8025)
- Object storage: MinIO Console (:9001)
- Search: Meilisearch (:7700)

## Federation Schema
Entity ownership and cross-service references:
- **Product** @key(fields: "id") — owned by Product Catalog, extended by Inventory, Reviews, Orders
- **User** @key(fields: "id") — owned by User/Auth, extended by Orders
- **Order** @key(fields: "id") — owned by Order Service
- **Review** @key(fields: "id") — owned by User/Auth

## Environment Variables
See `.env.example` for all required variables. Never commit `.env` files.
