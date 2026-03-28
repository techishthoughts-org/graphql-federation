# Architecture Guide

Detailed architecture documentation for the GraphQL Federation E-Commerce Platform.

## System Overview

This platform demonstrates a microservices architecture using GraphQL Federation 2 as the primary API layer, with hybrid protocol support (GraphQL, REST, gRPC) across three backend languages.

### Design Principles

1. **Domain-Driven Decomposition:** Each service owns a bounded context (products, orders, users, inventory)
2. **Database per Service:** Independent PostgreSQL databases for schema isolation
3. **Protocol Selection by Use Case:** GraphQL for client-facing APIs, gRPC for internal high-performance RPC, REST for third-party integrations
4. **Gateway Separation:** API concerns (auth, rate limiting) in Kong; GraphQL concerns (federation, composition) in Apollo Router
5. **Observability First:** OpenTelemetry instrumentation across all services from day one

## Request Flow

### Client -> Gateway -> Services

```mermaid
flowchart LR
    B[Browser / Frontend] -->|HTTP| K[Kong :8000]
    K -->|/auth/*| U[User Service :4003]
    K -->|/graphql| R[Apollo Router :4000]

    R --> P[Product Catalog :4001]
    R --> O[Order Service :4002]
    R --> U
    R --> I[Inventory :4004]

    P <--> |gRPC :50051| I
    O --> |HTTPS REST| S[Stripe API]

    K -. x-request-id, x-user-* .-> R
    R -. propagated headers .-> P
    R -. propagated headers .-> O
    R -. propagated headers .-> U
    R -. propagated headers .-> I
```

```
1. Browser sends request to Kong (:8000)
   +-- /auth/* routes -> User Service directly (public endpoints)
   +-- /graphql routes -> Apollo Router (:4000)

2. Kong applies:
   - CORS validation
   - Rate limiting (60/min for GraphQL, 20/min for auth)
   - Request ID generation (x-request-id header)
   - JWT validation (if configured, sets x-user-* headers)

3. Apollo Router receives GraphQL operation:
   - Parses and validates against supergraph schema
   - Creates query plan (determines which subgraphs to call)
   - Propagates headers: x-user-id, x-user-role, x-user-email, x-request-id
   - Executes query plan (parallel where possible)
   - Merges results from multiple subgraphs
   - Returns unified response

4. Each subgraph:
   - Reads user context from propagated headers
   - Executes business logic
   - Returns data (including __typename and key fields for entity resolution)
```

### Federation Query Planning

For a cross-service query like:

```graphql
{ products { name inventory { available } reviews { rating } } }
```

The Router creates a query plan:

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Apollo Router
    participant P as Product Catalog
    participant I as Inventory
    participant U as User/Reviews

    C->>R: products { name inventory { available } reviews { rating } }
    R->>P: Fetch Product core fields (id, name)
    P-->>R: Products with ids
    par Inventory extension
      R->>I: Resolve Product(id).inventory
      I-->>R: inventory { available }
    and Reviews extension
      R->>U: Resolve Product(id).reviews
      U-->>R: reviews { rating }
    end
    R-->>C: Merged federated response
```

```
Sequence:
  Fetch(service: products) {
    products { id name }
  }
  Parallel:
    Flatten(path: "products.@") {
      Fetch(service: inventory) {
        Product(id) { inventory { available } }
      }
    }
    Flatten(path: "products.@") {
      Fetch(service: users) {
        Product(id) { reviews { rating } }
      }
    }
```

The Router first fetches products, then in parallel resolves the `inventory` and `reviews` extensions from their respective services.

## Service Architecture

### Product Catalog Service (Java/Micronaut)

```
com.ecommerce.catalog/
+-- Application.java           # Entry point
+-- graphql/
|   +-- GraphQLFactory.java     # Schema wiring with federation
|   +-- ProductDataFetcher.java # Query/Mutation resolvers
|   +-- CategoryDataFetcher.java
+-- domain/
|   +-- Product.java            # JPA entity
|   +-- Category.java           # JPA entity
|   +-- ProductRepository.java  # Micronaut Data JDBC
|   +-- CategoryRepository.java
+-- service/
|   +-- ProductService.java     # Business logic
|   +-- SearchService.java      # Meilisearch integration
|   +-- ImageService.java       # MinIO integration
+-- grpc/
    +-- InventoryGrpcClient.java # gRPC client to Inventory
