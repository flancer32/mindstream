# Attention Storage Data Model

- Path: `ctx/docs/architecture/storage/attention-storage-model.md`
- Template Version: `20260619`
- Changed: `20261215`

## Logical Storage Model

The relational storage model realizes the integrity rules in [attention storage invariants](../attention/storage-invariants.md). The physical schema and persisted identifiers belong to [the code schema declaration](../../code/storage/schema.md); the database platform belongs to [the runtime environment](../../environment/runtime.md).

- Anonymous Identity: generated internal key, required unique browser-supplied UUID, and required UTC registration time.
- Publication Reference: required identifier of an existing Content Collection publication, using that publication's key.
- Attention State: required references to the internal identity key and the publication key, required attention type, and required UTC time of first recording.

The identity UUID is resolved before storing an attention state. The logical uniqueness key is identity, publication, and attention type; repeated submissions do not mutate the stored state. The allowed attention classes are defined by [attention write ingress](../ingress/attention-write-ingress.md).

Deleting a publication or anonymous identity cascades to its dependent attention states. Other retention, immutability, deduplication, and derived-statistics constraints belong to [attention storage invariants](../attention/storage-invariants.md).
