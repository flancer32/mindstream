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
- Overview followed by source-link opening: strongest; two sequential contributions, overview first and then a link contribution stronger than a standalone link opening. Prior contributions are not canceled.

Add each contribution to the current vector and normalize the result. No time-based decay. Recalculate publication scores after each update.

## Scoring Boundary

The vector and scores are local derived state. Scores and active-profile status, not the vector, cross the UI boundary. Scores estimate potential interest and determine highlighting and optional visibility under the [unified threshold](../../product/experience/attention/threshold-control.md), without changing chronological order.

No canonical read models, server-side mutations, corpus filtering or collective-statistics input. There is no shared user profile. Transport and module contracts: [shared contracts](../../code/shared-contracts.md), [browser application](../../code/browser/browser-app.md). Server-bound statistical observations follow [attention flow](../data-flow/attention.md).
