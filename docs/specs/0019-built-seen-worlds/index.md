# 0019. Built and Seen worlds: two door templates, door accents and motion, brand glyphs and anti template rules

**Date**: 2026-12-18
**Status**: In Progress

## Summary

Built (tech) and Seen (media) stop being one page template with a color swap. Built becomes a "live schematic": a page that reads like a working engineering drawing, with a measured grid, mono labels and the logo's V drawn as a blueprint. Seen becomes a "screening room": letterboxed film frames, an iris (the logo's eye) that opens onto the work, and services as film chapters. Each door gets its own accent (amber for Built and the shared pages, coral for Seen), its own motion feel, its own templates for the overview and service pages, and a mini preview on the home page. The same spec adds our own drawn glyphs (small icons) for the doors and every service, and the written rules that keep every later page from looking like a template.

## Structure

This is an umbrella spec (one decision split into parts). This `index.md` holds the shared contract every part builds on (tokens, accents, motion, fonts, crossings, the data model). The parts:

- [0001-door-pages.md](0001-door-pages.md): the Built and Seen overview pages, the two service page templates and the home door panels (feature 34).
- [0002-brand-glyphs.md](0002-brand-glyphs.md): the drawn glyph set (door marks, brand glyphs, one glyph per service) and where it replaces library icons (feature 35). Superseded by [0020 brand art system](../0020-brand-art-system/index.md).
- [0003-anti-template-rules.md](0003-anti-template-rules.md): the rules written into `design.md` and the automated checks that enforce the ones code can catch, plus the stand in media rule (feature 36).

The approved visual source for both worlds is the Claude design canvas "Future Vision · Built page mockup" (artboards **Built A · Live schematic** and **Seen A · Screening room**), approved by the owner on 2026-12-18. The canvas is the look to match; this spec is the contract. Where they differ (Arabic first, real content, phones, motion levels), the spec wins.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:

- As a company looking for a website or a system, I want the Built pages to feel precise and engineered, so I trust that what they build will work.
- As a brand looking for media, I want the Seen pages to feel like a private screening, so I feel the quality of the work before I read a word.
- As a visitor moving between the doors, I want the crossing to feel like going through a door, so the two sides read as two studios under one roof.
- As an editor, I want every new field (layers, specs, deliverables, stills, reels, steps, glyphs, the Seen hero image) in Sanity, in both languages, so I never need a developer to change a page.
- As a visitor on a weak phone or with reduced motion, I want both worlds to load fast and stay calm, so the design never costs me time or comfort.

**Acceptance criteria** (shared contract; the parts add their own, prefixed `D` for door pages, `G` for glyphs, `R` for rules):

- **AC-1**: Accents split by world, not by the `data-door` attribute (shared pages already use `data-door="seen"` on some sections, such as the home testimonials and Gulf band and the about commitments, and those stay amber). `globals.css` keeps `--accent` as amber (`--color-amber-400`) on `:root` and adds a `main[data-world="seen"]` override that sets `--accent` to coral (`--color-coral-400`) and `--on-accent` to `--color-ink-950`. The header lives outside `<main>`, so it takes coral with `body:has(main[data-world="seen"]) .site-header { --accent: var(--color-coral-400); }`, the same `:has` pattern the header bar already uses. Built and every shared page (home, about, contact, work, case studies, Gulf clients, not found) use amber. Inside a Seen page the header quote button, the Seen highlights and every accent fill are coral. The comments in `globals.css` that lock the accent to amber and call coral unused (spec 0004) are replaced by a comment pointing at this spec. The contrast test (`contrastPairs`) gains the coral pairs for the Seen door on dark and on light (coral as a fill with ink text only, never as text on light), and passes.
- **AC-2**: Door motion tokens. `src/lib/motion/tokens.ts` gains a `door` group with two sets, mirrored as CSS variables under `[data-door="built"]` and `[data-door="seen"]` (and checked by `tokens.test.ts` like the existing tokens):
  - Built: `duration.base` 320 ms, `duration.draw` 1400 ms, `ease` `cubic-bezier(0.7, 0, 0.3, 1)`, `stagger` 40 ms.
  - Seen: `duration.base` 900 ms, `duration.draw` 2400 ms, `ease` `cubic-bezier(0.22, 1, 0.36, 1)`, `stagger` 120 ms.
  Door components read only `--door-*` variables (`--door-duration-base`, `--door-duration-draw`, `--door-ease`, `--door-stagger`), never a raw value. Shared pages keep the existing tokens.
