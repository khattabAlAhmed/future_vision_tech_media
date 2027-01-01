# Rendered art

Every picture here is a small 3D scene written in code, lit by real light, drawn once on our own machine and shipped as an ordinary image. The site never runs any of this. The contract is [spec 0021](../docs/specs/0021-brand-art-real-light/index.md); this file is how to work.

| Path | What |
|---|---|
| `art/pieces.mjs` | The list of pieces, their samples and exposure, the weight budgets, the `look` numbers |
| `art/scenes/<piece>.glsl` | One scene: its shapes, materials and camera |
| `art/scenes/stages/<piece>.glsl` | The same thing while it is made, for the shared service page (below, A thing that takes shape) |
| `art/machine-layout.mjs` | The sizes of the Custom systems machine, read by its scenes and its page's test |
| `art/room-layout.mjs` | Where everything stands in the Brand identity room, read by its scene and by `art:identity` |
| `art/house-layout.mjs` | Where the thirty windows of the Social media page's house stand, and its two cameras, read by its scene, by `art:social` and by its page's test |
| `art/room-window.mjs`, `art/data.mjs` | The numbers a scene reads as textures: the room's windows are worked out here, the rest is made by `art/film/` and `art/piles/` |
| `art/piles/` | Lets almonds, dates and pastries fall and come to rest (below, The shop) |
| `art/studio/lib/` | Shared helpers: samples and colours, shapes, materials, the two worlds, the renderer |
| `art/studio/webgl.js`, `renderer.js`, `light.js` | What draws in the browser: the parts both share, finished pictures, light layers |
| `art/film/` | The Python step of the Photography and video page (below, The film) |
| `art/source.mjs` | Builds the shader, and the hash that says a picture is out of date |
| `art/masters/` | Finished renders, 1920 by 1440 for the glyphs, and `drafts/`. `data/` is what scenes read, `film/` what `art/film/` made, `stages/` the frames of the things that take shape. Not in git |
| `public/art/r/` | The shipped files. In git. The service pages have folders of their own beside it, and `stages/` holds the films |
| `src/assets/art/` | The emblems' copies for the share images. In git |

## The loop

```bash
npm run art:render -- web --theme=dark --scale=0.5 --spp=32   # a draft, about 10 seconds
npm run art:render -- web                                     # both masters
npm run art:export -- web                                     # the shipped files and the manifest
npx vitest run src/lib/brand src/components/brand/art
```

The main service pages take their pictures from scripts of their own: `npm run art:web`, `art:store`, `art:apps`, `art:agents`, `art:systems`, `art:identity`, `art:film` and `art:social` (`scripts/art/web-page.mjs` and the others beside it; what they share is in `page-art.mjs`). Each one reads the page's own `pictures.ts` for names, sizes and weights. Their pieces stay `draft: true` for good, so the normal export leaves them alone. To compare new files with the ones in use, name another folder in `ART_OUT` and they land there.

The start of a name draws a whole set: `rooftop` is every `rooftop-…` piece. `art:render` starts the studio if it is not running and draws in a hidden Chrome or Edge already on the machine. A draft lands in `art/masters/drafts/<piece>-<theme>.png`; look at it, change the scene, run it again.

To watch a picture form instead, run `npm run art:studio` and open `http://localhost:8123`. It lists the pieces. `/?piece=web&theme=dark&scale=0.5&spp=32` draws one, and `/batch?only=web,mobile` draws and saves. Options for all of these: `scale`, `spp`, `theme`, `raw=1` (skip the grain cleaning), `show=albedo` (flat colours only, good for checking materials). Restart the studio after editing `art/pieces.mjs`.

**One render at a time.** They share one graphics chip, so `art:render` waits when another one is running. Do not draw in a browser tab meanwhile.

## Add a piece

1. Write `art/scenes/<name>.glsl`. The name is the service glyph.
2. Add it to `pieces` in `art/pieces.mjs` with `draft: true`. A draft draws in the studio but is not exported or tested.
3. Draft, look, repeat, in both themes, at full size and at 320 wide.
4. Remove `draft`.
5. Render the masters, export, run the tests, look at the page.

**A set drawn from one scene** (the six process stages, the number blocks): give each piece the same `scene` and its own `variant`. The scene reads it as `VARIANT`, from 1, and leaves parts out with `#if`. The variant is in the hash; a change to the shared scene marks the whole set out of date.

**Several scenes with one room or one set of materials** (`desk`, `board`, `pendant`): write the shared part in a file of its own and bring it in with a line `#include "desk-room.glsl"`. **Sizes that the page needs too** (the machine): keep them in one `.mjs` file and pass them to the piece as `defines`; the scene reads them by name. Both are in the hash.

