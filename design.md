# Design system: Future Vision | Tech & Media

This file is the design source of truth for the site. Every page builds from the tokens and components it describes. The token values themselves live in one place, `src/app/(site)/globals.css`; this file explains them and the rules for using them. If a design tool file (Figma, a Claude Design project) is made later, it mirrors this file, and its link goes here.

Decided in [spec 0004](docs/specs/0004-design-system-ui-foundation/index.md). You can see everything below, live and in both directions, on the preview page at `/<edition>/design` (local dev and Vercel Preview only; it is a 404 in production).

## Character

Luxurious, bold, technical. Dark first, with light sections for long reading. Big editorial headlines, wide quiet spacing, square corners, no shadows. Depth comes from the raised surface and from small cuts taken from the V in the logo. The Built door (ما يُبنى, tech) is marked by turquoise; the Seen door (ما يُرى, media) by the accent. Arabic is designed for, not mirrored from English: its own line heights, its own first typeface, no letter spacing.

## Build mandate

- Use the components in `src/components/ui/` first. Build a new one only when nothing here fits, and add it to this file.
- Use semantic utilities only (`bg-surface`, `text-ink`, `border-line`). Primitives and hex values appear only in `globals.css`.
- Every page is a full product surface: brand, real copy, a composed layout. Never a lone box on an empty page, never an empty slot waiting for content.
- Every section decides its tone on purpose. Long reading (case studies, legal pages) goes in a light section.
- Logical directions only (`ms`, `me`, `ps`, `pe`, `start`, `end`); `npm run lint` rejects left and right classes.

## Typefaces

All three are self hosted through `next/font/google` in `src/app/(site)/[edition]/layout.tsx`; the browser never calls Google.

| Face | Use | Weights | Variable |
|---|---|---|---|
| Alexandria | display levels and `heading-1`, `heading-2`, both languages | 600, 700 (variable axis) | `--font-alexandria` |
| IBM Plex Sans Arabic | Arabic body and UI text | 400, 600 | `--font-plex-ar` |
| IBM Plex Sans | Latin body and UI text | 400, 600 (variable axis) | `--font-plex-latin` |

Utilities: `font-display` and `font-sans`. The body stack is Plex Sans, then Plex Sans Arabic, in both languages: Plex Sans covers Latin only, so Arabic letters fall through to Plex Sans Arabic while Latin, digits and the spaces between Arabic words come from the one Plex Sans file. Every stack ends with `system-ui, sans-serif`.

**Arabic rules**

- Never `letter-spacing` on Arabic text; it breaks the joins between letters. The tracking rules below are Latin only, through the `latin:` variant.
- Arabic line height is at least 1.7 for body text (Latin at least 1.5). The type scale sets this for you.
- Arabic inside an English page (a language switch, a quote) carries `lang="ar"`. It is set in the system Arabic face (`Plex Arabic Fallback`), so an English page never fetches a Plex Arabic file for one word.
- Digits are Latin (0 to 9) in both languages. Format every number with `formatNumber(locale, value)` from `src/lib/i18n/dictionary.ts`.
- Numbers with a sign, percentages, phone numbers, emails and URLs inside Arabic text sit in a left to right isolate: `<bdi dir="ltr">+40%</bdi>` in JSX, or `isolateLtr()` inside a plain string. Email, phone and URL inputs are always `dir="ltr"`.

**Font budget**

The first view of a page loads at most 5 font files, all `woff2` with `font-display: swap`, and the swap shifts layout by 0.1 or less on a 360px screen. Only Alexandria is preloaded (next/font preloads per file, not per edition). Plex Sans Arabic has a hand tuned fallback, `Plex Arabic Fallback` in `globals.css` (Segoe UI, Geeza Pro or Tahoma, limited to Arabic letters), and Plex Sans has `Plex Latin Fallback` (Arial, limited to Latin). Keep both limited: a text fallback with no `unicode-range` ahead of Plex Sans Arabic draws the Arabic letters itself, and the web font never loads. Alexandria uses next/font's automatic fallback.

Today: Alexandria (Arabic and Latin, both preloaded), Plex Sans Arabic 400 and 600 (Arabic letters only) and Plex Sans (one variable file) on Arabic pages; English pages skip Plex Sans Arabic. Adding a weight or a face needs the same budget check (`e2e/design-system-behavior.spec.ts`).

## Type scale

Use the utility `text-<level>`. Each level sets size, line height and weight. Fluid sizes run from a 360px to a 1440px viewport.

| Level | Size | Line height Latin / Arabic | Weight | Face |
|---|---|---|---|---|
| `display-1` | `clamp(2.75rem, 1.333rem + 6.296vw, 7rem)` | 1.0 / 1.25 | 700 | display |
| `display-2` | `clamp(2.25rem, 1.5rem + 3.333vw, 4.5rem)` | 1.05 / 1.3 | 700 | display |
| `heading-1` | `clamp(2rem, 1.583rem + 1.852vw, 3.25rem)` | 1.15 / 1.4 | 600 | display |
| `heading-2` | `clamp(1.625rem, 1.333rem + 1.296vw, 2.5rem)` | 1.2 / 1.45 | 600 | display |
| `heading-3` | `clamp(1.375rem, 1.208rem + 0.741vw, 1.875rem)` | 1.25 / 1.5 | 600 | sans |
| `heading-4` | `clamp(1.125rem, 1.042rem + 0.37vw, 1.375rem)` | 1.3 / 1.55 | 600 | sans |
| `body-lg` | `clamp(1.125rem, 1.083rem + 0.185vw, 1.25rem)` | 1.55 / 1.8 | 400 | sans |
| `body` | 1rem (Arabic 1.0625rem) | 1.55 / 1.75 | 400 | sans |
| `small` | 0.875rem (Arabic 0.9375rem) | 1.5 / 1.7 | 400 | sans |
| `caption` | 0.8125rem (Arabic 0.875rem) | 1.45 / 1.7 | 600 | sans |

Latin only: `display-1` and `display-2` get `letter-spacing: -0.02em`; a `caption` used as an eyebrow is uppercase with `0.08em` tracking. Headings use `text-wrap: balance` and break a word only when it is wider than the screen.

## Color

Two layers in `globals.css`. Primitives are named hex values in `@theme`. Tone variables (`--surface`, `--ink` and the rest) are set on `:root` (dark) and remapped by `[data-tone="light"]`, `[data-door]` and `@media (prefers-contrast: more)`. `@theme inline` points each semantic utility at its tone variable, so `bg-surface` follows the section it sits in. Tailwind's own palette, fonts, sizes, radii and shadows are removed: only brand tokens exist.

**Primitives** (in `globals.css` only, never in components)

| Token | Hex | Role |
|---|---|---|
| `--color-ink-950` | `#0E1F21` | dark background |
| `--color-ink-900` | `#16302F` | dark raised surface |
| `--color-ink-800` | `#24403F` | dark decorative line |
| `--color-slate-600` | `#6A807E` | dark control border |
| `--color-slate-500` | `#8FA3A1` | dark muted text |
| `--color-slate-300` | `#B4C3C1` | dark muted text, more contrast |
| `--color-slate-700` | `#6F7C7A` | light control border |
| `--color-slate-800` | `#4D5F5E` | light muted text |
| `--color-slate-900` | `#3F5251` | light muted text, more contrast |
| `--color-paper-50` | `#F5F3EF` | light background |
| `--color-paper-100` | `#EAE6DF` | light raised surface |
| `--color-paper-200` | `#DCD7CE` | light decorative line |
| `--color-teal-700` | `#1F5C5A` | deep teal |
| `--color-turquoise-400` | `#5EC6D0` | turquoise |
| `--color-amber-400` | `#F2A541` | the accent (locked) |
| `--color-coral-400` | `#FF7A59` | the alternate accent, unused until switched |
| `--color-red-300` | `#FF8A80` | dark danger |
| `--color-red-700` | `#B3261E` | light danger |

