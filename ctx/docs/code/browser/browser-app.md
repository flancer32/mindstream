# Browser Application Overview

- Path: `ctx/docs/code/browser/browser-app.md`
- Template Version: `20260726`
- Changed: `20261215`

## Delivery Model

Mindstream uses one static browser entry document enhanced by a browser DI composition root and native Web Components. It is not a client-side routed SPA.

## Entry Points

`web/index.html` hosts the `mindstream-feed` custom element and loads `web/bootstrap.mjs`. The bootstrap loads the browser build of `@teqfw/di`, maps `Mindstream_Web_` to `/app/Web`, resolves `Mindstream_Web_App$`, and starts component registration before the host upgrades.

The browser surface uses the document DOM as its styling boundary. Global CSS may style the registered elements and their light-DOM descendants.

## Accessibility Baseline

Interactive elements use native buttons, checkbox, range input, links, details, and summary controls. Disclosure state is exposed through `aria-expanded`; icon-only actions have accessible names; keyboard dismissal includes `Escape`.

## Bootstrapping And Initialization

The DI-managed browser application registers component classes created by DI definitions. The connected feed restores optional browser-local settings, creates its child identity-menu component, initializes observers, and requests the first feed page. The scoring service uses separately fetched publication vectors and restored local attention state.

## UI Ownership And Module Boundary

JavaScript units that own a visible reusable UI region, DOM lifecycle, or document-level UI listeners must be implemented as DI-created Web Component definitions.

Pure calculation, scoring, local-state, transport, and identity services remain ordinary ES modules. Do not convert non-DOM services into custom elements for file-location conventions.

## Module Decomposition

- `Mindstream_Web_App` — browser composition root application service; starts component registration.
- `Mindstream_Web_Component_Registry` — registers linked element classes under their public custom-element names.
- `Mindstream_Web_Component_Feed` — Feed Web Component definition; owns feed DOM, projection, and lifecycle listeners.
- `Mindstream_Web_Component_IdentityMenu` — Identity Menu Web Component definition; owns panel DOM and control events.
- `Mindstream_Web_Identity` — browser-local anonymous identity and attention-beacon transport service.
- `Mindstream_Web_Attention` — browser-local interest-vector state, persistence, scoring cache, and attention recording service.
- `Mindstream_Web_InterestScore` — publication-to-embedding adaptation for the attention service.
- `Mindstream_Web_InterestFilter` — visibility policy for a resolved threshold.
- `Mindstream_Web_InterestIndicator` — threshold and marker calculation service.
- `Mindstream_Web_Platform_Browser` — injected boundary for browser globals and constructors.
- `Mindstream_Web_Transport_Feed` — browser HTTP adapter that requests and validates feed pages through `Mindstream_Shared_Api_Feed`.
- `Mindstream_Web_Transport_Beacon` — browser beacon adapter that sends already-created Shared DTOs.

## State And Communication

The feed component owns loaded publications, pagination, local projection state, permalink selection, and card rendering. It delegates HTTP request construction and response-contract validation to `Mindstream_Web_Transport_Feed`. Card and application-header composition follow [page-composition.md](page-composition.md). A permalink selects one processed publication through the same validated feed response shape, keeps that focused card visible independently of local feed filtering, and opens its overview.

Presentation responses contain no embeddings. Card initialization and rendering use presentation data independently of scoring vectors. The browser resolves vectors only when local scoring or an attention action needs them: reuse valid in-memory and IndexedDB data keyed by publication ID and the revision supplied by the presentation response before requesting cache misses in sequential batches (at most 50 IDs each). Multiple requests in one operation are allowed only as needed for unresolved IDs; stop the operation at the first failed request or invalid or missing required result, without sending later batches. Cache valid network results where storage is available and reuse them across reloads and revisits; never use a different revision. A cache miss or outdated revision permits normal retrieval, not recovery of invalid data. Invalid data, failed retrieval or an omitted required vector fails the dependent operation explicitly, without fallback, automatic retry, replay or repair. The cache is feature-local and is distinct from the browser-local interest profile and server UUID.

With an inactive interest profile, feed content is shown without waiting for or requesting vectors; the first supported attention action resolves its required vector before updating the profile. A permalink remains readable without waiting for vectors. With an active profile, vectors are resolved before calculating scores and, when hiding is enabled, before deciding whether a card is below the threshold. A missing or unresolved vector is not a zero score and cannot establish a filtered-empty state or the end of pagination. Vector retrieval does not restrict reading already available publications or change the feed cursor. The attention commit and subsequent projection are separate operations as defined by the [attention commit boundary](../../architecture/attention/interest-vector.md#attention-commit-boundary). A failed target validation prevents the local commit, confirmation and statistical submission; a failed subsequent projection preserves all three aspects of the successful local commit. Failure of statistical transmission is separate from local scoring.

The identity-menu component owns its labeled header control, panel DOM, identity activation interaction, and the unified interest-threshold controls. It places its panel within the viewport, communicates setting changes through a browser event, and does not calculate publication scores or card visibility itself.

Browser-local persistence is an implementation concern of the feed boundary. One stored manual threshold may be absent to represent automatic mode; the hiding toggle is stored independently because it enables a consumer of the threshold rather than defining another threshold.

## Lifecycle

Document-level dismissal listeners and observers must be removed when their owning component disconnects.

## Scoring And Contribution Contract

`Mindstream_Web_Attention` owns a 1536-dimensional Float32 interest vector `u`, following the [architecture attention lifecycle](../../architecture/attention/interest-vector.md). Startup restores and normalizes valid persisted state or persists a zero vector when absent. A zero interest vector is inactive; it is not a displayed zero-interest score.

Use the publication's current overview embedding `v` for every contribution and score. Required publication embeddings contain 1536 finite components with nonzero Euclidean norm. Missing, invalid or mismatched-revision data is a failure, not a score. Use these contribution weights:

| Browser attention type | Weight |
| --- | ---: |
| `overview_open` | 1 |
| `source_click` | 1.6 |
| `source_click_after_overview` | 2.4 |

Classify the source opening according to the [100-action history rule](../../architecture/attention/interest-vector.md#contributions). Use the same resulting type for the weight and statistical submission. Persist only the latest 100 successful actions across reloads; classify before appending the new action and never replay the history. Each action contributes independently. Reject unsupported types instead of using a default weight.

For weight `w`, compute `x = u + w*v` and set `u = x / ||x||₂` when `||x||₂ > 0`; otherwise retain the zero result. For active `u`, the local score is `s = clamp((dot(u,v)/(||u||₂*||v||₂) + 1)/2, 0, 1)`. The visible percentage is `round(100*s)`. Manual and automatic comparisons follow the [threshold contract](../../product/experience/attention/threshold-control.md); never treat unresolved scores as zero.

After each committed attention-vector update, invalidate scores associated with the previous vector and recalculate as a separate projection. Cache valid scores for the current vector and required publication revisions until the next attention update, resolving new publications and changed revisions as required. Stop a failed projection without publishing partial results. UI consumers receive scores and active-profile status, not the vector; the feed derives highlighting and visibility according to [UI states](ui-states.md).
