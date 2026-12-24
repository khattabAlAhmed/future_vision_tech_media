# 0021.1 Rendered art

## Summary

This part sets up the render studio (the tool that turns a scene written in code into a lit picture) and says what every picture shows. The studio is a page we open on our own machine; it is not part of the site.

## Requirements

### The studio and the export

- **AC-R1**: The studio. `npm run art:studio` starts a server on `127.0.0.1:8123`. `/?piece=web&theme=dark` draws one piece progressively; `/batch?only=web,mobile` renders the named pieces in both themes and saves each master as `art/masters/<piece>-<theme>.png`. The page shows progress and says `done`. It uses WebGL2 (the browser's graphics interface) and no library. It draws in small tiles, so the screen stays usable.
  `npm run art:render -- web` does the same with no window, in a hidden Chrome or Edge already on the machine, one render at a time.
- **AC-R2**: The renderer is a path tracer (it follows light as it bounces): soft shadows, glass that bends light, metal that reflects, light coloured by glass. It starts from the approved samples' renderer. It uses a fixed random seed, so the same source gives the same picture. The page ground in a render equals the real ground (`#0E1F21` dark, `#F5F3EF` light) within 3 of 255 per channel, measured on the master before the edges fade.
- **AC-R3**: Quality. Masters are 1920 by 1440 for hero and scene pieces. At 960 wide no grain is visible at normal viewing size. The studio cleans grain on the raw light, guided by the edges; the export only removes stray bright dots. Neither blurs an edge.
- **AC-R4**: The export. `npm run art:export` reads every master, fades the outer edge to transparent, writes AVIF at 480, 960 and 1440 wide and one WebP at 960, named `<piece>-<theme>-<width>.<hash>.<ext>`, removes files the manifest no longer names, and writes the manifest. A file over budget stops the export with its name and size.
- **AC-R5**: Tests (Vitest): every piece in `art/pieces.mjs` has all its files; each is within budget, has the stated size and has transparency at its corners; every service glyph name has a piece; the scene source hash matches.

### Showing a picture

- **AC-R6**: `RenderedArt` (server) takes `piece`, `sizes`, `label?`, `className?`. It renders one `<picture>` for each theme (AVIF first, WebP as the fallback `<img>`), with `width`, `height`, `loading="lazy"` and `decoding="async"`. CSS shows the one for the current theme and tone and sets `display: none` on the other, which keeps a lazy picture from loading. Cards show the whole 4:3 picture, never a slice of it (decided 2026-12-24, when the square crop cut the website scene on both sides). Files under `/art/r/` get `Cache-Control: public, max-age=31536000, immutable` in `next.config.ts`. It never uses `next/image`, whose loader here is for Sanity only.
- **AC-R7**: `ServiceScene`, `hasScene`, `BuiltEmblem` and `SeenEmblem` keep their names, so pages change little. Placement stays as in 0020 AC-S4: a scene never covers a picture an editor set. When a scene sits in the first screen it must not delay the heading.

### What each picture shows

Camera heights and turns differ on purpose. "Hero part" is the one thing the eye lands on.

| Piece | The object | Camera | Hero part |
|---|---|---|---|
| `web` | Three upright sheets on brass pins: the page, glass holding the words, the structure | Three quarter, eye level | The V standing out of the page |
| `mobile` | A thick phone body lying at a slant with its glass lifted off, four screen tiles rising from it in a curve | High, looking down | The top tile, amber |
| `store` | A small shopfront box: folded awning, glass front, three plain objects on brass shelves, warm light inside | Straight on, slightly low | The lit middle shelf |
| `design` | A brass drawing compass standing on a sheet, mid arc, beside an inlaid tile half set in place | Close, from above | The compass point and its amber arc |
| `agent` | The eye as a glass sphere in a brass ring stand, with blank speech tiles leaning around it, bent in the glass | Low and close | The sphere |
| `system` | Four different machined blocks docked on one brass rail, a fifth sliding in | Long side view | The block about to dock, amber |
| `integration` | Two unlike blocks, one metal and one glass, joined by a brass dovetail (a joint cut like a fan) one step from closed | Top corner view | The gap lit from inside |
| `seo` | A field of dark standing cards, with a lens throwing one beam that lights a single card | Wide, from above | The lit card |
| `hosting` | A tower of stacked server slabs shaped like a Sana'a tower house, with small arched windows lit warm | Low, looking up | The lit windows |
| `support` | A brass wrench on a large nut, in an open ring of parts laid in order | Straight down | The nut, amber |
| `identity` | A round window being assembled: a rosette of long glass petals round the eye, the V across it, four petals not in yet and lying beside it | From above, on a table | The V |
| `film` | A projector with two reels, its lens throwing a cone of light through three glass film frames onto a wall that shows tower houses at sunset | Side view | The bright frame on the wall |
| `motion` | A ring of upright glass panes, each holding the V one step further through a swing of about 46 degrees each way, never upside down or mirrored, casting a circle of colour | Three quarter, high | The front pane |
| `social` | A wall of small square plaster niches, each with a glass piece lit from behind, one opened out like a shutter | Straight on, slight turn | The open niche |
| `ads` | A big lit panel on two brass legs at dusk, pouring coral light on the ground, with a tiny step ladder for scale | Low, wide | The panel |
| `writing` | A cut reed pen (qalam) leaving one thick coral stroke raised on plaster. The stroke is a curve, not a letter | Very close | The wet end of the stroke |
| `built-emblem` | The V as a tall machined monument in a brass measuring frame, on a grid cut in the floor | Low, slight turn | The V |
| `seen-emblem` | The qamariya (the Sana'a half moon window) with the V and its eye in its glass, throwing its colours on the floor | As approved | The window and its light |

- **AC-R8**: Process art. Six stages of one object being made, for each door: Built assembles the V in its brass frame, Seen fills the window with glass. A process with `n` steps (2 to 6) shows stage `ceil(i * 6 / n)` for step `i`, so the last step always shows it finished. The stages sit in a row over the step list, joined by one CSS line, and follow the reading direction. Under 640 px only the first and last show.
- **AC-R9**: Numbers art. Behind each shared number stands one block of cast glass with a V edge, one for each door plus a neutral one, at low strength so the number stays the subject. The number stays plain text from the CMS and keeps its contrast (4.5:1 at worst over the brightest part).
- **AC-R10**: Sector art. A sector's image keeps its frame from 0020 AC-S7, with the flat two tone wash removed so the photo shows true. A sector with no image shows the door's emblem.
- **AC-R11**: State art. `not-found`: the window's glass fallen out and lying on the floor, still lit. `error`: one glass facet of the V cracked. `empty`: an empty plinth in a pool of light. Each at 640 by 480, both themes. The page text stays the main content, and nothing here loops.
- **AC-R12**: Moving light, emblems only, at `full` only. Each emblem has a second picture holding only its moving light (the beams and the floor colours for Seen, a highlight along the edges for Built). CSS fades and slides it a little over 12 seconds while in view. It is a CSS background set only under `html[data-motion="full"]`, so other levels never load it. It counts toward a budget of 40 KB.
- **AC-R13**: Entrance at `full`: the picture rises 12 px and fades in over 700 ms, once. The start state applies only while `data-art-state="rest"`, as in 0020.
- **AC-R14**: Share images use the emblem renders (a PNG or JPEG copy at 1200 by 630 made by the export, since the image generator cannot read AVIF), with the text rules unchanged. `SHARE_ART_VERSION` goes up by one.

## Rationale (short)

Rendering ahead of time gives real light for the price of a picture: a phone never computes it. The scenes are described as objects someone could build, with a different camera each, because the last set failed by looking alike, not by being badly drawn. The tower house, the window, the niches and the reed pen carry the Yemeni identity inside the work itself.
