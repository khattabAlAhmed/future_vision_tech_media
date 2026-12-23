# Verify: Brand art system · spec 0020 · updated 2026-12-22
_Steps derived from spec 0020 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Milestone 1 (the kit, tokens, trigger and tests, then the website scene and mark). Later milestones append their own steps here.

Note: the Sanity `development` dataset was reseeded on 2026-12-19, so the seed services have their `glyph`, specs, deliverables and steps. The seed web service has a cover image, so its hero shows the image, not the scene. The step below that needs the scene on the service page assumes you remove that cover image first.

## UI / manual
- [ ] Open `/en/design/art#art` at `full` (motion switch) → the website scene and its card crop start hidden, then draw in when 25% in view; scroll away and back → `data-art-state` goes `out` then `in` → AC-4, AC-K3
- [ ] Same at `light` → it draws in once, the whole entrance ends within 1200 ms, and stays `in` after scrolling away → AC-4
- [ ] Same with reduced motion (or `still`) → the scene is finished at once, no animation runs → AC-4
- [ ] Hover the scene at `full` with a mouse → the layout plate lifts and the code plate drops; at `light` and `still` nothing moves → AC-5
- [ ] Look at the scene on dark and on light (`#art`, `#art-light`) → drawn rendering: turquoise or ink lines, amber notes, solid turquoise and teal facets, no blur or gradient → AC-2, AC-7
- [ ] Narrow the window until the scene column is under 640 px → the in art labels hide; over 640 px they show and are 11 px or larger → AC-3
- [ ] The card crop shows only the 320 by 320 window, with the content plate inside it → AC-3, AC-S3
- [ ] `/ar/design/art#art`, both the LTR and RTL copies → the drawing never mirrors, Arabic labels sit to the left of their leader lines, `35.7°` keeps Latin digits → AC-8
- [ ] With the web service's cover image removed, open `/ar/services/<web service>` and `/en/...` → the website scene fills the hero column beside the heading; with the cover image set, the image shows and no scene → AC-S4 (thin thread)
- [ ] The Built layer grid and the service eyebrow show the new website mark (a plate with one solid facet) at 24 px → AC-K4, AC-K5
- [ ] The home Built emblem (`BlueprintV`) and the measuring grid look as before, now with amber corner labels → AC-7

## Commands
- [ ] `npx vitest run src/components/brand` → kit, angle, crop and budget tests pass (a 30 degree edge, a stray circle or a filled note is reported) → AC-1, AC-6, AC-K1, AC-K7
- [ ] `npx vitest run src/components/ui` → contrast pairs pass, including `--art-line` (3:1) and `--art-note` (4.5:1) in all four theme blocks → AC-7, AC-K2
- [ ] `npx playwright test e2e/art-system.spec.ts` → trigger, motion levels, direction and axe pass on mobile and desktop → AC-4, AC-5, AC-7, AC-8
- [ ] `npm run test:e2e:prod -- e2e/motion-vitals.spec.ts` once a production page shows a scene → its largest contentful paint element is still the heading or hero media, never an art `<svg>` → AC-6

## Value sourcing
- [ ] Scene and mark: set a Built service's Art field to `web`, then clear it → the scene and mark follow the field; cleared, the eyebrow falls back to the door mark and the hero shows no scene → Value sourcing row 1
- [ ] Rendering: the web scene on a Built page and on the design page carries `art-drawn` → row 2
- [ ] Motion level: switch full, light, still on the design page → the entrance follows `html[data-motion]` → row 3
- [ ] In view state: server HTML has `data-art-state="rest"`; after load only pieces 25% in view become `in` → row 4
- [ ] Labels: switch `/en` and `/ar` → the scene labels change language from `dictionary.art.scenes.web` → row "Labels inside art"

