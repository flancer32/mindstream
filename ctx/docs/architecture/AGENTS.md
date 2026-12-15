# Architecture Documentation

- Path: `ctx/docs/architecture/AGENTS.md`
- Template Version: `20261118`
- Changed: `20261215`

## Purpose

Defines the architecture documentation level.

Documents at this level translate product intent into stable engineering structure, behavior, state ownership, integration boundaries, architectural constraints, durable decisions, and supervision rules.

## Level Map

- `anonymous-identity/` — deeper architecture notes for anonymous identity boundaries and invariants.
- `attention/` — interest-vector model, logical attention storage and its integrity invariants.
- `content-collection/` — deeper architecture notes for content collection boundaries and invariants.
- `data-flow/` — deeper architecture notes for major data-flow projections.
- `ingress/` — deeper architecture notes for ingress boundaries and request-entry contracts.
- `AGENTS.md` — level definition for `ctx/docs/architecture/`.
- `constraints.md` — non-negotiable architecture restrictions and trust boundaries.
- `decisions.md` — current decisions, constraints, and relevant rationale.
- `integration.md` — external integrations and major internal contracts between architectural blocks.
- `overview.md` — architectural axes, contours, system structure, internal flows, and failure boundaries.
- `state.md` — state ownership, sources of truth, derived state, and state-changing authority.

## Architecture Knowledge Model

Read `overview.md` for the system structure and behavior; `state.md`, `integration.md`, `constraints.md`, and `decisions.md` refine authority, integration boundaries, restrictions, and durable decisions. Detailed contracts belong to the relevant domain or flow branch above. Architecture supervision guidance is in [the agent operational context](../../agent/architecture-supervision.md).

## Level Boundary

Defines:

- Major architectural areas, system boundaries, and integration surfaces.
- Internal behavior, state ownership, and authority distribution.
- Durable architectural constraints, decisions, and supervision rules.

Does NOT define:

- Product meaning such as roles, domain entities, or use-case outcomes.
- Deployment procedures, operational workflow routing, or environment-specific runbooks.
- Source-level implementation details such as files, classes, tables, DTOs, or endpoint definitions.

## Relationship To Product

Architecture depends on product documentation and refines it. It is not an independent source of product truth.

The dependency order is:

```text
product
  -> architecture
  -> environment
  -> code
```

Product documentation defines what the product is.

Architecture documentation defines how that product is realized structurally.

Architecture may refine product intent into engineering structure, but must not redefine:

- what the product is;
- who product roles are;
- which domain entities exist;
- which product outcomes matter.

Architecture may add engineering precision, constraints, and internal mechanisms, but must not add new product meaning.

Architecture must not invent new product behavior or silently resolve product contradictions.

If an architectural concept becomes load-bearing for a product capability, invariant, authority boundary, or semantic boundary, that concept must be named in product documentation first.

When product knowledge is missing or contradictory, architecture documents must expose the gap and escalate it instead of creating implicit meaning.

## Authoring Rules

- Keep documents compact enough for one human to supervise directly or with agent assistance.
- Prefer declarative statements over implementation detail.
- Use deeper subdirectories only when the project scale justifies them.
- Respect the dependency order during analysis and change planning.
- Do not introduce new architectural owners, new persistent state, new external integrations, or new system boundaries without corresponding document updates and human approval.

Preserve project-specific nested architecture documentation when it improves maintainability.
