# 0003. Languages, RTL and market routing through one edition segment

**Date**: 2026-10-17
**Status**: Accepted

## Summary

The site has four versions, called editions: `/ar` and `/en` for the default (Yemen) market, and `/sa` and `/sa-en` for Saudi Arabia. The first part of the URL is one segment that sets the language, the text direction and the market together. That gives one set of page files, no URL rewriting, and switches that only swap the first segment. The bare domain sends visitors to their language (or their last chosen edition) and never looks at location. UI text lives in two typed dictionaries, so a missing translation fails the build, and a lint rule blocks left/right styling so RTL never breaks.

## Structure

- [0001-edition-not-found-pages.md](0001-edition-not-found-pages.md): how unknown editions and missing paths become real 404 pages with a server rendered body (the proxy checks the edition, a catch-all route handler takes unmatched paths, both serve a prerendered not found page with status 404). Refines AC-2 and AC-12, adds AC-14, and replaces the "Unknown first segment" and "404 status rule" decisions below.

## Requirements

**User stories**:
- As an Arabic speaking visitor, I want the site in Arabic, right to left, at its own URL, so that it reads naturally and I can share the link.
- As a Saudi visitor, I want a fixed `/sa` version in Arabic or English, so that I see Saudi priorities without being forced there by my location.
- As any visitor, I want to switch language or market and stay on the same page, so that I never lose my place.
- As a returning visitor, I want the bare domain to remember the edition I picked, so that I land where I left off.
- As a developer, I want the edition, locale, market and UI text available from one typed module, so that no page hardcodes a language or market.