## Acceptance-criteria coverage
- AC-1 … kit and angle unit tests · AC-2 … dark and light look · AC-3 … label hiding, crop · AC-4 … e2e motion levels · AC-5 … hover check, aria-hidden check · AC-6 … budget tests, Web Vitals step (pending a production page with a scene) · AC-7 … contrast tests, axe · AC-8 … RTL step and e2e direction test · AC-K1 to AC-K3 … kit tests and the trigger steps
- Not in milestone 1: AC-9 (full showcase), AC-10 (`design.md`), AC-11 (honesty), AC-K4 to AC-K7 beyond the website mark, all of 0002 to 0004

---

# Milestone 2 · the marks, the 16 scenes, both emblems, diagrams, numbers, frames and tiles

Added 2026-12-19. Commits `7b92db9`, `8a37c99`, `a6a5384`.

## UI / manual
- [ ] `/en/design/art#glyphs` and `#art` → all 31 marks show on the 48 grid with one solid facet each; every one of the 16 scenes shows as a full scene and as its 320 by 320 card crop; Built scenes are drawn, Seen scenes are lit glass → AC-K4, AC-S3
- [ ] Look at the marks in use: the gulf clients topics, the quote button's chat mark, the video player's play and pause, the contact page email and arrow marks → each is a mark, no Phosphor icon stands for a door, a service or a brand action → AC-K5, AC-Y9 (allowlist part)
- [ ] `/en/built` → the Built emblem shows under the hero with lettered corners A to F, the width and height dimensions, the three edge angles, and the caption list below; hover a facet at `full` → it lifts and its corner angles show → AC-S1
- [ ] `/en` home door panels → the Built panel shows the small Built emblem, the Seen panel the small qamariya in its letterbox; the Seen iris with no still shows the small qamariya → AC-S1, AC-S2
- [ ] `/ar/seen` at `full` → the qamariya panes sweep in a slow loop; scroll away → the loop pauses → AC-S2
- [ ] `/en/built` layer grid → every service card shows its scene crop drawing in; `/ar/seen` chapter reel → a chapter with no image shows its scene crop in a 16:9 letterbox → AC-S4
- [ ] `/en/built` "How we build" → a strip of facet nodes above the steps, numbered 01 to 0n with the CMS step titles, joined by lines with a small V notch; nodes draw in order at `full` and `light`, all shown at `still` → AC-S5
- [ ] `/ar/seen` "How the film is made" → the same strip, lit, with 01 on the right (Arabic reading order); the drawing itself does not mirror → AC-S5
- [ ] `/en` and `/en/about` shared numbers → each number is plain selectable text with a small turquoise facet behind its lower start corner; switch to `/ar` → same numbers, same facet → AC-S6
- [ ] `/en/design/art#art` (frames row) → two sector frames with no image show the small Built emblem (drawn) and the small qamariya (lit) in a 4:3 box with two cut corners → AC-S7 (thin thread: no sector cards or pages exist yet, feature 25)
- [ ] `/en/work` at `full` → each card cover has an amber corner facet (Built) and/or a coral one (Seen); hover a card → its top right and bottom left corners cut in at 35.7°, nothing more of the image is hidden; at `light` and `still` no cut on hover → AC-S8
- [ ] The footer on any page → a faint trim pattern of facet outlines; `/en/no-such-page` → a faint glass pane pattern behind the 404; text contrast is unchanged → AC-S9

## Commands
- [ ] `npx vitest run src/components/brand src/lib/brand` → marks, kit, scene crop, emblem logo facets, budgets, facet frame angles at 4:3, 16:9 and 4:5, strip order, and both tiles (240 tile, under 3 KB, matching `public/art/`) pass → AC-K7, AC-S1 to AC-S9
- [ ] `npx vitest run src/components/ui/icon-allowlist.test.ts` → only allowlisted Phosphor icons are imported (`CheckCircle` is allowed for now, until the sent state art lands in milestone 4) → AC-Y9 (part)
- [ ] `npx playwright test e2e/art-system.spec.ts e2e/design-system.spec.ts --project=desktop` → passes once the dev server is warm (the first `full` test can time out on a cold compile) → AC-4, AC-7

