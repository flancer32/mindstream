# Code Layer — Overview

- Path: `ctx/docs/code/overview.md`
- Template Version: `20261205`
- Changed: `20261215`

Mindstream is an executable Node.js application, not an embeddable library. Server runtime and maintenance share its entry point. Separate startup, server/API logic, static browser assets and tests; no alternative entry points or mixing startup and application responsibilities.

Code realizes accepted Product, Architecture and Environment declarations; undocumented meaning-bearing assumptions, speculative functionality and implicit scope expansion are defects. Resolve missing or conflicting meaning in context, not by inventing code-level defaults.

External computational services remain infrastructure integrations, not domain subsystems or additional architectural flows. Exactly one thin client encapsulates all LLM API access using native fetch, without domain interpretation; no direct SDK, HTTP client or other LLM access elsewhere.

Engineering contracts: [code map](AGENTS.md); testing: [testing.md](testing.md).
