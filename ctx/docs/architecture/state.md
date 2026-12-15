# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Template Version: `20260605`
- Changed: `20261215`

## State And Ownership

| Category | Authority |
| --- | --- |
| Durable state | Explicit persisted source records, publication metadata and attention states; only documented writers through storage may commit changes. |
| Temporary state | Transient execution context of ingestion, enrichment or delivery. |
| Derived state | Summaries, embeddings, local interest scores and browser read models; subordinate to authoritative records, reproducible or explainable from them. |

External providers influence derived outputs but never own internal persisted truth. Permalinks address existing projections without creating durable state. Attention records must be explicit, not hidden side effects. Persistence authority stays at storage; new persistent categories or owners require architecture updates and human approval under [constraints](constraints.md).
