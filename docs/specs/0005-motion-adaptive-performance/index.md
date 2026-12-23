# 0005. Motion in three levels, chosen on the visitor's device, on prebuilt pages

**Date**: 2026-10-19
**Status**: Accepted

## Summary

Every visitor gets one of three motion levels: **full** (smooth scroll, GSAP scroll moments, and later 3D), **light** (small CSS motion and a page crossfade, no motion JavaScript), or **still** (nothing moves). A tiny script in the page head picks the level before the first paint, from the reduced motion setting, data saver, connection speed and device strength. Visitors can also pick Auto, Light or Full themselves with a small switch. Pages stay prebuilt and the same for everyone; every page starts light, and the heavy layer downloads only on full, after the page has loaded. Later features (media delivery, the 3D hero) read this same level and never detect anything on their own.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:
- As a visitor in Yemen on a weak phone or a paid data plan, I want the site to stay fast and light without me doing anything, so I can read about the company without waiting or paying for animation.
- As a visitor on a strong device, I want the smooth, crafted motion the brand promises (the Locomotive feel in `prd.md`), so the site itself proves the studio's quality.
- As a visitor who set reduced motion on my device, I want nothing to move, unless I choose otherwise on the site.
- As any visitor, I want to choose the light or full version myself, so a wrong guess about my device or connection is easy to undo.
- As a developer building later features (media delivery, the 3D hero, the home page), I want one motion level to read and a small set of ready motion pieces, so no feature invents its own detection or animation setup.

