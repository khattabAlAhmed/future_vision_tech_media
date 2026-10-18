# Verify: Design system & UI foundation · spec 0004 · updated 2026-10-18
_Steps derived from spec 0004 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Run `npm run seed` first so the home placeholder shows the seeded numbers (12, 5, 9). The preview page renders in `npm run dev` and on a build without `VERCEL_ENV=production`.

## UI / manual
- [x] Open `design.md` at the repo root → it names itself the design source of truth, covers both typefaces and the Arabic rules, the full type scale, every primitive and semantic token with the contrast table, spacing, container and section tokens, the V facet rules, every component from AC-7 (purpose, props, variants, states, RTL notes, keyboard) and the usage rules, and says a later design tool file mirrors it → AC-1
- [x] Open `src/app/(site)/globals.css` → `@theme` resets `--color-*`, `--font-*`, `--text-*`, `--radius-*`, `--shadow-*`; tone variables on `:root`, remapped by `[data-tone="light"]`, `[data-door]` and `prefers-contrast: more`; `@theme inline` points the semantic utilities at them; no `prefers-color-scheme` block, no `system-ui` body font → AC-2
- [x] Search `src/components` for `#` hex values or primitive utilities (`bg-ink-950`, `text-amber-400`) → none → AC-2
- [x] Set your system to light mode and open `/en` → the page stays dark; on `/en/design` the "On light" sections remap every token, and Built highlights are turquoise on dark and deep teal on light → AC-3
- [x] On `/en/design`, the "Buttons · On light · Seen" section → the Seen tag is an accent fill with dark text and an ink edge, the eyebrow is ink text with an amber angle line, no amber text anywhere on light → AC-3, AC-4
- [x] On `/en/design`, the Contrast pairs table → every row passes (no "Fails") → AC-4
- [x] Load `/ar` with the network panel open → no request to `fonts.googleapis.com` or `fonts.gstatic.com`; the headline is in Alexandria, body text in IBM Plex Sans Arabic; Arabic text has no letter spacing → AC-5
- [x] On `/ar`, the proof line reads `المشاريع: +12` with the plus before the digits, and the stat values are Latin digits inside `<bdi dir="ltr">` → AC-6
- [x] On `/ar/design`, type into the email field → the text runs left to right → AC-6
- [x] On `/ar/design` and `/en/design`, every component appears and mirrors: facet cuts on the inline end corner (top left in Arabic), arrows flip, the side sheet opens from the left in Arabic and the right in English, the Select list lines up with its trigger's start edge → AC-7, AC-8
- [x] On `/en/design`, press Tab through the page → every control gets the 2px ring, the skip link comes first, the Dialog keeps focus inside, closes on Escape and the close button, and focus returns to its trigger; the Menu opens with the down arrow and moves with arrows; a disclosure toggles with Space → AC-9
- [x] In site settings (the `development` dataset), clear one of the three stats and publish → the StatRow disappears from the home placeholder, the page has no empty box; clear `brandShort` → the wordmark disappears → AC-10
- [x] With JavaScript disabled, open `/ar/design` → the disclosure answers are in the page, and opening the second question closes the first → AC-11
- [x] Turn on reduced motion → no hover transitions, the Dialog opens without animation; turn on Windows contrast themes (forced colors) → focus rings and control borders stay visible, facet cuts become square borders; at a 320px window with 200% text, `/ar`, `/en`, `/ar/design`, `/en/design` do not scroll sideways (the wide tables scroll inside their own regions) → AC-12
- [x] Open `/sa/design` and `/sa-en/design` → both render; view source → `<meta name="robots" content="noindex, nofollow">` and no `hreflang` alternates → AC-13
- [ ] On a Vercel Preview deployment, open `/en/design` → it renders; on Production → 404 → AC-13
- [x] Open `globals.css` → `--accent: var(--color-amber-400)`, the comment explains the one line switch to coral, and there is no `[data-accent]` block; the preview shows one Accent section; `design.md` records amber, locked on 2026-10-18, with the switch steps → AC-14
- [x] Open `/ar`, `/en`, `/sa`, `/sa-en` and each edition's not found page (`/en/nope`) → skip link, wordmark, styled switches; not found pages still answer 404 with the same text → AC-15