- **AC-3**: The mono face. `src/app/(site)/[edition]/layout.tsx` adds `IBM_Plex_Mono` through `next/font/google`: `latin` subset, weight `500` only (one file), `display: "swap"`, `preload: false`, variable `--font-plex-mono`, mapped in `@theme inline` to `--font-mono`. Mono is used only inside `main[data-world="built"]`, for Latin codes, indexes, digits in labels and the drawing labels. Arabic labels in the mono role use IBM Plex Sans Arabic at 600 with `font-variant-numeric: tabular-nums` and never get `letter-spacing`. Seen pages never use mono: their label role ("Chapter 01", credits roles, captions) is Plex Sans (Latin) or Plex Sans Arabic at 600 with `tabular-nums`, which keeps Seen inside the 5 file budget and keeps mono as Built's own voice. On Built pages the first view requests at most 6 font files (the 5 file budget plus the mono file); every other page keeps the 5 file budget and requests no mono file in its first view. The layout shift rule (0.1 or less on a 360px screen) still holds on Built pages.
- **AC-4**: Themes. Both worlds work in the dark default and in the visitor's light theme (spec 0011). Built follows the theme: on light it is ink lines on paper (turquoise only as decoration). Seen's hero, its chapter reel and its film frames are pinned dark in both themes (a screening room stays dark, `data-tone="dark"` on those sections); its text sections follow the theme, and in them any coral role or caption text turns to `ink` on light (the same rule `--highlight` already follows), so coral is never text on paper. Components never name primitive colors (the `design-rules.test.ts` rule); `globals.css` adds semantic world tokens, set per tone and theme: `--drawing-line`, `--drawing-face`, `--drawing-label` (Built drawings: turquoise and teal on dark, ink and deep teal on light), and `--iris-scrim` (ink 950 at 86%), `--iris-ring` (turquoise), `--letterbox` (pure black) for Seen. Every text pair in both worlds and both themes passes the AC-4 contrast rule of spec 0004, and the new pairs join `contrastPairs`.
- **AC-5**: Door crossings. `PageTransition` (the existing React `ViewTransition` wrapper in the layout) picks a crossing from the origin page's door and the destination page's door, at the `full` motion level only. It knows the door of every path without a request: `/built` and `/seen` from the path, a service page from a slug to door map built from `navServicesQuery` (already loaded for the shell) and passed in as a prop, everything else is shared. It keeps the previous path in a ref to know the origin. The crossings are CSS keyframes on `::view-transition-new(root)`, picked by a class set on `<html>` just before the transition starts:
  - Into a Built page from any page that is not Built: the V's four facets slide in from their exploded positions and assemble, as four mask layers on the new page (one per facet, from `vFacets`) with animated `mask-position`, using the Built door tokens.
  - Into a Seen page from any page that is not Seen: an iris opens, `clip-path: circle()` on the new page, growing from 0 to the screen diagonal, centered at 80% of the inline size and 40% of the block size (so on the end side, mirrored in RTL), using the Seen door tokens.
  - Between two pages of the same door, and into shared pages: the existing crossing (crossfade plus the small slide at `full`).
  If the V crossing proves unreliable during the build, it falls back to the iris for both doors, and that change is recorded in this spec. At `light` every crossing is the existing crossfade; at `still` there is none. The crossing never delays the new page's content in the DOM, never traps focus, and mirrors its direction in RTL (the logo itself is never mirrored). A browser without view transitions gets a plain navigation.