**A scene that fills its whole frame**, with its own lamps and no page ground (the room, the rooftop, the city): give the piece a `tracer`, the name of a file in `studio/lib/`. It replaces the shared renderer, the world and `camera()` for that piece.

**Numbers too many for `defines`** (the skin of a stone, a window's hundreds of almonds): give the piece `textures`, the name of a `sampler2D` in the scene and the name of the data (`art/data.mjs`). What is inside the data is not in the hash, so draw the piece again when it changes.

**A picture that more work follows**: `floats` also saves its light as numbers, in a `.f32` file beside the master.

Nothing else changes: `ServiceScene` shows the rendered picture as soon as the manifest has it.

## Write a scene

The smallest one that works:

```glsl
// A brass ball on a teal block.
const vec3 BOX_MIN = vec3(-1., 0., -1.);
const vec3 BOX_MAX = vec3(1., 2., 1.);

#define BLOCK 0
#define BALL 1

void shapes(vec3 p) {
  add(box(p - vec3(0, .5, 0), vec3(.9, .5, .9), .03), BLOCK);
  add(length(p - vec3(0, 1.5, 0)) - .48, BALL);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == BALL) return BRASS;
  return TEAL_ENAMEL;
}

void camera() { look(vec3(5., 3., 7.), vec3(0, .9, 0), 2.7); }
```

- **Space**: y is up, the floor is y = 0, and the floor is always there. Build the object 2 to 3 units wide, round the origin, touching the floor.
- **`BOX_MIN`, `BOX_MAX`**: a box that holds every shape. Nothing outside it is drawn. Keep it tight: rays that miss it cost nothing.
- **`shapes(p)`**: call `add(distance, id)` for each solid and `addGlass(distance, id)` for clear or stained glass. A distance is negative inside the shape. Glass may overlap a solid: a bar half sunk in a sheet is fine.
- **`material(id, p, n)`**: what each id is made of. `p` and `n` let one shape carry two materials, or fine marks cut into its surface (see the measuring marks and the drawing grid in `web.glsl`). Marks made here cost almost nothing; the same marks as shapes cost a lot.
- **`camera()`**: `look(from, at, lens)`. Lens 2 is wide, 2.7 is a calm product shot, 5 is flat. Every piece needs its own angle (table in spec 0021.1).

### Shapes

All in `lib/shapes.glsl`. A flat outline ends in `2` and takes a `vec2`; give it thickness with `extrude(outline, z, halfThickness, bevel)`.

`rect2` `ring2` `segment2` `hexagon2` `triangle2` `cutRect2` (the brand's cut corner) · `box` `cylinder` `capsule` `torus` `extrude` `chamferMax` · `rot(angle)` to turn a pair of coordinates.

Sizes are always half sizes. `min(a, b)` joins, `max(a, b)` keeps the overlap, `max(a, -b)` cuts.

**The V**: `vFacet2` (four flat facets), `foldedV` (cut metal, each facet at its own slope), `eyeRing2`, `eyePupil2`, `aboveV2`. They carry the logo's true corners and a test compares them with the site's geometry. Never mirror it or move a corner. It appears only where spec 0021 AC-3 allows.

### Settings a scene may define at its top

| Name | Default | What |
|---|---|---|
| `POOL` | `vec4(0, 0, 0, 4.)` | Centre and reach of the pool of light on the ground |
| `POOL_GAIN` | `1.` | How bright that pool is in the dark theme |
| `KEY_FROM` | `vec3(.80, .85, .42)` | The key light on screen: (left, up, toward the viewer) |
| `RIM_FROM` | `vec3(-1., .40, -.12)` | The rim light, same way round |
| `KEY_SOFT` | `.10` | How soft shadows are. `.015` is hard sun |
| `WALL_Z` | none | Puts a wall at this z. Also write `bool wallHole(vec2 p)`, true where it is open |
| `WINDOW_LIGHT` | none | Light theme only: colours thrown by a window, instead of shadows |
| `BEAM` | none | Dust in the air, so light shows. Try `.02` to `.04` |
| `BEAM_DUST` | none | Also write `float beamDust(vec3 p)`: how much dust hangs at each point |
| `BEAM_MIN`, `BEAM_MAX` | none | The box the beams cross. Much less grain |
| `FLOOR_CUT` | none | Also write `float floorCut(vec2 xz)`, 0 to 1: lines cut in the floor |
| `SUN_WINDOW` | none | A lit window as the lamp. Also write `vec3 sunThrough(vec2 xy)`, the colour at each point of it, and set `SUN_Z` |

Lamps are placed by what the viewer sees, so the key light comes from the upper left whatever the camera does. Adjust it, but keep it there. A window scene is the exception: its lamp is the sun behind the wall (`seen-emblem.glsl`).

## An emblem's moving light

A piece with `moving: true` is an emblem (spec 0021.1, AC-R12). `art:render` draws two pictures for each theme: the still one, complete by itself, and `<piece>-<theme>-moving`, the same scene drawn with `MOVING` defined, where everything is black except the light that moves. For a `SUN_WINDOW` scene that is its beams and its colours on the floor. Any other scene writes `vec3 gleam(vec3 reflected)`, a lamp only its edges can catch (`built-emblem.glsl`). `--layer=still` or `--layer=moving` draws only one of them.

The export turns black into nothing, keeps it within 40 KB, and lists it as `moving` in the manifest. The page names the file in a custom property, and `art.css` makes it a background only at full motion and only in view, so no other visitor loads it.

The export also makes the two copies the share images use, 1200 by 630, one for each reading direction. The image generator cannot read AVIF. After a new emblem, raise `SHARE_ART_VERSION` in `src/lib/seo/share-art.ts`.

## The worlds

`world` in `art/pieces.mjs` picks the lamps, the ground and the ready made materials. Themes are handled for you; use `#ifdef LIGHT` only where one theme needs another colour (white words on a paper ground, for example).

**Built**, a dark workshop: `INK_ENAMEL` `TEAL_ENAMEL` `TURQUOISE_ENAMEL` `PAPER_ENAMEL` `AMBER_ENAMEL` · `INK_METAL` `TEAL_METAL` `BRASS` (and `warmBrass(colour, rough, warmth, p, n)` for large brass parts: no olive in the dark, no flat orange in the light) · `CLEAR_GLASS`. One amber part, and it is the hero part or sits on it.

**Seen**, a plaster room: `PLASTER` `PLASTER_SMOOTH` · `CORAL_ENAMEL` `AMBER_ENAMEL` `TEAL_ENAMEL` `TURQUOISE_ENAMEL` · `BRASS` · `CLEAR_GLASS` `CORAL_GLASS` `AMBER_GLASS` `TURQUOISE_GLASS` `TEAL_GLASS` · stained panes with `pane(glassTone(0 to 4), brightness)`: they glow as if lit from behind, and colour the light that passes.

**Bench**, a photographer's table for the Custom systems page: things seen from exactly in front, one light from the upper left, all to be cut out. `variant` + 100 is the black twin, + 200 also puts a white board behind, which shows the shadow they throw (`cutWithShadow` in `scripts/art/systems-page.mjs`).

For anything else: `solid(colour, rough, coat)`, `metal(colour, rough)`, `glass(tint)`, `glowing(colour, brightness)`. Take colours from the names in `lib/core.glsl` or `hex(0x1F5C5A)`; stay inside the brand list.

What made `web` look real, and works anywhere:

- **Bevels**. A round edge of .010 to .018 catches a line of light. A sharp edge looks like a drawing.
- **Thickness and layers**. Raise a part .03 to .06 off the one behind it, so it throws a small shadow.
- **Low shine on the hero part**. A coat over .03 on a big flat face mirrors the lamp and washes the colour to grey.
- **The cut edge of glass**: return a rough turquoise `solid` where the normal points along the sheet. A polished edge breaks into black and white bars.
- **Contact**. Sink the object .01 into the floor. A gap leaves a ragged black line.

A few parts of the renderer are off unless a scene asks for them. Each is described at the top of `lib/trace.glsl`:

- `#define FLOATS`: the object hangs free in the air, to be cut out. Draw a black twin too (`variant` + 100 with every material black); `cutOut` in `page-art.mjs` reads from it how solid each pixel is.
- `SOAK`: a liquid inside glass, such as the honey in `honey.glsl`. `GOLD_ON_FLOOR` is the colour its light throws on the ground.
- `LAMP`: a lamp that stands in the scene, such as the one in `garage.glsl`.
- `ORTHO`: no perspective at all, for a thing seen from exactly in front (`machine.glsl`).
- `BEND`: turns the surface a little without a new shape: a crown, a wave, brush lines (`machine.glsl`).
- `NO_FLOOR`, `THROUGH`, `PANE_ONLY_SEEN`: for light that comes through stained glass from the other side, such as `fan-window.glsl`.
- `HIT_GROW`: a smaller number for a scene seen from far off with thin glass in it (`desk.glsl`).

## A thing that takes shape

The shared service page shows its object being made, one stage for each step of the work. Such a piece has a `film` in `pieces.mjs` and a second scene, `art/scenes/stages/<piece>.glsl`. That scene reads one number, `T`: 0 is the empty ground, every whole number a stage that rests, the last one the finished thing. The finished picture keeps its own scene, so work on a film never marks it as out of date.

```bash
npm run art:render -- design --film=1 --theme=dark --scale=0.25 --spp=16   # a draft of all frames, in art/masters/drafts/stages/
npm run art:stages -- design                                               # the film: draws, shrinks, writes public/art/stages/design/
```

`art:stages` takes 15 to 60 minutes for one theme. It keeps every frame in `art/masters/stages/`, so a run that stops goes on where it was. When the scene has changed it draws them all again. At the end it prints what the page needs to know: size, `steps`, the frames that rest, `run` and `box`.

- **`film`**: `themes`, `stages`, `steps` (frames from one stage to the next), `run` (frames of a loop after the last stage, which the scene reads as `RUN`; 0 for none) and `box`, where the finished thing stands.
- **For a look**, add `--frames=f-08,run-2` or `--steps=2` to the draft.
- **Use the camera and the lamps of the finished picture.** `POOL_OVAL` with `POOL_REACH` and `POOL_FULL` lets the ground end as an oval in the page colour, well inside the frame, so no straight edge shows on the page.
- **Work out where things are once**, in a function that `camera()` calls, and keep it in plain global variables. It runs once for each ray, and `shapes()` runs hundreds of times.
- **`BOX_MIN` and `BOX_MAX` may be variables.** Let them hold only what is there at that moment: empty air costs time.
- **Movement** is in `lib/core.glsl`: `part(T, a, b)` is how far a move has come, `soft` starts and ends gently, `fall` drops with a small knock, `spring` goes a little too far and comes back.
- **Nothing pops up and nothing is cut by the frame.** A part comes from high up and small, or grows out of something that is there.
- **Frames are drawn at full size and shrunk.** Drawn small, thin lines break into dashes.
- Look at a sheet of all frames first, then at neighbours side by side, then at the last frame beside `rest`.

## The ground

You do not draw it. The floor and the background are exactly the page colour, plus the pool of light, minus shadows and the soft reflection. The pool also dies away before the border, so the picture has no visible box. The export measures the border and stops if it is more than 3 of 255 away.

`fills` in the log is how much of the board the object takes on its longer side: 70 to 88%. Change the lens to move it.

## Light layers

Some pictures on the Brand identity, the Photography and video and the Social media pages are not finished pictures. Each holds one light of a scene: the dusk, the sun through one group of glass, the film lamp at one place. The page adds them up in the browser, so a visitor can colour the glass or move the lamp and the light stays true.

- **No tone curve.** Light adds up, but a finished picture does not: its tone curve has already bent the bright parts. So a layer is plain light, saved as `pow(light / gain, 1 / 2.2)`, and the page puts the curve on the sum.
- **`gain`** is the light that white stands for. It is chosen so each layer uses the whole range of 8 bits and dark parts do not band. The page multiplies by it to get the real light back, so the number in the page's `pictures.ts` must be the one the layer was made with. `art:film` stops when they differ.
- **WebP only.** The page reads these files as numbers. AVIF smooths away small steps in the dark, and they show once several layers are added.
- **How to make one**: `light: { gain, parts }` on a piece draws it with `studio/light.js`. `parts` are the pictures it saves: `colors` holds the light of three groups of glass in red, green and blue, `milk` the fourth, `base` the room without the sun and `tint` the plain colour of every surface. The rooftop's layers are made from its numbers by `art/film/layers.py`. For lamps that a page colours itself, `three` holds the white light of three groups of them on grey surfaces and `fourth` that of the fourth; `cover` says how solid each pixel is.
- **The first pictures come last.** `npm run art:stills` draws the finished first frame of the brand identity, film and social media pages from these layers, with the page's own code. Run it after a layer, a shader or a page's first state changes, or the picture jumps when it goes live.

## The film

The rooftop and the four shots need work after drawing that is far simpler in Python: blurring a city as a real lens would, adding lamps up, colouring, and sketching a storyboard in pencil. These tools run on our own machine only, never in a build. They need Python 3 with `numpy`, `scipy`, `Pillow` and `numba`. A pencil line comes from numpy's random numbers, so another language would draw other lines. A sketch also changes its strokes a little after a new render of its shot, so look at it again before you ship it.

In this order, and each step only when something before it changed:

```bash
python art/film/surfaces.py        # the stone and the pot's curves
npm run art:render -- city --theme=dark
python art/film/city.py            # the city as each lens softens it
npm run art:render -- rooftop shot --theme=dark
python art/film/layers.py          # the rooftop's light layers, and their gains
python art/film/shots.py           # each shot finished, and before its colour
python art/film/pencil.py          # each shot as a sketch
npm run art:film
```

`layers.py`, `shots.py` and `pencil.py` write to `art/masters/film/`, with the hash of every scene they read, so `art:film` stops when one is out of date.

## The shop

The Social media page shows a tower house at dusk (`house`), one of its windows from near (`close`), and the posts of an invented sweets shop with its letter boxes, a cut open house and a wax seal. Everything but the first two uses `trace-table`, a tracer for a table with soft lamps, and `shop.glsl`, which holds the lamps, the camera and the sweets.

```bash
npm run art:render -- house close --theme=dark
npm run art:render -- shop letterboxes-wide letterboxes-phone stair seal --theme=dark
npm run art:social
```

Four posts hold a pile, made once by letting things fall: almonds out of a scoop, almonds in a pan, dates in a bowl and pastries in a jar. `node art/piles/make.mjs` writes them to `art/masters/data/` and always gives the same piles; add a name (`almonds`, `pan`, `dates`, `jar`) for one of them. All four take a few minutes. After a change there, draw the post again: the hash does not know about it.

`art:social` does more than make files smaller. `social-house.mjs` lets each lit window bloom as in a lens and fades the wall round the near window; `social-things.mjs` finishes the colours of each post and makes the lights of the letter boxes and the floors. The numbers for each picture stand at the top of its part. The still frames and the panes of the page come from these layers, so draw them again after a change to the house or the near window (`scripts/art/social-stills.mjs`).

## When a picture is out of date

The manifest keeps a hash of what each picture was drawn from, and a test compares it. In the hash: the scene file without comments and spacing, the picture's size, its exposure, and two numbers from `look` in `art/pieces.mjs` (the shared one and its world's). For a set also its `variant` and `defines`, and for a piece with its own tracer the names of its tracer and textures and its `light`.

The text of `art/studio/lib/` is **not** in it, on purpose: a new helper for one scene must not send sixteen others back to be drawn. The price is that you decide. If your change to the lib is meant to change how finished pieces look (a lamp, a ready made material, the tone curve), raise the number in `look`, and render every piece it marks. If not, leave it. When you are unsure, draft one finished piece before and after and compare. The sample count is not in the hash either: it changes the grain, not the picture.

## Time and size

On the laptop's own graphics chip (Intel UHD 630), for `web`: a half size draft at 32 samples takes about 10 seconds; a master at 64 samples about 70 to 90 seconds, at 256 about 4 minutes. If the log stays on `tile 16`, something is wrong: stop and look, a master should not take an hour. Use 64, 128 or 256 samples: the pattern of rays is only even at those numbers, and it repeats after 256.

Budgets: AVIF 25 KB at 480, 60 KB at 960, 130 KB at 1440; WebP 110 KB at 960. The export lowers the quality step by step to fit, and stops when it cannot. Fine texture over large areas is what costs bytes.

## Pitfalls

- **Names**. GLSL keeps names that start with `gl_`, hold two underscores, or are words like `half`, `input`, `output`, `sample`, `filter`, `common`, `active`, `packed`.
- **No `a ? b : c` between two `Mat` values**. WebGL refuses it; use `if`.
- **Dark notches or missing chips on a surface**: a distance claims more room than there is, so a ray jumps in. Usual causes: a repeated pattern (`round`, `floor`, `fract`) that ignores the copy next door, or `chamferMax` on faces that do not meet at a right angle. Multiply the distance by .7, or take `min` with the gap to the next cell (the cards and words in `web.glsl`).
- **Slow scene**: wrap a detailed part in `if (!skip(box(...)))`, so rays far from it only ask about the box. The box must hold all of it.
- **The chip is reset**: the scene is too heavy. Use `skip`, shorten loops, move marks from shapes to `material()`.
- **Use `art:render`, not a normal browser tab, on Windows**. The default there (Direct3D) needs a minute or more to build a scene and is about thirty times slower to draw it, and after a few resets the whole browser runs without its graphics chip until it is restarted. `art:render` asks for Vulkan, in a browser of its own. `ART_BROWSER` and `ART_ANGLE` change the browser and the driver.
- **In `trace.glsl`, `field()` is called from one place only.** Each extra call copies the whole scene into the program again.
- **Grain that will not clear**: a lamp only reached by luck. Do not make small bright `glowing` parts light the scene; give the part a glow and let the key light do the work.