**Semantic tokens** (use these)

| Token | Dark | Light | Use |
|---|---|---|---|
| `surface` | `#0E1F21` | `#F5F3EF` | page and section background |
| `surface-raised` | `#16302F` | `#EAE6DF` | cards, popovers, dialogs, hover fills |
| `ink` | `#F5F3EF` | `#0E1F21` | text |
| `ink-muted` | `#8FA3A1` | `#4D5F5E` | secondary text, labels |
| `line` | `#6A807E` | `#6F7C7A` | control borders (meets 3:1) |
| `line-subtle` | `#24403F` | `#DCD7CE` | decorative rules only, never a control's boundary |
| `link` | `#5EC6D0` | `#1F5C5A` | inline links |
| `focus` | `#5EC6D0` | `#1F5C5A` | the focus ring |
| `accent` | amber `#F2A541` | same | primary button fill, Seen fills |
| `on-accent` | `#0E1F21` | `#0E1F21` | text on an accent fill |
| `highlight` | turquoise (Built), accent (Seen) | teal (Built), ink (Seen) | eyebrows, highlighted figures |
| `danger` | `#FF8A80` | `#B3261E` | field errors |

Under `prefers-contrast: more`, `ink-muted` becomes `#B4C3C1` (dark) or `#3F5251` (light), and `line` becomes `#8FA3A1` or `#4D5F5E`.

Two tone variables are used only inside component classes: `--accent-edge` (the edge of an accent fill: the accent itself on dark, an ink line on light, because the fill alone is under 3:1 against the light surface) and `--highlight-rule` (the angle line beside an eyebrow, which follows the door). `--scrim` is the dialog backdrop (`ink-950` at 70%).

In an arbitrary value, use the tone variable itself (`[--facet-fill:var(--accent)]`), not the `--color-*` alias: the alias resolves once at the root, so it would not follow a light section.

**Contrast** (measured from `globals.css` by `src/components/ui/tokens.contrast.test.ts`; text needs 4.5:1, control borders and the focus ring 3:1; coral figures in brackets are the alternate accent)

| Pair | Tokens | Min | Ratios |
|---|---|---|---|
| text | `ink` on `surface` | 4.5 | dark 15.32, light 15.32, both more contrast 15.32 |
| text | `ink` on `surface-raised` | 4.5 | dark 12.65, light 13.65 |
| muted text | `ink-muted` on `surface` | 4.5 | dark 6.41, light 6.09, dark more 9.31, light more 7.47 |
| muted text | `ink-muted` on `surface-raised` | 4.5 | dark 5.29, light 5.42, dark more 7.69, light more 6.65 |
| link | `link` on `surface` | 4.5 | dark 8.46, light 6.92 |
| link | `link` on `surface-raised` | 4.5 | dark 6.99, light 6.17 |
| field error | `danger` on `surface` | 4.5 | dark 7.44, light 5.90 |
| field error | `danger` on `surface-raised` | 4.5 | dark 6.14, light 5.25 |
| Built highlight | `highlight` on `surface` | 4.5 | dark 8.46, light 6.92 |
| Built highlight | `highlight` on `surface-raised` | 4.5 | dark 6.99, light 6.17 |
| Seen highlight | `highlight` on `surface` | 4.5 | dark amber 8.28 (coral 6.61), light 15.32 |
| Seen highlight | `highlight` on `surface-raised` | 4.5 | dark amber 6.83 (coral 5.46), light 13.65 |
| text on accent | `on-accent` on `accent` | 4.5 | amber 8.28 (coral 6.61) |
| control border | `line` on `surface` | 3 | dark 4.04, light 3.92, dark more 6.41, light more 6.09 |
| control border | `line` on `surface-raised` | 3 | dark 3.34, light 3.49, dark more 5.29, light more 5.42 |
| focus ring | `focus` on `surface` | 3 | dark 8.46, light 6.92 |
| focus ring | `focus` on `surface-raised` | 3 | dark 6.99, light 6.17 |
| primary button edge | `ink` on light `surface`, `surface-raised` | 3 | 15.32, 13.65 |
| primary button fill | `accent` on dark `surface`, `surface-raised` | 3 | amber 8.28, 6.83 (coral 6.61, 5.46) |

Turquoise, amber and coral are never text, and never a control's only boundary, on the light tone (1.81, 1.85 and 2.32 to 1 on `#F5F3EF`). On light they appear only as fills that carry dark text, or as decoration. A new text pair a component can produce goes in `contrastPairs` (`src/components/ui/tokens.contrast.ts`), and the test must pass.

**Accent: amber, locked on 2026-10-18.** The owner chose amber as the default and asked to keep coral one easy step away. To switch, change one line in `globals.css`, inside `:root`:

```css
--accent: var(--color-amber-400); /* now */
--accent: var(--color-coral-400); /* to switch to coral */
```

Everything that uses the accent (buttons, Seen tags, Seen highlights, eyebrow lines) follows that line. The contrast test checks coral as well as amber on every pair (`alternateAccent` in `tokens.contrast.ts`), so the switch is always safe. After switching, update this paragraph and the ratios above. Components always use the `accent` token, never a hex.

## Tones and doors

- The site is dark first: `:root` sets `color-scheme: dark` for every first visit, whatever the visitor's system theme.
- **Light theme** ([spec 0011](docs/specs/0011-color-theme.md)): the visitor can switch with `ThemeToggle` (header, small screen menu, footer); the choice is saved in `fv_theme`. The head script sets `data-theme="light"` on `<html>` before the first paint, and `:root[data-theme="light"]` takes exactly the light tone values, so every light contrast pair below covers it. Style for it with the `theme-light:` variant, never by reading the cookie.
- `data-tone="dark"` keeps a region dark in both themes (the footer). Use it for regions that are dark by design, not for long reading.
- `<Section tone="light">` sets `data-tone="light"`: every token inside remaps, `color-scheme` turns light, and the same components work unchanged.
- `<Section door="built">` makes `highlight` turquoise (deep teal on light). `<Section door="seen">` makes it the accent on dark; on light, highlighted text is `ink`, a Seen `Tag` is an accent fill with an ink edge, and an eyebrow is ink text with an accent angle line beside it.
- Popovers (Select, Menu) render at the end of the page, so they copy the tone of the region their trigger sits in (a light section, or a dark region on the light theme) when they open. Dialogs follow the page theme.

## The worlds

Governed by [spec 0019](docs/specs/0019-built-seen-worlds/index.md). The two doors look like two studios. Built (ما يُبنى) is a live schematic: precise, measured, quick. Seen (ما يُرى) is a screening room: cinematic, dark, slow. Shared pages (home, work, about, contact) stay as they are. Every page of a door sets `data-world` on its `<main>`, outside any draft swap.

### Accent by world

- Amber stays the site accent on `:root` and on every shared page, including shared sections marked `data-door="seen"` (the home testimonials).
- Coral is the accent inside `main[data-world="seen"]`, on the header of a Seen page (`body:has(main[data-world="seen"]) .site-header`), and on `.seen-accent` (the Seen panel on home). Coral is never text on the light tone.
- The contrast test checks every world pair (`tokens.contrast.ts`).

### World tokens

