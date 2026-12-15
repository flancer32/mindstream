# Content Collection Invariants

- Path: `ctx/docs/architecture/content-collection/invariants.md`
- Template Version: `20260619`
- Changed: `20261215`

## Boundary

Content Collection is the canonical shared technical set of publications, their annotations, overviews and embeddings; a publication is its atomic artifact. It is the source for read models, not a model of reality.

No identity references, attention signals or statistics, personalized read models, UI state or user contexts. Neither identity nor attention affects its contents or structure. Only [server-side flows](../data-flow/content-collection.md) form and maintain it; no reactive feedback or identity read model.

## Publication Lifecycle

- Creation: ingestion and processing. Expired publications are excluded from discovery and manual import; absent publication dates use first discovery time.
- Change: normal processing preserves successful artifacts. Explicit operator-authorized maintenance may recover failed processing or regenerate artifacts while preserving publication identity, source attribution and attention references. A changed semantic representation invalidates its dependent embedding until regenerated. Feed eligibility requires both complete semantic representations and both valid embeddings. Normal incomplete processing is not corruption. A broken or missing required embedding of a publication whose processing claims readiness is inconsistent data, never substituted by the other. Read outcomes are defined in the [delivery boundary](../integration.md#internal-contracts). Changed vectors are reflected in the [delivery revision contract](../integration.md).
- Removal: at the [retention deadline](../../product/domain.md#publication-corpus), delete the publication and all dependent data (extracted content, summaries, embeddings, publication-specific attention). Preserve sources and anonymous identities; never reassign retired publication IDs or initiate reverse flows.
