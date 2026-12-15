# Mindstream — Constraints Overview

- Path: `ctx/docs/product/constraints/overview.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

Provide a compact entry point to the project-specific constraints branch.

This document summarizes how constraint documents bound the MVP without repeating product meaning, architecture structure, or implementation mechanics.

## Constraint Role

The constraints branch defines hard limits that all downstream documentation and implementation must respect.

These limits are intentionally restrictive and should be read literally.

When a capability, mode, or behavior is not explicitly allowed inside the MVP constraint set, it is treated as outside scope.

## Main Constraint Areas

The active constraint areas for Mindstream are:

- MVP scope remains limited to validating personal projection of a shared publication corpus.
- all readers can access the shared corpus; UUID-based participation is required for server-side attention.
- semantic processing is limited to annotation, overview, and their embeddings.
- attention signals are positive-only and must not create global reactive learning loops.
- UI remains read-oriented; personalization controls are limited to the unified local interest threshold and hiding toggle. Recommendation explanations are absent.

## Dependency Position

This branch is subordinate to product meaning and complementary to architecture and environment.

It may narrow the allowed solution space, but it must not redefine product semantics.

## Navigation

- Read `mvp-scope.md` for the full hard boundary of the MVP.
- Use this overview when you need the compact reminder of what kinds of expansion are currently forbidden.