| Token | Dark | Light | Role |
|---|---|---|---|
| `--drawing-line` | turquoise | ink 950 | blueprint lines, rules, grid (`--art-line` points at it) |
| `--drawing-face` | teal | teal 700 | blueprint faces (`--art-face-dark` points at it) |
| `--drawing-label` | turquoise | teal 700 | mono labels and indexes |
| `--iris-scrim` | ink 950 at 86% | same | the dark layer under Seen hero text |
| `--iris-ring` | turquoise | same | the iris ring |
| `--letterbox` | black | same | letterbox bars |

### Type

IBM Plex Mono 500, Latin only, is the Built label face. It loads only where it is used (`preload: false`) and is used only through `.label-mono` inside `main[data-world="built"]`. In Arabic, `.label-mono` falls back to Plex Arabic at 600 with normal letter spacing. Seen labels use the body face in the highlight color, with tabular numbers.

### Indexes

S-01 (a Built service), Chapter 01 (a Seen service) and D-01 (a deliverable) come from the order of the edition's own list (`src/components/worlds/indexes.ts`). Never store them in content.

### Components (`src/components/worlds/`)

| Piece | World | What it is |
|---|---|---|
| `BuiltEmblem` (`src/components/brand/emblems/`) | Built | A rendered picture (`art/scenes/built-emblem.glsl`): the V as a machined monument in a brass measuring frame. With `words` it lists the V's angles below. `small` picks a lighter file, for door panels |
| `SeenEmblem` (same folder) | Seen | A rendered picture (`art/scenes/seen-emblem.glsl`): the qamariya in carved plaster, with the V and its eye in the glass, laying its colours on the floor. `small` picks a lighter file |
| `Ruler`, `MeasuredRule`, `CropPlate`, `.measured-grid` | Built | The ruler strip, the measured rule under a title, an image plate with crop marks, the drawing grid |
| `LayerGrid`, `BuiltSteps`, `AsideIndex`, `TitleBlock` | Built | Services by layer (interfaces, logic, ground) with S indexes, numbered steps, the section index at the inline start, the drawing's title block in the closing |
| `Iris`, `Letterbox` | Seen | The iris over the Seen still (or the small qamariya when there is none), the letterbox bars around a frame |
| `ChapterReel`, `ReelButtons` | Seen | A horizontal reel with scroll snap; the buttons show only when it overflows and follow the reading direction. A reel without links takes focus itself |
| `Credits` | Seen | Steps or deliverables as film credits, centered |
| `WorldClosing`, `ServiceFaq`, `DoorPanelWorld` | both | The closing band with the quote and WhatsApp buttons, the FAQ block, the small world on a home door panel |

**BuiltOverview**: a measured hero (ruler, sheet row, the door name, the measured rule, the motto, the quote button, the Built emblem), the system as layer rows, the steps, two work plates, then the closing with the title block. **BuiltService**: a sheet of the same drawing: hero with the sheet index and a crop plate, then overview, spec sheet, deliverables, steps, related work, FAQ, quote block, other services, each left out when empty. Never the Seen only fields.

**SeenOverview**: a dark letterboxed hero with the iris and the showreel in the dialog player, the chapters reel, now showing (the first film wide at 2.39/1), the steps as dark credits, then the closing. **SeenService**: a chapter: a dark letterboxed cover at 2.39/1 with the chapter index and the reel button, then overview, stills reel, credits, related films, steps as credits, FAQ, quote block, other chapters, each left out when empty. The hero, the stills and the steps are pinned dark; text sits only on the scrim.

### Motion

Each door has its own tokens under `[data-door]`, kept in step with `motionTokens.door` in `tokens.ts`:

