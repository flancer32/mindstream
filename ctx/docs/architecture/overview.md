# Mindstream — Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Template Version: `20260702`
- Changed: `20261215`

## Axes

- Content Collection: shared canonical publications and derived representations.
- Attention: local interest formation and browser-originated statistical write facts.
- Anonymous Identity: technical source identifier for registered attention, not a subject or independent user model.

## Contours And Authority

Ingress admits HTTP requests and background processing; data flows connect bounded processing areas to storage and delivery. Collection normalizes source material; attention derives local scores and separately records registered facts. Storage owns durable state; runtime is the server execution boundary. Browser-facing delivery projects read models without independent authority.

The system includes browser attention and server collection/storage contours. Publication sources, AI services, network and infrastructure are external; they provide input or enrichment, not internal state authority.

![Mindstream architecture contours](../../assets/architecture/mindstream_arch_conturs.svg)

The diagram is explanatory, not a technology or implementation contract.

## Major Flows

- [Collection](data-flow/content-collection.md): server-only ingestion → processing (summaries, embeddings) → storage.
- [Attention](data-flow/attention.md): browser-local interest scoring; confirmed registered attention transfers one way to statistics. No reverse effects on corpus or local projection.
- [Delivery](integration.md): chronological shared feed or a single processed publication by permalink, both from canonical corpus state. Browser-local interest scores affect highlighting and optional visibility, never ordering.

Durable commits occur at the storage authority; browser responses terminate at delivery boundaries. [HTTP ingress](ingress/http-ingress.md) and [attention write ingress](ingress/attention-write-ingress.md) define external entry.

## Failure And Recovery

Isolate ingestion, enrichment and attention failures; recovery preserves traceability to authoritative stored state rather than accepting inconsistent derived artifacts. Visible failure handling follows accepted requirements and demonstrated risks, preserving integrity and security without speculative recovery.

Detailed authority, integration and constraint contracts: [architecture map](AGENTS.md).
