# Code Configuration — Structure

- Path: `ctx/docs/code/configuration/structure.md`
- Template Version: `20260619`
- Changed: `20261215`

CFG keys use `NAMESPACE__PARAMETER`. `Mindstream_Back_App_Configuration` projects `TEQFW_WEB` transport settings and `MINDSTREAM` LLM settings; DEM-RDB owns database settings.

The only accepted object structure is:

```text
server:
    port
    type
llm:
    apiKey
    baseUrl
    generationModel
    embeddingModel
```

Names are contractual. Access follows [configuration.md](../configuration.md). Evolution requires explicit context and synchronized code changes; additions may extend a section or introduce a section.
