# Code CLI — Command Tree

- Path: `ctx/docs/code/cli/command-tree.md`
- Template Version: `20260619`
- Changed: `20261215`

## Purpose

This document defines the canonical space of allowed CLI commands for the Mindstream backend application. It specifies command hierarchy, purpose, and input form. It is normative, and CLI code must match this registry.

## Command Registry

```text
ingest:discover:habr
ingest:extract:habr
ingest:import
maintenance:retention
process:generate:embeddings
process:generate:summaries
web:start
```

Commands absent from this hierarchy are invalid.

### `ingest:discover:habr`

Contour: ingest.

Purpose: discover publications from the Habr RSS feed and register them as known publications without loading text and without starting processing.

Parameters: none.

Constraints:

- uses a hardcoded Habr RSS source URL;
- performs only discovery;
- does not fetch HTML;
- does not extract publication text;
- is idempotent;
- may be rerun without changing the result;
- does not start processing and does not affect runtime.

### `ingest:extract:habr`

Contour: ingest.

Purpose: fetch Habr publication HTML and extract Markdown text within the ingestion contour without starting later processing stages.

Parameters: none.

Constraints:

- extracts Markdown only for publications awaiting extraction;
- stores HTML and Markdown as temporary ingestion artifacts;
- uses Habr-specific extraction;
- is idempotent and may be rerun without changing the result;
- does not start processing and does not affect runtime.

### `ingest:import`

Contour: ingest.

Purpose: import one prepared external publication from a local JSON file, retaining its source attribution and entering the existing summary-processing pipeline.

Parameter: required `file` path, relative to the invocation directory.

The object contains `source` (`id`, `code`, `name`, `url`), article `url`, `title`, optional `publishedAt` (ISO timestamp), and `markdown`. When `publishedAt` is absent, the import time is the first discovery time used by retention. Imports at least 100 days old are rejected. Source identifiers are stable operator-assigned integers above 1; identifier 1 remains reserved for Habr. Source identifiers, codes, and URLs must not be reassigned. URLs must use HTTP or HTTPS without embedded credentials. Existing publications are left unchanged on repeated import. New publication and extracted text are inserted in one transaction, with status `extracted`. No downstream processing is started.

Example input:

```json
{
  "source": {"id": 2, "code": "journal", "name": "Independent Journal", "url": "https://example.org/"},
  "url": "https://example.org/articles/first",
  "title": "A publication worth reading",
  "publishedAt": "2026-09-07T09:00:00Z",
  "markdown": "The complete prepared article text."
}
```

The operator runs `npm exec -- teq ingest:import article.json`, followed separately by `npm exec -- teq process:generate:summaries` and `npm exec -- teq process:generate:embeddings`. The last two commands use the configured AI services and make successfully processed material eligible for the existing feed.

### `maintenance:retention`

Contour: maintenance.

Purpose: remove publications whose publication date, or first discovery date when the publication date is unavailable, is at least 100 days old.

Parameters: none.

Constraints:

- removes the publication and relies on declared foreign-key cascades for its extracted content, summaries, embeddings, and publication-specific attention;
- preserves sources and anonymous identities;
- can be rerun safely and can be scheduled through the host's existing task scheduler;
- does not reset publication ID allocation.

### `process:generate:embeddings`

Contour: processing (engineering).

Purpose: compute publication embeddings from already generated semantic representations, overview and annotation, for every publication whose embeddings are still missing.

Parameters: none.

Constraints:

- processes only publications that already have **both** Markdown artifacts, overview and annotation;
- computes exactly two embeddings: one for the Markdown overview and one for the Markdown annotation;
- the only text sources are the Markdown overview and Markdown annotation stored in the database;
- is strictly idempotent and does not recompute existing embeddings;
- successful embeddings are stable under normal processing; recomputation is permitted only through explicit operator-authorized maintenance, outside this command's normal selection;
- on failure, the command logs the error, moves the publication to an error state, and blocks it from runtime;
- publications without **both** successful embeddings are not ready and do not participate in runtime;
- the command does not start runtime or later processing stages;
- the command is non-interactive and accepts no input parameters.

### `process:generate:summaries`

Contour: processing (engineering).

Purpose: generate publication semantic representations, overview and annotation, for all publications where those representations do not yet exist.

Parameters: none.

Constraints:

- processes **only** publications that do not yet have annotation and overview;
- generation is based **strictly on normalized publication Markdown**;
- the source of the publication does not influence the result;
- for one publication, **both** artifacts are always generated: overview first, then annotation within the same LLM dialogue;
- successful semantic representations are stable under normal processing; regeneration is permitted only through explicit operator-authorized maintenance, outside this command's normal selection;
- on failure, the command logs the error, moves the publication to an error state, and prevents it from entering the user feed;
- publications without successful annotation and overview are not ready and do not participate in runtime;
- the command does not start embeddings, runtime, or other later stages;
- the command is non-interactive and accepts no input parameters.

### `web:start`

Contour: runtime.

Purpose: start the backend application in web-server runtime mode through the dependency-owned Teq Web command.

Parameters: none.

Constraints:

- is not a result-bearing operation;
- does not imply normal completion;
- is not used in the maintenance contour.

## Explicit Processing Maintenance

The operator may explicitly recover failed processing or authorize regeneration of successful derived artifacts through trusted server-side maintenance. Normal generation commands keep their idempotent selection and do not implicitly retry terminal failures or invalidate successful artifacts. Maintenance preserves publication identity and attention references, invalidates embeddings dependent on changed semantic representations, and keeps incomplete or inconsistent artifacts ineligible for delivery. It follows the publication status and scoring-vector revision contracts. The current command registry does not define a dedicated regeneration or recovery command; any new command requires an explicit CLI contract before implementation.

## General CLI Command Invariants

Command selection uses the complete colon-delimited `id` as its sole public name. No command path, tree traversal, or space-separated command form exists.

For all application CLI commands:

- commands are strictly non-interactive;
- commands are deterministic under fixed environment and data;
- commands run in a trusted contour;
- commands do not terminate the process directly.

## Document Boundary

This document does not describe command business logic, execution algorithms, side effects, code implementation, internal service-call order, or output format. Any change to CLI command space requires explicit change to this document.
