# Code Testing — Invariants

- Path: `ctx/docs/code/testing.md`
- Template Version: `20261205`
- Changed: `20261210`

## Purpose

This document defines the rigid engineering invariants for testing the Mindstream code layer.

Tests are treated as a first-class part of the codebase, not as auxiliary artifacts. Violating this document is a defect.

Project checks assess engineering health. Product verification assesses declared
behavior through bounded observations against applicable specifications in the
[Verification Layer](../verification/AGENTS.md). A passing project check alone does
not establish product conformance. Select checks for the changed responsibility
and report their scope, missing prerequisites and remaining coverage; preserve the
specific project requirements below.

Tests exercise product behavior, verification assesses implementation and tests against accepted context, and readiness checks assess a specific operational action. Report each command's actual purpose and evidence limits; operational readiness requirements belong to the Environment level.

Stable publication-addressing behavior must be covered at the backend read-model boundary, the browser transport boundary, and the card presentation boundary, including rejection of an invalid publication identifier, matching header and Overview link actions, and the expanded permalink overview.

This document is not a guide to writing tests and does not define concrete test scenarios.

## Status Of Tests In The Project

Tests belong to the same code layer as production code. For all backend and frontend `.mjs` modules, unit tests are the default norm. Absence of tests is allowed only for entry points and explicitly fixed stable interfaces.

## Namespaces And Test Zones

Tests use the same namespaces as production code: `Mindstream_Back_`, `Mindstream_Web_`, and `Mindstream_Shared_`.

Test-only namespaces such as `Mindstream_Test_*` are not allowed. Tests verify code within the same namespace boundaries in which it is used in production.

## DI And Composition Root In Tests

Each unit test creates its own DI container. The DI container is not reused across tests. All tests run in test mode through `enableTestMode()`.

### Test Composition Root

Tests use a dedicated composition root independent from production. Resolver configuration may be minimal and sufficient for the concrete test. Helper modules must be pure container factories, must not inject unused dependencies, and must not hide DI configuration.

## Imports And Access To Production Code

Executable tests must not statically import production code from `src/` or `web/app/`, must not directly import production modules even for form validation, and must not bypass the DI container when executing production modules.

Static import is allowed only for test helpers, fixtures, snapshot data, and standard Node.js modules from `node:*`. Access to production code is performed only through the DI container via `container.get(...)`.

Read-only artifact checks under `test/artifacts/` may inspect repository files directly without executing production modules. Run them with `npm run test:artifacts` or together with the unit suite using `npm test`.

## Platform API And Side Effects

Real side effects are prohibited in unit tests, including filesystem access, network access, sockets, timers, and background processes. Any access to platform APIs in unit tests must happen only through DI. Mocking platform dependencies is fully allowed.

## Test Types

Focused PostgreSQL integration checks are required for storage lifecycle and critical data flows. They use an isolated disposable database and must not mutate production data. Verify the declared FK actions, including the source delete restriction, propagation of key updates, and deletion of direct dependents of publications and identities. Verify accepted attention types and rejection of invalid direct SQL inserts and updates. Reopen must accept a matching layout and reject missing or divergent FK and CHECK constraints before writes, including changed definitions under the expected names. Check transactional rollback.

Use PostgreSQL with pgvector to verify both native `vector(1536)` columns and the float32 round trip through DEM-RDB. Verify that initialization fails before writes when the vector type is unavailable on the application search path, and that reopen rejects an incompatible vector column. Storage checks verify that duplicate writes preserve the original vectors; scoring-vector checks compare each exposed float32 component with the selected stored vector. Unit tests remain the default for other code; broader test types are not required by default.

Contract checks cover presentation responses without embeddings, unchanged feed ordering and cursors, bulk eligibility and bounded requests, effective overview-first vector selection with valid annotation fallback, and stable revisions available without downloading vectors. Browser fixtures exercise feed and permalink presentation without embeddings. Compare representative serialized response sizes before and after without describing JSON byte counts as network transfer sizes.

## Testing Tools

The normative testing stack is `node:test` and `node:assert/strict`.

Using third-party libraries is allowed only with explicit human approval. Preference is given to standard Node.js tools.

## Logging In Tests

Using the production logger in unit tests is not mandatory. `console.log` may be used for diagnostics. Test logs are not part of the checked contract, are not used for assertions, and are treated only as debug output.

## Idempotency And Isolation

Each test must be idempotent and must not leave traces of execution behind. If a test changes global state such as `process`, `window`, or `document`, it must restore that state in `finally`. Shared state inside a single test file is allowed only if the tests remain logically isolated.

## Web Tests

Frontend code is tested in Node.js. Real browsers and e2e tests are absent in the MVP. Libraries such as `jsdom` and `happy-dom` are not allowed.

DI-managed frontend modules receive manual browser API mocks through `Mindstream_Web_Platform_Browser$`. Web Component definitions are resolved through the test container, then exercised against minimal manual browser globals. Such tests must restore changed globals after execution.

## Document Status

The rules in this document are rigid engineering invariants. Violating any of them is a codebase defect and is not treated as a recommendation, style preference, or technical debt.
