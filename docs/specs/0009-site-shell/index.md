# 0009. Site shell: a door led header that turns into a facet island, and a managed footer

**Date**: 2026-10-21
**Updated**: 2026-12-23 (the bar now follows its own width, see the note above the acceptance criteria)
**Status**: In Progress

## Summary

Every page gets one header and one footer, rendered once in the edition layout and replacing the stopgap `EditionBar`. The header leads with the two doors, Built (ما يُبنى) and Seen (ما يُرى). Each door opens a panel of that side's live services, with a preview of the one under your pointer or focus. A "request a quote" button goes to WhatsApp until the contact page exists. At the `full` motion level, scrolling down turns the header into a small facet cut island in the corner. At `light` it hides on scroll down and comes back on scroll up. The footer carries the message, the shared numbers, the service columns, every contact channel and the switches. All of it comes from site settings and published services. Pages that don't exist yet join the navigation through one list in code, guarded by a test, so no link ever points to a missing page.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:
- As a business owner in Yemen or the Gulf, I want to see at once that Future Vision does two things (Built and Seen) and reach any service in two clicks, so I can find what I came for without hunting.
- As a visitor ready to talk, I want one clear "request a quote" action on every page, on the right number for my market, so I can start without looking for contact details.
- As an Arabic or English reader, or a Saudi visitor, I want to switch language or market and stay on the same page, so I never lose my place.
- As a visitor on a weak phone, or with JavaScript off, I want the navigation and footer to work as plain HTML, so the site never locks me out.
- As an editor, I want a new or hidden service to show up in, or drop out of, the menus and footer on publish, and the door intro lines to be editable, so the navigation never drifts from the content.
- As a developer shipping later pages (work, about, contact, legal), I want to add one entry to a list and have the page appear in the header and footer, so no page wires its own navigation.

**Width rule, since 2026-12-23.** The full nav did not fit at 1280px: labels wrapped, and on `/sa` the quote button left the screen. The bar now answers to its own width in `rem` (a container query on `.site-header`), so it also answers to larger text. Where a criterion below speaks of the bar's layout "below `lg`" or "from `lg` up", read it as follows. The panel previews and `--header-h` keep the real `lg` breakpoint.

- From `--container-nav` (78rem) up: the full nav, with the name without its trade line (`compactBrand`). The accessible name stays `brandShort`.
- Below it: the menu instead of the nav, with the whole `brandShort` from 42rem up and the compact name under that. The quote button keeps its label down to 48rem, then becomes the icon button.
- The door hints always show in the full nav on `/ar` and `/en`. The Saudi editions carry one more link, so theirs show from `--container-nav-wide` (88rem).
- No label in the bar ever wraps or leaves the screen, from 320px up and at 200% text. The scrim is painted behind the logo and the nav.

