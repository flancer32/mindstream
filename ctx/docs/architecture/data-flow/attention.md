# Mindstream — Attention Flows

- Path: `ctx/docs/architecture/data-flow/attention.md`
- Template Version: `20260619`
- Changed: `20261215`

## Browser → Storage

Attention transfer is one-way, write-only statistical observation, not a control flow. It carries publication identifiers, interaction indicators and minimum context for aggregation. Stored facts do not represent order, causality or intent; local signal composition follows the [interest model](../attention/interest-vector.md).

![Attention Signal Data Flows](../../../assets/architecture/mindstream_arch_data_flow_attention.svg)

Without confirmed [registered identity](../anonymous-identity/invariants.md), attention is processed locally and not transmitted. With registered identity, signals may be transferred for statistical aggregation only.

Absence of transmission does not break operation. No influence on corpus, semantic representations, embeddings or feed scoring, order, highlighting and visibility. No feedback loops or global reactive processing.

Local highlighting and hiding consume the same browser-local threshold; neither sends the threshold through this flow nor affects statistics.
