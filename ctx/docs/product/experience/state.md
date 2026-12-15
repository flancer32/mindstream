# Mindstream — Composition State

- Path: `ctx/docs/product/experience/state.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

This document defines the permitted user-experience states in the Mindstream MVP as stable forms of reading and attention, not as system states, execution stages, or transitions.

## Description Principle

In this document, a state is a normal form of user experience within the product and constraint invariants of the MVP.

Causes, events, transitions, and triggers are not described here.

## Basic Experience States

### Reading The Shared Corpus

The user reads publications from the shared corpus.

State characteristics:

- the reader has a local interest profile in one of the states defined in [Interest Profile](#interest-profile);
- the reader sees the personal projection of the corpus under [MVP scope](../constraints/mvp-scope.md).

This state is valid and self-sufficient.

## Interest Profile

The reader's interest profile has two states: inactive and active. Meaningful attention defined in [interaction.md](interaction.md) can activate it without registration or network access.

The inactive profile leaves all publications visible regardless of the saved hiding toggle; numeric interest indicators are absent. An active profile supplies publication scores for the unified interest threshold defined in [threshold-control.md](attention/threshold-control.md). Personalization preserves chronological publication order.

The profile survives browser restarts; clearing browser storage may remove it. Reader-facing reset is excluded by [MVP scope](../constraints/mvp-scope.md).

The vector lifecycle and attention contribution semantics belong to [the architecture attention model](../../architecture/attention/interest-vector.md); module and cache contracts belong to [the browser application](../../code/browser/browser-app.md).

## Feed States

### Empty Feed

The absence of publications in the feed is a normal user-experience form.

Emptiness is not treated as an error, failure, or temporary state.

### Filtered Feed

When all available feed pages are loaded but locally hidden below the active interest threshold, the reader sees a distinct filtered-empty state with the current shared threshold and may show all loaded publications. This is not an empty backend feed.

### Small Feed

A feed with a very limited number of publications is an allowed experience form.

A small feed does not require explanation and is not considered interface degradation.

## Publication States

A publication may also be present as the single focused item opened by its permalink, with its overview already open. This is a valid reading form and is independent of the reader's local feed filtering.

For each publication, the following user-experience state forms exist in the MVP:

- the publication is present in the feed with title and meta information;
- the annotation has been read;
- the overview has been read;
- the original publication has been opened.

Attention to an overview and the original can coexist without replacing either form; eligible actions belong to [interaction.md](interaction.md).

## User Attention States

Only positive forms of user attention are allowed in the MVP:

- attention recorded at the overview level;
- attention recorded through opening the original.

The eligibility of actions for attention recording is defined in [interaction.md](interaction.md).

Absence of attention to a publication is a normal state.

Negative forms of attention and rating are absent.

## Prohibited And Absent States

States prohibited in `../constraints/mvp-scope.md` are absent, including:

- repeated publication state in the feed;
- error state as a separate user-experience form;
- state of controlling algorithms or personalization parameters other than the unified local interest-threshold control and hiding toggle;
- state of explaining why the feed was formed;
- state of social interaction.

## Document Boundary

This document does not describe transitions between states, causes of states, events, signals and triggers, architectural or computational states, or the visual mechanisms that implement these states.

## Summary

`product/experience/state.md` defines the permitted user-experience states of the Mindstream MVP as stable forms of reading, attention, and presence inside the product, including valid emptiness states and constraints, without moving into mechanics, architecture, or implementation.
