# 0020. Brand art system: rationale

The decision record behind [index.md](index.md). `/develop` reads the index and the parts; this file is for people.

## Context

Feature 35 shipped a set of 25 thin line glyphs drawn from the V's angles (spec 0019.2). On screen they read as one more free outline icon pack: 1.5px hairlines next to bold Alexandria headings, details lost at 16 and 20px, and nothing in them a visitor would connect to the logo. The owner rejected them on 2026-12-19 and asked for art, not icons: pictures and vector illustrations that can be used across pages, animated and interactive, that give the site a professional feel no template has.

The site already has strong brand pieces to grow from: the 3D V hero, the blueprint V on the Built overview, the iris on the Seen overview, the door crossings, the ruler, grain and letterbox layers from feature 34. What it lacks is art in the middle of pages (service cards, steps, numbers, sectors), at the edges (404, empty results, form states) and in the small places (menus, chips, labels). Those are exactly where a template shows its seams.

The owner also asked for a map, and corrected the first sketch ("from Yemen to the Gulf"): each visitor should feel the studio works in their own country. A Saudi visitor sees Saudi Arabia and its main cities; a Yemeni visitor sees Yemen; more countries come later. That sits against hard honesty rules in AGENTS.md: no hint at a Saudi office or registration, no fake clients, and the Yemeni identity shown as a strength.

The forces: art must stay inside mobile Core Web Vitals "good" and the light version on weak devices; respect the three motion levels and reduced motion; work in RTL and LTR, dark and light; stay accessible (WCAG 2.2 AA); and be buildable by the team that maintains the site, with no designer on staff. Not deciding means the retrofit (feature 37) and every later page keep reaching for stock icons and empty space.

## Options considered

### Option 1: Fix the glyphs in place

Keep the 25 glyphs and make them heavier: a 2px stroke, larger minimum sizes, a facet fill.

**Pros**:
- The smallest change; the rollout from feature 35 is already done.

**Cons**:
- It answers only the small layer. The owner asked for art in pages, and icons alone cannot carry that.
- Heavier outline icons are still icons; the "generic pack" feel comes from the format, not only the weight.

### Option 2: Hand built SVG art in code, cut from the V (chosen)

One kit of shapes derived from the V's geometry (facets, plates, the eye, the qamariya), two renderings by door (drawn for Built, lit for Seen), three layers (hero, scene, mark), plus a country map and system art. Every piece is a server rendered React component with CSS motion.

**Pros**:
- Every piece is visibly the logo's family; nothing can be mistaken for stock.
- Kilobytes per piece, sharp at any size, themeable with CSS variables, works at every motion level with no new runtime.
- The angle and budget rules are testable, so the family holds as more pieces are added.

**Cons**:
- Changing art needs code; there is no drawing tool round trip.
- About 40 pieces is real work, and stiff results are possible if the craft is rushed.

### Option 3: Commission an illustrator, export to SVG or Lottie

A freelance illustrator draws the set to a brief; files are exported and placed.

**Pros**:
- A trained hand; the richest drawings.

**Cons**:
- Exported SVG is heavy and hard to theme or animate per motion level; Lottie adds a runtime (about 60 KB) and per frame scripting on weak phones.
- Every later change waits on a person outside the team, and the look drifts between rounds.

### Option 4: AI generated raster illustrations

Generate images per page with an image model, served through the CDN.

**Pros**:
- Fast to produce many images.

**Cons**:
- Raster art weighs hundreds of KB per page, blurs or bloats on large screens, cannot theme, cannot animate per motion level.
- The look is the current generic "AI illustration" style, which is the template feel the owner rejected.

## Rationale

Option 2 is the only option that answers all of the owner's asks (art, not icons; in pages; animated and interactive; feels professional) inside the performance and motion rules. The logo's geometry is a strong enough brush: four facets, six angles and an eye give a visual language that is recognisable at 24px and at 960px. Building it in code, on the geometry module the 3D hero already uses, means the art and the logo can never drift apart.

Option 1 was the cheapest and is kept inside Option 2: the marks reuse the `Glyph` API and feature 35's rollout, with new drawings. Option 3 was the runner up for quality, and stays open for the offline deliverables (social kit, print, sting video), where a designer's hand adds most and runtime cost does not apply.

