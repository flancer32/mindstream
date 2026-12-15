# Product Domain Model

- Path: `ctx/docs/product/domain.md`
- Template Version: `20260605`
- Changed: `20261215`

## Publication Corpus

The corpus is shared across all readers and contains external publications, annotations, overviews and embeddings. Publications remain external source objects. Semantic representations are the basis for embeddings and attention interpretation.

Each publication and its associated data are retained for 100 days from publication, or from first discovery when the publication date is unavailable.

## User Participation

The reader owns the browser context, local interest profile and personal feed projection. The participation profile binds that context to collective statistics through a profile UUID, not an account. Access and registration follow [MVP scope](constraints/mvp-scope.md).

## Attention And Interest

Positive attention contributes to the browser-local interest profile and vector; registered participation also permits collective attention statistics. Server-side statistics belong to the shared product contour.

## Personal Feed Projection

The feed is derived from the corpus, semantic representations and local attention-derived preference state, using similarity. UUID participation is not required. The feed is not a durable shared object; its ordering and exclusion of collective statistics follow [MVP scope](constraints/mvp-scope.md).

Terminology: [glossary.md](glossary.md).
