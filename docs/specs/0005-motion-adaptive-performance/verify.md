# Verify: motion and adaptive performance · spec 0005 · updated 2026-10-19
_Steps derived from spec 0005 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Run `npm run seed` first. "Strong" means a device with more than 4 GB and more than 4 cores and no slow connection; DevTools can stub `navigator.deviceMemory` and `hardwareConcurrency` with an init script.

## UI / manual
- [x] View the source of `/en`: the `<html>` tag has no `data-motion`; the head holds one inline script that sets it → AC-1
- [x] Load `/en` on a strong desktop with no saved choice: `<html data-motion="full" data-motion-ready>`; after load and idle, one extra script loads (the full layer) → AC-1, AC-2, AC-7
- [x] Load `/en` with `deviceMemory` stubbed to 2: `data-motion="light"`, and no extra script loads after load → AC-2, AC-6
- [x] Repeat with data saver on, with `effectiveType` `3g`, with `downlink` 1.4, and with `hardwareConcurrency` 4: each gives `light`; `downlink` 0 or missing gives `full` → AC-2
- [x] Turn on reduced motion and load `/en`: `data-motion="still"`; the proof line and stats show at full opacity with no animation → AC-2, AC-5
- [x] Turn off JavaScript with reduced motion on: no transition or reveal runs; with reduced motion off and JavaScript off, the page still shows all its text → AC-5, AC-8
- [x] On `/ar`, `/en`, `/sa` and `/sa-en`, the switch shows Auto, Light and Full in the page language, as a radio group named "Motion" / "الحركة"; arrow keys move between options and focus stays on the radio → AC-3
- [x] On Auto, the text under the switch reads "Auto, full now" (or light or still); in Arabic, "تلقائي، كاملة الآن" → AC-3
- [x] Pick Light: the level changes at once with no reload; the `fv_motion` cookie is `light`, `Path=/`, `SameSite=Lax`, about one year, and not `Secure` over http; pick Auto: the cookie is gone → AC-3, AC-4
- [x] With Full saved, reload: the switch never shows Auto selected and never fades from Auto to Full → AC-3
- [x] With reduced motion on, pick Full: the level is `full` and a note under the switch says motion will play; pick Light: the level is `still` → AC-4
- [x] On `/en/design` at full, scroll past the pinned track, then pick Light with the keyboard: Lenis is gone (`html` has no `lenis` class), no pin spacer is left, no element keeps an inline transform, the split headline is plain text again, and the element at the top of the screen moves by at most 4 px; pick Full: motion comes back with no reload → AC-4
- [x] Block the full layer chunk in DevTools and load `/en` at full: the level falls back to `light`, the console shows one error, the page text is intact and no message appears → AC-8
- [x] At full on `/en`, the headline, proof line and stats (in view at load) never fade out and back in → AC-8
- [x] At light, navigate on the client from `/en/design` to `/en`: the page crossfades and no extra script loads → AC-6
- [x] At full, the same navigation: the new page also slides in 16 px from the right in `/en` and from the left in `/ar`; the old page only fades → AC-7, AC-14
- [x] At still, the same navigation: nothing animates and no page image is captured (React may still call `startViewTransition`; the root is unnamed at still; spec deviation recorded below) → AC-5
- [x] On a desktop at full, the wheel scroll is smoothed; on a phone (touch), scrolling stays native → AC-7
- [x] At each level, the skip link moves focus to `<main>`; at full, an anchor jump (`#forms`) stays put, and Space, Page Down, the arrow keys, Home and End all scroll with focus on the body → AC-9
- [x] At full, open the preview dialog: the page cannot scroll and `html` has `lenis-stopped`; close it: wheel scrolling works and `<html>` has no leftover overflow style → AC-9
- [x] At full, the split headline on `/en/design` comes in word by word (7 words; 5 in `/ar`, letters still joined) and keeps its full text as its accessible name; the heading with a link stays whole → AC-9, AC-14
- [x] At full, the pinned track moves left in `/en` and right in `/ar` while you scroll → AC-7, AC-14
- [x] At full with a mouse, the preview's quote button pulls at most 8 px toward the pointer; over the media frame a "View" pill follows the pointer, and the normal cursor stays visible → AC-7, AC-9
- [x] With Auto on and a strong device, flip the stubbed memory to 2, change only the hash: the level stays; navigate to a new path: the new page is `light` → AC-10
- [x] Press Tab through `/en/design` right after load: every control is reached once, nothing is skipped or repeated (regression for the keyed page transition) → AC-9
- [x] At 320 px wide with 200% text, `/en`, `/ar`, `/en/design` and `/ar/design` never scroll sideways, at full too → AC-8, AC-9

