# Code Verification

- Path: `ctx/docs/verification/code/AGENTS.md`
- Changed: `20261215`

## Purpose

Route verification of storage, vector delivery and local scoring contracts.

## Level Map

- `AGENTS.md` — local verification routing.
- [storage.md](storage.md) — storage lifecycle and PostgreSQL/pgvector contract checks.
- [delivery.md](delivery.md) — publication addressing and vector transport contracts.
- [scoring.md](scoring.md) — local numerical scoring, threshold agreement and cache/failure behavior.

## Level Boundary

These are durable specifications, not evidence or a new source of requirements. Apply [test invariants](../../code/testing.md) and report observation scope and blind spots.
