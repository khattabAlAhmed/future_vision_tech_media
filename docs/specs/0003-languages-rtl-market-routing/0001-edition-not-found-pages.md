# 0003/0001. Not found pages served by the proxy and a catch-all route handler

**Date**: 2026-10-18

## Summary

On a production build, every `notFound()` thrown while a page renders gives the right 404 status but an empty HTML body: the not found page only appears once JavaScript runs. So wrong URLs are decided before rendering instead. The proxy (which now runs only on paths whose first segment is not an edition) rejects them, and a catch-all route handler takes any path under an edition that matches no page. Both fetch a normal prerendered not found page and return its HTML with status 404, so the page is complete without JavaScript. This child spec refines AC-2 and AC-12 of [spec 0003](index.md), adds AC-14, and replaces its "Unknown first segment" and "404 status rule" decisions.

## Context

Spec 0003 needs a real 404 with a readable page for two cases: an unknown first segment (AC-2, bilingual page) and a missing path under a valid edition (AC-12, that edition's page). A first attempt (a lenient root layout, a `(pages)` guard layout calling `notFound()`, and a catch-all page calling `notFound()`) was built and checked on `next build` + `next start` (Next 16.4.2, `cacheComponents` on):

| URL | Status | Body |
|---|---|---|
| `/fr`, `/fr/services`, `/api/nope`, `/robots.txt` | 404 | empty `<html id="__next_error__">` shell |
| `/ar/nope`, `/sa-en/a/b`, `/sa/EN` | 404 | empty shell |
| `/ar/__not-found` (prerendered at build) | 404 | empty shell |
| `/_not-found` (`global-not-found`, routing level) | 404 | full page |
| `/AR` | **200** | the Arabic home |

Forces that shaped the decision:

- **In-tree `notFound()` never server renders its page here.** React's server renderer has no error boundaries, so the throw ends in Next's error recovery, which sends an empty shell and puts `not-found.tsx` only in the RSC payload (the data the browser uses to build the page). Only a routing level 404 renders on the server. This also affects future detail pages (features 9, 13) that learn a slug is missing while rendering.
- **A proxy rewrite cannot carry the status.** A probe of `NextResponse.rewrite(url, { status: 404 })` served the target with 200. A probe that fetched the prerendered page and returned `new Response(body, { status: 404 })` gave a full page with a real 404.
- **Next's streaming guide** says the same: for a real 404, decide in the proxy before rendering and return a 404 response.
- **`/AR` returned 200** because the Windows file system matched the prerendered `/ar` file regardless of case. Nothing in the old design guaranteed a 404 on any host.
- The site serves Yemen, where connections are often slow: a blank page until JavaScript loads is a real cost, not a corner case. The project rule also wants page text in the HTML without JavaScript.
- Root params (`next/root-params`) and the `[edition]` root layout stay load bearing (cache keys, `<html lang dir>`).

## Requirements

**User stories**:
- As a visitor who types or follows a wrong link, I want a real not found page in my language with a way home, even on a slow connection or without JavaScript, so that I am never left on a blank page.
- As a search engine, I want a true 404 status for every wrong URL, so that wrong URLs never get indexed.
- As a developer, I want a new page to be safe at an invalid edition without remembering a rule, so that `/fr/about` can never serve a 200.

**Acceptance criteria** (refine spec 0003 AC-2 and AC-12 and add AC-14; same IDs, these texts replace the ones in [index.md](index.md)):
- **AC-2**: All four editions are prerendered at build. Any request whose first segment is not an edition (for example `/fr`, `/AR`, `/ye`, `/fr/services`, `/fr/not-found`) returns HTTP 404 on a production build (`next build` then `next start`, and on a Vercel preview) with the bilingual not found page in the HTML itself, readable with JavaScript off: `<html lang="ar" dir="rtl">`, the Arabic heading with its English part marked `lang="en" dir="ltr"`, links to `/ar` and `/en`, title `الصفحة غير موجودة · Page not found`, `<meta name="robots" content="noindex">`, no canonical and no hreflang links. This holds for every page path, including one whose page never calls `getEdition()`.
- **AC-12**: A path under a valid edition that matches no route (for example `/ar/nope`, `/sa-en/a/b`, and `/sa/EN`, which the exact lowercase `/sa/en` redirect in the proxy skips) returns HTTP 404 on a production build with that edition's not found page in the HTML, readable with JavaScript off: that edition's `lang` and `dir`, the dictionary's not found title and text, a link to that edition's home, a link to the other language home in the same market, `noindex`, and both switches, which on this page link to the target edition's home (not the same path). After the page loads the console shows no hydration error. The address bar may stay on the requested URL or change to the reserved path (`/<edition>/not-found`); either is accepted, since reloading the reserved path also gives this 404.
- **AC-14**: Every 404 response from AC-2 and AC-12 carries `Content-Type: text/html; charset=utf-8` and `Cache-Control: public, max-age=0, must-revalidate`, plus `Vary: RSC, Next-Router-State-Tree, Next-Router-Prefetch`; a `HEAD` request gets the same status and headers with no body. Other methods are not answered by the proxy. The reserved pages return 404 when requested directly: `/<edition>/not-found` with that edition's page, `/<edition>/not-found/bilingual` with the bilingual page (only the internal fetch, marked `x-fv-not-found: 1`, gets their 200 page). If the internal fetch fails or answers anything but 200, the response is still a 404 with a minimal bilingual HTML body (the AC-2 title, heading and links, `noindex`), and the real error is logged on the server. Valid edition pages, paths starting with `/_next/`, `/_vercel/`, `/__nextjs`, `/api`, `/studio`, and any path containing a dot never pass through the proxy. A dotted path under a valid edition (`/ar/a.png`) gets the edition HTML 404 from the catch-all.

**Out of scope here**: a detail page (features 9, 13) that learns while rendering that its slug is missing or off market keeps calling `notFound()` outside `<Suspense>`. It gets a real 404 status, and the body appears once JavaScript loads (the Next limitation above). This is an accepted limitation, revisited on each Next upgrade.

## Options considered

**(1) In-tree `notFound()`** (a guard layout and a catch-all page throw it; the first attempt). Pro: no proxy work, Next's own convention. Con: proven to send an empty body on a production build, for every case.

**(2) Proxy and catch-all route handler serve prerendered pages** (chosen). The proxy checks the first segment; a catch-all `route.ts` takes unmatched paths under an edition; both fetch a normal prerendered not found page and return its HTML with 404. Pro: proven to give a full server rendered 404; one React design with the real layout, CSS and switches; Next's router stays the source of truth for "no such page" (no route list). Con: each 404 costs one internal fetch, which must pass Vercel preview protection; the matcher must repeat the edition list so valid pages skip the proxy.

**(3) Proxy returns hand built HTML** built from the dictionaries, no internal fetch. Pro: fastest, no fetch. Con: a second copy of the page markup with inline CSS, and it drifts from the site once feature 10 adds the header and footer.

**(4) Relax the criteria**: accept the JavaScript built body, or send every wrong URL to the bilingual `global-not-found`. Pro: little or no new code. Con: blank pages on slow connections and without JavaScript, or `/ar/nope` losing the visitor's language.

**Rationale, in short:** the probe leaves only two ways to get a 404 status and a server rendered body: a routing level 404, or a response built before rendering. Option 2 is the only one that does that while keeping one React source for the page and letting Next decide which paths exist. Its cost (one fetch per 404) is small, and a fallback covers a failed fetch. Valid pages skip the proxy, so they stay purely cached at the CDN edge.

## Decision

**Chosen option**: Option 2: proxy edition check and a catch-all route handler, both serving prerendered not found pages with status 404.

The proxy answers `/` as before and 404s any page path whose first segment is not an edition (valid edition pages never reach it); `[edition]/(pages)/[...missing]/route.ts` 404s any path under an edition that matches no page; both return the HTML of a reserved prerendered page fetched internally. In-tree `notFound()` stays only for data misses in detail pages.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`, server components and client islands) · `seo-aeo-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/seo-aeo-best-practices/`, 404 status and noindex) · `deploy-to-vercel` (`vercel-labs/agent-skills`, `.agents/skills/deploy-to-vercel/`, the preview checks)

**Decisions made in design** (pick, why, runner up):
- **Reserved pages**: `(pages)/not-found/page.tsx` (`/<edition>/not-found`, that edition's page) and `(pages)/not-found/bilingual/page.tsx` (`/ar/not-found/bilingual`, the bilingual page; the `ar` root layout gives `lang="ar" dir="rtl"`). Both are ordinary static pages (200 inside the app), prerendered with the editions, `robots: { index: false }`, no alternates. Folder names cannot start with `_` (Next treats those as private, not routable). Runner up: fetch Next's internal `/_not-found` (not guaranteed to be served on Vercel).
- **`global-not-found.tsx` and `experimental.globalNotFound` are removed.** The catch-all owns every path under a first segment, so nothing reaches it. Runner up: keep it as a safety net (an experimental flag for a page that is never served).
- **Shared fetch helper `src/lib/i18n/not-found-response.ts`**: `notFoundResponse(request: Request, edition: Edition | null): Promise<Response>`. For `HEAD` it fetches nothing and returns the headers with a `null` body (they are constants). For `GET` it fetches `new URL(notFoundPath(edition), origin)` (the proxy passes `request.nextUrl.origin`, the route handler `new URL(request.url).origin`) with `cache: "no-store"`, `redirect: "manual"`, `AbortSignal.timeout(3000)`, and headers `x-fv-not-found: 1`, the `_vercel_jwt` cookie when present (Vercel preview protection), and `x-vercel-protection-bypass` when present. No other cookie is forwarded, so draft mode never makes the reserved page dynamic. Only a 200 is used; its body is read as text. It returns `new Response(body, { status: 404, headers })` with the AC-14 headers and nothing copied from the internal response (no `set-cookie`, no `x-nextjs-*`, no `Content-Length`). On any other outcome it logs the error with `console.error` and returns the fallback. Runner up: stream the fetched body through (needs care with `content-encoding`; text is small).
- **Recursion guard**: a request carrying `x-fv-not-found` never triggers another internal fetch. The proxy passes it through; the route handler returns the fallback directly. So a missing reserved page ends in the fallback, never a loop.
- **Pure path rules in `src/lib/i18n/paths.ts`**: `notFoundPath(edition: Edition | null)` (`/ar/not-found/bilingual` for `null`, else `/<edition>/not-found`), and `classifyPath(pathname: string, internal: boolean)` returning `{ kind: "home" } | { kind: "pass" } | { kind: "redirect"; pathname: string } | { kind: "not-found"; edition: Edition | null }`: checks run in this order: `/` is `home`; any request with `internal` is `pass` (so a client sending the internal header skips the typo redirect and gets the catch-all 404, harmless); a pathname that equals `/sa/en` or starts with `/sa/en/` (raw, case sensitive, no decoding) is `redirect` with `/sa-en` plus the rest copied verbatim (empty segments and `%2F` kept), a single trailing slash dropped (spec 0003 AC-5, added 2026-10-18; it must run before the edition check, since `sa` is an edition); then the edition check and the `not-found` tails below; the first segment is taken raw (split on `/`, no decoding, so `/%61r` and an empty segment as in `//x` are not editions) and one that is not an edition (case sensitive, `isEdition`) is `not-found` with `null`; without `internal`, `/<e>/not-found` (with or without a trailing slash) is `not-found` with `e`, and `/<e>/not-found/bilingual` is `not-found` with `null`; everything else, including any request with `internal`, is `pass`. The proxy answers `redirect` for every method (308 keeps the method) and acts on `not-found` only for `GET` and `HEAD` (other methods get `NextResponse.next()`); Vitest covers it.
- **Proxy matcher**: four entries: `/`; the typo paths `/sa/en/:path*` (spec 0003 AC-5; `:path*` also matches `/sa/en` itself, and if the platform matches it in any casing, `classifyPath` still only redirects the exact lowercase prefix); the reserved paths `/:edition/not-found/:rest*`; and every path of at least one character whose first segment is not a valid edition and not an excluded prefix, containing no dot, for example `"/((?!(?:ar|en|sa|sa-en)(?:/|$)|_next/|_vercel/|__nextjs|api(?:/|$)|studio(?:/|$))[^.]+)"`. Valid edition pages never invoke the proxy, so they stay purely cached at the edge (in Next 16 the proxy is a Node function, a billed call with added latency). Dotted paths (`robots.txt`, `llms.txt`, images, `.well-known`) go straight to Next. The matcher must be a literal, so it repeats the edition list: a Vitest case imports `config` from `proxy.ts` and checks that the edition alternation equals `editionKeys`, and the e2e suite checks that `/AR` and `/Sa` still reach the proxy (matcher case handling). Runner up: match every page path (simpler matcher, but a function call in front of every cached page view).
- **Catch-all `(pages)/[...missing]/route.ts`** replaces `[...missing]/page.tsx`. It exports `GET` (Next answers `HEAD` from it; other methods get Next's 405), typed `RouteContext<"/[edition]/[...missing]">` (from `next typegen`): reads `params` (`edition`, `missing`), returns `notFoundResponse(request, isEdition(edition) ? edition : null)`, or the fallback when `x-fv-not-found` is present. Route handlers cannot read root params, so the edition comes from `params`.
- **Fallback body**: a short HTML string (`<html lang="ar" dir="rtl">`, `<meta name="robots" content="noindex">`, the bilingual title, heading and two links with their `href`, `hrefLang` and `lang` exactly as in the component, a few inline style rules) built in `not-found-response.ts` from the shared text constants. Runner up: plain text (not a page, not translated).
- **Shared text constants `src/lib/i18n/bilingual-not-found.ts`**: the bilingual title (`bilingualNotFoundTitle`, the one source of the AC-2 title), heading and link labels and targets, used by the `BilingualNotFound` component and the fallback, so the text lives once. `src/components/i18n/bilingual-not-found.tsx` imports them.
- **Edition page component `src/components/i18n/edition-not-found.tsx`**: `EditionNotFound` (the `<main>` now in `[edition]/not-found.tsx`), rendering both switches with `toHome`. Used by `(pages)/not-found/page.tsx` and by `[edition]/not-found.tsx` (the detail page data misses).
- **Switch home mode**: `LanguageSwitch`, `MarketSwitch` and `EditionLink` take `toHome?: boolean`. With it, `href` is `editionPath(target)` on server and client alike, `usePathname()` is not used for the link, no search or hash is added, the market switch's alternates check is skipped, and the cookie is still set on `click` and `auxclick` (AC-8). Home mode is also used on `[edition]/not-found.tsx`, so a detail page data miss loses its path when switching (accepted, a small exception to AC-6 and AC-7). This avoids a mismatch between the rendered path (`/ar/not-found`) and the browser path (`/ar/nope`). Runner up: same path switching (wrong href in the server HTML until hydration).
- **Cleanup of the first attempt**: delete `(pages)/layout.tsx` (the guard) and `findEdition()`; the root layout and its `generateMetadata` call `getEdition()` again; `[edition]/not-found.tsx` loses its bilingual branch and uses `getEdition()`. The `(pages)` group stays, so routes do not move again. If the proxy is ever bypassed, the root layout's `notFound()` still gives a 404 status (with the empty shell).
- **Production 404 test** (kept from the first attempt, not built yet): `playwright.prod.config.ts` imports the base config and overrides `use.baseURL` and `webServer` (`command: "npm run build && npm run start -- -p 3100"`, `url` equal to the base URL, `reuseExistingServer: false`, `timeout: 300_000`), both from one `const baseURL = "http://localhost:3100"`, and sets top level `metadata: { prod: true }`. Script: `"test:e2e:prod": "playwright test --config playwright.prod.config.ts"`. In `e2e/editions.spec.ts` the status, `lang`, `dir` and JavaScript off body checks run only when `test.info().config.metadata.prod` is true; heading, links, title and axe run in both.
- **Stop rule**: if a production check below shows an AC-2 or AC-12 URL with a status other than 404, an empty body, or a hydration error, stop and come back to `/architect`. Do not add rewrites, and do not relax the criteria to pass.

## Feature design

**Data model sketch**: none. No Sanity, Neon or dictionary change; the existing `notFound` dictionary keys cover AC-12.

**File layout** (changes only):
```
src/
  proxy.ts                                 `/` redirect as before; classifyPath() on every page path; matcher widened
  lib/i18n/
    current.ts                             findEdition() removed; getEdition() as before
    paths.ts                               notFoundPath(), classifyPath() added (pure)
    bilingual-not-found.ts                 bilingual text constants (new)
    not-found-response.ts                  notFoundResponse(), fallback HTML (new, server only)
  components/i18n/
    bilingual-not-found.tsx                uses the text constants
    edition-not-found.tsx                  EditionNotFound with home mode switches (new)
    language-switch.tsx, market-switch.tsx, edition-link.tsx   toHome prop
  app/
    global-not-found.tsx                   deleted
    (site)/[edition]/
      layout.tsx                           getEdition() again; no fallback <html>
      not-found.tsx                        EditionNotFound only (detail page data misses)
      (pages)/
        layout.tsx                         deleted (the guard)
        not-found/page.tsx                 reserved edition 404 page (new)
        not-found/bilingual/page.tsx       reserved bilingual 404 page (new)
        [...missing]/route.ts              catch-all route handler (replaces page.tsx)
next.config.ts                             experimental.globalNotFound removed
playwright.prod.config.ts                  production build on port 3100, metadata.prod (new)
```

**State transitions**: none.

**API surface**:

| Route / function | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| proxy, first segment not an edition | GET, HEAD | pathname | 404, bilingual HTML | public | fallback on fetch failure |
| proxy, reserved path without the internal header | GET, HEAD | pathname | 404, that edition's HTML | public | fallback |
| `/<edition>/<no route>` (`[...missing]/route.ts`) | GET, HEAD | `params.edition`, `params.missing` | 404, edition HTML | public | fallback |
| `/<edition>/not-found`, `/ar/not-found/bilingual` | GET | header `x-fv-not-found: 1` | 200, prerendered page (internal only) | public | 404 without the header |
| `notFoundResponse(request, edition)` | server fn | request (method, url, cookie), `Edition \| null` | `Response` 404 | server only | never throws; fallback |
| `classifyPath(pathname, internal)` | pure fn | pathname, header present | `home \| pass \| redirect(pathname) \| not-found(edition)` | any | none |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Proxy | is the first segment an edition | `isEdition()` on the first path segment, case sensitive |
| Proxy | is the request internal | presence of the `x-fv-not-found` request header |
| Catch-all | edition | `params.edition`, narrowed by `isEdition()` |
| Internal fetch | target URL | `notFoundPath(edition)` resolved against `request.nextUrl.origin` (proxy) or `new URL(request.url).origin` (route handler) |
| Internal fetch | preview access | the incoming `_vercel_jwt` cookie and `x-vercel-protection-bypass` header, when present |
| 404 response | body | text of the fetched reserved page; else the fallback string |
| 404 response | status, `Content-Type`, `Cache-Control`, `Vary` | constants in `not-found-response.ts` (AC-14) |
| Bilingual page and fallback | title, heading, link text and targets | `src/lib/i18n/bilingual-not-found.ts` |
| Edition page | `lang`, `dir` | root layout via `getEdition()` |
| Edition page | title, text, home link, other language link | dictionary `notFound`, `editionPath`, `editionFor` (spec 0003) |
| Edition page | switch targets | `editionPath(target)` (home mode) |
| Reserved pages | `noindex` | `robots: { index: false }` in their `generateMetadata` |

**Key invariants**:
- No URL level 404 is decided by `notFound()` during rendering; the proxy or the catch-all route handler decides it before rendering.
- Every page under an edition lives in `(pages)`, beside the catch-all, so unmatched paths reach `route.ts`.
- A new root path without a dot that is not an edition (for example a future analytics path) must be added to the proxy matcher exclusions, or it 404s.
- The proxy matcher's edition list equals `editionKeys` (checked by Vitest).
- The internal fetch is the only caller that sends `x-fv-not-found`, and a request carrying it never causes another fetch.
- No rewrites anywhere (spec 0003). The proxy only redirects `/` and `/sa/en`, or answers 404.
- The bilingual text lives once, in `bilingual-not-found.ts`.
- No `loading.tsx` or `template.tsx` in `[edition]/`.

**Security model**: public, read only. The invalid path is never echoed into the page, a header, or the log message beyond the pathname. Only the `_vercel_jwt` cookie and the bypass header are forwarded, and only to the same origin. `x-fv-not-found` is not a secret: sending it only reveals a not found page at 200.

**Configuration required**: no new env vars. `experimental.globalNotFound` removed from `next.config.ts`. New file `playwright.prod.config.ts` and script `test:e2e:prod`.

**Critical test scenarios** (production build, JavaScript off for body checks):
- Unknown edition: `/fr`, `/AR`, `/ye`, `/fr/services`, `/fr/about` each return 404 with `html[lang=ar][dir=rtl]`, the bilingual heading, links to `/ar` and `/en`, the bilingual title, `noindex`, no `link[rel=alternate]`, no `link[rel=canonical]`; axe passes, verifies **AC-2**
- Missing path: `/ar/nope` returns 404 with `lang=ar dir=rtl`, Arabic text, links to `/ar` and `/en`, switches to `/en` and `/sa`; `/sa-en/a/b` returns 404 with `lang=en dir=ltr`, links to `/sa-en` and `/sa`; `/sa/EN` returns 404 with the `sa` page; `/ar/a.png` returns the `ar` HTML 404; with JavaScript on, no hydration error is logged, verifies **AC-12**
- Valid editions still work: `/ar`, `/en`, `/sa`, `/sa-en` return 200 with their own `lang` and `dir`; `/sa/en` still 308s from the proxy and `/SA/en` is a 404, verifies **AC-2**
- Headers and methods: each 404 above has the AC-14 `Content-Type`, `Cache-Control` and `Vary`; `HEAD /fr` and `HEAD /ar/nope` return 404 with no body (Vitest: no fetch for `HEAD`); a request with `RSC: 1` to `/fr` gets the HTML 404, verifies **AC-14**
- Reserved paths: `/ar/not-found` (edition page) and `/en/not-found/bilingual` (bilingual page) requested directly return 404; with `x-fv-not-found: 1` they return 200; `/ar` with the header still returns 200, verifies **AC-14**
- Failure: Vitest with `fetch` mocked to throw, to time out, and to return 500 gives a 404 with the fallback body and logs once; a request with the internal header never calls `fetch`, verifies **AC-14**
- Pass through: `/ar`, `/_next/static/...`, `/api/revalidate`, `/studio`, `/favicon.ico` are not touched by the proxy; `/AR` and `/Sa` are (matcher case check); `classifyPath` cases for `/%61r`, `//x`, `/ar/not-found/`, `/en/not-found/bilingual`, `/sa/en`, `/sa/en/`, `/sa/en/x`, `/sa/en//x`, `/sa/en/x%2Fy`, `/sa/en/not-found` (redirect, not `not-found`), `/sa/En`, `/sa/enx` and `/sa/%65n`; the matcher array contains `"/sa/en/:path*"`; the matcher's edition list equals `editionKeys`, verifies **AC-2**, **AC-14**
- Auth/permission: not applicable (public site). Closest case: `/%3Cscript%3E` returns the bilingual 404 and its value appears nowhere in the HTML, verifies **AC-2**

## Build plan

Tracer Bullet: the first slice runs `/fr` end to end, local production build then a Vercel preview, before anything else is built, because the internal fetch behind preview protection is the riskiest part.

1. Add `bilingual-not-found.ts` (text constants) and point `BilingualNotFound` at it; add `(pages)/not-found/bilingual/page.tsx` with its `generateMetadata` (bilingual title, `noindex`); add `notFoundPath()` and `classifyPath()` to `paths.ts`; add `not-found-response.ts`; set the proxy matcher (three entries then; four since the spec 0003 AC-5 rework) and return `notFoundResponse()` for `not-found` results; add a `[...missing]/route.ts` stub (returning the bilingual 404 for now) so `next build` proves early that a catch-all route handler builds under `cacheComponents`, satisfies **AC-2**, **AC-14**
2. Production check of the thread: `npm run build && npm run start`, then `curl` `/fr`, `/AR`, `/fr/about` and `/ar`; confirm 404 with the bilingual body in the HTML, and 200. Open `/fr` in a browser and note the address bar and console (AC-12 accepts either address bar outcome). Then deploy a preview and repeat for `/fr` while signed in to the protected preview, and compare the time to first byte of `/ar` with the previous preview. If any check fails, stop (see the stop rule), satisfies **AC-2**, **AC-12**
3. Add `toHome` to `EditionLink`, `LanguageSwitch` and `MarketSwitch`; extract `EditionNotFound` into `edition-not-found.tsx`; add `(pages)/not-found/page.tsx` (dictionary title, `noindex`); delete `[...missing]/page.tsx` and finish `[...missing]/route.ts`; on a production build check `/ar/nope`, `/sa-en/a/b`, `/sa/EN`, `/ar/a.png`, then open `/ar/nope` in a browser and confirm the console, satisfies **AC-12**
4. Reserved path guard, internal header recursion guard, fallback HTML, AC-14 headers including `Vary`, `HEAD` without a fetch, `GET` and `HEAD` only in the proxy; check them with `curl`, satisfies **AC-14**
5. Remove the first attempt: delete `(pages)/layout.tsx`, `findEdition()`, `global-not-found.tsx` and `experimental.globalNotFound`; root layout and its `generateMetadata` back to `getEdition()`; `[edition]/not-found.tsx` renders `EditionNotFound` with its dictionary title, satisfies **AC-2**, **AC-12**
6. Add `playwright.prod.config.ts` and `test:e2e:prod`; extend `e2e/editions.spec.ts` "redirects and 404 status" with every scenario above (status, `lang`, `dir`, JavaScript off body via a context with `javaScriptEnabled: false` when `metadata.prod` is true; heading, links, title, axe in both); add Vitest cases for `classifyPath()`, `notFoundPath()`, the matcher's edition list, and `notFoundResponse()` (fetch mocked: 200, 500, throw, timeout, internal header, `HEAD`, forwarded headers), satisfies **AC-2**, **AC-12**, **AC-14**
7. On the Vercel preview, request `/fr`, `/ar/nope`, `/ar/not-found`, `/ar`, `/api/revalidate` (GET) and confirm 404, 404, 404, 200, and the handler's own answer (the stop rule applies), satisfies **AC-2**, **AC-12**, **AC-14**

## Consequences

**Positive**:
- Every wrong URL gets a real 404 with a complete page in the HTML, on slow connections and without JavaScript.
- `/fr/about` can never render a real page, whatever its author does; `/AR` is a 404 on every host.
- Next's router still decides which pages exist; there is no route list to keep in sync.
- The not found pages are ordinary React pages, so they pick up feature 10's header and footer and the site's CSS.

**Negative / tradeoffs**:
- The proxy matcher repeats the edition list (guarded by a Vitest check), and the proxy runs on every request to an unknown first segment.
- Each URL level 404 costs one internal fetch (about one extra hop), and depends on the preview cookie being forwarded on protected previews.
- On a 404 page the switches go to edition homes, a small exception to AC-6 and AC-7, and the address bar may show the reserved path after load.
- Detail page data misses (features 9, 13) still show a body only after JavaScript loads.
- New root paths without a dot must be added to the proxy exclusions, or they 404.
- Two reserved pages per edition are prerendered (eight files; only five are ever fetched).
- The production e2e run is slow (a full build), so it runs by hand and in `/check verify`, not on every save.

**Neutral**:
- Spec 0003's "Unknown first segment → `app/global-not-found.tsx`" and "404 status rule" decisions are replaced by this spec, and its AC-4 note that the proxy runs on `/` only is widened.
- Dotted paths that do not exist (`/robots.txt` until feature 7, `/foo.png`) skip the proxy and get the empty shell 404 from the root layout; they are files, not pages.

## Follow-up

- [ ] Features 9 and 13 keep calling `notFound()` outside Suspense for data misses and note the JavaScript built body; recheck on each Next upgrade whether in-tree `notFound()` now renders on the server, and if so simplify this spec.
- [ ] Feature 21 (PostHog): if it adds a reverse proxy path such as `/ingest`, add it to the proxy matcher exclusions.
- [ ] Feature 7 adds `robots.txt`, `sitemap.xml`, `llms.txt` and the icons at the app root (dotted, so they skip the proxy).
- [ ] Feature 10 places the header and footer in the root layout, so the reserved pages show them too.
- [ ] `/sync`: the proxy edition check, the `(pages)` plus catch-all rule, the reserved paths and the matcher exclusions belong in root `AGENTS.md` next to the `src/` layout.
