# Mindstream — Content Collection Flows

- Path: `ctx/docs/architecture/data-flow/content-collection.md`
- Template Version: `20260619`
- Changed: `20261215`

## Server-Side Pipeline

`ingestion → content processing → storage` forms the canonical Content Collection exclusively on the server, independently of browser context, identity and attention. No feedback loops; publication is the atomic artifact, not a model of reality.

- Ingestion: server-initiated acquisition from external sources; prepare internal text. Accept or exclude the whole publication.
- Processing: derive semantic representations from prepared text, then embeddings. Normal processing is idempotent and does not regenerate successful artifacts.
- Storage: persist publications, prepared text, annotation, overview and their embeddings as canonical state for all contexts.

Explicit operator-authorized maintenance may recover failed processing or regenerate derived artifacts, preserving publication identity and satisfying normal feed-readiness and vector-revision contracts. It does not initiate reactive flows.

Only server-side formation or authorized maintenance may update the corpus. [Lifecycle and retention](../content-collection/invariants.md) define artifact consistency and removal.
