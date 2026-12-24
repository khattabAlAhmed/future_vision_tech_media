# 0020. Brand art system: art cut from the V, in two renderings and three layers

**Date**: 2026-12-19
**Status**: Superseded by [0021](../0021-brand-art-real-light/index.md)

## Summary

The thin line glyphs from spec 0019.2 looked like any free icon pack, so the owner turned them down. This spec replaces them with one art system built from the logo itself: the V's four facets and the eye's ring are the only brush. Built art is drawn like a blueprint (lines, measurements, amber), Seen art is lit like coloured glass (the Sana'a qamariya window, coral). It covers the large hero art, the scene illustrations for every service, the small marks cut from those scenes, a country map for each edition, and the art for states such as 404, sent and loading. Everything is hand built SVG in code (a vector drawing format the browser renders), animated with plain CSS, so it stays tiny, sharp and calm on slow phones.

## Structure

This is an umbrella spec (one decision split into parts). This `index.md` holds the shared contract every part builds on: the kit, the two renderings, the three layers, motion, interaction, budgets, themes and direction. The parts:

- [0001-art-kit-and-marks.md](0001-art-kit-and-marks.md): the kit primitives, the rendering tokens, the in view trigger, and the marks (the small set that replaces today's glyphs), with the `Glyph` API change.
- [0002-emblems-and-scenes.md](0002-emblems-and-scenes.md): the Built and Seen emblems, the 16 service scenes, process diagrams, numbers art, sector art, work card frames and the facet pattern tiles.
- [0003-country-map.md](0003-country-map.md): the per edition country map (Saudi Arabia on `/sa` and `/sa-en`, Yemen on `/ar` and `/en`), its country registry and how a new country is added.
- [0004-system-art.md](0004-system-art.md): 404 and error art, empty and form states, the loader, the assistant's face, logo lockups and app icons, art share images, the text selection colour, and the icon allowlist.

**Approved visual source**: the Claude design canvas "Future Vision art system and asset plan" (https://claude.ai/artifact/3kkkwSSXgfwANeEQs4VXos), approved by the owner on 2026-12-19 with "auto approve". Its direction board, five live sketches and three asset boards are the look to match. Where the canvas and this spec differ (marked "spec decision" in the parts), the spec wins.

**Supersedes**: [0019.2 brand glyphs](../0019-built-seen-worlds/0002-brand-glyphs.md). The glyph code from feature 35 (commits 4c01ea3 and 617c704) is kept as the starting point and reshaped, not thrown away (see Migration plan).

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:

- As a visitor, I want the pages to carry art that only this studio could have, so the site feels made by people who make things, not picked from a template.
- As a company in Saudi Arabia or in Yemen, I want the site to show my own country and its cities, so I feel the team works with businesses like mine, on my time.
- As a visitor on a weak phone or with reduced motion, I want the art to stay light and still, so it never costs me time or comfort.
- As an editor, I want each service to get its art from one field I already set, so I never ask a developer for a picture.
- As a screen reader user, I want decorative art hidden and meaningful art described in text, so I get the same facts as everyone else.

**Acceptance criteria** (shared contract; the parts add their own, prefixed `K` for kit and marks, `S` for emblems and scenes, `M` for the map, `Y` for system art):

- **AC-1**: The kit. Every piece of art is built only from the shapes in `src/components/brand/art/kit.ts`, which derives them from `vCorners` and `vEye` in `src/components/hero/v3d/geometry.ts`: facet triangles (the logo's four, and triangles whose straight edges run at 0°, 90° or the V's six edge angles), plates (two facet triangles joined along a diagonal, with top edges at 35.7° and 142.0°, two of the V's own edges, never the 30° of stock isometric art), the eye's ring and pupil, straight lines at 0°, 90° or the six edge angles, and the qamariya (0001 AC-K1). Every piece exports a pure `shapes()` function that returns its primitives, each tagged with a `kind` (`facet`, `plate`, `line`, `eye`, `qamariya`, `annotation`); its component only renders that list. A Vitest test walks every piece's `shapes()` and fails on: a `facet`, `plate` or `line` edge at an angle outside the list (tolerance 0.6°); a circle or arc that is not an `eye` or `qamariya` form; any point outside the board. Two kinds carry their own rules instead of the angle list: `qamariya` (its radial lead lines at multiples of 18° and 30°, and its two half rings, which are the window's own geometry) and `annotation` (angle arcs, dimension ticks and leader lines in Built art, never filled). Text labels and CSS clip paths are not walked.
- **AC-2**: Two renderings, chosen by door. `drawn` (Built pages and every shared page): linework in `--art-line` (an alias of the existing `--drawing-line`) at a 2px screen stroke that does not scale with size, annotations and labels in `--art-note` (amber) using Plex Mono and Latin digits, solid facets in the logo's turquoise and teal. `lit` (Seen pages only, `main[data-world="seen"]`): solid glass panes in coral, amber, turquoise, teal and paper at 85%, lead lines in the ground colour, a soft glow drawn as two larger copies of the panes at 12% and 6% opacity (no blur filter and no CSS gradient, so it paints cheaply on phones and keeps spec 0019.3 AC-R4), labels in Plex Sans 600 (spec 0019: mono is Built only). A piece takes its rendering from a `rendering` prop that its page passes, never from a guess inside the piece. Pages under `main[data-world="seen"]` pass `lit`, all others `drawn`, with one exception: a door panel (the home door panels, the menu doors) passes its own door's rendering, so the Seen panel is `lit` on a shared page. The country map is always `drawn`.
- **AC-3**: Three layers and their sizes. Hero art: a 960×720 board, shown up to the width of its column and never above 960 CSS px. Scene art: a 640×480 board, with a 320×320 square crop for cards. Marks: a 48 unit grid shown at 24, 32 or 48 CSS px, never smaller than 24. Every piece keeps its board's aspect ratio in layout (no layout shift while it draws). Labels inside art never render below 11 CSS px: each piece is a size container, and below a 640px container width its in art labels hide (`@container`) while every fact they carry is already in the page HTML (a caption, a list or the heading).
- **AC-4**: Motion levels (spec 0005). At `full`: the entrance (draw or light up) runs when the piece is 25% in view, idle loops run, pointer reactions run. At `light`: the entrance runs once, at most 1200 ms, then the piece rests; no loops, no pointer reactions. At `still`, and whenever `prefers-reduced-motion: reduce` matches: the finished frame, no animation at all. Every animation is a CSS animation. The element's own style is the finished frame; the start frame applies only under `html[data-motion="full"] [data-art-state="rest"]` and `html[data-motion="light"] [data-art-state="rest"]`, so without JavaScript, at `still`, or when no level is written, the art shows finished. `ArtTrigger` (0001 AC-K3) moves `rest` to `in` once, and at `full` toggles `in` and `out` as the piece leaves and enters view; idle loops run only while `in` (`animation-play-state: paused` when `out`), so nothing loops off screen. No piece imports GSAP or Lenis.
- **AC-5**: Interaction. Pointer reactions are CSS only (`:hover` on parts, `:has()` on the piece; no pointer tracking script), and run only at `full` and only under `(hover: hover) and (pointer: fine)`. No interaction ever carries information that is not also in the page text. Decorative art is `aria-hidden="true"`. Art that carries meaning (the country map, the form states) has `role="img"` with an `aria-label` from the dictionary, plus the facts as real text (0003, 0004). Anything a visitor can activate is a real `<button>` or `<a>`, at least 44 by 44 px.
- **AC-6**: Budgets. All art is rendered on the server as inline SVG. Raw markup per instance: hero art at most 24 KB, scene art at most 12 KB, a mark at most 1.5 KB, the country map at most 16 KB. A Vitest test renders each exported piece to static markup and checks its size. The only client code the art system adds is the in view trigger (0001) and the map's city readout (0003), together at most 3 KB gzipped. No new runtime dependency. Art below the first screen carries `content-visibility: auto` with its board size as `contain-intrinsic-size`. On every page that gains art, the Web Vitals check (`e2e/motion-vitals.spec.ts`) keeps passing and records the largest contentful paint entry's element: it must be the same element as before the art (the heading or the hero media), never an art `<svg>`.
- **AC-7**: Themes and contrast. Every colour in the art comes from CSS variables (the `--art-*` tokens in 0001, built on the existing primitives in `globals.css`), so the art works on dark and on light (spec 0011), and in the two more contrast blocks. `BlueprintV` and the measuring layer move from `--drawing-*` to the `--art-*` aliases. A mark that is the only identifier of a control meets 3:1 against its background (spec 0004 AC-4); the contrast test (`contrastPairs`) gains the `--art-line` (3:1) and `--art-note` (4.5:1) pairs in all four blocks (dark, light, dark more contrast, light more contrast).
- **AC-8**: Direction. Art never mirrors in RTL, except the directional marks `arrow` and `arrow-out`. Labels inside art follow the reading direction (their anchor flips with `dir`), come from the dictionaries in both languages, and use Latin digits in mono labels. The V is never mirrored (spec 0012). Art with geography or a fixed drawing direction (the map, the emblems) sets `dir="ltr"` on its SVG so text anchors do not flip, and sets each label's anchor itself.
- **AC-9**: Showcase. The hidden art preview page (`/[edition]/design/art`, linked from `/[edition]/design`, on its own page since 2026-12-23 so neither page gets too heavy) shows every piece: each mark at 24, 32 and 48, each scene, both emblems, the map for every registered country, and every state, on dark and on light, in both directions, with a switch for the three motion levels.
- **AC-10**: `design.md` gets an "Art system" section that replaces "Brand glyphs": the kit, the two renderings, the three layers with sizes, the angle list (0°, 90°, 35.7°, 42.9°, 63.3°, 112.4°, 140.5°, 142.0°), motion per level, interaction rules, budgets and the how to add a piece steps.
- **AC-11**: Honesty. No art implies an office, a registration, a client or a number the CMS does not hold. Numbers art reads the shared numbers from site settings. The map never labels a place as an office or a base, and the studio's own city is never pinned unless site settings name it (0003). Stand in art does not exist: every piece is final art, so the stand in media rule (0019.3) does not apply to it.

## Decision

**Chosen option**: Option 2: hand built SVG art in code, cut from the V's geometry, with CSS motion and one tiny in view trigger.

Every piece is a server rendered React component that draws SVG from shape data built with the kit's helpers, animated by CSS keyed on the motion level, with no illustration runtime and no raster files.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`) · `seo-aeo-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/seo-aeo-best-practices/`) for the art share images in 0004.

**Auto approved picks** (the owner said "auto approve"; each is the recommended option, with its runner up in rationale.md):

| Decision | Pick | Runner up |
|---|---|---|
| How art is made | SVG in code from the V geometry | A commissioned illustrator, exported to SVG |
| Motion engine | CSS keyframes plus one in view trigger | GSAP scroll timelines (already lazy loaded at `full`) |
| Assistant face | CSS states on the same SVG | Rive (a state machine animation runtime) |
| Which service art to show | The existing `service.glyph` field, relabelled "Art" | A new `service.art` field |
| Sector art | A facet frame and duotone on the sector's CMS image | A drawn scene per sector |
| Country shapes | Natural Earth outlines (public domain map data), simplified once and committed | Hand traced outlines |
| Country registry | Code (`src/lib/maps/`), copy in site settings | A Sanity document per country |
| Map dots | One dot pattern clipped by the outline path | One SVG circle per dot |
| Plain UI icons | Phosphor stays, allowlist widened | Redraw them as marks |
| Crossings, ruler, grain, letterbox | Keep feature 34's versions | Redraw them |
| Offline deliverables (social kit, print, email header, logo sting video, showreel poster) | A design task outside the site build | Build them in this feature |

## Feature design

**Where the code lives**:

| Path | What |
|---|---|
| `src/components/brand/art/kit.ts` | Pure shape helpers on top of `glyphs/geometry.ts` (`edge`, `go`, `meet`, `atX`, `atY`, `glyphAngles`): `facet()`, `plate()`, `eye()`, `qamariya()`, `boardOf()` |
| `src/components/brand/art/art-frame.tsx` | `ArtFrame`: the `<svg>` wrapper every piece uses (viewBox from the board, `rendering` class, `aria` handling, `data-art-state`) |
| `src/components/brand/art/art-trigger.tsx` | `ArtTrigger`: the one client component; sets `data-art-state="in"` on its child when 25% in view (0001) |
| `src/components/brand/art/art.css` | The motion and interaction rules for every piece, imported once from `globals.css` |
| `src/components/brand/marks/` | The marks (today's `glyphs/`, reshaped, 0001) |
| `src/components/brand/scenes/` | One file per service scene (0002) |
| `src/components/brand/emblems/` | `BuiltEmblem` (today's `BlueprintV`, grown), `SeenEmblem` (the qamariya) |
| `src/components/brand/states/` | 404, empty, form and loader art, the assistant face (0004) |
| `src/lib/maps/` | The country registry, outlines and cities (0003) |
| `src/components/maps/country-map.tsx` | The map section and its client readout (0003) |

**Data model sketch** (Sanity, public content only; no lead data is touched):

| Document | Field | Type | Change |
|---|---|---|---|
| `service` | `glyph` | string, options per door (spec 0019.2 AC-G4) | Kept. Title becomes "Art", description says it picks the scene and the mark. No data migration. |
| `siteSettings` | `countryMap` | object: `show` (boolean, default true), `heading` (localeString), `intro` (localeText) | New, in a new "Map" group. Default copy for every market. |
| `siteSettings` | `sa.countryMapHeading`, `sa.countryMapIntro` | localeString, localeText | New, in the existing "Saudi version" group. Override on `/sa` and `/sa-en` when filled (the existing `sa` pattern). |
| `siteSettings` | `studioCity` | string, options from the Yemen registry city ids, optional | New, in the "Map" group. When set, the Yemen map marks that city as the studio's (AC-11). Empty: no studio pin. |

The `siteSettingsQuery` gains these fields; `npm run typegen` runs after the change; the seed gains English and Arabic copy for `countryMap` and the `sa` overrides.

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Service scene and mark | which drawing | `service.glyph`, else the door mark by `service.side` (0001 AC-K4) |
| Rendering of a piece | `drawn` or `lit` | the page passes it: Seen pages `lit`, door panels their door's, all others `drawn` (AC-2) |
| Motion level | `full`, `light`, `still` | `html[data-motion]` written by the head script (spec 0005) |
| In view state | `data-art-state` (`rest`, `in`, `out`) | server renders `rest`; `ArtTrigger` (IntersectionObserver at 25%) |
| Map country | registry entry | the edition's `market` (`ye` → `YE`, `sa` → `SA`) through `countryForMarket()` (0003) |
| Map heading and intro | copy | `siteSettings.countryMap`, overridden by `siteSettings.sa.*` on Saudi editions |
| Map studio pin | city id | `siteSettings.studioCity`, else none |
| City local time | time text | the city's `timeZone` in the registry, formatted on the client with `Intl.DateTimeFormat` (`ar-u-nu-latn` or `en`, `HH:mm`), refreshed every 60 s |
| Numbers art values | projects, years, clients | `siteSettings.stats` (the shared numbers) |
| Labels inside art | words | `dictionary.art.*` in both languages |
| Art share image | picture | `/api/share/[kind]?l=<ar or en>&v=<SHARE_ART_VERSION>` (0004), used only when the page has no CMS share image; the page passes `shareKind` to `pageMetadata()` |

**Key invariants**:

- A piece never decides its own rendering, motion level or language; it reads props and the `data-*` attributes above.
- The finished frame is each element's own style; animations only describe how it gets there.
- Art never mirrors, except `arrow` and `arrow-out`.
- No art file is a raster image, except the app icons and the generated share images (0004).

**Security model**: public decorative content only. No new route takes visitor input except `/api/share/[kind]`, whose `kind` and `l` are checked against fixed lists (unknown: 404). No lead data, no cookies.

**Configuration required**: none.

**Critical test scenarios**:

- Happy path: the web service page in `/ar` and `/en` shows the website scene drawing in on scroll at `full`, once at `light`, finished at `still`; the layer grid shows the matching mark; verifies **AC-1** to **AC-4**, **AC-8**.
- Budget: a scene grown past 12 KB fails the size test; verifies **AC-6**.
- Angle: a scene with a 30° edge fails the kit test; verifies **AC-1**.
- Theme: every piece on `data-theme="light"` passes axe and the contrast pairs; verifies **AC-7**.
- Map: `/sa` shows Saudi Arabia and its cities, `/ar` shows Yemen with Socotra, no pin says office; verifies **AC-11** and 0003.
- Reduced motion: with `prefers-reduced-motion: reduce`, no element on any page has a running animation; verifies **AC-4**.

## Build plan

Tracer Bullet (the project default): one thin piece end to end first, then thicken.

1. The kit, `ArtFrame`, `ArtTrigger`, `art.css`, the `--art-*` tokens and their contrast pairs, the kit angle test and the budget test, and an empty "Art system" block on the design page, satisfies **AC-1**, **AC-4** to **AC-7**, **AC-9**
2. Thin thread: the website scene (0002 AC-S3) on the web service page hero and the website mark in the layer grid, in `/ar` and `/en`, at all three motion levels, light and dark, with axe and Web Vitals, satisfies **AC-1** to **AC-8**
3. The marks: reshape today's glyphs into the 48 grid mark set, the `Glyph` size change, the new Gulf and chat marks, the Studio preview, and the allowlist update (0001 AC-K1 to AC-K6, 0004 AC-Y9), satisfies **AC-1**, **AC-3**, **AC-7**, **AC-8**
4. The other 15 service scenes (0002 AC-S3, AC-S4), placed on service heroes, the Built layer grid, the Seen chapter reel and the home door panels, satisfies **AC-1** to **AC-6**
5. The emblems: `BuiltEmblem` from `BlueprintV`, and `SeenEmblem` (the qamariya) on the home Seen panel and the Seen share image (0002 AC-S1, AC-S2), satisfies **AC-2** to **AC-5**
6. Process diagrams, numbers art, sector art, work card frames and the pattern tiles (0002 AC-S5 to AC-S9), satisfies **AC-2**, **AC-4**, **AC-11**
7. The country map: registry, outlines, cities, the `siteSettings` fields with typegen and seed, the section on home and contact, the readout (0003), satisfies **AC-5**, **AC-6**, **AC-11**
8. System art: 404, empty, form states, loader, assistant face, lockups and app icons, art share images, selection, the manifest and the error boundary (0004), satisfies **AC-2** to **AC-5**, **AC-9**
9. `design.md` "Art system" section, the full showcase, and removing the "Brand glyphs" section, satisfies **AC-9**, **AC-10**

## Consequences

**Positive**:

- The site gets a look no template can copy, cut from the logo, with the Yemeni identity inside the geometry.
- Art weighs kilobytes, renders on the server, prints sharp at any size, and themes with CSS.
- One field per service drives the scene and the mark, so editors keep full control with nothing new to learn.

**Negative / tradeoffs**:

- Every drawing is code: changing a scene needs a developer, not a designer in a drawing tool.
- 40 drawings are real work; the build plan ships them in slices, and some pages wait for theirs.
- Hand built art can look stiff if the craft is rushed; the showcase and the owner's review are the quality gate, not the tests.
- The angle rule limits what can be drawn; some ideas will not fit and must be reworked, by design.
- If the page's scripts fail after the head script has written the motion level, art below the first screen stays at its start frame (hidden). Every other island would be broken too, so this is accepted, and the e2e checks catch it.

**Neutral**:

- Feature 35 grows from an icon set into the art system; the scope now calls it "Brand art system".
- The assistant face is built here and used by feature 23 when that is built.

## Migration plan

**Strategy**: strangler (build the new beside the old, then switch over piece by piece).
**Phases**:

1. Marks reuse today's `Glyph` and `ServiceGlyph` names and props, so every caller keeps working while the shapes change underneath (build task 3).
2. Scenes and emblems are added beside today's art (`BlueprintV`, `Iris`, `DoorPanelWorld`); each page switches when its piece lands (tasks 4 to 6).
3. `BlueprintV` becomes `BuiltEmblem` with a re export kept until nothing imports the old name, then removed.

**Rollback**: each phase is its own commit; reverting one restores the previous art for those pages.
**Risks**: the size change of `Glyph` (`sm` 16 goes away) can shift layouts that used 16 or 20 px icons; the Playwright layout checks and the showcase catch it.

## Follow-up

- [ ] The 3D V hero's materials (canvas asset 02): a follow up to the hero work, reusing the kit's two tones.
- [ ] Offline deliverables (social kit, email header and signature, print set, logo sting video, showreel poster and chapter frames): a design task outside the site, made from the same kit; enroll through `/scope` when wanted.
- [ ] Sector scenes as drawings, once the real sector list is final (today only two test sectors exist).
- [ ] Feature 23 (assistant) uses `AssistantFace` from 0004 when it is designed.
- [x] Owner: which city to pin on the Yemen map. Decided 2026-12-22: none for now (`siteSettings.studioCity` stays empty; it can be set in the dashboard later).
