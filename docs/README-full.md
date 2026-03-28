# GraphQL Federation E-Commerce Platform

A production-grade GraphQL Federation 2 e-commerce platform demonstrating hybrid protocol architecture (GraphQL + REST + gRPC) across three backend languages (Java, Go, TypeScript), fronted by Kong API Gateway and Apollo Router, with a Next.js 15 storefront and full observability.

## Architecture

```mermaid
flowchart LR
    B[Browser :3000] --> K[Kong :8000]
    K -->|/auth/*| U[User/Auth :4003]
    K -->|/graphql| R[Router :4000]

    R --> P[Product Catalog :4001]
    R --> O[Order Service :4002]
    R --> U
    R --> I[Inventory :4004]

    P <--> |gRPC :50051| I
    O --> |REST| S[Stripe API]
```

```
Browser (:3000)
    |
    v
+--------------------------------------+
|       Kong API Gateway (:8000)       |
|  JWT auth - Rate limiting - CORS     |
|  Routes:                             |
|    /graphql -> Apollo Router         |
|    /auth/*  -> User Service          |
+------------------+-------------------+
                   |  x-user-id / x-user-role headers
                   v
+--------------------------------------+
|     Apollo Router v2.1.1 (:4000)     |
|  Federation 2.9 supergraph           |
|  Header propagation - OTLP export    |
+---+----------+----------+-----------+
    |          |          |
    v          v          v
+--------+ +--------+ +--------+
|Product | | Order  | |User/   |
|Catalog | |Service | |Auth +  |
|Java    | |Go      | |Reviews |
|:4001   | |:4002   | |TS :4003|
+--+-----+ +--+-----+ +--------+
   |gRPC      |REST
   v          v
+--------+ +--------+
|Invent- | |Stripe  |
|ory Java| |API     |
|:4004   | |(ext)   |
+--------+ +--------+
```

### Protocol Boundaries

| Connection | Protocol |
|---|---|
| Client -> Kong | HTTP/HTTPS |
| Kong -> Apollo Router | HTTP (internal) |
| Router -> Subgraphs | HTTP (GraphQL over POST) |
| Product Catalog -> Inventory | gRPC (protobuf) |
| Order Service -> Stripe | HTTPS REST |
| All services -> OTel Collector | OTLP gRPC |

## Technology Stack

| Component | Technology | Version |
|---|---|---|
| Federation Router | Apollo Router | 2.1.1 |
| Federation Spec | Apollo Federation | 2.9 |
| API Gateway | Kong OSS | 3.9 |
| Java Framework | Micronaut | 4.7.6 |
| Java | OpenJDK | 21 LTS |
| GraphQL Java | graphql-java + federation-jvm | 22.3 + 5.2.0 |
| gRPC | io.grpc | 1.68.2 |
| Go | Go | 1.23 |
| Go GraphQL | gqlgen | 0.17.63 |
| Node.js | Node.js | 22 LTS |
| TypeScript | TypeScript | 5.7 |
| Apollo Server | @apollo/server | 4.11 |
| Frontend | Next.js | 15.1 (App Router) |
| GraphQL Client | Apollo Client | 3.12 |
| CSS | TailwindCSS | 4.0 |
| Database | PostgreSQL | 17 |
| Cache | Redis | 7.4 |
| Search | Meilisearch | 1.12 |
| Object Storage | MinIO | latest |
| Email (dev) | Mailpit | latest |
| Payments | Stripe API | v82 SDK (Go) |
| Tracing | Grafana Tempo | 2.7 |
| Metrics | Prometheus | 3.2 |
| Dashboards | Grafana | 11.5 |
| Logs | Loki | 3.4 |
| Telemetry | OpenTelemetry Collector | 0.115.1 |

### What each technology does in this platform

