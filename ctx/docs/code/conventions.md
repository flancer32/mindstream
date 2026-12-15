# Code Conventions — MVP

- Path: `ctx/docs/code/conventions.md`
- Template Version: `20260619`
- Changed: `20261215`

## Language And Dependencies

Executable product code is JavaScript (ES modules); other formats only for declarative configuration and infrastructure scripts. No TypeScript; CommonJS only in third-party dependencies. Server/browser/shared modules, conditional runtime logic and feature detection are allowed. Names follow TeqFW; explicit root namespaces and platform/DI rules: [DI compatibility](di-compatibility.md), [ES module form](es6-modules.md). Only `web/bootstrap.mjs` statically imports `@teqfw/di` in browser-delivered code.

Third-party dependencies require human approval; prefer native capabilities and justify duplicates. No large or reactive frameworks (even temporarily), code generation, decorators, eval or reflection-like techniques. Dynamic imports only through DI. Configuration follows [configuration.md](configuration.md).

## Execution And State

Use async/await as the base execution mode. Callbacks (including public contracts), event emitters, streams, observables, timers and workers are allowed.

Prefer functional style, immutable data and one-way changes; mutable state is allowed but undesirable. Only platform-provided global state (e.g. process/window) is allowed; user-defined global state is prohibited.

Errors are observable facts: log errors; suppress only after logging; recorded errors must not crash the application.

## Code Shape

Prefer modules within roughly three screens; no fixed length limit or unstructured quick code. Temporary duplication is allowed. Every new class requires its declaration and source-file reference in `types.d.ts`.

Browser definitions use `Mindstream_Web_Component_*` and return a native HTMLElement subclass with captured injected dependencies. Only `Mindstream_Web_Component_Registry$` registers `mindstream-*` elements, never module-scope registration. See [component contracts](browser/web-components.md).

Tests follow [testing.md](testing.md). Convention deviations are technical debt and must be reported; rigid DI/module/test invariants remain binding.