| Variable | Built | Seen |
|---|---|---|
| `--door-duration-base` | 320ms | 900ms |
| `--door-duration-draw` | 1400ms | 2400ms |
| `--door-ease` | `cubic-bezier(0.7, 0, 0.3, 1)` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--door-stagger` | 40ms | 120ms |

- The emblems follow the art system's motion (Art system, Motion). At full, the iris opens on load; at light and still it sits finished.
- At full, an emblem in view also moves its light over 12 seconds: the Seen one's beams and floor colours swell and drift, a highlight runs along the Built one's edges. It is a second picture that no other motion level loads.
- Door crossings (`PageTransition`, at full only): entering Built from outside it, the V's four facets fly in from their own side, assemble, and open the new page (four mask layers from `vFacets`, set on `<html>` as `--door-facet-1` to `--door-facet-4`). Entering Seen from outside it, an iris opens at 80% of the inline size and 40% of the height (20% in RTL). Between pages of the same door and into shared pages, the usual crossfade and slide. The door of a page comes from its path or the `slugDoors` map; no request is made.
- The crossings only mask the new page's snapshot; the page itself is in the DOM at once.

## Spacing and layout

| Token | Value | Utility |
|---|---|---|
| `--spacing` | `0.25rem` (Tailwind's step, kept) | `p-4`, `gap-8` |
| `--spacing-gutter` | `clamp(1rem, 0.5rem + 2.5vw, 3rem)` | `px-gutter` (Container does this) |
| `--spacing-section` | `clamp(4rem, 2rem + 8vw, 10rem)` | `py-section` (Section does this) |
| `--container-site` | `88rem` | `max-w-site` |
| `--container-prose` | `42rem` | `max-w-(--container-prose)`; Tailwind's own `max-w-prose` (65ch) is a different value, do not use it |

Breakpoints are Tailwind's (`sm` 40rem, `md` 48rem, `lg` 64rem, `xl` 80rem). Corners are square (no radius tokens) and there are no shadows.

## The V facets

Quiet details taken from the V in the logo, never bold structural shapes.

- **Corner cut**: the inline end, block start corner is cut at 45 degrees. `--facet-sm` (0.5rem) for buttons and tags, `--facet-lg` (2rem) for media and cards. It mirrors with direction (the top left corner in Arabic).
- **How it is drawn**: add `facet` (and `facet-sm` or `facet-lg`) to the element, put `<FacetLayer />` inside it, and set `--facet-fill` and `--facet-border` with tone variables. The layer is an `aria-hidden` span behind the content; its `::after` is the fill and its `::before` the 1px border (a plain border for the straight edges, a thin gradient line along the cut), both clipped with `--facet-shape`. The cut never sits on the focusable element itself, so the focus ring is never clipped.
- **Media**: `MediaFrame facet` clips its inner media layer (not focusable) with the same shape.
- **Angle line**: the eyebrow beside a heading has a short 2px line at 30 degrees, mirrored in RTL, colored by `--highlight-rule`.
- **Divider**: `FacetDivider` is a 1px rule that steps up at 30 degrees, in `line-subtle`, mirrored in RTL.
- **Forced colors**: the layers disappear and the element gets a square 1px `CanvasText` border instead.

## Art system

Governed by [spec 0020](docs/specs/0020-brand-art-system/index.md). All art is cut from the logo: the V's facets and the eye's ring are the only brush. It is SVG drawn in code, rendered on the server and moved with CSS. There are no picture files, except the app icons, the share images and the two pattern tiles. Everything shows on its own hidden page, `/<edition>/design/art`, linked from the design preview and hidden the same way: on dark and on light, in both directions, with a switch for the three motion levels.

### The kit

`src/components/brand/art/kit.ts` holds the only shapes a piece may use. They all come from `vCorners` and `vEye` in `src/components/hero/v3d/geometry.ts`.

| Shape | What it is |
|---|---|
| `facet` | A triangle |
| `plate` | A flat slab seen from above: two facets joined, light on the left, dark on the right, with two side faces |
| `logoFacets` | The logo's own four facets |
| `eye` | The ring and the pupil with its cut highlight. The only full circles in the system |
| `qamariya` | The Sana'a half moon window: two half rings of glass panes around a hub. Seen art only |
| `line` | A straight line |
| `angleMark`, `dimension`, `leader` | Notes in Built art: arcs, dimension lines and leader lines. Never filled |

**Angles.** Every edge and line runs at 0°, 90° or one of the V's six edges: 35.7°, 42.9°, 63.3°, 112.4°, 140.5°, 142.0° (y up, 0.6° tolerance). The list is worked out from the logo by `glyphAngles()`, never typed. Never use the 30° of stock isometric art. The V's edges are not mirror images of each other, so the art leans a little too. Two exceptions: the qamariya has its own steps (18° and 30°), and notes follow what they measure.

### Two renderings

| | `drawn` | `lit` |
|---|---|---|
| Where | Built pages and every shared page | Seen pages (`main[data-world="seen"]`) |
| Look | A blueprint: 2px lines, solid turquoise and teal facets, amber notes | Coloured glass: coral, amber, turquoise, teal and paper panes at 85%, with ground coloured lead lines |
| Glow | None | Two larger copies of the panes at 12% and 6%. No blur, no gradient |
| Labels | Plex Mono, Latin digits | Plex Sans 600 |

The page passes the rendering; a piece never guesses it from where it sits. A door panel uses its own door's rendering, so the Seen panel is `lit` on the home page. The country map is always `drawn`.

### Three layers

| Layer | Board | Shown at | Pieces |
|---|---|---|---|
| Hero | 960 by 720 | Its column, at most 960px | The two door emblems, the process strip |
| Scene | 640 by 480, with a 320 by 320 card crop | Its column | The 16 service scenes, the 404, error and empty art |
| Mark | 48 by 48 | 24, 32 or 48px, never under 24. State art and the assistant's face go up to 112px | The marks, the form states, the loader, the assistant's face |

A piece keeps its board's shape from the first paint, so nothing shifts. Labels inside art hide when the piece is under 640px wide, so they never fall below 11px. Whatever they say must also be in the page text.

**Marks** are the `Glyph` component (see Components). A mark is a 2px screen line in `currentColor` with exactly one solid facet. Points sit between 2 and 46, and no segment is under 4 units. Only `seen`, `seo` and `agent` use the eye. A service's mark is the simplest outline of its scene.

**Scenes** follow the service's Art field (`service.glyph`) through `ServiceScene`. A scene shows only where the editor set no image, and never covers one. A service with no Art field gets its door's emblem.

**Smaller art.** `ProcessStrip` draws the steps above their list. `NumberFacet` sits behind a shared number; the number stays plain text. `SectorFrame` cuts two corners of a sector image, and `CornerFacets` marks a work card with its door's colour. The `trim` tile sits on the footer and the `glass` tile behind the 404 and error pages (`.art-pattern`, `src/lib/brand/tiles.ts`).

### Colour, themes and direction

- Art uses only the `--art-*` tokens in `globals.css`: `--art-line`, `--art-note`, `--art-face-light`, `--art-face-dark`, `--art-glass-1` to `--art-glass-5`, `--art-lead` and `--art-stroke`. They follow the theme and the light sections. The contrast test holds `--art-line` at 3:1 and `--art-note` at 4.5:1 on dark, on light and in both more contrast modes.
- Art never mirrors in Arabic. Only the marks `arrow` and `arrow-out` do.
- Labels come from `dictionary.art` in both languages and follow the reading direction. The emblems and the map keep a fixed direction (`fixedDirection` on `ArtFrame`).

### Motion

The finished drawing is each element's own style. CSS only describes how it gets there, so art is complete with no JavaScript and at `still`.

| Level | Entrance | Loops | Pointer |
|---|---|---|---|
| `full` | Draws in or lights up when 25% is in view | Run while the piece is in view, pause when it leaves | Hover reactions, with a mouse only |
| `light` | Once, at most 1200ms | None | None |
| `still`, or reduced motion | None. The finished drawing | None | None |

`ArtTrigger` writes `data-art-state` (`rest`, `in`, `out`) on the piece inside it, and `src/components/brand/art/art.css` does the rest. Art never imports GSAP or Lenis.

### Interaction and access

- Hover reactions are CSS only, and never carry a fact that is not in the page text.
- Art is decoration by default: `aria-hidden="true"`. Pass `label` only when it says something the text does not; then it is `role="img"` with a name from the dictionary (the sent state, the country map).
- Anything a visitor can press is a real button or link, at least 44 by 44px. Never a shape inside the SVG.

### Budgets

| Piece | Markup, at most |
|---|---|
| Hero | 24 KB |
| Scene | 12 KB |
| Mark | 1.5 KB |
| Country map | 16 KB |

The art's own client code is `ArtTrigger` and the map's city list, at most 3 KB gzipped together. Pass `deferred` to art below the first screen. Art is never the largest contentful paint; that stays the heading or the hero media.

### The country map

`CountryMapSection` (see Components) shows the visitor's own country: Yemen on `/ar` and `/en`, Saudi Arabia on `/sa` and `/sa-en`. The data lives in `src/lib/maps/`, one file per country. It shows cities and their local time. It never says office, branch, base or client. A studio label shows only on the Yemen map, and only when site settings name a city. None is set today.

### States

| Piece | Where it shows | What it says |
|---|---|---|
| `NotFoundArt` | The 404 page | The V's facets rest off their places |
| `ErrorArt` | The error page | The tip of one facet broke off |
| `EmptyPlate` | The work filter with no result, at 160 by 120 | A dashed place waiting for a project |
| `SendingArt` | Beside the contact form's button | Three facets fill in turn |
| `SentArt` | The form's confirmation | The logo closes, whole |
| `FailedArt` | Beside the form's error text | One facet out of place, in amber |
| `Loader` | The video player while it waits, at 48px | The four facets light in turn |
| `AssistantFace` | Not placed yet (feature 23) | `idle`, `listening`, `thinking`, `speaking`. The orb keeps one size and place in all four. In `thinking`, three slivers of the V go round it |

All live in `src/components/brand/states/`. The text beside the art is always the message; the art only supports it. Each state must read with no motion. Page loading fallbacks stay empty.

### Lockups

`LogoLockup` (`src/components/brand/logo-lockup.tsx`) sets the logo with the short name from site settings. Never type the name.

| `variant` | Use |
|---|---|
| `horizontal` | The default: the mark beside the name. On a narrow line it breaks between the name and the trade line, never inside either, and the bar between them goes |
| `stacked` | The mark above the name and the trade line, for a closing or a cover. It needs about 240px |
| `mark` | The logo alone, named for screen readers |

The row follows the reading direction and the V never mirrors. In `stacked` the mark is nudged to its right by 3.5% of its width, because the V's tip sits left of its box's middle.

### Share images and icons

- **Share images** (`/api/share/<kind>?l=<ar or en>`, 1200 by 630): `default` for shared pages, `built` and `seen` for the door pages. The page's CMS share image always comes first. Build the address with `shareArtPath()`. Raise `SHARE_ART_VERSION` in `src/lib/seo/share-art.ts` when the art, a title or the name changes, because the images are cached for a year. The text is set in IBM Plex Sans Arabic from `src/assets/fonts/`, not Alexandria.
- **App icons**: `src/app/icon.svg` for browser tabs, `src/app/icon.tsx` for 192, 512 and the maskable icon, `src/app/apple-icon.tsx` for iPhone and iPad, and `src/app/manifest.ts`. All come from `src/lib/brand/mark-svg.ts`. After changing the mark, update the `icon.svg` snapshot with `npx vitest run src/lib/brand -u`, then remake `favicon.ico` with `scripts/brand/favicon.mjs`.
- **Selected text** uses turquoise at 35% on dark and deep teal at 20% on light.

### The icon allowlist

Phosphor icons stay only for these. `src/components/ui/icon-allowlist.test.ts` fails on any other name.

- Plain interface: `CaretDown`, `List`, `X`, `Check`, `WarningCircle`, `Sun`, `Moon`.
- Video controls, except play and pause: `SpeakerHigh`, `SpeakerSlash`, `CornersOut`, `CornersIn`, `ClosedCaptioning`.
- Other companies' logos, which are never redrawn: `WhatsappLogo`, `XLogo`, `LinkedinLogo`, `InstagramLogo`, `FacebookLogo`, `TiktokLogo`, `YoutubeLogo`, `BehanceLogo`.

Anything that stands for the brand, a door, a service or a brand action is a mark.

### How to add a piece

1. **Draw it.** Add a file in `scenes/`, `emblems/`, `diagrams/` or `states/` under `src/components/brand/`. Export a pure `shapes()` that returns kit shapes. Set `main: true` on a scene's main plate, so the card crop test can check it.
2. **Render it.** The component returns `ArtFrame` (its `name`, `layer` and `rendering`) around `ArtShapes`. It draws nothing that `shapes()` does not return, except text labels. Write a computed number into markup only through `fixed()` or `round()` from `art/geometry.ts`: Node and the browser differ in the last digit, and React reports it as a mismatch.
3. **Add its words** to `art` in both files of `src/lib/i18n/dictionaries/`. Words and measured angles only, never a claim or a number.
4. **Register it** in `src/components/brand/art/registry.tsx`: in `emblems`, `diagrams` or `states`. A service scene goes in `sceneComponents` and `sceneShapes`, under its name from `src/lib/brand/glyph-names.ts`, and also needs a mark.
5. **Move it**, if it needs more than the shared entrance, in `art.css`. Select by `.art-<name>` and `data-part`, start from `data-art-state`, and keep every rule inside the reduced motion block.
6. **Describe it.** A new state needs a line in `stateNotes`, in both languages, in `design/fixtures.ts`. The art page picks the piece up from the registry by itself.
7. **Test it**: `npx vitest run src/components/brand "design/"`. It checks the angles, the board, the card crop, the size and that the piece is on the art page.
8. **Look at it** on `/ar/design/art` and `/en/design/art`: both tones, both directions, all three levels, and a 320px screen.
9. **Place it** inside `ArtTrigger`, with the page's rendering.

To add a mark, add its name to the types and its shape to `markShapes` in `src/components/brand/marks/shapes.ts`, and to the list in `marks.test.ts`.

## Components

All live in `src/components/ui/`, one file each, exported by name. Core and content components are server components and ship no JavaScript. Only the form and overlay components are client components (React Aria Components), so that code loads only on pages that use them. Class strings go through `cn()` (`src/lib/cn.ts`) or `cva`, so the RTL lint rule sees them and conflicting classes merge correctly.

### Core

**Container** (server). Centers content with the gutter. Props: `width?: "site" | "prose"`, `as?`, `className?`.

**Section** (server). A page band with section spacing; sets the tone and the door. Props: `tone?: "dark" | "light"`, `door?: "built" | "seen"`, `spacing?: "none" | "default"`, `id?`, `aria-labelledby?`. Always sets `bg-surface text-ink`, so a remapped tone shows.

**Heading** (server). Props: `level` 1 to 6 (required; sets the tag), `size?` (a type level; sets the look, defaults to the level's own), `eyebrow?` (wraps the heading in an `hgroup` with an `Eyebrow`), `id?`. Display levels and `heading-1`, `heading-2` use Alexandria. `Eyebrow` is exported for labels without a heading.

**Text** (server). Props: `size?: "body-lg" | "body" | "small" | "caption"`, `tone?: "default" | "muted"`, `as?: "p" | "span" | "div"`. Long words break instead of overflowing.

**Button** (server). Props: `variant: "primary" | "secondary" | "ghost"`, `size?: "sm" | "md" | "lg"`, `href?` or `type?` and `disabled?`, `icon?` (an `<Icon />` or `<Glyph />` element), `iconPosition?: "start" | "end"` (end with no icon shows the `arrow` mark), `external?`.
Variants: primary is an accent fill with `on-accent` text (plus an ink edge on light); secondary is a `line` border with `ink` text; ghost is text only, underlined on hover. Hover: primary fills with `ink`, secondary gets a raised fill and an `ink` border. Disabled: `ink-muted` text, `line-subtle` border, `not-allowed` cursor, no opacity. Minimum target 44px; labels wrap at large text sizes.
Links: an internal path (starts with `/`) uses `next/link`; anything else a plain `<a>`. `external` adds `target="_blank"`, `rel="noopener noreferrer"` and the hidden `ui.opensInNewTab` text; it is never automatic. An `href` of `""` or `"#"` throws in development and otherwise logs and renders the label as plain text. `buttonStyles` (in `button-styles.ts`) is the same look for client code.

**TriggerButton** (client). The Button look on a React Aria Button, for opening a Dialog or Menu (overlays need a React Aria trigger). Props: `variant?`, `size?`, `icon?` (an element), `isDisabled?`.

**TextLink** (server). Props: `href` (required), `external?`, `tone?: "link" | "ink"`, `size?: "inherit" | "small"`. `link` color, underline offset 0.2em, a thicker underline on hover; wraps like normal text. Same link rules and `#` guard as Button; `external` adds the `arrow-out` mark. `textLinkStyles` is exported for plain links such as the language and market switches.

