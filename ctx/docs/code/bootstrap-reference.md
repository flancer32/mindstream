# Bootstrap Reference (Node.js)

- Path: `ctx/docs/code/bootstrap-reference.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

Records the reference bootstrap boundary for the Mindstream Node.js backend.

## Reference Invocation

The project does not own a JavaScript bootstrap executable. `@teqfw/cli` publishes `teq`, which npm resolves from `node_modules/.bin`:

```sh
npm exec -- teq --help
npm start
```

`npm start` invokes `teq web:start` explicitly.

Before the first DI resolution, the Teq executable discovers `teqfw.fw.di.namespaces` metadata. The host then starts declared lifecycle plugins, selects a command by its full `id`, and performs one orderly shutdown. Mindstream does not declare a Container configurator because package metadata supplies all required namespace roots.

## Configuration Boundary

The Teq CLI host selects the optional application-root dotenv source followed by `process.env` and invokes `@teqfw/cfg` to read, parse, and load the ordered sources once before resolving lifecycle plugins. CFG owns the immutable raw snapshot. `Mindstream_Back_App_Plugin` initializes `Mindstream_Back_App_Configuration`, then storage reads `TEQFW_DEM_RDB` from the same CFG snapshot and starts DEM-RDB.

## Status

This reference describes the executable boundary only. Application and runtime invariants remain defined by the architecture and environment documentation.
