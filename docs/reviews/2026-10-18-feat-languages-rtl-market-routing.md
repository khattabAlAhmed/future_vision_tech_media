# Review, feat/languages-rtl-market-routing, 2026-10-18

**Reviewed by**: Claude Sonnet 5.5 (author on a different model)
**Scope**: 51 files, branch vs feat/content-model (merge base 7e918dd) plus uncommitted working tree
**Verdict**: Approve with nits

## Summary
Replaces the `[locale]` routing with four editions (`/ar`, `/en`, `/sa`, `/sa-en`), adds a proxy for the bare domain, the `/sa/en` typo and server rendered 404s, language and market switches, hreflang and canonical helpers, and an RTL lint guard. The design is careful: pure path helpers, a single edition table, typed results, safe fallbacks. `tsc --noEmit`, `eslint src` and `vitest run` (12 files, 269 tests) are clean on the working tree. No blockers or majors; a few minor robustness points below.

## Minor
### 🟡 Self fetch trusts the request origin, `src/lib/i18n/not-found-response.ts:72`
**Problem**: The reserved page URL is built from `new URL(request.url).origin`, which comes from the Host or forwarded host header, and the fetch forwards the `_vercel_jwt` cookie and `x-vercel-protection-bypass` header to it.
**Why it matters**: On Vercel the edge rejects foreign hosts, so this is safe today. On any self hosted or misconfigured setup a forged Host would turn every 404 into an SSRF that also leaks the preview bypass secret.
**Suggested fix**: Build the origin from `getSiteUrl()` or `VERCEL_URL` when set, or only forward the credentials when the origin matches the expected host.

### 🟡 Every 404 costs two invocations and is never cached, `src/lib/i18n/not-found-response.ts:17,74`
**Problem**: The 404 response is `max-age=0, must-revalidate` and the body is fetched with `cache: "no-store"` on every hit, with up to a 3 s wait.
**Why it matters**: Bot scans of random URLs multiply function invocations and add latency; the reserved pages are static and identical each time.
**Suggested fix**: Cache the fetched HTML per instance for a short time (keyed by reserved path), or give the 404 a short `s-maxage` with the existing Vary list. Keep the fallback uncached.

### 🟡 x-default for the home page points at a redirecting URL, `src/lib/i18n/paths.ts:99`
**Problem**: `x-default` is `/` for the home path, which answers a 307 with `no-store`.
**Why it matters**: Search engines prefer a 200 target for hreflang; a redirect there may be ignored. It is a common pattern, so impact is low.
**Suggested fix**: Decide whether to keep it (document in the spec) or point x-default at `/ar` like the non home pages.

### 🟡 Edition cookie uses `Secure` unconditionally, `src/components/i18n/edition-link.tsx:54`
**Problem**: `fv_edition` is set with `Secure`. Safari refuses Secure cookies on plain http localhost.
**Why it matters**: The remembered edition silently does not persist in local Safari testing; production is unaffected.
**Suggested fix**: Add `Secure` only when `location.protocol === "https:"`.

### 🟡 Lint guard gaps, `eslint.config.mjs:7`
**Problem**: The pattern misses a leading important marker (`!pl-4`, `md:!ml-2`) and physical utilities such as `object-left`, `bg-right`, `origin-left`, and `-translate-x-*` without an `rtl:` variant.
**Why it matters**: These slip past AC-13 and break RTL layout without any error.
**Suggested fix**: Allow an optional `!` after the separator and add the missing families, with test cases.

## Nits
- ⚪ `src/proxy.ts:55`, matcher excludes any path with a dot, so `/xx/page.html` and `/foo.bar` skip the proxy and get Next's default 404; worth one line in the spec.
- ⚪ `src/lib/i18n/paths.ts:75`, `marketsFor(itemMarket, type: string)` takes a bare string; a union of document types would catch typos.
- ⚪ `src/components/i18n/edition-link.tsx:46`, `prepare` rewrites `href` on a React managed anchor; fine today, but it will fight any future re-render that changes `href`.
- ⚪ `src/app/(site)/[edition]/(pages)/page.tsx:23`, home content sits in a Suspense hole that reads `draftMode()`, so it streams per request instead of living in the prebuilt shell (carried over from spec 0002, revisit in feature 16).

## Strengths
- One edition table feeds the proxy, Studio schemas, hreflang and switches; the matcher is tested to equal `editionKeys`.
- Proxy never reads location, raw first segment handling blocks `/%61r` style tricks, and no open redirect is possible.
- 404 path degrades safely: timeout, status check, constant only fallback HTML, HEAD handled without a fetch, no loop thanks to the internal header.
- Switches work without JS (real hrefs, Suspense fallback), keep query and hash, and fall back to the target home when the page has no version there.
- Dictionaries are checked by `satisfies Dictionary` and a test; the RTL lint rule itself has a real test suite.

## Test coverage
Strong. Unit tests cover paths, accept-language (q values, malformed input), the proxy matcher and handler, the not found response including fallback, dictionaries, site-url and the lint rule; Playwright `e2e/editions.spec.ts` covers the browser behavior and has a production build config. Untested in isolation: the `EditionLink` cookie and href rewriting (e2e only) and the catch-all route handler (prod e2e only), which is acceptable.