**Icon** (server). For plain interface icons only, from the icon allowlist (Art system above). Anything that stands for the brand, a door or a service is a `Glyph`. Props: `icon` (a Phosphor icon component), `label?`, `directional?`, `size?: "sm" | "md" | "lg"` (16, 20, 24px). Hidden from screen readers unless it has a `label`. `directional` mirrors it in RTL. Server components import icons from `@phosphor-icons/react/ssr`, client components from `@phosphor-icons/react`. Icons cross into client components as elements (`icon={<Icon icon={X} />}`), never as component functions.

**Glyph** (server, `src/components/brand/glyph.tsx`). The brand marks (spec 0020.1). Props: `name` (typed), `size?: "sm" | "md" | "lg"` (24, 32, 48px), `label?` (then `role="img"`; without it hidden from screen readers), `className?`. The set: the door marks `built` and `seen`; the brand marks `play`, `pause`, `quote`, `arrow`, `arrow-out`, `email`, `phone` and `chat`; one per service; and the Gulf topics `contract`, `payment`, `meetings`, `reply` and `remote`. `ServiceGlyph` takes a service's `glyph` and `side`, and falls back to the door mark when the glyph is empty or unknown. A mark that is a control's only identifier meets 3:1 against its background. The drawing rules are in Art system above.

**VisuallyHidden** (server). Text for screen readers only. Prop: `as?`.

**SkipLink** (server). Rendered first in `<body>` by the edition layout; `ui.skipToContent`, visible on focus, jumps to `<main id="main">`. Every page has `<main id="main" tabIndex={-1}>`.

**ThemeToggle** (client). Props: `text` (`ui.theme`), `showLabel?` (visible action text beside the icon, for menus and the footer). A `<button>` named by what a press does; no React state, so it never mismatches the server HTML. The new theme opens in a circle from the button (a view transition), at once at `still`.

**LogoMark** (server, `src/components/brand/logo-mark.tsx`). The Future Vision logo as an inline SVG: the V's four triangular facets (turquoise and deep teal, alternating) and the eye inside it (a turquoise ring that shows only above the V's top edges, a deep teal pupil with a round highlight cut from it). Drawn from `src/components/hero/v3d/geometry.ts`, the same data the 3D hero uses; the master file is `docs/design/brand/logo.svg`. Props: `part?: "all" | "facets" | "eye"`, `title?` (gives it `role="img"`; decorative otherwise), `className?` (size it by height, `w-auto`). Never mirrored in RTL, never recolored outside the brand tokens, never stretched. The header's `BrandLink` shows it beside the short name; the island shows it alone.