| Layer | Technology | Responsibility |
|---|---|---|
| Edge security and traffic policy | Kong | CORS, routing, and authentication/rate-limit controls before requests reach the graph layer. |
| Graph composition and orchestration | Apollo Router | Federated query planning, fan-out to subgraphs, and response composition. |
| Service implementation | Micronaut / Go / Node+Apollo | Domain-specific business logic by bounded context. |
| Internal high-throughput RPC | gRPC + protobuf | Efficient catalog/inventory communication for stock reads and updates. |
| Third-party payment | Stripe REST API | External payment intent lifecycle and payment confirmation. |
| Data + caching | PostgreSQL + Redis | Durable domain storage and fast cache/session primitives. |
| Search | Meilisearch | Product search ranking and typo-tolerant query handling. |
| Object storage | MinIO | S3-compatible media storage for catalog assets. |
| Telemetry pipeline | OTel Collector | Receives and routes traces/metrics/logs from all services. |
| Correlated observability UI | Grafana + Tempo + Prometheus + Loki + Pyroscope | Unified debugging across traces, metrics, logs, and profiles. |

## Quick Start

### Prerequisites

- Docker and Docker Compose (8 GB+ RAM recommended for all services)
- [Rover CLI](https://www.apollographql.com/docs/rover/) (for supergraph composition)

### Setup

```bash
# Clone and configure
cd graphql_federation
cp .env.example .env       # Edit with your values

# Start infrastructure + all services
make up

# Or include observability stack (Tempo, Grafana, Prometheus, Loki, Pyroscope)
make up-full

# Verify health
make health
```

### Environment Variables

See `.env.example` for the full list. Key variables to configure:

- `POSTGRES_PASSWORD` - PostgreSQL credential
- `JWT_SECRET` / `JWT_REFRESH_SECRET` - JWT signing keys
- `MEILI_MASTER_KEY` - Meilisearch admin key
- `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` - MinIO credentials
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` - Stripe test-mode keys

All default to `changeme` in the example file. Replace before use.

### Make Commands

```bash
make up                  # Start infrastructure + services
make up-full             # Include observability stack
make down                # Stop everything
make build               # Build all Docker images
make compose-supergraph  # Recompose federated schema with Rover
make logs SVC=user       # Tail logs for a specific service
make ps                  # Show running containers
make seed                # Load demo data
make clean               # Remove all volumes and local images
make health              # Health check all services
```

## Services

### Product Catalog (Java/Micronaut) - Port 4001

Owns `Product` and `Category` entities. Provides full-text search via Meilisearch and product image storage via MinIO. Calls Inventory service over gRPC for stock data.

**GraphQL Schema:**

```graphql
type Product @key(fields: "id") {
  id: ID!
  name: String!
  slug: String!
  description: String
  price: Float!
  currency: String!
  category: Category
  imageUrl: String
  status: String!
  createdAt: String!
}

type Category @key(fields: "id") {
  id: ID!
  name: String!
  slug: String!
  description: String
  products: [Product!]!
}

type Query {
  product(id: ID!): Product
  productBySlug(slug: String!): Product
  products(categoryId: ID, limit: Int, offset: Int): [Product!]!
  categories: [Category!]!
  category(id: ID!): Category
  searchProducts(query: String!, limit: Int): SearchResult!
}
```

**Key dependencies:** Micronaut 4.7.6, graphql-java 22.3, federation-jvm 5.2.0, Meilisearch SDK 0.14.2, MinIO SDK 8.5.14, gRPC client 1.68.2, Flyway migrations.

**Database:** `product_db` (PostgreSQL)

---

### Inventory Service (Java/Micronaut) - Port 4004 + gRPC 50051

Extends `Product` with `inventory` field. Exposes both a GraphQL Federation subgraph and a gRPC server for internal service-to-service communication.

**GraphQL Schema:**

```graphql
type Inventory {
  id: ID!
  productId: String!
  available: Int!
  reserved: Int!
  warehouseLocation: String
  inStock: Boolean!
}

type Product @key(fields: "id") {
  id: ID! @external
  inventory: Inventory
}
```

**gRPC API (proto/inventory/v1/inventory.proto):**

| RPC | Description |
|---|---|
| `GetInventory` | Get stock for a single product |
| `GetInventoryBatch` | Get stock for multiple products |
| `ReserveStock` | Reserve stock for an order |
| `ReleaseStock` | Release previously reserved stock |
| `UpdateStock` | Update stock quantity (admin) |

**Database:** `inventory_db` (PostgreSQL)

---

### Order Service (Go/gqlgen) - Port 4002

Owns `Order`, `OrderItem`, and `Payment` entities. Extends `User` with `orders` field. Integrates with Stripe API for payment processing.

**GraphQL Schema:**

```graphql
type Order @key(fields: "id") {
  id: ID!
  userId: ID!
  user: User!
  items: [OrderItem!]!
  status: OrderStatus!
  totalAmount: Float!
  paymentIntentId: String
  shippingAddress: Address!
  createdAt: String!
  updatedAt: String!
}

enum OrderStatus {
  PENDING | CONFIRMED | PROCESSING | SHIPPED | DELIVERED | CANCELLED
}

type User @key(fields: "id") {
  id: ID! @external
  orders: [Order!]!
}
```

**Key dependencies:** gqlgen 0.17.63 (Federation 2 plugin), pgx/v5, stripe-go/v82, golang-migrate/v4, OpenTelemetry Go SDK.

**Database:** `order_db` (PostgreSQL)

---

### User/Auth + Reviews (TypeScript/Apollo Server) - Port 4003

Owns `User` and `Review` entities. Extends `Product` with `reviews` and `averageRating`. Provides JWT-based authentication via REST endpoints and GraphQL queries.

**REST Endpoints (public, routed through Kong):**

| Endpoint | Method | Description |
|---|---|---|
| `/auth/register` | POST | Create account, returns JWT |
| `/auth/login` | POST | Authenticate, returns JWT |
| `/auth/refresh` | POST | Refresh access JWT |

**GraphQL Schema:**

```graphql
type User @key(fields: "id") {
  id: ID!
  email: String!
  name: String!
  role: String!
  reviews: [Review!]!
  createdAt: String!
}

type Review @key(fields: "id") {
  id: ID!
  user: User!
  productId: String!
  rating: Int!
  title: String!
  body: String!
  createdAt: String!
}

type Product @key(fields: "id") {
  id: ID! @external
  reviews: [Review!]!
  averageRating: Float
}
```

**Key dependencies:** @apollo/server 4.11, @apollo/subgraph 2.9, Drizzle ORM 0.38, bcrypt, jsonwebtoken, zod, nodemailer, OpenTelemetry auto-instrumentation.

**Database:** `user_db` (PostgreSQL)

---

### Frontend (Next.js 15) - Port 3000

Server-rendered storefront using Next.js App Router with Apollo Client for GraphQL data fetching and TailwindCSS 4 for styling.

**Key features:**
- SSR-compatible Apollo Client via `@apollo/experimental-nextjs-app-support`
- JWT authentication with localStorage management
- Product browsing, search, and detail pages
- Shopping cart and checkout flow
- Stripe Elements for payment (test mode)
- User authentication (register/login)
- Order history

**Key dependencies:** Next.js 15.1, React 19, Apollo Client 3.12, TailwindCSS 4.0, Stripe React 3.1.

## Federation

### Entity Ownership

| Entity | Owner Service | Extended By |
|---|---|---|
| `Product` | Product Catalog | Inventory (`inventory`), User/Reviews (`reviews`, `averageRating`), Order (`OrderItem.product`) |
| `User` | User/Auth | Order (`orders`) |
| `Order` | Order Service | - |
| `Review` | User/Auth | - |
| `Category` | Product Catalog | - |
| `Inventory` | Inventory | - |

### Cross-Service Query Resolution

A query like:

```graphql
{
  order(id: "1") {
    items {
      product {
        name
        reviews { rating }
        inventory { available }
      }
    }
  }
}
```

resolves across services:

1. **Router -> Order Service (Go):** Fetch `Order` + `OrderItem` (returns `product: { __typename: "Product", id }`)
2. **Router -> Product Catalog (Java):** Resolve `Product` entities by ID (returns `name`)
3. **Router -> User/Reviews (TS):** Resolve `Product.reviews` extension
4. **Router -> Inventory (Java):** Resolve `Product.inventory` extension
5. **Router:** Merge all results and return to client

### Supergraph Composition

The supergraph is composed using Rover CLI from 4 subgraph schemas defined in `gateway/router/supergraph-config.yaml`:

```yaml
federation_version: =2.9
subgraphs:
  products:
    routing_url: http://product-catalog:4001/graphql
    schema:
      file: ../../services/product-catalog-java/.../schema.graphqls
  inventory:
    routing_url: http://inventory:4004/graphql
    schema:
      file: ../../services/inventory-java/.../schema.graphqls
  orders:
    routing_url: http://order:4002/graphql
    schema:
      file: ../../services/order-go/graph/schema.graphqls
  users:
    routing_url: http://user:4003/graphql
    schema:
      file: ../../services/user-ts/src/schema/schema.graphql
```

Run `make compose-supergraph` to regenerate after schema changes.

## Gateway

### Kong API Gateway (Port 8000)

Declarative configuration (`gateway/kong/kong.yml`). Two route groups:

| Route | Upstream | Plugins |
|---|---|---|
| `/graphql` | Apollo Router (:4000) | CORS, Rate limiting (60/min), Request transformer (x-request-id) |
| `/auth/*` | User Service (:4003) | CORS, Rate limiting (20/min) |

Kong admin API available on port 8001.

### Apollo Router (Port 4000)

Configuration in `gateway/router/router.yaml`:

- **Header propagation:** `x-user-id`, `x-user-role`, `x-user-email`, `x-request-id`
- **CORS:** Allows `http://localhost:3000`
- **Telemetry:** OTLP gRPC export to OTel Collector, Prometheus metrics on `:9090/metrics`
- **Sandbox:** Enabled (Apollo Sandbox IDE at router URL)
- **Subgraph errors:** Included in responses for debugging

## Infrastructure

### Databases

PostgreSQL 17 with 4 isolated databases initialized by `infra/docker/postgres/init-databases.sql`:

| Database | Service | Schema Management |
|---|---|---|
| `product_db` | Product Catalog | Flyway migrations |
| `inventory_db` | Inventory | Flyway migrations |
| `order_db` | Order Service | golang-migrate |
| `user_db` | User/Auth | Drizzle ORM push |

### Supporting Services

| Service | Port(s) | Purpose |
|---|---|---|
| PostgreSQL 17 | 5432 | Primary data store |
| Redis 7.4 | 6379 | Caching, sessions |
| Meilisearch 1.12 | 7700 | Full-text product search |
| MinIO | 9000 (API), 9001 (Console) | Product image storage |
| Mailpit | 1025 (SMTP), 8025 (UI) | Development email trap |

## Observability

Enabled via `docker-compose.observability.yml` overlay:

```bash
make up-full  # Starts with observability
```

### Stack

| Signal | Collection | Backend | UI |
|---|---|---|---|
| Traces | OTel SDK per language -> OTel Collector (OTLP gRPC) | Tempo 2.7 | localhost:3200 (API), Grafana Explore on localhost:3001 |
| Metrics | OTel SDK + Prometheus exporters -> OTel Collector | Prometheus 3.2 | localhost:9090 |
| Logs | Structured JSON to stdout -> Promtail -> Loki 3.4 | Loki | localhost:3001 (Grafana) |
| Dashboards | - | - | Grafana 11.5 localhost:3001 |

### Per-Language Instrumentation

| Language | Library |
|---|---|
| Java (Micronaut) | `micronaut-tracing-opentelemetry-http` + `opentelemetry-exporter-otlp` |
| Go | `go.opentelemetry.io/otel` + `otlptracegrpc` exporter |
| TypeScript | `@opentelemetry/auto-instrumentations-node` + `exporter-trace-otlp-grpc` |
| Apollo Router | Built-in OTLP export via `router.yaml` telemetry config |

### Grafana

- **URL:** localhost:3001
- **Default credentials:** admin / admin
- **Pre-provisioned datasources:** Prometheus, Loki
- **Pre-provisioned dashboard:** Federation Overview (request rates, latencies, error rates per subgraph)

## Project Structure

```
graphql_federation/
+-- README.md
+-- CLAUDE.md
+-- docker-compose.yml
+-- docker-compose.observability.yml
+-- Makefile
+-- .env.example
+-- gateway/
|   +-- kong/
|   |   +-- kong.yml                     # Declarative Kong config
|   +-- router/
|       +-- router.yaml                  # Apollo Router config
|       +-- supergraph.graphql           # Composed schema (generated)
|       +-- supergraph-config.yaml       # Rover composition input
+-- services/
|   +-- product-catalog-java/            # Micronaut + GraphQL + gRPC client
|   |   +-- Dockerfile
|   |   +-- build.gradle.kts
|   |   +-- src/main/java/com/ecommerce/catalog/
|   |       +-- graphql/                 # DataFetchers, SchemaFactory
|   |       +-- domain/                  # JPA entities, repositories
|   |       +-- service/                 # Business logic, Meilisearch, MinIO
|   |       +-- grpc/                    # gRPC client to Inventory
|   +-- inventory-java/                  # Micronaut + GraphQL + gRPC server
|   |   +-- Dockerfile
|   |   +-- build.gradle.kts
|   |   +-- src/main/java/com/ecommerce/inventory/
|   |       +-- graphql/
|   |       +-- domain/
|   |       +-- service/
|   |       +-- grpc/                    # gRPC server implementation
|   +-- order-go/                        # Go + gqlgen + Stripe REST
|   |   +-- Dockerfile
|   |   +-- go.mod, gqlgen.yml
|   |   +-- cmd/server/main.go
|   |   +-- graph/                       # Schema + resolvers
|   |   +-- internal/
|   |       +-- database/
|   |       +-- stripe/                  # REST client
|   +-- user-ts/                         # Apollo Server + @apollo/subgraph
|       +-- Dockerfile
|       +-- package.json
|       +-- src/
|           +-- schema/                  # typeDefs + resolvers
|           +-- database/               # Drizzle ORM + migrations
+-- frontend/                            # Next.js 15 + Apollo Client + Tailwind
|   +-- Dockerfile
|   +-- package.json
|   +-- src/app/                         # App Router pages
|   +-- src/lib/                         # Apollo client, auth context
+-- proto/                               # Shared protobuf definitions
|   +-- inventory/v1/inventory.proto
+-- infra/
|   +-- docker/
|       +-- postgres/init-databases.sql
|       +-- minio/init-buckets.sh
+-- observability/
    +-- otel-collector/otel-collector-config.yaml
    +-- prometheus/prometheus.yml
    +-- grafana/provisioning/
    +-- loki/loki-config.yaml
    +-- promtail/promtail-config.yaml
```

## Authentication Flow

1. **Register/Login:** `POST /auth/register` or `POST /auth/login` (routed via Kong to User Service, no JWT check required)
2. **User Service** validates credentials, issues JWT pair:
   - Access JWT (15 min expiration): contains `sub`, `email`, `role`, `iat`, `exp`
   - Refresh JWT (7 day expiration): returned in response body
3. **Subsequent requests:** `Authorization: Bearer <jwt>` header
4. **Kong** validates JWT signature + expiration, extracts claims, sets `X-User-ID`, `X-User-Role`, `X-User-Email` headers
5. **Apollo Router** propagates these headers to all subgraphs
6. **Each subgraph** reads headers from request context for authorization

## Database Schemas

### User Service (user_db)

```sql
CREATE TYPE user_role AS ENUM ('customer', 'admin');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'customer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id VARCHAR(255) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(500) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Product Catalog (product_db)

Managed by Flyway. Tables: `products`, `categories` with standard e-commerce fields and slugs.

### Inventory (inventory_db)

Managed by Flyway. Table: `inventory` with `product_id`, `available`, `reserved`, `warehouse_location`.

### Order Service (order_db)

Managed by golang-migrate. Tables: `orders`, `order_items` with foreign keys, status enum, and Stripe payment references.

## Development Guide

### Working on a Single Service

Each service can be developed independently:

```bash
# User/Auth (TypeScript)
cd services/user-ts
npm install
npm run dev   # Uses tsx watch for hot reload

# Product Catalog (Java)
cd services/product-catalog-java
gradle run

# Inventory (Java)
cd services/inventory-java
gradle run

# Order Service (Go)
cd services/order-go
go run cmd/server/main.go

# Frontend
cd frontend
npm install
npm run dev   # Next.js with Turbopack
```

### Recomposing the Supergraph

After modifying any subgraph schema:

```bash
make compose-supergraph
# Restart the router to pick up the new schema
docker compose restart router
```

### Adding a New Entity

1. Define the GraphQL type in the owning service's schema file
2. Add `@key(fields: "id")` directive for federation
3. Implement the entity resolver (language-specific)
4. If other services reference it, add `@external` stub types in those schemas
5. Recompose the supergraph with `make compose-supergraph`

### Docker Build Notes

- Java services require significant RAM for Gradle builds (4 GB+ recommended for Docker Desktop)
- Go service uses multi-stage build with `CGO_ENABLED=0` for alpine compatibility
- TypeScript service uses multi-stage Node.js build
- Frontend uses Next.js standalone output mode for minimal container size

## Verification Checklist

### Infrastructure Health

```bash
# All infrastructure services should be healthy
docker compose ps
# Expected: postgres, redis, meilisearch, minio, mailpit all "healthy"
```

### Service Endpoints

```bash
# User Service - register
curl -X POST localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","name":"Test User"}'

# User Service - GraphQL
curl -X POST localhost:4013/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ users { id email name } }"}'

# Federated query through Kong -> Router
curl -X POST localhost:8000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ products { name } }"}'
```

### Observability UIs

- **Tempo API:** localhost:3200 (trace backend)
- **Grafana:** localhost:3001 (dashboards, admin/admin)
- **Prometheus:** localhost:9090 (raw metrics)
- **Mailpit:** localhost:8025 (captured emails)
- **MinIO Console:** localhost:9001

## Key Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Monorepo | Yes | Simpler local dev, shared proto, unified compose |
| Router vs Gateway | Apollo Router (Rust) | 10x faster than JS Gateway, built-in OTLP |
| Kong placement | In front of Router | Offloads auth/rate-limiting from GraphQL layer |
| DB per service | Separate PostgreSQL databases | Domain isolation, independent schemas |
| gRPC (Java internal) | Protobuf | Type-safe, code-generated, binary efficiency |
| Meilisearch over Algolia | Self-hosted | No API key limits, Docker-native, OSS |
| Mailpit over SendGrid | Local SMTP trap | No API key needed for dev |
| Drizzle over Prisma | Lighter TS ORM | Better type inference, SQL-like API |
| TailwindCSS v4 | PostCSS plugin | Native Next.js compatibility via @tailwindcss/postcss |
| Apollo Client SSR | experimental-nextjs-app-support | Required for Next.js App Router streaming |

## License

This project is a reference implementation for educational purposes.
