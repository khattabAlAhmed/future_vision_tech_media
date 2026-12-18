# Verify steps: Built and Seen worlds (feature 34)

Written by `/develop` for `/check verify Built and Seen worlds`. Each step names the acceptance criterion it proves. Run them against the offline test seed (`npm run offline:content`, then `next dev` with `NEXT_PUBLIC_SANITY_API_HOST=http://localhost:3333`) or the Sanity `development` dataset after `npm run seed`. Treat every step as a recommendation: skip what you already trust.

Two tips before you start:

- The motion cookie `fv_motion` takes only `light` or `full`. To get `still`, turn on reduced motion (in Playwright, `page.emulateMedia({ reducedMotion: "reduce" })`).
- View transitions need a visible page. In a hidden browser pane they never finish, so check crossings headless or with the window in view.

## Shared foundation

- **AC-1** Open `/en/seen` and `/en/services/test-video-production`: the header quote button and the page buttons are coral. Open `/en/built` and `/en`: they stay amber, and the home testimonials band (`data-door="seen"`) stays amber too.
- **AC-2** Run `npx vitest run src/lib/motion`: the `[data-door]` blocks and the crossing blocks in `globals.css` match `motionTokens.door`.
- **AC-3** Count font requests on a cold first view. `/ar/built` stays at 6 or fewer and loads the Plex Mono file. `/ar/seen` and `/ar/about` stay at 5 or fewer, with no mono file. In dev this measured 5, 4 and 4 (one of them is the dev overlay's Geist file).
- **AC-4** With the light theme (`fv_theme=light`), open `/en/seen`: the header turns solid over the dark hero, text stays readable, and no coral text sits on paper. Run `npx vitest run src/components/ui` for the contrast pairs.
- **AC-5** At full motion, navigate on the client from `/en` to `/en/built`: the new page plays `door-v-assemble`. From a Built service to a Seen service: `door-iris`, centered at 80% (20% in `/ar`). From one Seen page to another, and into `/en`: the usual `motion-fade` plus `motion-page-slide`. At light: only `motion-fade`. At still: no animation.
- **AC-6** In the Studio, a Built service shows layer, glyph and specs. A Seen service shows stills and reel instead. Site settings shows the door steps and the Seen hero image. Stand in fields show on an image.
- **AC-7** Every new text field asks for both languages. Publish a change to a door step and confirm `/built` or `/seen` refreshes without a redeploy.
- **AC-8** `docs/specs/0008-service-page/index.md` carries the retirement note under its status line.
- **AC-9** Not measured yet. Run `npm run test:e2e:prod` (motion vitals) or the spec 0005 AC-11 method on `/ar/built`, `/en/built`, `/ar/seen`, `/en/seen` and one service per door: LCP at most 2500 ms and CLS at most 0.1 at each level.
- **AC-10** Run axe on the AC-9 pages and on `/en` in both themes, at full and at still. During the build this gave zero violations on every run. Each page has one h1, and the decorative drawings are `aria-hidden`.

## Door pages (0019.1)

- **AC-D1 to AC-D5** `/en/built` and `/ar/built`: measured hero with the ruler, sheet row, door name, measured rule, motto, quote button and the drawn V. Then the system by layer with S indexes, the steps, two work plates, and the closing with the title block. On `/sa/built`, Yemen only services are gone, S indexes renumber, and an empty layer hides.
- **AC-D6 to AC-D10** `/en/seen` and `/ar/seen`: a dark letterboxed hero with the iris on the end side, then the showreel in the dialog player, the chapters reel (its buttons show only when it overflows and move the right way in Arabic), now showing with the first film at 2.39/1, the dark credits steps, and the closing.
- **AC-D11 to AC-D13** `/ar/services/test-web-development` has sections in this order: hero, overview, specs, deliverables (D-01, D-02), steps, related work, FAQ, quote block. There are no stills or reel. `main` has `data-world="built"`. `e2e/service-page.spec.ts` covers the order.
- **AC-D12** The service page JSON-LD adds `FAQPage` only when a FAQ shows (check on the web service; the Saudi hosting service has no FAQ and keeps `Service` and `BreadcrumbList`).
- **AC-D14 to AC-D16** `/ar/services/test-video-production`: a dark letterboxed cover at 2.39/1 with "Chapter 01" and the reel button. Then overview, the stills reel (it takes keyboard focus, since it holds no links), credits, related films, steps as dark credits, FAQ, quote block. `main` has `data-world="seen"`.
- **AC-D17** On `/en`, the Built panel shows the measured grid and the small V, and the Seen panel shows a small letterbox with the iris. At full, hovering or focusing a panel draws the V or opens the iris.

## Value sourcing

- Door steps come from `siteSettings.doors.<door>.process`: edit one and see it change.
- Specs, deliverables, stills and the reel come from the service document.
- The Seen hero image comes from `siteSettings.doors.seen.heroImage`. With none set, the drawn eye shows.
- S, Chapter and D indexes follow list order: reorder services and watch them renumber.
- World colors come only from the tokens in `globals.css` (the design rules test fails on any hex in a component).
- Each page's crossing comes from its door (path or slug map) plus the motion level.
