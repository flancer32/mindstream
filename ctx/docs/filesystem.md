# Filesystem Structure

- Path: `ctx/docs/filesystem.md`
- Template Version: `20260707`
- Changed: `20261215`

## Root Structure

- `.agents/` — tracked agent-side skill and support configuration outside the product model.
- `.codex/` — local-only Codex support files and cached tooling context.
- `.github/` — repository-level automation and workflows.
- `.git/` — local-only repository metadata managed by Git and outside the product model.
- `.vscode/` — tracked editor workspace settings.
- `bin/` — retained development helper scripts outside the backend executable path.
- `ctx/` — cognitive context containing declarative documentation.
- `etc/` — tracked project configuration and canonical DEM schema descriptors.
- `node_modules/` — local-only installed external dependencies outside project control.
- `scripts/` — tracked project maintenance and operational tooling.
- `src/` — source code of the application.
- `test/` — test suites validating behavior.
- `tmp/` — local-only temporary artifacts outside the model.
- `web/` — static and browser-delivered assets.

## Root Files

- `.env` — local-only environment configuration for development use.
- `.env.example` — environment configuration template.
- `.gitignore` — version control exclusion rules.
- `jsconfig.json` — JavaScript type-checking configuration and dependency type visibility.
- `.markdownlint.json` — Markdown lint configuration.
- `.npmrc` — npm dependency installation settings.
- `AGENTS.md` — root-level agent instructions.
- `LICENSE` — license definition.
- `package.json` — package metadata, dependencies, and scripts.
- `README.md` — repository description and usage entry point.
- `types.d.ts` — global type declarations.

Only top-level paths are mapped here; nested structure belongs in local `AGENTS.md`. Context governs implementation; tests verify behavior without defining it.
