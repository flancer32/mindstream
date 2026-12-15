# Browser Application Overview

- Path: `ctx/docs/code/browser/browser-app.md`
- Template Version: `20260726`
- Changed: `20261215`

## Purpose

Defines the browser application delivery model, entry point, initialization, and the boundary between DOM-owning UI components and browser-local services.

## Delivery Model

Mindstream uses one static browser entry document enhanced by a browser DI composition root and native Web Components. It is not a client-side routed SPA.

## Entry Points

`web/index.html` hosts the `mindstream-feed` custom element and loads `web/bootstrap.mjs`. The bootstrap loads the browser build of `@teqfw/di`, maps `Mindstream_Web_` to `/app/Web`, resolves `Mindstream_Web_App$`, and starts component registration before the host upgrades.

The browser surface uses the document DOM as its styling boundary. Global CSS may style the registered elements and their light-DOM descendants.

## Main User Flows

- Load and progressively extend the publication feed.
- Load one processed publication from its permalink query parameter.
- Inspect annotation and overview content and open the source publication.
- Activate the browser-bound profile UUID.
- Adjust one automatic or manual interest threshold and optionally hide publications below it.

Detailed presentation and action semantics remain in `ctx/docs/product/experience/`.

## Accessibility Baseline

Interactive elements use native buttons, checkbox, range input, links, details, and summary controls. Disclosure state is exposed through `aria-expanded`; icon-only actions have accessible names; keyboard dismissal includes `Escape`.

## Bootstrapping And Initialization

The DI-managed browser application registers component classes created by DI definitions. The connected feed restores optional browser-local settings, creates its child identity-menu component, initializes observers, and requests the first feed page. The scoring service uses separately fetched publication vectors and restored local attention state.

## UI Ownership And Module Boundary

JavaScript units that own a visible reusable UI region, DOM lifecycle, or document-level UI listeners must be implemented as DI-created Web Component definitions.

Pure calculation, scoring, local-state, transport, and identity services remain ordinary ES modules. Such services must not be converted into custom elements solely to satisfy file-location conventions because they do not own DOM or a browser element lifecycle.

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

Presentation responses contain no embeddings. Card initialization and rendering use presentation data independently of scoring vectors. The browser resolves vectors only when local scoring or an attention action needs them: it first checks IndexedDB by publication ID and the revision supplied by the presentation response, then requests missing or outdated vectors in one bounded batch per page or interaction. Current cached vectors are reused across reloads and revisits; a vector with a different revision is never used for scoring or attention. The cache is feature-local and is distinct from the browser-local interest profile and server UUID.

With an inactive interest profile, feed content is shown without waiting for or requesting vectors; the first supported attention action resolves its required vector before updating the profile. A permalink remains readable without waiting for vectors. With an active profile, vectors are resolved before calculating scores and, when hiding is enabled, before deciding whether a card is below the threshold. A missing or unresolved vector is not a zero score and cannot establish a filtered-empty state or the end of pagination. Vector retrieval does not restrict access to publications or change the feed cursor.

The identity-menu component owns its labeled header control, panel DOM, identity activation interaction, and the unified interest-threshold controls. It places its panel within the viewport, communicates setting changes through a browser event, and does not calculate publication scores or card visibility itself.

Browser-local persistence is an implementation concern of the feed boundary. One stored manual threshold may be absent to represent automatic mode; the hiding toggle is stored independently because it enables a consumer of the threshold rather than defining another threshold.

## Lifecycle

Document-level dismissal listeners and observers must be removed when their owning component disconnects.

The attention module implements the [architecture attention lifecycle](../../architecture/attention/interest-vector.md). Its private vector uses the shared 1536-dimensional scoring contract in [schema.md](../storage/schema.md); startup restores it or persists a zero vector. It recalculates scores on every attention-vector update and caches scoring results until the next attention event, resolving new publications or changed vector revisions as needed. UI consumers receive scores and active-profile status; they never read the vector. The feed derives interest indicators, highlighting and visibility from those scores according to the product threshold and [UI state contract](ui-states.md).
