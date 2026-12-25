# SEO (metadata, structured data, sitemap, llms.txt, redirects)

## Overview

Search and AI reader basics, built once and reused by every page. Governed by [spec 0006](../../../docs/specs/0006-seo-ai-readability/index.md). Only the Production build can be indexed; every other build answers `noindex`.

## Key files

| File | Owns |
|---|---|
| `metadata.ts` | `pageMetadata()`, the one way a page builds its `Metadata` (title template, description, share image, canonical, hreflang, OG locale, robots) |
| `share-image.ts` | `shareImageUrl()`, the 1200×630 JPEG share image from a Sanity image |
| `share-art.ts` | The art share images (spec 0020.4): `SHARE_ART_VERSION` (bump it when the art, a title or the brand name changes), the kinds and their URL, used when neither the page nor the site default has a CMS image |
| `share-drawing.ts`, `share-card.tsx`, `arabic-visual.ts` | What `/api/share/[kind]` draws: the rendered emblems (`src/assets/art/`, made by `npm run art:export`) or the mark, the card, and Arabic shaping (satori cannot lay out Arabic) |
| `indexable.ts` | `isIndexable()` (true only when `VERCEL_ENV === "production"`, read on call) and `noindexRobots` |
| `routes.ts` | The SEO route registry: every indexable page, feeding `sitemap.xml` and `llms.txt` |
| `sitemap.ts`, `llms.ts` | Pure builders behind `src/app/sitemap.ts` and `src/app/llms.txt/route.ts` |
| `json-ld/` | Pure structured data builders (Organization, WebSite, Breadcrumb, Service, FAQPage, ItemList, CreativeWork), typed with `schema-dts`, exported from `index.ts` |
| `redirect-match.ts` | `matchRedirect()`, pure matching shared by the proxy and the server |
| `redirects.ts` | `getRedirects()` (cached, `redirect` tag) and `redirectOrNotFound()` for dynamic pages whose item is missing. `server-only` |
| `../../components/seo/json-ld.tsx` | `<JsonLd>`, the only way structured data reaches a page (escapes `<`) |
| `../../app/sitemap.ts`, `../../app/robots.ts`, `../../app/llms.txt/`, `../../app/api/redirects/` | The routes; the proxy reads redirects through `/api/redirects` |
| `../../../next.config.ts` | Adds `X-Robots-Tag: noindex, nofollow` to every response outside Production |

## Conventions

- Every page under `(pages)` calls `pageMetadata(` in `generateMetadata` and has exactly one entry in `routes.ts`, or sits on the noindex allowlist in `seo-contract.test.ts` and sets `robots: { index: false }`. The Vitest guard fails otherwise.
- Structured data goes through the `json-ld/` builders and `<JsonLd>`, never a hand written script tag. No builder may emit price, offer, rating or review keys (`builders.test.ts`).
- A service page gets all its nodes from `servicePageNodes()` (service, page, breadcrumb through its side, questions), shared page or main page alike (spec 0023, AC-5).
- The lines under a main page's service in `llms.txt` come from `llmsServicesQuery`, read only by that route. Do not add them to `seoRoutesQuery`, which the sitemap reads too.
- A new content type with pages adds a `content` entry to `routes.ts`; its sitemap and `llms.txt` lines then follow on their own.
- A fixed listing that must not exist while its content is empty sets `requires: "<type>"` (for example `/work`); `fixedRouteLive()` then leaves it out of the sitemap and `llms.txt`, the page answers 404, and its nav item sets the same `requires`.
- Redirects are checked only on a path that would otherwise 404 (proxy not found branch, `[...missing]` route, `redirectOrNotFound()`). A live page is never redirected. One hop, 2 second timeout, then a normal 404.
- Fixed words in `llms.txt` and breadcrumbs come from the dictionaries (`dictionary.seo`), never inline strings.
- Origins come from `getSiteUrl()` (`NEXT_PUBLIC_SITE_URL`); deploy Production from git only, since a promoted Preview build stays `noindex`.

## Tests

- `*.test.ts` beside the helpers, including `seo-contract.test.ts` (page contract guard) and `json-ld/builders.test.ts` (forbidden keys).
- `e2e/seo.spec.ts`: the sitemap walk, `robots.txt`, `llms.txt` and redirects; `npm run test:e2e:prod` covers the Production behavior.

_Drafted by /sync from the introducing change, worth a quick human pass._