**Acceptance criteria**:
- **AC-1**: The server HTML never carries `data-motion` (React never renders the attribute, so no later render can reset it); CSS treats `html:not([data-motion])` as `light`. A blocking inline script in `<head>` (its text at most 1.5 KB, checked by a Vitest size test) sets `data-motion` to `full`, `light` or `still` and adds `data-motion-ready` before the first paint. Only that script and `MotionRuntime` ever write these attributes. Nothing on the server reads the visitor's choice or signals, so every page keeps its current prerender behavior (no new dynamic route in `next build` output).
- **AC-2**: With the choice on Auto, the level resolves as follows: if `prefers-reduced-motion: reduce` matches, then `still`; otherwise if any weak signal is true, then `light`; otherwise `full`. The weak signals are `navigator.connection.saveData === true`, `navigator.connection.effectiveType` in `slow-2g`, `2g`, `3g`, `navigator.connection.downlink` greater than 0 and below 1.5, `navigator.deviceMemory <= 4`, and `navigator.hardwareConcurrency <= 4`. A signal the browser does not report counts as not weak, and a `downlink` of 0 or missing counts as not weak (Chromium often reports 0 before it has an estimate).
- **AC-3**: A motion switch with three options (Auto, Light, Full) appears on the home placeholder and on the design preview page in all four editions, with labels in the page's language. It is a keyboard operable radio group with an accessible name. The choice is saved in the `fv_motion` cookie (`light` or `full`, one year, `Path=/`, `SameSite=Lax`, plus `Secure` only when `location.protocol` is `https:`); choosing Auto deletes the cookie. While on Auto, the switch shows which level Auto picked right now (for example "Auto, light now"). The server renders the group with Auto selected and visually hidden (`visibility: hidden`, space reserved, so no layout shift); after mount it shows the real choice, so it never flickers from Auto to the saved value. Changing the choice keeps focus on the radio, and the "Auto, X now" text sits in a polite live region. When reduced motion is on and Full is selected, a short note under the group says motion will play.
- **AC-4**: An explicit choice beats the signals: Full gives `full` even when reduced motion is on, Light gives `light`, except that Light with reduced motion on gives `still` (choosing the lighter version never adds motion the device asked to remove). The switch applies at once, with no reload: going up to `full` loads the full layer; going down from `full` destroys Lenis, kills every ScrollTrigger, reverts every SplitText split (and removes its font load and resize re-split listeners), unpins every pinned section and clears GSAP inline styles, leaving the page exactly as the server rendered it. Teardown keeps the visitor's place: the first element in the viewport is recorded before teardown and scrolled back to (instantly) after, so its top moves by at most 4 px.
- **AC-5**: At `still`, no transition, animation, view transition, smooth scroll, reveal or pointer effect runs, and every element is shown in its final state (`[data-reveal]` gets `animation: none`, so it sits at `opacity: 1` and no transform). The page wrapper renders `<ViewTransition>` with `default="none"` at `still`, so the browser takes no page snapshots at all. The rules from spec 0004 AC-12 now key on `html[data-motion="still"]`. When JavaScript is off (no `data-motion-ready`), the `prefers-reduced-motion: reduce` media query still removes all motion, including the CSS reveal.
- **AC-6**: At `light`, only these run: the hover, focus and overlay transitions from spec 0004; CSS scroll reveals on `[data-reveal]` elements through scroll driven animations (`animation-timeline: view()`, `animation-range: entry 0% entry 60%`), only inside `@supports (animation-timeline: view())` (browsers without it show the content at once, with no reveal); and the page crossfade through React `<ViewTransition>`. No request loads GSAP, Lenis or any part of the full layer.
- **AC-7**: At `full`, the full layer is fetched with a dynamic `import()` inside `requestIdleCallback` after the window `load` event (at once inside `requestIdleCallback` when `document.readyState` is already `complete`, as on a later switch to Full; a 2 second `setTimeout` where `requestIdleCallback` is missing), and only at `full`. It adds: Lenis smooth scroll, only when `(hover: hover) and (pointer: fine)` matches (touch keeps native scroll); `Reveal` (GSAP ScrollTrigger staggered entry; at `full` the CSS reveal is switched off with `html[data-motion="full"] [data-reveal-js] { animation: none }`, so GSAP alone owns the element); `SplitHeadline` (GSAP SplitText, split by words only, never by letters); `PinSection` (while pinned, it moves a horizontal track of its children along the inline axis, mirrored in RTL); and the pointer details `Magnetic` and `MediaCursor` (only under `(hover: hover) and (pointer: fine)`). The page transition becomes the crossfade plus a short slide: only `::view-transition-new(.fv-page)` slides, by `calc(var(--motion-travel-page) * var(--motion-dir))` on the x axis to 0, where `--motion-dir` is `1` under `[dir="ltr"]` and `-1` under `[dir="rtl"]` (so the new page arrives from the inline end side); the old page only fades.
- **AC-8**: Motion never hides or breaks content: the main text of every page is in the HTML without JavaScript at every level; nothing painted inside the viewport before the full layer activates is hidden and animated again when it arrives (an element counts as painted when its bounding box intersects the viewport at the moment of activation); the hero and the page's LCP element (the largest element painted first) never carry `data-reveal` or `SplitHeadline` on first load; reveals animate only `opacity` and `transform`; if the full layer fails to load, `MotionRuntime` sets `data-motion` back to `light` (and the switch text follows), the error is logged with `console.error`, and the visitor sees no message.
- **AC-9**: Accessibility holds at every level: the skip link and in page anchor links move focus to their target (Lenis does not take over anchor clicks; after a native jump, on `hashchange` and on `focusin` scrolls, the full layer calls `lenis.scrollTo(target, { immediate: true })` so Lenis never snaps back); with focus on `<body>`, Space, Page Down, the arrow keys, Home and End change `window.scrollY` under Lenis (checked with `expect.poll` once the scroll settles); Lenis stops while a `Dialog` or sheet is open and starts again when it closes (React Aria owns the `<html>` overflow; Lenis only follows it), after which wheel scrolling works and `<html>` keeps no leftover inline style; a split headline keeps its full text as its accessible name; `Magnetic` and `MediaCursor` are decorative (`aria-hidden`), and the native cursor stays visible; axe reports zero violations on the home placeholder and the design preview page at each level.
- **AC-10**: While on Auto, the level is resolved again, reading the signals and the cookie fresh (never cached), on every client navigation that changes the pathname (a change to only the hash or query does not count), and on a `pageshow` with `persisted` true (a back or forward cache restore). The new level applies to the new page, never in the middle of the current one. Signals never change an explicit choice.
- **AC-11**: Motion keeps mobile Core Web Vitals in "good": on a production build, Chromium with a 412px mobile viewport, 4x CPU slowdown and slow 4G network emulation (Chrome DevTools Protocol), the home placeholder in `/ar` and `/en`, at each of the three levels (forced by the cookie or the reduced motion emulation), measures LCP at most 2500 ms, CLS at most 0.1 and the interaction delay of a tap on the motion switch at most 200 ms, each the median of 5 runs. Method: the browser cache is disabled; network and CPU emulation are set on the page's CDP session before navigation; LCP and CLS come from the `web-vitals` IIFE build (`node_modules/web-vitals/dist/web-vitals.iife.js`, injected with `addInitScript`, never a CDN) with `reportAllChanges`; the tap's delay is the longest `duration` of a `PerformanceObserver` `event` entry (`durationThreshold: 16`) for that tap; `full` and `light` are forced with `context.addCookies` on the test host, `still` with `emulateMedia({ reducedMotion: "reduce" })`. The full layer's JavaScript (script resources whose `startTime` is after the `fv-motion-load` mark) weighs at most 80 KB of `transferSize` as served (brotli on Vercel and `next start`).
- **AC-12**: One level for every feature: client code reads it through `useMotionLevel()` (`{ level, choice, setChoice }`) and CSS reads it through the Tailwind variants `motion-full:`, `motion-light:`, `motion-still:` (and the `data-motion` attribute). The variants are `@custom-variant motion-full (&:where(html[data-motion="full"] *))`, the same for `light` with `html:not([data-motion]) *, html[data-motion="light"] *`, and for `still`; the `still` rules come last in the cascade so they win without `!important`. Tailwind's built in `motion-safe:` and `motion-reduce:` variants are rejected by `npm run lint` in `.tsx` files (an extension of the existing physical left and right class rule in `eslint.config.mjs`, matching string literals and template parts), because they ignore the visitor's choice.
- **AC-13**: Motion values are defined once: durations, easings, stagger and travel distances live in `src/lib/motion/tokens.ts` and are mirrored as CSS variables in `globals.css` (names and units in the Motion tokens table), and a Vitest test that reads `globals.css` with a regular expression fails if the two differ. `design.md` gains a Motion section (levels, signals, switch, pieces, tokens, rules), and the design preview page gains a motion section that shows every piece, the switch and the current level.
- **AC-14**: Motion follows the reading direction: the page transition slide, `Reveal` travel on the inline axis and `PinSection` horizontal scrub mirror in RTL; `SplitHeadline` keeps Arabic letters joined (word splits only) and leaves any heading that contains an inline element (a link, `em`, `bdi` or a `lang` change) unsplit and unanimated. Checked in `/ar` and `/en`.

