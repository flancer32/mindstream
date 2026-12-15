# Product Use Cases

- Path: `ctx/docs/product/use-cases.md`
- Template Version: `20260605`
- Changed: `20261215`

## Purpose

This document defines the major user goals and expected product outcomes of Mindstream at the product level.

## Level Boundary

Defines:

- Major user goals and expected product outcomes.
- Lifecycle position of primary use-case groups.
- Product-level invariants for use-case interpretation.

Does NOT define:

- Browser interaction flows or UI mechanics.
- API routes, storage effects, or implementation workflows.
- Test procedures or code-level execution logic.

## Use Case Groups

### Entry And Orientation

User goal: understand what the product offers and begin exploring a publication corpus.

Participating roles: reader.

Expected product outcome: the user gains access to an appropriate corpus surface and can begin semantic orientation.

Related domain areas: publication corpus, user participation.

Lifecycle position: entry stage.

### Profile Participation

User goal: contribute attention signals to the shared statistical contour.

Participating roles: reader.

Expected product outcome: a user context becomes bound to a profile UUID and is recognized as participating in the collective statistical contour.

Related domain areas: user participation, attention and interest.

Lifecycle position: participation alongside reading the publicly available corpus.

### Semantic Reading

User goal: understand whether a publication is relevant before opening the original source.

Participating roles: reader.

Expected product outcome: the user can read annotation and overview representations to decide whether to continue to the original source, or open the original directly.

Related domain areas: publication corpus, semantic representation.

Lifecycle position: core repeated reading loop.

### Publication Sharing

User goal: give another reader a URL that opens one processed publication.

Participating roles: reader.

Expected product outcome: the recipient can inspect the same publication representation with its overview open, independently of the sender's personal feed projection.

Related domain areas: publication corpus, semantic representation.

Lifecycle position: extension of the semantic reading loop.

### Personal Feed Formation

User goal: receive a more useful local projection of the shared corpus without changing chronological order.

Participating roles: reader, product runtime.

Expected product outcome: the browser context scores publications using the user's local preference state and optionally hides them below the active threshold, preserving chronological order. Collective statistics are not a projection input.

Related domain areas: attention and interest, personal feed projection.

Lifecycle position: recurring value-delivery stage.

### Interest-Threshold Feed Projection

User goal: use one understandable interest level to identify matching publications and optionally hide locally loaded publications below it, while retaining the ability to restore them immediately.

Participating roles: reader, product runtime.

Expected product outcome: highlighting and optional hiding use the same browser-local cutoff; after an interest profile becomes active, the reader can narrow the local feed projection without changing the shared corpus or another reader's availability.

Related domain areas: attention and interest, personal feed projection.

Lifecycle position: recurring reading-orientation stage.

### Corpus Maintenance

User goal: maintain the shared corpus and import prepared external publications.

Participating roles: operator, product runtime.

Expected product outcome: authorized server-side CLI operations maintain the corpus and preserve original source attribution without exposing a reader-facing upload or maintenance interface.

Related domain areas: publication corpus.

## Core Use Cases

- Explore the shared corpus without a profile UUID.
- Register a profile UUID for attention participation.
- Read semantic representations of a publication or open the original source directly.
- Generate positive attention signals through meaningful reading actions.
- Receive a locally formed feed projection of the shared corpus.
- Set one local interest threshold for publication highlighting and optional feed hiding.

## Use Case Format

Each use case in this document is intentionally described only through product goal, participating roles, expected outcome, and domain relation.

Detailed interaction steps belong outside the product level.

## Lifecycle Model

The product lifecycle starts with shared corpus access, proceeds through semantic reading and attention participation, and repeats through attention-driven feed formation.

Semantic reading and attention generation feed an ongoing loop that improves local corpus projection over time.

## Outcome Principles

- A useful product result is the user's improved orientation in the publication corpus.
- A durable product outcome exists when the user context participates through a profile UUID or when shared product statistics are updated from valid participation.
- Temporary reading decisions remain local unless they are expressed as valid attention signals under profiled participation.

## Use Case Invariants

- Shared corpus access must remain available independently of profile UUID.
- Server-side attention participation requires UUID registration.
- The product must remain centered on reading orientation rather than on social or editorial interaction.

## Use Case Documentation Map

No deeper use-case documents are currently defined.
