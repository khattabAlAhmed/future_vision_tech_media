# i18n (editions, paths, switches, 404s)

## Overview

The site has four editions, each a language paired with a market: `/ar` (Arabic, Yemen), `/en` (English, Yemen), `/sa` (Arabic, Saudi Arabia), `/sa-en` (English, Saudi Arabia). The first URL segment is the `[edition]` root param, so `<html lang dir>` comes from the route. Governed by [spec 0003](../../../docs/specs/0003-languages-rtl-market-routing/index.md) and its child spec [0003/0001](../../../docs/specs/0003-languages-rtl-market-routing/0001-edition-not-found-pages.md).

## Key files

| File | Owns |
|---|---|
| `editions.ts` | The one table pairing language, market, direction, hreflang and OG locale. No server imports (the Studio schemas import it) |
| `paths.ts` | Pure path helpers: `editionPath`, `swapEdition`, `notFoundPath`, `classifyPath` (what the proxy does), `marketsFor`, `buildAlternates` (canonical and hreflang, used by `src/lib/seo/metadata.ts`) |
| `current.ts` | `getEdition()`, the edition from the root param (server components only) |
| `dictionary.ts`, `dictionaries/` | All UI text, one file per language checked against one shape |
| `accept-language.ts` | The small `Accept-Language` matcher the proxy uses |
| `not-found-response.ts`, `bilingual-not-found.ts` | Real 404s with a server rendered body, plus the constant fallback HTML |
| `../../proxy.ts` | Redirects `/` and the exact `/sa/en` typo, answers 404 for unknown editions. Never rewrites |
| `../../components/i18n/` | Language and market switches, `EditionLink` (sets the `fv_edition` cookie), not found page bodies |
| `../../app/(site)/[edition]/` | The edition root layout, the pages under `(pages)/`, the reserved `not-found` pages and the `[...missing]` catch-all route handler |

## Conventions

- Never build `/${edition}` by hand; use the helpers in `paths.ts`.
- A new language or market goes in `editions.ts` only. Everything else reads that table.
- UI text goes in both dictionaries; a missing key fails `npm run typecheck`. Saudi wording comes from the CMS, not the dictionaries.
- Canonical and hreflang take `path` from the page's own segments and params, never from headers. `metadataBase` comes from `NEXT_PUBLIC_SITE_URL`.
- Switches are plain `<a>` links (a full page load, since `<html lang dir>` changes).
- `fv_edition` is only read by the proxy on `/`. No page reads it, and nothing redirects by location.
- URL level 404s are decided before rendering, by the proxy or `[...missing]/route.ts`, which serve the prerendered reserved not found page with status 404. In tree `notFound()` must run outside any `<Suspense>`, or the status stays 200.

## Tests

- `*.test.ts` beside the helpers (Vitest), including `rtl-lint.test.ts` for the physical class lint rule.
- `e2e/editions.spec.ts` (Playwright) across all four editions; `npm run test:e2e:prod` checks 404 statuses and bodies on a production build.

_Drafted by /sync from the introducing change, worth a quick human pass._
