# Unified Interest Threshold Control

- Path: `ctx/docs/product/experience/attention/threshold-control.md`
- Template Version: `20260619`
- Changed: `20261215`

One resolved threshold controls bright indicator highlighting and optional local publication hiding. Settings provides a slider and arrows changing the same persisted integer percentage `p` by one percentage point per action, within 0..100. Reset clears the manual value and restores automatic mode immediately.

## Comparison

The visible interest indicator is the rounded percentage of a valid local score `s` in [0,1]. Manual mode compares that visible integer percentage with `p` (equivalently, `round(100*s)/100 >= p/100`); equal values match. The same comparison controls highlighting and, when the profile is active and hiding is enabled, visibility. Uniform sets still use the chosen manual percentage, not a relative position in the set.

Automatic mode uses the [local range algorithm](interest-indicator-coloring.md) on the same displayed integer percentages. Its resolved cutoff is shared by highlighting and hiding. Equal displayed percentages receive equal threshold decisions in both modes. Neither mode creates scores or assigns zero to unresolved data. The [hiding toggle](feed-filter-control.md) is a consumer, not another cutoff.