## Commands
- [ ] `npm test` → all pass, including `tokens.contrast.test.ts` (every pair, locked and alternate accent, plus the failing fixture), `cn.test.ts` and `components.test.ts` → AC-2, AC-4, AC-7, AC-10
- [x] `npm run lint` and `npm run typecheck` → clean (the RTL class rule passes on every new component) → AC-8
- [x] `npm run test:e2e` → `design-system.spec.ts` and `design-system-behavior.spec.ts` pass on the dev server (axe, keyboard, mirroring, settings, fonts) → AC-5, AC-8, AC-9, AC-11, AC-12, AC-13, AC-16
- [x] `npm run test:e2e:prod` → the preview page is a 404, home and not found pages pass axe, fonts stay at 5 or fewer with layout shift at 0.1 or below → AC-13, AC-15, AC-16

## Value sourcing
- [x] `lang` and `dir`: open `/sa` → `<html lang="ar" dir="rtl">`; `/sa-en` → `lang="en" dir="ltr"` (from `getEdition()`)
- [x] Body font stack: inspect body text on `/ar` → computed font family starts with IBM Plex Sans Arabic; on `/en` with IBM Plex Sans (from `:lang`)
- [x] React Aria locale: on `/ar/design` open the Select → the list opens aligned right and the placeholder is Arabic (`ar-u-nu-latn` from `UiProvider`)
- [x] React Aria links: on `/en/design` choose a Menu item → it goes to `/en` without a full page reload (`RouterProvider` with `useRouter().push`)
- [x] Wordmark: change `brandShort` (Arabic) in the development dataset → `/ar` and `/sa` show the new text, `/en` keeps the English one (`getSiteSettings(locale, market)`)
- [x] StatRow: change `stats.projects` → the proof line and the StatRow both show the new number in all four editions (`siteSettings.stats`)
- [x] Stat formatting: set `stats.clients` to 1200 → shows `1,200` with Latin digits on `/ar` and `/en` (`formatNumber`)
- [x] UI text: the skip link reads "انتقل إلى المحتوى" on `/ar` and "Skip to content" on `/en`; the Dialog close button is named "إغلاق" or "Close" (the `ui` dictionary keys)
- [ ] Contrast values: change `--ink-muted` on `:root` to `#5B7371` locally → `npm test` fails on that pair and the preview table shows "Fails"; revert (`resolveTokens` over `globals.css`)
- [x] Arabic fallback metrics: with network throttled (Slow 4G) on a 360px window, load `/ar` → no visible jump when the web fonts arrive (the fallback `@font-face` in `globals.css`)
- [x] Field errors: the email field on `/en/design` shows the fixture's error text passed in by the page, not a built in message
- [x] Preview copy: switch `/en/design` to `/ar/design` → all demo text is Arabic (`design/fixtures.ts`)
- [x] Preview gate: build with `VERCEL_ENV=production` → `/en/design` is 404; build without it → 200 (`process.env.VERCEL_ENV`)
- [ ] Accent: change `--accent` to `var(--color-coral-400)` locally → buttons, Seen tags and Seen highlights turn coral everywhere and `npm test` still passes; revert (`--accent` in `globals.css`)
- [x] Focus, link and highlight colors: inside a light section the focus ring and links are deep teal, inside a dark one turquoise (`data-tone`, `data-door`)

## Acceptance-criteria coverage
- AC-1 design.md step · AC-2 globals.css and hex search steps, `npm test` · AC-3 dark first and light remap steps · AC-4 contrast table, `npm test` · AC-5 fonts step, `npm run test:e2e` · AC-6 proof line and email steps · AC-7 component step, `npm test` · AC-8 mirroring step, lint · AC-9 keyboard step · AC-10 empty content step, `npm test` · AC-11 no JavaScript step · AC-12 settings step · AC-13 preview editions and gate steps · AC-14 accent step · AC-15 scaffold pages step, `npm run test:e2e:prod` · AC-16 font budget, `npm run test:e2e:prod`
