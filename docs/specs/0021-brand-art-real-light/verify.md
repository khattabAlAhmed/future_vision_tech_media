# 0021 How to check it

Playwright is not used (owner's decision, 2026-12-24). Use Vitest, typecheck, lint and the built in browser.

| Check | How | Covers |
|---|---|---|
| Files, budgets, sizes, transparency, source hashes | `npx vitest run src/lib/brand src/components/brand` | AC-4, AC-5, AC-R4, AC-R5 |
| Icon rules and the Phosphor list | `npx vitest run src/components/brand/icons src/components/ui` | 0002 |
| Every piece looks right | Open `/en/design/art` and `/ar/design/art`, dark and light; compare with `samples/` | AC-1 to AC-3, AC-10, AC-11 |
| Only one theme loads | Network list on a service page in each theme | AC-4 |
| Motion | `document.getAnimations()` at each level, with reduced motion on for `still` | AC-6 |
| No shift | A `layout-shift` observer while the page loads, at 360 and 1280 wide | AC-7 |
| Tight rows | Header, buttons, player, contact form at 360 wide in `/ar` and `/en` | AC-8, AC-9 |
| Nothing old is left | Search `src` for the old kit's imports | AC-13 |

**Left unproven without Playwright**: automatic axe checks on every page, and Web Vitals under a slowed phone profile. The owner decides if and when to run the GitHub speed job for the second.
