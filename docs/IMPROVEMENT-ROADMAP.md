# Project Improvement Roadmap (Deep Investigation)

Date: 2026-03-27

This document summarizes what should be improved across each major project area after a deep pass over code, docs, and runnable validation checks.

## 1) Gateway & Federation

### Current state
- Kong and Apollo Router are configured in compose and expected to front all subgraphs.
- Supergraph composition is manual via `make compose-supergraph`.

### Improvements needed
1. **Automate supergraph drift detection in CI**
   - Add CI job to run composition and fail if generated supergraph differs.
2. **Contract checks per subgraph**
   - Validate each subgraph schema before router integration.
3. **Auth header contract tests**
   - Add router-level tests ensuring `x-user-id` / `x-user-role` propagation behavior.

## 2) Java Services (Product Catalog + Inventory)

### Current state
- Build config exists and expects Micronaut plugins.
- In this environment, plugin resolution fails during `gradle test`.

### Improvements needed
1. **Add Gradle Wrapper to each Java service**
   - Reduces environment drift and build-tool mismatch issues.
2. **Add JVM service unit + integration tests**
   - GraphQL resolver tests, gRPC contract tests, DB migration verification tests.
3. **Publish deterministic build instructions**
   - Pin Java and Gradle execution path in CI/dev docs and enforce with a preflight check.

## 3) Go Order Service

### Current state
- `go test ./...` currently fails due missing generated GraphQL model package and module/materialization issues in constrained environments.

### Improvements needed
1. **Commit generated GraphQL artifacts or enforce generation in CI**
   - Ensure `go generate ./...` is executed and artifacts are tracked/validated.
2. **Stabilize module reproducibility**
   - Add `go mod verify` and module proxy strategy fallback for locked-down environments.
3. **Add service-level tests**
   - Unit tests for order lifecycle, payment failure paths, auth-required resolvers.

## 4) TypeScript User/Auth/Reviews Service

### Current state
- Build passes.
- Auth implemented over REST + GraphQL mix.

### Improvements needed
1. **Add test suite**
   - Registration/login/refresh token lifecycle tests, review authorization tests.
2. **Rate-limit and abuse controls on auth routes**
   - Protect `/auth/login`, `/auth/register`, `/auth/refresh`.
3. **Schema migration safety**
   - Move from startup `pushSchema()` behavior to explicit migration pipeline in production workflows.

## 5) Frontend (Next.js)

### Current state
- Production build passes.
- Route-level smoke tests now exist via `pnpm smoke:routes`.

### Improvements needed
1. **Add browser E2E tests**
   - Playwright scenarios: register/login, browse product, add to cart, checkout attempt, order history.
2. **Add component-level tests**
   - Critical UI logic tests for cart state, auth context, and Apollo query states.
3. **Resolve Apollo devtools warning noise**
   - Update Apollo client config to modern `devtools.enabled` option where applicable.

## 6) Documentation & Developer Experience

### Current state
- Docs were partially corrected (Gradle usage, Tempo/Grafana updates).
- Validation report exists.

### Improvements needed
1. **Single source of truth for commands**
   - Keep one canonical “verification matrix” and reference it from all docs.
2. **Versioned validation reports**
   - Store timestamped reports for major changes/releases.
3. **Add architecture decision records (ADRs)**
   - Capture rationale for federation boundaries, protocol choices, and observability design.

## 7) Observability & Operability

### Current state
- OTel Collector + Tempo + Prometheus + Grafana + Loki + Pyroscope stack is present.

### Improvements needed
1. **Define SLO dashboards and alerts**
   - Per service latency/error budgets and alert thresholds.
2. **Trace sampling policy**
   - Document and enforce sampling strategy for dev vs prod.
3. **Log schema standardization**
   - Ensure structured, correlated logs include trace/span/service IDs.

## Priority Backlog

### P0 (Immediate)
1. Add Gradle wrappers and lock Java build reproducibility.
2. Fix Go generated artifact workflow so `go test` can run reliably.
3. Add backend integration test harness (Docker compose profile + seeded data + smoke assertions).

### P1 (Near-term)
1. Add Playwright frontend E2E flows.
2. Add auth and review permission tests in user service.
3. Add supergraph composition drift checks in CI.

### P2 (Medium-term)
1. SLO dashboards + alert rules for all services.
2. ADRs and docs governance process.
3. Performance benchmarking (p95/p99 latency under load).