## Decision

**Chosen option**: Option 1: Three levels resolved in the browser on prebuilt pages, light first.

The server always sends the light page; a tiny head script picks `full`, `light` or `still` before the first paint from the visitor's choice and device signals, and only `full` downloads GSAP and Lenis, on idle after load.

**Implementation skills**: `gsap-core`, `gsap-scrolltrigger`, `gsap-performance` (`greensock/gsap-skills`, `.agents/skills/gsap-core/`, `.agents/skills/gsap-scrolltrigger/`, `.agents/skills/gsap-performance/`) · `gsap-react` (`greensock/gsap-skills`, `.agents/skills/gsap-react/`, for the `gsap.context()` cleanup pattern only; see the lazy boundary below) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `vercel-react-view-transitions` (`vercel-labs/agent-skills`, to install first, see Follow-up) · `react-aria-components` (`grahamcrackers/skills`, `.claude/skills/react-aria-components/`, the switch) · `playwright-best-practices` (`currents-dev/playwright-best-practices-skill`, `.agents/skills/playwright-best-practices/`, the Web Vitals and emulation checks) · `vitest` (`antfu/skills`, `.agents/skills/vitest/`) · `build-awwwards-quality-sites` (user skills folder `~/.claude/skills/`, motion art direction)

**Calls made in the design** (pick, one line why, runner up):
- **Head script source**: the inline script is built from the same pure `resolveLevel` and `readChoice` functions the client store uses (`String(readChoice)` and `String(resolveLevel)`, each self contained with no outside references, wrapped in a small caller inside `try`), so the rules exist once. Its text must stay at most 1.5 KB (Vitest checks it); if it grows past that, a small build step minifies it. Runner up: a hand written copy kept in step by a parity test (two copies drift).
- **Head script element**: a plain `<script dangerouslySetInnerHTML>` inside `<head>` in the edition root layout, with `suppressHydrationWarning` on `<html>` (the script adds attributes React did not render). React never renders `data-motion` itself. The script reads nothing dynamic, so it stays in the prerendered shell. Runner up: `next/script` with `beforeInteractive` (same effect, more framework behavior to reason about).
- **Page transition wrapper**: a small client component `PageTransition` reads `useMotionLevel()` and renders `<ViewTransition default={level === "still" ? "none" : "fv-page"}>` around `{children}`; its server snapshot is `light`. Runner up: CSS only `animation: none` at `still` (the browser would still capture snapshots).
- **The lazy boundary**: no module outside `src/components/motion/full/` imports `gsap` or `lenis`, statically or by type, except through `import type`. The pieces call functions the full layer exports (`animateReveal(el, options) => cleanup`) and the full layer uses `gsap.context()` and `ctx.revert()` for cleanup. `@gsap/react` is not installed, because `useGSAP` would pull GSAP into every page's bundle. Runner up: `useGSAP` inside each piece behind `next/dynamic` (duplicates setup across islands, harder to keep out of the light bundle).
- **Lenis wiring**: one Lenis instance on the window, driven by `gsap.ticker` (`lenis.raf(time * 1000)`, `gsap.ticker.lagSmoothing(0)`), `lenis.on("scroll", ScrollTrigger.update)`, `anchors: false` so native anchor jumps and focus moves keep working, followed by `lenis.scrollTo(target, { immediate: true })` on `hashchange` and focus driven scrolls. React Aria owns the `<html>` overflow during overlays; the full layer watches the `style` attribute of `<html>` with a `MutationObserver` and calls `lenis.stop()` when overflow becomes `hidden` and `lenis.start()` when it clears. Lenis's own `autoToggle` is not relied on. Runner up: Lenis's own `requestAnimationFrame` loop (two clocks, ScrollTrigger drifts).
- **Piece defaults**: `Magnetic` `strength` is a 0 to 1 share of the pointer offset, default 0.3, capped at 8 px of pull, returning with `ease.inOut`. `MediaCursor` is a pill label (the `small` text size, `ink-950` on `turquoise`) placed 16 px toward the inline end and 16 px down from the pointer, fading in over `duration.fast`. `SplitHeadline` takes a ref to the rendered heading element (`Heading` forwards its ref) and splits that node in place with SplitText's `aria: "auto"`. Runner up: free values per call site (they drift).
- **Switch control** (changed 2026-12-23): native radio inputs in a `role="radiogroup"`, styled as a segmented control with the spec 0004 tokens. It was a React Aria `RadioGroup`, whose press handling cost a slow phone too much of the 200 ms a tap may take (AC-11). Arrow keys are handled in the component so left and right follow the reading direction.
- **Page transition**: one `<ViewTransition>` (through `PageTransition`, above) around `{children}` in the edition layout; the crossfade and the full level slide are CSS on `::view-transition-old(.fv-page)` and `::view-transition-new(.fv-page)`, keyed on `html[data-motion]`. Runner up: per link `transitionTypes` (needs the navigation from feature 10 first).
- **Weak signal thresholds**: 4 GB memory, 4 cores, 1.5 Mbps, 3G. They catch the cheap and older Android phones common in Yemen while leaving current mid range phones on full. Runner up: 2 GB and 2 cores (lets more weak phones download the full layer).
- **Bundle budget**: 80 KB compressed for the full layer (GSAP core, ScrollTrigger, SplitText and Lenis are about 55 KB together, leaving room for the piece code). Runner up: no budget (it only grows).