**Acceptance criteria**:
- **AC-1**: `src/app/(site)/[edition]/layout.tsx` renders `<SiteHeader />` after `SkipLink` and before `<PageTransition>`, and `<SiteFooter />` after it, so neither crossfades on navigation. This holds on every page under `[edition]` (home, service, design preview, both not found bodies) in all four editions. `EditionBar` is deleted: the home placeholder, the design page, the service page and `EditionNotFound` drop it. Pages keep their own `<main id="main" tabIndex={-1}>`. The home placeholder drops its `MotionSwitch` (it moves to the footer). The header and footer read published content only (no `draftMode()` read, no draft content), so every page stays prerendered and the header and footer text sits in the server HTML.
- **AC-2**: `src/lib/nav/items.ts` holds the one ordered list of navigation items for fixed pages, each `{ id, label, page, path, markets?, placement, group }`. `label` is a dictionary key under `ui.shell.nav`. `page` is the page file under `(pages)`. `placement` is `"header" | "footer" | "both"`. `group` is `"company" | "legal" | "door"` (a door item also carries `side`). A Vitest guard (`src/lib/nav/nav-contract.test.ts`) fails when an item's page file is missing, when two items share an `id` or `path`, or when a label key is missing in either dictionary. When this feature ships, the list holds no items, because no fixed page besides home exists yet (the brand link is home). Features 11 to 20 each add their entry when their page ships.
- **AC-3**: The header nav (`<nav aria-label={ui.shell.mainNav}>`) shows the Built door, then the Seen door, in reading order. Each door is a `<details name="site-door">` disclosure whose `<summary>` shows the door name (`ui.shell.door.built.name`, "ما يُبنى" / "Built"), its plain hint (`ui.shell.door.built.hint`, "التقنية" / "Tech") and its icon (Phosphor `Cube` for Built, `Eye` for Seen), tinted by its door (`data-door`, turquoise or accent). The open panel is a full container width band in the dark tone with the door's highlight. On the inline start side: the door's intro line (`siteSettings.doors.<side>.intro`), then a list of the door's services, each a link to `editionPath(edition, "/services/" + slug)` with its title. The list shows every service of the door. Past `max-height: min(60vh, 32rem)` it scrolls inside the panel (`overflow-y: auto`, a focusable scroll region per `design.md`). On the inline end side, from `lg` up: a live preview of the service under the pointer or keyboard focus (the first service by default). The server renders one preview per service for the first 8 services, stacked in one grid cell, each its `coverImage` in a `MediaFrame facet` at 4/3 through `SanityImage` (lazy, `sizes="(min-width: 64rem) 28rem, 0px"`) with the service summary under it. CSS alone picks the visible one: each list item and its preview share an index (`data-i`). `:has(li[data-i="n"] a:is(:hover, :focus-visible))` shows preview `n`, and with no match, preview 0 shows. No JavaScript is involved, so it works with JavaScript off. Services past the 8th show no preview, and the preview keeps the last shown one. Previews are `display: none` below `lg`, where the panel shows the list only.
- **AC-4**: Door behaviour: only one door is open at a time (the shared `name`). Enter or Space on the summary toggles it. With JavaScript, Escape closes the open door and returns focus to its summary, a click or tap outside closes it, and a pathname change closes it. `DoorEnhance` also closes the other door on `toggle`, for browsers without `<details name>` support. Tab moves from the summary into the panel's links in DOM order. Preview images are requested only once their door first opens (closed `<details>` content does not load lazy images). With JavaScript off, the doors open and close natively and every link works.
- **AC-5**: When the nav list holds a `door` item for a side (feature 11's overview page), that door's name becomes a link to the overview page. The toggle becomes a separate summary showing only the icon and chevron, with the accessible name `ui.shell.door.open(name)`, and the panel ends with a `ui.shell.door.viewAll(name)` link to the overview. Before then, the door is the disclosure alone.
- **AC-6**: A door with no services for the edition (published, `visible`, market fits, that `side`) does not render anywhere: not in the header, the island, the sheet or the footer columns. Nothing is logged, since an empty door is a valid content state and a server log would repeat on every prerender. No empty panel, chip or column ever renders.
- **AC-7**: The header carries one primary `Button` labelled `ui.shell.cta.label` ("اطلب عرض سعر" / "Request a quote"; never a price word). The pure helper `ctaTarget()` in `src/lib/nav/nav.ts` picks its target. When the nav list holds an item with `id: "contact"`, the target is that page's path in the edition. Otherwise it is `whatsappHref(whatsapp, ui.shell.cta.message)` with the edition's number (the Saudi override on `/sa` and `/sa-en`), opening in a new tab with `ui.opensInNewTab` in its accessible name. With neither, the button does not render and `console.error` logs it. Below `lg` (outside the island), it renders as an icon button: `WhatsappLogo` for WhatsApp, `ChatCircleText` for the contact page.
- **AC-8**: The header's language switch is `LanguageSwitch`, a link to the same page in the other language. It now passes `checkAlternate`, so on a page with no alternate in that language (the not found pages) it goes to that language's home, and the `toHome` prop is removed. The market control is a `<details>` disclosure. Its summary shows the current market name (`dictionary.market[market]`) and a chevron. Its panel lists the other market as an `EditionLink` with `checkAlternate` (the same page on that market, or its home when the page has none there), inside `<nav aria-label={dictionary.marketSwitchLabel}>`. With JavaScript, Escape and an outside click close it. With JavaScript off, it opens natively. Both switches set the `fv_edition` cookie as today. No switch ever redirects by location. Every `EditionLink` in the shell sits inside `<Suspense>`, with a plain `<a>` fallback carrying the edition home href (`editionPath(target)`), as `market-switch.tsx` does today, because `usePathname()` in the shared layout must not make pages dynamic. Without JavaScript on a not found page, the language link may point to the swapped missing path; that answers the other language's 404 with its own home link, which is accepted. `toHome` is removed from `EditionLink`, `LanguageSwitch` and `MarketSwitch`, and their tests are updated.
- **AC-9**: Header states at `light`, and with JavaScript before the full layer loads. The header is `position: fixed` at the block start. At scroll 0 it is transparent over the page's first section, with a fixed top scrim (`surface` at 70% fading to transparent) that keeps header text at 4.5:1 or more over any hero. After 48px of scroll it turns solid (`surface-raised` plus a 1px `line-subtle` rule). Scrolling down by 8px or more, once past twice the header height, hides it (`translateY(-100%)` over `duration.fast`). Scrolling up by 8px or more shows it. It never hides while focus is inside it, or while a door, the market menu or the sheet is open. When the page's first section is light toned (`main > section:first-child[data-tone="light"]`, read with CSS `:has()`), the header is solid from scroll 0. At `still`, it never hides, and the transparent to solid change is instant. With JavaScript off (`data-motion` absent), the header is `position: absolute`: it sits over the first section and scrolls away with the page, so it never covers content with a transparent background. The scroll listener is passive and throttled to one read per animation frame, and the state lives in `data-scrolled` and `data-hidden` attributes on the header, read by CSS. React never renders these attributes; `HeaderState` sets them on the DOM node. The header height for the thresholds comes from `header.offsetHeight`, read through a `ResizeObserver` (never a constant). A negative `scrollY` (iOS bounce) is clamped to 0. On mount, the state is computed from the current `scrollY` and applied without a transition, so a page restored deep in its scroll starts `solid`, with no flash. Where `:has()` is unsupported (`@supports not selector(:has(*))`), the header is solid from scroll 0.
- **AC-10**: The header height is one token, `--header-h`, in `globals.css`: `4rem` below `lg`, `4.5rem` from `lg` up. The bar is built to exactly that height. `html` sets `scroll-padding-block-start: var(--header-h)`, so a focused element or anchor target is never hidden under the header (WCAG 2.2, 2.4.11). `main` gets `padding-block-start: var(--header-h)` on every page, so no content sits under the header at scroll 0 whatever the first child is (not found, design preview, later pages). A hero that must run under the header (the service `fullBleed` hero, the future home hero) sets `data-hero="bleed"` on its section, which pulls it back with `margin-block-start: calc(var(--header-h) * -1)` and adds the same amount to its own block start padding, so its media runs edge to edge while its text stays clear.
- **AC-11**: The facet island, at `full` only. Scrolling down past twice the header height morphs the bar into a compact island (`data-header="island"`), anchored to the inline end, block start corner (top left in Arabic) at gutter distance. It uses GSAP Flip in `src/components/motion/full/header.ts`, over `duration.page` with `ease.out`, animating `transform` and `opacity` only, with no text drawn scaled or squashed. The island has `surface-raised` fill, the `facet-lg` corner cut through `FacetLayer`, and a 2px progress rule along its block end edge: page scroll progress as `scaleX`, from the inline start, in the `focus` color. From `lg` up it holds the brand mark (AC-14), a Built chip (`Cube`), a Seen chip (`Eye`) and a menu button (`List`). Below `lg` it holds the brand mark, the CTA icon button (AC-7) and the menu button. Every control is at least 44×44px with an accessible name (`ui.shell.door.chip(name)` for chips) and a visible label that appears on hover or focus beside it, as plain CSS (no tooltip library). A chip expands the island back to the full bar and opens that door, with focus moving to its summary. The menu button opens the sheet (AC-12). Scrolling up by 8px, the pointer entering the island, or focus entering it expands it back to the full bar. A hidden door (AC-6) has no chip. The server renders every island element (chips, CTA icon button, menu button, progress rule) inside the header, `display: none` while `data-header` is absent or `bar`. The full layer only sets `data-header`, runs Flip on existing nodes, and sets the progress rule's transform. It never adds or removes DOM nodes, and never writes inline styles React renders. When the level leaves `full`, the cleanup removes `data-header` and clears the Flip and progress styles, so the server DOM is back as it was, and the header falls back to AC-9 behaviour without a reload. Flip measures bounding boxes, so the morph mirrors in RTL without a sign flip.
- **AC-12**: The menu and the sheet. Below `lg`, the bar shows the brand, the CTA icon button and the menu. The doors, the market control and the language link in the bar are `display: none` below `lg`, and the menu is `display: none` from `lg` up (hidden copies always use `display: none`, never `visibility`, so they are never focusable or announced). The server renders the menu once, as a `<details>` (summary `ui.menu`) holding a `<nav aria-label={ui.shell.sheetNav}>` with, in order: each rendered door as a nested `<details>` (name, hint, intro, its service links, no preview), the nav items placed in the header, the CTA as a full width `Button`, `LanguageSwitch`, the market list, and `MotionSwitch`. It works as is without JavaScript. With JavaScript, the first activation of that summary (click, Enter or Space) is intercepted: `MobileMenu` imports the sheet chunk on demand (`next/dynamic`, never in the initial bundle) and opens the existing `Dialog variant="sheet"` with the same content (doors as `Disclosure`) and the same label. It sits at the inline end edge, focus is trapped, Escape and the close button close it, focus returns to the summary, and it closes on navigation. Later activations open the sheet directly. The `<details>` is never swapped out of the DOM, so there is no hydration mismatch. If the chunk fails to load, the `<details>` opens natively instead. The sheet receives only `{ slug, title }` per service and the door intro strings, never image data. In the island at any width, the menu button opens the same sheet.
- **AC-13**: The footer (`<footer>`), in the dark tone, holds in order:
  1. The signature line: `siteSettings.headline` (the Saudi override on `/sa` and `/sa-en`) as a `<p>` at `display-2` across the container (not a heading). `splitHeadline()` in `src/lib/nav/nav.ts` splits it at its first `…` (or `...`). The first part, with the ellipsis, takes the Built highlight; the second takes the Seen highlight. A headline without an ellipsis renders whole in `ink`. A V `FacetDivider` sits under it.
  2. `supportingLine`, then the proof line (`dictionary.proofLine(numbers)`) and `StatRow` with the same `projects`, `yearsExperience` and `clients` the home page shows. Both pages build the numbers through `buildStats(stats)` in `src/lib/stats.ts` (pure, unit tested), so the footer and home can never differ.
  3. Link columns (`<nav aria-label={ui.shell.footerNav}>`, each column headed by an `<h2>`): Built services and Seen services (titles linking to their pages, in `marketOrder` like the doors, the AC-6 rule applies), then a Company column from nav items placed in the footer with group `company`. A column with no links does not render.
  4. Contact: email (`mailtoHref`), phone (`telHref(phone)` in `src/lib/contact.ts`: `tel:` plus the digits, keeping one leading `+`; shown as stored, in a left to right isolate), WhatsApp (`whatsappHref(number)`, no message, new tab), each labelled from `ui.shell.contact.*`. Then social links (Phosphor icon per platform plus the platform name, `https` only, new tab, `rel="noopener"`). Then the city and country: `address.locality` in the page language plus `ui.shell.country.ye`.
  5. The bottom bar: `© <foundedYear>–<current year> <brandFull>` (digits in a left to right isolate), `LanguageSwitch`, the market list, `MotionSwitch`, then nav items with group `legal`.

  Any missing value drops only its own item. No footer link is ever `#` or empty, and nothing hints at a Saudi office: the address shown on `/sa` is the Yemen one.
- **AC-14**: The brand link (`<a>` to `editionPath(edition)`, accessible name `brandShort`, or `ui.shell.home` when settings are missing) shows `siteSettings.logo` through `SanityImage` (square, 40px, `alt` empty since the link carries the name) when set. Otherwise it shows `brandShort` as text in the display face. When a logo is set, it is the mark in every state and width. Without a logo, the compact states (the island, and the bar below `sm`) show `compactBrand(brandShort)`: the part before ` | ` ("فيوتشر فيجن" / "Future Vision"). When the logo redraw lands, editors upload it and nothing in the code changes.
- **AC-15**: Footer motion: at `full`, the signature line's `FacetDivider` draws in along the inline axis (mirrored in RTL) when the footer enters view, through the full layer, and the two headline parts fade in one after the other (`stagger`). At `light`, a CSS reveal. At `still`, everything sits in its final state. The headline text is always in the server HTML, never hidden before the layer loads (spec 0005 rules).
- **AC-16**: Data and refresh. `siteSettingsQuery` gains `"doors"` (`built` and `seen` intro lines in `$locale`), `"logo": logo{asset, hotspot, crop}` and `"city"` (`address.locality` in `$locale`). A door whose intro is missing (an older document) renders its panel with no intro line. The shell reads services through a new slim `navServicesQuery` (params `$locale`, `$market`; published, `visible == true`, `marketFilter`, `defined(side)`, `marketOrder`; projecting `slug`, `side`, `title`, `summary`, `coverImage` only), grouped by `side` with `groupBySide()` in `src/lib/nav/nav.ts`. Both reads carry their tags (`siteSettings`, `service`), so publishing, hiding or reordering a service, or editing a door intro, refreshes the header and footer on every page through the existing webhook, with no redeploy. When the services read fails, both doors and both columns are hidden and `console.error` logs it. When the settings read fails, the header still renders the brand link (AC-14 fallback), doors and switches, and the CTA and contact block are hidden.
- **AC-17**: Studio: `siteSettings` gains a `doors` group with `doors.built.intro` and `doors.seen.intro` (`localeText`, `requireLocales`, at most 140 characters per language, with the description "One line shown when the door opens in the menu"). The seed fills both in Arabic and English. `npm run typegen` runs and `types.ts` is committed. `queries.test.ts` covers the three new projections and `navServicesQuery` (hidden, market and side filters, order). The required rule only blocks publishing, so the existing singleton stays editable until both lines are filled.
- **AC-18**: Accessibility (WCAG 2.2 AA) in all four editions, at `full`, `light` and `still`: axe passes on the home placeholder and one service page with every door, the market menu and the sheet open. Landmarks are one `header`, one `footer` and named `nav`s. Every target is at least 44×44px (`summary` included). The focus ring shows on every control and is never clipped by a facet. Nothing scrolls sideways at 320px and 200% text. Forced colors keep island and panel edges visible. The island, the panels and the sheet mirror in RTL (the island sits top left in Arabic). The skip link is the first Tab stop and lands on `#main`. A Playwright contrast check reads the header text at scroll 0 over the home placeholder hero and each seed service hero (`split`, `fullBleed`, `oversized`) at `full` and `light`, at 4.5:1 or more.
- **AC-19**: Performance: the shell's own client modules in the initial bundle (`HeaderState`, `DoorEnhance`, `MarketMenuEnhance`, the `MobileMenu` interceptor), excluding the full layer and the on demand sheet chunk, add at most 8 KB gzipped to the page, measured as in spec 0005 AC-11. GSAP Flip loads only inside the full layer. The header never becomes the LCP element, and adds 0 to CLS (it is fixed or absolute from the first paint). Mobile Core Web Vitals stay "good" at each level on the home placeholder and a seed service page.
- **AC-20**: `design.md` gains a Shell section (the header states per level, the island, door panels, the sheet, the footer order, the nav list rule), and the design preview page shows the island and an open door panel in both directions. The four design skills named in Decision guide the visual pass, and `design.md` wins any conflict. You review the header (all states), the island, both door panels, the sheet and the footer on a Vercel preview (Arabic and English, mobile and desktop, `full` and `light`). The review is recorded in `verify.md`, with fixes until each is approved.

## Decision

**Chosen option**: Option 1: a code nav list plus CMS driven doors, built on native disclosures, with a header that adapts per motion level.

The shell renders once in the edition layout from published site settings and services. The doors and footer columns list live services. Every other page joins through a test guarded nav list in code. Doors, the market menu and the no JavaScript menu are native `<details>` disclosures, enhanced by small client components. The header hides and shows at `light` and morphs into a facet island at `full`.

**Implementation skills**: `gsap-react` (`greensock/gsap-skills`, `.claude/skills/gsap-react/`) · `gsap-core` (`greensock/gsap-skills`, `.claude/skills/gsap-core/`, for Flip) · `gsap-scrolltrigger` (`greensock/gsap-skills`, `.claude/skills/gsap-scrolltrigger/`, for the progress rule) · `gsap-performance` (`greensock/gsap-skills`, `.claude/skills/gsap-performance/`) · `react-aria-components` (`.claude/skills/react-aria-components/`, the sheet) · `sanity-best-practices` (`sanity-io/agent-toolkit`, `.claude/skills/sanity-best-practices/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`) · `playwright-best-practices` (`currents-dev/playwright-best-practices-skill`, `.claude/skills/playwright-best-practices/`) · design pass: `build-awwwards-quality-sites`, `high-end-visual-design`, `design-taste-frontend` (user skills, `~/.claude/skills/`) and `frontend-design` (the `frontend-design` plugin). `design.md` wins any conflict with them.

## Feature design

**Data model sketch** (one change: a new group in the existing singleton; nothing else is written):

| Entity | Field | Type | Rule |
|---|---|---|---|
| `siteSettings` (singleton, `_id: "siteSettings"`) | `doors.built.intro` *(new)* | `localeText` | required `ar` and `en`, at most 140 characters each |
| | `doors.seen.intro` *(new)* | `localeText` | required `ar` and `en`, at most 140 characters each |
| | `brandShort`, `brandFull`, `headline` (+ `sa.headline`), `supportingLine` (+ `sa.supportingLine`), `logo`, `address.locality`, `foundedYear`, `email`, `phone` (+ `sa.phone`), `whatsapp` (+ `sa.whatsapp`), `socialLinks[]`, `stats` | existing | read only |
| `service` (0..N) | `title`, `slug`, `side`, `summary`, `coverImage`, `market`, `visible`, `orderRank` | existing | read only; `visible == true`, market fits, grouped by `side`, `marketOrder` |
| nav item (code constant, `src/lib/nav/items.ts`) | `id` (unique), `label` (dictionary key), `page` (file under `(pages)`, must exist), `path` (unique), `markets?` (omitted means both markets, for every group including `door`), `placement`, `group`, `side?` (door only) | TypeScript | guarded by `nav-contract.test.ts` |

Relationships: the shell reads 1 `siteSettings` and N `service` items (split into two doors by `side`). Nav items reference page files, not documents.

**State transitions** (header, per page view; at `full`, `bar` and `island` are the visual forms):
- `top` (scroll under 48px; transparent unless the first section is light) → `solid` (scroll at least 48px) → `hidden` (`light`) or `island` (`full`) on scroll down past 2 × `--header-h` → back to `solid` on scroll up of 8px or more, focus inside, an open overlay, or (island) pointer enter.
- `still`: `top` ↔ `solid` only, instant.
- No JavaScript: static `absolute`, no states.
- Doors, market menu, no JavaScript menu: `closed` ↔ `open` (native `<details>`). At most one door open (`name="site-door"`). Any open overlay pins the header to `solid`.

**API surface** (no HTTP endpoints; server reads and components):

| Surface | Kind | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `siteSettingsQuery` (extended) | GROQ, cached, tag `siteSettings` | `$locale`, `$market` | + `doors{built, seen}`, `logo`, `city` | public, published | read fails → `null`, logged; AC-16 fallback |
| `navServicesQuery` (new, slim) | GROQ, cached, tag `service` | `$locale`, `$market` | `slug`, `side`, `title`, `summary`, `coverImage` | public, published | read fails → doors and columns hidden, logged |
| `buildStats(stats)` | pure, `src/lib/stats.ts` | `siteSettings.stats` | `{ projects, years, clients }` or `null` | n/a | missing value → `null` (no proof line) |
| `telHref(phone)` | pure, `src/lib/contact.ts` | stored phone | `tel:` + leading `+` and digits | n/a | none |
| `navItems` / `navFor(placement, group, market)` | pure TS | edition market | filtered, ordered items | n/a | guard test fails on a missing page |
| `groupBySide(services)` | pure | service list | `{ built: [], seen: [] }` | n/a | none |
| `ctaTarget({ items, whatsapp, edition, message })` | pure | nav items, number | `{ kind: "page", href } \| { kind: "whatsapp", href } \| null` | n/a | `null` → no CTA |
| `splitHeadline(text)` | pure | headline | `[first, second] \| [whole]` | n/a | none |
| `compactBrand(brandShort)` | pure | short name | part before ` \| `, or the whole | n/a | none |
| `copyrightYear()` | `"use cache"` with `cacheLife("days")` | none | current year | n/a | none |
| `SiteHeader`, `SiteFooter` | server components in `src/components/shell/` | edition | header and footer HTML | public | see AC-16 |
| `HeaderState`, `DoorEnhance`, `MarketMenuEnhance`, `MobileMenu` | client components in `src/components/shell/` | none (read the DOM and `useMotionLevel()`) | `data-*` state, close behaviour, the on demand sheet | n/a | sheet chunk fails → native `<details>` |
| `islandHeader(el)` | full layer, `src/components/motion/full/header.ts` | header element | morph, progress rule, cleanup | n/a | cleanup restores the server DOM |

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Header brand | logo image, or the short name | `siteSettings.logo` · `brandShort` (`$locale`) · fallback name `ui.shell.home` |
| Compact brand | shortened name | `compactBrand(brandShort)` |
| Door label, hint, icon | name, hint, glyph | `ui.shell.door.<side>.name`, `.hint` · Phosphor `Cube` / `Eye` (decided here) |
| Door intro | one line | `siteSettings.doors.<side>.intro` (`$locale`) |
| Door services | titles, links, order | `navServicesQuery` (`marketOrder`) · `editionPath(edition, "/services/" + slug)` |
| Door preview | cover, summary, which one shows | `service.coverImage`, `service.summary` · CSS `:has()` on the hovered or focused item's `data-i`, default 0 |
| Door overview link, view all | href, labels | nav item with `group: "door"`, `side` · `ui.shell.door.open(name)`, `.viewAll(name)` |
| CTA label | text | `ui.shell.cta.label` |
| CTA href | contact page, or WhatsApp link | `ctaTarget()`: nav item `id: "contact"`, else `whatsappHref(whatsapp, ui.shell.cta.message)` |
| Edition WhatsApp and phone numbers | numbers | `siteSettingsQuery` (`sa` override on `/sa`, `/sa-en`) |
| Language switch target | same page, other language | `swapEdition(pathname)`, or its home when the hreflang alternate is missing (`EditionLink checkAlternate`) |
| Market switch target and current name | same page, other market, label | `EditionLink checkAlternate` · `dictionary.market[market]` |
| Header state | `top` / `solid` / `hidden` / `island` | `scrollY` clamped at 0 and its direction (client), thresholds from `header.offsetHeight` (`ResizeObserver`), level from `useMotionLevel()`, first section tone via CSS `:has()` |
| Island progress | 0 to 1 | page scroll progress (ScrollTrigger in the full layer) |
| Footer signature | two tinted parts | `headline` (Saudi override) through `splitHeadline()` |
| Footer numbers | projects, years, clients | `siteSettings.stats` through `buildStats()` (shared with home), `formatNumber` for the locale |
| Footer columns | links | `groupBySide()` · `navFor("footer", "company")` |
| Contact links | mailto, tel, wa.me | `email`, `phone`, `whatsapp` through `mailtoHref`, `telHref`, `whatsappHref` |
| Social links | icon, name, URL | `socialLinks[]` · platform to Phosphor icon map in `src/components/shell/` |
| City and country | text | `address.locality` (`$locale`) · `ui.shell.country.ye` |
| Copyright | years, legal name | `foundedYear` · `copyrightYear()` · `brandFull` |
| Accessible names | labels | `ui.shell.mainNav`, `sheetNav`, `footerNav`, `ui.menu`, `ui.opensInNewTab`, `dictionary.marketSwitchLabel` |

**Interface copy** (new `ui.shell` keys; both dictionaries, typed by the shared shape; `name` is the door name in the page language):

| Key | Arabic | English |
|---|---|---|
| `home` | الرئيسية | Home |
| `mainNav` | التنقل الرئيسي | Main navigation |
| `sheetNav` | قائمة الموقع | Site menu |
| `footerNav` | روابط الموقع | Site links |
| `door.built.name` / `.hint` | ما يُبنى / التقنية | Built / Tech |
| `door.seen.name` / `.hint` | ما يُرى / الإعلام | Seen / Media |
| `door.open(name)` | `افتح قائمة ${name}` | `Open the ${name} menu` |
| `door.viewAll(name)` | `كل خدمات ${name}` | `All ${name} services` |
| `door.chip(name)` | `${name}: الخدمات` | `${name}: services` |
| `columns.built` / `.seen` / `.company` / `.contact` | خدمات التقنية / خدمات الإعلام / الشركة / تواصل معنا | Tech services / Media services / Company / Contact |
| `cta.label` | اطلب عرض سعر | Request a quote |
| `cta.message` (WhatsApp prefill) | مرحباً فيوتشر فيجن، أود طلب عرض سعر لمشروع. | Hello Future Vision, I'd like to request a quote for a project. |
| `contact.email` / `.phone` / `.whatsapp` | البريد / الهاتف / واتساب | Email / Phone / WhatsApp |
| `country.ye` | اليمن | Yemen |
| `progress` (island progress rule, `aria-hidden`, kept for tests) | تقدّم القراءة | Reading progress |

Nav item labels go under `ui.shell.nav.<id>` as each page ships. The prefill names no price, figure or promise.

**Key invariants**:
- Every link the shell renders answers 200 (or is an external `https`, `mailto:`, `tel:` or `wa.me` link). Never `#`, never empty, never a page that isn't built (nav guard plus the e2e link walk).
- The shell reads published content only, so every page stays prerendered.
- A door, chip, column or contact item with no content does not render.
- The footer numbers come from the same helper and the same `siteSettings.stats` as home.
- No price word, and no hint of a Saudi office, anywhere in the shell.
- Only `src/components/motion/full/` imports `gsap`. The island animates `transform` and `opacity` only, and its cleanup restores the server DOM.
- Directions are logical only; the island and panels mirror in RTL.

**Security model**: public, read only. The shell reads published Sanity content and writes nothing except the existing `fv_edition` cookie (through `EditionLink`) and `fv_motion` (through `MotionSwitch`). External links carry `rel="noopener"` and open in a new tab. Social URLs are limited to `https` by the schema. No personal data and no compliance scope.

**Configuration required**: none (no new environment variables or credentials).

**Critical test scenarios**:
- Happy path: in all four editions, the header shows both doors. Opening Built lists the seed Built services, its links land on 200 service pages, and the footer columns match. Verifies **AC-1**, **AC-3**, **AC-13**, **AC-16**.
- JavaScript off: doors, the market menu and the `<details>` menu open natively, every header and footer link is present and works, the header scrolls away. Verifies **AC-4**, **AC-8**, **AC-9**, **AC-12**.
- Market and language: on `/sa/services/<ksa-only>`, the market switch goes to `/ar` home and the language switch to `/sa-en/services/<ksa-only>`. On a not found page, the language switch goes to the other language home. Verifies **AC-8**.
- Empty door: hide every Seen service on `/sa` and publish. The Seen door, chip and column disappear there after the refresh, with no empty panel. Verifies **AC-6**, **AC-16**.
- CTA: with no contact item, the button is a `wa.me` link with the Saudi number on `/sa` and the Yemen number on `/ar`. Adding a `contact` item in a test fixture switches it to the page path. Verifies **AC-7**.
- Levels: at `light`, scroll down hides and scroll up shows the bar. At `full`, it becomes the island; a chip opens its door; focus inside expands it. At `still`, it never hides. Switching from `full` to `light` mid page restores the bar. Verifies **AC-9**, **AC-11**.
- Focus not obscured: tabbing through a long service page never puts the focused element under the header. Verifies **AC-10**, **AC-18**.
- Nav guard: an item whose page file is missing fails `nav-contract.test.ts`. Verifies **AC-2**.
- Failure: with the services read stubbed to fail, the header renders without doors and the page still answers 200. Verifies **AC-16**.

## Build plan

Tracer Bullet: milestone 1 is a plain but real header and footer through every layer (content, query, layout, all four editions, refresh, tests) that replaces `EditionBar` at once. Each later milestone thickens it and stays shippable. Start after feature 9's thin thread is merged, since this edits the service page.

**Milestone 1: thin thread**
1. Schema: the `doors` group on `siteSettings` with its rules; seed both intro lines in both languages; `siteSettingsQuery` gains `doors`, `logo`, `city`; the new `navServicesQuery`; typegen; query tests, satisfies **AC-16**, **AC-17**
2. `src/lib/nav/`: `items.ts` (empty list, types), `nav.ts` (`navFor`, `groupBySide`, `ctaTarget`, `splitHeadline`, `compactBrand`), `nav-contract.test.ts`; `src/lib/stats.ts` (`buildStats`, home switched to it); `telHref` in `src/lib/contact.ts`; unit tests for each helper; the `ui.shell.*` keys in both dictionaries per the Interface copy table, satisfies **AC-2**, **AC-7**, **AC-13**, **AC-14**
3. `SiteHeader` (brand link, doors as `<details>` with intro and service list, CTA, `LanguageSwitch` with `checkAlternate`, the market `<details>`, each `EditionLink` under `<Suspense>` with its plain fallback; `toHome` removed and its tests updated) and a first `SiteFooter` (columns, contact, social, city, bottom bar with copyright, switches, `MotionSwitch`), satisfies **AC-3**, **AC-6**, **AC-7**, **AC-8**, **AC-13**, **AC-14**
4. Wire the layout (header before `PageTransition`, footer after); delete `EditionBar` and its uses; drop `MotionSwitch` from the home placeholder; `--header-h` per breakpoint, scroll padding, the `main` offset and `data-hero="bleed"` on the service `fullBleed` hero; the header as `absolute` without `data-motion`, satisfies **AC-1**, **AC-9**, **AC-10**
5. Playwright in four editions: header and footer present, JavaScript off links, the switches on a service page and a not found page, the CTA number per market, the link walk (every shell link answers 200), the empty door on `/sa`; a production check that publishing and hiding a service updates the shell (the `@live` webhook check, run by hand), satisfies **AC-1** to **AC-8**, **AC-13**, **AC-16**

**Milestone 2: doors, states and the sheet**
6. `HeaderState` (passive scroll, `data-scrolled`, `data-hidden`, `ResizeObserver` thresholds, the clamp, the initial state on mount, the light first section rule and its `@supports` fallback, pinned while focused or open) and the transparent scrim; the `still` behaviour, satisfies **AC-9**
7. Door mega panels: the full width band, the scrolling list, the CSS driven preview stack (`SanityImage`, `MediaFrame facet`, first 8 services), `DoorEnhance` (Escape, outside click, close on navigation, focus return, closing the sibling door); the market menu enhancement; the AC-5 split label path, tested with a fixture door item, satisfies **AC-3**, **AC-4**, **AC-5**, **AC-8**
8. The `<details>` menu with its own `sheetNav` label and the width rules; `MobileMenu` intercepting the first activation and loading the `Dialog` sheet on demand (doors as `Disclosure`, header items, CTA, switches, `MotionSwitch`, `{slug, title}` only), with the native fallback when the chunk fails; the compact brand and CTA icon button below `lg`; Playwright for keyboard, focus trap, focus return and JavaScript off, satisfies **AC-7**, **AC-12**, **AC-14**

**Milestone 3: the island and the footer moment**
9. The island elements rendered by the server and hidden in bar mode; `src/components/motion/full/header.ts`: the Flip morph to the island and back on existing nodes only, the chips (with hover and focus labels), the progress rule (ScrollTrigger scrub), chip to door handoff, expand on pointer, focus or scroll up, cleanup through `stopFull()`; the phone island set, satisfies **AC-11**
10. The footer signature line at `display-2` with the split tint and the `FacetDivider`; the full layer draw and stagger, the CSS reveal at `light`, satisfies **AC-13**, **AC-15**
11. Playwright at `full` (island state, chips, expand, level change restoring the bar) and at `still`, satisfies **AC-9**, **AC-11**, **AC-15**

**Milestone 4: quality bar and sign off**
12. Axe at every level in four editions with every overlay open; the header contrast check at scroll 0 over each hero; target sizes, focus not obscured, 320px and 200% text, forced colors, RTL mirroring; the client size budget and Web Vitals runs per spec 0005 AC-11, satisfies **AC-18**, **AC-19**
13. `design.md` Shell section; the island and an open door on the design preview page, satisfies **AC-20**
14. The visual pass with the four design skills; your review on a Vercel preview recorded in `verify.md`; fixes until approved, satisfies **AC-20**

## Consequences

**Positive**:
- Every page gets real navigation, and every later page joins with one list entry; the guard makes a dead nav link a test failure, not a bug report.
- The doors carry the brand message structurally and stay true to the content: a service appears or disappears everywhere on publish.
- The whole shell works as plain HTML, so weak devices and crawlers get full navigation.

**Negative / tradeoffs**:
- The edition layout now reads `service`, so publishing any service refreshes every page's cache entry, not just service pages. That's acceptable at this content volume, but it's more refresh traffic.
- Editors can't preview draft changes to the door intros or service titles in the shell. The shell shows published content only, so the change shows after publish.
- The island is the most complex motion piece yet (Flip, scrub, focus handoff, cleanup). It needs the full Playwright pass at each level to stay safe.
- `<details>` panels can't animate their opening natively in every browser. The open state is instant at `still` and `light`, and only `full` adds motion.
- Menu labels live in code: renaming a nav item is a code change, not an edit in the dashboard.

**Neutral**:
- `EditionBar` and the `toHome` prop are removed. Spec 0003 AC wording about the not found switches now holds through `checkAlternate`.
- Spec 0008 AC-1's `EditionBar` line is superseded by AC-1 here once this ships.
- New folders: `src/components/shell/`, `src/lib/nav/`.

## Follow-up

- [ ] Feature 11 adds two `group: "door"` nav items (the Built and Seen overview pages). The doors then gain their label links and "view all" (AC-5) with no shell change.
- [ ] Feature 15 adds the `contact` nav item. The header CTA then switches from WhatsApp to the contact page (AC-7).
- [ ] Features 12, 14, 19 and 20 add their nav items (work, about, Gulf clients, legal and FAQ) as they ship.
- [ ] Feature 21: track `cta_click` (target kind), `market_switch` and `door_open` events once consent exists.
- [ ] Logo redraw: upload the square V mark to `siteSettings.logo`. The header and island pick it up (AC-14).
- [ ] The four design skills (`build-awwwards-quality-sites`, `high-end-visual-design`, `design-taste-frontend`, `frontend-design`) are user level and not listed in root `AGENTS.md` `## Agent skills`. They belong there (or in `design.md`) as the design pass skills, with the note that `design.md` wins.
- [ ] After this ships, `/sync` should note `src/lib/nav/` (the nav list rule) in root `AGENTS.md` and correct spec 0008 AC-1's `EditionBar` line.
