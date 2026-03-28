# Documentation Index

Comprehensive documentation for the GraphQL Federation E-Commerce Platform.

## Documents

| Document | Description |
|---|---|
| [README-full.md](README-full.md) | Complete project overview, technology stack, services, federation, infrastructure, and setup |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System architecture, request flows, protocol details, observability, and deployment |
| [API-REFERENCE.md](API-REFERENCE.md) | Full API reference: GraphQL queries/mutations, REST endpoints, gRPC services, federation directives |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Development guide: local setup, per-service workflows, debugging, CI, and code conventions |
| [IMPROVEMENT-ROADMAP.md](IMPROVEMENT-ROADMAP.md) | Deep investigation outcomes and prioritized engineering improvements by subsystem |
| [VALIDATION-REPORT-2026-03-27.md](VALIDATION-REPORT-2026-03-27.md) | Latest integrated validation results and environment constraints |

## Quick Links

### Getting Started
- [Quick Start](README-full.md#quick-start)
- [Environment Variables](README-full.md#environment-variables)
- [Make Commands](README-full.md#make-commands)

### Services
- [Product Catalog (Java)](README-full.md#product-catalog-javamicronaut---port-4001)
- [Inventory (Java)](README-full.md#inventory-service-javamicronaut---port-4004--grpc-50051)
- [Order Service (Go)](README-full.md#order-service-gogqlgen---port-4002)
- [User/Auth (TypeScript)](README-full.md#userauth--reviews-typescriptapollo-server---port-4003)
- [Frontend (Next.js)](README-full.md#frontend-nextjs-15---port-3000)

### Architecture
- [Request Flow](ARCHITECTURE.md#request-flow)
- [Federation Query Planning](ARCHITECTURE.md#federation-query-planning)
- [Data Flow Patterns](ARCHITECTURE.md#data-flow-patterns)
- [Observability Architecture](ARCHITECTURE.md#observability-architecture)

### API
- [GraphQL Queries](API-REFERENCE.md#queries)
- [GraphQL Mutations](API-REFERENCE.md#mutations)
- [REST Endpoints](API-REFERENCE.md#rest-endpoints)
- [gRPC API](API-REFERENCE.md#grpc-api)
- [Federation Directives](API-REFERENCE.md#federation-directives)

### Development
- [Local Setup](DEVELOPMENT.md#local-development-workflow)
- [Per-Service Guides](DEVELOPMENT.md#service-specific-development)
- [Debugging](DEVELOPMENT.md#debugging)
- [Common Issues](DEVELOPMENT.md#common-issues)
