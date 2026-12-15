# Mindstream — Composition UI

- Path: `ctx/docs/product/experience/ui.md`
- Template Version: `20260619`
- Changed: `20261215`

## Single Interaction Surface

Mobile-first reading and orientation interface, with no separate profile-initialization screen. The feed is a chronologically ordered publication list with titles, metadata and local attention indicators; no sorting controls. The [unified threshold](attention/threshold-control.md) and [hiding toggle](attention/feed-filter-control.md) are the only personalization controls.

Buttons use recognizable icons, a common color scheme and accessible names; hints may describe their actions.

## Application Header

The compact persistent header is shared by the feed and focused permalink view:

- Left: About, then Mindstream title (returns to feed).
- Center: Refresh, Filter, Settings, centered independently of side-group widths.
- Right: Feedback, Source code.

When one row cannot fit, identity and project links occupy the first row at opposite edges; controls occupy a centered second row. All actions remain accessible without horizontal scrolling.

Functional controls retain their button treatment. Project links use borderless recognizable feedback and GitHub icons, accessible names and hints, and open externally in a new tab. Links and controls have touch targets of at least 44 × 44 CSS pixels.

No tagline or editorial disclaimer appears in the header. About opens an always-available English/Russian purpose description without explaining feed formation; it warns that AI summaries may omit context and the original remains the reference.

## Publication Card

Every publication provides title and metadata, readable annotation for initial orientation, overview opened from annotation for deeper orientation, and access to the original. Semantic projections do not expose the original text's structure or details.

Source and date appear on the left of the card header; original and permalink actions on the right, with matching contextual actions in the overview. The original is accessible without opening the overview. Permalinks show the same card with overview open.

## Attention Visualization

Distinguish deliberate overview opening and original opening visually for the current reader only; never expose collective statistics. Reading annotation is not attention.

The vertical percentage interest indicator represents local publication scoring, not attention itself. Green highlights the upper local interest range according to [interest-indicator-coloring.md](attention/interest-indicator-coloring.md).

Empty and small feeds are normal; repeated publications are invalid. Other absent forms follow [MVP scope](../constraints/mvp-scope.md); error messages are not a separate class of UI entities.