## Feature design

**Data model sketch**: none. Nothing is stored in Sanity or Neon. The only persisted value is the visitor's `fv_motion` cookie:

| Name | Values | Lifetime | Written by | Read by |
|---|---|---|---|---|
| `fv_motion` | `light` · `full` (absent means Auto) | 1 year, `Path=/`, `SameSite=Lax`, `Secure` | `MotionSwitch` (client) | head script and `MotionRuntime` (client only; never the server) |

**State transitions** (the resolved level, per page view):

| Choice | Reduced motion on | Reduced motion off, a weak signal | Reduced motion off, no weak signal |
|---|---|---|---|
| Auto (no cookie) | `still` | `light` | `full` |
| Light | `still` | `light` | `light` |
| Full | `full` | `full` | `full` |

Moves between levels: `light` → `full` loads the full layer and starts the pieces; `full` → `light` or `still` tears everything down (AC-4); `light` ↔ `still` is attribute only (CSS). Auto is resolved again on each pathname change (AC-10); an explicit choice applies at once (AC-4).

**API surface** (no HTTP endpoints; the module and component surface):

| Name | Kind | Key inputs | Key outputs | Where | Key errors |
|---|---|---|---|---|---|
| `resolveLevel(input)` | pure function | `choice: "auto" \| "light" \| "full"`, `reducedMotion: boolean`, `saveData?`, `effectiveType?`, `downlink?`, `deviceMemory?`, `hardwareConcurrency?` | `"full" \| "light" \| "still"` | `src/lib/motion/level.ts` | none (missing signal counts as not weak) |
| `readChoice(cookieString)` | pure function | `document.cookie` string | `"auto" \| "light" \| "full"` | `src/lib/motion/level.ts` | unknown value gives `"auto"` |
| `motionHeadScript` | string constant | none | inline script text (at most 1.5 KB) | `src/lib/motion/head-script.ts` | script wraps in `try`; on any throw it sets `data-motion="light"` and still sets `data-motion-ready` |
| `MotionRuntime` | client component, once in the edition layout | none | the motion store, pathname watch, full layer loading | `src/components/motion/motion-runtime.tsx` | full layer import fails: stay `light`, `console.error` |
| `useMotionLevel()` | client hook (`useSyncExternalStore`) | none | `{ level, choice, setChoice(choice) }` | `src/components/motion/use-motion-level.ts` | used outside `MotionRuntime`: returns `level` read from `data-motion`, `setChoice` writes the cookie and the attribute |
| `PageTransition` | client component, once in the edition layout | `children` | `<ViewTransition default="none" \| "fv-page">` by level | `src/components/motion/page-transition.tsx` | none |
| `MotionSwitch` | client component | `labels` (from the dictionary) | radio group, cookie write | `src/components/motion/motion-switch.tsx` | none |
| `Reveal` | client component | `children`, `as?`, `stagger?: boolean` | `data-reveal` wrapper; GSAP entry at `full` | `src/components/motion/reveal.tsx` | none |
| `SplitHeadline` | client component | `children` (a `Heading`), `as?` | word split entry at `full` | `src/components/motion/split-headline.tsx` | none |
| `PinSection` | client component | `children`, `length?: number` (screens of scroll, default 1.5) | pinned scrub at `full`; plain stacked flow otherwise | `src/components/motion/pin-section.tsx` | none |
| `Magnetic` | client component | `children` (one `Button` or link), `strength?` | small pull toward the pointer at `full` with a fine pointer | `src/components/motion/magnetic.tsx` | none |
| `MediaCursor` | client component | `label` (from the dictionary), `children` (a `MediaFrame`) | a label that follows the pointer over the media, `aria-hidden` | `src/components/motion/media-cursor.tsx` | none |
| full layer | lazy module | none | `startFull()`, `stopFull()`, `animateReveal`, `animateSplit`, `pinSection`, `magnetic`, `mediaCursor`, each returning a cleanup | `src/components/motion/full/` | import or setup throws: caught in `MotionRuntime` |
| Tailwind variants | CSS | none | `motion-full:`, `motion-light:`, `motion-still:` | `globals.css` (`@custom-variant ... (&:where([data-motion=full] *))`) | none |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| head script | `reducedMotion` | `matchMedia("(prefers-reduced-motion: reduce)").matches` |
| head script | `saveData`, `effectiveType`, `downlink` | `navigator.connection` (Chromium only; undefined elsewhere) |
| head script | `deviceMemory` | `navigator.deviceMemory` (Chromium only) |
| head script | `hardwareConcurrency` | `navigator.hardwareConcurrency` |
| head script, `MotionRuntime` | `choice` | `fv_motion` cookie through `readChoice` |
| head script, `MotionRuntime` | resolved `level` | `resolveLevel` (this spec, the State transitions table) |
| `MotionSwitch` | option labels, group label | dictionary keys `ui.motion.label`, `ui.motion.auto`, `ui.motion.light`, `ui.motion.full` in `src/lib/i18n/dictionaries/{ar,en}.ts` |
| `MotionSwitch` | "Auto, X now" text | `ui.motion.autoNow(levelName)` (a function, like `proofLine`), with `levelName` from `ui.motion.levelFull`, `ui.motion.levelLight`, `ui.motion.levelStill` picked by `useMotionLevel().level` |
| `MotionSwitch` | reduced motion note under Full | `ui.motion.fullNote`, shown when `matchMedia("(prefers-reduced-motion: reduce)")` matches and the choice is Full |
| `MotionSwitch` | server rendered selection | `auto` (the `useSyncExternalStore` server snapshot); the real choice after mount |
| `PageTransition`, CSS | `--motion-dir` | `1` under `[dir="ltr"]`, `-1` under `[dir="rtl"]` in `globals.css` |
| `MotionRuntime` | first element in view before teardown | the first `main` descendant whose bounding box top is at or below 0, read just before teardown |
| `MotionSwitch` | which level Auto picked | `useMotionLevel().level` |
| `MediaCursor` | its label ("View", "Play") | dictionary keys `ui.motion.cursorView`, `ui.motion.cursorPlay`, picked by the caller |
| every piece | durations, easing, stagger, travel | `src/lib/motion/tokens.ts` (CSS mirror in `globals.css`) |
| pieces, transition slide | direction | `document.documentElement.dir` (set by spec 0003) |
| CWV check | LCP, CLS, INP | `web-vitals` (`onLCP`, `onCLS`, `onINP` with `reportAllChanges`) injected by Playwright |
| CWV check | full layer weight | `performance.getEntriesByType("resource")` script entries after the `fv-motion-load` mark, summed `transferSize` |

