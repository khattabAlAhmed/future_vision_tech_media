# 0020.1 The art kit and the marks

## Summary

This part builds the shared toolbox every piece of art uses (the shapes, the colours, the motion trigger) and reshapes today's glyphs into marks. Marks are the small images in menus, labels and buttons: bolder than the glyphs (a 2px line plus one solid facet), never smaller than 24px, and each one cut from its service's scene so a visitor recognises it.

## Requirements

- **AC-K1**: The kit (`src/components/brand/art/kit.ts`) is pure functions only, unit tested, built on `src/components/brand/glyphs/geometry.ts` (moved to `src/components/brand/art/geometry.ts`, same exports). It exports:
  - `facet(points)`: a triangle; throws if an edge runs at an angle outside `glyphAngles()` (0°, 90° and the six V edges).
  - `plate(center, width, thickness)`: a flat slab seen from above, made of two facet triangles split along its vertical diagonal (left in the solid light tone, right in the solid dark tone, like the V's wings), with its four top edges at 35.7° and 142.0° (two of the V's own edges, so a plate leans slightly, as the V does; there is no mirrored 144.3°), and two upright side faces of `thickness`.
  - `eye(center, radius)`: the ring and pupil in the logo's proportions (`vEye`), the only circles in the system.
  - `qamariya(center, radius)`: the Sana'a half moon window used by the Seen emblem and Seen scenes (0002 AC-S2), returned with `kind: "qamariya"`: an outer half ring of 10 panes from 0° to 180° (radial lead lines every 18°), each split into two triangles; an inner half ring of 6 panes (every 30°) split the same way; a hub that is the eye's pupil; lead lines in `--art-lead`. The two half rings are arcs at 1 and 0.62 of `radius`; the kit test checks these radial steps and radii instead of the angle list (index AC-1).
  - `annotation(...)`: angle arcs, dimension lines with ticks, leader lines; outline only, Built art only.
  - `boardOf(layer)`: the board size for `hero` (960×720), `scene` (640×480) and `mark` (48×48).
  Each helper returns plain data (`{ kind, points | center, radius, ... }`), never JSX, so pieces export `shapes()` built from them and the tests walk that data. The angle list itself stays derived from `vCorners`, as today.
