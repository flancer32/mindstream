# Code Configuration — MVP

- Path: `ctx/docs/code/configuration.md`
- Template Version: `20260619`
- Changed: `20261215`

## Loading And Ownership

The Teq CLI host selects the optional application-root dotenv source (when the file exists, or explicit CLI dotenv selection) followed by the process-environment source. `@teqfw/cfg` reads, parses and loads them once before resolving lifecycle plugins, owning the immutable raw snapshot. Process environment overrides dotenv per complete key. Mindstream modules neither read `process.env` directly for configuration nor assemble or reload sources.

Application code receives detached namespace fragments via `TeqFw_Cfg_Reader`. `MINDSTREAM` is product-owned; `TEQFW_WEB` and `TEQFW_DEM_RDB` are package-owned namespaces.

## Typed Configuration

Exactly one internal product-owned object, `Mindstream_Back_App_Configuration`, is assembled inside application code, not supplied by bootstrap. It normalizes raw values at initialization and remains read-only in process memory for its lifetime, accessible through normal binding/DI without global state. No raw environment strings passed downstream.

Infrastructure packages may own versioned immutable projections; `TeqFw_Dem_RDb_Config$` owns `TEQFW_DEM_RDB`. No duplicate product configuration or re-projection of database settings. The allowed parameter structure is fixed in [structure.md](configuration/structure.md); other parameters are defects.
