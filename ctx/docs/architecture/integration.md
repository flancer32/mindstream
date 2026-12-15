# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Template Version: `20260605`
- Changed: `20261215`

## External Integrations

The architecture depends on several external integration classes:

- source systems that provide publication or content inputs
- LLM services used for summarization or other enrichment
- embedding services or models used for vectorized representations
- browser clients that consume projected read models and submit attention-related signals

## Internal Contracts

The trusted engineering ingress accepts a prepared publication from a local operator file. Source attribution and text are validated before an atomic, idempotent insertion into the existing Content Collection. The import does not fetch arbitrary URLs, expose a public upload endpoint, or trigger AI processing. Existing summary and embedding stages remain the only path to feed readiness.

Publication presentation and local scoring cross the delivery boundary separately. Feed and permalink projections omit embedding arrays while retaining publication metadata and pagination semantics. A bounded bulk read supplies at most one scoring vector per requested eligible publication: the overview embedding only. Both embeddings are required and valid; no fallback. Its stable revision is available without downloading the vector and changes when the effective vector changes; it may also change when the other stored vector changes. Both reads use the same public publication eligibility rules, independent of UUID. Unknown, deleted, expired and normally incomplete publications are excluded from presentation and vector reads; a focused read of such an ID has no eligible publication. Determine claimed readiness independently of artifact validity, using the processing lifecycle. If any candidate publication claiming readiness has missing or invalid required artifacts, fail the entire corresponding feed page, focused read or vector bulk request without a partial success response. Do not hide corruption by eligibility filtering. Presentation validates readiness without transmitting vectors; a mixed vector request may omit normally ineligible IDs but must fail in full on detected corrupt ready data. Browser scoring remains local and affects highlighting and optional visibility without changing chronological order or ingestion. Collective statistics are not a scoring or delivery input.

## Boundary Rules

- new integrations must be explicit here before they appear in implementation
