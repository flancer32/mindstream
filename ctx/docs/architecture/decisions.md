# Architecture Decisions

- Path: `ctx/docs/architecture/decisions.md`
- Template Version: `20261118`
- Changed: `20261215`

- **One-way server pipeline:** reject cyclic reactive ownership between collection, attention and delivery; preserves supervision, authority boundaries and failure analysis.
- **Storage authority:** reject independent durable authority for browser projections or external AI outputs; preserves traceability, reproducibility and ownership.
- **External AI:** LLM and embedding services are environmental integration dependencies, not internal state owners; permits enrichment without transferring authority.
