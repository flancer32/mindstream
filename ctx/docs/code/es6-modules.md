# ES6 Module Form — `@teqfw/di`

- Path: `ctx/docs/code/es6-modules.md`
- Template Version: `20260619`
- Changed: `20261215`

## Module Form

For server modules under `src/` and DI-managed modules including `web/app/`: ES module, default-export class, no factory-function default export. The class carries the constructor, not inheritance, polymorphism or extensible OO hierarchies.

Exactly one destructured `deps` argument, logically immutable; no dependency-presence validation or defensive constructor checks. DI supplies declared dependencies. Public instance methods are assigned via `this.` inside the constructor; no prototype class methods. Constructor closure owns state and private functions. Private/protected modifiers and `#private` must not be used as the primary encapsulation mechanism; no inheritance, `extends` or `super` except the native component exception below.

Top-level code has no side effects, platform access or application logic; behavior-affecting initialization occurs in the constructor. Static project imports only in composition roots per [DI compatibility](di-compatibility.md).

## Normative Form Example

```js
/**
 * @module Namespace_Area_Module
 * @description Standard ES6 module for the DI container.
 */
export default class Namespace_Area_Module {
  constructor({ http, defaults }) {
    const server = http.createServer();
    this.start = async function (cfg) {
      server.listen(cfg?.port ?? defaults.PORT);
    };
    this.stop = async function () {
      if (server) server.close();
    };
  }
}
export const __deps__ = Object.freeze({
  default: {
    http: 'node:http',
    defaults: 'Namespace_Area_Defaults$',
  },
});
```

This specifies form, not application logic.

## JSDoc

Document constructor `deps` as object and each `deps.<localName>` with the instance type corresponding to its CDC. A CDC ending in `$` uses the matching `*$` alias from `types.d.ts` (`InstanceType<ConstructorAlias>`, not constructor). No `any`; use named declarations or built-ins (e.g. unknown, string, number, object, Promise<unknown>). Node/npm `typeof import(...)` types only on the constructor dependency receiving that platform module.

## Native Web Component Exception

A DI-created default-export definition class may return a native HTMLElement subclass capturing injected dependencies, with platform lifecycle callbacks and prototype methods. Its DOM responsibility and public contract must be documented. Registration is solely by `Mindstream_Web_Component_Registry$` after linking, never at module scope.

These are rigid engineering invariants; violations are code defects, not permitted style deviations or debt.
