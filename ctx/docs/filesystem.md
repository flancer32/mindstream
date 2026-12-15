# Filesystem Structure

- Path: `ctx/docs/filesystem.md`
- Template Version: `20260707`
- Changed: `20261215`

## Root Structure

- `.agents/` — local agent-side skill and support assets used outside the product model.
- `.codex/` — local Codex support files and cached tooling context.
- `.github/` — repository-level automation and workflows.
- `.git/` — repository metadata managed by Git and outside the product model.
- `.vscode/` — editor-local workspace settings.
- `bin/` — retained development helper scripts outside the backend executable path.
- `ctx/` — cognitive context containing declarative documentation.
- `node_modules/` — installed external dependencies outside project control.
- `src/` — source code of the application.
- `test/` — test suites validating behavior.
- `tmp/` — temporary local artifacts outside the model.
- `web/` — static and browser-delivered assets.

## Root Files

- `.env` — local environment configuration for development use.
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
