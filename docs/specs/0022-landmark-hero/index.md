# 0022. The landmark hero: a digital Yemen and a digital Saudi Arabia around the V

**Date**: 2026-12-24
**Status**: In Progress

## Summary

The home page opens on a small living world built from digital blocks. The V stands in the middle with the logo's eye as the rising sun, and famous places stand around it: six from Yemen on `/ar` and `/en`, six from Saudi Arabia on `/sa` and `/sa-en`. On a strong device the world moves, follows the mouse and answers a click. Everyone else gets a still picture of the same world. The owner played with the prototype, approved it and asked for the Saudi world.

It replaces the V moment of [spec 0012](../0012-3d-v-hero.md).

**Approved prototype**: a working page the owner played with on 2026-12-24. The build ported it to typed code in `src/components/hero/landmarks/`, which is now the reference; the prototype files are not kept in the repo.

## Rationale

See [rationale.md](rationale.md).

## Requirements

**User stories**:
- As a visitor in Yemen or Saudi Arabia, I want to see places I know, so the company feels close to me.
- As a visitor with a mouse or a finger, I want the scene to answer me, so I see what this studio can build.
- As a visitor on a weak phone, a slow line or with reduced motion, I want a fast page and a beautiful picture.

**Acceptance criteria**:
- **AC-1 Worlds.** The `ye` market shows Old Sana'a, Shibam, Dar al-Hajar, Marib, Sira in Aden and Socotra. The `sa` market shows Riyadh, Diriyah, Hegra in AlUla, Historic Jeddah, Rijal Almaa in Asir and the palms of Al-Ahsa. Both have the V, never mirrored, true to `vCorners`.
- **AC-2 Still first.** The server HTML has the finished picture, the headline and the buttons, and no canvas. The picture is right for the market, the theme, the reading direction and the screen shape. Only the matching file downloads. It works with JavaScript off.
- **AC-3 Live only at `full`.** At `light` and `still` no scene code downloads and no canvas exists. At `full` the scene loads on idle after load as its own chunk, and starts on the same frame the picture shows, so nothing jumps.
- **AC-4 Pointer.** With a mouse the eye follows, the ground near the pointer lights and rises, windows near it switch on, and the camera drifts a little. A landmark under the pointer glows and shows its name and place in the page language.
- **AC-5 Click and tap.** Each landmark has its reaction from the table below. The V opens its wings and blinks. The ground sends out a wave of light. Dragging sideways turns the view at most 0.5 rad and it returns. A vertical swipe on a phone always scrolls the page.
- **AC-6 Nothing breaks apart.** No reaction may look like damage: no bursting, falling, burning or shaking of a place. No holy site is ever shown.
- **AC-7 Scroll.** At `full` on screens 1024px and wider, scrolling travels into the eye, which opens onto the hero film when the dashboard has one, else onto the page surface. Elsewhere the page scrolls normally. The scroll track's height is set by CSS from `html[data-motion]` before the first paint, so there is no layout shift.
- **AC-8 Keyboard and pause.** The canvas is `aria-hidden`. At `full` the six landmarks are also real buttons, after the hero's own buttons in the tab order, hidden until focused, each showing its label and doing the same reaction. A visible pause button stops all movement on its own (WCAG 2.2.2).
- **AC-9 Themes.** Dark is dawn, light is morning. Changing the theme fades the live world from one to the other without a reload.
- **AC-10 Speed.** On this machine's built in graphics (Intel UHD 630) at 1440 by 810 the scene holds a median frame of 17 ms or less at a drawing scale of 0.75 or more. It lowers its own scale when frames run long, never below 0.5, and hands back to the still picture if it stays slow at 0.5. It stops off screen and in a hidden tab.
- **AC-11 Weight.** The scene chunk is under 20 KB compressed, the whole `full` layer stays under spec 0005's 80 KB, and no package is added. Each picture is at most 140 KB for wide screens and 90 KB for phones.
- **AC-12 Failure.** No WebGL2, a shader error, a lost context or a slow device leaves the still picture, silently. Leaving frees the graphics memory.
- **AC-13 Honesty.** Labels name the place only. Nothing says or hints at an office, a client or a project there.
- **AC-14 Readable text.** The headline, line, buttons and numbers meet 4.5 to 1 against what is behind them, in both themes, at 360, 768, 1280 and 1920 wide, and no landmark sits under the headline on wide screens.

## Decision

**Chosen option**: a live scene of blocks in hand written WebGL2, with stills drawn from the same code.

**Implementation skills**: `vercel-react-best-practices` (`.agents/skills/vercel-react-best-practices/`), `vitest` (`.agents/skills/vitest/`)

## Feature design

**Reactions** (2.4 s, starts and ends at rest):

