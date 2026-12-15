# Interest Indicator Coloring

- Path: `ctx/docs/product/experience/attention/interest-indicator-coloring.md`
- Template Version: `20260619`
- Changed: `20261215`

Automatic mode highlights the upper relative interest range of the complete currently loaded set, including hidden cards. It depends only on valid local scores, never global statistics. Manual mode is governed by [the unified threshold](threshold-control.md).

## Algorithm

For the complete set of unrounded local scores:

1. Find `min` and `max`. If equal, the marking threshold is `min` and all items match.
2. Otherwise compute `cutoff = min + (max - min) * 0.9`. Exclude scores at or above this cutoff from threshold estimation only; the excluded upper 10% of the interval width must not distort the scale.
3. If no scores remain, set `markThreshold = min`. Otherwise compute `min'` and `max'` on the remaining scores and `markThreshold = min' + (max' - min') * 0.8`. Equal remaining values yield that value as the threshold.
4. Highlight every publication in the original set whose score is at or above `markThreshold`, including excluded high scores. With active hiding, use the same comparison for visibility. Hidden cards remain in future threshold calculations.

Example: scores 0.10, 0.20, 0.30, 0.95 yield cutoff 0.865, marking threshold 0.26 and matches 0.30 and 0.95. Bright color denotes relative local interest, not global importance.