**Wordmark** (server, async). The brand name as text (`brandShort` from site settings, in the page's language) until the logo redraw. Renders nothing when it is missing or the read fails. Wrap it in `<Suspense fallback={null}>`.

### Content

**Card** (server). Props: `href?`, `media?` (usually a `MediaFrame`), `title`, `eyebrow?`, `headingLevel?: 2 | 3 | 4`. With `href`, the title is the one real link, stretched over the card, and the card shows the focus ring. The card box never clips.

**MediaFrame** (server). Props: `ratio: "16/9" | "4/3" | "1/1" | "3/4"` (a `MediaRatio`), `facet?`, `children`. A fixed ratio box so nothing shifts; renders nothing without media. Only its inner media layer clips. Its ratio comes from the same map `SanityImage` crops with (`src/lib/media/ratio.ts`); see Media below.

**Stat** and **StatRow** (server). `StatRow` shows the three shared numbers (projects, years, clients from site settings) as a `<dl>` and renders nothing unless all three are set. Each value goes through `formatNumber` inside `<bdi dir="ltr">`; projects carry the "more than" plus sign the proof line uses (`12+`, `+12` in Arabic).

**Tag** (server). Props: `tone?: "neutral" | "built" | "seen"`. Caption size with a small facet cut. Neutral has a `line` border; built has a `highlight` border and text; seen is an accent fill with dark text (plus an ink edge on light).

**FacetDivider** (server). The angled rule; decoration, hidden from screen readers.

**BuiltOverview, SeenOverview, BuiltService, SeenService** (server, `src/components/worlds/`). The door pages and the service pages are two worlds, not one template; see The worlds below.

**Disclosure** and **DisclosureGroup** (server). The browser's own `<details>` and `<summary>`: no script, the answer is always in the HTML, find in page opens it, Enter and Space toggle it, and the open state is announced natively. Props: `title`, `defaultOpen?`, `name?`. `DisclosureGroup` (`id` required, `exclusive?`) gives every item the same `name`, so opening one closes the others.

**WorkCard, WorkListing, WorkFilter, CaseStudy** (`src/components/work/`). The listing (the Pentagram reference): a type only hero with the project count as eyebrow, then the filter as pill links (the chosen one filled in the door highlight, `aria-current`), then the case studies, the first across the row at 16/9 and the rest two per row at 4/3, each a `Card` with "client · year" as eyebrow and a Built or Seen `Tag` per side. The filter hides server rendered items with `hidden`; it never re-renders the list. The case study: the title at `display-1` with the facts (client, year, sector) as a `dl` under a rule at the inline end, then the cover or hero video full width; the story as heading-left, text-right rows; metrics as `display-2` values in the door highlight (values isolated LTR so a sign stays put in Arabic); the gallery full width, an odd first item across the row; the services as ruled link rows; the next case study as one large link with its cover; then the quote block.

**AboutBody** (`src/components/about/`). A type led hero (the founding year as eyebrow, the title at `display-1`, the story's first paragraph as a `heading-2` lead in muted ink), the rest of the story beside the shared numbers (`StatRow` in one column) under a rule, how we work as a numbered ruled list (number in the door highlight, title, text on a 2/4/6 grid), the team as 3/4 faceted portraits four to a row, the commitments as large faceted cards whose optional value sits at `display-2` in the Seen highlight, then the quote block.

**VHero** (server, `src/components/hero/`, [spec 0012](docs/specs/0012-3d-v-hero.md)). The home hero's one strong moment. Props: `poster` (a server rendered image, clip or decorative box; it fills the box, so give it no V of its own), `className` (height and layout), `children` (the hero text with the page's h1, painted on top; give it its own scrim where it covers the V). Everyone gets the poster, the flat logo (`VMark`: the eye and the V's four facets as two `LogoMark` layers, `min(72cqw, 72cqh)` wide, centered) and the text in the server HTML. At `full` only, after load and idle, a 5 KB WebGL2 chunk draws the same four facets on an `aria-hidden` canvas over the flat logo: they fly in from depth around the eye (about 1.6 s), tilt toward a mouse, and open apart as the hero scrolls away; the flat facets fade out once they land, and the eye stays. At `light` and `still`, or without WebGL2, nothing downloads and the flat V stays. The V is a logo and is never mirrored in RTL.

**HomeBody** (`src/components/home/`). The front door: `VHero` at up to 92svh with the hero clip (or a decorative brand gradient) under a bottom-up surface scrim, the V placed at the inline end from `lg` (`markClassName`) and above the text on phones, the text bottom aligned (headline `display-1`, supporting line, the two overview pages as primary and secondary buttons, the proof line), then the stat row, the two doors as large faceted panels (a small world on top: the measured grid and the small Built emblem for Built, a small letterbox with the small qamariya for Seen; then the door name at `display-2` in its highlight, intro, its home services as pill links, the overview link with a round arrow), selected work (`WorkCard`, first across the row), the showreel in the dialog player, testimonials as faceted quote cards, then the quote block.

**ContactBody** (`src/components/contact/`). A type led hero (eyebrow "Request a quote", the title at `display-1`, the intro as a `heading-2` lead), then under a rule the direct channels as large faceted link cards (WhatsApp in the Seen highlight, email in the Built highlight; the value left to right, a hint, an outward arrow), sticky from `lg`, beside the form. The form: two columns from `md` for name, company, email and phone; the interest as native radio chips (filled ink when chosen); the message; a native consent checkbox; the primary button at `lg`. Errors sit under each field in `danger` with a summary above the form; the confirmation replaces the form (the sent art, the heading, the reference in mono at `heading-3`). The radios and checkbox are native so the form works before hydration.

**GulfBody** (`src/components/gulf/`). A type led hero (eyebrow "For Gulf clients", the title at `display-1` held to 18ch, the intro as a `heading-2` lead), then under a rule the topics as a ruled list: the topic's mark in the Built highlight, the title at `heading-2`, the text at `body-lg` muted on a 1/5/6 grid; then the quote block. On the Saudi home, the invite is a faceted band in the Seen door (heading at `display-2`, the intro, a secondary button with the end arrow) before the quote block; the Saudi tagline is the home hero's eyebrow and a `heading-3` line in the footer's highlight.

**CountryMapSection** (`src/components/maps/`, [spec 0020.3](docs/specs/0020-brand-art-system/0003-country-map.md)). The visitor's own country, on home, contact and the Gulf clients page (always Saudi Arabia there). Props: `country` (from `countryForMarket()` or `countryMaps`), `content` (site settings), `locale`. The heading at `display-2`, the pressed city at `heading-1` with its local time, the intro, and the cities as a ruled two column list on five columns; the map on the other seven. The land is one dot pattern inside a 2px coast; cities are facet pins, the capital in its own ring, the pressed one in amber with the highlight ring. The list is the control, the map follows it. The layout turns in Arabic, the map never does. Below 640px only the capital and the pressed city are named on the map. No text there may say office, branch, base or client. To add a country: copy a file in `src/lib/maps/countries/`, fill in its names and cities, run `node scripts/maps/simplify.ts <CODE>` for the outline (its header says where the source file comes from), and add one line to `src/lib/maps/index.ts`; the art preview page then shows it.

### Forms (client, React Aria)

Each has a visible label, a required marker (a visible `*` plus `ui.required` for screen readers), an optional description, and an error tied to the control by `aria-describedby`. Error text comes from the calling feature's dictionary; setting `errorMessage` marks the field invalid (`danger` border and text, a `WarningCircle` icon). Disabled: `ink-muted` text, `line-subtle` border. Validation is `aria` (no browser bubbles).

**TextField**. Props: `label` (required), `description?`, `errorMessage?`, `multiline?` (a 5 row textarea that resizes vertically), `isRequired?`, plus React Aria TextField props (`name`, `type`, `value`, `onChange`). Email, phone and URL inputs are left to right.

**SelectField**. Props: `label` (required), `items: { id, label }[]`, `description?`, `errorMessage?`, `isRequired?`, `placeholder?`. The list opens below the trigger, at least as wide, aligned to its inline start edge. Up and down arrows move in both directions; typing jumps to a match.

**CheckboxField**. Props: `children` (the label), `errorMessage?`, `isRequired?`, plus React Aria Checkbox props. A 24px box; checked is an `ink` fill with a `Check` icon. Space toggles it.

### Overlays (client, React Aria)

**Dialog**. Props: `trigger` (a `TriggerButton` element), `title` (required), `variant: "modal" | "sheet"`, `children`. Focus moves inside on open, stays inside, and returns to the trigger on close. Escape, the 44px close button (`ui.close`) and a click outside close it. The modal is centered, at most reading width; the sheet is pinned to the inline end edge (the left edge in Arabic), full height, `min(24rem, 100vw)` wide and full width under 480px. Open and close fade or slide over 200ms.

**MediaDialog** (the `media` size, spec 0007). Props: `title` (the heading), `isOpen`, `onOpenChange`, `isKeyboardDismissDisabled?`, `closeLabel?`, `children`. Opened by its owner, not a trigger. A wide 16/9 stage up to the viewport with no prose padding or text wrapper. A click outside never closes it (a stray tap must not end a video); the close button and Escape do, and Escape is left to the browser while in fullscreen. Used by `VideoPlayer` in dialog mode.

**Menu**. Props: `trigger` (a `TriggerButton` element), `label` (required, the menu's name), `items: { id, label, href? }[]`. Enter, Space or the down arrow opens it; up and down arrows move. Items with `href` navigate on the client through `UiProvider`.

**UiProvider** (client). Mounted once in the edition layout around the page. Gives React Aria the locale (`ar-u-nu-latn` or `en`, so direction and Latin digits are right), a router so React Aria links navigate like `next/link`, and the few dictionary strings client components need (`useUiText()`).

## Focus and keyboard

- Every interactive element is reachable with Tab in DOM order and shows the same ring on `:focus-visible`: 2px solid `focus`, 2px offset (turquoise on dark, deep teal on light, at least 3:1).
- Never `clip-path` on a focusable element, and never `overflow: hidden` on a box that contains one. Facet cuts and media clipping live on inner layers.
- Text inputs, selects and menus use React Aria's keyboard behavior; disclosures use the browser's.

## Visitor settings

- `prefers-reduced-motion: reduce` gives the `still` motion level on Auto, which removes every transition and animation (hover, focus, overlays, the disclosure caret). Without JavaScript the media query applies directly. See Motion below.
- `forced-colors: active` keeps focus rings (`Highlight`) and control borders visible, and replaces facet shapes with a square 1px `CanvasText` border.
- `prefers-contrast: more` switches `ink-muted` and `line` to the stronger shades.
- At 200% text size and a 320px screen, no page scrolls sideways or clips text. Wide tables sit in their own labeled, focusable scroll region (`role="region"`, `tabIndex={0}`, `overflow-x: auto`). Inside flex and grid rows, give text `min-w-0`, and let long values such as emails break (`wrap-anywhere`).

## Motion

Governed by [spec 0005](docs/specs/0005-motion-adaptive-performance/index.md). Motion is an enhancement: every page's server render is its final, readable state.

### Levels

| Level | What runs | Who gets it on Auto |
|---|---|---|
| `full` | Lenis smooth scroll (fine pointers only), GSAP scroll entries, split headlines, pinned tracks, pointer details, the page crossfade plus a short slide | No reduced motion and no weak signal |
| `light` | Hover, focus and overlay transitions, CSS scroll reveals (`animation-timeline: view()`), the page crossfade. No motion JavaScript is loaded | Any weak signal |
| `still` | Nothing moves; everything sits in its final state; no view transition snapshots | `prefers-reduced-motion: reduce` |

- A blocking head script sets `data-motion` and `data-motion-ready` on `<html>` before the first paint. The server never sends `data-motion`, which CSS reads as `light`. Only that script and `MotionRuntime` write these attributes; no JSX ever renders them.
- Weak signals: data saver on; `effectiveType` `slow-2g`, `2g` or `3g`; `downlink` above 0 and below 1.5; `deviceMemory` 4 or less; `hardwareConcurrency` 4 or less. A signal the browser does not report is not weak.
- The switch (`MotionSwitch`): Auto, Light or Full, saved in the `fv_motion` cookie for a year (Auto deletes it). Full beats reduced motion; Light with reduced motion gives `still`. A choice applies at once, with no reload, and leaving `full` restores the server DOM and keeps the visitor's place.
- On Auto, the level is resolved again on each new pathname and on a back or forward cache restore, never in the middle of a page.

### Reading the level

- Client code: `useMotionLevel()` from `src/components/motion/use-motion-level.ts` gives `{ level, choice, setChoice }`. Never detect devices or connections yourself.
- CSS: the variants `motion-full:`, `motion-light:` and `motion-still:` (and the `data-motion` attribute). Never `motion-safe:` or `motion-reduce:`: they ignore the visitor's choice, and `npm run lint` rejects them.

### Pieces (`src/components/motion/`)

| Piece | Use | At full | Otherwise |
|---|---|---|---|
| `Reveal` | Content below the fold; `stagger` for lists, `axis="inline"` to enter from the inline start (never the end: that overflow widens a phone's page) | GSAP entry on scroll | CSS reveal at light, none at still |
| `SplitHeadline` | Wrap one `Heading` below the fold, never the h1 | Words come in one after another (words only, so Arabic stays joined); left whole if it holds a link, `em`, `bdi` or a `lang` change | Plain heading |
| `PinSection` | A short row of cards | Pins and moves the cards along the inline axis (mirrored in RTL) | Cards stack |
| `Magnetic` | Wrap one `Button` or link | A pull toward the pointer, at most 8px, fine pointers only | Nothing |
| `MediaCursor` | Wrap one `MediaFrame`; label from `ui.motion.cursorView` or `ui.motion.cursorPlay` | A pill label follows the pointer; the native cursor stays | Nothing |
| `PageTransition` | Once, in the edition layout; give it `slugDoors` | Crossfade plus a 16px slide from the inline end; entering a door from outside it plays that door's crossing (The worlds, Motion) | Crossfade at light, nothing at still |

### Tokens

Defined once in `src/lib/motion/tokens.ts` and mirrored as CSS variables in `globals.css` (`tokens.test.ts` keeps them in step).

| Token | CSS variable | Value | Used by |
|---|---|---|---|
| `duration.fast` | `--motion-duration-fast` | 200ms | Hover, focus, overlays |
| `duration.page` | `--motion-duration-page` | 320ms | Page crossfade and slide, `Magnetic` return |
| `duration.reveal` | `--motion-duration-reveal` | 700ms | `Reveal`, CSS reveal |
| `duration.headline` | `--motion-duration-headline` | 900ms | `SplitHeadline` |
| `ease.out` | `--motion-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Reveals, page slide |
| `ease.inOut` | `--motion-ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Pin scrub, `Magnetic` return |
| `stagger` | `--motion-stagger` | 60ms | `Reveal` lists, `SplitHeadline` words |
| `travel.reveal` | `--motion-travel-reveal` | 24px | `Reveal`, CSS reveal |
| `travel.page` | `--motion-travel-page` | 16px | Page slide (inline axis) |
| `lenis.lerp` | none | 0.1 | Lenis smoothing |

`--motion-dir` is `1` under `[dir="ltr"]` and `-1` under `[dir="rtl"]`: multiply inline axis travel by it.

### Rules

- Only `src/components/motion/full/` imports `gsap` or `lenis` (anything else uses `import type` at most). Pieces call the full layer through `useFullLayer()`; it downloads on idle after load, at `full` only.
- Never put a reveal or a split on the hero or the page's largest first painted element. Anything already in view when the full layer starts stays as it is; it is never hidden to animate again.
- Animate `opacity` and `transform` only.
- Every full layer function returns a cleanup that restores the server DOM and styles; `stopFull()` runs them all when the level leaves `full`.

## Media

Governed by [spec 0007](docs/specs/0007-media-delivery/index.md). Three pieces in `src/components/media/`; no page handles images or video on its own.

### Images

- **SanityImage** (server). Props: `image` (an `imageProjection` result), `ratio`, `sizes` (required), `lcp?`, `alt?`, `className?`. Put it inside a `MediaFrame` with the same `ratio`. Sanity's CDN resizes it through the one `next/image` loader (`src/sanity/lib/image-loader.ts`): `auto=format` (WebP or AVIF when the browser takes it), quality 75, widths from 64 to 2560, never wider than the upload. Nothing goes through `/_next/image`.
- **`sizes`** is the page's job: say how wide the image shows at each breakpoint, for example `(min-width: 64rem) 25vw, (min-width: 40rem) 50vw, 100vw` in a four column grid, or `(min-width: 88rem) 82rem, 100vw` for a full width band. A wrong `sizes` sends a phone the desktop file.
- **`lcp`**: exactly one per page, on the largest image in the first view (eager, high priority). Every other image loads lazily.
- **Alt**: the editor's alt in the page language, `""` when marked decorative. Pass `alt=""` only where the image repeats text beside it (video posters, the clip poster).
- A blurred preview (`lqip`) holds the box while the image loads. The markup is the same for every visitor and every motion level; no image is swapped after load.
- Uploads under 1600px wide get a warning in the Studio (cover images, gallery images, video posters, clip posters).

### Video

- **VideoPlayer** (server facade plus a client island). Props: `video` (a `youtubeVideoProjection` result), `ratio?` (default 16/9), `mode?: "inline" | "dialog"`, `sizes`, `locale`, `facet?`. Before play it is a poster, a faceted play button named "Play video: title", the title and duration, and a `<noscript>` YouTube link; nothing loads from YouTube until the press. Then it plays from `youtube-nocookie.com` with the site's own controls in a bar below the video: play and pause, seek (5s per arrow, mirrored in RTL), mute, volume (fine pointers only), captions and fullscreen (where the browser allows it). Shortcuts (K, M, F, Space, arrows) work only while focus is inside the player. One video plays at a time. While it loads or stalls, the art system's `Loader` covers it. If YouTube fails, the poster stays with a "can't play here" line and a real YouTube link.
- **Posters**: the Sanity `poster` when set; otherwise the YouTube thumbnail, 16/9 only. Any other ratio needs a Sanity poster, or the player renders nothing.
- `dialog` mode keeps the poster on the page and plays in `MediaDialog`; use it where the page has no room for a wide player (cards, testimonials).

### Hero clip

- **AmbientVideo** (server poster plus a client island). Props: `clip` (an `ambientVideoProjection` result), `ratio`, `sizes`, `lcp?`, `facet?`, `locale`. Everyone gets the poster. At `full` only, after load and idle (or at once when the visitor switches to Full), a muted looping clip fades in over it, with a small pause and play toggle in its inline end, block end corner. It pauses offscreen or on a hidden tab. At `light` and `still` no clip byte is downloaded. Keep hero text out of that corner.
- **Clip files**: an MP4 of at most 4MB (an optional WebM of at most 3MB plays first), 6 to 12 seconds, silent. Compress before upload:

```bash
ffmpeg -i in.mov -vf scale=-2:720 -c:v libx264 -crf 28 -preset slow -an -t 12 -movflags +faststart clip.mp4
```

- The poster is the clip's light version and its first paint: pick a frame that works as a still, and mark it decorative when it adds nothing to the text.

## Shell

The header, the menu sheet and the footer ([spec 0009](docs/specs/0009-site-shell/index.md)), in `src/components/shell/`. The server HTML is final; `ShellEnhance` only writes `data-scrolled`, `data-hidden`, `data-header` and the `open` state of the disclosures.

- **What the bar holds** follows its own width in `rem` (container queries on `.site-header`), not the screen's. From `--container-nav` (78rem): the full nav with the compact brand name. Below it: the menu, with the whole short name where it fits, and the quote button as an icon under 48rem. Door hints need `--container-nav-wide` (88rem) on the Saudi editions, which carry one more link. Labels never wrap or leave the screen, also at 200% text.
- **Header states, by level.** At the top the bar is see through over a scrim painted behind the logo and nav, and solid once the page scrolls 48px, a door is open, or the first section is light. Past twice the bar's height, scrolling down hides it at `light`, turns it into the island at `full`, and does nothing at `still`. Scrolling up brings the bar back. It never hides while focus is in it, a door or the market menu is open, or the sheet is open. Without JavaScript it is `absolute` and scrolls away.
- **The island** (`full` only). A `surface-raised` box with the `facet-lg` cut at the inline end, block start corner: the compact brand, a chip per door (its door mark, label on hover or focus, where the full nav fits), the quote icon (where it does not) and the menu button, with a 2px reading progress rule in the `focus` color along its block end edge. The box grows from the bar's rect with a transform. A chip brings the bar back and opens its door.
- **Door panels.** Each door is a `<details name="site-door">`, so one is open at a time with or without JavaScript. Open, it is a band across the page: the door name at `display-2` with its intro and the link to the overview, the numbered services (two columns from `xl` when long), and from `lg` a preview of the service under the pointer or focus, picked by `:has()` in CSS alone (first 8). The door label links to the overview page; the caret beside it toggles the panel.
- **The sheet** (where the full nav does not fit, and from the island). The menu is a `<details>` that works without JavaScript; with it, the press loads `MobileSheet` on demand and opens it as a `Dialog` sheet from the inline end: both doors as disclosures, then the quote button, language, market, theme and motion switches.
- **The footer**, always in the dark tone: the headline signature in two lines (the Built half then the Seen half, in their door colors, revealed in turn), a drawn `FacetDivider`, the supporting line, the service columns by door, company links and contact, then the bottom bar (copyright, switches).
- **The nav list.** Fixed pages join the header or footer only through `src/lib/nav/items.ts`, once their page exists (`nav-contract.test.ts`). Services never go there; the doors and columns read them from Sanity.

## Usage rules

- Semantic tokens only in components; primitives and hex only in `globals.css`.
- Accent, turquoise and coral are never text, and never a control's only boundary, on the light tone.
- No letter spacing on Arabic. Negative tracking is a Latin display rule only.
- Facet cuts live on background layers, never on the focusable element; under forced colors they become a square border.
- No component renders an empty box, a placeholder image, a fake number or a link to `#`.
- Images go through `SanityImage`, videos through `VideoPlayer`, background clips through `AmbientVideo`; nothing else talks to the YouTube API or picks image widths.
- Digits are Latin, and numbers in Arabic text sit in a left to right isolate.
- Every text pair a component can produce is in `contrastPairs`, and the test passes.
- Core and content components never import `react-aria-components` and never use `"use client"`.
- No prices anywhere: the primary action is "request a quote".
