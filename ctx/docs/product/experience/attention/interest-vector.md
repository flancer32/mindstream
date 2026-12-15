# Interest Profile In The Reading Experience

- Path: `ctx/docs/product/experience/attention/interest-vector.md`
- Template Version: `20260619`
- Changed: `20261215`

The reader's interest profile has two states: inactive and active. Meaningful attention defined in [interaction.md](../interaction.md) can activate it without registration or network access.

The inactive profile leaves all publications visible regardless of the saved hiding toggle; numeric interest indicators are absent. An active profile supplies publication scores for the unified interest threshold defined in [threshold-control.md](threshold-control.md). Personalization preserves chronological publication order.

The profile survives browser restarts; clearing browser storage may remove it. Reader-facing reset is excluded by [MVP scope](../../constraints/mvp-scope.md).

The vector lifecycle and attention contribution semantics belong to [the architecture attention model](../../../architecture/attention/interest-vector.md); module and cache contracts belong to [the browser application](../../../code/browser/browser-app.md).