## Commands
- [x] `npm test` → all pass, including `level.test.ts` (every State transitions row and threshold), `head-script.test.ts` (at most 1.5 KB, same level as `resolveLevel`, falls back to light), `tokens.test.ts` (CSS mirror) and `motion-lint.test.ts` → AC-1, AC-2, AC-12, AC-13
- [x] `npm run lint` on a `.tsx` file using `motion-safe:` or `motion-reduce:` → fails with the motion message → AC-12
- [x] `npm run test:e2e` → the `motion*.spec.ts` files pass on mobile and desktop, including axe with zero violations at each level on `/ar`, `/en`, `/sa`, `/sa-en` and their design pages → AC-1 to AC-10, AC-14
- [x] `VERCEL_ENV=production npm run build` → every page is static or partial prerender; only the catch all route handler and API routes are dynamic → AC-1
- [x] `npm run test:e2e:prod` → the `vitals` project runs last, alone: LCP at most 2500 ms, CLS at most 0.1, switch tap at most 200 ms (median of 5) at each level in `/ar` and `/en`, and the full layer at most 80 KB transferred (measured 55.7 KB) → AC-8, AC-11

## Value sourcing
- [x] `reducedMotion`: toggle the OS or DevTools reduced motion setting and reload; Auto flips between `still` and the signal based level → AC-2
- [ ] `saveData`, `effectiveType`, `downlink`: stub each in Chromium; in Firefox or Safari (no `navigator.connection`) the level ignores them → AC-2
- [x] `deviceMemory`: stub 4 (light) and 8 (full); Safari reports none, so it never counts as weak there → AC-2
- [x] `hardwareConcurrency`: stub 4 (light) and 8 (full) → AC-2
- [x] `choice` from the `fv_motion` cookie: set it by hand to `full`, `light`, and an unknown value (`still`): the last one is read as Auto → AC-3, AC-4
- [x] Resolved `level`: for one row of each State transitions column, the page's `data-motion` matches the table → AC-2, AC-4
- [ ] Switch labels: `ui.motion.label`, `auto`, `light`, `full` in `src/lib/i18n/dictionaries/{ar,en}.ts`; change one and see it on `/ar` or `/en` only → AC-3
- [x] "Auto, X now": built from `ui.motion.autoNow` with `levelFull`, `levelLight`, `levelStill`; check all three in both languages → AC-3
- [x] Reduced motion note: `ui.motion.fullNote`, only when reduced motion is on and Full is chosen → AC-4
- [x] Server rendered selection: the server HTML has the switch with Auto checked and hidden (`invisible`); the real choice shows after mount → AC-3
- [x] `--motion-dir`: computed value `1` on `/en` and `-1` on `/ar` on `<html>` → AC-7, AC-14
- [x] First element in view before teardown: covered by the leaving full step above (moves by at most 4 px) → AC-4
- [x] Which level Auto picked: the switch text follows `data-motion` when the signals change between navigations → AC-3, AC-10
- [x] `MediaCursor` label: `ui.motion.cursorView` ("View" / "عرض") on the preview → AC-7
- [ ] Durations, easing, stagger, travel: change one value in `tokens.ts` only: `tokens.test.ts` fails until `globals.css` matches → AC-13
- [x] Direction: `document.documentElement.dir` drives the slide, the inline `Reveal` (enters from the inline start) and the pin → AC-14
- [x] LCP, CLS, tap: from the `web-vitals` IIFE build and an event `PerformanceObserver`, per the `vitals` project → AC-11
- [x] Full layer weight: script resources after the `fv-motion-load` mark, summed `transferSize` → AC-11

## Known open items from the build
- AC-11 tap delay sits at the 200 ms limit in this lab: medians from 96 to 272 ms across runs on the same build (a no handler tap costs about 72 ms; the switch adds about 110 ms of React Aria press handling and React work at 4x CPU). Update 2026-12-23: the switch now uses native radios, and the header and island no longer restyle the whole page while scrolling. AC-11 passes on GitHub's servers (2026-12-24, `.github/workflows/speed.yml`, offline test content): all 18 readings, LCP 1608 to 1700 ms, CLS at most 0.012, tap 48 to 88 ms. The same code misses the limits on the owner's laptop, where background programs move the numbers by up to a second, so use the GitHub job for this check. Not yet measured on a real phone.
- Spec deviation, approved during the build: `PageTransition` is keyed by pathname and animates only `enter` and `exit` (default `"none"`), and is `"none"` until mounted. The spec's non keyed `default="fv-page"` crossfaded the page on every Suspense reveal and lost a Tab about 1 s after load. At still, React still calls `startViewTransition` on a page swap, but `:root[data-motion="still"] { view-transition-name: none }` means no page image is captured. `/architect` should record this and reword AC-5's check.

## Acceptance-criteria coverage
- AC-1: server HTML, strong desktop, build output, `head-script.test.ts`
- AC-2: weak signals, reduced motion, value sourcing rows, `level.test.ts`
- AC-3: switch steps, cookie, saved Full, labels and "Auto, X now"
- AC-4: explicit choice priority, leaving full, cookie values
- AC-5: reduced motion, JavaScript off, still navigation
- AC-6: weak device, light navigation
- AC-7: strong desktop, full navigation, Lenis, pin, pointer pieces
- AC-8: failure fallback, no replay, 320 px check, vitals LCP element
- AC-9: skip link, anchors, keyboard, dialog, split headline name, axe, Tab walk
- AC-10: hash versus pathname, explicit choice untouched
- AC-11: `test:e2e:prod` vitals project
- AC-12: lint step, `motion-lint.test.ts`, variants in `globals.css`
- AC-13: `tokens.test.ts`, the preview motion section, `design.md` Motion
- AC-14: slide and pin direction, Arabic word split, `--motion-dir`
