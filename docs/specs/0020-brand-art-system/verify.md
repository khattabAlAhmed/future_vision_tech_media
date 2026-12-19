# Verify: Brand art system · spec 0020 · updated 2026-12-19
_Steps derived from spec 0020 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Milestone 1 (the kit, tokens, trigger and tests, then the website scene and mark). Later milestones append their own steps here.

Note: the Sanity `development` dataset was last written on 2026-10-20 and has no `glyph`, specs, deliverables or steps on the seed services, so the web service page shows no scene until `npm run seed` runs (it replaces the development dataset). The steps below that need the scene on the service page assume a reseeded dataset and a web service with no cover image.

## UI / manual
- [ ] Open `/en/design#art` at `full` (motion switch) → the website scene and its card crop start hidden, then draw in when 25% in view; scroll away and back → `data-art-state` goes `out` then `in` → AC-4, AC-K3
- [ ] Same at `light` → it draws in once, the whole entrance ends within 1200 ms, and stays `in` after scrolling away → AC-4
- [ ] Same with reduced motion (or `still`) → the scene is finished at once, no animation runs → AC-4
- [ ] Hover the scene at `full` with a mouse → the layout plate lifts and the code plate drops; at `light` and `still` nothing moves → AC-5
- [ ] Look at the scene on dark and on light (`#art`, `#art-light`) → drawn rendering: turquoise or ink lines, amber notes, solid turquoise and teal facets, no blur or gradient → AC-2, AC-7
- [ ] Narrow the window until the scene column is under 640 px → the in art labels hide; over 640 px they show and are 11 px or larger → AC-3
- [ ] The card crop shows only the 320 by 320 window, with the content plate inside it → AC-3, AC-S3
- [ ] `/ar/design#art`, both the LTR and RTL copies → the drawing never mirrors, Arabic labels sit to the left of their leader lines, `35.7°` keeps Latin digits → AC-8
- [ ] With a reseeded dataset and the web service's cover image removed, open `/ar/services/<web service>` and `/en/...` → the website scene fills the hero column beside the heading; with the cover image set, the image shows and no scene → AC-S4 (thin thread)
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