```

**Key patterns:**
- Uses `GraphQLFactory` to wire federation-jvm with graphql-java
- Entity resolver handles `__resolveReference` for `Product` and `Category`
- gRPC client uses Micronaut's `@GrpcChannel` for connection management
- Flyway runs migrations on startup

### Inventory Service (Java/Micronaut)

```
com.ecommerce.inventory/
+-- Application.java
+-- graphql/
|   +-- GraphQLFactory.java
|   +-- InventoryDataFetcher.java
+-- domain/
|   +-- Inventory.java
|   +-- InventoryRepository.java
+-- service/
|   +-- InventoryService.java
+-- grpc/
    +-- InventoryGrpcService.java  # gRPC server implementation
```

**Key patterns:**
- Dual protocol: GraphQL Federation subgraph + gRPC server
- gRPC server on port 50051, HTTP/GraphQL on port 4004
- Entity resolver extends `Product` with `inventory` field
- Stock reservation uses database transactions for consistency

### Order Service (Go/gqlgen)

```
order-go/
+-- cmd/server/main.go          # Entry point, server setup
+-- graph/
|   +-- schema.graphqls         # GraphQL schema
|   +-- schema.resolvers.go     # Generated resolver stubs (edited)
|   +-- generated.go            # Generated runtime (do not edit)
|   +-- model/models_gen.go     # Generated Go types
+-- internal/
    +-- database/
    |   +-- postgres.go         # pgx connection pool
    |   +-- migrations/         # SQL migration files
    +-- stripe/
        +-- client.go           # Stripe REST API client
```

**Key patterns:**
- gqlgen generates Go code from GraphQL schema
- Federation 2 plugin generates entity resolver boilerplate
- Stripe integration uses stripe-go SDK for PaymentIntents
- pgx/v5 for PostgreSQL with connection pooling
- golang-migrate for schema migrations

### User/Auth Service (TypeScript/Apollo Server)

```
user-ts/src/
+-- index.ts                    # Express + Apollo Server setup
+-- schema/
|   +-- typeDefs.ts             # GraphQL type definitions
|   +-- resolvers.ts            # Query/Mutation resolvers
+-- database/
|   +-- schema.ts               # Drizzle ORM schema
|   +-- migrate.ts              # Schema push script
|   +-- db.ts                   # Connection setup
+-- middleware/
    +-- auth.ts                 # JWT verification
