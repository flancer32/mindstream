# Deployment Environment — MVP

- Path: `ctx/docs/environment/deployment.md`
- Template Version: `20260619`
- Changed: `20261215`

## Deployment Form

`Apache → Node.js application → PostgreSQL` in dev and prod; differences are parameters and startup modes, with direct backend access limited to dev/test. Production backend listens on an internal interface, never directly reachable from the external network.

Apache is mandatory and the only external entry: HTTPS required, no plain HTTP product access. Apache terminates TLS and fully controls proxied browser-asset and API requests, including filtering, limiting and modification. It may modify headers and routes while preserving the sole public API namespace `/api/*`; no other namespaces, API versions, service or diagnostic paths.

Node.js serves static HTML, JS, CSS and JSON API, runs application logic and accesses PostgreSQL. No server-side rendering or build step. Component responsibilities do not overlap.

## Startup

Production uses PM2 cluster mode; dev may run one process without PM2. CLI starts the server and runs support/service tasks outside HTTP; this grants no direct external network access or changed architectural boundaries.
