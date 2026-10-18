# Verify: Languages, RTL and market routing · spec 0003 · updated 2026-10-17
_Steps derived from spec 0003 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones. Run `npm run seed` first._

## UI / manual
- [x] Visit `/ar`, `/en`, `/sa`, `/sa-en` → `<html lang dir>` is `ar rtl`, `en ltr`, `ar rtl`, `en ltr`; `/sa` and `/sa-en` show the Saudi headline override; the proof line labels come from the dictionary → AC-1, AC-11
- [x] Visit `/fr`, `/AR`, `/ye`, `/fr/about` with JavaScript off → 404 status and the bilingual not found page in the HTML (heading, links to `/ar` and `/en`), never an empty `__next_error__` shell → AC-2 (on a production build, `npm run build && npm run start`, and on a Vercel preview; full list in child spec 0001)
- [x] Visit `/sa-en/nope` with JavaScript off → 404 in English, LTR, linking to `/sa-en` and `/sa`, switches pointing to edition homes → AC-12 (on a production build; also `/ar/nope` and `/sa/EN`, see child spec 0001)
- [x] Open `/ar/nope` with JavaScript on → the page stays the Arabic 404 and the console has no hydration error (the address bar may show `/ar/nope` or `/ar/not-found`; both are accepted) → AC-12
- [x] `curl -I` `/fr` and `/ar/nope` → 404, `Content-Type: text/html; charset=utf-8`, `Cache-Control: public, max-age=0, must-revalidate`; `curl` `/ar/not-found` → 404, and with `-H 'x-fv-not-found: 1'` → 200 → AC-14
- [x] On `/sa-en`, the language link reads `العربية` (with `lang="ar"`, `hreflang="ar-SA"`) and points to `/sa`; the market switch shows `Saudi Arabia` as text with `aria-current="true"` and `Yemen` as a link to `/en` → AC-6, AC-7
- [x] On `/ar?utm_source=wa#top`, click `English` → lands on `/en?utm_source=wa#top`, `dir="ltr"`, and the `fv_edition=en` cookie is set (one year, `Path=/`, `SameSite=Lax`, `Secure`) → AC-6, AC-8
- [x] Middle click the market link → the cookie is set to the target edition → AC-8
- [x] On a page with no Saudi alternates (remove `link[hreflang$="-SA"]` in devtools), hover or focus the market link → it points to `/sa-en` (the edition home); with the alternates present it points to the same path → AC-7
- [x] With JavaScript off, the switches still link to the same path on the target edition → AC-6, AC-7
- [x] View source of `/sa-en` → self canonical `/sa-en`, alternates `ar`, `en`, `ar-SA`, `en-SA` and `x-default` at `/`, all absolute from `NEXT_PUBLIC_SITE_URL`; `og:locale` is `en_SA` → AC-9
- [x] No page reads the `fv_edition` cookie: set it to `sa` and visit `/en` → still English, Yemen market → AC-8

## Commands
- [x] `curl -sI -H "Accept-Language: en-US,en;q=0.9" localhost:3000/` → `307`, `location: /en` → AC-4
- [x] Same with `fr,ar;q=0.5` → `/ar`; `fr` → `/ar`; `en;q=0,ar` → `/ar`; `ar-SA;q=0.8,en;q=0.8` → `/ar` → AC-4
- [x] `curl -sI "localhost:3000/?utm_source=wa"` → `location: /ar?utm_source=wa`, `cache-control: private, no-store`, `vary: Accept-Language, Cookie` → AC-4
- [x] `curl -sI -H "Cookie: fv_edition=sa" -H "Accept-Language: en" localhost:3000/` → `/sa`; with `fv_edition=//evil.com` → `/en` → AC-4
- [x] `curl -sI localhost:3000/sa/en/services?x=1` → `308`, `location: /sa-en/services?x=1`; `curl -sIL /sa/en/` ends on `/sa-en` (two hops); `POST /sa/en` → `308`; `/sa/EN`, `/sa/En/x`, `/SA/en`, `/Sa/en/x`, `/sa/enx` → `404` with no `location`. Run on a production build and again on the Vercel preview (where the old `redirects()` version answered `308` for every casing) → AC-5
- [x] `grep -rn "rewrites" next.config.ts src/proxy.ts` → nothing; every page file sits under `src/app/(site)/[edition]/` → AC-3
- [x] Delete a key from `src/lib/i18n/dictionaries/en.ts`, run `npm run typecheck` → fails; restore → AC-11
- [x] Add `className="ml-4"` or `"md:-left-2"` to any `.tsx`, run `npm run lint` → fails; `"ms-4 border-lime-500 text-start"` → passes → AC-13
- [x] `npx vitest run src/lib/i18n` → `swapEdition`, `marketsFor`, `buildAlternates` and the `Accept-Language` matcher pass → AC-4, AC-9, AC-10
- [x] `npx playwright test` → all editions, redirects, switches and 404 statuses pass in mobile and desktop → AC-1 to AC-13
- [x] `npm run test:e2e:prod` → the same suite passes against a production build, including every 404 status, header and JavaScript off body (port 3100, so a dev server can stay up) → AC-2, AC-12, AC-14

## Value sourcing
- [x] Change the URL edition and nothing else → `locale`, `market`, `dir` and `<html lang>` all follow `editions[edition]` → Value sourcing: edition, locale, market, dir
- [x] On `/sa-en`, the site settings query receives `market: "sa"` (Saudi headline shows); on `/en`, `market: "ye"` → Value sourcing: content queries
- [x] Set `NEXT_PUBLIC_SITE_URL` to another origin and rebuild → canonical and hreflang use it; empty → the build fails with `Missing environment variable: NEXT_PUBLIC_SITE_URL` → Value sourcing: metadata URLs
- [x] Market link labels change with page language (`اليمن` on `/ar`, `Yemen` on `/en`); language link label stays in the target script → Value sourcing: switch labels
- [x] Redirect target is always one of four fixed strings, whatever the cookie or header holds → Value sourcing: `/` redirect

## Acceptance-criteria coverage
- AC-1 · first UI step, Value sourcing · AC-2 · second UI step and the production e2e run · AC-3 · rewrites grep · AC-4 · curl steps · AC-5 · `/sa/en` curl · AC-6 · switch steps · AC-7 · switch and alternate steps · AC-8 · cookie steps · AC-9 · view source and Vitest · AC-10 · Vitest · AC-11 · first UI step and typecheck step · AC-12 · third and fourth UI steps and the production e2e run · AC-13 · lint step · AC-14 · `curl -I` step, Vitest for `notFoundResponse`, and the production e2e run
