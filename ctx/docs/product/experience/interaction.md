# Mindstream — Composition Interaction

- Path: `ctx/docs/product/experience/interaction.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

This document defines the permitted user actions in the Mindstream MVP as applied facts of activity and describes them declaratively without scenarios, sequences, or UX mechanics.

## Description Principle

In this document, an action is a fact of user activity with product-level meaning.

The document defines which actions exist without describing how, when, or under what conditions they happen.

## Basic User Actions

The following user actions exist in the Mindstream MVP.

### Feed Orientation

The user scans the publication feed as a personal projection of the available corpus.

Passive feed orientation does not produce an attention signal.

### Interest-Threshold Adjustment

The user may adjust the threshold and independently toggle hiding as defined in [threshold-control.md](attention/threshold-control.md) and [feed-filter-control.md](attention/feed-filter-control.md). These actions do not control scoring, ranking, or the shared corpus.

### Reading The Annotation

The user reads the publication annotation.

This is a form of semantic orientation and does not produce an attention signal.

### Reading The Overview

The user reads the publication overview.

Deliberately opening the overview expresses attention to its semantic content; automatic expansion, including when opening a permalink, does not produce an attention signal.

### Opening The Original Publication

The user opens the original external publication.

This action is a form of explicit attention and reflects movement toward the source material. The reader may open the original without first opening the overview.

### Opening A Publication Permalink

The user may open or share a stable URL for one processed publication. This action addresses the shared publication representation and does not expose or transfer a personal feed projection.

### Opening Project Source Code

The reader may navigate to the public source-code repository of Mindstream.

### Providing Application Feedback

The reader may navigate to the external issue tracker to submit feedback about the application, including defects and suggestions. Feedback is created outside Mindstream. Neither opening project source code nor opening the feedback channel expresses attention to a publication or changes the personal feed or collective attention statistics.

## Attention Actions

Opening the overview and opening the original are independent attention actions. Opening the original after the overview is a stronger combined expression of attention; the overview is not a prerequisite for opening the original.

## Missing Actions

Actions prohibited by `../constraints/mvp-scope.md` are absent, including:

- negative publication ratings;
- controlling algorithms or personalization parameters beyond the unified local interest threshold and hiding toggle;
- manual sorting of the feed;
- explanations of why the feed was formed;
- social interaction;
- content creation or editing.

## Document Boundary

This document does not describe UX sequences or user scenarios, visual mechanics or controls, events, triggers, or system reactions, data recording, storage or processing, or architectural and computational processes.

## Summary

`product/experience/interaction.md` defines the permitted user actions of the Mindstream MVP as a bounded set of applied activity facts, without moving into mechanics, implementation, or architecture.
