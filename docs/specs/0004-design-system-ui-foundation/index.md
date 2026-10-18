# 0004. Design system and UI foundation on Tailwind tokens with React Aria for interactive parts

**Date**: 2026-10-18
**Status**: In Progress

## Summary

This spec sets the look every page shares: the colors as named tokens, the Arabic and Latin typefaces, the spacing, the quiet V facet details, and a set of base components (buttons, headings, cards, form fields, dialogs and more). The site is dark first with light sections for long reading, the Seen (media) side is marked by the accent color, and digits stay Latin in both languages. Simple parts are plain server components styled with Tailwind (open and close sections use the browser's own `<details>`); parts that need real keyboard and focus behavior (form fields, dialogs, menus) are built on React Aria Components (an unstyled, accessible component library). A hidden preview page shows everything in both directions, and it is where the owner picks the accent (amber or coral) before this feature is done.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:

- As a visitor on a phone with a weak connection, I want pages that look premium but load fast, so the site feels trustworthy without making me wait.
- As an Arabic reader, I want type, spacing and layout made for Arabic (not a mirrored English page), so reading feels natural.
- As a keyboard or screen reader user, I want every control to be reachable, clearly focused and announced, so I can use the whole site.
- As the person building later pages, I want ready tokens and components with one documented way to use them, so every page looks the same and I never invent a style.
- As the owner, I want to see amber and coral side by side on the real system before choosing, so the accent is settled by trial, as `prd.md` says.

**Acceptance criteria**:

- **AC-1**: `design.md` exists at the repo root and covers: both typefaces with weights and the Arabic rules (AC-5); the full type scale; every color token (primitive and semantic) with its contrast table (AC-4); spacing, container and section tokens; the V facet motif rules; every base component from AC-7 (purpose, props, variants, states, RTL notes, keyboard behavior); and the usage rules listed under Key invariants. It names itself the design source of truth, and says that any later design tool file mirrors it.
- **AC-2**: `src/app/(site)/globals.css` resets Tailwind's defaults inside `@theme` (`--color-*: initial;`, `--font-*: initial;`, `--text-*: initial;`, `--radius-*: initial;`, `--shadow-*: initial;`), so only brand tokens exist; breakpoints and `--spacing` stay. Tokens use two layers: plain tone variables (`--surface`, `--ink`, and so on) set on `:root` and remapped under `[data-tone="light"]`, `[data-door]` and `@media (prefers-contrast: more)`; and `@theme inline` entries that point at them (`--color-surface: var(--surface)`), so utilities follow the remap. Primitive colors are the named hex values in the Feature design primitive table. Components use only semantic utilities (for example `bg-surface`, `text-ink`, `border-line`), never primitives or raw hex. Corners are square (no radius tokens) and there are no shadows; depth comes from `surface-raised` and facet cuts. The scaffold `prefers-color-scheme` block and `font-family: system-ui` are removed.
- **AC-3**: The site is dark first: `:root` in `globals.css` sets `color-scheme: dark` and the body uses the dark surface on every edition, whatever the visitor's system theme. `Section tone="light"` (a `data-tone="light"` attribute) remaps every semantic token to the light values and sets `color-scheme: light` inside it, so the same components work unchanged on both tones. `Section door="built" | "seen"` (a `data-door` attribute) sets the `highlight` token: Built uses turquoise on dark and deep teal on light; Seen uses the accent on dark. Seen on light: highlighted text is `ink`, a Seen `Tag` is an accent fill with `ink` text and a 1px `ink` border, and a Seen eyebrow is `ink` text with a 2px accent rule beside it (decoration). There is no theme toggle and no system theme switch.
- **AC-4**: Every pair in `contrastPairs` (the full list is in Feature design) meets WCAG 2.2 AA: at least 4.5:1 for all text (display sizes included, for a single rule), and at least 3:1 for control borders, focus rings and other non text UI parts that identify a control, on both `surface` and `surface-raised`. `contrastPairs` names token pairs, not hex values; a Vitest test resolves each token's hex from `globals.css` for every block (dark default, light tone, Seen door, and both `prefers-contrast: more` blocks) and fails if a pair drops below its threshold. The resolver is a pure function tested on fixture CSS strings too, so the failing case never edits the real file. Turquoise, amber and coral are never used as text or as a control's only boundary on the light tone (they measure 1.81, 1.85 and 2.32 to 1 on `#F5F3EF`); on light they appear only as fills that carry dark text, or as decoration.
- **AC-5**: Fonts are self hosted through `next/font/google`, so the browser never requests `fonts.googleapis.com` or `fonts.gstatic.com`: Alexandria (variable weight axis, `arabic` and `latin` subsets, used at 600 and 700) for display and heading levels 1 and 2 in both languages; IBM Plex Sans Arabic (`arabic` subset) and IBM Plex Sans (`latin` subset) for body and UI text, each at 400 and 600 only (or one variable file each, if `next/font` offers a variable axis for them). Variables: `--font-alexandria`, `--font-plex-ar`, `--font-plex-latin`, mapped in `@theme inline` to `--font-display` and `--font-sans`. Under `:lang(ar)` the body stack is Plex Sans Arabic, then Plex Sans; under `:lang(en)` it is Plex Sans, then Plex Sans Arabic. The secondary text face of each language is `preload: false`. Latin faces keep `next/font`'s automatic size adjusted fallback; the Arabic faces set `adjustFontFallback: false` and use a hand written fallback `@font-face` (`local("Segoe UI")`, `local("Geeza Pro")`, `local("Tahoma")`) with `size-adjust`, `ascent-override` and `descent-override` tuned during the build until AC-16 passes. Every stack ends with `system-ui, sans-serif`. Arabic text never gets `letter-spacing` (it breaks letter joining); Arabic body text line height is at least 1.7, Latin at least 1.5. The type scale is the table in Feature design; `display-1` scales fluidly from 2.75rem at a 360px viewport to 7rem at 1440px and wider.
- **AC-6**: Digits are Latin (0 to 9) in all four editions. Every number the UI formats goes through `formatNumber(locale, value)` exported from `src/lib/i18n/dictionary.ts`, which uses `Intl.NumberFormat` with `ar-u-nu-latn` for Arabic and `en` for English (the dictionaries' existing formatters move behind it); React Aria gets the same locale strings. Numbers, percentages, phone numbers, emails and URLs inside Arabic text render inside an LTR isolate (`<bdi dir="ltr">` or `dir="ltr"`), so `+40%` never reorders.
- **AC-7**: These components exist in `src/components/ui/`, each with the props and behavior in the Feature design component table: **core** `Container`, `Section`, `Heading`, `Text`, `Button`, `TextLink`, `Icon`, `VisuallyHidden`, `SkipLink`, `Wordmark`; **content** `Card`, `MediaFrame`, `Stat`, `StatRow`, `Tag`, `FacetDivider`, `Disclosure` and `DisclosureGroup` (native `<details>`); **forms** `TextField` (input and textarea), `SelectField`, `CheckboxField`; **overlays** `Dialog` (modal and side sheet), `Menu`. Core and content components are server components and ship no client JavaScript. Only form and overlay components are client components (`"use client"`), so React Aria code loads only on pages that use them.
- **AC-8**: Every component renders correctly in RTL and LTR from the same code: only logical classes (`npm run lint` passes with the AC-13 rule from spec 0003), directional icons flip under `rtl:`, facet cuts sit on the inline end corner and mirror with direction, `SelectField` and `Menu` popovers align to the trigger's inline start edge, and the `sheet` Dialog opens from the inline end (the left edge in RTL). Arrow keys in `Menu` and `SelectField` move up and down in both directions.
- **AC-9**: Keyboard and focus: every interactive component is reachable with Tab in DOM order and shows a visible focus ring (2px solid `outline`, 2px offset, `focus` token: turquoise on dark, deep teal on light, at least 3:1 against `surface` and `surface-raised`) on `:focus-visible`. The ring is never clipped: not by a facet cut (cuts live on background layers, never on the focusable element) and not by an `overflow: hidden` parent (`MediaFrame` and `Card` keep `overflow: hidden` on an inner media layer only, never on the box that holds a focusable element). `Dialog` moves focus inside on open, traps it, closes on Escape and on its close button, and returns focus to the trigger. `Menu` opens with Enter, Space or the down arrow and moves with the up and down arrow keys. `Disclosure` toggles from its `<summary>` with Enter and Space, and its open state is announced natively. `SkipLink` is the first focusable element on the page and moves focus to `<main id="main">`.
- **AC-10**: Components never show empty or fake content: `MediaFrame` renders nothing when it gets no image or video; `StatRow` renders nothing unless all three shared numbers (projects, years, clients from site settings) are set; `Wordmark` shows `brandShort` from site settings in the page's language and renders nothing if it is missing or the read fails. `Button` and `TextLink` with an `href` of `""` or `"#"` throw when `process.env.NODE_ENV` is `development`, and otherwise log the error (`console.error`) and render their label as plain text with no link.
- **AC-11**: `Disclosure` is a native `<details>` with a `<summary>`, so its panel content is in the server HTML, readable without JavaScript, and opened by the browser's find in page where supported. `DisclosureGroup` with `exclusive` gives every item the same `name` attribute, so opening one closes the others with no script.
- **AC-12**: Visitor settings: under `prefers-reduced-motion: reduce`, component transitions (hover, focus, overlay open and close, the Disclosure chevron) are removed; under `forced-colors: active`, focus rings and control borders stay visible in system colors (`CanvasText`, `Highlight`), and every facet shape is replaced by a plain square 1px `CanvasText` border on the element (background layers disappear in that mode, so the cut is dropped); under `prefers-contrast: more`, the `ink-muted` and `line` tokens switch to the stronger shades in the token table; at 200% text zoom and at a 320px viewport, no page from AC-13 or AC-15 scrolls sideways or clips text. On the preview page, the wide token and type tables sit in their own horizontal scroll region (`overflow-x: auto`, focusable, labeled), which does not count as the page scrolling sideways.
- **AC-13**: A preview page at `/<edition>/design` (all four editions) shows every color token with its contrast ratio, the type scale in both scripts, spacing tokens, the facet motif, and every component in every variant and state (default, hover, focus, disabled, invalid, open), on both tones and both doors. It shows amber and coral side by side on dark and light. Its demo text comes from a typed bilingual fixture file. It is `noindex`, carries no hreflang alternates, is never listed in the sitemap, renders in local dev and on Vercel Preview deployments, and is a 404 on a build made with `VERCEL_ENV=production` (the value is read when the page is prerendered, so it is fixed per build). axe reports zero violations on it in all four editions.
- **AC-14**: Before the feature is marked done, the owner picks the accent on the preview page. After that, `--accent` holds the chosen hex in `globals.css`, the other color and the trial block are removed from the code and the preview page, `design.md` records the choice and its date, and the contrast test covers the chosen accent only. If every other step is done and no choice has been recorded, amber is locked as the default, and `design.md` says it is a default the owner can still change by swapping one primitive.
- **AC-15**: The scaffold pages (the home placeholder at `/<edition>` and the edition not found pages) are rebuilt with the system in all four editions: `SkipLink`, `<main id="main">`, `Wordmark`, `Heading`, `Text`, `StatRow` beside the proof line sentence, and the language and market switches styled with the exported `textLinkStyles`. Their main text is in the HTML without JavaScript, axe reports zero violations, and their 404 statuses and bodies from spec 0003 are unchanged. The constant bilingual fallback HTML in `src/lib/i18n/bilingual-not-found.ts` (served when rendering fails) stays as it is, outside this system.
- **AC-16**: Fonts stay light: the first view of the home placeholder in any edition requests at most 5 font files, all `woff2` with `font-display: swap`, and swapping from the fallback to the web font causes no visible layout shift: layout shift measured by a Playwright `PerformanceObserver` (`layout-shift` entries without recent input) on a 360px viewport stays at 0.1 or below.

## Decision

**Chosen option**: Option 1: Own components on Tailwind v4 tokens, with React Aria Components for the interactive parts

Build the design system as brand tokens in Tailwind v4's `@theme`, documented in a root `design.md`, with small server components for everything static (Disclosure on native `<details>`) and React Aria Components under client components for forms, dialogs and menus. Variants use `cva`, class merging uses `cn()` (`clsx` plus a configured `tailwind-merge`), icons come from Phosphor.

**Implementation skills**: `react-aria-components` (`grahamcrackers/skills`, `.claude/skills/react-aria-components/`, composition, styling and overlay patterns) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`, server components by default, small client islands) · UI direction skills from the user skills folder (`~/.claude/skills/`): `high-end-visual-design` (spacing, type and surface rules), `build-awwwards-quality-sites` (art direction; motion itself is feature 6), `design-taste-frontend` (anti template checks before calling a component done), `web-design-guidelines` (the review lens at `/check`)

**Decisions made in design** (pick, why, runner up):

- **Design source**: `prd.md` plus the UI skills above, written down in `design.md`; no design tool file yet. Runner up: a Figma file through its MCP (none exists today; it can mirror `design.md` later).
- **Theme**: dark first with light sections, no toggle. Runner up: follow the system setting (doubles every page's states for no brand gain).
- **Accent**: one `accent` token, amber and coral trialed side by side on the preview page, locked before done (AC-14). Runner up: pick now without seeing it.
- **Typefaces**: Alexandria for display, IBM Plex Sans Arabic and IBM Plex Sans for text. Runner up: the Plex family only (calmer, less display presence).
- **Digits**: Latin everywhere. Runner up: Arabic Indic on Arabic pages (needs converting shared strings such as `+40%` at render).
- **Built and Seen**: one shared base; Seen adds the accent through the `door` attribute. Runner up: two full sub themes (twice the tokens to keep in contrast).
- **V facets**: quiet details only (corner cuts, a faceted divider, an angle line on section eyebrows). Runner up: bold structural shapes (harder in RTL, heavier on weak devices).
- **Interactive primitives**: React Aria Components for form fields, Dialog and Menu. Runner up: Radix UI primitives (weaker form field story; direction handled by a separate provider). Disclosure moved to native `<details name>` after the cross check (no client island, content always in the HTML, exclusive groups built in); runner up: React Aria `Disclosure` (a client island for something the browser already does).
- **Icons**: Phosphor (`@phosphor-icons/react`, imported from `@phosphor-icons/react/ssr` in server components). Runner up: Lucide (lighter, fewer weights).
- **Variants**: `cva` plus `tailwind-merge` plus `clsx`; the RTL lint rule already checks `cn` and `cva` strings. Runner up: `tailwind-variants` (not covered by the lint rule's call names).
- **Logo**: a text wordmark from `brandShort` until the redraw (deferred in the scope). Runner up: the current raster logo (blurry at small sizes, would be replaced anyway).
- **Preview page**: in dev and Vercel Preview only, 404 in production. Runner up: noindex on production too (a public page of demo content).
- **Headline scale**: big editorial, up to 7rem. Runner up: moderate (4.5rem cap).
- **Missing content**: `MediaFrame` and `StatRow` render nothing, matching the honesty rules. Runner up: a faceted brand placeholder (reads as an empty slot).
- **Tailwind defaults**: removed; brand tokens only. Runner up: keep the default palette beside them (drift).

**Decisions made while writing** (pick, why, runner up):

- **Token format is hex**, not OKLCH: the brand is defined in hex, the contrast test can parse it with a plain regex, and the shades are few and hand checked. Runner up: OKLCH scales generated per color (smoother ramps, but a conversion step in the test and no real need for 11 shades).
- **Tones as `data-tone` attributes that remap semantic CSS variables**, not Tailwind's `dark:` variant: a light section inside a dark page is a region, not a theme, and components should not carry two sets of classes. Runner up: `dark:` variants with a custom variant (every component doubles its color classes).
- **`design.md` at the repo root**: the scope's Done when names it, and design tools and agents look for it there. Runner up: `docs/design.md`.
- **Facet cuts are two stacked background layers, never on the focusable element**: an outer `<span aria-hidden>` layer in the border color and an inner layer inset by 1px in the fill color, both cut with the same `clip-path` polygon, inside a parent with `position: relative; isolation: isolate` and the layers at `z-index: -1`. This keeps the 1px border along the angled edge and leaves the focus outline whole. The polygon (inline end, block start corner cut by `--facet`) is written once per direction: `polygon(0 0, calc(100% - var(--facet)) 0, 100% var(--facet), 100% 100%, 0 100%)` for LTR and its mirror `polygon(var(--facet) 0, 100% 0, 100% 100%, 0 100%, 0 var(--facet))` under `[dir="rtl"]`. They are plain classes (`.facet`, `.facet-sm`, `.facet-lg`) in `@layer components`, not `@utility`, because they style child layers. Under `forced-colors: active` the layers are hidden and the element gets a square 1px `CanvasText` border. Runner ups: `clip-path` on the element (clips the focus ring and the border), an SVG outline (stretching it with the box bends the cut angle), or CSS `corner-shape: bevel` (exact, but not yet in every target browser).
- **One client `UiProvider` in the edition layout** wraps the page in React Aria's `I18nProvider` with the edition's locale string (`ar-u-nu-latn` or `en`) and in React Aria's `RouterProvider` with `useRouter().push` from `next/navigation`, so React Aria links (Menu items) navigate on the client like `next/link`. Server children stay server components; `DraftModeTools` stays a sibling outside it. Runner up: an `I18nProvider` per client component (easy to forget; React Aria then falls back to the browser's language and can get the direction wrong).
- **Button and TextLink render `next/link` for internal paths (starting with `/`), a plain `<a>` for external ones** (any `http:`, `https:`, `mailto:` or `tel:` href). A new tab (`target="_blank"`, `rel="noopener noreferrer"`, visually hidden "opens in a new tab" text) appears only with an explicit `external` prop, never automatically. The language and market switches keep their own plain `<a>` (spec 0003, full page load) and take their look from the exported `textLinkStyles` (the `cva` behind `TextLink`). Runner up: always a plain `<a>` (loses client navigation inside one edition).
- **Preview gate reads `process.env.VERCEL_ENV` in the page body, outside any `<Suspense>`**, and calls `notFound()` when it is `production`. With `cacheComponents` the page is prerendered, so the value is read at build time: a Production build has no preview page, a Preview build has one. The prod Playwright config builds with `VERCEL_ENV=production` to prove the 404; the dev config proves the page renders. Runner up: a proxy rule (spreads page rules into `proxy.ts`).
- **Contrast pairs live in a typed list (`src/components/ui/tokens.contrast.ts`) of token names** (`{ fg: "ink-muted", bg: "surface-raised", block: "light", min: 4.5 }`), and the hex values are resolved from `globals.css` by one pure function (`resolveTokens(css, block)`), shared by the Vitest test and the preview page. `globals.css` stays the one source of the values. Runner up: hex values in the TS list (two sources that drift).
- **Wordmark reads site settings itself**: a cached `getSiteSettings(locale, market)` helper in `src/sanity/lib/site-settings.ts` (the existing `fetchSanity` with tag `siteSettings`) is called by an async server `Wordmark` rendered under `<Suspense>` with an empty fallback, so any page or not found body can show it. A failed read returns `null` and the Wordmark renders nothing. Runner up: pass `brandShort` down from each page (every page repeats the query).
- **Icons cross into client components as elements, not components** (`icon={<Icon icon={X} />}`), because component functions cannot be passed from server to client components. Server components import icons per name from `@phosphor-icons/react/ssr`; client components import from `@phosphor-icons/react`. Sizes: `sm` 16px, `md` 20px (default), `lg` 24px. The components themselves use `X` (Dialog close), `CaretDown` (Disclosure and Select, rotates 180 degrees when open), `Check` (Checkbox), `ArrowUpRight` (external links, `directional`), `ArrowRight` (Button `iconPosition="end"` default arrow, `directional`).
- **Disabled and invalid states**: disabled controls use `ink-muted` text, a `line-subtle` border and `cursor: not-allowed`, no opacity; they are exempt from contrast by WCAG but still readable. Invalid controls use a `danger` border and `danger` error text with a `WarningCircle` icon, linked by `aria-describedby`. The required marker is a visible `*` plus the dictionary key `ui.required` read by screen readers.

## Feature design

**Data model sketch**: no Sanity or Neon change. The system reads two existing site settings fields: `brandShort` (per language, already in `siteSettingsQuery`) and `stats { projects, yearsExperience, clients }`. The new data is code:

| Item | Shape | Notes |
|---|---|---|
| Primitive color tokens | the named hex values in the primitive table below | hex only, in `@theme` (not inline) |
| Semantic tokens | `surface`, `surface-raised`, `ink`, `ink-muted`, `line`, `line-subtle`, `link`, `focus`, `accent`, `on-accent`, `highlight`, `danger` | plain variables remapped per `data-tone`, `data-door`, `prefers-contrast`; exposed through `@theme inline` |
| Font tokens | `--font-display`, `--font-sans` in `@theme inline`, pointing at `--font-alexandria`, `--font-plex-ar`, `--font-plex-latin` (stack order chosen by `:lang(ar)` or `:lang(en)`) | variables from `next/font` |
| Type scale | the ten levels in the type scale table below, as `--text-<level>` with `--text-<level>--line-height` and `--text-<level>--font-weight` in `@theme inline`, each pointing at a plain variable that `:lang(ar)` overrides | fluid `clamp()` with rem bounds |
| Spacing and layout | Tailwind's `--spacing: 0.25rem` kept; `--spacing-gutter: clamp(1rem, 0.5rem + 2.5vw, 3rem)`, `--spacing-section: clamp(4rem, 2rem + 8vw, 10rem)`, `--container-site: 88rem`, `--container-prose: 42rem` | breakpoints stay Tailwind's |
| Facet tokens | `--facet-sm: 0.5rem` (buttons, tags), `--facet-lg: 2rem` (media, cards), angle line 1px at 30 degrees | |
| Contrast list | `contrastPairs: { name, fg, bg, min: 4.5 \| 3 }[]` in `src/components/ui/tokens.contrast.ts` | read by the test and the preview |
| Preview fixtures | `Record<Locale, PreviewCopy>` in `src/app/(site)/[edition]/(pages)/design/fixtures.ts` | typed, both languages required |

**Primitive colors** (`@theme`, hex):

| Token | Hex | Role |
|---|---|---|
| `--color-ink-950` | `#0E1F21` | dark background (`prd.md`) |
| `--color-ink-900` | `#16302F` | dark raised surface |
| `--color-ink-800` | `#24403F` | dark decorative line |
| `--color-slate-600` | `#6A807E` | dark control border |
| `--color-slate-500` | `#8FA3A1` | dark muted text |
| `--color-slate-300` | `#B4C3C1` | dark muted text, contrast more |
| `--color-slate-700` | `#6F7C7A` | light control border |
| `--color-slate-800` | `#4D5F5E` | light muted text |
| `--color-slate-900` | `#3F5251` | light muted text, contrast more |
| `--color-paper-50` | `#F5F3EF` | light background (`prd.md`) |
| `--color-paper-100` | `#EAE6DF` | light raised surface |
| `--color-paper-200` | `#DCD7CE` | light decorative line |
| `--color-teal-700` | `#1F5C5A` | deep teal (`prd.md`) |
| `--color-turquoise-400` | `#5EC6D0` | turquoise (`prd.md`) |
| `--color-amber-400` | `#F2A541` | accent candidate (`prd.md`) |
| `--color-coral-400` | `#FF7A59` | accent candidate (`prd.md`), removed or kept at AC-14 |
| `--color-red-300` | `#FF8A80` | dark danger |
| `--color-red-700` | `#B3261E` | light danger |

**Type scale** (`clamp()` slopes run from a 360px to a 1440px viewport; Arabic overrides only line height and the three smallest sizes):

| Level | Size | Line height Latin / Arabic | Weight | Face |
|---|---|---|---|---|
| `display-1` | `clamp(2.75rem, 1.333rem + 6.296vw, 7rem)` | 1.0 / 1.25 | 700 | display |
| `display-2` | `clamp(2.25rem, 1.5rem + 3.333vw, 4.5rem)` | 1.05 / 1.3 | 700 | display |
| `heading-1` | `clamp(2rem, 1.583rem + 1.852vw, 3.25rem)` | 1.15 / 1.4 | 600 | display |
| `heading-2` | `clamp(1.625rem, 1.333rem + 1.296vw, 2.5rem)` | 1.2 / 1.45 | 600 | display |
| `heading-3` | `clamp(1.375rem, 1.208rem + 0.741vw, 1.875rem)` | 1.25 / 1.5 | 600 | sans |
| `heading-4` | `clamp(1.125rem, 1.042rem + 0.37vw, 1.375rem)` | 1.3 / 1.55 | 600 | sans |
| `body-lg` | `clamp(1.125rem, 1.083rem + 0.185vw, 1.25rem)` | 1.55 / 1.8 | 400 | sans |
| `body` | 1rem (Arabic 1.0625rem) | 1.55 / 1.75 | 400 | sans |
| `small` | 0.875rem (Arabic 0.9375rem) | 1.5 / 1.7 | 400 | sans |
| `caption` | 0.8125rem (Arabic 0.875rem) | 1.45 / 1.7 | 600 | sans |

Latin only (`:lang(en)`): `display-1` and `display-2` get `letter-spacing: -0.02em`; `caption` used as an eyebrow is uppercase with `letter-spacing: 0.08em`. Arabic never gets either.

**Semantic token values** (checked ratios; the test re-checks them):

| Token | Dark tone | Light tone | Ratio on its surface |
|---|---|---|---|
| `surface` | `#0E1F21` | `#F5F3EF` | |
| `surface-raised` | `#16302F` | `#EAE6DF` | |
| `ink` | `#F5F3EF` | `#0E1F21` | 15.32 (12.65 / 13.65 on raised) |
| `ink-muted` | `#8FA3A1` | `#4D5F5E` | 6.41 / 6.09 (5.29 / 5.42 on raised) |
| `ink-muted` (contrast more) | `#B4C3C1` | `#3F5251` | 9.31 / 7.47 |
| `line` (control borders) | `#6A807E` | `#6F7C7A` | 4.04 / 3.92 (3.34 / 3.49 on raised) |
| `line` (contrast more) | `#8FA3A1` | `#4D5F5E` | 6.41 / 6.09 |
| `line-subtle` (decorative only) | `#24403F` | `#DCD7CE` | exempt, never a control boundary |
| `link`, `focus` | `#5EC6D0` | `#1F5C5A` | 8.46 / 6.92 |
| `highlight` (Built) | `#5EC6D0` | `#1F5C5A` | 8.46 / 6.92 |
| `highlight` (Seen) | accent | `#1F5C5A` text, accent fills only | amber 8.28, coral 6.61 on dark |
| `accent` | amber `#F2A541` (coral `#FF7A59` in the trial) | same hex as a fill | |
| `on-accent` | `#0E1F21` | `#0E1F21` | 8.28 on amber, 6.61 on coral |
| `danger` (field errors) | `#FF8A80` | `#B3261E` | 7.44 / 5.90 (6.14 / 5.25 on raised) |

On the light tone a primary button (accent fill) also carries a 1px `ink` border (drawn by the outer facet layer, so it follows the cut), because the fill alone measures under 3:1 against the light surface.

**`contrastPairs`** (each checked on both `surface` and `surface-raised` of its block; `min` 4.5 for text, 3 for UI parts):

| Blocks | Foreground | Background | min |
|---|---|---|---|
| dark, light, both contrast more | `ink` | `surface`, `surface-raised` | 4.5 |
| dark, light, both contrast more | `ink-muted` | `surface`, `surface-raised` | 4.5 |
| dark, light | `link` | `surface`, `surface-raised` | 4.5 |
| dark, light | `danger` | `surface`, `surface-raised` | 4.5 |
| dark, Seen dark | `highlight` | `surface`, `surface-raised` | 4.5 |
| light, Seen light | `highlight` (teal, or `ink` on Seen) | `surface`, `surface-raised` | 4.5 |
| dark, light | `on-accent` | `accent` | 4.5 |
| dark, light, both contrast more | `line` | `surface`, `surface-raised` | 3 |
| dark, light | `focus` | `surface`, `surface-raised` | 3 |
| light | `ink` (button border) | `surface`, `surface-raised` | 3 |
| dark | `accent` (button fill) | `surface`, `surface-raised` | 3 |

During the trial the `accent` rows run for both amber and coral; after AC-14 only for the chosen one.

**Components** (`src/components/ui/`, one file each, kebab case file names, exported by name):

| Component | Kind | Key props | Behavior and rules |
|---|---|---|---|
| `Container` | server | `width?: "site" \| "prose"`, `as?` | inline padding `gutter`, max width token |
| `Section` | server | `tone?: "dark" \| "light"`, `door?: "built" \| "seen"`, `spacing?: "none" \| "default"`, `id?`, `aria-labelledby?` | sets `data-tone`, `data-door`; block padding `section` |
| `Heading` | server | `level: 1 to 6` (req), `size?` (type scale key), `eyebrow?: string` | level sets the tag, size sets the look; `text-wrap: balance`; `font-display`; Latin display gets negative tracking, Arabic never |
| `Text` | server | `size?`, `tone?: "default" \| "muted"`, `as?: "p" \| "span" \| "div"` | `overflow-wrap: break-word` |
| `Button` | server | `variant: "primary" \| "secondary" \| "ghost"`, `size?: "sm" \| "md" \| "lg"`, `href?` or `type?`, `icon?: ReactElement`, `iconPosition?: "start" \| "end"`, `external?` | `href` renders a link (internal `next/link`, external `<a>`), else `<button>`; min target 44px; primary = accent fill with `on-accent` text (plus `ink` border on light), secondary = `line` border with `ink` text, ghost = text only with underline on hover; facet layers (AC-9); `#` and empty `href` guard (AC-10) |
| `TextLink` | server | `href` (req), `external?` | look from the exported `textLinkStyles` cva: `link` token, underline with 0.2em offset, thicker underline on hover; same `#` guard; `external` adds `target="_blank"`, `rel="noopener noreferrer"`, an `ArrowUpRight` icon and the visually hidden `ui.opensInNewTab` text |
| `Icon` | server | `icon` (a Phosphor icon component), `label?`, `directional?`, `size?: "sm" \| "md" \| "lg"` (16, 20, 24px) | `aria-hidden` unless `label`; `directional` adds `rtl:-scale-x-100`; weight `regular`; imported from `@phosphor-icons/react/ssr`. Client components get icons as elements, not components |
| `VisuallyHidden` | server | `as?` | screen reader only text |
| `SkipLink` | server | none | first in `<body>`, label `ui.skipToContent`, targets `#main`, visible on focus |
| `Wordmark` | server, async | `className?` | reads `brandShort` through `getSiteSettings`; renders it in `font-display` weight 700; `null` or a failed read renders nothing; callers wrap it in `<Suspense fallback={null}>` |
| `Card` | server | `href?`, `media?: ReactElement`, `title`, `eyebrow?`, `children?` | whole card is clickable when `href` is set (the title is the real link, stretched over the card with a pseudo element; the rest stays text); facet cut on the media corner; the card box has no `overflow: hidden` |
| `MediaFrame` | server | `ratio: "16/9" \| "4/3" \| "1/1" \| "3/4"`, `facet?: boolean`, `children` | `null` or `undefined` children render nothing; fixed `aspect-ratio` box so nothing shifts; `overflow: hidden` on the inner media layer only |
| `Stat` | server | `value: number`, `label: string`, `locale` | value from `formatNumber(locale, value)` inside `<bdi dir="ltr">`, `display-2` size; label `small` size, `ink-muted` |
| `StatRow` | server | `stats: { projects: number; years: number; clients: number } \| null`, `locale` | `null` renders nothing; labels `ui.stats.projects`, `ui.stats.years`, `ui.stats.clients`; a `<dl>` |
| `Tag` | server | `tone?: "neutral" \| "built" \| "seen"` | `caption` size, small facet cut; neutral = `line` border; built = `highlight` border and text; seen = accent fill with `ink` text (plus `ink` border on light) |
| `FacetDivider` | server | none | an angled 1px rule at 30 degrees from the V facets, `line-subtle` color, mirrored in RTL, `aria-hidden` |
| `Disclosure` | server | `title` (req), `children`, `defaultOpen?`, `name?` | native `<details>` and `<summary>` (`list-style: none`), `CaretDown` icon rotates 180 degrees when open; panel always in the HTML |
| `DisclosureGroup` | server | `children`, `exclusive?: boolean`, `id` (req) | wraps `Disclosure` items; `exclusive` passes `name={id}` to each, so only one stays open |
| `TextField` | client | `label` (req), `description?`, `errorMessage?`, `multiline?` (textarea, 5 rows, resizes vertically), `isRequired?`, React Aria `TextField` props | label always visible, required marker (see decisions), error linked by `aria-describedby`, error text passed in by the caller from the dictionaries |
| `SelectField` | client | `label` (req), `items: { id, label }[]`, `errorMessage?`, `isRequired?` | React Aria `Select`; popover at least as wide as the trigger, aligned to its inline start edge, `CaretDown` icon |
| `CheckboxField` | client | `children` (label), `errorMessage?`, `isRequired?` | React Aria `Checkbox` with a 24px box and a `Check` icon; error text below the label |
| `Dialog` | client | `trigger: ReactElement`, `title` (req), `variant: "modal" \| "sheet"`, `children` | React Aria `DialogTrigger`, `ModalOverlay`, `Modal`, `Dialog`; `isDismissable` (click outside closes); backdrop is `ink-950` at 70% opacity; modal is centered, max width `prose`; sheet is pinned to the inline end edge (`inset-inline-end: 0`), full height, `min(24rem, 100vw)` wide, full width under 480px; close button 44px with `X` icon and `ui.close` label; open and close slide or fade over 200ms, removed under reduced motion |
| `Menu` | client | `trigger: ReactElement`, `items: { id, label, href? }[]`, `label` (req) | React Aria `MenuTrigger`, `Popover`, `Menu`; `href` items navigate through `RouterProvider` |
| `UiProvider` | client | `locale: "ar-u-nu-latn" \| "en"`, `children` | React Aria `I18nProvider` plus `RouterProvider` (`navigate` = `useRouter().push`); mounted once in `[edition]/layout.tsx` around `{children}` |

Shared helpers: `src/lib/cn.ts`, where `cn(...inputs)` = `twMerge(clsx(inputs))`, built with `extendTailwindMerge` (tailwind-merge v3, made for Tailwind v4): `extend.theme.color` lists every semantic color name (`surface`, `surface-raised`, `ink`, `ink-muted`, `line`, `line-subtle`, `link`, `focus`, `accent`, `on-accent`, `highlight`, `danger`) and `extend.theme.text` lists the ten type level names, so `text-ink` (color) and `text-body` (size) never knock each other out. The facet classes `.facet`, `.facet-sm`, `.facet-lg` and their child layers live in `@layer components` in `globals.css`.

**File layout** (changes only):

```
design.md                                   the design source of truth (AC-1)
src/
  app/(site)/
    globals.css                              tokens, tones, doors, fonts vars, facet utilities, settings media queries
    [edition]/layout.tsx                     next/font setup, font variable classes on <html>, UiProvider
    [edition]/(pages)/page.tsx               home placeholder rebuilt with the system (AC-15)
    [edition]/(pages)/design/page.tsx        preview page (AC-13)
    [edition]/(pages)/design/fixtures.ts     bilingual demo copy
  components/ui/                             every component above, plus tokens.contrast.ts and resolve-tokens.ts
  components/i18n/                           switches and not found bodies restyled (AC-15)
  lib/cn.ts
  lib/i18n/dictionary.ts                     adds formatNumber(locale, value)
  lib/i18n/dictionaries/{ar,en}.ts           new ui keys (below); proofLine stays
  sanity/lib/site-settings.ts                getSiteSettings(locale, market), cached, tag siteSettings
```

**New dictionary keys** (a `ui` group, plain strings unless noted, in both languages): `ui.skipToContent`, `ui.close`, `ui.opensInNewTab`, `ui.required`, `ui.menu`, `ui.stats.projects`, `ui.stats.years`, `ui.stats.clients`. `proofLine(numbers)` stays as the sentence; `StatRow` shows the same numbers as a list beside it, and `e2e/home-proof-line.spec.ts` keeps asserting the sentence text and adds the `StatRow` values.

**Preview fixtures** (`PreviewCopy`, both languages required): `title`, `intro`, `sampleHeadline` (a long one, to test wrapping), `sampleParagraph`, `buttonLabels { primary, secondary, ghost }`, `field { name, email, message, service, consent, errorRequired, errorEmail, description }`, `serviceOptions` (three items), `card { eyebrow, title, body }`, `stats` (three fixed demo numbers, labeled as demo on the page), `dialog { trigger, title, body }`, `sheetTrigger`, `menu { trigger, items }` (three items linking to the edition home), `faq` (three `{ question, answer }`), `tableLabels { token, light, dark, ratio, pass }`, `accentTrial { heading, amber, coral }`. Demo numbers never come from site settings, so the preview cannot show numbers that look real.

**State transitions**: none (component open and closed states are local UI state inside React Aria).

**API surface** (no HTTP routes; the surface is components, one route and one helper):

| Surface | Kind | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/<edition>/design` | GET page | `edition` root param | preview HTML, `robots: { index: false }` | public outside production | 404 on production (`VERCEL_ENV`), 404 unknown edition |
| `cn(...inputs)` | function | class values | merged class string | none | none |
| Components in the table above | React components | props listed | HTML with tokens applied | none | dev throw on `#` or empty `href` |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| Render any page | `lang`, `dir` | `getEdition()` (spec 0003) |
| Render any page | body font stack | `:lang(ar)` or `:lang(en)` on `<html>`, from the edition's locale |
| React Aria behavior | locale and direction | `UiProvider` `locale`, derived in the layout from `getEdition().locale`: `ar` → `ar-u-nu-latn`, `en` → `en` |
| React Aria links | client navigation | `RouterProvider` `navigate` = `useRouter().push` from `next/navigation`, inside `UiProvider` |
| Wordmark | brand text | `getSiteSettings(locale, market).brandShort` (the existing `siteSettingsQuery`, tag `siteSettings`, locale and market from `getEdition()`); `null` on a failed read |
| StatRow | three numbers | `siteSettings.stats.projects`, `.yearsExperience`, `.clients`, read by the page; all three or `null` |
| Stat | formatted number | `formatNumber(locale, value)` in `src/lib/i18n/dictionary.ts` (`ar-u-nu-latn` or `en`) |
| Skip link, close, new tab text, stat labels, required marker, menu label | UI text | the `ui` keys in `src/lib/i18n/dictionaries/{ar,en}.ts` (typed, a missing key fails typecheck) |
| Contrast test and preview ratios | hex per token per block | `resolveTokens(css, block)` over `globals.css`; pairs from `contrastPairs` |
| Arabic fallback metrics | `size-adjust`, `ascent-override`, `descent-override` | tuned by hand in step 3 against Segoe UI and Tahoma until the AC-16 layout shift check passes, then written into `globals.css` |
| Field error text | message | passed in by the calling feature from its dictionary keys; the component renders what it gets |
| Preview page | demo copy | `design/fixtures.ts`, typed `Record<Locale, PreviewCopy>` |
| Preview page gate | environment | `process.env.VERCEL_ENV` (unset locally, `preview` on Preview, `production` on Production; set by Vercel) |
| Preview contrast labels | ratio numbers | computed from `contrastPairs` at render, same function the test uses |
| Accent hex | color | the `--accent` tone variable in `globals.css` (exposed as `--color-accent` through `@theme inline`), pointing at one primitive; during the trial the preview page shows both primitive hexes, after AC-14 only the chosen one exists |
| Focus ring, link, highlight colors | colors | semantic tokens remapped by `data-tone` and `data-door` |

**Key invariants**:

- Components use semantic tokens only; primitives and hex appear only in `globals.css`.
- Accent, turquoise and coral are never text, and never a control's only boundary, on the light tone.
- No `letter-spacing` on Arabic text. Negative tracking is a Latin display rule only (`:lang(en)`).
- `clip-path` never sits on a focusable element; facet cuts live on background layers, and under forced colors they become a square border.
- `overflow: hidden` never sits on a box that contains a focusable element.
- Core and content components never import from `react-aria-components` and never use `"use client"`. Component functions (icons included) are never passed as props into client components; elements are.
- Every text pair a component can produce is in `contrastPairs`, and the test passes.
- No component renders an empty box, a placeholder image, or a link to `#`.
- Digits are Latin, and numbers in Arabic text sit in an LTR isolate.
- Physical direction classes stay banned (spec 0003 AC-13); new class strings go through `cn` or `cva` so the lint rule sees them.

**Security model**: everything is public and read only. No new data, cookies or third party requests (fonts are self hosted). The preview page shows only fixture text, never site settings or leads, and is a 404 on production. No compliance scope.

**Configuration required**: no new environment variables. The preview gate reads `VERCEL_ENV`, which Vercel sets on its own (`playwright.prod.config.ts` sets it to `production` for its build). New dependencies, at their current majors when installed: `react-aria-components` (a version that exports `RouterProvider` and `I18nProvider`), `@phosphor-icons/react` (with the `/ssr` entry), `class-variance-authority`, `clsx`, `tailwind-merge` v3 (v2 does not understand Tailwind v4). Before relying on `@layer components` classes and `@theme inline`, step 2 confirms they compile through the project's `@tailwindcss/turbopack` loader rule in `next.config.ts`.

**Critical test scenarios**:

- Happy path: `/ar` and `/en` home placeholders render with the wordmark, the display heading in Alexandria, body in Plex, the proof line from `StatRow`, a working skip link, and zero axe violations; the same in `/sa` and `/sa-en`, verifies **AC-3**, **AC-5**, **AC-9**, **AC-15**
- Token contrast: the Vitest test passes on the real `globals.css`; the same `resolveTokens` and pair check run on a fixture CSS string with `ink-muted` dark set to `#5B7371` and report that pair as failing, verifies **AC-4**
- RTL mirror: on `/ar/design` the `sheet` Dialog's bounding box touches the left viewport edge, a facet element's computed `clip-path` is the RTL polygon, a `directional` icon has a negative x scale, and the `SelectField` popover's right edge lines up with its trigger's right edge; on `/en/design` the opposite sides, verifies **AC-8**
- Keyboard: Tab reaches every control on `/en/design` in order and each has a non `none` computed `outline-style` on focus; Dialog traps focus, Escape closes it and focus returns to the trigger; a `<summary>` toggles with Space; the down arrow moves through `Menu` items, verifies **AC-9**, **AC-11**
- Failure case: Vitest renders `StatRow` with one number missing and `MediaFrame` with no child, and both return nothing; `Button href="#"` throws with `NODE_ENV=development` and renders plain text otherwise, verifies **AC-10**
- No JS: with JavaScript disabled, `/ar/design` has the Disclosure answer text in the HTML and an exclusive group closes the first item when the second opens, and the home placeholder shows its heading and proof line, verifies **AC-11**, **AC-15**
- Production gate: `npm run test:e2e:prod` (built with `VERCEL_ENV=production`) gets 404 on `/en/design`; `npm run test:e2e` (dev) gets 200 with a `noindex` robots meta, verifies **AC-13**
- Settings: with `forcedColors: "active"` emulated, focused controls keep a visible outline and facet elements have a 1px solid border; with `reducedMotion: "reduce"` emulated, computed `transition-duration` is `0s` on Button and Dialog; at a 320px viewport with the root font size set to 200% (`html { font-size: 200% }` injected, the usual stand in for text zoom), `document.documentElement.scrollWidth` is not larger than the viewport width, verifies **AC-12**
- Fonts: a Playwright run of `/ar` and `/en` records no request to Google font hosts and at most 5 font responses each; a `PerformanceObserver` on a 360px viewport sums layout shift to 0.1 or below, verifies **AC-5**, **AC-16**
- Merge: `cn("text-ink", "text-display-1")` keeps both classes and `cn("text-ink", "text-ink-muted")` keeps only the last, verifies **AC-2**, **AC-7**

## Build plan

Tracer Bullet: the first slice runs one thin thread from tokens and fonts through the edition layout to a real page (the home placeholder) in both languages and both directions, checked by axe and the contrast test. Later slices thicken the system: the preview page and content blocks, then the React Aria parts, then the settings and the final checks. The accent lock is the last step, because it needs the owner's choice.

1. Install `class-variance-authority`, `clsx`, `tailwind-merge` v3, `@phosphor-icons/react` (no `--force`); add `src/lib/cn.ts` with `extendTailwindMerge` (the semantic color and type level names), plus its Vitest cases, satisfies **AC-2**, **AC-7**
2. Rewrite `globals.css`: the `@theme` resets, named primitives, plain tone variables on `:root` (with `color-scheme: dark`), the `[data-tone="light"]` and `[data-door]` remaps, `@media (prefers-contrast: more)` inside each tone block, the `@theme inline` mapping for colors, fonts and the type scale, the `:lang(ar)` size and line height overrides, the Latin only tracking, spacing, container and facet tokens; remove the scaffold `prefers-color-scheme` block. First confirm `@theme inline` and `@layer components` compile through the `@tailwindcss/turbopack` rule. Add `resolve-tokens.ts`, `tokens.contrast.ts` and the Vitest contrast test (real file plus fixture strings), satisfies **AC-2**, **AC-3**, **AC-4**
3. Set up `next/font/google` in `[edition]/layout.tsx`: Alexandria (variable, `arabic` and `latin`), Plex Sans Arabic and Plex Sans at 400 and 600 (variable if offered), `display: "swap"`, the variable names from AC-5, `preload: false` on each language's secondary face (chosen from `getEdition().locale`), `adjustFontFallback: false` on the Arabic faces plus the hand written fallback `@font-face`; put the variable classes on `<html>`; tune the fallback metrics until the layout shift check passes, satisfies **AC-5**, **AC-16**
4. Add `formatNumber` to `dictionary.ts`, the `ui` dictionary keys in both languages, and `getSiteSettings` in `src/sanity/lib/site-settings.ts`; build the core components (`Container`, `Section`, `Heading`, `Text`, `Button`, `TextLink` with `textLinkStyles`, `Icon`, `VisuallyHidden`, `SkipLink`, `Wordmark`) and `Stat`, `StatRow`, including the facet classes Button needs; rebuild the home placeholder with them (`SkipLink`, `<main id="main">`, `Wordmark` under `<Suspense>`, the proof line sentence plus `StatRow`, switches styled with `textLinkStyles`); update `e2e/home-proof-line.spec.ts` for the new markup across all four editions, satisfies **AC-3**, **AC-6**, **AC-7**, **AC-8**, **AC-9**, **AC-10**, **AC-15**
5. Add the preview page at `[edition]/(pages)/design/` with the `VERCEL_ENV` gate in the page body outside any `<Suspense>`, `robots: { index: false }`, no alternates, the typed fixtures, the token and contrast tables from `contrastPairs` and `resolveTokens` in labeled scroll regions, the type scale in both scripts and the accent trial on both tones; set `VERCEL_ENV=production` in `playwright.prod.config.ts`'s build, satisfies **AC-4**, **AC-12**, **AC-13**
6. Build the content blocks (`Card`, `MediaFrame`, `Tag`, `FacetDivider`) and the server `Disclosure` and `DisclosureGroup` on `<details>`; show every variant on the preview page, satisfies **AC-3**, **AC-7**, **AC-8**, **AC-10**, **AC-11**
7. Install `react-aria-components`; add `UiProvider` (`I18nProvider` plus `RouterProvider`) to the edition layout around `{children}`; build `TextField`, `SelectField`, `CheckboxField`, `Dialog` (modal and sheet), `Menu` with the disabled and invalid states; show every state on the preview page, satisfies **AC-7**, **AC-8**, **AC-9**
8. Add the visitor settings rules in `globals.css` (`prefers-reduced-motion`, `forced-colors` with the square border fallback for facets, `prefers-contrast: more`); restyle the edition not found pages with the system without changing their status or body rules from spec 0003 (the constant fallback HTML stays as is), satisfies **AC-12**, **AC-15**
9. Write `design.md` (everything in AC-1, with the accent marked as on trial); add the Playwright checks from Critical test scenarios: axe on `/<edition>/design` and the home placeholder in all four editions, keyboard, RTL mirror, forced colors, reduced motion, 320px at 200% root font size, font hosts and count, layout shift, the production gate and the no JS check, satisfies **AC-1**, **AC-8**, **AC-9**, **AC-11**, **AC-12**, **AC-13**, **AC-16**
10. Accent lock: deploy a Vercel preview, the owner compares amber and coral on `/ar/design` and `/en/design` and picks one (amber by default if no choice is recorded); set `--accent`, delete the other primitive and the trial block, update `contrastPairs`, `design.md` (choice, date, default or chosen) and the preview page, satisfies **AC-14**

## Consequences

**Positive**:

- Every later page (features 9 to 31) builds from one token set and one component set, so the look stays consistent and no page invents a color or size.
- Contrast is enforced by a test, not by memory; a token change that breaks AA fails CI.
- Static parts ship no JavaScript, which helps the weak connection rule; React Aria loads only where a form or overlay appears.
- Arabic gets its own type rules (line height, no tracking, its own first font) instead of a mirrored English page.
- The accent is chosen by looking at the real system, as `prd.md` asks.

**Negative / tradeoffs**:

- Three font families are more to download than one; AC-16 caps it, but adding weights later needs the same budget check.
- React Aria Components is a large library; each client island that uses it adds weight, and its styling API (render props, data attributes such as `data-focus-visible`) is a learning curve.
- Dark first means every new section must decide its tone on purpose; long text on dark is harder to read, so case studies and legal pages should use light sections.
- Removing Tailwind's default palette means quick one off colors are impossible without adding a token (on purpose, but slower for experiments).
- Fluid type with `vw` inside `clamp()` grows less than plain rem under browser zoom; AC-12 checks 200% zoom, but large display sizes need watching.
- The accent stays undecided until the last step; anything built in parallel must use the `accent` token, never a hex.

**Neutral**:

- The Studio (`/studio`) keeps Sanity's own styling; this system does not touch it.
- Motion (smooth scroll, transitions beyond simple hover and open states) is feature 6; components only expose the hooks (`data-*` states) it can animate.
- The logo redraw (deferred) later swaps the `Wordmark` for the V mark plus name, with no API change beyond an optional mark.

## Follow-up

- [ ] Install the two Agent Skills the engineer chose that failed to install (git ran out of memory while cloning): `web-styling-cva` (`npx skills add agents-inc/skills --skill web-styling-cva -a claude-code`) and `accessibility` (`npx skills add addyosmani/web-quality-skills --skill accessibility -a claude-code`). Try again when the machine has more free memory, or install by hand from the repo folder.
- [ ] Root `AGENTS.md` `## Agent skills` should list `react-aria-components` (`grahamcrackers/skills`, `.claude/skills/react-aria-components/`), and its `Declined:` line should add the community Phosphor CLI skill (`lasaths/phosphor-icons`) and the Tailwind design system skill (`wshobson/agents`). `/sync` owns that edit.
- [ ] The stack and conventions lines in root `AGENTS.md` should gain: tokens only in `globals.css`, semantic tokens in components, `cn`/`cva` for class strings, React Aria only in client components, Phosphor from `/ssr` in server components, Latin digits, dark first with `Section tone`. A nested `src/components/ui/AGENTS.md` should hold the component conventions. `/sync` owns those edits.
- [ ] The brand line in root `AGENTS.md` and the open point in `prd.md` still say the accent is undecided; update both once AC-14 is done.
- [ ] Feature 7 (SEO) must keep `/<edition>/design` out of `sitemap.xml` and `llms.txt`.
- [ ] Feature 6 (motion) builds on these components' state attributes and must keep AC-12 and AC-16 true.
- [ ] Spec 0003's note "Digits stay Latin until feature 5 decides" is now settled as Latin; the comment in `src/lib/i18n/dictionaries/ar.ts` (if any) can drop the "until" wording during step 4.
- [ ] If a design tool file is made later (Figma or a Claude Design project), it mirrors `design.md`; record its link in `design.md`.