**Motion tokens** (starting values, `/develop` may tune them on the preview page; the code and CSS must stay in step per AC-13):

| Token (`tokens.ts`) | CSS variable | Value | Used by |
|---|---|---|---|
| `duration.fast` | `--motion-duration-fast` | `200ms` | existing hover, focus, overlay (spec 0004) |
| `duration.page` | `--motion-duration-page` | `320ms` | page crossfade and slide |
| `duration.reveal` | `--motion-duration-reveal` | `700ms` | `Reveal`, CSS reveal |
| `duration.headline` | `--motion-duration-headline` | `900ms` | `SplitHeadline` |
| `ease.out` | `--motion-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | reveals, page slide |
| `ease.inOut` | `--motion-ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | pin scrub, magnetic return |
| `stagger` | `--motion-stagger` | `60ms` | `Reveal` lists, `SplitHeadline` words |
| `travel.reveal` | `--motion-travel-reveal` | `24px` | `Reveal`, CSS reveal (block axis) |
| `travel.page` | `--motion-travel-page` | `16px` | page slide (inline axis, mirrored in RTL) |
| `lenis.lerp` | none (code only) | `0.1` | Lenis smoothing |

Durations are stored in `tokens.ts` as milliseconds (numbers); GSAP calls divide by 1000. Easing strings are compared after removing spaces.

