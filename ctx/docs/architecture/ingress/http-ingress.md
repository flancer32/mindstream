# HTTP Ingress

- Path: `ctx/docs/architecture/ingress/http-ingress.md`
- Template Version: `20260619`
- Changed: `20261215`

## Boundary

One controlled external HTTP boundary receives read/write requests through a reverse proxy and routes them into the backend. No direct external application access except dev/test contours. Required technologies: [deployment](../../environment/deployment.md), [web runtime](../../environment/runtime/web-server.md).

Ingress delivers browser read models and accepts valid statistical write events, not batch or operational commands. No domain decisions, state ownership, identifier generation, entity lifecycle, authentication, authorization or role handling.

Write paths requiring source identification accept only registered anonymous identities; ingress neither generates UUIDs nor treats identity as a subject. [Attention write ingress](attention-write-ingress.md) defines the specialized statistical write path. Transport formats and dispatcher contracts belong to Code.
