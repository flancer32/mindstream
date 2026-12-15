# Publication Delivery Verification

- Path: `ctx/docs/verification/code/delivery.md`
- Changed: `20261215`

Primary declarations: [shared contracts](../../code/shared-contracts.md), [browser application](../../code/browser/browser-app.md); related [Product UI](../../product/experience/ui.md) and [delivery boundary](../../architecture/integration.md).

## Required Observations

- Publication addressing covered at backend read-model, browser transport and card presentation boundaries: reject invalid publication identifiers, equivalent header and Overview link actions, expanded permalink Overview.
- Presentation responses omit embeddings; feed order and cursor semantics unchanged.
- Bulk eligibility and request bounds; only the overview vector is returned, both required embeddings are valid, invalid data fails explicitly without annotation fallback, and stable revisions are available without downloading vectors. Missing or omitted required vectors fail the dependent client operation.
- Browser fixtures exercise feed and permalink presentation without embeddings.
- Compare representative serialized response sizes before and after relevant representation changes; JSON byte counts are not network transfer sizes.

Observations cover tested contracts and fixtures, not untested browsers or network-transfer performance. Follow [test invariants](../../code/testing.md).
