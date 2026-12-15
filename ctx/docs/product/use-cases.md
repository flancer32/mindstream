# Product Use Cases

- Path: `ctx/docs/product/use-cases.md`
- Template Version: `20260605`
- Changed: `20261215`

| Goal | Roles | Expected outcome |
| --- | --- | --- |
| Entry and orientation | Reader | Access the shared corpus and understand the product without a UUID. |
| Profile participation | Reader | Bind the browser context to a registered UUID for collective attention participation. |
| Semantic reading | Reader | Assess relevance using annotation and overview or open the original directly; meaningful actions contribute positive attention. |
| Publication sharing | Reader | Share a stable URL whose recipient sees the same processed publication with overview open, independent of the sender's projection. |
| Personal feed formation | Reader, Product Runtime | Local interest scoring improves orientation while preserving chronological order. |
| Interest-threshold projection | Reader, Product Runtime | One cutoff identifies matches and optionally hides below-threshold loaded publications after profile activation; hidden cards are immediately restorable without changing the shared corpus or other readers' access. |
| Corpus maintenance | Operator, Product Runtime | Trusted CLI maintains the corpus, imports prepared external publications and preserves attribution without a public upload or maintenance interface. |

The lifecycle begins with corpus access, continues through semantic reading and optional UUID participation, and repeats through attention-driven local projection. Temporary reading decisions remain local unless expressed as valid registered attention signals. Registered participation and updated collective statistics are durable outcomes.

Binding restrictions: [MVP scope](constraints/mvp-scope.md). Reading orientation, not social or editorial interaction, is the product outcome.
