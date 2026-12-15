# Code Documentation

- Path: `ctx/docs/code/AGENTS.md`
- Template Version: `20260708`
- Changed: `20261215`

## Purpose

Define Mindstream's implementation contracts and engineering invariants.

## Level Map

- `browser/` — browser application, Web Component, and browser-resident UI-state contracts.
- `cli/` — command registry, execution modes, bootstrap, and Teq Host integration.
- `configuration/` — deeper code-level documentation for configuration structure and subordinate configuration contracts.
- `storage/` — deeper code-level documentation for the storage implementation layer and schema-oriented engineering rules.
- `AGENTS.md` — level definition for `ctx/docs/code/`.
- `configuration.md` — top-level configuration model and access invariants.
- `conventions.md` — engineering conventions for language use, modularity, dependencies, and code shape.
- `di-compatibility.md` — invariants for DI compatibility and expected integration boundaries.
- `es6-modules.md` — normative ES module shape used in the project.
- `logging.md` — logging invariants, namespace expectations, and observability rules.
- `overview.md` — compact overview of the code documentation level and its role in the dependency chain.
- `publication-statuses.md` — normative registry of publication statuses and transitions.
- `shared-contracts.md` — platform-neutral browser/backend transport-contract rules.
- `testing.md` — testing constraints, scope expectations, and isolation rules.

## Level Boundary

Code refines upstream declarations. Surface conflicts; keep the map aligned and create nested branches only for stable engineering subdomains. Test and verification requirements: [testing.md](testing.md).
