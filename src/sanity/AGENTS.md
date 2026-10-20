# Sanity (content reads, Studio config, types)

## Overview

Everything the site needs to read managed content from Sanity, plus the config the embedded Studio at `/studio` uses. Public pages read cached, published content that a signed publish webhook refreshes by `_type` tag. Drafts and live updates only exist while an editor has draft mode on.

## Key files

| File | Owns |
|---|---|
| `env.ts` | Reads and validates the `NEXT_PUBLIC_SANITY_*` vars (throws a clear error pointing at `.env.example`) |
| `lib/client.ts` | The base client: published perspective, CDN on, stega off |
| `lib/live.ts` | `defineLive` (`sanityFetch`, `SanityLive`) and `getDynamicFetchOptions()` for draft mode |
| `lib/fetch.ts` | `fetchSanity()`, the one cached read (`'use cache'`, `cacheTag(...tags)`, `cacheLife('max')`) |
| `lib/queries.ts` | Every GROQ query, written with `defineQuery` |
| `lib/fragments.ts` | Shared GROQ pieces (visibility, market, order, image, SEO fallback) interpolated into the queries |
| `lib/params.ts` | `listParams()`, the params every list query declares |
| `lib/image.ts` | `urlFor()` image URL builder, `ImageProjection`, and `sanityImageSrc()` (the cropped base URL, capped at `maxImageWidth`) |
| `lib/image-loader.ts` | The `next/image` loader set in `next.config.ts`; see `src/lib/media/AGENTS.md` |
| `schemaTypes/` | One file per document or object type; `index.ts` exports them all |
| `schemaTypes/shared/` | Field builders (market, visible, order, show on home, slug), paired language fields and validation rules every type reuses |
| `structure.ts` | Studio desk structure (singletons and grouped lists) |
| `types.ts` | TypeGen output. Generated, never edit by hand |

## Commands

```bash
npm run typegen   # schema extract + typegen generate, rewrites src/sanity/types.ts
```

Run it after any change to a schema type or a query, and commit `types.ts` (`schema.json` stays gitignored).

```bash
npm run seed      # replace the `development` dataset with seed/seed.ndjson
```

## Conventions

- Every content read goes through `fetchSanity()` with `tags` set to every document `_type` the query touches. A missing tag means that page never refreshes when the type is published.
- Call `fetchSanity()` straight from a server component. Never wrap it in another `'use cache'` function.
- Draft mode, cookies and other request time values are read by `getDynamicFetchOptions()` in a small uncached component under `<Suspense>`, then passed into `fetchSanity()`.
- Queries live in `lib/queries.ts` and use `defineQuery`, so TypeGen types the result.
- Pick a language only as `select($locale == "ar" => x.ar, x.en)`; ESLint rejects `x[$locale]` and an `"en"` arm in `lib/` (spec 0002, AC-20).
- Language, market and visibility rules come from `lib/fragments.ts`; no query writes its own. Fragments stay plain string constants so TypeGen can read every query.
- The language list comes from `src/lib/i18n/editions.ts` (shared with the site); listable types build their common fields from `schemaTypes/shared/`.
- New schema types go in their own file under `schemaTypes/` and are added to `index.ts`.
- No write token in the app. Agents draft content through the Sanity MCP server; a human publishes.

## Gotchas

- `NEXT_PUBLIC_*` values are inlined at build time, so `env.ts` reads each one by its literal name (no `process.env[name]` lookups).
- `sanity.cli.ts` loads env with `loadEnvConfig` from `@next/env`; the Sanity CLI does not see `.env.local` on its own.
- The publish webhook is registered on `production` only. On Preview (the `development` dataset) changes show through draft mode Live or a redeploy.

## Agent skills

- [sanity-best-practices](../../.agents/skills/sanity-best-practices/): `sanity-io/agent-toolkit`, schemas, GROQ, TypeGen, Visual Editing, Next.js integration
- [content-modeling-best-practices](../../.agents/skills/content-modeling-best-practices/): `sanity-io/agent-toolkit`, schema shape and content architecture
- [sanity-singletons](../../.agents/skills/sanity-singletons/): `sanity-io/agent-toolkit`, fixed id documents like site settings
- [portable-text-serialization](../../.agents/skills/portable-text-serialization/): `sanity-io/agent-toolkit`, rendering rich text

## Related specs

- [0001 Stack and architecture](../../docs/specs/0001-stack-architecture/index.md)
- [0002 Content model](../../docs/specs/0002-content-model/index.md)

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
