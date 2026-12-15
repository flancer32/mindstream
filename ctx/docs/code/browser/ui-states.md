# UI States

- Path: `ctx/docs/code/browser/ui-states.md`
- Template Version: `20260726`
- Changed: `20261215`

## Common States

- Initial/loading — the page displays loading feedback while requesting a feed page.
- Ready — one or more publication cards are visible.
- Empty — the backend feed contains no publications.
- Filtered empty — loaded publications exist, backend pagination is exhausted, all required scores are resolved, and all cards are hidden below the active interest threshold.
- End reached — no later feed page is available.
- Failure — loading failed; available articles remain readable and an explicit retry action resumes the failed request. Observer callbacks do not automatically repeat failed requests. A permalink failure retries the selected article rather than requesting feed pages.

Offline, forbidden, and not-found are not separate in-page states in the current static browser surface.

## Page-Level States

While the interest profile is inactive, all loaded cards remain visible regardless of the saved hiding toggle, and numeric interest indicators are absent rather than presenting an unformed profile as zero interest. After the profile becomes active, hiding uses the same resolved cutoff as bright indicator highlighting. Successful local attention commits show a session-local confirmation on the article; a target-validation failure shows an explicit failure, not a success marker. A subsequent projection failure is reported separately and preserves the successful attention confirmation.

When scoring vectors are unresolved, the browser must not present them as zero scores or conclude that no publications meet the threshold. With active hiding, visibility decisions wait for the required vectors. Vector retrieval failures stop the dependent scoring operation, remain distinguishable from an empty or completed feed, and preserve already readable publication content. No automatic retry, fallback, repair or replay of failed attention. A permalink remains readable independently of vector retrieval.

The persistent header's Refresh action is disabled during feed loading and its icon indicates loading. Normally it reloads the feed data from the first page without reloading the document; after vector retrieval failure, an explicit reader Refresh starts a new retrieval attempt without replaying failed attention actions. A failed refresh preserves already readable cards. If vector retrieval for a new batch fails while hiding is active, do not show the new cards and keep already displayed cards readable.

For initial loading and each subsequent page with an active profile and hiding enabled, receive presentation data and resolve the required vectors before publishing the updated feed projection. Compute scores, the shared threshold, visibility, and indicator markers for the complete loaded set together; do not display new cards in an intermediate unfiltered state. Keep publication order chronological. Changes in attention or threshold may change the visibility of previously loaded cards, including when a new page changes the automatic threshold. When a batch is fully hidden and more pages remain, continue loading one page at a time even if the pagination sentinel remains in range; retain the backend cursor semantics.

Only enter filtered-empty after backend pagination is exhausted and all required scores have been resolved. The filtered-empty state reports the active cutoff and offers a “show all” action. The action disables hiding and immediately restores loaded cards.

## Widget-Level States

The Identity Menu is closed or open. It shows either the identity activation action or the current profile UUID. Its threshold is either automatic or a manual integer percentage, while hiding is enabled or disabled independently. Its About dialog is closed or open and presents the same static application-purpose description in English or Russian.

## State Transitions

- Feed loading moves to ready, empty, end reached, or failure; enter filtered-empty only with exhausted pagination, resolved scores and all loaded cards hidden. Before that, a fully hidden page with further pages available continues pagination.
- An attention action may activate the local interest profile and apply saved hiding after successful projection; a projection failure does not undo the committed attention.
- Threshold adjustment recalculates highlighting and visibility in the same update.
- Disabling hiding restores cards without changing their highlighting.