- **AC-6**: Data model. The Studio schema matches `## Feature design` (Data model sketch): the new `service` fields (`layer`, `specs`, `deliverables`, `stills`, `reel`, `glyph`), the new `siteSettings.doors.built.process`, `siteSettings.doors.seen.process` and `siteSettings.doors.seen.heroImage`, and the `standIn` and `standInSource` fields on `accessibleImage`. Fields shown for one door are hidden in the Studio for the other door (`hidden: ({document}) => document?.side !== "built"`) and their validation applies only on that door. The 2 to 6 step rule on the door `process` lists is a warning, not an error, so publishing site settings in production is never blocked while editors fill them (an empty list hides its section). `npm run typegen` is run and `types.ts` committed. The seed (`seed/seed.ndjson`) fills every new field for its Built and Seen services and both door step lists, in both languages, with `[Test]` text.
- **AC-7**: Every new text field is a `localeString` or `localeText` with `requireLocales`, so no page can show one language and miss the other. The pages read all new values through the GROQ queries named in the API surface (`src/sanity/lib/queries.ts`), each tagged with every `_type` it reads (listed there), so a publish refreshes the door pages, the service pages and the home page without a redeploy.
- **AC-8**: Spec 0008's three hero layouts and eight story blocks are retired by this spec. `docs/specs/0008-service-page/index.md` carries a note under its status line saying so, and its working parts (the route gate, metadata, structured data, sitemap, `llms.txt`, preview, related work, FAQ, the quote block, other services) stay in force and are reused by the door templates.
- **AC-9**: Performance. Mobile Core Web Vitals stay "good" on `/ar/built`, `/en/built`, `/ar/seen`, `/en/seen` and one seed service page per door in `/ar` and `/en`, measured by the spec 0005 AC-11 method (production build, Chromium 412 px, 4x CPU, slow 4G, cache off, median of 5 runs) at each motion level: LCP at most 2500 ms, CLS at most 0.1. The worlds add no new client component except the crossing logic inside `PageTransition`, the chapter reel's scroll buttons and the reel player (an existing `VideoPlayer`). The blueprint drawing, the iris, the grain and every door section are server rendered SVG and CSS.
- **AC-10**: Accessibility at every motion level and in both themes: axe reports zero violations on the pages in AC-9 and on the home page. Each page has one `<h1>`, then `h2` per section and `h3` inside. Decorative drawings (the blueprint V, the iris, the grain, the layer planes) are `aria-hidden="true"`. With reduced motion nothing draws, opens, slides or plays by itself: every element starts in its finished state.

## Decision

**Chosen option**: Option 1: two fixed door templates on shared tokens, with door accents, door motion tokens and door crossings.

Built and Seen get their own overview and service templates (Built A "Live schematic", Seen A "Screening room"), fed by new Sanity fields, while the shell, the logo, the type scale and the base components stay shared.

**Implementation skills**: `gsap-core` (`greensock/gsap-skills`, `.agents/skills/gsap-core/`) · `gsap-performance` (`greensock/gsap-skills`, `.agents/skills/gsap-performance/`) · `vercel-react-view-transitions` (`.claude/skills/vercel-react-view-transitions/`) · `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `playwright-best-practices` (`currents-dev/playwright-best-practices-skill`, `.agents/skills/playwright-best-practices/`)

## Feature design

**Data model sketch** (all on existing documents; no new document types, no Neon change):

| Document | Field | Type | Required | Rule |
|---|---|---|---|---|
| `service` | `layer` | string: `interfaces` · `logic` · `ground` | yes, Built only | hidden for Seen |
| `service` | `specs` | array of `{label: localeString (max 40), value: localeString (max 80)}` | no, Built only | 0 to 8 items |
| `service` | `deliverables` | array of `{title: localeString (max 60), text: localeText (max 160)}` | no | 0 to 8 items, both doors |
| `service` | `stills` | array of `accessibleImage` | no, Seen only | 3 to 12 when set |
| `service` | `reel` | `youtubeVideo` | no, Seen only | |
| `service` | `glyph` | string from the service glyph list in 0002 | no | missing means the door mark |
| `siteSettings.doors.built` | `process` | array of `{title: localeString (max 60), text: localeText (max 280)}` | no | 2 to 6 steps, a warning (AC-6) |
| `siteSettings.doors.seen` | `process` | same as Built | no | 2 to 6 steps, a warning (AC-6) |
| `siteSettings.doors.seen` | `heroImage` | `accessibleImage` | no | missing means the drawn eye (0001) |
| `accessibleImage` (object) | `standIn` | boolean, default `false` | no | see 0003, AC-R6 |
| `accessibleImage` (object) | `standInSource` | url | when `standIn` is true | the license page or the owner's source (0003, AC-R6) |

Existing links reused, unchanged: `work.services[] → service` (related work), `faq.services[] → service` (service FAQ), `service.coverImage` (still required, spec 0008).

**State transitions**: none.

**API surface**: no new route handler or server action. Pages and reads:

| Surface | Kind | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/[edition]/built`, `/[edition]/seen` | page (prerendered) | edition | the door overview | public | 404 if the edition is unknown (existing) |
| `/[edition]/services/[slug]` | page (prerendered) | edition, slug | the Built or Seen service template by `side` | public | 404 or redirect (spec 0008) |
| `/[edition]` home | page | edition | the two door panels | public | |
| `servicesListQuery` (extended with `layer`, `glyph`) | GROQ | side, market, locale | the door's visible services in edition order | server | tags: `service` |
| `doorWorldQuery` (new) | GROQ | side, market, locale | `siteSettings.doors.<side>.process`, `siteSettings.doors.seen.heroImage`, `showreel`, the selected work (0001, AC-D5 and AC-D9) | server | tags: `siteSettings`, `work`, `client`, `service` |
| `servicePageQuery` (extended) | GROQ | slug, market, locale | the new service fields; `doorServices` (every visible service of the same side in edition order: slug, title, summary, layer, glyph, coverImage), from which the page derives its index and "other services"; the door's `process`; related work; the service FAQ | server | tags: `service`, `siteSettings`, `work`, `client`, `faq` |
| `homePageQuery` (extended) | GROQ | market, locale | adds `seenHeroImage` (`siteSettings.doors.seen.heroImage`) for the Seen mini world | server | tags: existing plus `siteSettings` |

