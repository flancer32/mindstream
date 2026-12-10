# Product Overview

- Path: `ctx/docs/product/overview.md`
- Template Version: `20260702`
- Changed: `20261207`

## Product Identity

Mindstream is a personal reading and orientation product for publication streams. It aggregates external publications into one shared corpus and helps each user view that corpus through a personal projection shaped by the user's own attention and by aggregated collective attention statistics.

Mindstream is not a social network, not a classical recommender, and not an account-centric publishing platform.

## Product Mission

The product exists to help a reader orient in a publication corpus without forcing editorial control, negative feedback mechanics, or opaque recommendation authority.

Its stable intention is to provide semantic representations and statistical context so that reading choices remain user-driven while still benefiting from shared corpus processing.

## Product Scope

Mindstream is responsible for:

- collecting external publications into a shared corpus;
- accepting operator-supplied publication text with its original source attribution, including publications outside Habr;
- producing semantic representations of those publications as annotations and overviews;
- allowing one browser-bound user context to form a personal feed projection from the corpus;
- using positive attention signals and aggregated statistics as the product basis for that projection.

## Product Areas

The current market-facing form is a source-independent summary reader. Habr discovery and operator-supplied external articles feed the same corpus. Advertising, paid publication placement, and a collective trends destination are possible later directions, not current reader-facing capabilities. They must not be represented by inactive controls or unsupported popularity claims.

- Corpus formation and semantic representation of publications.
- Browser-side user context and profile participation.
- Attention signal capture and aggregated attention statistics.
- Personal feed projection from the shared corpus.

Detailed product meaning is distributed across `domain.md`, `roles.md`, `use-cases.md`, and `glossary.md`. Applied user-facing projections are documented in `experience/`, and fixed MVP limits in `constraints/`.

## Core Lifecycle

The product lifecycle begins with an available corpus of publications and their semantic representations. Every reader can access the shared corpus. On startup the browser restores the local interest profile or initializes it empty; reading actions produce attention signals and a personal feed projection in the browser.

The useful result is not publication ownership or social interaction. The useful result is improved personal orientation in the corpus through a locally formed feed.

## Product Boundaries

### In Scope

- Shared corpus of external publications and their semantic representations.
- Shared corpus access for every reader, independent of profile UUID.
- A browser-local interest profile initialized on startup when absent.
- Positive attention signals as input to personal and aggregated projection logic.
- Browser-local feed formation for one user context in MVP.
- Stable public URLs for processed publications in the shared corpus.
- One browser-local interest threshold for highlighting publications and, after the reader has an active interest profile, optionally hiding and immediately restoring publications below that same threshold.

### Out of Scope

- User registration by email, phone, or identity account.
- Transfer of user profiles between devices.
- Social communication, comments, or user-generated publication content.
- Negative ratings, dislikes, or explicit anti-preference modeling.
- Explanatory recommender logic that claims to decide what the user should read.

## MVP Boundary

The current MVP is intentionally limited to one browser profile context. It validates the personal feed projection model, the profile UUID participation model, and the use of semantic representations instead of full-text personalization.

The MVP does not aim for full multi-device identity, fine-grained personalization theory, or direct processing of full publication text as the product interaction surface.

## Product Invariants

- All users operate against one shared corpus, but each feed is a local personal projection rather than a global system object.
- Corpus access does not require a profile UUID; server-side attention participation requires a registered UUID.
- Attention modeling is positive-only at the product level.
- Semantic work is based on annotations and overviews as canonical compressed representations, not on exposing full-text internals as product objects.

## Documentation Map

- Read `domain.md` to understand the product world, main entities, and domain invariants.
- Read `roles.md` to understand participants, authority, and ownership boundaries.
- Read `use-cases.md` to understand user goals, outcomes, and lifecycle positions.
- Read `glossary.md` to understand stable product terminology.
- Read `experience/` for applied user-facing projections that refine this product meaning.
- Read `constraints/mvp-scope.md` for the mandatory MVP boundary.
