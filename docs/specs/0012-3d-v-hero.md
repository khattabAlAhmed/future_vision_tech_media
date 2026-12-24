# 0012. 3D V hero: hand written WebGL2 at the full motion level, the flat V for everyone else

**Date**: 2026-12-05
**Status**: Superseded by [0022](0022-landmark-hero/index.md)
**Authorized by**: the project owner's brief for feature 17 (decisions 1 to 6 below were made before the build)

> **Note (2026-12-18):** the V is now the real logo (feature 33). Its four facets and the eye come from `docs/design/brand/logo.svg` through `src/components/hero/v3d/geometry.ts` (`vCorners`, `vFacets`, `vEye`), not the demo shape this spec first described. The rendering approach here is unchanged. Spec [0019](0019-built-seen-worlds/index.md) reuses the same geometry for the Built blueprint and the door crossings.

## Summary

The hero's one strong first moment: the four facets of the V in the logo fly in from depth and assemble, tilt a little toward a mouse, and open apart as the hero scrolls away, revealing the poster or video behind them. It runs only at the `full` motion level, drawn with a small hand written WebGL2 module (no three.js, no React Three Fiber) that downloads after the page has loaded. Everyone else, and everyone before that chunk arrives, sees the same server rendered poster, the flat V and the hero text.

## Context

Feature 17 asks for a 3D V that forms and opens onto the video, only on capable devices, with a static image for everyone else, and a hero that never blocks the main text. Spec 0005 already decides who counts as capable (the `full` motion level, from the head script) and caps the full layer's JavaScript at 80 KB transferred (AC-11); GSAP, ScrollTrigger, SplitText and Lenis use about 57 KB of that. Spec 0001 listed React Three Fiber for 3D, but three.js alone is larger than the whole 80 KB budget, before R3F and drei. The V is four flat planes, so a scene graph, loaders and a material system buy nothing here.

## Decision

- **No three.js or React Three Fiber.** The V is drawn by a small WebGL2 module in `src/components/hero/v3d/`, with no dependency: one shader program, one vertex buffer, four draws a frame. Its chunk is 10.7 KB raw, 4.8 KB gzipped (5.1 KB as served by `next start`), well under the 12 KB aim. This departs from spec 0001's R3F row for this feature, because of the spec 0005 budget; if a later feature needs real 3D scenes, it reopens that choice with its own budget.
- **Only at `full`, through the existing level.** The client island reads `useLevel()`; it never detects device strength, connection or reduced motion itself. At `full` it fetches the scene with a dynamic `import()` on idle after the window `load` event (`whenIdleAfterLoad`, now shared with `MotionRuntime` and the hero clip in `src/components/motion/when-idle.ts`), or at once on idle when the visitor switches to Full later. At `light` and `still` no 3D byte downloads. If WebGL2 is missing, context creation or the shaders fail, or the brand colors cannot be read, the scene returns nothing and the static V stays, silently. A lost GPU context unmounts the canvas, and the flat V comes back.
- **Server HTML is final and static.** `VHero` (server) renders three layers in one box: the `poster` (passed in, server rendered), the V layer (the flat `VMark` SVG, plus the client canvas), and the hero text (`children`). The canvas is `aria-hidden`, `pointer-events: none`, and fills the V layer, which already exists, so nothing shifts. A canvas is never an LCP candidate, so the h1 or the poster stays the LCP element.
- **One V geometry.** `v3d/geometry.ts` holds the four facets (the shapes `scripts/generate-art.mjs` draws flat) and their brand colors by CSS variable. `VMark` draws them as an SVG on the server; the 3D moment flies the same polygons into the same place. The V's half width is 0.36 of the layer's shorter side in both (`min(72cqw, 72cqh)` in CSS, `markScale` in the camera), so the 3D V lands on the flat one. When the first 3D frame is on screen the canvas sets `data-v3d="live"`, and the flat V fades out after 900 ms (the facets have mostly landed by then); when the canvas goes, it fades back at once.
- **Colors stay in `globals.css`.** The scene reads `--color-turquoise-400`, `--color-teal-700`, `--color-ink-800`, `--color-paper-50` and `--color-amber-400` through `getComputedStyle`, so no hex value lives in a component.
- **The moment.** Four facets, each starting far back (z between -7 and -10), off to its side and turned, fly to a resting fold (each wing turned 0.22 rad about the center line) over 1.3 s each with a 0.09 s stagger (1.57 s in all), on the `ease.out` motion token. Lit from the top left front: a soft diffuse term from turquoise to teal, a narrow highlight that slides as the V tilts, and an amber rim along the outer edge of the left wing. With a fine pointer (`(hover: hover) and (pointer: fine)`, mouse or pen events only), the V tilts toward the pointer by at most 0.16 rad about x and 0.24 rad about y, damped. As the hero scrolls out of the top of the viewport, each wing moves out to its own side and toward the camera, the V scales up to 1.45 times, and the facets fade out between 45% and 95% of the hero's height.
- **Cost control.** Frames are drawn on demand: only while the facets fly, the tilt catches up, or the page scrolls. Rendering stops when the canvas is offscreen (IntersectionObserver) or the tab is hidden, and the moment's clock only runs on screen, so it never plays out unseen. Device pixel ratio is capped at 2. On unmount every listener and observer is removed, the buffer, vertex array and program are deleted, and the context is released with `WEBGL_lose_context`.
- **Never mirrored.** The V is a logo: it is centered with a grid (no inline offsets), the SVG and the canvas ignore `dir`, and the pointer tilt and the opening use physical x. The amber rim sits on the left wing in both directions.

