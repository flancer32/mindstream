# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Template Version: `20260605`
- Changed: `20261215`

## Purpose

This document defines the product participants and authority boundaries of Mindstream at the overview level.

## Level Boundary

Defines:

- Role categories participating in the product.
- Product authority and ownership boundaries.
- Role-level invariants for participation and visibility.

Does NOT define:

- Authentication implementation or credential mechanics.
- UI interaction details or browser workflows.
- Source code policies, handlers, or access-control implementation.

## Role Categories

### Reader

Purpose: read the shared corpus through one browser context.

Product authority: may access the shared corpus, form a local interest profile, and participate in collective attention statistics within [MVP scope](constraints/mvp-scope.md).

Owned product areas or objects: local interest profile, local feed projection, participation identity through profile UUID.

Relation to other roles: consumes the shared corpus and may join the collective attention contour.

### Product Runtime

Purpose: maintain the shared corpus, semantic representations, and aggregated attention statistics as product infrastructure.

Product authority: may ingest publications, derive semantic representations, and maintain shared statistical context.

Owned product areas or objects: shared corpus and aggregated product-level semantic assets.

Relation to other roles: serves readers without taking over personal reading decisions.

### Operator

Purpose: maintain the shared corpus through trusted server-side CLI operations, including importing prepared publications and initiating processing and maintenance.

Product authority: may supply external publication text with source attribution and perform authorized corpus maintenance. The operator does not own readers' local interest profiles or reading decisions.

The operator has no dedicated browser interface or public upload endpoint.

## Core Roles

- Reader
- Operator
- Product Runtime

## Authority Principles

- Participation authorization follows [MVP scope](constraints/mvp-scope.md).
- The product runtime owns the shared corpus and shared semantic derivatives.
- The local browser context owns the final visible feed projection for the current user context.
- No role in the product model owns a social moderation or editorial authority over user-to-user interaction because such interaction is out of scope.

## Ownership Boundaries

- Readers do not own the shared corpus or other users' projections.
- The product runtime does not own the user's reading intention; it prepares shared context but does not claim final feed authority.

## Participation Relations

- Readers interact with the product runtime by consuming the shared corpus and emitting attention signals.
- The product runtime collects shared attention statistics under the projection constraints in [MVP scope](constraints/mvp-scope.md).

## Role Invariants

- Shared runtime authority over the corpus must not be confused with authority over an individual user's final reading decision.

## Role Documentation Map

No deeper role documents are currently defined.
