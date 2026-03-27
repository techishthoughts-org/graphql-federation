# Development Guide

Practical guide for developing, testing, and debugging the GraphQL Federation E-Commerce Platform.

## Prerequisites

### Required Tools

| Tool | Version | Purpose |
|---|---|---|
| Docker Desktop | 4.x+ | Container orchestration |
| Docker Compose | v2+ | Service composition |
| Node.js | 22 LTS | User service + Frontend development |
| Java JDK | 21 | Product Catalog + Inventory development |
| Gradle | 8.x | Build/run Java services locally |
| Go | 1.23+ | Order Service development |
| Rover CLI | 0.28+ | Supergraph composition |

### Optional Tools

| Tool | Purpose |
|---|---|
| `grpcurl` | Testing gRPC endpoints |
| `jq` | JSON formatting in terminal |
| Postman / Insomnia | GraphQL IDE (alternative to Apollo Sandbox) |

### Docker Desktop Configuration

For building all services (especially Java with Gradle):
- **Memory:** 8 GB minimum recommended
- **CPUs:** 4+ recommended
- **Disk:** 20 GB+ for images

## Local Development Workflow

### 1. Start Infrastructure Only

Run the databases and supporting services without application services:

```bash
# Start just infrastructure
docker compose up -d postgres redis meilisearch minio minio-init mailpit

# Verify all healthy
docker compose ps
```

### 2. Run Services Locally

Run individual services outside Docker for faster iteration. Each service reads configuration from environment variables. Copy values from your `.env` file and set `DATABASE_URL`, `REDIS_URL`, and other required variables per service. See `.env.example` for the full list.

```bash
# Terminal 1: User Service
cd services/user-ts
npm install
# Set DATABASE_URL, REDIS_URL, JWT_SECRET, JWT_REFRESH_SECRET
npm run dev

# Terminal 2: Product Catalog
cd services/product-catalog-java
# Set DATASOURCES_DEFAULT_URL, DATASOURCES_DEFAULT_USERNAME,
# DATASOURCES_DEFAULT_PASSWORD, MEILI_URL, MEILI_MASTER_KEY
gradle run

# Terminal 3: Inventory
cd services/inventory-java
# Set DATASOURCES_DEFAULT_URL, DATASOURCES_DEFAULT_USERNAME,
# DATASOURCES_DEFAULT_PASSWORD
gradle run

# Terminal 4: Order Service
cd services/order-go
# Set DATABASE_URL, REDIS_URL, STRIPE_SECRET_KEY
go run cmd/server/main.go

# Terminal 5: Frontend
cd frontend
# Set NEXT_PUBLIC_GRAPHQL_URL
npm run dev
```

### 3. Run Router and Kong

For full federation testing, start the Router and Kong:

```bash
# Start Router (requires all subgraphs running)
docker compose up -d router kong
```

Or run Router directly with the local supergraph:

```bash
# Download Router binary from apollographql.com/docs/router/
router --config gateway/router/router.yaml \
       --supergraph gateway/router/supergraph.graphql
```

## Service-Specific Development

### TypeScript (User Service)

**Hot reload:** `npm run dev` uses `tsx watch` for automatic restart on file changes.

**Database migrations:**
```bash
# Push schema changes
npm run migrate

# Or directly
npx tsx src/database/migrate.ts
```

**Adding a new resolver:**
1. Add type/query/mutation to `src/schema/typeDefs.ts`
2. Add resolver implementation to `src/schema/resolvers.ts`
3. If it's a federation entity, implement `__resolveReference`

**Testing locally:**
```bash
# GraphQL query
curl -X POST localhost:4003/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ users { id email } }"}'

# Auth endpoint
curl -X POST localhost:4003/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"dev@test.com","name":"Dev User"}'
```

### Java (Product Catalog / Inventory)

**Hot reload:** Use `gradle run --continuous` for continuous build, or configure your IDE's hot swap.

**Database migrations:**
Flyway runs automatically on application startup. Add migration files to:
```
src/main/resources/db/migration/V{N}__{description}.sql
```

**Adding a new DataFetcher:**
1. Add type to `src/main/resources/schema/schema.graphqls`
2. Create or update `DataFetcher` class in `graphql/` package
3. Wire it in `GraphQLFactory.java`

**Building:**
```bash
gradle build             # Compile + test
gradle shadowJar         # Create fat JAR
gradle dockerBuild       # Build Docker image
```

**Testing gRPC (Inventory):**
```bash
# List available services
grpcurl -plaintext localhost:50051 list

# Call GetInventory
grpcurl -plaintext -d '{"product_id":"uuid"}' \
  localhost:50051 inventory.v1.InventoryService/GetInventory
```

### Go (Order Service)

**Code generation:** After modifying `graph/schema.graphqls`:
```bash
go generate ./...
# This runs gqlgen to regenerate resolvers and models
```

**Adding a new resolver:**
1. Edit `graph/schema.graphqls`
2. Run `go generate ./...`
3. Implement the new resolver stubs in `graph/schema.resolvers.go`

**Database migrations:**
Add migration files to `internal/database/migrations/`:
```
{timestamp}_description.up.sql
{timestamp}_description.down.sql
```

