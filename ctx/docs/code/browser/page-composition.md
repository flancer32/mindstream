# Page Composition

- Path: `ctx/docs/code/browser/page-composition.md`
- Template Version: `20260726`
- Changed: `20261215`

## Purpose

Defines the browser entry points, layout regions, and widget composition for the single Mindstream reading surface.

## Entry Points

- `/` — progressively loaded feed, without URL transitions.
- `/?publication={positive-integer-id}` — one processed publication, loaded directly through the same static entry document with its Overview disclosure expanded.

No additional browser pages exist in the MVP. Both variants provide the reading and application actions defined by Product. Corpus access is independent of UUID; server-bound attention requires a registered identity. The Mindstream title returns to the feed; About and project links retain their own actions.

## Feed Layout

The single feed layout contains:

- header — application identity, controls, and project links;
- feed — ordered publication cards;
- status — loading, empty, filtered-empty, or failure feedback;
- sentinel — non-visible progressive-loading trigger.

The header precedes the publication sequence. Status feedback follows the loaded publications so failures and recovery stay close to the end of the stream. The sentinel remains after all loaded cards. Hidden cards stay in the feed region for immediate restoration. Adaptive composition follows [product UI](../../product/experience/ui.md).

## Widget Mapping

- Feed → `mindstream-feed`, owning the publication stream and its local interest projection.
- Identity Menu → `mindstream-identity-menu`, exposing profile identity and interest controls.
- Publication Card → internal light DOM of `mindstream-feed`, presenting one publication, its semantic representations, indicator and reading actions; no independent custom-element contract exists.

No additional page-specific widgets exist. Public component contracts are defined in [web-components.md](web-components.md).

## Shared Composition Rules

The `mindstream-feed` element owns the layout. It contains one `mindstream-identity-menu` as a labeled header control and renders publication cards as feed data arrives.

The application header realizes the groups, order, adaptation, and visual constraints in [product UI](../../product/experience/ui.md). The Mindstream title is a native home link to `/`; the Settings control is owned by `mindstream-identity-menu`.

The right group contains two native external links in this order:

- Feedback — `https://github.com/flancer32/mindstream/issues/new`, with a recognizable feedback icon and accessible name `Send feedback`.
- Source code — `https://github.com/flancer32/mindstream`, with a recognizable GitHub icon and accessible name `Source code`.

Both links use `target="_blank"` and `rel="noopener noreferrer"`, expose action hints and visible keyboard focus, and carry no reader identity, publication data, or other application state. They do not invoke attention recording. Visual treatment, touch targets, About content and availability on both views follow the product UI declaration.

Interest threshold changes flow from Identity Menu to Feed. Score calculation and publication visibility never flow back into the menu as a second threshold; the menu reflects only the manual value or automatic mode.

## Publication Card Composition

A publication card renders the metadata, reading body, Overview disclosure and action placements defined in [product UI](../../product/experience/ui.md). Both action locations preserve equivalent native-link targets, accessible names, hover and focus treatment.

## Exceptions

The filtered-empty state adds a local “show all” action to the status region. It disables hiding but does not change the interest threshold or highlighting.