The qamariya (the coloured half moon window over Sana'a doors) carries the Seen door because Seen is about light and colour, and it puts the Yemeni identity into the art as a strength. The blueprint carries Built because Built is about measured, engineered work.

For the map, the country follows the edition, not the visitor's location, because AGENTS.md forbids forcing anything by location and the editions already state the market. Geography lives in code (typed, tested, never edited by hand in the CMS); the sentence that makes a claim lives in the CMS, so the owner controls it.

## Auto approved decisions

The owner said "auto approve" on 2026-12-19. Each pick below is the recommended option; the runner up is noted.

| # | Decision | Pick | Runner up | Why |
|---|---|---|---|---|
| 1 | Shape of the work | Umbrella spec 0020, superseding 0019.2 | Update 0019.2 in place | The art system is four parts; 0019.2 was one icon set |
| 2 | Art language | Facets as the brush, `drawn` and `lit` renderings, three layers | One rendering for both doors | The doors are meant to feel like two worlds (spec 0019) |
| 3 | Production | SVG in code | Illustrator exports | Budget, theming, motion levels, no outside dependency |
| 4 | Motion | CSS plus one in view trigger | GSAP timelines | Works at `light`, where GSAP never loads |
| 5 | Interaction | Pointer reactions at `full` with a fine pointer only, never carrying information | Interaction at every level | Touch and weak devices get calm art; no hover only facts |
| 6 | Budgets | 24 KB hero, 12 KB scene, 1.5 KB mark, 16 KB map | One global budget | Per layer caps catch the piece that grows |
| 7 | Service art field | Reuse `service.glyph` | New `service.art` | No data migration; one field drives scene and mark |
| 8 | Marks size | 24, 32, 48; no 16 | Keep 16 | Detail at 16px was a reason the glyphs failed |
| 9 | Map country | Follows the edition's market; Gulf clients page always Saudi | Visitor location | AGENTS.md forbids forcing by location |
| 10 | Map data home | Code registry under `src/lib/maps/` | Sanity documents | Geography is not editorial content |
| 11 | Map source | Natural Earth 1:10m, simplified once, committed | Hand traced | Public domain, accurate, reproducible |
| 12 | Map controls | A real city list; pins decorative | Clickable pins only | Accessible, no tiny targets |
| 13 | Studio pin | Opt in through `siteSettings.studioCity`, Yemen only | Always pin Sana'a | The owner has not named the city; never a Saudi pin |
| 14 | Sector art | Facet frame on the CMS image | A drawing per sector | Only two test sectors exist |
| 15 | Plain icons | Phosphor stays for UI, video controls and third party marks | Redraw all | No brand gain, more risk |
| 16 | Share images | Generated for `default`, `built`, `seen`; CMS first | One per page type | Covers every page on day one |
| 17 | Feature 34 layers | Keep crossings, ruler, grain, letterbox | Redraw them | They already work and match the kit |
| 18 | Offline deliverables | Follow up design task | Build now | Not site code |
| 19 | References | None in the spec | Sources | Keeps the spec clean; the canvas is the visual source |
| 20 | Cross check | Run it on another model | Skip | Beta tier |

## Asset inventory

The 31 assets from the approved canvas, and where each lands. "Spec decision" marks a change from the canvas.

| # | Asset | Lands in | Note |
|---|---|---|---|
| 01 | Logo lockups | 0004 AC-Y6 | |
| 02 | 3D V hero materials | Follow up | Belongs to the hero work, not the art system |
| 03 | Favicons and app icons | 0004 AC-Y6 | |
| 04 | Logo sting | Follow up (offline) | The site keeps the existing V entrance |
| 05 | Facet pattern tiles | 0002 AC-S9 | |
| 06 | Built emblem | 0002 AC-S1 | |
| 07 | Seen emblem, the qamariya | 0002 AC-S2 | |
| 08 | Door crossings | Kept from feature 34 | Spec decision |
| 09 | Built measuring layer | Kept from feature 34 | Spec decision |
| 10 | Seen light layer | Kept from feature 34 | Spec decision |
| 11 | Built service scenes, 10 | 0002 AC-S3 | Budget 12 KB (canvas said 10 KB; spec decision) |
| 12 | Seen service scenes, 6 | 0002 AC-S3 | |
| 13 | Service marks, 16 | 0001 AC-K4 | |
| 14 | Door marks | 0001 AC-K4 | |
| 15 | Sector scenes | 0002 AC-S7 frame now, drawings as follow up | Spec decision |
| 16 | Process diagrams | 0002 AC-S5 | |
| 17 | Country map per edition | 0003 | Board 960 wide with height from the country (canvas said 1200×600; spec decision); placed on home, contact, Gulf clients (canvas said about; spec decision) |
| 18 | Shared numbers art | 0002 AC-S6 | |
| 19 | Work card frames | 0002 AC-S8 | |
| 20 | 404 and error art | 0004 AC-Y1 | |
| 21 | Empty states | 0004 AC-Y2 | 160×120 (canvas said 320×240; spec decision, they sit beside text) |
| 22 | Form states | 0004 AC-Y3 | |
| 23 | The assistant's face | 0004 AC-Y5 | Placed by feature 23 |
| 24 | Loader | 0004 AC-Y4 | |
| 25 | UI icons | 0004 AC-Y9 | Phosphor kept for UI (canvas said a redrawn family; spec decision) |
| 26 | Focus and selection | 0004 AC-Y8 | Selection colours only; the focus ring and the cursor stay as they are (spec decision) |
| 27 | Share images | 0004 AC-Y7 | Three kinds, CMS first (spec decision) |
| 28 | Social kit | Follow up (offline) | |
| 29 | Email header and signature | Follow up (offline) | |
| 30 | Showreel poster and chapter frames | Follow up (offline) | |
| 31 | Print set | Follow up (offline) | |

## Cross check

A read only review on another model (2026-12-19) found 18 gaps. All were applied under the owner's auto approve: a tagged `shapes()` export so the angle test can walk every piece, with named rules for the qamariya and for annotations; CSS only hover; start frames only while JavaScript has marked a piece `rest`, and loops paused off screen; a label floor and container queries for small screens; the door panel exception to the rendering rule; `--art-*` as aliases of the existing `--drawing-*` tokens in all four contrast blocks; mask tiles; the real hosts for error, loader and form states; the manifest and the icon file conventions; the share route's language, version and fonts; no figures in scene labels; filled numbers text; fixed ratio facet frames; the map's fitted board, data download path, boundaries and time format; the Studio colour fallback and the `Glyph` size mapping. One fix changed on the way in: the reviewer suggested a radial gradient for the Seen glow, which spec 0019.3 AC-R4 forbids, so the glow is two low opacity copies of the panes instead. The reviewer's dropped focus ring facet became a spec decision (the focus ring stays as it is).
