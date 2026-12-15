# Code Testing — Invariants

- Path: `ctx/docs/code/testing.md`
- Template Version: `20261205`
- Changed: `20261215`

Tests are first-class code artifacts; rules here are rigid engineering invariants, not style preferences or permitted debt. Unit tests are the default for all backend/frontend .mjs modules; exceptions only for entry points and explicitly fixed stable interfaces. Focused PostgreSQL integration checks for storage lifecycle and critical flows are mandatory; broader test types are not required by default.

Project checks assess engineering health, not product conformance. Select checks for the changed responsibility and report scope, missing prerequisites and remaining coverage. Durable observations and interpretation limits: [Verification Layer](../verification/AGENTS.md). Operational readiness is a separate Environment concern.

## Test Composition And Isolation

- Same namespaces as production: `Mindstream_Back_`, `Mindstream_Web_`, `Mindstream_Shared_`; no test-only namespace.
- Independent DI root/container per unit test, `enableTestMode()`; pure helper factories with minimal explicit resolver configuration and no unused dependencies.
- No direct imports or execution of production modules from `src/` or `web/app/` outside DI, even for form validation. Static imports only for test helpers, fixtures, snapshots and standard `node:*` modules. Use `container.get(...)` for production code.
- Read-only artifact checks under `test/artifacts/` may inspect files directly without executing production modules; run `npm run test:artifacts` or `npm test`.
- No real filesystem/network/socket/timer/background side effects in unit tests. Platform dependencies accessed through DI and mocked.
- Idempotent tests leave no traces; restore changed globals (process/window/document etc.) in finally. Shared file-local state only with logical isolation.
- Frontend tests run in Node.js; no real browser/e2e or jsdom/happy-dom in the MVP. Mock browser APIs through `Mindstream_Web_Platform_Browser$`; resolve component definitions via DI and exercise with minimal manual globals, restored after execution.

## Tools And Evidence

Use `node:test` and `node:assert/strict`; third-party tools require human approval. Production logging optional in tests; console diagnostics permitted, not assertions.

Required isolated PostgreSQL/pgvector checks and storage contracts: [storage verification](../verification/code/storage.md). Required feed/permalink and vector transport checks: [delivery verification](../verification/code/delivery.md). Other required checks: [scoring](../verification/code/scoring.md), [attention and identity](../verification/architecture/attention.md), [application header](../verification/product/header.md). Never mutate production data during integration checks.
