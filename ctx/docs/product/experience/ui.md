# Mindstream — Composition UI

- Path: `ctx/docs/product/experience/ui.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

This document defines the visual applied form of the Mindstream MVP: which applied entities are presented to the user and in which stable forms publication reading, semantic deepening, and transition to the original source occur, without describing mechanics, algorithms, architectural flows, or UX implementation.

## Single Interaction Surface

The browser interface uses a mobile-first presentation.

The Mindstream MVP has exactly one visual interaction surface.

There are no separate screens for profile initialization. All interaction forms exist within one unified reading and orientation surface. A bilingual About pop-up is always available on demand and briefly describes the application's purpose without explaining feed formation.

## Feed As The Base Form

The feed is the primary visual form of the product and is presented as a list of publications.

Each publication is shown in the feed with a title, meta information, and visual signs of user attention.

The feed preserves chronological publication order and has no controls for sorting. It provides one interest-threshold control and one narrow local hiding toggle for already loaded publications.

The settings panel contains one numeric interest threshold used by both interest-indicator highlighting and optional local feed hiding. Their shared rule is defined in `ctx/docs/product/experience/attention/threshold-control.md`; hiding behavior is refined in `ctx/docs/product/experience/attention/feed-filter-control.md`.

Buttons use recognizable icons rather than visible text labels and share the same color scheme. Hints may describe their actions, and every button has an accessible name.

## Application Header

The compact, persistent application header is shared by the feed and focused permalink view. It contains three groups:

- Application identity: About followed by the Mindstream title, aligned to the left. About opens the existing bilingual description popup; the title returns to the feed.
- Application controls: Refresh, Filter, and Settings, in that order, centered independently of the widths of the side groups.
- Project links: Feedback followed by Source code, aligned to the right.

When the available width cannot accommodate all three groups on one row, application identity and project links occupy the first row at opposite edges, and application controls occupy a centered second row. All actions remain available without horizontal scrolling.

The functional controls retain their existing button treatment. The project links use recognizable feedback and GitHub icons without button borders, with accessible names and action hints. The links and controls provide touch targets of at least 44 by 44 CSS pixels. Both project links open externally in a new tab.

The header contains no tagline or editorial disclaimer. The bilingual About description retains the caution that AI summaries may omit context and that the original publication remains the reference.

## Forms Of Publication Presence

Each publication provides these visual forms:

1. title and meta information as the base form of feed presence;
2. annotation as a form of semantic orientation;
3. overview as a deeper form opened from the annotation;
4. transition to the original as the applied exit to the external publication.

The publication card header presents source and date as metadata on the left, alongside right-aligned actions for the original publication and the permalink. The same actions remain available in the overview as contextual controls. Opening the permalink presents the same card as the focused reading surface, using the established feed visual language with its overview already open.

Absence of any of these forms is not allowed in the MVP.

The reader may open the original directly from the card without first opening the overview.

## Annotation And Overview

Annotation and overview are presented as readable semantic projections of the publication and do not expose the structure or details of the original text.

The annotation is used for initial orientation. The overview is used for deciding whether to open the original publication.

## Transition To The Original Publication

Opening the original publication is a full applied UI entity.

The fact of transition is counted as a form of user attention and has visual representation in the interface.

## Visualization Of User Attention

The UI visually reflects which publications attracted user attention and which forms that attention took: deliberate opening of the overview and opening the original. Reading the annotation is not an attention signal.

Attention visualization applies only to the current user and does not reveal collective statistics.

The vertical visual element with a percentage value that shows how closely a publication matches user interests is called the **interest indicator** in project documentation.

The interest indicator visualizes results of local publication scoring and is not an independent form of user attention.

Relative color interpretation of the interest indicator is allowed within the current feed page, where green highlights the upper local range of publications with the strongest match to user interests.

The rule for computing that range is defined in `ctx/docs/product/experience/attention/interest-indicator-coloring.md`.

## Empty And Allowed Forms

An empty feed and a very small feed are normal visual forms in the MVP.

Repeated publications in the feed are not allowed and are not treated as a valid form of presentation.

## Absent Forms As Invariants

Visual applied forms prohibited by `../constraints/mvp-scope.md` are absent, including personalization settings, filters and sorting controls beyond the unified interest threshold and narrow local hiding toggle, feed-formation explanations, negative ratings, social elements, and error messages as a separate class of UI entities.

## Document Boundary

This document does not describe feed-formation or interest-profile algorithms, events, triggers, or transitions, architectural contours or data flows, concrete UI components, gestures or controls, or interface implementation technology.

## Summary

`product/experience/ui.md` defines the Mindstream MVP as a single reading surface in which publications are presented through title, annotation, overview, and transition to the original, with visualization of user attention and without recommendation explainability or reactive behavior.
