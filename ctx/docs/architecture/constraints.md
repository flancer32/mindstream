# Architecture Constraints

- Path: `ctx/docs/architecture/constraints.md`
- Template Version: `20260702`
- Changed: `20261215`

- Server processing is predominantly one-directional, not a cyclic reactive mesh.
- Explicit durable storage authority; derived artifacts remain subordinate to persisted truth. External providers do not own internal durable state.
- Keep ingress, processing, storage and delivery authority bounded.
- Local attention affects local scoring and separate collective statistics; collective statistics do not affect corpus or feed formation.
- Architecture refines, not redefines, Product.

New architectural owners, persistent state, external integrations or major system boundaries require human approval.
