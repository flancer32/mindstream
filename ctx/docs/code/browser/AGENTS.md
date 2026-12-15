# Browser Code Documentation

- Path: `ctx/docs/code/browser/AGENTS.md`
- Template Version: `20260726`
- Changed: `20261215`

## Purpose

Define the browser runtime, feed projection, scoring, components and UI state contracts.

## Level Map

- `AGENTS.md` — level definition for `ctx/docs/code/browser/`.
- `browser-app.md` — browser delivery model, entry point, initialization, and UI ownership rules.
- `page-composition.md` — browser entry points, feed layout, widgets and action mapping.
- `ui-states.md` — visible page-level and widget-level browser states.
- `web-components.md` — custom-element catalogue and browser-facing component contracts.

## Level Boundary

Read `browser-app.md` before changing UI structure and `web-components.md` before changing custom elements or public events. Product owns presentation meaning; this branch owns implementation contracts, not concrete styling or task procedures.
