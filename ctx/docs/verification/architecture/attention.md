# Attention And Identity Verification

- Path: `ctx/docs/verification/architecture/attention.md`
- Changed: `20261215`

Primary declarations: [interest model](../../architecture/attention/interest-vector.md), [anonymous identity](../../architecture/anonymous-identity/invariants.md), [attention storage](../../architecture/attention/storage-invariants.md). Secondary: [reader actions](../../product/experience/interaction.md).

## Required Observations

- Opening an Overview deliberately contributes attention; automatic expansion (including permalink), passive scrolling, annotation reading and project-link navigation do not. Repeated original openings contribute locally; combined action does not cancel earlier contributions.
- With valid local scoring data, local attention works without UUID registration or network access. Required unavailable vectors fail the attention operation without success confirmation, interest-vector update, statistical submission or automatic replay.
- Pending, failed or merely queued registration cannot permit server-bound attention. Successful server confirmation permits subsequent statistical submission. Server rejects unregistered UUIDs; local updates do not depend on statistical transmission success.
- Registered, valid primary facts are stored durably. Duplicate identity/publication/type does not change timestamp or durable state. Derived aggregates are optional and have no input to corpus processing or personal projection.

Observe browser events and transport calls using controlled fixtures and storage behavior with isolated integration checks. No assertion of production conformance from mocks alone; [storage verification](../code/storage.md) covers physical integrity.