**Acceptance criteria**:
- **AC-1**: Exactly four editions exist, each as the first URL segment: `ar` (Arabic, market `ye`, `rtl`), `en` (English, `ye`, `ltr`), `sa` (Arabic, `sa`, `rtl`), `sa-en` (English, `sa`, `ltr`). Each renders `<html lang dir>` with `lang` = the language only (`ar` or `en`) and `dir` from the language. Every content query on the page receives the edition's `locale` and `market`; no file passes a hardcoded `market`.
- **AC-2**: All four editions are prerendered at build. Any other first segment returns HTTP 404 with a bilingual not found page in the HTML (readable without JavaScript), on a production build. The full, checkable text is in [0001-edition-not-found-pages.md](0001-edition-not-found-pages.md).
- **AC-3**: Every page file exists once, under `src/app/(site)/[edition]/`. The public URL is the file path: no rewrites in `next.config.ts` or `proxy.ts`. Path words after the edition are English and identical across editions (`/ar/services/web-development`, `/sa-en/services/web-development`).
- **AC-4**: `GET /` (and `HEAD /`) answers with a 307 redirect to `/<edition>`, keeping any query string, chosen in this order: a valid `fv_edition` cookie; else the best of `ar` or `en` from `Accept-Language`; else `/ar`. Parsing: match on the primary subtag (`ar-SA` counts as `ar`, `en-GB` as `en`), skip `q=0`, `*` and malformed entries, take the highest q, and break ties by the order listed. The redirect response itself carries `Cache-Control: private, no-store` and `Vary: Accept-Language, Cookie`. It never reads IP, country or any geo header. An invalid cookie value is ignored. On `/` the proxy only redirects; on other page paths it only redirects `/sa/en` (AC-5) and checks the edition (child spec [0001](0001-edition-not-found-pages.md)).
- **AC-5**: `/sa/en` and `/sa/en/<path>` answer with a permanent 308 redirect to `/sa-en` and `/sa-en/<path>`, keeping the query string, for every method. The match is exact and lowercase, decided in `proxy.ts` code (not `redirects()`), so it behaves the same on `next start` and on Vercel. `/sa/en/` ends on `/sa-en` (Next strips the slash first, so that is two hops: `/sa/en`, then `/sa-en`; accepted). The rest of the path is copied raw, never decoded or collapsed (`/sa/en//x` → `/sa-en//x`, `%2F` kept); only the pathname changes, so the target is always on this site. The 308 carries no `Cache-Control` (same as `redirects()` gave): `/sa/en` is reserved and never becomes a page, so a browser caching it forever is harmless. `/sa/en/not-found` and `/sa/en/logo.png` redirect too, then 404 on `/sa-en`. Any other casing (`/sa/EN`, `/sa/En/x`, `/SA/en`, `/Sa/en/x`) is a 404, never a redirect, on a production build and on a Vercel deployment. `next.config.ts` has no `redirects()` and no `experimental.caseSensitiveRoutes`.
- **AC-6**: Every page shows a language switch: one link to the same path in the other language of the same market (`ar` ↔ `en`, `sa` ↔ `sa-en`), labeled with the target language's name in its own script (`English` on Arabic pages, `العربية` on English pages), carrying `lang` and `hrefLang`. No flags. The link is present in the server HTML for every prerendered page; on a page rendered at request time it sits in a `<Suspense>` whose fallback links to the target edition's home. When the link is used, the current query string and hash are added to it.
- **AC-7**: Every page shows a market switch: both market names in the page language (`اليمن` / `السعودية`, `Yemen` / `Saudi Arabia`), the current one as plain text with `aria-current="true"`, the other as a link to the same path on that market in the same language (`ar` ↔ `sa`, `en` ↔ `sa-en`). When the page has no version on the target market (the document has no `link[rel=alternate]` with the target hreflang), the link goes to the target edition's home. The check runs when the link is about to be used (`pointerenter`, `focus`, `click`), not on mount, because metadata may stream in after hydration. Without JavaScript the link stays on the same path, and the not found page there links to that edition's home (AC-12).
- **AC-8**: Using either switch (`click`, which also covers keyboard Enter, and `auxclick` for middle click) sets `document.cookie` `fv_edition=<target edition>` (`Max-Age` one year, `Path=/`, `SameSite=Lax`, `Secure`). No page or layout reads this cookie; only `proxy.ts` on `/` does.
- **AC-9**: Every page's metadata has a self canonical (path only, no query string) and hreflang alternates for exactly the editions where the page exists, coded `ar`, `en`, `ar-SA`, `en-SA`, plus `x-default` (`/` for the home page; else the `ar` version; or the `sa` version, the Arabic one, when the page has no default market version). URLs are absolute, built from `NEXT_PUBLIC_SITE_URL`. The edition layout's `generateMetadata` also sets `openGraph.locale` (`ar`, `en`, `ar_SA`, `en_SA`).
- **AC-10**: A pure helper `marketsFor(itemMarket, type)` returns the markets where an item's detail page exists: `all` → `ye` and `sa`; `ye` → `ye`; `sa` → `sa`; any `work` item → `ye` and `sa` whatever its market. Detail pages (features 9, 13 and later) call `notFound()` on an edition whose market is not in that list, and pass the list to the alternates helper.
- **AC-11**: All UI text (labels, buttons, switch names, not found text, stat labels) comes from `ar.ts` and `en.ts` dictionaries, both checked against one `Dictionary` interface with `satisfies`. Removing a key from either fails `npm run typecheck`. `sa` uses the Arabic dictionary and `sa-en` the English one. Saudi wording differences come from the CMS Saudi override (spec 0002 AC-9), never from the dictionary. The proof line labels move from `page.tsx` into the dictionaries.
- **AC-12**: Each edition has a not found page in its own language and direction, linking to that edition's home and to the same market's other language home; a path under a valid edition that matches no route returns 404 with it in the HTML (readable without JavaScript). The full, checkable text is in [0001-edition-not-found-pages.md](0001-edition-not-found-pages.md).
- **AC-13**: `npm run lint` fails when a class string in `src/**/*.tsx` contains a physical direction class. Checked strings: `className` literals and template elements, and string literal arguments of calls named `cn`, `clsx` or `cva`. A token fails when it matches `(?:^|[\s:])-?(?:m[lr]|p[lr]|left|right|text-(?:left|right)|border-[lr]|rounded-(?:[lr]|[tb][lr])|scroll-[mp][lr]|float-(?:left|right)|clear-(?:left|right))(?=-|\s|$)` (so `md:-left-2`, `pl-4`, `border-l-lime-500` and `text-right` fail, while `ms-4`, `rounded-lg`, `border-lime-500`, `pre` and `text-start` pass). It runs in lint, pre commit and CI.
- **AC-14**: Every 404 from AC-2 and AC-12 carries `Content-Type: text/html; charset=utf-8` and `Cache-Control: public, max-age=0, must-revalidate`, `HEAD` gets the same without a body, the reserved not found pages answer 404 when requested directly, and a failing internal render still gives a 404 with a minimal bilingual body. The full, checkable text is in [0001-edition-not-found-pages.md](0001-edition-not-found-pages.md).

