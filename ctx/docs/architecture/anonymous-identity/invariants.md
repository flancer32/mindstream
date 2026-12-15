# Anonymous Identity

- Path: `ctx/docs/architecture/anonymous-identity/invariants.md`
- Template Version: `20260619`
- Changed: `20261215`

## Identity

Anonymous identity is a passive technical identifier of the source of statistical signals, not a user, subject, profile or participant. A standard UUID is generated only in the frontend and bound to one browser profile. It carries no authentication, access rights, user state or personalization authority.

## Registration

Server registration is explicit, records existence of the UUID only, and is idempotent. No implicit registration through an attention event. The server rejects unregistered attention; the browser transmits only after successful registration confirmation, not mere acceptance for delivery. Failure must not be reported as success. Local attention and personalization remain independent of registration and network availability.

## Write Path And Lifecycle

Attention events identify a registered UUID, publication, fixed event type and UTC timestamp. Identity serves linking, deduplication and statistical aggregation only; no identity read API. Durable deduplication follows [storage invariants](../attention/storage-invariants.md).

Lifecycle: no frontend UUID (not generated or removed), registered UUID without events, registered UUID with events. Eventless identities may be removed by TTL; removal is irreversible and loses access to associated accumulated data.

No association with IP addresses, user-agent strings or personal data. Do not treat identity as a user or use it for personalization.
