# Code Configuration — MVP

- Path: `ctx/docs/code/configuration.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

This document defines the **normative configuration model of the Mindstream backend application** at the code layer.

It specifies:

- how `@teqfw/cfg` is composed and consumed in the project;
- which invariants are mandatory;
- which value sources are allowed.

This document belongs only to the `code/` layer and does not introduce architectural, product, or operational decisions.

---

## Status Of Configuration

The Mindstream backend uses `@teqfw/cfg` as the sole raw-configuration loader and snapshot owner. `Mindstream_Back_App_Configuration` is an internal typed projection over its namespace readers.

The configuration object:

- is not part of the runtime contract;
- does not participate in the architectural startup model;
- is not passed from bootstrap code as a ready-made structure;
- is created and used only inside the application.

The architecture and environment layers **do not operate** on configuration as an object.

---

## Single Configuration Object

There is exactly one product-owned configuration object in the backend application: `Mindstream_Back_App_Configuration`. Infrastructure packages may own their versioned immutable projections; `TeqFw_Dem_RDb_Config$` owns the `TEQFW_DEM_RDB` projection.

- the product object is created by a single assembly point in application code;
- it remains in process memory for the lifetime of the application;
- it is used as a **read-only** structure and is not changed after initialization;
- it is accessed through standard code-binding mechanisms such as import or DI, without global state.

Creating product configuration duplicates or re-projecting `TEQFW_DEM_RDB` inside application configuration is a violation.

---

## Value Sources

The Teq CLI host selects the optional application-root dotenv Source followed by the process-environment Source and invokes `@teqfw/cfg` before resolving lifecycle plugins. CFG owns dotenv reading, parsing, ordered loading, and the immutable raw snapshot. The process environment has higher precedence for each complete key. Mindstream application modules do not read `process.env` or load configuration sources directly. `MINDSTREAM` is the product namespace; `TEQFW_WEB` and `TEQFW_DEM_RDB` are package-owned runtime namespaces.

---

## Loading The `.env` File

The Teq CLI host supplies the default application-root dotenv Source only when the file exists; an explicit host dotenv selection follows the CLI contract. `@teqfw/cfg` reads the file and loads the sources once. Loading completes before lifecycle plugins are resolved and before `Mindstream_Back_App_Configuration.init()` reads the snapshot.

---

## Access To Environment Parameters

Application code reads detached namespace projections through `TeqFw_Cfg_Reader`. The CLI host supplies the environment record to the CFG Source; the Mindstream lifecycle plugin neither assembles sources nor reloads the CFG snapshot.

---

## Normalization

Raw values from `@teqfw/cfg` are converted to the required types and shape **at the moment the configuration object is initialized**.

The configuration object contains **only normalized values** ready for direct use. Passing raw environment strings into application code is prohibited.

---

## Relation To Configuration Structure

The structure of the configuration object is normatively fixed in:

```
ctx/docs/code/configuration/structure.md
```

Using parameters absent from the normative structure is treated as a codebase defect.

---

## Document Boundary

This document does not describe:

- concrete environment-variable names;
- parameter values and defaults;
- secret-storage format;
- deployment and environment-setup procedures;
- the architectural application-startup model.

These aspects belong to other context levels and are not fixed at the `code/` level.
