# Verify: Languages, RTL and market routing · spec 0003 · updated 2026-10-17
_Steps derived from spec 0003 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones. Run `npm run seed` first._

## UI / manual
- [ ] Visit `/ar`, `/en`, `/sa`, `/sa-en` → `<html lang dir>` is `ar rtl`, `en ltr`, `ar rtl`, `en ltr`; `/sa` and `/sa-en` show the Saudi headline override; the proof line labels come from the dictionary → AC-1, AC-11
- [ ] Visit `/fr`, `/AR`, `/ye` with JavaScript off → 404 status and a bilingual not found page with links to `/ar` and `/en` → AC-2 (open: today the body is an empty error shell, see the 404 decision)
- [ ] Visit `/sa-en/nope` with JavaScript off → 404 in English, LTR, linking to `/sa-en` and `/sa` → AC-12 (open: today the global Arabic page shows)
- [ ] On `/sa-en`, the language link reads `العربية` (with `lang="ar"`, `hreflang="ar-SA"`) and points to `/sa`; the market switch shows `Saudi Arabia` as text with `aria-current="true"` and `Yemen` as a link to `/en` → AC-6, AC-7
- [ ] On `/ar?utm_source=wa#top`, click `English` → lands on `/en?utm_source=wa#top`, `dir="ltr"`, and the `fv_edition=en` cookie is set (one year, `Path=/`, `SameSite=Lax`, `Secure`) → AC-6, AC-8
- [ ] Middle click the market link → the cookie is set to the target edition → AC-8
- [ ] On a page with no Saudi alternates (remove `link[hreflang$="-SA"]` in devtools), hover or focus the market link → it points to `/sa-en` (the edition home); with the alternates present it points to the same path → AC-7
- [ ] With JavaScript off, the switches still link to the same path on the target edition → AC-6, AC-7
- [ ] View source of `/sa-en` → self canonical `/sa-en`, alternates `ar`, `en`, `ar-SA`, `en-SA` and `x-default` at `/`, all absolute from `NEXT_PUBLIC_SITE_URL`; `og:locale` is `en_SA` → AC-9
- [ ] No page reads the `fv_edition` cookie: set it to `sa` and visit `/en` → still English, Yemen market → AC-8

## Commands
- [ ] `curl -sI -H "Accept-Language: en-US,en;q=0.9" localhost:3000/` → `307`, `location: /en` → AC-4
- [ ] Same with `fr,ar;q=0.5` → `/ar`; `fr` → `/ar`; `en;q=0,ar` → `/ar`; `ar-SA;q=0.8,en;q=0.8` → `/ar` → AC-4
- [ ] `curl -sI "localhost:3000/?utm_source=wa"` → `location: /ar?utm_source=wa`, `cache-control: private, no-store`, `vary: Accept-Language, Cookie` → AC-4
- [ ] `curl -sI -H "Cookie: fv_edition=sa" -H "Accept-Language: en" localhost:3000/` → `/sa`; with `fv_edition=//evil.com` → `/en` → AC-4
- [ ] `curl -sI localhost:3000/sa/en/services?x=1` → `308`, `location: /sa-en/services?x=1`; `/sa/EN` → `404` → AC-5
- [ ] `grep -rn "rewrites" next.config.ts src/proxy.ts` → nothing; every page file sits under `src/app/(site)/[edition]/` → AC-3
- [ ] Delete a key from `src/lib/i18n/dictionaries/en.ts`, run `npm run typecheck` → fails; restore → AC-11
- [ ] Add `className="ml-4"` or `"md:-left-2"` to any `.tsx`, run `npm run lint` → fails; `"ms-4 border-lime-500 text-start"` → passes → AC-13
- [ ] `npx vitest run src/lib/i18n` → `swapEdition`, `marketsFor`, `buildAlternates` and the `Accept-Language` matcher pass → AC-4, AC-9, AC-10
- [ ] `npx playwright test` → all editions, redirects, switches and 404 statuses pass in mobile and desktop → AC-1 to AC-13

## Value sourcing
- [ ] Change the URL edition and nothing else → `locale`, `market`, `dir` and `<html lang>` all follow `editions[edition]` → Value sourcing: edition, locale, market, dir
- [ ] On `/sa-en`, the site settings query receives `market: "sa"` (Saudi headline shows); on `/en`, `market: "ye"` → Value sourcing: content queries
- [ ] Set `NEXT_PUBLIC_SITE_URL` to another origin and rebuild → canonical and hreflang use it; empty → the build fails with `Missing environment variable: NEXT_PUBLIC_SITE_URL` → Value sourcing: metadata URLs
- [ ] Market link labels change with page language (`اليمن` on `/ar`, `Yemen` on `/en`); language link label stays in the target script → Value sourcing: switch labels
- [ ] Redirect target is always one of four fixed strings, whatever the cookie or header holds → Value sourcing: `/` redirect

## Acceptance-criteria coverage
- AC-1 · first UI step, Value sourcing · AC-2 · second UI step (open) and the 404 status checks · AC-3 · rewrites grep · AC-4 · curl steps · AC-5 · `/sa/en` curl · AC-6 · switch steps · AC-7 · switch and alternate steps · AC-8 · cookie steps · AC-9 · view source and Vitest · AC-10 · Vitest · AC-11 · first UI step and typecheck step · AC-12 · third UI step (open) · AC-13 · lint step