## Value sourcing
- [ ] Step labels in diagrams: rename a Built step title in the Studio, publish → the strip label changes with the list below it; a title too long to fit under its node turns the strip to numbers only → row "Step labels in diagrams"
- [ ] Numbers art values: change `siteSettings.stats` → the number changes in both languages on every page, the facet stays the same → row "Numbers art values"
- [ ] Sector image: once sector cards exist (feature 25), a sector with an image shows it washed teal and turquoise (drawn) or coral and amber (lit) in the 4:3 facet frame → row "Sector image" (pending feature 25)
- [ ] Pane colours: the qamariya panes keep the fixed order from `seen-emblem.tsx` on dark and light → row "Pane colours"

## Acceptance-criteria coverage
- AC-K4 to AC-K7 … marks tests, allowlist test, Studio field · AC-S1, AC-S2 … emblem steps, logo facet test · AC-S3, AC-S4 … scene and crop tests, placement steps · AC-S5 … strip steps and tests · AC-S6 … numbers step and facet test · AC-S7 … design page frames (sector pages pending, feature 25) · AC-S8 … work hover step and frame tests · AC-S9 … tile tests, footer and 404 steps
- Not in milestone 2: the country map (0003), system art and sign off (0004), AC-9 to AC-11

# Milestone 3 · the country map

Added 2026-12-22. The map copy is in the seed files, so use `npm run offline:content` (the test seed, port 3333) with the `dev-offline` server, or reseed the `development` dataset first (`npm run seed` replaces it).

## UI / manual
- [ ] `/en`, `/ar` and `/en/contact` → Yemen, with Sana'a pressed; `/sa`, `/sa-en` and `/sa/contact` → Saudi Arabia, with Riyadh pressed; `/en/gulf-clients` → Saudi Arabia → AC-M6
- [ ] The map itself → a dot field inside a 2px coast, eight facet pins, the capital larger with a ring; Yemen includes Socotra; no neighbour, border label or disputed area → AC-M2, AC-M3
- [ ] `/ar` → the text sits on the right, and on the map Hodeidah is still west of Marib; `/sa` → Jeddah is still west of Riyadh → AC-M3
- [ ] Press Aden in the list by mouse, touch and keyboard (Tab, then Enter) → the amber ring moves to its pin, and the name and the local time change; a screen reader says the city and time once, not every minute → AC-M4
- [ ] At `full` with a mouse, click a pin → its list button is pressed; hover a list item → its pin lights up; at `light` a click on a pin does nothing → AC-M4
- [ ] Turn JavaScript off, open `/en/contact` → the list, the capital and the intro are there, and no time shows → AC-M4
- [ ] `/en` at `full` → the dots spread out from the capital in under 1.6 seconds, then its ring pulses every 3 seconds; `light` → one shorter fade, no pulse; reduced motion → the finished map at once → AC-M5
- [ ] 320px and 390px wide → only the capital and the pressed city are named on the map, nothing is cut off, and the page does not scroll sideways → AC-M3
- [ ] Read every word on the map in both languages → nothing says office, branch, base or client → AC-M7
- [ ] `/en/design/art#maps` and `#maps-light` → both countries, in both directions, on dark and light → AC-M8

## Commands
- [ ] `npx vitest run src/lib/maps src/components/maps scripts/maps` → the registry, the drawing, the 16 KB budget and the simplifier → AC-M1, AC-M2, AC-M8
- [ ] `npx playwright test e2e/country-map.spec.ts` → passes on mobile and desktop → AC-M3 to AC-M6
- [ ] `npm run test:e2e:prod`, on an otherwise idle machine → the `vitals` project passes for `/ar` and `/en` → AC-6 (spec 0020). Open on 2026-12-22, on a busy machine: the motion switch tap took 376 to 792 ms (limit 200) and `/en` at `light` had an LCP of 2848 ms (limit 2500). Removing another home section cut the tap nearly as much as removing the map (672 ms with everything, 560 and 512 ms), and the map adds about 6 KB compressed, so the delay is mostly not the map

