# Attention Storage Invariants

- Path: `ctx/docs/architecture/attention/storage-invariants.md`
- Template Version: `20260619`
- Changed: `20261215`

## Logical Storage Model

Storage must record accepted primary attention facts as durable, deduplicated states; no domain interpretation, reactive processing or identity read models.

The relational model contains only:

- Anonymous Identity: generated internal key, required unique browser-generated UUID, required UTC registration time.
- Publication Reference: required identifier of an existing Content Collection publication.
- Attention State: required internal identity and publication references, required type and UTC first-recording time. Types follow [attention write ingress](../ingress/attention-write-ingress.md).

No auxiliary profiles, sessions, counters or aggregates in the primary contour. Storage assigns internal keys, not UUIDs; resolve the registered UUID before storing attention. Identity may exist without events. A non-existent identity or publication reference is invalid.

## Integrity And Deduplication

An Attention State is the fact that attention of a given type has been expressed for an identity/publication pair, not a historical event. The unique key is (identity, publication, type). No repetition history. Duplicate submissions are allowed but leave rows, first-recording timestamp and derived state unchanged. Storage, not ingress, enforces uniqueness and idempotency.

Deletion of a publication or anonymous identity cascades to its attention states. No dangling references. Identity removal is complete and irreversible, without tombstones or traces.

## Retention And Derived Data

TTL cleanup of eventless identities and deletion of attention older than a configured period (e.g. one year) are allowed, including manual execution; neither is required at runtime. Aggregated statistics may survive cleanup of primary states.

Derived aggregates are optional and distinct from mandatory primary attention-state storage. Separately authorized aggregates, derived tables or materialized views must preserve primary-state ontology, existence, uniqueness and cascade rules, and must not introduce identity read models in the write-ingress contour.

Physical schema: [schema.md](../../code/storage/schema.md). Database platform: [runtime.md](../../environment/runtime.md). Identity lifecycle: [anonymous identity](../anonymous-identity/invariants.md).
