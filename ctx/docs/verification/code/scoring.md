# Local Scoring Verification

- Path: `ctx/docs/verification/code/scoring.md`
- Changed: `20261215`

Primary: [browser scoring contract](../../code/browser/browser-app.md). Secondary: [threshold](../../product/experience/attention/threshold-control.md), [automatic coloring](../../product/experience/attention/interest-indicator-coloring.md), [UI states](../../code/browser/ui-states.md).

## Required Observations

- Restore the interest vector or initialize an absent vector to zero. Zero is inactive with no displayed score. Use the declared three weights and bounded recent-action history, normalized addition, and cosine-to-score mapping; verify combined and repeated signals and zero-result behavior, including the last included and first excluded overview in the preceding 100 actions and persistence across reload. Test parallel, orthogonal and opposite vectors (scores 1, 0.5, 0 for an active profile).
- Reject unsupported signals, invalid or zero-norm publication vectors and revision mismatch. Current valid cached vectors do not require a network request. Normal cache misses request only needed IDs in sequential batches of at most 50; verify a multi-batch operation, no fetch for a valid cached vector, caching of valid results, and no subsequent batch after the first failure or missing/invalid required result.
- Missing, invalid or failed required-vector retrieval stops the dependent operation, without alternate vector, fabricated score, automatic retry or repair. Verify separate target failure (no attention commit) and later projection failure (preserved attention commit and confirmation, no partial projection). Preserve readable content and distinguish failure from empty/end states. User-initiated Refresh may start a new retrieval; no automatic replay of attention.
- Verify rounded indicator percentages and identical comparisons for highlighting and hiding in both modes. Raw score 0.799 matches manual 80%. Raw scores 0.501, 0.504, 0.950 display 50, 50, 95 and all match the automatic threshold 50; equal displayed percentages cannot receive different decisions. Preserve the automatic 0.9 and 0.8 formulas, degenerate sets, hidden-card inclusion, equality and shared threshold. No partial unfiltered publication of a new batch while active hiding requires its vectors. A fully hidden page with more pages available continues pagination; filtered-empty requires exhausted pagination and resolved required scores.

Unit/contract fixtures assess the tested numerical and failure cases, not real network performance or untested browser environments. Follow [test invariants](../../code/testing.md).
