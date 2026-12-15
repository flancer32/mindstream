# Web Server Runtime

- Path: `ctx/docs/environment/runtime/web-server.md`
- Template Version: `20260619`
- Changed: `20261215`

## Runtime Transport

`@teqfw/web` is the mandatory HTTP transport dependency; no alternative entry library. It receives requests and dispatches application-owned handlers, not domain logic or subsystem composition.

Only `web:start` initializes the HTTP server in long-running mode. Other modes have no server; configuration and handlers are prepared before selection by [Teq Host integration](../../code/cli/dispatcher.md). Exactly one server per application process, no repeated initialization. PM2 scales externally by multiple processes.

The server lives for the process lifetime and never terminates the process itself. Teq Host owns signals, exit status and shutdown; application resources are released through lifecycle callbacks and the command stop contract, not independent process-signal subscriptions.

## Configuration And Delivery

Server settings (port, mode, etc.) come only through the shared [application configuration](../../code/configuration.md), not a separate server configuration. Apache terminates TLS in all environments including dev; the backend serves no TLS directly.

Serve static browser assets and REST-like JSON GET/POST API. The browser entry `/` supports publication-permalink query URLs. Application-owned handlers registered through `@teqfw/web` adapt requests to application/domain operations, serialize results and may participate in application shutdown. Handler and transport contracts: [dispatcher](../../code/cli/dispatcher.md), [shared contracts](../../code/shared-contracts.md).