## Acceptance criteria

- **AC-1**: At `full`, after load and idle, the canvas draws the 3D V and sets `data-v3d="live"`; the four facets assemble from depth in 1.2 to 1.6 s on the `ease.out` token, with turquoise to teal lighting and an amber rim on one facet.
- **AC-2**: At `light` and `still` (including reduced motion on Auto) no canvas renders and no 3D code downloads; the poster, the flat V and the text show as the server sent them.
- **AC-3**: The server HTML of every page using `VHero` holds the poster, the flat V and the hero text, and no canvas. The hero text never waits for the 3D chunk.
- **AC-4**: The canvas fills the existing V layer (no layout shift), is `aria-hidden` and `pointer-events: none`, and never becomes the LCP element.
- **AC-5**: With a fine pointer the V tilts toward it (at most 0.16 and 0.24 rad); touch never tilts it. As the hero scrolls out, the facets open apart, scale up and fade, revealing the poster behind.
- **AC-6**: Leaving `full` mid page (the motion switch) removes the canvas, frees the GPU resources and brings the flat V back. Rendering pauses offscreen and on a hidden tab; device pixel ratio is capped at 2.
- **AC-7**: The 3D chunk is a separate dynamic `import()` chunk under 12 KB gzipped, loaded only at `full`, and the full layer stays under spec 0005's 80 KB budget with it.
- **AC-8**: No WebGL2, a failed context, failed shaders or a lost context leave the static version on screen with no message to the visitor.
- **AC-9**: The V is never mirrored in RTL; the hero passes axe (WCAG 2.2 A and AA) at `full` and `light` in `/ar` and `/en`.
- **AC-10**: The design preview page shows `VHero` in a Hero section, in both languages.

## Component API

`VHero({ poster, className, markClassName, children })` in `src/components/hero/v-hero.tsx` (server):

- `poster`: a server rendered ReactNode filling the hero (a `SanityImage`, an `AmbientVideo`, or a decorative box). Direct children get `size-full object-cover`. It should not carry its own V: `VHero` draws it.
- `className`: sizes and lays out the box (height, flex or grid, border).
- `markClassName`: places the V layer inside the box (it fills the box by default), so the V can sit beside or above the text; the V centers in that layer and sizes to its shorter side. Added with the home page (spec 0015).
- `children`: the hero text, painted above the V. On a page, this holds the page's h1. Give the text its own scrim if it sits over the V. The text layer lets pointer events through to the poster (a clip's pause control); the text opts back in with `pointer-events-auto`.

## Code area

`src/components/hero/v-hero.tsx`, `v-mark.tsx`, `v-hero-canvas.tsx` (the client island), `src/components/hero/v3d/` (`geometry.ts`, `math.ts`, `moment.ts` pure and unit tested; `scene.ts` the WebGL side), `src/components/motion/when-idle.ts`, the design preview page (`src/app/(site)/[edition]/(pages)/design/`), `e2e/v-hero.spec.ts`.