**Key invariants**:
- The server never reads `fv_motion` or any device signal; HTML is identical for every visitor of the same edition.
- Server HTML has no `data-motion`, which CSS reads as `light`; only the head script or `MotionRuntime` sets it.
- Nothing outside `src/components/motion/full/` imports `gsap` or `lenis` as a value.
- At `light` and `still`, no full layer request is ever made.
- Nothing already painted in the viewport is hidden to be animated in again; a piece whose element is inside the viewport when the full layer first activates stays in its final state.
- Motion animates `opacity` and `transform` only; no animated property changes layout.
- Every piece's server render is its final, readable state; motion is an enhancement on top.
- `still` beats every CSS and JS motion rule, including `::view-transition-*` pseudo elements.
- Leaving `full` restores the exact server rendered DOM and styles (no leftover inline styles, splits or pin spacers) and keeps the visitor's scroll place.
- No JSX ever renders `data-motion` or `data-motion-ready`; the head script and `MotionRuntime` are their only writers.
- The hero and LCP element never carry a reveal on first load.
- If a Content Security Policy is added, the head script is allowed by hash, never by nonce (a nonce would force every page to render per request and drop prerendering).

**Security model**: public, anonymous pages; no personal data. `fv_motion` is a functional preference cookie with no identifier. The head script is static text built at build time (no visitor input is ever written into it), so it adds no injection path. If a Content Security Policy is added later, this script needs its hash or a nonce (Follow-up).

**Configuration required**: none. No environment variables. New dependencies: `gsap` (3.15 or newer, includes ScrollTrigger and SplitText) and `lenis` (1.3 or newer) as dependencies; `web-vitals` (6 or newer) as a dev dependency.

