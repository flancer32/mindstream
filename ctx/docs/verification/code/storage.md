# Storage Verification

- Path: `ctx/docs/verification/code/storage.md`
- Changed: `20261215`

Primary declaration: [schema](../../code/storage/schema.md); related [storage lifecycle](../../code/storage/overview.md) and [attention invariants](../../architecture/attention/storage-invariants.md).

## Required Observations

Focused integration checks use isolated disposable PostgreSQL with pgvector; no production mutation.

- Verify declared FK actions: source delete restriction, key-update propagation, deletion of direct dependents of publications and identities.
- Verify accepted attention types and rejection of invalid direct SQL inserts and updates.
- Reopen accepts matching layout, rejects missing/divergent FK and CHECK constraints before writes, including changed definitions under expected names. Check transactional rollback.
- Verify both native `vector(1536)` columns and float32 round trip through DEM-RDB.
- Initialization fails before writes if vector type is unavailable on application search path; reopen rejects incompatible vector column.
- Duplicate writes preserve original vectors; duplicate attention writes preserve server-assigned UTC first-recording time. Compare each exposed float32 scoring-vector component with the stored overview vector. Verify invalid required overview or annotation embeddings are never treated as successful scoring data.

These checks observe storage behavior in the tested database and configuration; they do not establish production readiness or browser behavior.
