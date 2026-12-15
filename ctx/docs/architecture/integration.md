# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Template Version: `20260605`
- Changed: `20261215`

## Purpose

Describe external integrations and major internal contracts between architectural blocks.

## External Integrations

The architecture depends on several external integration classes:

- source systems that provide publication or content inputs
- LLM services used for summarization or other enrichment
- embedding services or models used for vectorized representations
- browser clients that consume projected read models and submit attention-related signals

This level records the integration classes and boundary roles, not protocol or endpoint inventories.

## Internal Contracts

The trusted engineering ingress accepts a prepared publication from a local operator file. Source attribution and text are validated before an atomic, idempotent insertion into the existing Content Collection. The import does not fetch arbitrary URLs, expose a public upload endpoint, or trigger AI processing. Existing summary and embedding stages remain the only path to feed readiness.

Major internal contracts include:

- ingress-to-processing handoff contracts for admitted work
- processing-to-storage contracts for durable commits
- storage-to-delivery contracts for read-model projection
- publication-permalink read contracts that select one processed publication from the shared corpus
- attention-signal contracts that connect browser-visible behavior to server-side attention processing

Publication presentation and local scoring cross the delivery boundary separately. Feed and permalink projections omit embedding arrays while retaining publication metadata and pagination semantics. A bounded bulk read supplies at most one scoring vector per requested eligible publication, preferring a valid overview vector and falling back to a valid annotation vector. Its stable revision is available without downloading the vector and changes when the effective vector changes; it may also change when the other stored vector changes. Both reads use the same public publication eligibility rules, independent of UUID. Browser scoring remains local and affects highlighting and optional visibility without changing chronological order or ingestion. Collective statistics are not a scoring or delivery input.

Deeper contract details may live in existing architecture subdocuments when necessary.

## Boundary Rules

- new integrations must be explicit here before they appear in implementation
- integration descriptions must stay at architectural boundary level, not code or schema level
- contradictions with product scope must be surfaced instead of normalized silently
