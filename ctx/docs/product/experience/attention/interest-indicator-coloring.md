# Interest Indicator Coloring

- Path: `ctx/docs/product/experience/attention/interest-indicator-coloring.md`
- Template Version: `20260619`
- Changed: `20261215`

Automatic mode highlights the upper relative interest range of the complete currently loaded set, including hidden cards. It depends only on the displayed integer percentages of valid local scores, never global statistics. Manual mode is governed by [the unified threshold](threshold-control.md).

## Algorithm

For the complete set of displayed integer percentages (`round(100*s)`):

1. Find `min` and `max`. If equal, the marking threshold is `min` and all items match.
2. Otherwise compute `cutoff = min + (max - min) * 0.9`. Exclude percentages at or above this cutoff from threshold estimation only; the excluded upper 10% of the interval width must not distort the scale.
3. If no percentages remain, set `markThreshold = min`. Otherwise compute `min'` and `max'` on the remaining percentages and `markThreshold = min' + (max' - min') * 0.8`. Equal remaining values yield that value as the threshold.
4. Highlight every publication in the original set whose displayed percentage is at or above `markThreshold`, including excluded high percentages. With active hiding, use the same comparison for visibility. Hidden cards remain in future threshold calculations. Do not round the computed cutoff or marking threshold before comparing; equal displayed percentages always match or fail together.

Example: displayed percentages 10, 20, 30, 95 yield cutoff 86.5, marking threshold 26 and matches 30 and 95. Raw scores 0.501, 0.504, 0.950 display 50, 50, 95; all three match the threshold 50. Bright color denotes relative local interest, not global importance.
