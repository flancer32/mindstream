# User Attention Model

- Path: `ctx/docs/architecture/attention/interest-vector.md`
- Template Version: `20260619`
- Changed: `20261215`

## State And Lifecycle

The interest vector represents current and accumulated semantic attention, not a participation profile, viewing history, personality model, long-term intent or canonical system state.

It is formed, used and persisted only in the browser, survives reloads, and is never synchronized across devices or sent to the server. Startup restores it or immediately initializes and persists a zero vector, independently of UUID and network access, without replay or background computation. Loss is acceptable; reader-facing reset is excluded by [MVP scope](../../product/constraints/mvp-scope.md).

## Contributions

Only deliberate [attention actions](../../product/experience/interaction.md) update the vector using publication semantic representations. No passive display, annotation reading, scrolling, periodic or background updates.

Qualitative priorities, weakest first:

- Overview opening: medium; reading duration is irrelevant.
- Source-link opening: strong; each repeated opening contributes independently.
- Overview followed by source-link opening: strongest; two sequential contributions, overview first and then a link contribution stronger than a standalone link opening. Prior contributions are not canceled. A source opening is combined only if a successful deliberate overview opening for that publication is among the last 100 successful local attention actions immediately before the source opening. The window persists across browser reloads; actions outside it do not qualify. The same classification determines the contribution weight and the server-bound statistical fact type.

Add each weighted publication vector to the current interest vector and normalize the result by its Euclidean norm; a zero result remains zero and inactive. No time-based decay. After each committed update, recalculate publication scores as a separate projection operation. Numeric scoring and contribution rules belong to [the browser scoring contract](../../code/browser/browser-app.md).

## Scoring Boundary

The vector and scores are local derived state. Scores and active-profile status, not the vector, cross the UI boundary. Scores estimate potential interest and determine highlighting and optional visibility under the [unified threshold](../../product/experience/attention/threshold-control.md), without changing chronological order.

Prefer locally cached scoring data of the required revision. Fetch missing data only when an operation requires it. If required data is absent, invalid or cannot be obtained, fail the dependent operation immediately and report failure; no substitute vector, fabricated zero score, automatic retry or repair.

## Attention Commit Boundary

Validate the target publication vector and attention type before modifying local state. Failure here leaves the vector and recent-action history unchanged, emits no success confirmation and sends no statistical fact. With a valid target and action, commit the normalized vector and history, confirm local success and allow its statistical fact to be sent subject to confirmed registration. This commit does not depend on other loaded publication vectors or statistical transmission success.

Recalculating the feed is a separate operation after the commit. If another required vector is unavailable or invalid, stop the projection at the first failure, report the projection failure separately and preserve the committed attention, its success confirmation and statistical eligibility. Do not publish a partially calculated feed projection or replay the attention action. Already readable content remains available.

No canonical read models, server-side mutations, corpus filtering or collective-statistics input. There is no shared user profile. Transport and module contracts: [shared contracts](../../code/shared-contracts.md), [browser application](../../code/browser/browser-app.md). Server-bound statistical observations follow [attention flow](../data-flow/attention.md).