`siteSettingsQuery` keeps its `doors` shape (the two intro strings) unchanged, since the shell and `overview-page.tsx` read it; the new door data is read only through `doorWorldQuery`, `servicePageQuery` and `homePageQuery`. Work has a `market` field but the work list only orders by it (`marketOrder`), never filters; every work read here follows that same rule.

**Value sourcing** (shared values; the parts add their own tables):

| Action | Value produced / displayed | Source |
|---|---|---|
| Pick the door of a page | `built` or `seen` | the route (`/built`, `/seen`) or the published `service.side`; `<main data-world>` sits outside the draft swap, so in draft mode a changed `side` shows after publish (stega cleaned) |
| Accent color | amber or coral | `--accent`, set by `main[data-world]` (AC-1) |
| Motion timing | durations, easing, stagger | `--door-*` variables from `tokens.ts` (AC-2) |
| Crossing kind | V assemble, iris, crossfade, none | origin and destination doors (path, or the slug to door map from `navServicesQuery`) plus the `data-motion` level (AC-5) |
| World colors | drawing lines, faces, labels, iris scrim and ring, letterbox | the semantic world tokens in `globals.css` (AC-4) |
| Door steps | titles and texts | `siteSettings.doors.<door>.process` |
| All UI labels in the worlds (layer names, "Sheet 01 / 02", section names) | fixed words in both languages | new keys in `src/lib/i18n/dictionaries/{ar,en}.ts` under `ui.worlds` |

**Key invariants**:

- No page shows one language and misses the other (AC-7).
- No section renders empty: a section whose list resolves to nothing is not rendered.
- No number differs between pages or languages: shared numbers still come only from `siteSettings.stats`; indexes (S-01, Chapter 01, D-01) are derived from order, never stored. One accepted exception: indexes follow the edition's own service list, so on `/sa` and `/sa-en` (Saudi items first, Yemen only services hidden) an index can name a different service than on `/ar` and `/en`. Within one edition, both languages and every page agree.
- The logo and the V are never mirrored in RTL; layouts and directional glyphs are.
- Coral is never text on the light tone; amber and turquoise neither (spec 0004).
- No price anywhere; every call to action asks for a quote.

**Security model**: public, read only content pages. Sanity reads use the existing server side client and tokens; draft mode stays limited to editors (spec 0002). No lead data is touched.

**Configuration required**: none (no new environment variables).

**Critical test scenarios**:

- Happy path: `/en/seen` renders coral accents and the Seen template while `/en/built` renders amber and the Built template, in both themes, verifies **AC-1**, **AC-4**.
- Failure case: a Seen service with no `stills`, no `reel` and no related work renders its template with those sections absent and no empty band, verifies **AC-7** and 0001.
- Motion: at `still`, navigating from home to `/ar/built` shows no crossing and no drawing animation; at `full` the V assembles, verifies **AC-5**, **AC-10**.
- Budget: the first view of `/ar/built` requests at most 6 font files, `/ar/seen` and `/ar/about` at most 5 and no mono file, verifies **AC-3**.
- Shared pages stay amber: on `/en` the home testimonials band (`data-door="seen"`) shows amber, and the header quote button turns coral only on Seen pages, verifies **AC-1**.
- Saudi editions: `/sa/built` hides Yemen only services, renumbers S-0n for that edition, and hides a layer left empty, verifies **AC-D3** and the index invariant.
- Light theme: a pinned dark Seen band under the header keeps readable header text, and no coral text appears on paper, verifies **AC-4**.
- Crossing origin: from a Seen service page to another Seen service page, the existing crossing plays, not the iris, verifies **AC-5**.

