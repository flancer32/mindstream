# Mindstream — MVP Scope Constraints

- Path: `ctx/docs/product/constraints/mvp-scope.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

This document defines the hard and mandatory constraints of the Mindstream MVP and identifies the allowed and disallowed product properties without interpretation or extension.

Any decision that goes beyond this document is considered out of MVP scope.

## Base MVP Frame

The Mindstream MVP exists to validate the idea of a personal projection of a publication corpus and a user's participation in a shared statistical contour, not to optimize personalization, scaling, or social features.

The MVP implements a strictly limited set of product entities sufficient to demonstrate the core value of the product.

## Corpus Access

Every reader may access the shared publication corpus without a profile UUID. Profile participation does not restrict publication visibility.

The UUID is not an account registration, account, authentication mechanism, or proof of identity and is not tied to personal user data.

## User Context And Profile

Within the MVP, one user context corresponds to one browser profile.

On startup, the browser restores the local interest profile or initializes a zero vector if absent, without requiring a UUID or a server request. A zero vector is inactive until meaningful attention forms an interest profile. Each user context has at most one participation profile identified by a browser UUID. A UUID is registered before attention is sent to the server; registration does not create a server-side interest profile.

Moving a profile across browsers, devices, or user contexts is prohibited in the MVP.

## Data Corpus

The shared corpus is the input to browser-local personal-feed formation. Collective attention statistics are collected separately and do not influence scoring, ordering, highlighting, or visibility in the MVP.

## Semantic Representations And Embeddings

In the MVP, only two semantic representations are produced for publications: annotation and overview.

Generating other semantic projections, additional condensation layers, or publication chunking is prohibited.

Embeddings are generated only for annotations and overviews.

Generating embeddings for full publication text is prohibited in the MVP.

## Attention Signals

The MVP records only positive attention signals from deliberately opening an overview or the original publication. Reading an annotation is not an attention signal. Explicit positive publication marking is outside the MVP.

Negative attention signals, dislikes, and negative ratings are prohibited in the MVP.

Sending attention signals to the server and using them in aggregated attention statistics requires a registered profile UUID.

## Personal Feed

The user feed in the MVP is the result of a local personal projection of the available corpus through the lens of the user's interest profile.

The feed preserves chronological publication order; personalization affects local interest scores, highlighting, and optional hiding, not ordering. The feed is not a global entity, is not stored as an object, and has no canonical representation.

## Personalization And Feedback

The MVP allows local personalization inside the user's browser without global data recalculation. A reader-facing interest-vector reset is outside the MVP.

Global feedback loops, reactive system learning, and real-time recalculation of the corpus, annotations, overviews, embeddings, or aggregated attention statistics are prohibited.

## Interface

The MVP user interface exists only for reading publications, recording attention signals, visualizing the personal feed, presenting a static bilingual description of the application's purpose, and providing external links to the project's source code and application-feedback channel.

Application feedback is submitted outside Mindstream through the public GitHub issue tracker. Mindstream does not collect, store, or submit that feedback, require a GitHub account for reading, or treat visits to project links as publication attention. The links do not transfer the reader's profile, attention, or publication context.

The interface does not provide controls for algorithms, personalization settings, or explanations of why the feed was formed the way it was, except for one browser-local interest threshold used for indicator highlighting and optional hiding of already loaded publications after an interest profile becomes active. A static application-purpose description is available in English and Russian on demand, but it must not explain feed formation. Highlighting and hiding must not use separate threshold values. This narrow control must not rank publications, filter sources, alter server requests, or mutate the corpus.

## Outside MVP Scope

Out of scope for the MVP are account registration, social features, user-to-user interaction, user-generated content, negative ratings, profile transfer across devices, recommendation explainability, payment mechanisms, and any form of global system learning.

The operator maintains the corpus through trusted server-side CLI operations only; no operator-facing browser surface is provided. Normal processing does not regenerate successful semantic representations or embeddings. Explicit operator-authorized maintenance may recover failed processing or regenerate derived artifacts without changing publication identity or introducing reactive feedback loops.

Any change beyond these constraints requires this document to be revised.
