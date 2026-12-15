# Mindstream — Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Template Version: `20260702`
- Changed: `20261215`

## Purpose

This document defines the architectural form of the Mindstream MVP: its architectural axes, contours, the boundary between the system and the external environment, and the base flow invariants, without moving into implementation, API, SQL, or user interface details.

The architecture is derived from product meaning and MVP constraints and does not introduce new product entities.

For detailed state authority, integrations, constraints, decisions and domain-specific flow contracts, follow [AGENTS.md](AGENTS.md).

---

## Architectural Axes

- **Content Collection** — the technical set of publications and their derived representations shared by all reading contexts.
- **Attention** — statistical observation signals captured in the browser context as write facts.
- **Anonymous Identity** — the architectural write-path projection of a profile UUID as a technical identifier for the source of attention signals; not a subject and not an independent product user model.

---

## Architectural Contours

- **ingress** — the external boundaries that accept read/write requests.
- **data flow** — the permitted data flows between contours.
- **storage** — the canonical storage of the Content Collection and attention statistics.
- **runtime** — the execution boundary of server contours without implementation specifics.

---

## System Boundary And External Environment

The Mindstream system includes the server-side Content Collection contours, the attention-signal storage contour, and the browser-side contour that captures attention signals.

The external environment includes publication sources, LLM and embedding services, the network, and execution infrastructure.

### Ingress Boundaries

Interaction between the external environment and the system happens through architectural ingress boundaries:

- `ingress/http-ingress.md` — the HTTP boundary for read/write requests.
- `ingress/attention-write-ingress.md` — the write-only boundary for attention signals.

---

## Architectural Blocks

The main architectural blocks of Mindstream are:

- ingress boundaries that admit requests, events, and background processing entry points
- content collection processing that acquires and normalizes source material
- attention processing that derives browser-local interest scores and separately records registered attention facts
- storage authority that persists durable system truth
- browser-facing delivery surfaces that expose read models and interaction endpoints
- external AI and source-system dependencies that remain outside the system boundary

This is not code structure.

## Responsibility Boundaries

- ingress boundaries validate and route work but do not become durable state owners by themselves
- collection and attention areas transform or interpret information within bounded responsibilities
- storage remains the durable authority boundary for persisted truth
- browser delivery surfaces project existing state and processing outcomes without becoming an independent source of truth
- external systems provide input or enrichment capabilities but do not own internal architectural authority

---

## Architectural Diagram

![Mindstream architecture contours](../../assets/architecture/mindstream_arch_conturs.svg)

The diagram is explanatory and does not define implementation or technology choices.

---

## Data Flows And Directionality

- **Content Collection flows** run only inside server contours and form the sequence `ingestion → content processing → storage`.
- **Attention flows** move from the browser contour into storage and are write-only.
- Attention signals may be transmitted only when a registered anonymous identity exists.

---

## Major Flows

The architecture is organized around a predominantly one-directional server-side pipeline.

- content collection flow gathers source material into the system boundary and prepares it for downstream processing
- enrichment flow derives machine-oriented representations such as summaries and embeddings from collected material
- attention flow records deliberate reading actions; local attention forms the browser interest profile and registered attention contributes separately to collective statistics
- delivery flow serves user-facing read models and interaction endpoints without redefining upstream truth

The delivery flow serves the shared chronological publication sequence or one processed publication addressed by its stable permalink. Both read the same authoritative corpus state. Browser-local interest scores determine highlighting and optional visibility, never ordering. Collective attention statistics are not an input to delivery or local scoring in the MVP.

Detailed flow slices may be expanded in `data-flow/`, `ingress/`, and other deeper architecture documents.

## Flow Boundaries

For the main flows:

- ingress starts at explicit HTTP or background-entry boundaries
- content collection and enrichment operate inside server-side processing areas
- durable decisions are committed only at the storage and state-authority boundaries
- browser-visible responses terminate at read-model and API delivery surfaces

## Failure And Recovery

Architectural failure handling is expected to keep ingestion, enrichment, and attention processing isolated enough that one failing route does not silently redefine system truth.

Recovery should preserve traceability back to authoritative stored state rather than normalize inconsistent derived artifacts.

Describe visible failure behavior and handling required by accepted requirements, demonstrated problems, or meaningful identified risks. Preserve security, integrity, and accepted invariants; do not introduce speculative recovery mechanisms.

---

## MVP Architectural Invariants

- The Content Collection is canonical state and does not depend on attention signals.
- Attention signals do not trigger recalculation of the Content Collection and do not create global feedback loops.
- Anonymous identity records the source of attention as a technical entity and is not used for personalization at the architectural level.

---

## Document Boundary

This overview does not describe publication sources, processing algorithms, storage and transport formats, API contracts, UI/UX, or runtime engineering decisions.

---

## Summary

The Mindstream MVP architecture is defined by three axes (Content Collection, Attention, Anonymous Identity), explicit ingress boundaries, and one-way data flows in which storage records the canonical Content Collection state and attention statistics without reactive feedback loops.
