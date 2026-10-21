# Verify: Site shell · spec 0009 · updated 2026-10-21
_Steps derived from spec 0009 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

## Milestone 1: thin thread

### UI / manual
- [ ] Open `/ar`, `/en`, `/sa`, `/sa-en`, a service page, `/<edition>/design` and `/<edition>/no-such-page` → one header before `main`, one footer after it, no edition bar → AC-1
- [ ] Desktop: on `/en` open Built → its intro line and `[Test] Web development`; open Seen → Built closes, `[Test] Video production` shows → AC-3, AC-4
- [ ] On `/ar` the Built door does not list `[Test] Cloud hosting`; on `/sa` it does → AC-6, AC-16
- [ ] Hide every Seen service on `/sa` in Studio (development dataset) and publish → the Seen door and its footer column disappear on `/sa` only, no empty panel; restore after → AC-6, AC-16
- [ ] The quote button on `/ar` links to `wa.me/967…`, on `/sa` to `wa.me/966…`, with a prefilled message and no price word; below `lg` it is an icon button → AC-7
- [ ] On `/en/services/test-web-development` the footer language link goes to `/ar/services/test-web-development` → AC-8
- [ ] On `/sa/services/test-cloud-hosting` the market link goes to `/ar` (the page has no Yemen version) → AC-8
- [ ] On `/en/nope` the language link goes to `/ar`, with no hydration warning in the console → AC-8
- [ ] Footer: email, `tel:+…` phone, WhatsApp on the market's number, social links, "Yemen" as the country on every edition, `©` years with the full brand name → AC-13
- [ ] The footer numbers match the home proof line on every edition → AC-13
- [ ] `main` starts right below the header; the service `fullBleed` hero runs under it with its text clear → AC-10
- [ ] JavaScript off: the header is `position: absolute` and scrolls away; doors and the small screen menu open natively and their links work → AC-4, AC-9, AC-12
- [ ] Production: publish a service title change → the header and footer update on every page without a redeploy (`@live`, by hand) → AC-16

### Commands
- [ ] `npm test` → `nav-contract.test.ts`, `nav.test.ts`, `stats.test.ts`, `contact.test.ts` and `queries.test.ts` pass → AC-2, AC-7, AC-13, AC-14, AC-16, AC-17
- [ ] `npx playwright test e2e/site-shell.spec.ts` → all pass in both projects → AC-1, AC-3, AC-6 to AC-8, AC-10, AC-13
- [ ] `npm run typecheck` → `types.ts` matches the schema → AC-17

### Value sourcing
- [ ] Change `doors.built.intro` in Studio → the Built panel intro changes in that language only
- [ ] Remove the logo in settings → the header shows `brandShort` as text
- [ ] Change `stats.projects` → home and footer show the same new number
- [ ] Set a Saudi `headline` override → the footer signature changes on `/sa` and `/sa-en` only
- [ ] Change `phone` to `+967 (1) 23-45` → the footer link is `tel:+96712345` and shows the stored text

### Known open items
- JavaScript off, the home and service bodies are outlined (empty `main`): spec 0010, milestone 2
- `/ar` home loads 6 font files against the spec 0004 AC-5 budget of 5 (IBM Plex Sans Arabic 600, Latin range)

## Acceptance-criteria coverage
- AC-1 … header and footer steps, site-shell e2e · AC-2 … nav guard test · AC-3, AC-4 … door steps · AC-6 … market and empty door steps · AC-7 … quote button step · AC-8 … switch steps · AC-9, AC-12 (no JavaScript part) … JavaScript off step · AC-10 … offset step · AC-13 … footer steps · AC-14 … logo step · AC-16 … refresh and failure steps · AC-17 … typecheck and query tests
- Later milestones: AC-5, AC-9 (scroll states), AC-11, AC-12 (sheet), AC-15, AC-18 to AC-20
