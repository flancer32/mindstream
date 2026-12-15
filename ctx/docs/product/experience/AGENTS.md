# Composition Documentation

- Path: `ctx/docs/product/experience/AGENTS.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

Defines the nested product documentation branch for applied user-facing experience.

This branch records presentation shape, interaction framing, and user-visible state projections of semantic reading, local feed projection, and positive attention without redefining product meaning or architecture.

## Level Map

- `attention/` — threshold, highlighting, and hiding rules.
- `AGENTS.md` — level definition for `ctx/docs/product/experience/`.
- `interaction.md` — admissible user actions as composition-level facts.
- `state.md` — user-visible experience states, including the interest profile.
- `ui.md` — visual and presentational composition of the user-facing surface.

## Level Boundary

Defines:

- User-facing composition structure and presentation-level distinctions.
- Interaction framing and experience-state projections subordinate to product meaning.
- The local document set for supervising project-specific composition extensions.

Does NOT define:

- Product vocabulary, roles, or semantic entities.
- Architecture boundaries, internal flows, or state authority.
- Implementation details such as components, source files, or CSS/JS mechanics.

## Dependency Position

This branch is a project-specific extension under `ctx/docs/product/`.

It refines product meaning without prescribing implementation; downstream levels must realize its accepted declarations.
