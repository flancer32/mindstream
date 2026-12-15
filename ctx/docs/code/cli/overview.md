# Code CLI — Overview

- Path: `ctx/docs/code/cli/overview.md`
- Template Version: `20260619`
- Changed: `20261215`

The CLI is part of the backend, not a separate application, lifecycle or contour. The sole entry is `teq` from `@teqfw/cli`; no parallel entry points. Both modes use the same backend codebase, composition root, DI container, environment and infrastructure access.

- Runtime commands initiate long-running execution, not result-bearing operations or normal completion.
- Engineering commands execute one-shot maintenance work and finish with process exit.

Commands are non-interactive, deterministic under fixed environment and data, and execute in a trusted contour with all parameters known at startup. Runtime code has no CLI dependency or startup-mode selection logic. [Teq Host](dispatcher.md) owns composition, configuration loading, lifecycle, signals and process status; [command registry](command-tree.md) owns allowed commands.
