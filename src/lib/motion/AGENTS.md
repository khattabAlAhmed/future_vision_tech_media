# Motion (levels, head script, full layer)

## Overview

Every visitor gets one motion level: `full`, `light` or `still`. A blocking head script picks it before the first paint and writes `data-motion` on `<html>`; the heavy layer (GSAP and Lenis) downloads only at `full`, on idle after load. Governed by [spec 0005](../../../docs/specs/0005-motion-adaptive-performance/index.md). How to use the pieces, the tokens table and the usage rules live in [design.md](../../../design.md) (Motion); read that before adding motion to a page.

## Key files

| File | Owns |
|---|---|
| `level.ts` | The level rules: `readChoice`, `readSignals`, `resolveLevel`, the `fv_motion` cookie name. Each function stays self contained (no imports, no outside constants, no comments in the body), because the head script is built from them with `String(fn)` |
| `head-script.ts` | The blocking `<head>` script, built from `level.ts`, kept under 1.5 KB |
| `tokens.ts` | Motion durations, easings, stagger and travel, mirrored as CSS variables in `src/app/(site)/globals.css` |
| `../../components/motion/motion-store.ts` | Reads and writes `data-motion` and the cookie; browser only |
| `../../components/motion/use-motion-level.ts` | `useMotionLevel()`, the only way client code reads the level |
| `../../components/motion/motion-runtime.tsx` | Mounted once in the edition layout; resolves the level again per pathname and loads the full layer at `full` |
| `../../components/motion/full-bridge.ts` | The lazy boundary: a type only import of `full/`, so pieces reach GSAP through `useFullLayer()` |
| `../../components/motion/full/` | The only place that imports `gsap` or `lenis` |
| `../../components/motion/*.tsx` | The pieces: `Reveal`, `SplitHeadline`, `PinSection`, `Magnetic`, `MediaCursor`, `PageTransition`, `MotionSwitch` |

## Conventions

- Never detect devices, connections or reduced motion yourself; read the level with `useMotionLevel()` in client code, or the `motion-full:`, `motion-light:`, `motion-still:` variants in CSS. `npm run lint` rejects `motion-safe:` and `motion-reduce:`.
- Only the head script and `MotionRuntime` write `data-motion` and `data-motion-ready`. No JSX renders them, and the server never sends them.
- A token changes in `tokens.ts` and `globals.css` together; `tokens.test.ts` fails if they differ.
- Every full layer function returns a cleanup that restores the server DOM; `stopFull()` runs them all when the level leaves `full`.
- Later features (media delivery, the 3D hero) read this same level and never add their own detection.

## Tests

- `*.test.ts` here (Vitest): level rules, head script size and output, tokens in step with CSS, and `motion-lint.test.ts` for the lint rule.
- `src/components/motion/**/*.test.ts` (Vitest, node): the store, switch text and full layer helpers against a hand made fake `document` and `navigator` (no DOM library); React hooks and pieces are covered only by the e2e specs.
- `e2e/motion*.spec.ts` (Playwright). `motion-vitals.spec.ts` runs only under `npm run test:e2e:prod`, checking mobile Web Vitals at each level on a production build.

_Drafted by /sync from the introducing change, worth a quick human pass._
