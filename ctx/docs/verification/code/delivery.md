# Publication Delivery Verification

- Path: `ctx/docs/verification/code/delivery.md`
- Changed: `20261215`

Primary declarations: [shared contracts](../../code/shared-contracts.md), [browser application](../../code/browser/browser-app.md); related [Product UI](../../product/experience/ui.md) and [delivery boundary](../../architecture/integration.md).

## Required Observations

- Publication addressing covered at backend read-model, browser transport and card presentation boundaries: reject invalid publication identifiers, equivalent header and Overview link actions, expanded permalink Overview.
- Presentation responses omit embeddings; feed order and cursor semantics unchanged.
- Bulk eligibility and request bounds; only the overview vector is returned, both required embeddings are valid, and stable revisions are available without downloading vectors. Verify ordinary omission of unknown, deleted, expired and normally incomplete IDs in a mixed request; a focused read of such an ID has no eligible publication. Separately test missing or malformed overview and annotation embeddings for claimed-ready publications in feed pages, focused reads and mixed vector requests: each entire affected read fails, with no partial response, silent omission or fallback. Missing or omitted required vectors fail the dependent client operation.
- With both embeddings valid and all other required artifacts valid, independently test missing and invalid annotation, and missing and invalid overview, for a publication in `embedding_done`. The entire affected feed page, focused read and mixed vector request must fail explicitly. Include a healthy eligible neighbor in the page and mixed request to detect partial success; neither omission of the corrupt publication nor return of the healthy subset is permitted.
- Browser fixtures exercise feed and permalink presentation without embeddings.
- Compare representative serialized response sizes before and after relevant representation changes; JSON byte counts are not network transfer sizes.

Observations cover tested contracts and fixtures, not untested browsers or network-transfer performance. Follow [test invariants](../../code/testing.md).
