# Code — Publication Statuses

- Path: `ctx/docs/code/publication-statuses.md`
- Template Version: `20260619`
- Changed: `20261215`

## Status Registry

- `extract_pending` — ingestion; the publication is registered and waiting for Markdown-text extraction.
- `extracted` — ingestion; the publication Markdown text has been extracted and saved.
- `extract_failed` — ingestion; temporary failure during Markdown-text extraction.
- `extract_broken` — ingestion; Markdown-text extraction is considered impossible.
- `summary_ready` — processing; the Markdown annotation and Markdown overview have been produced.
- `summary_failed` — processing; generation of the Markdown annotation and overview failed.
- `embedding_pending` — processing; the publication is waiting for embedding calculation.
- `embedding_done` — processing; the annotation and overview embeddings have been saved. This status claims publication readiness; delivery must independently validate both representations and embeddings according to the [delivery boundary](../architecture/integration.md#internal-contracts).
- `embedding_failed` — processing; embedding calculation failed.

## Allowed Transitions

- `extract_pending` -> `extracted`.
- `extract_pending` -> `extract_failed`.
- `extract_pending` -> `extract_broken`.
- `extract_failed` -> `extract_pending`.
- `extracted` -> `summary_ready`.
- `extracted` -> `summary_failed`.
- `summary_ready` -> `embedding_pending`.
- `embedding_pending` -> `embedding_done`.
- `embedding_pending` -> `embedding_failed`.

## Transition Invariants

- `extract_broken` is a terminal state of the ingestion contour.
- `summary_failed` and `embedding_failed` are terminal for normal processing, not for explicit operator-authorized maintenance.
- Only explicit trusted maintenance may restore a failed summary to `extracted`, restore a failed embedding to `embedding_pending`, or invalidate successful derived artifacts for regeneration. Summary regeneration returns the publication to `extracted` and invalidates dependent embeddings; embedding-only regeneration returns it to `embedding_pending`. The publication is not feed-eligible until it reaches `embedding_done` with complete and consistent required artifacts again. Publication identity and attention references are preserved.
- Any transition outside the normal registry and these explicit maintenance exceptions is invalid.
