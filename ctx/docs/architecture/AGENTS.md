# Architecture Documentation

- Path: `ctx/docs/architecture/AGENTS.md`
- Template Version: `20261118`
- Changed: `20261215`

## Purpose

Describe collection, delivery, attention and identity contours and their authority.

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

## Level Boundary

Architecture refines Product without choosing concrete implementation. Read overview for structure/flows, then task-specific declarations. Name load-bearing concepts in Product first; escalate gaps and contradictions. New architectural owners, persistent state, external integrations or boundaries require human approval; see [constraints](constraints.md) and [operational supervision](../../agent/architecture-supervision.md).