| World | Place | Click |
|---|---|---|
| ye | sanaa, shibam | Floors lift and settle in a wave, lights climb |
| ye | hajar | The palace rises off its rock and turns once |
| ye | marib | Columns rise in turn like keys, the broken one finishes in light |
| ye | aden | Waves run out over the sea, light climbs the fort |
| ye | socotra | The trees sway |
| sa | riyadh | The towers grow taller, offices light up |
| sa | diriyah, asir | Floors lift and settle in a wave, lights climb |
| sa | alula | The carved front steps out of the rock |
| sa | jeddah | The fountain shoots up, waves run out |
| sa | ahsa | The palms sway |

**First moment**: when the live scene takes over, the wings open and close once and one wave of light crosses the land. Nothing else plays by itself except the slow idle light, the water and the eye. The prototype's automatic demo is not built.

**Value sourcing**:

| Value | Source |
|---|---|
| Which world | `countryForMarket(editions[edition].market)?.code`: `SA` is `saudi`, anything else is `yemen` |
| Which side the V sits on | The locale's direction: the camera's `shift` is `0.36` for LTR and `-0.32` for RTL. Under 1.15 wide to tall it is centred |
| Theme | `html[data-theme]`, watched for changes |
| Colours | The numbers in the shader, art values like spec 0021's pictures. A test holds the V, eye and ring hues to the brand tokens |
| Labels | `ui.landmarks` in the dictionary, both languages, from the prototype's `T` table |
| Headline, line, buttons, numbers | As today, from the dashboard through `HomeBody` |
| Hero film | `settings.heroClip`, as today |
| Still pictures | Drawn by the scene code in the hidden Chrome that `art:render` already uses, by hand, then committed |

**Files**: `src/components/hero/landmarks/`: `world.ts`, `world-yemen.ts`, `world-saudi.ts` (pure, tested), `shaders.ts`, `scene.ts`, `math.ts`, `pick.ts` (pure, tested), `landmark-hero.tsx` (server), `landmark-canvas.tsx` (client). Pictures in `public/art/hero/<world>-<theme>-<ltr|rtl|phone>.webp`, 2 by 2 by 3 = 12 files. `v3d/geometry.ts` stays, the logo uses it. `v3d/{scene,moment,math}.ts`, `v-hero*.tsx` and `v-mark.tsx` go once nothing imports them.

**Invariants**: the picture and frame zero of the scene are the same view. The scene never writes React state per frame. World data is built from a fixed seed, so it is always the same.

**Critical test scenarios**: each world has six places with labels in both languages (**AC-1**, **AC-4**); every piece returns to rest at the end of a reaction (**AC-5**, **AC-6**); picking finds each place from its own screen position in LTR, RTL and phone (**AC-5**); the server HTML of all four editions has the right picture and no canvas (**AC-2**, **AC-3**); chunk and picture weights (**AC-11**).

## Build plan

1. Port the model, maths and picking to typed pure modules with tests: **AC-1**, **AC-5**, **AC-6**
2. Port the drawing, make it faster, add hand over, governor and clean up: **AC-3**, **AC-9**, **AC-10**, **AC-12**
3. Script the twelve still pictures and export them: **AC-2**, **AC-11**
4. Server hero and client island with pointer, touch, labels, keyboard and pause: **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-8**, **AC-13**
5. Put it on the home page and the design preview, with the scroll into the eye: **AC-7**, **AC-14**
6. Remove the old V moment, update spec 0012's status, `design.md` and the scope: **AC-11**

## Checking

Vitest, lint, typecheck and build. Then the built in browser on a production build: four editions, both themes, 360, 768, 1280 and 1920 wide, `full`, `light` and `still`. No Playwright (owner's rule); `e2e/v-hero.spec.ts` is updated in text and reported as not run.

**Checked on 2026-12-25** (production build, hidden Chrome, Intel UHD 630): median frame 16.7 ms at scale 1.0 on all four home pages at 1440 by 810; scene chunk 19.3 KB compressed; layout shift under 0.001; the headline is the largest paint. Seen: both worlds, both themes, 360 to 1920 wide, the three motion levels, JavaScript off, pause, keyboard, click, drag, the way into the eye with and without a film. Not checked: a real phone, a shader error, and the Playwright files.

## Consequences

**Good**: the first screen is something no template has, and each market sees its own country. One source draws both the pictures and the live scene.

**Costs**: twelve pictures must be drawn again when the model changes. The scene chunk is about four times the old one. A third country needs its own world; until then it would show Yemen's.

## Follow-up

- Touch on a real phone, by the owner, before launch.
- After any change to the model, the shaders or the camera, run `npm run art:hero` to draw the twelve pictures again. A unit test fails until then.
