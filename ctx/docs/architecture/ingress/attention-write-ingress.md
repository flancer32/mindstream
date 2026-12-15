# Attention Write Ingress

- Path: `ctx/docs/architecture/ingress/attention-write-ingress.md`
- Template Version: `20260619`
- Changed: `20261215`

## Write Boundary

A specialized subset of [HTTP ingress](http-ingress.md), connecting browser attention to server storage. Validate statistical facts and pass valid events to storage; no read access, commands, aggregate/interpretive data, interest-vector requests, scoring or aggregation responsibility. No effects on corpus, read models or reactive recalculation.

Fire-and-forget: no response data is required for subsequent browser logic.

## Valid Events

Every event requires an already [registered anonymous identity](../anonymous-identity/invariants.md). Ingress neither registers nor interprets identity as a subject. No IP or user-agent linkage.

Closed event classes:

- deliberate overview opening;
- original source-link opening;
- combined fact of overview then source-link opening, classified by the same [100-action history rule](../attention/interest-vector.md#contributions) as the local contribution.

The wire event contains identity UUID, publication identifier and event type, without browser time. The server assigns UTC first-recording time; repeated submissions are permitted. [Storage](../attention/storage-invariants.md) enforces one immutable state per identity, publication and type; duplicates do not change statistics. [Attention flow](../data-flow/attention.md) defines directionality; [interest model](../attention/interest-vector.md) defines local semantics.
