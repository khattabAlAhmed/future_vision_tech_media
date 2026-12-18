# 0019.1 Door pages: the Built and Seen overviews, service templates and home panels

## Summary

This part says exactly what each door page shows, in what order, and where every value comes from. Built pages read like an engineering drawing (a measured grid, mono labels, the V drawn as a blueprint, services as a system of three layers). Seen pages read like a screening room (letterboxed film frames, an iris opening onto the work, services as film chapters, steps shown like film credits). The home page's two door panels become small previews of each world.

## Requirements

Built on the shared contract in [index.md](index.md) (accents, motion tokens, fonts, themes, data model). The look to match is the approved canvas artboards **Built A · Live schematic** and **Seen A · Screening room**.

### Built overview (`/[edition]/built`)

- **AC-D1**: Hero, in this order: a ruler strip across the top edge (fine ticks every 8px, tall ticks every 80px, CSS only); a sheet row with "Sheet 01 / 02 · Built" at the start and the studio line at the end (`ui.worlds.built.sheet`, `ui.worlds.built.studioLine`); the `<h1>` with the door name (`ui.shell.door.built.name`: "Built" or "ما يُبنى"); a measured rule under it (end ticks, a line, the motto `ui.worlds.built.motto` in the middle: "Built to work" or "نصنع ما يُبنى"); the door description (`ui.overview.description.built`, existing); an amber "Request a quote" button to the contact page and a "See the system" link to `#system`. Beside the text (below it on phones) sits `BlueprintV`: the logo's four facets drawn as outlines over faint teal faces, dashed construction lines, the eye's ring and pupil as circles, the six corners marked A to F in `vCorners` key order (A `leftTip`, B `leftBase`, C `point`, D `valley`, E `rightTip`, F `rightBase`) with their coordinates, and dimension lines for the width 2.000 and the height 1.625. The section background is the measured grid (a 40px minor and 200px major grid in `--drawing-line` at low opacity). The drawing colors come only from the world tokens (`--drawing-line`, `--drawing-face`, `--drawing-label`).
- **AC-D2**: At `full`, the four facets draw on (stroke dash offset to zero) one after another, over `--door-duration-draw` with `--door-ease` and `--door-stagger` between facets. At `light` and `still`, and with reduced motion, the drawing is in its finished state from the first paint. The drawing is server rendered SVG, `aria-hidden="true"`, never mirrored in RTL (the text column moves to the other side in RTL; the drawing does not flip).
- **AC-D3**: "The system" (`#system`): an aside column with the index "02" and the section name, the heading and a lead line (dictionary), then one row per layer in the fixed order Interfaces, Logic, Ground (`ui.worlds.layers.<layer>.name` and `.line`, for example "Interfaces · What people use"). Each row holds the visible Built services of that layer for the edition, in edition order (`marketOrder`), as cells joined by 1px lines. Each cell is one link to the service page with: the index `S-01`, `S-02` and so on (the service's position among all visible Built services, counted across the layers in layer order, two digits, Latin), its glyph (0002), its title and its summary. A layer with no services is not rendered. Cells are at least 44px tall and wrap to one column on phones.
- **AC-D4**: "How we build": the aside index "03", the heading, then the Built door steps (`siteSettings.doors.built.process`) along a ruler, numbered `01` to `0n`, each with its title and text. On desktop, 2 to 4 steps sit in one row of that many columns; 5 steps wrap as 3 then 2, and 6 as 3 then 3. On phones they stack.
- **AC-D5**: "Selected work" then the closing. Selected work shows up to 2 work items: visible and linked to at least one Built service, ordered by the work list's own rule (`marketOrder`, as `workListQuery` does: Saudi work first on `/sa` and `/sa-en`, then Studio order; work is never filtered by market, as on the work page). Editors choose which work leads by its Studio order. Each is a plate: the work's `coverImage` inside four corner crop marks, the work title, and a mono caption "client · year · service titles" (the client's name, the year, and the titles of its Built services joined by " · "). Each plate links to its case study, and an "All work" link goes to the work page. The section is not rendered when no work fits. The closing has the heading "Have something to build?" (dictionary), a line that asks for a quote and never names a price, the amber quote button, a WhatsApp link (`whatsappHref` with the edition's number, spec 0008 AC-11) when a number is set, and a title block: Drawing (the door name), Sheet ("01 / 02"), Studio (`siteSettings.brandShort`), Based in (`siteSettings.address.locality` plus `ui.shell.country.ye`, "Yemen" or "اليمن"), Scale ("1 : 1").

### Seen overview (`/[edition]/seen`)

- **AC-D6**: Hero: a dark band (pinned dark in both themes) with black letterbox bars above and below (56px on desktop, 24px on phones). Inside, the still is `siteSettings.doors.seen.heroImage` (loaded with priority, `sizes="100vw"`, through the Sanity loader of spec 0007), or, when that is empty, the logo's eye drawn large (the ring in turquoise, the pupil in teal) at the iris position. The letterbox bars use `--letterbox`. Over the still, `Iris`: a dark layer (`--iris-scrim`) with a round opening at the end side of the frame (right in LTR, left in RTL), an `--iris-ring` ring on the opening's edge and a coral dotted ring just outside it, plus a film grain at `full` only: a small tiled noise image (a static WebP of 8 KB or less under `public/`) at 7% opacity, not a live SVG filter, so weak phones never pay for a full width filter paint. A label row shows "Reel 02 · Seen" (`ui.worlds.seen.reel`). The `<h1>` (door name, `ui.shell.door.seen.name`), the door description and a "Play the showreel" button sit at the start side, bottom. The button opens the existing `VideoPlayer` in dialog mode with `siteSettings.showreel`; it is not rendered when no showreel is set.
- **AC-D7**: At `full`, the iris opens (its radius grows from 24px to its full size) over `--door-duration-draw` with `--door-ease`, then the text rises in. At `light`, `still` and with reduced motion, the iris is open and the text is in place from the first paint. The text over the hero keeps 4.5:1 contrast because it sits only on the 86% dark layer, never inside the opening.
- **AC-D8**: "Chapters": the heading and a lead line, then a horizontal reel of every visible Seen service for the edition, in edition order (`marketOrder`). Each chapter: a letterboxed 16:9 frame with the service `coverImage`, "Chapter 01" and so on (position, two digits, coral, in the Seen label face: Plex Sans or Plex Sans Arabic 600 with `tabular-nums`, never mono), its glyph, its title as a link to the service page, and its summary. The reel is a native horizontal scroll with scroll snap, starts at the start side (RTL aware), shows part of the next frame as a cue, and is fully usable by keyboard (each title link is in tab order and scrolls into view). Previous and next buttons (a small client component, 44px targets) appear only when JavaScript runs and the reel overflows. Frames are 440px wide on desktop and 80% of the viewport on phones.
- **AC-D9**: "Now showing" (selected work): up to 3 work items linked to at least one Seen service, chosen and ordered as in AC-D5 (no market filter). The first is a large 2.39:1 frame inside letterbox bars with a centered credits caption (title, then "client · year · service titles" in the Seen label face; coral on the pinned dark band, `ink` if the theme makes the band light); the next two sit side by side in 16:9 frames. With 1 item only the large frame shows; with 2, the large frame and one small. Not rendered when none fits. An "All work" link goes to the work page.
- **AC-D10**: "How a film gets made" (pinned dark): the Seen door steps (`siteSettings.doors.seen.process`) shown like closing credits: a two column list, the role on the end aligned side ("01 · STORY" in coral, in the Seen label face; Arabic in Plex Sans Arabic 600) and the text on the other side. Then the closing: "Have something to be seen?" (dictionary), the quote line, the coral quote button and the WhatsApp link, then the shared footer.

### Built service template (`/[edition]/services/[slug]` with `side == "built"`)

- **AC-D11**: Hero: the ruler strip and a sheet row "Sheet S-0n · <layer name>" (the index as in AC-D3), the service glyph, the `<h1>` title with the measured rule, the summary, the amber quote button, and the `coverImage` as a plate with corner crop marks (priority image, the LCP candidate).
- **AC-D12**: Sections in this fixed order, each one not rendered when its content is empty: the overview (`body`, through `RichText`, at prose width); the spec sheet (`specs` as a two column mono list of label and value with ruled rows); the deliverables (`deliverables` as numbered modules `D-01`, `D-02`… joined by 1px lines, each with title and text); "How we build" (the Built door steps, as in AC-D4); related work (up to 3 visible work items whose `services` include this service, ordered as in AC-D5, as plates); the FAQ (the visible `faq` entries whose `services` include this service, in a `DisclosureGroup`, with FAQPage JSON-LD, new on this page, built with the existing `faqPageNode` builder in `src/lib/seo/json-ld/` and read with the `faq` tag); the quote block (spec 0008 AC-11, restyled to the Built world); other services (up to 4 other visible Built services from `doorServices`, same layer first, then the rest in edition order, as cells like AC-D3).
- **AC-D13**: The Built template never shows Seen only fields (`stills`, `reel`), and its sections alternate shapes so no two neighbors share one (0003, AC-R3).

### Seen service template (`/[edition]/services/[slug]` with `side == "seen"`)

- **AC-D14**: Hero: a dark letterboxed band with the `coverImage` cropped to 2.39:1 (hotspot aware, priority image), "Chapter 0n" (position as in AC-D8), the service glyph, the `<h1>` title and the summary at the start side, bottom, over the same dark layer rule as AC-D7. A "Play the reel" button opens `VideoPlayer` in dialog mode with `service.reel` when it is set, and is not rendered otherwise.
- **AC-D15**: Sections in this fixed order, each one not rendered when empty: the overview (`body`); the stills reel (`stills`, the same reel component as AC-D8 with 16:9 frames, alt text from each image, lazy loaded); the credits (`deliverables` as credits rows like AC-D10, title as the role and text beside it; this section follows the theme, so on light the role text is `ink`, never coral); related films (as AC-D12's related work, shown as letterboxed 16:9 frames with credits captions); "How a film gets made" (the Seen door steps, as AC-D10); the FAQ (as AC-D12, Seen styled); the quote block (coral); other chapters (up to 4 other visible Seen services from `doorServices` in edition order, as small letterboxed frames).
- **AC-D16**: Both service templates keep every working part of spec 0008: the route gate and its 404 or redirect, `generateStaticParams`, metadata, Service and Breadcrumb JSON-LD (plus FAQPage, new here, when a FAQ shows), the sitemap and `llms.txt` entries, draft preview, and all text in the server HTML with JavaScript off. The template is picked only by `side`.

### Home door panels

- **AC-D17**: The two door panels on the home page (`home-body.tsx`) keep their links to `/built` and `/seen`, the door name and the door intro (`siteSettings.doors.<door>.intro`, existing), and gain a mini world: the Built panel shows the measured grid and a small `BlueprintV` without labels or dimensions, with the amber accent; the Seen panel shows a small dark letterbox with the Seen hero still (or the drawn eye) behind a small `Iris`, with the coral accent. At `full`, hovering or focusing a panel draws the V or opens the iris (at the door tokens); at `light`, `still` and with reduced motion they show finished. The mini worlds are `aria-hidden="true"`; the panel's accessible name is the door name.

## Feature design

**Components** (server components unless noted; under `src/components/worlds/`):

| Component | Door | What it is |
|---|---|---|
| `worlds/built/blueprint-v.tsx` | Built | The drawn V from `vCorners`, `vEye` and `vSize` in `src/components/hero/v3d/geometry.ts`; props `labels` (corners and dimensions on or off), `size`, `draw` (animate at full) |
| `worlds/built/ruler.tsx`, `measured-rule.tsx`, `crop-plate.tsx`, `layer-grid.tsx`, `title-block.tsx`, `built-steps.tsx` | Built | The ruler strip, the measured line under a title, an image inside crop marks, the layered service cells, the drawing title block, the steps on a ruler |
| `worlds/built/built-overview.tsx`, `built-service.tsx` | Built | The two Built templates |
| `worlds/seen/iris.tsx` | Seen | The dark layer with the round opening, rings and grain; props `image` (optional), `side` aware position, `open` (animate at full) |
| `worlds/seen/letterbox.tsx`, `chapter-reel.tsx` (plus `reel-buttons.tsx`, client), `credits.tsx` | Seen | The letterbox frame, the horizontal reel, the credits list |
| `worlds/seen/seen-overview.tsx`, `seen-service.tsx` | Seen | The two Seen templates |
| `worlds/door-panel-world.tsx` | both | The mini worlds for the home panels |

The overview routes render `BuiltOverview` or `SeenOverview`; the service route renders `BuiltService` or `SeenService` by `side`. `DoorOverview` and `ServiceHero` are removed once nothing imports them.

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Built hero drawing | corner coordinates A to F | `vCorners` in `geometry.ts`, formatted with a sign and 3 decimals, Latin digits |
| Built hero drawing | width 2.000, height 1.625 | `vSize` in `geometry.ts` |
| Built system | layer of each service | `service.layer` |
| Built system and service hero | index `S-0n` | derived: position among visible Built services for the edition, ordered by layer (Interfaces, Logic, Ground) then edition order (`marketOrder`); on a service page from `servicePageQuery.doorServices` |
| Seen chapters and service hero | "Chapter 0n" | derived: position among visible Seen services for the edition, edition order (`marketOrder`); on a service page from `servicePageQuery.doorServices` |
| Door names, motto, section names, layer names, sheet labels, "Reel 02 · Seen" | fixed UI words | dictionary keys under `ui.worlds` and existing `ui.shell.door.<door>.name` |
| Door description | one line | `ui.overview.description.<door>` (existing) |
| Seen hero still | image and alt text | `siteSettings.doors.seen.heroImage`, else the drawn eye |
| Showreel button | video | `siteSettings.showreel` (existing) |
| Service reel button | video | `service.reel` |
| Chapter frames, service hero | image | `service.coverImage` (existing, required) |
| Stills reel | images | `service.stills` |
| Spec sheet | label and value | `service.specs` |
| Deliverables, credits | title and text; `D-0n` derived from position | `service.deliverables` |
| Steps (overview and service) | titles and texts | `siteSettings.doors.<door>.process` |
| Selected work, related work | title, cover, client name, year, service titles, case study link | `work` documents (`title`, `coverImage`, `client->name`, `year`, `services[]->title`, `slug`) |
| FAQ | questions and answers | `faq` documents whose `services` include the service |
| Title block | studio name | `siteSettings.brandShort` |
| Title block | based in | `siteSettings.address.locality` plus `ui.shell.country.ye` (the country is the constant `YE`) |
| Quote and WhatsApp links | URLs | `whatsappHref`, `mailtoHref` and the edition's contact numbers (spec 0008) |
| Glyphs | SVG | `service.glyph`, else the door mark (0002) |

**Key invariants**:

- Indexes (`S-0n`, `Chapter 0n`, `D-0n`) are derived at read time and never stored, so reordering in the Studio renumbers everything at once. They follow the edition's list, so `/sa` numbering may differ from `/ar` (the accepted exception in index.md).
- A Built page never shows coral; a Seen page never shows amber as its accent.
- No section renders with an empty list; no link is `#` or empty.

**Security model**: public pages; reads only (see index).

**Critical test scenarios**:

- Happy path: `/ar/built` shows the three layer rows with `S-01` to `S-10` across them for the seed, the drawing finished at `still`, and its text in the server HTML, verifies **AC-D1** to **AC-D3**.
- Happy path: `/en/seen` opens the iris at `full`; at `light` it is open from the first paint, verifies **AC-D6**, **AC-D7**.
- Failure case: with `doors.seen.heroImage` empty, the Seen hero shows the drawn eye and no broken image; with no showreel, no play button, verifies **AC-D6**.
- Failure case: a Built service with no specs, no deliverables, no related work and no FAQ renders hero, overview, steps, quote and other services only, verifies **AC-D12**.
- Failure case: a Seen service with fewer than 3 stills fails Studio validation; a published one with none simply has no stills reel, verifies **AC-D15**.
- RTL reel: in `/ar/seen` the reel starts at the right, the previous and next buttons move the right way, and focusing a chapter link scrolls it into view despite RTL scroll position differences between browsers, verifies **AC-D8**.
- Keyboard: the chapter reel can be walked with Tab and every chapter link scrolls into view, with JavaScript off too, verifies **AC-D8**.
- RTL: in `/ar/seen` the iris opening sits at the left and the text at the right; the logo and the blueprint V are not mirrored, verifies **AC-D2**, **AC-D6**.