## Decision

**Chosen option**: Option 1: One edition root segment with four values

Make the first URL segment a single root param `edition` (`ar`, `en`, `sa`, `sa-en`) that maps through one typed table to locale, market, direction and hreflang code; serve every page from one tree with no rewrites; handle `/` with a `/` only `proxy.ts` that redirects by remembered edition, then browser language.

**Implementation skills**: `seo-aeo-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/seo-aeo-best-practices/`, hreflang and canonical) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`, server only dictionaries, small client islands) · `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`, the `$locale` and `$market` params)

**Decisions made in design** (pick, why, runner up):
- **Root param name `edition`**: it is neither a locale nor a market but both; `next/root-params` exports `edition()`. Runner up: keep the name `locale` (misleading once `sa` is a value).
- **Module home `src/lib/i18n/`**: the edition table must be importable by the Studio (spec 0002 imports `locales` into schemas), so the plain table and the server getters live in separate files. `src/app/(site)/locales.ts` is deleted and its importers move. Runner up: keep it under `app/(site)` (an app route folder imported by the CMS schema is the wrong direction).
- **`Market` type moves to `src/lib/i18n/editions.ts`**; `src/sanity/lib/params.ts` imports it. One list, one type.
- **`html lang` is the language only** (`ar`, `en`), not `ar-SA`: screen readers and fonts care about language; the region lives in hreflang. Runner up: `ar-SA` on `/sa` (no reader benefit, and it makes the `lang` attribute vary by market for no gain).
- **Switch availability comes from the page's own hreflang links**: the switches live in the shared layout (feature 10 puts them in the header), and a layout renders before and apart from its page, so the page cannot pass them props and React `cache()` does not cross that boundary. The switch (a small client component) therefore queries `link[rel=alternate][hreflang]` across the whole document when the link is about to be used, and only rewrites its `href` when the target is missing. One source of truth (the alternates the page already declares for SEO). The cost, accepted: without JavaScript an off market page's switch lands on a not found page with a home link. Runner up: a client context that each page fills (a second copy of the same data, with the same no JavaScript gap).
- **Switch navigation is a full page load** (plain `<a>`): `<html lang dir>` and fonts change, and spec 0001 already accepted a full load for a language change. Runner up: `<Link>` (client navigation that has to patch `<html>` attributes and reset motion state).
- **Language matching in `proxy.ts` is hand written**: about 15 lines parse `Accept-Language` for two languages. Runner up: `@formatjs/intl-localematcher` + `negotiator` (two dependencies for a two item list).
- **Not found pages: see [0001-edition-not-found-pages.md](0001-edition-not-found-pages.md).** In-tree `notFound()` gives a 404 status but an empty HTML body on a production build, so URL level 404s are decided before rendering: the proxy rejects unknown editions and `(pages)/[...missing]/route.ts` takes unmatched paths, both returning a prerendered not found page with status 404. `global-not-found` is not used.
- **`/` keeps no page**: the `(entry)` route group is deleted, since `proxy.ts` answers `/` before routing. Runner up: keep the picker page as dead code.
- **`/sa/en` redirect lives in `proxy.ts`, as an exact lowercase check in `classifyPath`** (revised 2026-10-18). The first version used two `redirects()` entries plus `experimental.caseSensitiveRoutes: true`; that held on `next start`, but a Vercel deployment matched the redirect in any casing (`/SA/en` → 308), so AC-5 failed there. Code in the proxy decides the case itself, so both runtimes agree, and Vitest covers it. `redirects()` and the `caseSensitiveRoutes` flag are removed (no config redirects, rewrites or headers remain, so the flag would do nothing). Runner ups: keep `redirects()` and let any casing redirect (least code, but `/SA/en` would redirect while `/SA` is a 404); or answer the 308 in the `[...missing]` route handler, which `/sa/en` always reaches since it has no page (no new matcher entry, but URL rules would then live in two places). Detail in [rationale.md](rationale.md#ac-5-redirect-home).
- **`metadataBase`** is set once in the edition root layout's `generateMetadata` (a function, so the lazy env check can throw) from `NEXT_PUBLIC_SITE_URL`, so all alternates resolve absolute. The static English `metadata` export is removed; per page titles and descriptions stay with feature 7. Feature 7 builds on it. On Preview the variable holds the preview URL (spec 0001).
- **`typecheck` runs `next typegen && tsc --noEmit`**, so a clean CI checkout has the generated `edition()` and `LayoutProps` types. Runner up: rely on a prior `next build` (fails on a fresh clone).
- **404 status rule**: `notFound()` must run before any `<Suspense>` boundary, or the status stays 200 once streaming starts. URL level 404s never rely on it: the proxy and the catch-all route handler decide them before rendering (child spec 0001). Detail pages (features 9, 13) fetch their item through the cached `fetchSanity` outside Suspense and decide `notFound()` there, using the same perspective as the render (draft mode included), so `marketsFor`, the alternates and the 404 always agree. Their 404 body appears only once JavaScript loads (accepted limitation, child spec 0001).
- **Nested static params rule**: under `cacheComponents` every dynamic segment must return at least one value, so nested `generateStaticParams` (features 9, 13) read `edition()` and return the slugs for that edition's market.
- **Where `getEdition()` works**: server components and server utilities only. Root params are not available in route handlers or Server Actions, so `/api/*` and any future action take the edition as an explicit input.
- **The proxy never rewrites**: it redirects `/` and `/sa/en` and answers 404 for unknown editions (child spec 0001), nothing else, so the docs' `usePathname()` mismatch warning (triggered by rewrites) does not apply to any rendered page.
- **Mixed direction text rule**: phone numbers, WhatsApp numbers, emails and URLs render inside `dir="ltr"`; a Latin name inside Arabic text gets `lang="en" dir="ltr"`; directional icons (arrows, chevrons) flip with the `rtl:-scale-x-100` variant. This is a review and verify rule, not linted.
- **Digits** stay Latin until feature 5 decides digit display (spec 0002). Dictionary functions format numbers with `Intl.NumberFormat` using `ar-u-nu-latn` for Arabic until then.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

**Data model sketch**: no Sanity or Neon change. Spec 0002 already gives every listable item `market` (`all` | `ye` | `sa`). The new data is code:

| Code entity | Shape | Notes |
|---|---|---|
| `locales` | `["ar", "en"] as const` | unchanged values, new home |
| `markets` | `["ye", "sa"] as const` | `Market` type |
| `editions` | `Record<Edition, { locale: Locale; market: Market; dir: "rtl" \| "ltr"; hreflang: string }>` with keys `ar`, `en`, `sa`, `sa-en` | the only mapping table; `isEdition()` narrows a string |
| `editionFor(locale, market)` | `Edition` | inverse lookup used by both switches |
| `Dictionary` | interface; starting keys: `marketSwitchLabel` (accessible name), `market: { ye, sa }`, `notFound: { title, body, home, otherLanguage }`, `proofLine(n: ProofNumbers): string` with `ProofNumbers = { projects; years; clients }` exported from `dictionary.ts` | `ar.ts` and `en.ts` each `satisfies Dictionary`; each file formats its own numbers (`ar.ts` with `Intl.NumberFormat("ar-u-nu-latn")`), so no locale argument is passed. Language names are not in the dictionary (they live in `editions.ts`) |
| Cookie `fv_edition` | one of the four edition keys | functional preference, read only by `proxy.ts` |

**File layout** (changes only):
```
src/
  proxy.ts                         GET /: cookie, then Accept-Language, then /ar (307); other page paths: edition check, 404 (child spec 0001)
  lib/i18n/
    editions.ts                    locales, markets, editions table, isEdition, editionFor (no server imports)
    current.ts                     getEdition(): reads edition() root param, notFound() if invalid, returns { edition, locale, market, dir }
    dictionary.ts                  Dictionary interface, getDictionary() via getEdition()
    dictionaries/ar.ts, en.ts
    paths.ts                       editionPath, swapEdition, marketsFor (pure)
    alternates.ts                  alternatesFor(path, markets) → Metadata["alternates"] (reads current edition)
  components/i18n/
    language-switch.tsx            client: usePathname + swapEdition, sets cookie on click
    market-switch.tsx              client: same, plus head alternates check after mount
  app/
    (entry)/                       deleted
    (site)/[edition]/              renamed from [locale]; layout, not-found, and (pages)/ with the pages, the reserved
                                   not found pages and the [...missing] route handler (child spec 0001)
```

**State transitions**: none.

**API surface** (no HTTP API routes; the surface is one proxy, one redirect, routes and server helpers):

| Endpoint / function | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/` (`proxy.ts`) | GET | cookie `fv_edition` (opt), header `Accept-Language` (opt) | 307 `Location: /<edition>`, `Cache-Control: private, no-store`, `Vary: Accept-Language, Cookie` | public | none (any bad input falls through to `/ar`) |
| `/sa/en/:path*` (`proxy.ts`, `classifyPath` kind `redirect`) | any | path (exact lowercase prefix), query | 308 `Location: /sa-en/:path*?<query>`, no extra headers | public | none (other casings fall through to the 404 rules) |
| `/<edition>/…` (`(site)/[edition]`) | GET | `edition` root param, page params | HTML with `<html lang dir>`, canonical, hreflang | public | 404 unknown edition or page |
| `getEdition()` | server fn | `edition()` root param | `{ edition, locale, market, dir }` | server only | `notFound()` if not an edition |
| `getDictionary()` | server fn | current edition | `Dictionary` for its locale | server only | via `getEdition()` |
| `alternatesFor(path, markets)` | server fn | path after the edition (`""` for home), `markets: readonly Market[]` (default both) | `{ canonical, languages: { ar?, en?, "ar-SA"?, "en-SA"?, "x-default" } }` | server only | none |
| `marketsFor(itemMarket, type)` | pure fn | `"all" \| "ye" \| "sa"`, document `_type` | `readonly Market[]` | any | none |
| `swapEdition(pathname, target)` | pure fn | public pathname, target `Edition` | pathname with the first segment replaced | any | returns `/<target>` if the pathname has no valid edition |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Render any page | `edition` | `edition()` root param, narrowed by `isEdition()` |
| Render any page | `locale`, `market`, `dir` | `editions[edition]` |
| Render any page | `<html lang>` | `editions[edition].locale` |
| Content queries | `$locale`, `$market`, `$includeHidden` | `getEdition()` plus `listParams()` (spec 0002) |
| Metadata | canonical, hreflang URLs | `NEXT_PUBLIC_SITE_URL` (`metadataBase`) + `editions[*].hreflang` + the page's `path` and `markets` |
| Metadata | `path` passed to `alternatesFor` | built by each page from its own static segments and `params` (for example `` `/services/${slug}` ``); `""` for the home page; never from `usePathname()` or headers |
| Metadata | `openGraph.locale` | `editions[edition]`: `ar`, `en`, `ar_SA`, `en_SA` |
| Metadata | which editions exist for a page | `marketsFor(item.market, item._type)` on detail pages; both markets on all other pages |
| Metadata | `x-default` | `/` when `path` is `""`; else the `ar` edition URL, or `sa` when `ye` is not in `markets` |
| Language switch | target href | `usePathname()` + `swapEdition(pathname, editionFor(otherLocale, market))` |
| Language switch | label | the target locale's own name, a constant in `editions.ts` (`العربية`, `English`), so it reads correctly regardless of page language |
| Market switch | target href | same as above with the other market; replaced by `/<target>` on `pointerenter`, `focus` or `click` if the document has no `link[rel=alternate]` with the target hreflang |
| Both switches | href before `usePathname()` resolves (request time pages) | `<Suspense>` fallback: `/<target edition>` |
| Both switches | query string and hash | `location.search` and `location.hash`, added on `pointerenter`, `focus` or `click` |
| Market switch | labels | current dictionary (`market.ye`, `market.sa`) |
| Both switches | cookie value | the target edition key, written with `document.cookie` on `click` and `auxclick` |
| `/` redirect | target edition | `fv_edition` cookie if `isEdition()`; else the `Accept-Language` match in AC-4; else `ar` |
| `/` redirect | query string | the request's `search`, copied onto the `Location` URL |
| `/sa/en` redirect | target path | the request pathname with the literal prefix `/sa/en` swapped for `/sa-en` and a trailing slash dropped (`classifyPath`); never decoded or case folded |
| `/sa/en` redirect | query string | `request.nextUrl.clone()` keeps `search`; only `pathname` is set |
| Not found (edition) | text, home link | current dictionary + `/<edition>` |
| Not found (bilingual) | text | constants in `src/lib/i18n/bilingual-not-found.ts`, used by the reserved bilingual page and the proxy fallback (child spec 0001) |
| Proof line | labels | dictionary `proofLine(numbers)`; numbers from `siteSettingsQuery` (spec 0002) |

**Key invariants**:
- The edition table is the only place that pairs a language with a market. No file compares strings like `"sa-en"` or builds `/${locale}` by hand; paths go through `editionPath` and `swapEdition`.
- The public URL is always the file path. No rewrites, ever (a rewrite would make `usePathname()` disagree between server and browser and break the switches).
- Nothing redirects by location. The only redirects are `/` (by cookie or browser language) and `/sa/en` (a typo fix).
- Request time values stay out of pages: pages never read cookies or headers for language or market; they stay prebuilt per edition.
- Both languages exist for every page, so the language switch always resolves. Only the market can be missing (AC-10).
- `Accept-Language` is only ever matched against the two locales, and the cookie only against the four editions: the redirect target is always one of four fixed strings, never echoed input.
- No physical direction classes (AC-13); mixed direction text follows the rule in Decision.

**Security model**: everything is public and read only. The cookie holds no personal data and is validated against a fixed allowlist before use, so it cannot cause an open redirect. `fv_edition` is a functional preference cookie: list it in the cookie policy (feature 20); feature 21 decides whether the consent banner gates it. No new compliance scope.

**Configuration required**:
- `NEXT_PUBLIC_SITE_URL`: already in `.env.example` (spec 0001); now required at build for `metadataBase`. Throw `Missing environment variable: NEXT_PUBLIC_SITE_URL. See .env.example.` on first read if empty.
- `next.config.ts`: no `redirects()`, no `experimental.caseSensitiveRoutes` (the `/sa/en` redirect is in `proxy.ts`), and no `globalNotFound` flag (child spec 0001).

**Critical test scenarios**:
- Happy path: `/ar`, `/en`, `/sa`, `/sa-en` each render with the right `lang`, `dir`, headline (the Saudi override on `sa` and `sa-en`) and proof line labels, with axe passing, verifies **AC-1**, **AC-11**
- Unknown edition and missing path: on a production build, per the scenarios in child spec 0001, verifies **AC-2**, **AC-12**, **AC-14**
- Root redirect: no cookie with `Accept-Language: en-US,en;q=0.9` → `/en`; `fr,ar;q=0.5` → `/ar`; `fr` → `/ar`; `en;q=0,ar` → `/ar`; `ar-SA;q=0.8,en;q=0.8` → `/ar` (tie, listed first); `/?utm_source=wa` → `/ar?utm_source=wa`; cookie `sa` with English header → `/sa`; cookie `xx` → ignored; headers `Cache-Control` and `Vary` present on the 307, verifies **AC-4**
- Typo redirect: `/sa/en` → 308 `/sa-en`; `/sa/en/services?x=1` → 308 `/sa-en/services?x=1`; `/sa/en/` ends on `/sa-en` (two hops); `/sa/en/x%2Fy` → `/sa-en/x%2Fy`; `POST /sa/en` → 308; `/sa/EN`, `/sa/En/x`, `/SA/en`, `/Sa/en/x` → 404 with no `location` header; `/sa/enx` and `/sa/%65n` → 404 (not the typo); all on `next start` and on the Vercel preview, verifies **AC-5**
- Switches: on `/sa-en` the language link is `/sa` (`العربية`) and the market link is `/en`; clicking sets `fv_edition`; a page with only `sa` alternates sends the market link to `/ar` after mount, verifies **AC-6**, **AC-7**, **AC-8**
- Metadata: home has 4 alternates plus `x-default` `/`; `alternatesFor("/services/x", ["sa"])` gives only `ar-SA`, `en-SA`, and `x-default` → `/sa/services/x`, verifies **AC-9**
- Helpers: `marketsFor` table for all three markets and for `work`, verifies **AC-10**
- Guards: removing a key from `en.ts` fails typecheck; `className="ml-4"` and `"md:-left-2"` fail lint, `"ms-4"` and `"border-lime-500"` pass, verifies **AC-11**, **AC-13**
- Auth/permission: not applicable (public site, no roles). The closest case: a crafted cookie `fv_edition=//evil.com` is ignored and `/` goes by language, verifies **AC-4**

## Build plan

Tracer Bullet: the first slice runs one thread from the URL through the root param, layout, content query and rendered page for all four editions; later slices thicken it.

1. Create `src/lib/i18n/editions.ts` (locales, markets, editions table, `isEdition`, `editionFor`) and `current.ts` (`getEdition`); move the `Market` type; point `src/sanity/schemaTypes/shared/languages.ts`, `validation.ts` and `src/sanity/lib/params.ts` at it; delete `src/app/(site)/locales.ts`, satisfies **AC-1**
2. Rename `src/app/(site)/[locale]/` to `[edition]/`; root layout `generateStaticParams` returns the four editions, validates the edition outside any Suspense and sets `<html lang dir>` from `getEdition()`; the placeholder page passes `market` from the edition (drop the hardcoded `"ye"`); change the `typecheck` script to `next typegen && tsc --noEmit`, satisfies **AC-1**, **AC-2**, **AC-3**
3. Build the not found pages per [0001-edition-not-found-pages.md](0001-edition-not-found-pages.md) (its build plan, steps 1 to 7), satisfies **AC-2**, **AC-12**, **AC-14**
4. Add `dictionary.ts`, `dictionaries/ar.ts` and `en.ts` with switch labels, market names, not found text and `proofLine`; move the proof line out of `page.tsx`; rewrite `[edition]/not-found.tsx` from the dictionary (its invalid edition branch comes from child spec 0001), satisfies **AC-11**, **AC-12**
5. Add `paths.ts` (`editionPath`, `swapEdition`, `marketsFor`) and `alternates.ts`; replace the layout's static `metadata` with `generateMetadata` setting `metadataBase` (lazy env check) and `openGraph.locale`; give the placeholder page `alternates: await alternatesFor("")`, satisfies **AC-9**, **AC-10**
6. Build `language-switch.tsx` and `market-switch.tsx` (plain `<a>` inside `<Suspense>` with the home fallback; on `pointerenter`, `focus` and `click` add search and hash and run the alternates check; cookie on `click` and `auxclick`); render both on the placeholder page and the edition not found page until feature 10 moves them into the header, satisfies **AC-6**, **AC-7**, **AC-8**
7. Add `src/proxy.ts` (matcher `"/"` only at first; child spec 0001 adds unknown first segments and the reserved not found paths) with the hand written `Accept-Language` parser from AC-4, the cookie check, query string kept and headers on the redirect response; delete `src/app/(entry)/`, satisfies **AC-4** (the first `/sa/en` version here used `redirects()`; step 10 replaces it)
8. Add the physical class `no-restricted-syntax` rule to `eslint.config.mjs` for `src/**/*.tsx` with the AC-13 pattern (`JSXAttribute[name.name="className"]` literals and template elements, plus `Literal` arguments of `CallExpression[callee.name=/^(cn|clsx|cva)$/]`, selectors written with `String.raw`, same technique as the GROQ guard in spec 0002), satisfies **AC-13**
9. Update `e2e/home-proof-line.spec.ts` to cover all four editions (dir, lang, Saudi headline, axe) and add Playwright checks for the redirects, switches and 404s; add Vitest cases for `swapEdition`, `marketsFor`, `alternatesFor` and the `Accept-Language` matcher, satisfies **AC-1** to **AC-13**
10. Rework AC-5 (2026-10-18): add `{ kind: "redirect"; pathname: string }` to `PathKind` and the exact lowercase `/sa/en` rule to `classifyPath` (child spec 0001); in `proxy.ts` answer it with `NextResponse.redirect(url, 308)` on a clone of `nextUrl`, before the GET/HEAD guard so every method gets it, and update the comments above `proxy()` and the matcher; add `"/sa/en/:path*"` to the matcher; remove `redirects()` and `experimental.caseSensitiveRoutes` from `next.config.ts` (and their comments); add Vitest cases for the rule (the list in child spec 0001) and assert the matcher array contains `"/sa/en/:path*"`; replace the config level redirect assertions and comments in `e2e/editions.spec.ts` with Playwright cases for every path in the AC-5 test scenario; deploy a preview and run the same paths there, plus `/AR` and `/Sa` (matcher case check), satisfies **AC-5**

## Consequences

**Positive**:
- One page tree and no rewrites: each new page is one file, works in all four editions, and `usePathname()` is always correct.
- `edition()` reads in any server component and keys the cache by edition only, so content reads stay prebuilt and cached per edition.
- Missing UI translations and left/right styling fail at build or lint time, not in review.
- hreflang, the market switch and detail page 404s all use the same `marketsFor` list, so they cannot disagree.

**Negative / tradeoffs**:
- `/sa-en` is a less familiar URL shape than `/sa/en`; the 308 softens guesses but printed or spoken links must use `/sa-en`.
- The proxy also runs on `/sa/en` paths (a typo URL, so the extra function call is rare); valid `/sa` pages still skip it.
- Four prerendered copies of every page: build time and cache entries double compared to two editions.
- The proxy runs on every page request, and each URL level 404 costs one internal fetch (child spec 0001).
- Without JavaScript, the market switch on an off market page lands on a not found page (with a home link) instead of going straight home.
- The `fv_edition` cookie is set from the client, so it cannot be `HttpOnly` (acceptable: it holds no secret).
- The lint guard is a regex on class strings: classes built from variables slip through, and a literal like `"left-handed"` inside a `className` would need a disable comment.

**Neutral**:
- Switching language or market is a full page load (already accepted in spec 0001).
- Spec 0001's file layout (`[locale]`, `(entry)`, `proxy.ts` "not created yet") is superseded by this layout; `/sync` updates `AGENTS.md`.
- The four editions are the reserved first segments; no page or slug may be named `ar`, `en`, `sa` or `sa-en` at the root, nor `not-found` directly under an edition (the reserved not found pages, child spec 0001).

## Follow-up

- [ ] Feature 10 (site shell) moves both switches into the header and footer.
- [ ] Features 9 and 13 call `marketsFor` and `notFound()` (outside Suspense) on detail pages, pass the markets to `alternatesFor`, and return per edition slugs from nested `generateStaticParams`.
- [ ] Feature 5 sets the fonts per script (keyed on `lang`), and decides digit display.
- [ ] Feature 7 builds the sitemap from `editions` and `marketsFor`, and keeps `x-default` consistent with AC-9.
- [ ] Feature 20 lists `fv_edition` in the cookie policy; feature 21 decides whether consent gates it and tracks `market_switch`.
- [ ] Feature 24 (geo personalization) may suggest `/sa` to Saudi visitors, but must not redirect; it can reuse `fv_edition` to remember the answer.
- [ ] Feature 9 sets the Sanity Presentation document locations per edition (`sanity.config.ts` still opens `/ar`).
- [ ] `/sync`: update root `AGENTS.md` (the `/sa` and `/sa-en` URLs, `src/lib/i18n/`, the RTL lint guard) and spec 0001's layout notes.
