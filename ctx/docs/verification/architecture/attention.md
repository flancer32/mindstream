# Attention And Identity Verification

- Path: `ctx/docs/verification/architecture/attention.md`
- Changed: `20261215`

Primary declarations: [interest model](../../architecture/attention/interest-vector.md), [anonymous identity](../../architecture/anonymous-identity/invariants.md), [attention storage](../../architecture/attention/storage-invariants.md). Secondary: [reader actions](../../product/experience/interaction.md).

## Required Observations

- Opening an Overview deliberately contributes attention; automatic expansion (including permalink), passive scrolling, annotation reading and project-link navigation do not. Repeated original openings contribute locally; combined action does not cancel earlier contributions. Verify the last included and first excluded overview in the preceding 100 successful actions and classification after reload; the weight and transmitted statistical type use the same classification.
- With valid local scoring data, local attention works without UUID registration or network access. An unavailable or invalid target vector fails the attention operation without confirmation, interest-vector/history update, statistical submission or automatic replay. With a valid target, commit attention and confirm success; a failure in another required vector stops the subsequent projection without undoing that commit, confirmation or registered-fact eligibility. No partial projection is published.
- Pending, failed or merely queued registration cannot permit server-bound attention. Successful server confirmation permits subsequent statistical submission. Server rejects unregistered UUIDs; local updates do not depend on statistical transmission success.
- Registered, valid primary facts are stored durably. Wire events contain identity, publication and type only, without browser time. The server assigns UTC first-recording time. Duplicate identity/publication/type does not change that timestamp or durable state. Derived aggregates are optional and have no input to corpus processing or personal projection.

Observe browser events and transport calls using controlled fixtures and storage behavior with isolated integration checks. No assertion of production conformance from mocks alone; [storage verification](../code/storage.md) covers physical integrity.
