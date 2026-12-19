# 0020.2 Emblems and scenes

## Summary

This part draws the large pictures: one emblem per door (the blueprint V for Built, the qamariya for Seen) and one scene for each of the 16 services, plus the smaller art that sits inside pages (process diagrams, the numbers, sector frames, work card frames). Every scene tells what the service makes in one image, so a visitor gets it before reading.

## Requirements

- **AC-S1**: `BuiltEmblem` (`src/components/brand/emblems/built-emblem.tsx`), grown from today's `BlueprintV`: a 960×720 board, `drawn` rendering, the V's four facets solid, the lettered corners A to F with their coordinates (board units from `vCorners`, as `BlueprintV` shows today), the dimension lines and the angle arcs (each labelled with its angle derived from the geometry), a faint 24 unit grid. Entrance at `full` and `light`: the grid fades in, the outline draws, the facets fill one by one, the labels appear (at most 1600 ms at `full`, 1200 ms at `light`). At `full` only, hovering a facet lifts it 4 units and highlights its three angle labels (CSS `:hover` and `:has()`); the angles are always in the drawing's labels and in a caption list in the HTML, so nothing is hover only. Its `labels={false}` and `small` variants stay for the door panels.
- **AC-S2**: `SeenEmblem` (`src/components/brand/emblems/seen-emblem.tsx`): a 960×720 board, `lit` rendering, the qamariya (0001 AC-K1) over a soft glow, above a thin letterbox screen line; the panes take `--art-glass-1` to `--art-glass-5` in a fixed order written in the file. Entrance: panes light up from the hub outwards (at most 1600 ms at `full`, 1200 ms at `light`). At `full` only, a slow light sweep crosses the panes every 9 s, and a hovered pane glows brighter (CSS `:hover` per pane). It replaces the eye drawn large in `Iris` when there is no still, and sits on the home Seen door panel. `Iris` stays for stills.
- **AC-S3**: Service scenes, one per service glyph name, each a 640×480 board in `src/components/brand/scenes/<name>.tsx`, Built scenes `drawn`, Seen scenes `lit`. What each shows (the mark in 0001 is its simplest outline):
  - `web`: three stacked plates (layout, content, code) with dimension lines between them; they spread apart at `full` on hover.
  - `mobile`: an upright phone plate with two screen plates sliding up out of it.
  - `store`: a product plate on a shelf plate, a cart facet and a tag shape with no number on it.
  - `design`: a frame plate with a facet being placed by a pen line, with guides.
  - `agent`: the eye's ring with three message plates around it, joined by lines.
  - `system`: four linked plates in a grid, each link labelled with a dictionary word (data, users, reports, alerts).
  - `integration`: two plates joined by a bridge of facets.
  - `seo`: the eye's pupil as a lens over three text line plates, the top one highlighted (no rising bars, so nothing implies a ranking result).
  - `hosting`: a stack of three server plates, each with one lit indicator facet (no figures, no uptime claim).
  - `support`: a plate with a tool facet and a cycle line around it.
  - `identity`: the qamariya split, one half drawn as a guide, one half lit.
  - `film`: a letterboxed screen with a lit pane shape inside and a play facet.
  - `motion`: one pane shown in three steps along a curve of the V's angles.
  - `social`: three square panes like posts in a row, one lit.
  - `ads`: a lit pane on a stand shape (a billboard).
  - `writing`: lines of text bars with one lit quote facet.
  Each scene's labels (drawn scenes only) come from `dictionary.art.scenes.<name>` in both languages and are words or angles derived from the geometry, never figures (index AC-11). The 320×320 card crop is the fixed window `viewBox="160 80 320 320"`; each scene keeps its main plate or pane inside that window, and a test checks that the scene's `main` shapes fall inside it.
- **AC-S4**: Placement. A service's scene shows on its service page hero only when the hero has no image (any hero layout; with an image, no scene on the hero), and on the Built layer grid and Seen chapter reel cards as the 320×320 crop only when the card has no image. The home door panels show the door's emblem, not a scene. It uses `service.glyph`; with no glyph, the door's emblem in its small variant. A scene never replaces or covers a CMS image that an editor set.
- **AC-S5**: Process diagrams: the Built steps (`built-steps.tsx`) and the Seen chapter order gain a 960 wide strip drawn from facets, one node per step, joined by lines at the V's angles, step labels from the CMS. At `full` and `light`, the nodes draw in order on entrance; at `still`, all are shown.
- **AC-S6**: Numbers art: each shared number (`siteSettings.stats`) stays filled text in Alexandria at the display size, in `--ink`, with a separate decorative facet (an `aria-hidden` SVG triangle at the V's angles, in `--art-face-light` at 40%) sitting behind its lower inline start corner. No text stroke and no clip on the text, so Arabic and Latin digits render cleanly. The value is the CMS text, so it stays selectable, translatable and identical everywhere; the art never draws a bar or scale that claims a size.
- **AC-S7**: Sector art: sector cards and pages show the sector's CMS image inside a facet frame: a fixed 4:3 box with a `clip-path: polygon()` whose cut corners are computed from the kit (so the cuts hold 35.7° at that ratio) with a two tone teal and turquoise wash in `drawn` and coral and amber in `lit`. A sector with no image shows the door emblem's small variant. No new drawing per sector in this feature.
- **AC-S8**: Work card frames: work cards get a corner facet in their door's accent and the facet frame (computed for each card ratio, 16:9 and 4:5) on hover at `full`. The work image is never cropped by more than the frame's corners.

- **AC-S9**: Facet pattern tiles: two seamless 240×240 SVG tiles, `trim` (Built: facet outlines on the 24 grid, `drawn`) and `glass` (Seen: a field of small panes, `lit`), each under 3 KB. `trim` is used as a CSS `mask-image` over `background-color: var(--art-line)`, so it follows the theme (an SVG file cannot read CSS variables); `glass` uses fixed pane colours in the file. Both sit on the footer ground and behind the 404 and error scenes, at 6% to 10% opacity so text contrast is unchanged.

## Value sourcing

| Action | Value | Source |
|---|---|---|
| Scene for a service | which drawing | `service.glyph` |
| Scene labels | words | `dictionary.art.scenes.*` |
| Step labels in diagrams | words | the CMS fields the steps already read |
| Numbers art values | the numbers | `siteSettings.stats` |
| Sector image | picture | `sector.image` |
| Pane colours | five glass tones | `--art-glass-1` to `--art-glass-5`, order fixed in `seen-emblem.tsx` |

## Rationale (short)

Scenes show the thing a service makes, in the brand's own shapes, because a visitor scanning cards understands a picture before a word. The qamariya carries Seen because it is Yemen's own coloured light, exactly what Seen does with media, and it shows the identity as a strength. Sector drawings wait because only two test sectors exist; drawing for sectors that may change would be wasted work, while the facet frame gives every sector the family look now.