**Running tests:**
```bash
go test ./...
go test -race ./...     # With race detector
go test -cover ./...    # With coverage
```

### Frontend (Next.js)

**Development server:** `npm run dev` starts Next.js with Turbopack for fast refresh.

**Apollo Client setup:**
- `src/lib/apollo-client.ts` - Client factory (SSR-compatible)
- `src/lib/apollo-provider.tsx` - React provider wrapper
- `src/lib/auth-context.tsx` - Authentication state management

**Adding a new page:**
1. Create `src/app/your-route/page.tsx` (App Router convention)
2. Use `useQuery` / `useMutation` from Apollo Client for data
3. Import from `@apollo/experimental-nextjs-app-support` for SSR components

**Building for production:**
```bash
npm run build    # Creates .next/standalone
npm run start    # Runs production server
npm run smoke:routes  # Route-level smoke checks across core pages
```

**TailwindCSS v4 notes:**
- Uses `@tailwindcss/postcss` plugin (not Vite plugin)
- Configuration via `postcss.config.mjs`
- Global styles in `src/app/globals.css` with `@import "tailwindcss"`

## Federation Development

### Modifying a Subgraph Schema

1. Edit the schema file for the target service
2. Test the service individually to verify schema validity
3. Recompose the supergraph:
   ```bash
   make compose-supergraph
   ```
4. Restart the Router:
   ```bash
   docker compose restart router
   ```

### Adding a New Subgraph

1. Create the service with Federation 2 support
2. Add entry to `gateway/router/supergraph-config.yaml`:
   ```yaml
   new-service:
     routing_url: http://new-service:PORT/graphql
     schema:
       file: ../../services/new-service/schema.graphqls
   ```
3. Add service to `docker-compose.yml`
4. Add as dependency of `router` in compose
5. Recompose: `make compose-supergraph`

### Testing Federation Queries

Use Apollo Sandbox (available at `localhost:4000` when Router is running with sandbox enabled) to explore the full supergraph schema and test cross-service queries.

## Debugging

### Viewing Logs

```bash
# All services
docker compose logs -f

# Specific service
make logs SVC=user
make logs SVC=product-catalog
make logs SVC=order
make logs SVC=inventory
make logs SVC=router
make logs SVC=kong
```

### Distributed Tracing

With the observability stack running (`make up-full`):

1. Open Grafana at `localhost:3001`
2. Go to **Explore** and select the **Tempo** datasource
3. Search traces by service name, span name, or TraceQL
4. Open a trace to inspect the full request path across services

### Common Issues

**Port conflicts:**
If a port is already in use, modify the port mapping in `docker-compose.yml`. The User Service default host port was changed from 4003 to 4013 due to a known conflict.

**Java builds failing in Docker:**
Increase Docker Desktop memory to 8 GB+. Gradle builds are memory-intensive.

**Apollo Client SSR errors:**
Must use `ApolloClient` and `InMemoryCache` from `@apollo/experimental-nextjs-app-support`, not from `@apollo/client` directly. See `frontend/src/lib/apollo-client.ts`.

**TailwindCSS not loading:**
Ensure `postcss.config.mjs` exists with the `@tailwindcss/postcss` plugin. TailwindCSS v4 with Next.js requires the PostCSS plugin, not the Vite plugin.

**Federation composition errors:**
Run `rover supergraph compose` manually to see detailed errors:
```bash
cd gateway/router
rover supergraph compose --config supergraph-config.yaml
```

**Database connection issues:**
Verify the database was created by checking `init-databases.sql` ran:
```bash
docker compose exec postgres psql -U postgres -l
```

### Inspecting the Supergraph

View the composed supergraph schema:
```bash
cat gateway/router/supergraph.graphql
```

Query the Router's schema introspection:
```bash
curl -X POST localhost:4000 \
  -H "Content-Type: application/json" \
  -d '{"query":"{ __schema { types { name } } }"}'
```

## Code Style and Conventions

### TypeScript
- ES modules (`"type": "module"`)
- Strict TypeScript (`strict: true`)
- zod for runtime validation
- Async/await throughout

### Java
- Java 21 with records where appropriate
- Micronaut annotations for DI
- Flyway for all schema changes
- Package by layer within domain (graphql/, domain/, service/)

### Go
- Standard project layout (cmd/, internal/, graph/)
- Generated code in graph/ (gqlgen)
- Manual code in internal/
- Table-driven tests

### GraphQL Schemas
- Federation v2.9 directives
- `@key(fields: "id")` on all entities
- `@external` for stub types referencing other services
- Consistent naming: PascalCase types, camelCase fields

## Continuous Integration

### Build Verification

```bash
# Build all Docker images
make build

# Run health checks
make health

# Test federation composition
make compose-supergraph

# Validate observability wiring and config integrity
make validate-observability
```

### Per-Service CI

```bash
# TypeScript
cd services/user-ts && npm run build

# Java
cd services/product-catalog-java && gradle build
cd services/inventory-java && gradle build

# Go
cd services/order-go && go build ./... && go test ./...

# Frontend
cd frontend && pnpm build
```
