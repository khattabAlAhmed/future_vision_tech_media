# Scope: Future Vision | Tech & Media

The new bilingual (Arabic and English) company site for Future Vision, a tech and media studio serving companies and organizations in Yemen and the Gulf, under the message "نصنع ما يُبنى… وما يُرى / Built to work. Made to be seen." Every element is managed from a content dashboard, and the site proves the work instead of just describing it. Product source: `prd.md`.

**Build approach:** Tracer Bullet (each feature built end to end, from managed content through the page, both languages, SEO and speed, and working before the next one starts).
**Workflow:** Beta (after `/develop`, run `/check verify`, then `/test`). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (for example `· GA`) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

**Rules every page follows** (from `prd.md`, folded into each feature's Done when): Arabic RTL and English LTR at their own URLs (`/ar`, `/en`), switching language keeps you on the same page; no untranslated text; all content managed from the dashboard with a market setting (Yemen, Saudi Arabia, or all); main text present in the HTML without JavaScript; title, description and share image per page; Core Web Vitals "good" on mobile; a light version for weak connections and devices; WCAG 2.2 AA with reduced motion respected; no fake client logos, no numbers that differ between pages, no empty pages, no contact links pointing to `#`; no prices shown anywhere.

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| 1 | Stack & architecture | Foundation | done |
| 2 | Coding standards & tooling | Foundation | done |
| 3 | Content model | Foundation | done |
| 4 | Languages, RTL and market routing | Foundation | done |
| 5 | Design system & UI foundation | Foundation | done |
| 6 | Motion and adaptive performance | Foundation | done |
| 7 | SEO and AI readability foundation | Foundation | in-progress |
| 8 | Media delivery | Foundation | in-progress |
| 9 | Service page | Slice 1 | in-progress |
| 10 | Site shell | Slice 2 | in-progress |
| 11 | Built and Seen overview pages | Slice 3 | in-progress |
| 12 | Work listing and filter | Slice 4 | built, verify pending |
| 13 | Case study page | Slice 4 | built, verify pending |
| 14 | About page | Slice 5 | built, verify pending |
| 15 | Contact form and lead inbox | Slice 6 | built, verify pending |
| 16 | Home page | Slice 7 | built, verify pending |
| 17 | 3D V hero with light fallback | Slice 7 | in-progress |
| 18 | Saudi market version (/sa) | Slice 8 | built, verify pending |
| 19 | Working with Gulf clients page | Slice 8 | built, verify pending |
| 20 | Legal and FAQ pages | Slice 9 | planned |
| 21 | Analytics and cookie consent | Slice 9 | planned |
| 22 | Launch readiness | Slice 10 | planned |
| 23 | Smart assistant (Ask and Start a project) | Phase 2 | planned |
| 24 | Automatic geo personalization | Phase 2 | planned |
| 25 | Sector pages | Phase 2 | planned |
| 26 | Bundles page | Phase 2 | planned |
| 27 | On site AI agent | Phase 2 | dropped (merged into 23) |
| 28 | Before and after slider | Phase 2 | planned |
| 29 | Blog | Phase 3 | planned |
| 30 | Reports and guides | Phase 3 | planned |
| 31 | Saudi search content | Phase 3 | planned |
| 32 | Color theme (dark and light) | Foundation | in-progress |
| 33 | Brand mark and the rebuilt V | Urgent: Brand distinction | in-progress |
| 34 | Built and Seen worlds | Urgent: Brand distinction | in-progress |
| 35 | Brand art system | Urgent: Brand distinction | in-progress |
| 36 | Anti template design rules | Urgent: Brand distinction | in-progress |
| 37 | Retrofit of the built pages | Urgent: Brand distinction | planned |
| 39 | Main service pages | Slice 1 | in-progress |

## Foundations

### 1. Stack & architecture · done
The stack is already chosen in `prd.md` and a bare app scaffold exists. Record the decision in a spec and settle the open stack points (where client requests are stored outside the public content store, caching and usage limits, hosting plan before launch), then shape the scaffold to match.
**Done when:** the stack and its open points are recorded in a spec, and the scaffold boots, builds, and follows the decided layout.
- [x] Decide the stack (spec): `/architect stack & architecture`
- [x] Scaffold from the decision: `/develop stack & architecture`
spec [0001](../specs/0001-stack-architecture/index.md) · code in `src/`

### 2. Coding standards & tooling · done
Capture conventions and tooling from the real scaffold, then install lint, format, type strictness and pre commit checks.
**Done when:** root `AGENTS.md` reflects the real stack and conventions, and lint, format and pre commit run clean.
- [x] Capture conventions + tooling choices: `/audit`
- [x] Install lint, format, pre commit and CI: `/develop tooling`
code in `eslint.config.mjs`, `prettier.config.mjs`, `lint-staged.config.mjs`, `.husky/`, `.github/workflows/ci.yml`

### 3. Content model · done
The managed content shape every page reads: services, work, testimonials, bundles, sectors, team members, posts, site settings, each bilingual, with a market setting, visibility, ordering and a "show on home" flag. Shared numbers (projects, years, clients) live in one place.
**Done when:** every content type has Arabic and English fields, a market setting, show or hide, order, and per item SEO fields; the shared numbers are entered once and read everywhere; drafts by agents need human approval to publish.
- [x] Design it (spec): `/architect content model`
- [x] Build it: `/develop content model`
  - [x] Thin thread: shared objects, site settings singleton, first query, proof line on the scaffold page, seed, typed language pick and its lint guard (AC-1, AC-2, AC-7, AC-8, AC-9, AC-11, AC-16, AC-18, AC-19, AC-20)
  - [x] Listable types and shared rules: service, sector, market, visibility, order, slugs, SEO fallback (AC-3, AC-4, AC-5, AC-6, AC-10)
  - [x] Work, clients and testimonials with derived tech or media and the logo rule (AC-11 to AC-15)
  - [x] Team, FAQ, full seed and final checks (AC-1, AC-3, AC-17, AC-18, AC-19)
- [x] Verify it: `/check verify content model`
- [x] Test it: `/test content model`
spec [0002](../specs/0002-content-model/index.md) · code in `src/sanity/`, `seed/`

### 4. Languages, RTL and market routing · done
Arabic and English at their own URLs with correct direction, plus a fixed market URL (`/sa`) that works without any automatic redirect.
**Done when:** `/ar` renders RTL and `/en` LTR from the same code using logical start and end properties; switching language keeps the same page; `/sa` routes resolve; hreflang links every language and market version; no visitor is ever forced to redirect.
- [x] Design it (spec): `/architect languages, RTL and market routing`
- [x] Build it: `/develop languages, RTL and market routing`
  - [x] Edition thread: `src/lib/i18n/`, `[edition]` root segment for `/ar`, `/en`, `/sa`, `/sa-en`, market from the route, server rendered 404s through the proxy and a catch-all route handler, dictionaries and edition not found page (AC-1, AC-2, AC-3, AC-11, AC-12, AC-14; 404s per child spec [0003/0001](../specs/0003-languages-rtl-market-routing/0001-edition-not-found-pages.md)). Checked on a local production build and on a Vercel preview (child spec build plan steps 2 and 7)
  - [x] Alternates and switches: canonical, hreflang, `marketsFor`, language and market switches with the `fv_edition` cookie (AC-6 to AC-10)
  - [x] Root redirect and guards: `proxy.ts` on `/`, the `/sa/en` redirect, RTL lint rule, Vitest and Playwright across all four editions (AC-4, AC-5, AC-13, all ACs end to end)
  - [x] AC-5 rework: move the `/sa/en` redirect into `proxy.ts` as an exact lowercase check, drop `redirects()` and `caseSensitiveRoutes`, then check every casing on the Vercel preview (spec build plan step 10, AC-5)
- [x] Verify it: `/check verify languages, RTL and market routing`
- [x] Test it: `/test languages, RTL and market routing`
spec [0003](../specs/0003-languages-rtl-market-routing/index.md) · code in `src/lib/i18n/`, `src/components/i18n/`, `src/app/(site)/[edition]/`, `src/proxy.ts`

### 5. Design system & UI foundation · done
The visual language from `prd.md`: deep teal, turquoise, one accent (amber or coral, to settle by trial), dark and light backgrounds, Arabic and Latin type, wide luxurious spacing, geometric details from the V facets.
**Done when:** `design.md` covers type for both scripts, color tokens, spacing and base components; components work in RTL and LTR, handle focus and keyboard, and meet WCAG 2.2 AA contrast.
- [x] Design it (spec): `/architect design system & UI foundation`
- [x] Build it: `/develop design system & UI foundation`
  - [x] Thin thread: `cn`, tokens and tones in `globals.css` with the contrast test, the three fonts, core components and `StatRow` on the home placeholder in all four editions (AC-2 to AC-10, AC-15, AC-16)
  - [x] Preview page and content blocks: `/<edition>/design` with the production gate, token and type tables, accent trial, `Card`, `MediaFrame`, `Tag`, `FacetDivider`, `Disclosure` on `<details>` (AC-3, AC-4, AC-7, AC-8, AC-10, AC-11, AC-13)
  - [x] Forms and overlays on React Aria: `UiProvider`, text, select and checkbox fields, Dialog and sheet, Menu (AC-7, AC-8, AC-9)
  - [x] Visitor settings, not found pages, `design.md` and the full Playwright checks (AC-1, AC-8, AC-9, AC-11, AC-12, AC-13, AC-15, AC-16)
  - [x] Accent lock: the owner picks amber or coral on a Vercel preview, amber by default (AC-14). Amber locked 2026-10-18; coral kept as a one line switch at the owner's request
- [x] Verify it: `/check verify design system & UI foundation`
- [x] Test it: `/test design system & UI foundation`
spec [0004](../specs/0004-design-system-ui-foundation/index.md) · code in `design.md`, `src/components/ui/`, `src/app/(site)/globals.css`, `src/app/(site)/[edition]/(pages)/design/`

### 6. Motion and adaptive performance · done
Smooth scrolling, page transitions and small motion details, plus the rule that the site detects connection speed and device strength and serves a lighter version automatically.
**Done when:** motion runs only where the device can handle it; slow connections or weak devices get static images instead of 3D and heavy motion; reduced motion settings are honored; motion never pushes mobile Core Web Vitals out of "good".
- [x] Design it (spec): `/architect motion and adaptive performance`
- [x] Build it: `/develop motion and adaptive performance`
  - [x] Thin thread: level rules and head script, CSS levels and variants, lint rule, `MotionRuntime`, the switch and `Reveal` on the home placeholder in all four editions (AC-1 to AC-5, AC-7, AC-8, AC-10, AC-12)
  - [x] Page transitions and Lenis: `PageTransition` by level, the RTL aware slide, Lenis with anchors, keyboard and overlays (AC-5, AC-6, AC-7, AC-9, AC-14)
  - [x] Remaining pieces and docs: `SplitHeadline`, `PinSection`, `Magnetic`, `MediaCursor`, clean teardown, the design preview motion section, `design.md` Motion and the token tests (AC-2, AC-4, AC-7, AC-9, AC-13, AC-14)
  - [x] Web Vitals checks on a production build at each level, plus the full layer budget (AC-8, AC-11)
- [x] Verify it: `/check verify motion and adaptive performance`
- [x] Test it: `/test motion and adaptive performance`
spec [0005](../specs/0005-motion-adaptive-performance/index.md) · code in `src/lib/motion/`, `src/components/motion/`, `src/app/(site)/globals.css`, `src/app/(site)/[edition]/layout.tsx`, `design.md` (Motion)

### 7. SEO and AI readability foundation · in-progress
Search and AI reader basics built once and reused by every page.
**Done when:** each page gets a dashboard editable title, description and share image; `sitemap.xml` updates on its own when content is added or hidden; `robots.txt` is set, including the AI crawler decision; structured data covers the company, services, work, articles and FAQ; `llms.txt` is generated from managed content; pages are prebuilt and refresh when content changes. (Per spec 0006, the case study and article builders land with features 13 and 29.)
- [x] Design it (spec): `/architect SEO and AI readability foundation`
- [ ] Build it: `/develop SEO and AI readability foundation`
  - [x] Thin thread on the home page: company facts in site settings, `pageMetadata`, share images, layout title template, Production only indexing, Organization and WebSite JSON-LD, the route registry, `sitemap.xml` and `robots.txt` (AC-1 to AC-8, AC-10, AC-14, AC-17)
  - [x] Breadcrumb, service and FAQ builders, plus `llms.txt` (AC-9, AC-11)
  - [x] Redirects: the Studio type, matching, and the proxy, catch all and page check points (AC-12, AC-13)
  - [ ] Guards and live checks: the Vitest page contract guard, the Playwright sitemap walk, preview and Production webhook checks (AC-4, AC-7, AC-15, AC-16)
- [ ] Verify it: `/check verify SEO and AI readability foundation`
- [ ] Test it: `/test SEO and AI readability foundation`
spec [0006](../specs/0006-seo-ai-readability/index.md) · code in `src/lib/seo/`, `src/components/seo/`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/llms.txt/`, `src/app/api/redirects/`, `src/proxy.ts`, `src/sanity/schemaTypes/documents/redirect.ts`, `e2e/seo.spec.ts`

### 8. Media delivery · in-progress
How images and video reach visitors: compressed, sized per screen, light versions for slow connections, full videos on a custom styled player, and a short silent hero background clip hosted as a compressed file.
**Done when:** uploaded images and video get light versions automatically; images load at the right size per screen; full videos play in the custom player and adapt quality to the connection; the hero clip stays small and silent.
- [x] Design it (spec): `/architect media delivery`
- [ ] Build it: `/develop media delivery`
  - [x] Image thread: shared ratio map, the Sanity CDN loader and config, `lqip` in the image projection, `SanityImage`, the wide seed image, on the design preview page (AC-1 to AC-4)
  - [x] Studio rules and content: width warning, file size rule, the shared YouTube URL parser, `youtubeVideo` poster and duration, `ambientVideo`, `heroClip` and `showreel` in site settings, the seed clip and showreel (AC-5, AC-6, AC-14, AC-17, AC-18)
  - [x] Hero clip: `AmbientVideo` gated on the `full` level, the pause toggle, on the home placeholder and preview in all four editions (AC-15 to AC-17)
  - [x] Custom YouTube player: the facade, inline playback with custom controls, captions toggle (AC-9 as revised: follows YouTube's report), focus scoped shortcuts, dialog mode, one at a time and failure, tested on a stubbed API plus one `@live` check (AC-7 to AC-13, AC-21)
  - [ ] Captioned seed showreel: a public Future Vision video with captions in `siteSettings.showreel`, then `npm run seed` and `npm run test:e2e:live` (AC-9 `@live` guard, AC-18). Owed by you: the URL
  - [x] Accessibility and Web Vitals at every level, plus the Media section in `design.md` (AC-19, AC-20)
- [ ] Verify it: `/check verify media delivery`
- [ ] Test it: `/test media delivery`
spec [0007](../specs/0007-media-delivery/index.md) · code in `src/components/media/`, `src/lib/media/`, `src/sanity/lib/image-loader.ts`, `src/sanity/lib/image.ts`, `src/sanity/schemaTypes/objects/ambient-video.ts`, `e2e/media-*.spec.ts`

### 32. Color theme (dark and light) · in-progress
Dark stays the brand and every first visit's theme; the visitor can switch to light, and the choice is remembered. Asked for by the owner on 2026-12-04, after the design system shipped dark only.
**Done when:** a first visit is dark; a saved light choice paints light from the first frame; the toggle works by keyboard in both languages; both themes pass contrast and axe; pages stay prerendered.
- [x] Design it (spec): decided by the owner, recorded in spec 0011
- [x] Build it: `/develop color theme`
- [ ] Verify it: `/check verify color theme`
- [ ] Test it: `/test color theme`
spec [0011](../specs/0011-color-theme.md) · code in `src/lib/theme/`, `src/components/ui/theme-toggle.tsx`, `src/app/(site)/globals.css`

## Urgent: Brand distinction
Approved by the owner on 2026-12-18, after the design review scored the live build 5 out of 10 on looking generic. Built before the verify backlog (features 7 to 19), so those checks run once, on the final look.

### 33. Brand mark and the rebuilt V · in-progress
The real logo (the V's four facets and the eye) as a clean SVG, shown in the header and the island, and the hero's flat and 3D V rebuilt from the same geometry instead of the demo shape.
**Done when:** the header shows the logo mark beside the short name in all four editions; the hero's flat logo and 3D facets match `docs/design/brand/logo.svg`; the 3D facets land around the eye; nothing is mirrored in RTL.
- [x] Design it (spec): decided by the owner (the logo file), recorded in `design.md` (LogoMark); spec 0012 still describes the demo V and owes a note from `/architect`
- [x] Build it: `/develop brand mark` (branch `feat/brand-mark`)
- [ ] Verify it: `/check verify brand mark`
- [ ] Test it: `/test brand mark`
code in `src/components/brand/`, `src/components/hero/`, `src/components/shell/brand-link.tsx`, `docs/design/brand/`

### 34. Built and Seen worlds · in-progress
Built (tech) and Seen (media) become two distinct experiences inside one brand: each door has its own visual and motion language, while the shell, the logo and the tokens stay shared.
**Done when:** a visitor can tell a Built page from a Seen page with the color hidden (layout, type, motion and media treatment differ); both stay within the font and Web Vitals budgets, in both languages and at every motion level; the shared shell still reads as one company.
- [x] Design it (spec): `/architect Built and Seen worlds`, umbrella spec [0019](../specs/0019-built-seen-worlds/index.md) with its part [0019.1 door pages](../specs/0019-built-seen-worlds/0001-door-pages.md); Built A "Live schematic" and Seen A "Screening room" approved on the design canvas
- [x] Build it: `/develop Built and Seen worlds`
  - [x] Shared foundation: coral on Seen pages, door motion tokens, Plex Mono on Built, world color tokens, the spec 0008 note (AC-1 to AC-4, AC-8)
  - [x] Schema, seed and reads: the new service and door fields, stand in fields, typegen, the extended queries and tags (AC-6, AC-7)
  - [x] Overviews: the Built overview as the thin thread, then the Seen overview, with axe, motion levels and Web Vitals (AC-9, AC-10, AC-D1 to AC-D10)
  - [x] Service templates and home panels: the Built and Seen service pages with the reel player, the mini worlds (AC-D11 to AC-D17)
  - [x] Door crossings in `PageTransition` and `design.md` for the worlds (AC-5)
- [ ] Verify it: `/check verify Built and Seen worlds`
- [ ] Test it: `/test Built and Seen worlds`
spec [0019](../specs/0019-built-seen-worlds/index.md) · code in `src/components/worlds/`, `src/app/(site)/[edition]/(pages)/built`, `seen`, `services/[slug]`

### 35. Brand art system · in-progress
Art that could only be this studio's: every service is its own solid object in real light, both doors have an emblem, and every icon is redrawn as one family of solid shapes. The first version (spec 0020, drawn with flat triangles) was built, then turned down by the owner because the pieces looked alike.
**Done when:** all 16 service scenes, both emblems and the process, numbers, sector and state art are rendered in dark and light and within budget; no stock icon is left except other companies' logos; the country map matches the new look; the art is still with reduced motion; the old art is gone; and you have looked through the preview page and approved it. Checked without Playwright.
- [x] Design it (spec): `/architect brand art system`, [0021 brand art in real light](../specs/0021-brand-art-real-light/index.md) (supersedes [0020](../specs/0020-brand-art-system/index.md))
- [x] Build it: `/develop brand art system`
  - [x] The render studio, the export, `RenderedArt` and the website scene end to end (AC-3 to AC-9, AC-R1 to AC-R7)
  - [x] The icon family and the icon sheet, then icons, SVGs and the map across the site (AC-I1 to AC-I12)
  - [x] Both emblems with moving light, and the share images (AC-R12, AC-R14)
  - [x] The other 15 service scenes (AC-1, AC-2, AC-10)
  - [x] Process, numbers, sector and state art, the preview page, `design.md`, and removing the old system (AC-R8 to AC-R11, AC-11 to AC-13)
- [x] Looked through and approved by the owner (2026-12-24)
- [ ] Verify it: `/check verify brand art system`
- [ ] Test it: `/test brand art system`
spec [0021](../specs/0021-brand-art-real-light/index.md) · code in `art/` (studio and scenes), `src/components/brand/`, `src/components/maps/`
### 36. Anti template design rules · in-progress
Rules every later feature follows so the site never reads as a template, written into `design.md` and checked where a test can check them.
**Done when:** the rules are in `design.md` (the eyebrow pattern in at most one of three sections, no two consecutive sections of the same shape, no generic stand in copy as headings); stand in photos and video are allowed only in the Sanity development dataset and are listed for replacement through Sanity before launch; later specs cite the rules. Designed together with feature 34.
- [x] Design it (spec): `/architect anti template design rules`, part [0019.3 anti template rules](../specs/0019-built-seen-worlds/0003-anti-template-rules.md) of [0019](../specs/0019-built-seen-worlds/index.md)
- [ ] Build it: `/develop anti template design rules`
  - [ ] The rules in `design.md`, `shape` on every `Section`, the home gradient removed (AC-R1, AC-R2, AC-R7)
  - [ ] The Playwright and Vitest checks and the door template check (AC-R3 to AC-R5)
  - [ ] Stand in fields, the production block and `npm run check:standins` (AC-R6)
- [ ] Verify it: `/check verify anti template design rules`
- [ ] Test it: `/test anti template design rules`
spec [0019](../specs/0019-built-seen-worlds/index.md) · code in `design.md`, `src/components/ui/section.tsx`, `e2e/anti-template.spec.ts`, `scripts/`

### 37. Retrofit of the built pages
Bring the pages already built (home, overviews, service, work, case study, about, contact, Gulf clients, shell) in line with features 34 to 36.
**Done when:** every built page follows the new rules and its door's world; the existing browser tests pass, updated where the look changed on purpose.
- [ ] Build it: `/develop retrofit of the built pages` (after features 34 to 36 are designed)

## Slice 1: Service page

### 9. Service page · in-progress
The thinnest real thread through the whole stack: one service, entered in the dashboard, shown as its own page in both languages with SEO, sitemap entry and refresh on publish. It sets the page pattern for every later page.
**Done when:** a service published in the dashboard appears at its Arabic and English URLs, with metadata and structured data, in the sitemap, and updates after an edit without a redeploy; hiding it removes the page and the sitemap entry.
- [x] Design it (spec): `/architect service page`
- [ ] Build it: `/develop service page`
  - [ ] Thin thread: gate proof (real 308, `draftMode()` outside Suspense), the route with the `_none` sentinel, split image hero, `RichText` overview, the WhatsApp and email quote block, metadata, Service and Breadcrumb JSON-LD, the registry entry, sitemap and `llms.txt`, refresh checks in four editions (AC-1 to AC-4, AC-6, AC-11, AC-13 to AC-15)
  - [ ] Heroes and preview: `serviceHero`, the full bleed and oversized layouts, clip and video media, Presentation locations, the draft gate or preview route (AC-5, AC-16, AC-17)
  - [ ] Story blocks: the eight shared block objects, their components, the showcase seed, checks per block at each level (AC-7, AC-8, AC-17, AC-18)
  - [ ] Related parts: related work cards, FAQ with FAQPage, other services, through the published id (AC-9, AC-10, AC-12, AC-14)
  - [ ] Quality bar and sign off: axe and Web Vitals at every level, `design.md` and the preview page, your review on a Vercel preview (AC-19 to AC-21)
- [ ] Verify it: `/check verify service page`
- [ ] Test it: `/test service page`
spec [0008](../specs/0008-service-page/index.md) · code in `src/app/(site)/[edition]/(pages)/services/[slug]/`, `src/components/service/`, `src/components/content/rich-text.tsx`, `src/lib/contact.ts`, `src/lib/static-params.ts`, `e2e/service-page.spec.ts`

### 39. Main service pages · in-progress
The eight main services each get a page of their own, built around a small working example the visitor can use, instead of the shared service page. The other eight services, and any added later, share one page that fills itself from the dashboard. The address of a service never changes.
**Done when:** each main service has its page in all four versions of the site, in both themes, on a phone and a computer; every word can be read without JavaScript and comes from the dashboard or a typed words file; the answer to "what is this service" is the first thing on the page; an editor chooses the page from the dashboard; no page promises a ranking, a place in an AI answer, a price or a figure that is not real; and you have looked through each page and approved it. Checked without Playwright.
- [x] Design it (spec): `/architect main service pages`, umbrella spec [0023](../specs/0023-main-service-pages/index.md) with its first page [0023.1 Web development](../specs/0023-main-service-pages/0001-web-development.md); the prototype and its "Why us" section approved by the owner (2026-12-25)
- [ ] Build it: `/develop main service pages`
  - [x] Web development, with the "Why us" section (AC-1 to AC-9, AC-W1 to AC-W16)
  - [x] Online stores ([0023.2](../specs/0023-main-service-pages/0002-online-stores.md)) and mobile apps ([0023.3](../specs/0023-main-service-pages/0003-mobile-apps.md)); both prototypes approved by the owner (2026-12-26)
  - [x] AI agents ([0023.4](../specs/0023-main-service-pages/0004-ai-agents.md)) and custom systems ([0023.5](../specs/0023-main-service-pages/0005-custom-systems.md)); both prototypes approved by the owner (2026-12-26)
  - [x] Brand identity ([0023.6](../specs/0023-main-service-pages/0006-brand-identity.md)) and video production ([0023.7](../specs/0023-main-service-pages/0007-video-production.md)); both prototypes approved by the owner (2026-12-27)
  - [x] Social media ([0023.8](../specs/0023-main-service-pages/0008-social-media.md)); prototype approved by the owner (2026-12-28)
  - [x] The stronger shared page ([0023.9](../specs/0023-main-service-pages/0009-shared-service.md)) for the other eight services and any added later; prototype approved by the owner (2026-12-31)
  - [ ] Its films for the other six services: integrations, technical SEO, hosting, support, paid ads and content writing
- [ ] Verify it: `/check verify main service pages`
- [ ] Test it: `/test main service pages`
spec [0023](../specs/0023-main-service-pages/index.md) · code in `src/components/services/`, `src/lib/services/`

## Slice 2: Site shell

### 10. Site shell · in-progress
Header, footer and navigation around every page, with the language switch, the market switch, and contact channels read from site settings.
**Done when:** navigation shows Built and Seen as the two main doors; the language and market switches keep you on the same page; footer contact links are real (no `#`), and the shared numbers come from the one central source.
- [x] Design it (spec): `/architect site shell`
- [ ] Build it: `/develop site shell`
  - [x] Thin thread: `doors` in site settings, `navServicesQuery`, the nav list and its guard, `buildStats`, `SiteHeader` and `SiteFooter` in the edition layout replacing `EditionBar`, header offset, links checked in four editions (AC-1 to AC-8, AC-10, AC-13, AC-14, AC-16, AC-17)
  - [x] Published first render (spec 0010): the `DraftSwap` spike as a hard gate, home and service bodies moved to it, `Wordmark` made pure, remaining Suspense fallbacks checked, `e2e/render-pattern.spec.ts` with the shell byte budget and the draft mode check (R-1 to R-7)
    - deferred: the not found row of the route table is `fixme`. A detail page data miss answers 404 with an empty HTML body (decision owed: `/architect`)
  - [x] Doors, states and the sheet: light scroll states, door mega panels with the CSS preview, the market menu, the `<details>` menu with the on demand sheet (AC-3 to AC-5, AC-7, AC-8, AC-9, AC-12, AC-14)
  - [x] The island and the footer moment: the Flip facet island at `full` with chips and the progress rule, the signature line and its reveal (AC-9, AC-11, AC-13, AC-15)
  - [ ] Quality bar and sign off: axe, contrast and Web Vitals at every level, `design.md` Shell section and the preview page, your review on a Vercel preview (AC-18 to AC-20). Done so far: the `design.md` Shell section, axe and Lighthouse on a local production build (see `verify.md`); open: the preview page, your review on a Vercel preview
- [ ] Verify it: `/check verify site shell`
- [ ] Test it: `/test site shell`
spec [0009](../specs/0009-site-shell/index.md) · standard [0010](../specs/0010-published-first-page-render.md) · code in `src/components/shell/`, `src/lib/nav/`, `src/lib/stats.ts`, `e2e/site-shell.spec.ts`

## Slice 3: Built and Seen

### 11. Built and Seen overview pages
The two halves of the message: Built (tech) and Seen (media), each an overview linking to its service pages.
**Done when:** both overview pages list their visible services in dashboard order, in both languages, and only services marked ready appear.
- [x] Build it: `/develop Built and Seen overview pages` (`/built` and `/seen` in all four editions, door labels in the header now link to them, sitemap, `llms.txt`, breadcrumb and ItemList structured data)
- [ ] Verify: `/check verify`
- [ ] Test: `/test`

## Slice 4: Work

### 12. Work listing and filter
Big image and video led listing of projects (the Pentagram reference), filtered by tech, media, or sector.
**Done when:** the filter works and the URL reflects it; the listing renders as plain HTML before any script runs; empty and filtered states render cleanly.
- [x] Design it (spec): agent decided, open to the owner's revision
- [x] Build it: `/work` in all four editions, a client filter over the prerendered list (`?side=`, `?sector=`), 404 and a hidden nav link with no visible work, ItemList structured data
- [ ] Verify: `/check verify`
- [x] Test: `src/components/work/*.test.ts`, `e2e/work.spec.ts`
spec [0013](../specs/0013-work-and-case-studies.md) · code in `src/components/work/`, `src/app/(site)/[edition]/(pages)/work/`

### 13. Case study page
A case study per major project: the challenge, what was done, and the result in real numbers.
**Done when:** each case study shows challenge, work and result, large media, and links to the related services; it carries work structured data.
- [x] Design it (spec): agent decided in spec 0013, with feature 12
- [x] Build it: `/work/<slug>` with the story, metrics, gallery, services, next case study and quote; CreativeWork structured data
- [ ] Verify: `/check verify`
- [x] Test: `e2e/work.spec.ts`
spec [0013](../specs/0013-work-and-case-studies.md)

## Slice 5: About

### 14. About page
The story since 2018, the team with real photos, the way you work, and written commitments (reply time, delivery, client owns the files, support).
**Done when:** the story, team members and commitments all come from the dashboard; team photos are real; commitments show concrete promises, not slogans.
- [x] Design it (spec): agent decided, open to the owner's revision
- [x] Build it: `/about` in all four editions, an About group in site settings (story, how we work, commitments), the team from `teamMember`, AboutPage and Person structured data, 404 and a hidden nav link with no story
- [ ] Verify: `/check verify`
- [x] Test: `e2e/about.spec.ts`
spec [0014](../specs/0014-about-page.md) · code in `src/components/about/`, `src/app/(site)/[edition]/(pages)/about/`

## Slice 6: Contact

### 15. Contact form and lead inbox · needs a decision · GA
The regular contact form plus WhatsApp and email, with every request landing in one private place and the team notified. This carries personal data, so it gets the full rigor.
**Done when:** a visitor can send the form in either language and sees a confirmation; the request is stored privately (never in a public content store) and the team is notified; WhatsApp and email links are real; spam is held back.
- [x] Design it (spec): agent decided, open to the owner's revision
- [x] Build it: `/contact` in all four editions, the direct channels, the form as a server action that works without JavaScript, `leads` in Neon through Drizzle (migration `drizzle/0000_leads.sql`), the team email through Zoho, the honeypot, fill time and hourly limit, ContactPage structured data, the header CTA now links here
- [ ] Verify: `/check verify` (storing and mailing need the Neon and Zoho credentials)
- [ ] Review: `/check review` (GA)
- [x] Test: `src/lib/leads/*.test.ts`, `src/lib/email/lead-email.test.ts`, `e2e/contact.spec.ts`
- [ ] Document: `/document` (GA)
spec [0016](../specs/0016-contact-and-leads.md) · code in `src/lib/leads/`, `src/lib/email/`, `src/db/`, `src/components/contact/`, `src/app/(site)/[edition]/(pages)/contact/`

## Slice 7: Home

### 16. Home page
The front door: showreel, the message in its three layers, the two doors (Built and Seen), selected work, testimonials, and a slot for the vision tool invite later.
**Done when:** every home block reads from the dashboard (including "show on home" and order); the proof line uses the shared numbers; the page stays "good" on mobile Core Web Vitals with the showreel present.
- [x] Design it (spec): agent decided, open to the owner's revision
- [x] Build it: the 3D V hero with the message and proof line, the stat row, the two doors with their services marked for home, selected work, the showreel, testimonials and the quote block; every block absent when the dashboard gives it nothing
- [ ] Verify: `/check verify`
- [x] Test: `e2e/home.spec.ts`
spec [0015](../specs/0015-home-page.md) · code in `src/components/home/`, `src/app/(site)/[edition]/(pages)/page.tsx`

### 17. 3D V hero with light fallback · in-progress
The one strong first moment: the V facets form in 3D and open onto the video, only on capable devices, with a static image for everyone else.
**Done when:** strong devices on good connections see the 3D moment; weak devices, slow connections and reduced motion users get the static version; the hero never blocks the main text from loading.
- [x] Design it (spec): decided in the owner's brief, recorded in spec 0012 (hand written WebGL2 instead of React Three Fiber, for the spec 0005 budget)
- [x] Build it: `/develop 3D V hero with light fallback` (`VHero` with the flat V, the 3D island at `full` only, shown on the design preview page; the home page places it in feature 16)
- [x] Design it again (2026-12-24): the V over a digital Yemen, and a digital Saudi Arabia on `/sa`; prototype approved by the owner
- [x] Build it again: worlds and picking, the live scene, twelve still pictures, the home page with the scroll into the eye
- [x] Verify and test the new hero without Playwright (spec 0022, Checking)
- [ ] Try it by touch on a real phone (the owner)
spec [0022](../specs/0022-landmark-hero/index.md) (replaces [0012](../specs/0012-3d-v-hero.md)) · code in `src/components/hero/`

## Slice 8: Saudi market

### 18. Saudi market version (/sa)
The fixed `/sa` version: Saudi toned message, the +966 number, Saudi and Gulf work first, Gulf testimonials, and the "Yemeni talent, Gulf standards" line. Same services and no different pricing.
**Done when:** `/sa` pages show market specific content and ordering from the dashboard market setting; all work stays reachable; nothing hints at an office or registration that does not exist.
- [x] Design it (spec): agent decided, open to the owner's revision
- [x] Build it: the Saudi tagline ("Yemeni talent, Gulf standards") from site settings in the home hero and the footer, on the Saudi version only; the number, headline overrides, market filtering and Saudi work first were already in place
- [ ] Verify: `/check verify`
- [x] Test: `e2e/gulf-clients.spec.ts` (Saudi version block), with the market checks in `e2e/site-shell.spec.ts`, `e2e/work.spec.ts` and `e2e/home.spec.ts`
spec [0017](../specs/0017-saudi-version.md) · code in `src/sanity/lib/queries.ts`, `src/components/home/`, `src/components/shell/site-footer.tsx`

### 19. Working with Gulf clients page
Answers the Gulf client's worries before they ask: contracts, payment, meeting hours, reply time, remote work.
**Done when:** the page covers contract, payment, meetings, reply time and remote work from the dashboard; it is prominent in `/sa` and reachable for everyone.
- [x] Design it (spec): agent decided, open to the owner's revision
- [x] Build it: `/gulf-clients` in all four editions from a Gulf clients group in site settings (intro and up to five topics), in the header on the Saudi version and the footer everywhere, an invite on the Saudi home, 404 and no links while empty
- [ ] Verify: `/check verify`
- [x] Test: `e2e/gulf-clients.spec.ts`
spec [0018](../specs/0018-gulf-clients-page.md) · code in `src/components/gulf/`, `src/app/(site)/[edition]/(pages)/gulf-clients/`, `src/lib/nav/`

## Slice 9: Trust and compliance

### 20. Legal and FAQ pages
Privacy, terms, cookies, and a FAQ with real content.
**Done when:** each page is managed and bilingual; the FAQ carries FAQ structured data; the privacy policy covers Saudi client data and AI processing (wording reviewed by a specialist before launch).
- [ ] Build it: `/develop legal and FAQ pages`

### 21. Analytics and cookie consent · needs a decision
Behavior analytics, session recordings and the funnel, only after the visitor consents, with sensitive fields masked and no slowdown to the site.
**Done when:** no tracking runs before consent; form fields are masked in recordings; analytics loads without hurting Core Web Vitals; key events (contact sent, market switch) are tracked.
- [ ] Design it (spec): `/architect analytics and cookie consent`

## Slice 10: Launch

### 22. Launch readiness
The checks before the first public launch.
**Done when:** every page passes mobile Core Web Vitals, both languages and `/sa` render with no untranslated text, the sitemap and hreflang validate, the site is registered with search console and a business profile, and the hosting plan is upgraded for public traffic; no stand in photo or video from development remains in the production dataset.
- [ ] Build it: `/develop launch readiness`

## Phase 2: Standing out

### 23. Smart assistant (Ask and Start a project) · needs a decision · GA
One AI assistant on the site with two modes, merged from the vision tool and the site agent on 2026-12-18. **Ask** answers questions about services, work and the FAQ from the managed content and shows matching case studies as cards inside the chat. **Start a project** turns a client's idea into a structured request through 8 to 10 guided questions.
**Done when:** a visitor can switch between both modes in Arabic or English, and the assistant understands Yemeni and Gulf dialects; Ask answers only from published content and links to it; Start a project offers ready options, free text, skip and a progress bar, saves partial answers, and the team receives a summary, suggested services, a classification and the full transcript; the visitor can hand off to WhatsApp or the contact form at any point; it never states a price or a promise, stays on topic, and says the chat is processed by AI; transcripts and requests stay in the private database, never in the content dataset; the model provider can be swapped by configuration, so development and tests run on free models (OpenRouter or a similar free provider) and production on the chosen one.
- [ ] Design it (spec): `/architect smart assistant`

### 24. Automatic geo personalization · needs a decision
Visitors from Saudi Arabia see the Saudi priorities automatically, while the fixed `/sa` and the manual switch stay in place.
**Done when:** detected Saudi visitors see Saudi content without a forced redirect; the visitor can always change the market; search crawlers still reach every version.
- [ ] Design it (spec): `/architect automatic geo personalization`

### 25. Sector pages · needs a decision
A page per sector (health, charity, commerce, events) that gathers its services and work.
**Done when:** each sector page pulls its related services and work from the dashboard and appears in the work filter.
- [ ] Design it (spec): `/architect sector pages`

### 26. Bundles page
The combined bundles that set you apart: the Launch bundle and the Monthly Presence bundle, with "request a quote" and no prices.
**Done when:** both bundles show what they include from the dashboard and lead to the contact or vision tool; no price appears.
- [ ] Build it: `/develop bundles page`

### 27. On site AI agent · dropped
Merged into feature 23 (its Ask mode) on 2026-12-18.

### 28. Before and after slider
A drag slider on case studies showing the size of the improvement.
**Done when:** a case study can show a before and after pair with a keyboard accessible slider.
- [ ] Build it: `/develop before and after slider`

## Phase 3: Growth

### 29. Blog · needs a decision
Articles and guides that build search presence and authority.
**Done when:** posts are managed and bilingual, carry article structured data, appear in the sitemap and `llms.txt`, and are filterable by topic.
- [ ] Design it (spec): `/architect blog`

### 30. Reports and guides · needs a decision
Deeper reports (for example the state of digital presence for Yemeni companies) that show expertise.
**Done when:** a report has its own page with a summary in HTML and an optional download, managed from the dashboard.
- [ ] Design it (spec): `/architect reports and guides`

### 31. Saudi search content
Pages and articles aimed at Saudi search intent, built on the blog and market setup.
**Done when:** Saudi focused content lives under `/sa`, links into services and work, and is indexed in both languages.
- [ ] Build it: `/develop Saudi search content`

## Deferred
Out of scope for the current build pass, kept so the plan stays honest.
- **Careers page**: optional hiring page.
- **Domain change**: only if decided, before Gulf marketing starts, with a permanent 301 redirect from the old domain · needs a decision
- **Brand art for outside the site** (from spec 0020): social kit, email header and signature, print set, logo sting video, showreel poster and chapter frames, made from the same kit (a design task, outside the code build).
- **Sector scenes** (from spec 0020): one drawing per sector, once the real sector list is final.
- **3D V hero materials** (from spec 0020): retune the hero's two tones to the art kit.
- **Logo redraw**: the refined V and eye mark, small and single color versions (a design asset, outside the code build).

## Legend

**The decision box.** Every feature carries exactly one, the sub task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally, `Decide the stack (spec)` on Stack & architecture), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | **`/architect` at spec capture** | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier's closing boxes (`Verify it` Alpha+, `Test it` Beta+, `Review it` + `Document it` GA); any surfaced follow up enrolled |
| `in-progress` (building) | `/develop` | milestone sub boxes tick one by one; code pointer filled |
| `in-progress` (verified) | `/check verify` | `Build it` + milestones ticked; `Verify it` ticked |
| `done` | **you, when you decide it is** (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; the tier's last stage (`Prototype` → after `/develop`; `Alpha` → after `/check verify`; `Beta`/`GA` → after `/test`) is the suggested point to call it done; `/sync` captures conventions |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards & tooling). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` → `in-progress` → `done`, plus `existing` (pre workflow) and `dropped` (de scoped, kept for history).
- **Approach tag** beside a heading (for example `· Facade`) overrides the project default for that feature; no tag means it inherits.
- **Workflow tier tag** beside a heading (for example `· GA`) sets that one feature's rigor above or below the project default; no tag inherits the default. It decides the feature's check boxes and each skill's next suggestion.
- **Workflow** (header line) is the project default, what runs after `/develop`: **Prototype** = nothing (trust develop's own build time self check); **Alpha** = `/check verify`; **Beta** = `/check verify` then `/test`; **GA** = adds a fresh model `/check review` then `/document`. A feature built on an unratified decision (an `Assumed` spec) stays flagged, but that never blocks `done`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.
