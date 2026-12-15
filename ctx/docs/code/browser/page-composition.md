# Page Composition

- Path: `ctx/docs/code/browser/page-composition.md`
- Template Version: `20260726`
- Changed: `20261215`

## Purpose

Connects the browser page to its layout regions and widgets.

## Composition Matrix

| Page | Layout | Header | Status | Feed | Sentinel |
| --- | --- | --- | --- | --- | --- |
| Feed Page | Feed Layout | Application header | Feed status feedback | Feed with Publication Cards | Progressive-loading trigger |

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
