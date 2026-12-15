# Code Logging — MVP

- Path: `ctx/docs/code/logging.md`
- Template Version: `20260619`
- Changed: `20261215`

## Logging Contract

Logging is mandatory for meaningful actions and errors. Mindstream uses `@teqfw/log`; `TeqFw_Log_Provider` is the DI root consumed by `Mindstream_Back_Logger`. Logging is not part of `Mindstream_Shared_`.

Fixed levels: `trace`, `debug`, `info`, `warn`, `error`, `fatal`. Every call supplies namespace, message string and optional additional arguments; the logger retains no current namespace. Every output contains timestamp, level, namespace, message and additional arguments. Serialization is not byte-fixed.

One singleton per execution area (frontend/backend), same behavior. Records bind to a stable TeqFW component source; package-owned platform output uses runtime console, not direct platform calls by the logger.

Backend `exception` accepts a standard JavaScript Error only for exceptional situations; emits an error record retaining the Error in structured `data.err` for serialization of message, stack and optional cause.

## Data And Tests

Logs are observational only, outside product storage, attention and statistics. No hidden control, transfer, computation or recovery channel; deletion, rotation or unavailability does not affect correctness.

Unit tests may omit the production logger or inject a no-op; code still calls logging. Logs are not assertions.