## Value sourcing
- [ ] Which country: switch the edition from Yemen to Saudi Arabia on `/en` → the map changes to Saudi Arabia
- [ ] Outline and cities: change a city's name in `src/lib/maps/countries/ye.ts` → the list and the map both change, then undo it
- [ ] Heading and intro: edit Site settings, Map in the Studio and publish → the Yemen pages change; edit the Saudi version → only the Saudi editions change; turn Show off → the section is gone
- [ ] Studio label: set Studio city to Aden → "Our studio" shows beside Aden on the Yemen map only; clear it → the label is gone
- [ ] Local time: change your computer's time zone → the shown time is still the city's own
- [ ] Labels and the map's name: compare with `art.map` in `src/lib/i18n/dictionaries/` in both languages

## Acceptance-criteria coverage
- AC-M1, AC-M2 … maps tests · AC-M3 to AC-M6 … browser tests and the steps above · AC-M7 … the wording step · AC-M8 … maps tests and the design page step
- Not in milestone 3: system art and sign off (0004), AC-9 to AC-11

# Milestone 4 · system art, the showcase and the design rules

Added 2026-12-23. The contact steps below never need a real lead: fill the hidden `website` field first, so the server answers "sent" and stores nothing (spec 0016, AC-4).

## UI / manual
- [ ] `/en/no-such-page` and `/ar/no-such-page` → a real 404 with the text first, then the V's four facets apart; at `full` they drift home and away again every 6 seconds, at `light` they settle once, with reduced motion they rest apart → AC-Y1
- [ ] Make a page throw (the browser test shows how) → the error page in the page's language, one facet with its tip broken off, no error detail shown, and "Try again" brings the page back → AC-Y1
- [ ] `/en/work` with a filter that has no project → the dashed plate at 160 by 120 over the text and its action; nothing loops → AC-Y2
- [ ] `/ar/contact`, send the form → three facets fill in turn beside the button, then the whole logo with the confirmation; an invalid form shows no art; a failed send shows one amber facet beside the error text → AC-Y3
- [ ] Play a video on a slow connection → the V's facets light in turn over the picture while it loads; with reduced motion, the V rests at 60% beside "Loading the video…" → AC-Y4
- [ ] `/en/design/art#states`, the assistant's face → four states you can tell apart at `still`; at `full` the ring breathes, the ring widens, three slivers of the V orbit, the pupil pulses. The orb keeps one size and place in all four → AC-Y5
- [ ] `/ar/design/art#brand` and `/en/design/art#brand` → the horizontal, stacked and mark lockups in Arabic and in English; at 320px nothing is cut, and the horizontal one breaks before "Tech & Media" and "تقنية وإعلام", never inside them, with no "|" left at the end of the first line → AC-Y6
- [ ] `/en/design` → one link to the art page; both are `noindex` and in neither `sitemap.xml` nor `llms.txt`; on a Production build both are a 404 → AC-9
- [ ] `/en/design/art#art`, the Built emblem on dark and on light → every corner label sits on clear ground, no line or facet runs through one → AC-S1
- [ ] In `#brand` → the browser tab icon, `favicon.ico`, 192, 512, the maskable icon after its round cut (the V stays whole) and the Apple icon → AC-Y6
- [ ] Add the site to a phone's home screen (Android and iPhone) → the V on the dark ground, the Arabic short name under it → AC-Y6
- [ ] Same block → six share images: the V, the blueprint in amber, the qamariya in coral, each in Arabic and in English, with the Arabic letters joined and no text cut → AC-Y7
- [ ] Select text on a dark page and on a light page → a turquoise tint and a teal tint, the text still easy to read; the focus ring is unchanged → AC-Y8
- [ ] Look through the header, the footer, the contact page and the video controls → library icons only for plain interface, video controls and other companies' logos → AC-Y9
- [ ] `/en/design/art` and `/ar/design/art`, blocks Marks, Emblems and scenes, State art, Logo icons and share images, Country maps → each shows on dark and then on light, and in both directions; every piece has a caption → AC-9
- [ ] In `#art` or `#states`, press Full, Light and Still → the art on the whole page follows; reload → your own level is back, because the switch saves nothing → AC-9
- [ ] Read "Art system" in `design.md` beside the code → the kit, the two renderings, the three layers, the eight angles, motion, interaction, budgets, and the steps to add a piece all match; no "Brand glyphs" section is left → AC-10
- [ ] Read every word in the art, the share images and the lockups, in both languages → no office, branch, registration, client name, price or made up number; the only number is the demo one on the art page, labelled as demo → AC-11