**Critical test scenarios**:
- Happy path, Auto on a strong device: the desktop project loads the home placeholder with no signals forced; `data-motion` is `full` with `data-motion-ready`, the full layer requests start after `load`, scrolling with the wheel is smoothed by Lenis, a below the fold `Reveal` animates in, verifies **AC-1**, **AC-2**, **AC-7**
- Weak device: with `navigator.deviceMemory` set to 2 by an init script, the level is `light`, no request loads the full layer, the CSS reveal runs where supported, verifies **AC-2**, **AC-6**
- Reduced motion: with `reducedMotion: "reduce"` emulated, the level is `still` and computed `animation-duration` and `transition-duration` are `0s` on revealed elements, the switch and a `Dialog`; with JavaScript disabled the same holds, verifies **AC-2**, **AC-5**
- Switch, both ways: on a full page scrolled past a `PinSection`, choose Light: Lenis is gone (`html` has no `lenis` class), no element keeps a GSAP inline `transform`, the split headline's DOM matches the server HTML, the first element in view moved by at most 4 px; choose Full: the full layer loads with no reload; the cookie holds the choice after a reload (no `Secure` flag over http), Auto deletes it; with a saved Full choice, the switch never shows Auto selected after mount, verifies **AC-3**, **AC-4**
- Explicit choice priority: with reduced motion emulated, Full gives `full`, Light gives `still`, verifies **AC-4**
- Full layer fails: the full layer chunk is aborted with `page.route`; `data-motion` goes back to `light`, a console error is logged, the page text is intact, verifies **AC-8**
- Hydration keeps the level: at `full`, after hydration and a client navigation, `data-motion` is still `full` (React never reset it), verifies **AC-1**
- Size: the head script text is at most 1.5 KB, verifies **AC-1**
- No replay: at `full`, the home placeholder headline and stat row (in view at load) never go below `opacity: 1` after the full layer activates, verifies **AC-8**
- Accessibility: the skip link focuses `<main>` at each level; keyboard scroll moves the page under Lenis; Lenis stops while a `Dialog` is open; axe zero violations at each level in all four editions; a split headline's accessible name equals its text, verifies **AC-9**
- Client navigation: on Auto, flip the stubbed signal, navigate, and the new page gets the new level while the old page kept the old one until the navigation; a hash only change keeps the level, verifies **AC-10**
- Still skips snapshots: at `still`, a client navigation creates no view transition (`document.startViewTransition` spied on, never called), verifies **AC-5**
- Web Vitals: production build, Chromium mobile, cache off, CDP 4x CPU and slow 4G, the three levels in `/ar` and `/en`, median of 5 runs: LCP at most 2500 ms, CLS at most 0.1, switch tap event duration at most 200 ms, full layer at most 80 KB transferred; the LCP element has no `data-reveal`, verifies **AC-8**, **AC-11**
- Lint: a fixture `.tsx` using `motion-safe:` fails `npm run lint`, verifies **AC-12**
- Tokens: Vitest compares `tokens.ts` with the CSS variables in `globals.css`; `resolveLevel` table tests cover every row of State transitions; `motionHeadScript` evaluated in a fake `window` gives the same level as `resolveLevel` for the same inputs, verifies **AC-2**, **AC-13**
- Direction: in `/ar`, the page slide and `PinSection` scrub move toward the left; in `/en`, toward the right; Arabic headline words keep their joined letter forms (split element count equals word count), verifies **AC-14**
- Auth/permission: not applicable (public anonymous pages, no protected action).

## Build plan

Tracer Bullet: the first slice runs one thin thread through every layer (head script, CSS levels, runtime, switch, one GSAP piece, the lazy load) on the real home placeholder in all four editions; later slices thicken it.

1. Thin thread. Install `gsap` and `lenis`. Write `src/lib/motion/level.ts` (`resolveLevel`, `readChoice`, the cookie name) with table tests, `src/lib/motion/tokens.ts`, and `src/lib/motion/head-script.ts`. Render the head script in `src/app/(site)/[edition]/layout.tsx` with `suppressHydrationWarning` on `<html>` (no `data-motion` in JSX); add the head script size test, satisfies **AC-1**, **AC-2**
2. Move the spec 0004 reduced motion block in `globals.css` to `html[data-motion="still"]`, plus the no JavaScript fallback (`@media (prefers-reduced-motion: reduce) { html:not([data-motion-ready]) ... }`) that also covers `::view-transition-*`; add the motion CSS variables, the `motion-full`, `motion-light`, `motion-still` custom variants and the CSS reveal for `[data-reveal]` inside `@supports`; add the ESLint rule rejecting `motion-safe:` and `motion-reduce:` in `.tsx`, satisfies **AC-5**, **AC-6**, **AC-12**
3. Add `MotionRuntime` and `useMotionLevel` (the store, cookie writes, the pathname watch for Auto, the idle `load` of the full layer with the `fv-motion-load` mark and the failure fallback); add the full layer entry (`startFull`, `stopFull`, `animateReveal`) and `Reveal`; add `MotionSwitch` with the `ui.motion` dictionary keys in both languages; put the switch and `Reveal` (on the proof line and `StatRow`) on the home placeholder; Playwright checks for levels, the switch both ways, priority, failure and no replay in all four editions, satisfies **AC-3**, **AC-4**, **AC-7**, **AC-8**, **AC-10**, **AC-12**
4. Page transitions: install the `vercel-react-view-transitions` skill, add the `PageTransition` client wrapper around `{children}` (`default="none"` at `still`, `"fv-page"` otherwise), the `--motion-dir` variable, the crossfade (light) and the inline end slide (full, mirrored in RTL) keyed on `data-motion`, satisfies **AC-5**, **AC-6**, **AC-7**, **AC-14**
5. Lenis in the full layer (fine pointer only, `gsap.ticker` driven, `anchors: false` with the immediate `scrollTo` sync, the `MutationObserver` overlay stop and start); Playwright checks for the skip link, keyboard scroll and the `Dialog` at each level, satisfies **AC-7**, **AC-9**
6. `SplitHeadline` (words only; `Heading` forwards its ref; on the home placeholder only for headings below the fold, never the `h1`), `PinSection` (the horizontal track, shown with three demo `Card`s), `Magnetic`, `MediaCursor` with their full layer functions and the piece defaults; teardown with the scroll place kept; the design preview page motion section with every piece, the switch and the current level; axe at each level and the RTL direction checks, satisfies **AC-7**, **AC-9**, **AC-13**, **AC-14**
7. Write the Motion section in `design.md`; add the Vitest token parity test and the head script parity test, satisfies **AC-2**, **AC-13**
8. Add `web-vitals` as a dev dependency and `e2e/motion-vitals.spec.ts`, run only by `test:e2e:prod` on Chromium mobile with CDP throttling, covering the three levels in `/ar` and `/en` and the full layer weight, satisfies **AC-11**

