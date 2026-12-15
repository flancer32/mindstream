# Shared Transport Contracts

- Path: `ctx/docs/code/shared-contracts.md`
- Template Version: `20260727`
- Changed: `20261215`

## Purpose

Defines the code-level contract boundary shared by the Node.js backend and browser application.

## Ownership

`Mindstream_Shared_` contains only platform-neutral DTO creators, normalizers, validators, and pure calculations. It has no dependency on HTTP, DOM, browser storage, Node.js modules, logging, database access, clocks, or random generators.

`Mindstream_Back_` owns HTTP request decoding, database orchestration, and response delivery. `Mindstream_Web_` owns browser transport, persistence, DOM, and rendering. Both platform zones pass transport data through the same `Shared` contract services.

## Current Contract Catalogue

- `Mindstream_Shared_Api_Feed` creates a validated presentation response with sources, publication metadata, title, date, annotation, overview, links, an opaque `scoringVectorRevision` string, and pagination cursor; the same response shape represents a single processed publication selected by a permalink. Neither response contains embedding arrays.
- The shared scoring-vector contract validates requests of at most 50 publication IDs and a bulk response with `items` of `{publicationId, revision, vector}` for requested eligible publications with an available valid vector. The scoring vector is exclusively the overview embedding. Both stored embeddings must satisfy the required vector contract. Apply the [delivery boundary](../architecture/integration.md#internal-contracts) to both presentation and bulk vector reads: omit unknown, expired, deleted and normally incomplete IDs, but fail the entire read on a candidate claiming readiness with missing or invalid artifacts; no partial response and no annotation fallback. A client requiring an omitted vector fails its dependent operation. The server computes the revision as a stable digest of both stored vectors; it changes when either vector changes, even when the effective selection remains the same.
- `Mindstream_Shared_Api_Identity` creates an anonymous identity-registration DTO.
- `Mindstream_Shared_Api_Attention` creates and validates attention-signal DTOs with identity UUID, publication identifier and event type, including the browser-event to persisted-event mapping. The combined type follows the [local history classification](../architecture/attention/interest-vector.md#contributions). There is no browser occurrence-time field; UTC first-recording time is server-owned.

Contract DTOs are immutable after creation. Invalid external data must be rejected at the boundary before it enters a platform-specific service.

Feed ordering and cursor behavior apply unchanged. The separate scoring read enforces the same public publication eligibility and never returns vectors for IDs outside it. Server and browser contract changes must be delivered together.

## Evolution Rules

- A field that crosses the browser/backend boundary must be added to a `Shared` contract before either platform consumes it.
- Backward-compatible optional fields may be introduced only with validation in the `Shared` contract and tests for absent and present values.
- HTTP route names, status codes, SQL schemas, Web Components, and browser storage keys do not belong to `Shared`.
- Every `Shared` contract must have direct unit tests and must be resolvable from both configured DI roots.
