# Local Scoring Verification

- Path: `ctx/docs/verification/code/scoring.md`
- Changed: `20261215`

Primary: [browser scoring contract](../../code/browser/browser-app.md). Secondary: [threshold](../../product/experience/attention/threshold-control.md), [automatic coloring](../../product/experience/attention/interest-indicator-coloring.md), [UI states](../../code/browser/ui-states.md).

## Required Observations

- Restore the interest vector or initialize an absent vector to zero. Zero is inactive with no displayed score. Use the declared three weights and bounded recent-action history, normalized addition, and cosine-to-score mapping; verify combined and repeated signals and zero-result behavior. Test parallel, orthogonal and opposite vectors (scores 1, 0.5, 0 for an active profile).
- Reject unsupported signals, invalid or zero-norm publication vectors and revision mismatch. Current valid cached vectors do not require a network request. Normal cache misses request only needed IDs in bounded batches; valid responses are cached when possible.
- Missing, invalid or failed required-vector retrieval stops the dependent operation, without alternate vector, fabricated score, automatic retry or repair. Preserve readable content and distinguish failure from empty/end states. User-initiated Refresh may start a new retrieval; no automatic replay of attention.
- Verify rounded indicator percentages and identical manual comparison for highlighting and hiding (including a raw score of 0.799 with manual 80%); preserve automatic cutoff formulas, degenerate sets, hidden-card inclusion, equality and shared threshold. No partial unfiltered publication of a new batch while active hiding requires its vectors.

Unit/contract fixtures assess the tested numerical and failure cases, not real network performance or untested browser environments. Follow [test invariants](../../code/testing.md).
