# Feed Hiding Control

- Path: `ctx/docs/product/experience/attention/feed-filter-control.md`
- Template Version: `20260725`
- Changed: `20261215`

## Default And Threshold Semantics

Hiding is enabled by default and persists locally. It has no independent numeric value and does not change highlighting. The Settings panel exposes a checkbox for the same toggle. The displayed percentage, range adjustment, one-percent steps, and automatic reset all belong to the unified interest-threshold control defined in `threshold-control.md`.

One icon-only button in the feed header toggles hiding. It occupies the same place in both states and uses distinct icons for enabled and disabled filtering; its accessible name and hint describe the available action. The existing settings control reflects the same saved state.

When hiding is active, visibility uses the comparison defined by [threshold-control.md](threshold-control.md), including equality at the boundary.

## Profile And Highlighting Relationship

Inactive-profile visibility follows [interest profile](../state.md#interest-profile); hiding never introduces a separate cutoff.

## Filtered Feed State And Pagination

Hidden cards remain available for immediate restoration. When the [filtered-empty state](../state.md#feed-states) is reached (pagination exhausted, required scores resolved and nonempty loaded set entirely hidden), the feed states that no publications meet the current threshold and offers an action to disable hiding. While more pages are available, loading continues one page at a time until a visible card is found or the feed ends.

## Boundary

The filter is a browser-local projection. It does not change order, corpus contents, attention statistics, backend availability, or another browser context.
