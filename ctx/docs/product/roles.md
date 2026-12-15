# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Template Version: `20260605`
- Changed: `20261215`

## Reader

Reads the shared corpus through one browser context. Owns the local interest profile, personal feed and participation identity; may contribute collective attention under [MVP scope](constraints/mvp-scope.md). Does not own the corpus or other readers' projections.

## Product Runtime

Owns the shared corpus, semantic representations and collective statistics. Ingests publications, derives semantic artifacts and maintains statistics without claiming authority over individual reading decisions.

## Operator

Maintains the corpus through trusted server-side CLI operations, including importing prepared publications with source attribution, initiating processing and maintenance. Does not own readers' profiles or reading decisions. No dedicated browser interface or public upload endpoint.

No role has social moderation or editorial authority over user-to-user interaction.