## Consequences

**Positive**:
- Weak phones and paid data plans never download motion JavaScript; the light page is the same prebuilt HTML everyone gets, so caching and refresh on publish (spec 0001) are untouched.
- One level, one hook and three CSS variants: features 8, 16 and 17 read the same answer instead of each guessing.
- Visitors can correct a wrong guess, which matters because Safari and Firefox report almost no signals.
- Page transitions cost no library at all (browser View Transitions through React).

**Negative / tradeoffs**:
- Safari and Firefox report no connection or memory signals, so most iPhone and Firefox visitors land on `full` unless they have 4 cores or fewer; an old iPhone on a slow connection pays for the full layer (after load, on idle) unless the visitor picks Light.
- Many 4 GB Android phones will get `light` even when they could handle more; that is deliberate for the Yemen audience, and the switch lets them opt up.
- A visitor who picks Full overrides their device's reduced motion setting; this is their explicit choice, but it means `still` is no longer guaranteed for every reduced motion user.
- An inline head script is one more thing a future Content Security Policy must allow.
- Leaving `full` mid page must undo everything cleanly; every new full piece has to ship a cleanup that restores the server DOM, and the switch test is what keeps that honest.
- `full` moments only play on elements below the fold at load; the hero's first impression comes from layout and type until feature 17 adds the 3D moment.

**Neutral**:
- The spec 0004 reduced motion CSS now keys on `data-motion`; spec 0004 AC-12's test (reduced motion emulated gives `0s`) still holds, because Auto gives `still`.
- `@gsap/react` is not used; GSAP cleanup goes through `gsap.context()` inside the lazy layer, which differs from the usual `useGSAP` examples.
- React Three Fiber is still not installed; feature 17 adds it, loads it only at `full`, and uses the static image at `light` and `still`.

## Follow-up

- [ ] Install the `vercel-react-view-transitions` skill (`npx skills add vercel-labs/agent-skills --skill vercel-react-view-transitions`) before build step 4, and list it in root `AGENTS.md` `## Agent skills`.
- [ ] `react-aria-components` (`.claude/skills/react-aria-components/`) is used by spec 0004 and this spec but is not listed in root `AGENTS.md` `## Agent skills`; it belongs there (project wide UI primitives).
- [ ] A `src/components/motion/AGENTS.md` should record the lazy boundary, the cleanup rule and the "no replay above the fold" rule for later motion pieces (`/sync` owns that edit).
- [ ] Feature 21 (analytics and consent): list `fv_motion` as a functional cookie, and record the resolved level as an event property so real visitor levels can tune the thresholds.
- [ ] If a Content Security Policy is added (feature 22 or earlier), allow the head script by hash (never a nonce, which would end prerendering).
- [ ] Review the weak signal thresholds once feature 21 reports real visitor levels; Safari reports a capped `hardwareConcurrency`, so its real behavior is only known from field data.
- [ ] Feature 10 (site shell) moves `MotionSwitch` into the footer; feature 17 reads `useMotionLevel()` for the 3D hero; feature 8 reads it for light media.
- [ ] Spec 0004 `design.md` line on reduced motion should point to the new Motion section once it exists.