## Build plan

Tracer Bullet (project default): one thin thread through every layer first (schema, query, page, both languages, levels, tests), then thicken door by door.

1. Shared foundation: the accent override and contrast pairs (AC-1), the door motion tokens with their test (AC-2), the mono font and budget check (AC-3), the theme rules for both doors (AC-4), the spec 0008 note (AC-8, already added on 2026-12-18), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**, **AC-8**
2. Schema and seed in one change: every field in the data model, door scoped hiding and validation, typegen, the seed values in both languages, the extended queries and tags, satisfies **AC-6**, **AC-7**
3. Thin thread: the Built overview end to end in `/ar` and `/en` (0001, AC-D1 to AC-D5), with axe, motion levels and the Web Vitals run, satisfies **AC-9**, **AC-10**, **AC-D1** to **AC-D5**
4. The Seen overview end to end (0001, AC-D6 to AC-D10), satisfies **AC-D6** to **AC-D10**, **AC-9**, **AC-10**
5. The Built service template (0001, AC-D11 to AC-D13), satisfies **AC-D11** to **AC-D13**
6. The Seen service template with the reel player (0001, AC-D14 to AC-D16), satisfies **AC-D14** to **AC-D16**
7. The home door panels (0001, AC-D17), satisfies **AC-D17**
8. The door crossings in `PageTransition`, satisfies **AC-5**
9. The glyph set and its rollout (0002), satisfies **AC-G1** to **AC-G6**
10. The rules in `design.md`, the automated checks and the stand in check (0003), including `shape` on every existing `Section` and removing the home hero's radial gradient so the checks pass on today's pages, satisfies **AC-R1** to **AC-R7**
11. `design.md` updated for the worlds (tokens, accents, components, motion), `DoorOverview` removed once nothing imports it, satisfies **AC-1**, **AC-2**, **AC-D1**

## Consequences

**Positive**:

- The two doors finally look like two studios; the 5 out of 10 "generic" score is addressed at its root (one template, one icon library).
- Editors gain real control: layers, specs, deliverables, stills, reels, steps and glyphs are all managed content.
- Retiring the eight story blocks removes a large amount of planned work from spec 0008 and keeps service pages inside their world.

**Negative / tradeoffs**:

- Built pages load one more font file (6 instead of 5 in the first view). Earlier in the conversation the mono face was described as staying inside the 5 file budget; that was wrong for Arabic pages, which already use all 5, so the budget is raised for Built pages only.
- Two templates per page kind double the visual surface to test (2 doors × 2 languages × 2 themes × 3 motion levels).
- Editors lose per service freedom: a service page can no longer pick its hero layout or compose blocks.
- The crossings add client logic to `PageTransition`, the one shared client component every page loads.

**Neutral**:

- The accent question in spec 0004 is settled (amber house and Built, coral Seen); spec 0004's AC-14 comment is replaced, not its token system.
- Feature 37 (retrofit) and the scope milestones of feature 9 change: the "Heroes and preview" and "Story blocks" milestones of feature 9 no longer apply.

## Follow-up

- [ ] `/scope`: update feature 9's milestones (drop the hero layouts and story blocks, keep preview), and point feature 37 at this spec.
- [ ] Settle the Arabic door words for the huge hero titles (`ما يُبنى` and `ما يُرى` are the defaults from the dictionary) and their size at 360px before build step 3: the `<h1>` is the likely LCP and layout shift element, and the Arabic words are much wider than "Built" and "Seen". The descriptive SEO wording stays in the visible description and the metadata title.
- [ ] `vercel-react-view-transitions` is installed under `.claude/skills/` but not listed in root `AGENTS.md`; its conventions apply to `src/components/motion/` and belong in `src/lib/motion/AGENTS.md`.
