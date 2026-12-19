# 0019.2 Brand glyphs: our own drawn icons for the doors, the brand and every service

**Superseded by [0020](../0020-brand-art-system/index.md)** (2026-12-19). The owner rejected the thin line glyphs; the brand art system replaces this part. Its code is reshaped into the marks of [0020.1](../0020-brand-art-system/0001-art-kit-and-marks.md).

## Summary

Generic library icons (a cube for Built, an eye for Seen) are a big part of why the site reads as a template. This part draws our own small icons, called glyphs, from the angles of the logo's V: two door marks, a handful of brand glyphs (play, quote, arrows, email, phone) and one glyph per service. Plain interface icons (menu, close, caret, check, warning, sun, moon) stay on the Phosphor library, because drawing those ourselves adds nothing a visitor would notice.

## Requirements

- **AC-G1**: Drawing rules, written into `design.md` (Brand glyphs): every glyph sits on a 24 by 24 grid, uses a 1.5px stroke in `currentColor`, miter joins and butt caps, no rounded corners, and only these angles: horizontal, vertical, and the angles of the V's six edges, computed from `vCorners` in `src/components/hero/v3d/geometry.ts` by a small pure helper (`glyphAngles()`, unit tested) and listed in degrees in `design.md` beside the rules. Arcs and circles are allowed only where the logo has them: the eye's ring and pupil (the `seen` mark and any glyph that shows the eye). The `play` triangle uses the V's edge angles. A glyph may carry one facet filled with `currentColor` at 20% opacity, never more. No detail is finer than the stroke gap at 16px, so every glyph stays readable at 16, 20 and 24px.
- **AC-G2**: The set (names are the code values):
  - Door marks: `built` (the V as a wireframe of its four facets) and `seen` (the eye: the ring and the pupil).
  - Brand glyphs: `play`, `pause`, `quote`, `arrow` (an arrow with a facet cut head, directional), `arrow-out` (opens elsewhere, directional), `email`, `phone`.
  - Built service glyphs: `web`, `mobile`, `store`, `design`, `agent`, `system`, `integration`, `seo`, `hosting`, `support`.
  - Seen service glyphs: `identity`, `film`, `motion`, `social`, `ads`, `writing`.
  WhatsApp keeps its official mark (a trademark that must not be redrawn), drawn at the same size and stroke weight around it as the set.
- **AC-G3**: `Glyph` (`src/components/brand/glyph.tsx`, a server component) takes `name` (a typed union of every name in AC-G2), `size` (`sm` 16, `md` 20, `lg` 24), an optional `label` (then `role="img"` and `aria-label`; without it the glyph is `aria-hidden="true"`), and `className`. Directional glyphs (`arrow`, `arrow-out`) mirror in RTL with `rtl:-scale-x-100`; no other glyph mirrors. Each glyph's SVG lives in `src/components/brand/glyphs/` as plain JSX paths, with no runtime library.
- **AC-G4**: `service.glyph` (index data model) is a string field whose options are the service glyph names of the service's own door (the Studio shows the Built list for Built services and the Seen list for Seen services), each option titled in plain words ("Website", "Mobile app"…). The Studio's service list preview shows the glyph. A service with no glyph shows its door mark everywhere a glyph appears.
- **AC-G5**: Rollout. These Phosphor uses are replaced by glyphs: `CubeIcon` and `EyeIcon` (door marks in the header doors, the menu and the overviews), `PlayIcon` and `PauseIcon` (the video players), `QuotesIcon` (testimonials), `ArrowRightIcon` and `ArrowUpRightIcon` where they sit in brand links and calls to action, `EnvelopeSimpleIcon` (contact links). Phosphor stays only for `CaretDownIcon`, `ListIcon`, `XIcon`, `CheckIcon`, `WarningCircleIcon`, `SunIcon`, `MoonIcon`; the allowlist check in 0003 (AC-R4) enforces it. `Icon` (`src/components/ui/icon.tsx`) stays for those UI icons.
- **AC-G6**: Every glyph works on dark and light in both themes; a glyph that is the only identifier of a control meets 3:1 against its background (spec 0004 AC-4). The hidden design preview page (`/[edition]/design`) shows the whole set at the three sizes in both directions.

## Value sourcing

| Action | Value | Source |
|---|---|---|
| Glyph on a service cell, chapter, hero | glyph name | `service.glyph`, else `built` or `seen` by `service.side` |
| Glyph shape | SVG paths | `src/components/brand/glyphs/<name>.tsx` |
| Allowed angles | edge angles | derived from `vCorners` in `geometry.ts` |

## Rationale (short)

One glyph per service was the owner's pick over brand glyphs only: services carry the brand on the system grid, the chapters and every service hero, so a library icon there would undo the distinction this spec is for. The plain interface icons stay on Phosphor because visitors read them as controls, not as the brand, and a homemade close button gains nothing. WhatsApp keeps its official mark because redrawing a trademark breaks its owner's brand rules.