```

**Key patterns:**
- Express.js hosts both REST (`/auth/*`) and GraphQL (`/graphql`) endpoints
- `@apollo/subgraph` provides `buildSubgraphSchema` for federation
- Drizzle ORM with `drizzle-orm/node-postgres` driver
- bcrypt for hashing, jsonwebtoken for JWT
- zod for input validation

## Data Flow Patterns

### Authentication

```mermaid
sequenceDiagram
    participant C as Client
    participant K as Kong
    participant U as User Service
    participant R as Router
    participant S as Subgraph

    C->>K: POST /auth/login
    K->>U: Forward login request
    U-->>C: access + refresh tokens

    C->>K: POST /graphql (Authorization: Bearer ...)
    K->>K: Validate JWT + set x-user-* headers
    K->>R: Forward GraphQL request
    R->>S: Propagate identity headers
    S-->>R: Authorized data
    R-->>C: GraphQL response
```

```
Register:
  Client -> Kong /auth/register -> User Service
  User Service: validate input -> hash credential -> create user -> generate JWT pair -> return

Login:
  Client -> Kong /auth/login -> User Service
  User Service: find user -> verify credential -> generate JWT pair -> return

Authenticated Request:
  Client (Bearer header) -> Kong (validates JWT, sets x-user-* headers)
    -> Router (propagates headers) -> Subgraph (reads x-user-id for authorization)
```

### Order Creation with Payment

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Apollo Router
    participant O as Order Service
    participant St as Stripe
    participant DB as order_db

    C->>R: createOrder mutation
    R->>O: createOrder
    O->>O: Validate items + total
    O->>St: Create PaymentIntent
    St-->>O: paymentIntentId/status
    O->>DB: Insert order (PENDING/CONFIRMED)
    O-->>R: Order payload
    R-->>C: Mutation response
```

```
1. Client sends createOrder mutation
2. Router -> Order Service (Go)
3. Order Service:
   a. Validates items and calculates total
   b. Calls Stripe API to create PaymentIntent
   c. Inserts order record with PENDING status
   d. If payment succeeds: updates to CONFIRMED
   e. Returns order with paymentIntentId
4. (Future: could call Inventory gRPC to reserve stock)
```

### Product Search

```mermaid
flowchart LR
    C[Client] -->|searchProducts| R[Apollo Router]
    R --> P[Product Catalog]
    P --> M[Meilisearch]
    M --> P
    P --> D[(PostgreSQL product_db)]
    D --> P
    P --> R
    R --> C
```

```
1. Client sends searchProducts query
2. Router -> Product Catalog (Java)
3. Product Catalog:
   a. Forwards query to Meilisearch
   b. Meilisearch returns ranked results with hit count
   c. Enriches results from PostgreSQL if needed
   d. Returns SearchResult { products, totalHits, processingTimeMs }
```

## Protocol Details

### Why each protocol/technology is used

| Area | Technology | Why it is used |
|---|---|---|
| Edge/API gateway | Kong | Centralizes auth, CORS, and rate limiting outside business services. |
| Graph orchestration | Apollo Router | Federation-native query planning + subgraph fan-out/merge performance. |
| Client/API contract | GraphQL Federation 2 | Enables distributed ownership of entities with a unified graph. |
| Internal low-latency calls | gRPC + protobuf | Strongly-typed contracts and efficient binary transport for service-to-service calls. |
| 3rd-party payment integration | REST/HTTPS (Stripe) | Uses Stripe’s native API model and SDK support. |
| Data persistence | PostgreSQL (per service DB) | Clear bounded contexts and independent schema evolution. |
| Search | Meilisearch | Fast, typo-tolerant full-text search for product discovery. |
| Object storage | MinIO | S3-compatible storage for product media in local/dev environments. |
| Telemetry pipeline | OpenTelemetry + OTel Collector | Standardized multi-language telemetry ingestion and routing. |
| Traces/Metrics/Logs/Profiles | Tempo/Prometheus/Loki/Pyroscope (+ Grafana) | Correlated observability across all signals in one UI. |

### gRPC (Product Catalog <-> Inventory)

The gRPC connection between services uses:
- **Protocol:** HTTP/2 with protobuf serialization
- **Service definition:** `proto/inventory/v1/inventory.proto`
- **Connection:** Product Catalog uses `@GrpcChannel("inventory")` annotation
- **Port:** 50051 (internal Docker network only)

The gRPC API provides batch operations (`GetInventoryBatch`) for efficient resolution of inventory data across multiple products in a single round trip.

### REST (Order Service -> Stripe)

- **Library:** stripe-go/v82
- **Operations:** CreatePaymentIntent, CapturePayment, Refund
- **Mode:** Test mode (uses `sk_test_*` keys)
- **Error handling:** Stripe errors mapped to GraphQL errors

## Observability Architecture (LGTM+ Stack)

The platform uses the full Grafana LGTM+ stack (Loki, Grafana, Tempo, Meilisearch/Prometheus, Pyroscope) with OTel Collector as the telemetry hub.

### Signal Flow

```mermaid
flowchart TB
    subgraph App["Application Services"]
      A1[Java Services]
      A2[Go Service]
      A3[TypeScript Service]
      A4[Apollo Router]
    end

    App -->|OTLP traces/metrics/logs| OC[OTel Collector]
    App -->|stdout/stderr logs| AL[Grafana Alloy]

    OC -->|traces| T[Tempo]
    OC -->|metrics| P[Prometheus]
    OC -->|logs| L[Loki]
    OC -->|spanmetrics/servicegraph| P

    AL -->|container logs + traceId labels| L
    App -->|profiles (optional)| PY[Pyroscope]

    T --> G[Grafana]
    P --> G
    L --> G
    PY --> G
```

### Observability request-to-debug flow

```mermaid
sequenceDiagram
    participant Client
    participant Kong
    participant Router
    participant Subgraph
    participant OTel as OTel Collector
    participant Tempo
    participant Loki
    participant Prom as Prometheus
    participant Grafana

    Client->>Kong: API request
    Kong->>Router: x-request-id + headers
    Router->>Subgraph: trace context propagated
    Subgraph-->>Router: response + spans/logs/metrics
    Router-->>Client: response

    Router->>OTel: OTLP telemetry
    Subgraph->>OTel: OTLP telemetry
    OTel->>Tempo: traces
    OTel->>Prom: metrics + spanmetrics
    OTel->>Loki: logs (OTLP logs path)
    Grafana->>Tempo: trace query
    Grafana->>Prom: metric query
    Grafana->>Loki: log query
```

### Key Observability Features

- **Spanmetrics connector**: Generates RED metrics (Rate, Errors, Duration) from traces automatically, eliminating manual metric instrumentation
- **Service graph connector**: Builds service topology from trace data for node graph visualization
- **Tail sampling**: Keeps all errors and slow requests (>500ms), samples 25% of healthy traffic to reduce storage
- **Trace-to-logs correlation**: Loki derived fields extract traceId from structured logs, linking to Tempo traces
- **Trace-to-metrics correlation**: Tempo datasource links traces to spanmetrics for contextual metric analysis
- **Trace-to-profiles correlation**: Tempo links to Pyroscope profiles for CPU/memory analysis of slow spans
- **SLO tracking**: Prometheus recording rules compute availability and latency SLIs with 30-day error budget burn
- **Alerting rules**: Service health, SLO breach, federation subgraph errors, infrastructure alerts

### Trace Propagation

Distributed traces flow through the full request path:

1. Kong generates `x-request-id`
2. Apollo Router creates root span, propagates trace context (W3C traceparent) to subgraphs
3. Each subgraph continues the trace with child spans
4. All spans exported to OTel Collector via OTLP gRPC
5. Collector applies tail sampling, generates spanmetrics/servicegraph, forwards to Tempo
6. Tempo stores traces and generates service graph metrics via its metrics generator
7. Grafana provides unified view with TraceQL search, service maps, and cross-signal correlation

## Deployment Architecture (Docker Compose)

### Service Dependencies

```
postgres (healthcheck) <-+-- user (depends_on: postgres, redis)
                         +-- product-catalog (depends_on: postgres, redis, meilisearch)
                         +-- inventory (depends_on: postgres)
                         +-- order (depends_on: postgres, redis)

redis (healthcheck) <----+-- user
                         +-- product-catalog
                         +-- order

meilisearch (healthcheck) <- product-catalog

minio (healthcheck) <--- minio-init (creates buckets)

router (depends_on: user, product-catalog, inventory, order)
kong (depends_on: router)
frontend (depends_on: kong)
```

### Network

All services share the default Docker Compose network (`graphql_federation_default`). Service-to-service communication uses Docker DNS (service names as hostnames).

### Volumes

| Volume | Service | Purpose |
|---|---|---|
| `postgres_data` | PostgreSQL | Database files |
| `redis_data` | Redis | Cache persistence |
| `meili_data` | Meilisearch | Search index |
| `minio_data` | MinIO | Object storage |
| `prometheus_data` | Prometheus | Metrics storage |
| `loki_data` | Loki | Log storage |
| `grafana_data` | Grafana | Dashboard configs |
| `tempo_data` | Tempo | Trace storage |
| `pyroscope_data` | Pyroscope | Profile storage |

## Security Considerations

### Authentication Layer

- JWT signing uses HS256 with configurable keys
- Access JWTs are short-lived (15 min default)
- Refresh JWTs provide extended sessions (7 days)
- Credentials are hashed with bcrypt (cost factor 10+)
- Kong validates JWTs before forwarding to services

### Network Security

- All inter-service communication stays within Docker network
- Only Kong (:8000) and frontend (:3000) are exposed externally
- gRPC port (50051) is internal only
- Service admin ports (4001-4004) exposed for development; should be restricted in production

### Rate Limiting

- GraphQL endpoint: 60 requests/minute per client
- Auth endpoints: 20 requests/minute per client
- Configured in Kong declarative config

### Input Validation

- TypeScript: zod schemas for all user input
- Java: Bean Validation annotations + GraphQL type system
- Go: GraphQL type system + manual validation in resolvers

## Scaling Considerations

For production deployment beyond Docker Compose:

1. **Horizontal scaling:** Each service is stateless and can run multiple replicas behind a load balancer
2. **Database:** Consider connection pooling (PgBouncer) and read replicas
3. **Cache:** Redis can be upgraded to Redis Cluster for higher throughput
4. **Search:** Meilisearch supports multi-node deployment
5. **Router:** Apollo Router is single-threaded per instance but handles high concurrency; scale horizontally
6. **Kong:** Supports clustering with shared database or DB-less mode with declarative config