## Commands
- [ ] `npx vitest run src/components/brand "design/"` → the kit, angles, budgets, lockups, and the showcase guard pass. The guard fails by name when a registry piece, a mark, a map, a lockup, an app icon or a share image is missing on either tone → AC-9, AC-Y1 to AC-Y6
- [ ] `npx vitest run src/lib/brand src/lib/seo src/components/ui/icon-allowlist.test.ts` → the icon files, the share images and the icon allowlist → AC-Y6, AC-Y7, AC-Y9
- [ ] `npx playwright test e2e/art-showcase.spec.ts` → the three level switch, every picture loads, nothing spills at 320px → AC-9
- [ ] `npx playwright test e2e/system-art.spec.ts e2e/brand-outputs.spec.ts` → the state art at each level with axe, the icons, the manifest, the share images and the selection colour → AC-Y1 to AC-Y8
- [ ] `npx playwright test e2e/art-system.spec.ts e2e/design-system.spec.ts e2e/design-system-values.spec.ts e2e/design-system-behavior.spec.ts` → pass at their normal limits, with nothing else using the dev server → AC-4, AC-5, AC-7, AC-8, AC-9
- [ ] `npx playwright test e2e/country-map.spec.ts -g "own ids"` → every country on the art page, no SVG id used twice → AC-M8, AC-9
- [ ] Open `/en/design/art` and `/ar/design/art` in a fresh browser with the console open → no hydration warning. A unit test keeps every number in the art's markup to three decimals

## Value sourcing
- [ ] State art on the form: idle and invalid show none; sending, sent and failed follow the form's own state → row "State art on the form"
- [ ] Assistant face: each `state` prop value gives its own drawing on the art page → row "Assistant face"
- [ ] Share image: open `/api/share/built?l=ar` and `?l=en` → the title is in that language; an unknown kind or language is a 404 → row "Share image"
- [ ] Share image choice: a page with a CMS share image keeps it in `og:image`; clear it → the page gets `/api/share/<kind>` (`built` and `seen` on door and service pages, `default` elsewhere) → row "Share image choice"
- [ ] Lockup words: change the short name in Site settings and publish → the lockups on the art page change; no name is typed in the code → row "Lockup words"
- [ ] Motion level preview: the switch writes `data-motion` on `<html>` and no cookie → index row "Motion level"

## Still unproven
- [ ] **Share image fonts on a real Vercel deployment.** The font files are read from disk when the image is drawn. This works on a local server; no deployment has been checked. After the first preview deploy, open all six images and look at the Arabic letters → AC-Y7
- [ ] **YouTube's own spinner under our loader.** The stall is tested with a stand in for YouTube. On a real slow connection its spinner may show under ours → AC-Y4
- [ ] **Where the assistant's face goes.** The component and its design page entry are done; feature 23 places it → AC-Y5
- [ ] **Icons on real phones.** The files and the manifest are checked; no phone has installed them yet → AC-Y6
- [ ] **Web Vitals (AC-6)** stays open from Milestone 3

## Acceptance-criteria coverage
- AC-Y1 to AC-Y4 … state steps and `system-art.spec.ts` · AC-Y5 … design page step (placement: feature 23) · AC-Y6 … lockup and icon steps, `brand-outputs.spec.ts` · AC-Y7 … share image steps (Vercel fonts open) · AC-Y8 … selection step and test · AC-Y9 … allowlist test · AC-9 … showcase guard, `art-showcase.spec.ts`, look steps · AC-10 … reading step · AC-11 … wording step
