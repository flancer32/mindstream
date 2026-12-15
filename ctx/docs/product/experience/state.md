# Mindstream — Composition State

- Path: `ctx/docs/product/experience/state.md`
- Template Version: `20260619`
- Changed: `20261215`

## Interest Profile

The local interest profile is inactive or active. Meaningful attention defined in [interaction.md](interaction.md) can activate it without registration. Local processing uses cached data whenever possible; if required target data cannot be obtained, the attention operation fails explicitly rather than fabricating a score or attempting recovery. A successful attention update remains recorded if the subsequent feed projection fails.

The inactive profile leaves all publications visible regardless of the saved hiding toggle; numeric interest indicators are absent. An active profile supplies publication scores for the [unified threshold](attention/threshold-control.md). Order remains chronological.

The profile survives browser restarts; clearing browser storage may remove it. Reader-facing reset is excluded by [MVP scope](../constraints/mvp-scope.md). Lifecycle: [architecture attention model](../../architecture/attention/interest-vector.md); module and cache contracts: [browser application](../../code/browser/browser-app.md).

## Feed States

- Empty: the backend feed contains no eligible publications, even if the corpus contains unprocessed publications. Normal, distinct from loading, failure and filtered-empty.
- Filtered-empty: backend pagination exhausted, all required scores resolved, and all loaded cards hidden below the threshold; display the current cutoff and offer to show all loaded cards. Distinct from an empty backend feed.
- Small: normal without explanation or degradation.
- Repeated publication state is invalid. Errors are not an independent reading experience.

## Publication And Attention States

A publication can be present with title and metadata, annotation read, overview read, or original opened. A focused permalink opens the overview and remains visible independently of local filtering.

Overview and original attention can coexist; absence of attention is normal. Eligible actions belong to [interaction.md](interaction.md); prohibited states follow [MVP scope](../constraints/mvp-scope.md).
