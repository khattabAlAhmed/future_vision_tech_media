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

## Milestone: published first render (spec 0010)
_Every step needs a production build: `npm run test:e2e:prod`, or `npm run build` then `npm run start -- -p 3100`. Run `npm run seed` first._

### UI / manual
- [ ] Open `/ar`, `/en`, `/sa` and `/sa-en` with JavaScript off → the home `h1`, the supporting line and the numbers show inside `main` → R-1
- [ ] Open `/<edition>/services/test-web-development` with JavaScript off in all four editions → the hero `h1`, the overview and the quote block show → R-1
- [ ] View the raw HTML of a home and a service page → no `<div hidden id="S:n">` segment holds `<main`, `<h1`, `<h2`, `<h3` or `<p` → R-1, R-4
- [ ] Turn draft mode on from Presentation, then open home and a service page → the draft body shows (an edit you made in Studio appears), the editing overlay loads, and a header link to the other page still shows the draft body → R-7
- [ ] Open `/en/services/no-such-service` → status 404 (the empty HTML body is a known gap, below) → spec 0008 AC-2

### Commands
- [ ] `npm run build` → the route table shows `/ar` and `/en` as `○`, and `.next/prerender-manifest.json` lists `/sa` and `/sa-en` too (home stays prerendered) → spike gate
- [ ] `npx playwright test -c playwright.prod.config.ts e2e/render-pattern.spec.ts --project=desktop` → 9 passed, 4 `fixme` (the not found rows) → R-1, R-4, R-5, R-7
- [ ] Read the R-5 annotations in that run → before `<main` at most 24,576 B and header plus footer at most 40,960 B in every edition (baseline 2026-10-21: before `<main` 20,253 B `/en` to 21,881 B `/sa` service; header plus footer 28,686 B to 30,961 B) → R-5
- [ ] `npm test` → the `Wordmark` tests pass with the `brand` prop, and nothing imports `getDynamicFetchOptions` outside a draft branch or `DraftModeTools` (`grep -rn getDynamicFetchOptions src`) → R-2, R-3

### Value sourcing
- [ ] Change `headline` in Studio without publishing, with draft mode on → home shows the draft headline; with draft mode off it still shows the published one → R-7
- [ ] Change a service's summary as a draft → the service page shows it only in draft mode; the quote block's WhatsApp and email stay the published values → R-7, R-6

### Known open items
- The home and service outlining from milestone 1 is fixed.
- A detail page data miss (`/<edition>/services/__missing__`, `_none`) answers 404 with an empty HTML body: Next 16.4 sends an empty error shell for an on demand `notFound()`, and the not found text only arrives in the RSC payload. It was already so before this milestone. The route table row is `fixme`; the decision is owed to `/architect`.
- Draft mode requests log "Unexpected cache miss after cache warming phase" on the server (5 lines for home plus a service). The pages still answer 200 with the draft body, and the last commit before this milestone logs the same.

## Milestones: doors, states, sheet, island and footer moment (2026-12)
_Dev server with `npm run offline:content` (the test seed) unless noted. Lighthouse on `next build` plus `next start -p 3100` with the showcase seed._

### UI / manual
- [x] At 1440px, open each door → the band shows the door name, intro, numbered services and (from `lg`) a preview of the service under the pointer or focus → AC-3
- [x] With `/built` and `/seen` in the nav list, the door label is a link to the overview and the panel ends with "All … services" → AC-5
- [x] Scroll to 100px → the bar turns solid; scroll down past twice its height → hidden at `light`, the island at `full`; scroll up → the bar again; Escape closes an open door and focuses its summary → AC-9, AC-11
- [x] At `full`, press the Built chip → the bar comes back with Built open and focus on its summary → AC-11
- [x] At 390px in Arabic, open the menu → the sheet slides from the inline end with both doors as disclosures → AC-12
- [x] The footer signature splits the headline in two lines, Built half then Seen half, in their door colors, in the dark tone on both themes → AC-13
- [ ] The visual review on a Vercel preview (both languages, mobile and desktop, `full` and `light`) → AC-20 (needs the Sanity project and a preview deploy)

### Commands
- [x] `npm test` → 620 passed
- [x] `npx playwright test e2e/site-shell.spec.ts` → 92 passed (mobile and desktop)
- [x] Full e2e run on the test seed: everything passes except the checks that match `cdn.sanity.io` URLs (`media-images`, `media-clip`), which only a real Sanity project serves. The offline content server answers on `localhost:3333`.
- [x] Lighthouse mobile (production build, showcase seed): Accessibility, Best Practices and SEO 100 on `/en`, `/ar`, `/en/built`, `/ar/seen` and a service page; Performance 92 to 95, CLS at most 0.006 → AC-19 (Core Web Vitals part)

### Deviations from the spec text
- **AC-11, expand triggers.** The island expands on scroll up, on a chip or the menu button, and when focus enters the bar's own controls. It does not expand when the pointer or focus merely enters the island: that would turn the island back into the bar under the pointer before a chip could be pressed. Recorded in `shell-enhance.tsx`.
- **AC-11, morph.** The morph animates the island box from the bar's rect with a Web Animations transform (no Flip plugin, and since 2026-12-23 no GSAP tween), then fades the controls in. The progress rule is a Web Animation too, fed by ScrollTrigger. This keeps the main thread free for a tap right after a scroll (spec 0005, AC-11). It still animates `transform` and `opacity` only and never adds DOM nodes.
- **AC-13, signature split.** `splitHeadline` splits at the first ellipsis, else at the first sentence end (`.`, `!` or `?` before a space), so the English headline "Built to work. Made to be seen." splits in two like the Arabic one.
- **Island brand.** The island holds a second, compact brand link; it is `display: none` in bar mode, so it is out of the accessibility tree there.

## Acceptance-criteria coverage
- AC-1 … header and footer steps, site-shell e2e · AC-2 … nav guard test · AC-3, AC-4 … door steps · AC-6 … market and empty door steps · AC-7 … quote button step · AC-8 … switch steps · AC-9, AC-12 (no JavaScript part) … JavaScript off step · AC-10 … offset step · AC-13 … footer steps · AC-14 … logo step · AC-16 … refresh and failure steps · AC-17 … typecheck and query tests
- Later milestones: AC-5, AC-9 (scroll states), AC-11, AC-12 (sheet), AC-15, AC-18 to AC-20
- Spec 0010: R-1, R-4, R-5 … render pattern steps and spec · R-2, R-3 … unit and grep step · R-6, R-7 … draft mode steps