- **AC-K2**: Rendering tokens in `globals.css`, beside the door tokens from spec 0019:
  - `--art-line`: `var(--drawing-line)` (an alias of the existing token, so the measuring layer and the art share one value per theme block).
  - `--art-note`: `--color-amber-400` on dark, a new primitive `--color-amber-800` (`#7A4E0E`) on light (labels are text, so they need 4.5:1 at their size).
  - `--art-face-light` and `--art-face-dark`: `--color-turquoise-400` and `var(--drawing-face)` (the V's two tones), on both themes.
  - `--art-glass-1` to `--art-glass-5`: coral, amber, turquoise, teal, paper, used only by `lit`. On light grounds the paper pane is `--color-paper-200` with a lead outline, so it never vanishes into the page.
  - `--art-lead`: the current ground colour.
  - `--art-stroke`: `2px`.
  Every token is set in all four theme blocks (dark, light and their more contrast blocks). The contrast pairs test gains `--art-line` (3:1) and `--art-note` (4.5:1) on `surface` in all four and passes.
- **AC-K3**: `ArtFrame` (server) wraps every piece: `<svg viewBox>` from the board, `class="art art-<rendering>"`, `data-art="<piece name>"`, `data-art-state="rest"` (rendered by the server), `aria-hidden="true"` unless a `label` prop is given (then `role="img"` and `aria-label`). Strokes use `vector-effect="non-scaling-stroke"` with `stroke-width="var(--art-stroke)"`, miter joins, butt caps. `ArtTrigger` (client, the only client file in `src/components/brand/art/`) renders a `<div data-art-trigger>` wrapper around its server rendered child, and through a ref observes it with `IntersectionObserver` at a 25% threshold. It writes `data-art-state` on the first `[data-art]` inside the wrapper: `in` on the first intersection; then, at `full` only, `out` when the piece leaves view and `in` when it returns (so loops pause off screen); at `light` it disconnects after the first `in`. With no `IntersectionObserver`, or at `still`, it writes `in` at once. `art.css` holds every keyframe: start frames under `html[data-motion="full"|"light"] [data-art-state="rest"]`, entrances under `[data-art-state="in"]`, loops paused under `[data-art-state="out"]`, and a `prefers-reduced-motion: reduce` block that turns every art animation off.
- **AC-K4**: The marks, in `src/components/brand/marks/`, replacing the shapes in `glyphs/shapes.ts` (same names, same `GlyphName` union, plus the new ones below). Rules: a 48 unit grid, points between 2 and 46, a 2px screen stroke in `currentColor`, exactly one solid facet filled with `var(--art-face-light, currentColor)` (the fallback covers the Studio, which loads no site CSS; inside a button it is `currentColor`, so it follows the button text), lines and edges only at the allowed angles, the eye's circles only in `seen`, `seo` and `agent`, no segment shorter than 4 units. Each service mark is the simplest outline of its scene in 0002 (the scene's main plate or pane plus its one solid facet). The set:
  - Door marks: `built` (the V's outline and its two inner edges, with the left outer facet solid), `seen` (the eye ring with a solid pupil and the cut highlight).
  - Brand marks: `play`, `pause`, `quote`, `arrow`, `arrow-out`, `email`, `phone`, and new `chat`.
  - Service marks: the ten Built and six Seen names from spec 0019.2 AC-G2.
  - Topic marks, new, for the Gulf clients page (spec 0018) keys: `contract`, `payment`, `meetings`, `reply`, `remote`.
- **AC-K5**: `Glyph` keeps its name and props, with `size` now `sm` (24), `md` (32) and `lg` (48); the default is `sm`. The old sizes map like this: every `sm` (16) and `md` (20) caller and every `lg` (24) caller moves to `sm` (24), including the header door chips and the ambient video button; the video player's play and pause move to `md` (32) inside their existing 44px hit area; door panel labels use `md`. The design page and the Playwright layout checks confirm no control grows past its hit area. `ServiceGlyph` keeps its fallback to the door mark. Only `arrow` and `arrow-out` mirror in RTL (`rtl:-scale-x-100`).
- **AC-K6**: The Studio. The `service.glyph` field's title becomes "Art", its description reads "Picks this service's scene and its small mark.", and the list preview keeps showing the mark (spec 0019.2 AC-G4).
- **AC-K7**: Tests: the existing glyph tests move to the mark rules above (48 grid, bounds, segment length, one facet, angles, eye only where allowed, only arrows directional), the kit helpers have their own tests, and the budget test covers every mark at 1.5 KB.

## Value sourcing

| Action | Value | Source |
|---|---|---|
| Mark on a service | mark name | `service.glyph`, else `built` or `seen` by `service.side` |
| Gulf topic mark | mark name | the topic's existing key in `gulf-body.tsx` (`contract`, `payment`, `meetings`, `replyTime` → `reply`, `remote`) |
| Mark colour | line and facet | `currentColor` and `--art-face-light` |
| In view | `data-art-state` | `ArtTrigger` |

## Rationale (short)

Marks stay on the `Glyph` API so feature 35's rollout keeps working and only the drawings change, which is the cheapest safe path. The 2px screen stroke and the 24px floor answer the two reasons the glyphs failed (a hairline next to bold headings, and details lost at 16px). One solid facet per mark is the family trait that ties each mark to the V and to its scene. CSS plus a tiny observer beats GSAP here because every art motion is a fixed entrance or loop, not a timeline tied to scroll position, and CSS keeps working at `light`, where GSAP is never loaded.
