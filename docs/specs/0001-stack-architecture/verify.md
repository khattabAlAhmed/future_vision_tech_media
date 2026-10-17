# Verify: Stack & architecture · spec 0001 · updated 2026-10-17
_Steps derived from spec 0001's done criteria (it has no numbered ACs; each step names the criterion it checks). `/check verify` runs these; `/test` locks the durable ones._

## Commands
- [ ] `npm run typecheck` (after `npx next typegen` on a fresh clone) → no errors → typecheck passes
- [ ] `npm run build` with `.env.local` set → build succeeds; `/ar` and `/en` listed as static (○) → build passes, pages prebuilt
- [ ] `npm run lint` → no problems → layout follows conventions

## UI / manual
- [ ] Open `/` → plain picker with Arabic and English links, no redirect → `/` never redirects by location
- [ ] Open `/ar` → `<html lang="ar" dir="rtl">` → locale sets lang and dir
- [ ] Open `/en` → `<html lang="en" dir="ltr">` → locale sets lang and dir
- [ ] Open `/fr` → 404 → only `ar` and `en` resolve
- [ ] Open `/studio` while logged in to Sanity → Studio loads on the `development` dataset → `/studio` loads
- [ ] In Studio, open Presentation → preview iframe shows `/ar` with draft mode on (visual editing overlay present) → draft mode can be turned on from Presentation
- [ ] View source of `/ar` as a public visitor → no `SanityLive` or visual editing script → public pages ship no live connection

## Webhook
- [ ] POST `/api/revalidate` with a valid `sanity-webhook-signature` for `{"_type":"service"}` → `200 {"revalidated":"service"}` → publish refreshes by `_type`
- [ ] Same with a bad signature → `401` → webhook is signed
- [ ] Publish a document in the `production` dataset → Sanity webhook log shows a 200 → webhook wired end to end

## Acceptance-criteria coverage
- Build and typecheck pass: Commands 1 to 2 · lang and dir per locale: UI 2 to 4 · `/studio` loads: UI 5 · draft mode from Presentation: UI 6 · tag refresh: Webhook 1 to 3
