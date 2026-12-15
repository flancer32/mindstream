# Runtime Environment — MVP

- Path: `ctx/docs/environment/runtime.md`
- Template Version: `20260619`
- Changed: `20261215`

## Execution Platform

Server on VPS, Node.js LTS 22+ compatible with selected DEM packages; client on modern evergreen browser. PostgreSQL 16+ with pgvector. No serverless, legacy-browser support or offline mode. Dev/prod may differ in access parameters and settings; no region, provider or OS restrictions.

## Data And Integrations

One shared PostgreSQL server store; native publication vectors through pgvector ([provisioning and restore](setup/postgresql.md)). Browser-local state in localStorage, publication-vector cache in IndexedDB. Isolation follows browser execution contexts.

External APIs are limited to LLM usage via an OpenAI-compatible provider and native fetch. No SaaS auth, analytics or queues. Minimize dependencies; direct dependencies require human approval.

## Scale And Privacy

Tens to hundreds of users; one user per browser context. No fixed CPU, memory or latency limit. Only anonymous statistics collected; no sensitive personal data stored. No additional compliance-driven constraints specified.

See [web runtime](runtime/web-server.md), [code conventions](../code/conventions.md) and [product UI](../product/experience/ui.md).
