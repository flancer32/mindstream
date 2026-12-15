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

The header composition follows `ctx/docs/product/experience/ui.md` and the Feed Layout region rules. The About icon sits at the left edge of the header, immediately before the product title. The title is a home link to `/`. The center group contains Refresh, Filter, and the Settings control owned by `mindstream-identity-menu`, in that order.

The right group contains two native external links in this order:

- Feedback — `https://github.com/flancer32/mindstream/issues/new`, with a recognizable feedback icon and accessible name `Send feedback`.
- Source code — `https://github.com/flancer32/mindstream`, with a recognizable GitHub icon and accessible name `Source code`.

Both links use `target="_blank"` and `rel="noopener noreferrer"`, expose action hints and visible keyboard focus, and carry no reader identity, publication data, or other application state. They do not invoke attention recording. The links are visually distinct from the bordered functional buttons and preserve the touch-target requirement. The entire header remains available on the paginated feed and a focused permalink view. The bilingual About dialog retains its existing caution about AI summaries; no separate editorial note is rendered in the header.

Interest threshold changes flow from Identity Menu to Feed. Score calculation and publication visibility never flow back into the menu as a second threshold; the menu reflects only the manual value or automatic mode.

## Publication Card Composition

A publication card has a header, a reading body, and an Overview disclosure. The header places source and date metadata on the left and action buttons on the right.

The original-publication and permalink actions appear both in the header for rapid access and in the action row within an open Overview for contextual access. Both locations preserve accessible action controls, accessible names, hover and focus treatment, and target behavior. Moving an action to the header must not remove its contextual counterpart from the Overview action row.

## Exceptions

The filtered-empty state adds a local “show all” action to the status region. It disables hiding but does not change the interest threshold or highlighting.
