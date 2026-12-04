# 0011. Color theme: dark first, with a light theme the visitor can choose

**Date**: 2026-12-04
**Status**: In Progress
**Authorized by**: the project owner, who chose "dark first plus a toggle" over following the device setting or a three way control

## Summary

The site stays dark for every first visit, because dark is the brand. A visitor can switch to a light theme with a sun or moon button in the header, the small screen menu and the footer. The choice is saved in the `fv_theme` cookie for a year. This replaces the line in `design.md` that said "There is no theme toggle".

## Context

Spec 0004 made the site dark only, with light sections for long reading. The owner now wants both dark and light for visitors. Pages are prerendered with `cacheComponents` and must not read cookies on the server (spec 0010), and the motion level already solves the same problem: a blocking head script sets an attribute on `<html>` before the first paint.

## Decision

- **Default**: dark, whatever the device setting. No `prefers-color-scheme` read.
- **Saved choice**: `fv_theme=light|dark`, one year, `path=/`, `SameSite=Lax`. Read only in the browser.
- **First paint**: `themeHeadScript` (`src/lib/theme/theme.ts`) runs in `<head>` and sets `data-theme="light"` on `<html>` when light is saved, and swaps the `theme-color` meta to the light background. Dark needs no attribute. React never renders `data-theme`.
- **Tokens**: `:root[data-theme="light"]` takes exactly the light tone values (`[data-tone="light"]` in the same rule), so every contrast pair already measured for light sections covers the light theme. A region with `data-tone="dark"` (the footer) keeps the dark values in both themes. The door highlights follow the same rules: on the light theme, Built is deep teal and Seen is ink with an accent line, back to turquoise and accent inside a dark region.
- **The toggle** (`ThemeToggle`, client): no React state. It renders both icons and both names, and CSS (the `theme-light:` variant) shows the right pair, so the server HTML is final with no hydration mismatch. Its accessible name says what a press does ("Switch to the light theme"). A press flips the attribute, saves the cookie, and opens the new theme in a circle from the button through a view transition, except at the `still` motion level, where it switches at once.
- **Popovers** copy the tone of the region their trigger sits in (`useTone`), now including dark regions on the light theme. Dialogs follow the page theme.

## Acceptance criteria

- **AC-1**: A first visit is dark in all four editions, with no `data-theme` on `<html>`.
- **AC-2**: After choosing light, a reload paints light from the first frame (no dark flash), and `theme-color` is `#F5F3EF`.
- **AC-3**: The toggle is a real `<button>` with a 44px target, a visible focus ring and a name in the page language; it works by keyboard.
- **AC-4**: Every text and control pair on the light theme meets WCAG 2.2 AA (covered by the light tone pairs in `tokens.contrast.test.ts`), and axe passes on both themes.
- **AC-5**: The footer stays dark on the light theme, and its Seen and Built highlights keep their dark tone colors.
- **AC-6**: The pages stay prerendered: no server code reads `fv_theme`.

## Code area

`src/lib/theme/`, `src/components/ui/theme-toggle.tsx`, `src/components/ui/use-tone.ts`, `src/app/(site)/globals.css` (tones, the `theme-light` variant, the reveal), `src/app/(site)/[edition]/layout.tsx`, the shell components.
