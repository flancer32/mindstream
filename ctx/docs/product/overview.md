# Product Overview

- Path: `ctx/docs/product/overview.md`
- Template Version: `20260702`
- Changed: `20261215`

## Product Identity

Mindstream is a personal reading and orientation product for publication streams. It aggregates external publications into one shared corpus and helps each user view that corpus through a personal projection shaped by the user's own attention.

Mindstream is not a social network, not a classical recommender, and not an account-centric publishing platform.

## Product Mission

The product exists to help a reader orient in a publication corpus without forcing editorial control, negative feedback mechanics, or opaque recommendation authority.

Its stable intention is to provide semantic representations and local interest information so that reading choices remain user-driven while still benefiting from shared corpus processing.

## Product Scope

Mindstream is responsible for:

- collecting external publications into a shared corpus;
- accepting operator-supplied publication text with its original source attribution, including publications outside Habr;
- producing semantic representations of those publications as annotations and overviews;
- allowing one browser-bound user context to form a personal feed projection from the corpus;
- using positive attention signals as the basis for the local projection and collecting collective attention statistics separately.

## Product Areas

The current market-facing form is a source-independent summary reader. Habr discovery and operator-supplied external articles feed the same corpus. Collective attention statistics are collected but do not influence the personal feed in the MVP.

- Corpus formation and semantic representation of publications.
- Browser-side user context and profile participation.
- Attention signal capture and aggregated attention statistics.
- Personal feed projection from the shared corpus.

Detailed product meaning is distributed across `domain.md`, `roles.md`, `use-cases.md`, and `glossary.md`. Applied user-facing projections are documented in `experience/`, and fixed MVP limits in `constraints/`.

## Product Boundaries

The binding MVP constraints, including access, registration, participation, retention of local state, personalization and external project links, belong to [mvp-scope.md](constraints/mvp-scope.md). The domain entities and ownership relations belong to [domain.md](domain.md); the reader experience belongs to [experience/](experience/). The product validates personal orientation in a shared corpus using semantic representations rather than full-text personalization.

## Documentation Map

- Read `domain.md` to understand the product world, main entities, and domain invariants.
- Read `roles.md` to understand participants, authority, and ownership boundaries.
- Read `use-cases.md` to understand user goals, outcomes, and lifecycle positions.
- Read `glossary.md` to understand stable product terminology.
- Read `experience/` for applied user-facing projections that refine this product meaning.
- Read `constraints/mvp-scope.md` for the mandatory MVP boundary.
