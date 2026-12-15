# DI Compatibility — `@teqfw/di`

- Path: `ctx/docs/code/di-compatibility.md`
- Template Version: `20260619`
- Changed: `20261215`

## DI And Namespaces

`@teqfw/di` is the sole binding/composition mechanism. All project module dependencies are explicit declarative Dependency IDs, resolved before business logic. Consumers do not manage dependency creation/lifecycle.

| Root namespace | Package mapping | Responsibility |
| --- | --- | --- |
| `Mindstream_Back_` | `src/` | Backend services and server logic |
| `Mindstream_Web_` | `web/app/Web/` | Browser services, adapters and Web Component definitions |
| `Mindstream_Shared_` | `web/app/Shared/` | Platform-neutral DTOs, utilities, pure logic and cross-platform transport validation (not serialization/execution) |

No other root namespaces. Package metadata `teqfw.fw.di.namespaces` is applied before first resolution, alongside dependency roots and optional host configurator extensions. Web is resolved only by its browser root; Shared must be mapped by every consuming root (browser: `/app/Shared`). Shared has no platform API access.

## Binding And Platform Access

One production composition root each for Back and Web; separate test roots per suite or test, subject to [testing.md](testing.md). Only roots configure DI, namespace mappings, dependency registration and resolution, and statically import project code/dependencies. No static/relative project imports, direct platform imports, direct node_modules imports or dynamic require in business modules.

Backend external modules are injected as ready-made ES modules via `node:<package-name>` CDCs without wrappers/proxies; `node:` IDs only in Back, no `node:` or `npm:` in Web/Shared. Direct platform access is limited to roots, browser platform adapters and native Custom Element classes returned by DI definitions. Other browser modules obtain capabilities via DI; exceptions do not permit direct project imports.

No service locator: application signatures must not receive the Container or equivalent; no storing it/wrappers, `container.get(...)` outside composition root/test mode, or business dependency on the container. Factory objects receive concrete dependencies, create objects without dynamic dependency-graph resolution or proxying the container.

## Dependency IDs And Descriptors

- `$`: singleton from default export; `$$`: new instance from default export; no suffix: raw module/export without instantiation.
- Default export is normative; `.export` allowed; `(factory)` and `(proxy)` outside base MVP set.
- `__deps__` uses export-scoped descriptors with local constructor parameter names as keys and CDCs as values. No CDC-keyed or identity-mapping descriptors. Names match constructor destructuring and JSDoc `deps.<name>`.

```js
export const __deps__ = Object.freeze({
  default: {
    registry: 'Mindstream_Web_Component_Registry$',
  },
});
export default class Mindstream_Web_App {
  constructor({ registry }) {
    // ...
  }
}
```

`enableTestMode()` permits dependency registration, overrides and node-module mocking in tests; intervention outside test mode is prohibited, except normal composition-root setup. Violations of DI invariants are architectural defects, not style choices.
