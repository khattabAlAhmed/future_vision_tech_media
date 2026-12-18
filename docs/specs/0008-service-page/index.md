# 0008. Service page: a fixed spine with editor composed story blocks

**Date**: 2026-10-20
**Status**: In Progress

> **Note (2026-12-18):** spec [0019](../0019-built-seen-worlds/index.md) retires this spec's three hero layouts and eight story blocks. Service pages now use the Built or Seen template picked by `side` ([0019.1](../0019-built-seen-worlds/0001-door-pages.md)). Everything else here stays in force: the route gate, metadata, structured data, sitemap, `llms.txt`, preview, related work, FAQ, the quote block and other services.

## Summary

Each service gets its own page at `/<edition>/services/<slug>`. Every service page shares a fixed spine (hero, overview text, related work, FAQ, a "request a quote" block, other services) so trust, SEO and speed stay the same everywhere. Between those parts, editors build each service's own story from eight rich blocks (process, deliverables, a pinned scroll story, a showcase gallery, a video, a testimonial quote, a statement, tools), and pick one of three hero layouts and a hero media kind. So every page reads differently while staying fully managed in the dashboard. This is the first real page, so it also proves the page pattern every later page copies: a real 404 or redirect for a missing item, prerendering, refresh on publish, the sitemap and `llms.txt` entries, and editor preview.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:
- As a business owner in Yemen or the Gulf, I want each service page to show how the work goes, what I get, real work and real clients, so I can trust Future Vision before I make contact.
- As a visitor on a weak phone or slow connection, I want the page to open fast with its text readable at once, so I am not punished for my device.
- As a visitor ready to talk, I want one clear way to request a quote on WhatsApp or by email, with the service already named, so I don't have to explain where I came from.
- As an editor, I want to compose each service's story from ready blocks, pick its hero and preview it before it goes live, so every service page feels special without a developer.
- As a developer building later pages (case studies, sectors, bundles), I want the page pattern and the story blocks to be reusable, so no page invents its own gate, SEO wiring or blocks.

**Acceptance criteria**:
- **AC-1**: `src/app/(site)/[edition]/(pages)/services/[slug]/page.tsx` answers 200 at `/<edition>/services/<slug>` for a published service with `visible == true` whose `market` fits the edition (`all`, or the edition's own market), in all four editions. The page has exactly one `<h1>` (the service title) and its parts in this fixed order: hero, overview (`body`), the story blocks in editor order, related work, FAQ, the quote block (CTA), other services. The page renders the `EditionBar` above `<main id="main" tabIndex={-1}>`, as the home placeholder does, until feature 10 moves it into the header. The title, summary, body, every block's text, FAQ questions and answers, and the CTA text are in the server HTML, readable with JavaScript off.
- **AC-2**: When the slug has no published service, the service is hidden, or its market does not fit the edition, the page calls `redirectOrNotFound(editionPath(edition, "/services/" + slug))` outside any `<Suspense>`. A matching redirect answers 308 (`permanent`) or 307 with the right `Location`; otherwise the visitor gets a real 404 status with the server rendered edition not found body. A Saudi only service at `/ar/services/<slug>` is a 404 (no redirect by market), and so is a Yemen only service at `/sa/...`. The first build step proves that a redirect from this page under `cacheComponents` sends a real 308 status, not a meta refresh with 200, on a production build. If it does not, a missing slug is routed through the proxy or `[...missing]` path as spec 0006 Follow-up says, and this AC is checked against that path.
- **AC-3**: `generateStaticParams` (it receives the `edition` param) returns `{ slug }` for every published visible service whose market fits that edition, read with `serviceSlugsQuery`. When the list is empty it returns `[{ slug: "_none" }]`, because `cacheComponents` rejects an empty list at build time. The underscore can never be a real slug (the slug rule allows only `a` to `z`, digits and single hyphens), so that path is a plain 404. A service published after the build renders on its first visit and is then served from the cache. The page awaits `params` outside any `<Suspense>`, so each URL gets its own cache entry and the 404 status holds.
- **AC-4**: Every read on the page is tagged with every `_type` it touches (`service`, `work`, `client`, `faq`, `testimonial`, `siteSettings`). Publishing an edit to any of them refreshes the page through the existing webhook with no redeploy. Hiding a service (or deleting it) makes its URL a 404 after the refresh and removes it from `sitemap.xml` and `llms.txt`. The reverse also holds: a slug that answered 404 answers 200 after its service is published and visible, and a slug that answered 404 answers 308 or 307 after a matching redirect is published (the redirect list refreshes on its own `redirect` tag). Cache entries made by visits to random unknown slugs are accepted; they are ordinary on demand cache entries.
- **AC-5**: The hero shows the title (`<h1>`), the summary, and the media picked by `hero.mediaKind`: `image` uses `coverImage` through `SanityImage`, `clip` uses `hero.clip` through `AmbientVideo`, `video` uses `hero.video` through `VideoPlayer` in inline mode. The layout follows `hero.layout`:
  - `split`: the text on the inline start side and the media on the inline end side (mirrored in RTL) from `lg` up. Below `lg`, the text comes first and the media follows.
  - `fullBleed`: the media fills the hero band edge to edge, and the title and summary sit over it on a fixed gradient scrim, `surface` at 85% opacity under the whole text area, fading to transparent toward the opposite side. The scrim is fixed, not tuned per image, so the text keeps 4.5:1 contrast or more whatever image the editor picks. Allowed only with `image` or `clip` (the Studio blocks `video`, AC-17).
  - `oversized`: the title at `display-1` across the container, the summary under it, then the media below at 16/9. A long Arabic title wraps without overflow at 320 px.
  Hero `sizes`: `split` is `(min-width: 64rem) 50vw, 100vw`, `fullBleed` is `100vw`, `oversized` is `(min-width: 88rem) 82rem, 100vw`. The hero has no eyebrow.
  The hero `Section` takes `door` from `service.side` (`built` turquoise, `seen` amber). The hero media is the page's LCP element (the largest thing painted first) and loads with `lcp`; `VideoPlayer` gains an `lcp` prop passed to its poster for this. Per spec 0005 AC-8, the `<h1>` and anything in the hero never carry `Reveal` or `SplitHeadline`. The only hero motion is the clip fading in over its poster at `full` (spec 0007 AC-15).
- **AC-6**: The overview renders `body` in a light `Section` at prose width through one shared Portable Text renderer, `RichText` (`src/components/content/rich-text.tsx`, a server component using `PortableText` from `next-sanity`). It maps `normal` to `Text`, `h2` and `h3` to `Heading` levels 2 and 3, bullet and numbered lists to `<ul>` and `<ol>`, `strong` and `em` to `<strong>` and `<em>`, and the `link` annotation to `TextLink` (`external` for `http` and `https`, plain for `mailto:` and `tel:`). An unknown block or mark renders its plain text, and `console.warn` logs it in development only.
- **AC-7**: The story blocks render in `service.story` order, each in its own `Section` with the block's `tone` and the service's `door`. Every block except `storyStatement` and `storyQuote` shows its required `heading` as an `<h2>` (with its `eyebrow` when set) wrapped in `SplitHeadline`, and its content below the heading uses `Reveal`. A block type the renderer does not know renders nothing and `console.warn` logs it in development only. No block is ever an empty band: a block whose content resolves to nothing (for example a quote whose testimonial is hidden) renders nothing.
- **AC-8**: Each block type renders as follows (all text from the CMS in the page language, numbers through `formatNumber` for the page locale):
  - `storyProcess`: an `<ol>` of steps, each with its number, title (`<h3>`), text and optional image (`SanityImage`, 4/3, lazy).
  - `storyDeliverables`: a `<ul>` grid of items (one column, two from `md`, three from `lg`), each a title (`<h3>`) and an optional note.
  - `storyPinned`: the panels inside `PinSection` with `length` set to the panel count × 0.6, each panel `min(40rem, 80vw)` wide, with title (`<h3>`), text and image (`SanityImage`, 4/3, lazy). It pins as a horizontal track (mirrored in RTL) only at `full`, from `lg` up, with a fine pointer. Everywhere else (below `lg`, a coarse pointer, `light`, `still`) the panels stack in one column.
  - `storyGallery`: a 12 column grid from `md` (one column below): `16/9` items span 8 columns, `4/3` and `1/1` span 4, `3/4` spans 4 columns and 2 rows; items flow in editor order with dense packing. Each item sits in a `MediaFrame` at its `ratio`. Image items use `SanityImage` (lazy). Clip items use `AmbientVideo`, which plays only at `full` and never preloads at other levels (spec 0007 AC-15).
  - `storyVideo`: `VideoPlayer` inline with the video's poster and title, and the optional caption under it.
  - `storyQuote`: a `<figure>` with the quote in a `<blockquote>`, and a `<figcaption>` with the person's name, role and the client name (never a client logo), plus the photo when set. It shows the `translated` label when `isTranslated` is true. When the testimonial has a video, a `VideoPlayer` in dialog mode sits under the quote. The block renders nothing when its testimonial is hidden or its market does not fit the edition.
  - `storyStatement`: the line as a `<p>` at `display-2` (not a heading), with the optional support line under it at `body-lg`.
  - `storyTools`: a `<ul>` of neutral `Tag`s, each name in `<bdi>` so Latin names sit correctly in Arabic text.
- **AC-9**: Related work lists up to 6 published visible `work` documents whose `services` include this service, in the work listing order (no market filter; Saudi work first on `/sa` and `/sa-en`, then drag order). Each is a `Card` with `headingLevel={3}` and no `href` (feature 13 adds the case study link): cover (`SanityImage`, 4/3), title, the client name (never the logo), the year as its plain four digits (no thousands separator), and a `Tag` per side from `sidesProjection`, labelled by `ui.side.built` or `ui.side.seen`. Work with no client shows the card without a client name. The section heading comes from `ui.service.relatedWork`. The section is not rendered when there is no such work.
- **AC-10**: The FAQ lists published visible `faq` documents whose `services` include this service and whose market fits the edition, in drag order, inside a `DisclosureGroup` (`id` `service-faq`), each answer rendered by `RichText`. The heading comes from `ui.service.faq`. The page's structured data carries a `FAQPage` node built from the same list (answers through `toPlainText`), so the page and the data never differ. With no entries, there is no section and no `FAQPage` node.
- **AC-11**: The quote block shows `ui.service.cta.heading` and `ui.service.cta.text` (wording that asks for a quote and never names a price) and up to two actions. WhatsApp first, as the primary `Button`: `https://wa.me/<digits>?text=<encodeURIComponent(ui.service.cta.message(title))>`, using the edition's number (the Saudi override on `/sa` and `/sa-en`, from `siteSettingsQuery`), opening in a new tab (`external`). Email second, as the secondary `Button`: `mailto:<email>?subject=<encodeURIComponent(ui.service.cta.message(title))>`. Both links come from two pure helpers in `src/lib/contact.ts`: `whatsappHref(number, message?)` (digits only, plus `?text=` when a message is given) and `mailtoHref(email, subject?)`. `llms.ts` switches its inline `wa.me` builder to `whatsappHref(number)` with no message, and its `llms.test.ts` output stays the same. The button labels are `ui.service.cta.whatsapp` and `ui.service.cta.email`. An action whose value is missing is not rendered. When both are missing, the block is not rendered and `console.error` logs it. No link on the page is ever `#` or empty.
- **AC-12**: Other services lists every other published visible service with the same `side` whose market fits the edition, in market order (Saudi items first on `/sa`, then drag order), as `Card`s (`headingLevel={3}`) linking to `editionPath(edition, "/services/" + slug)`, with the cover (`SanityImage`, 4/3) and title. The heading comes from `ui.service.moreServices[side]`. The section is not rendered when there is no other service.
- **AC-13**: `generateMetadata` calls `pageMetadata({ path: "/services/" + slug, markets: marketsFor(service.market, "service"), seo })` with the service's `seo` projection (its own SEO, then title and summary, then the site defaults; the share image falls back to `coverImage`). A Saudi only service lists only `ar-SA` and `en-SA` in hreflang, with `x-default` at `/sa/services/<slug>`. The language switch stays on the same page. On a service that exists in one market only, the market switch goes to the other market's home (the existing `EditionLink` alternate check); the e2e checks this.
- **AC-14**: The page's structured data is one `graph()` through `<JsonLd>`, built from published content only and rendered outside the draft mode `<Suspense>`, so it is in the prerendered HTML: `serviceNode` (name, description from the summary, path, side, `areaServed` from `marketsFor`), `breadcrumbNode([{ name: title, path: "/services/" + slug }])` (Home, then the service; feature 11 adds the Built or Seen step), and the `FAQPage` node when AC-10 has entries. No node carries a price, offer, rating or review.
- **AC-15**: `src/lib/seo/routes.ts` gains `{ kind: "content", page: "services/[slug]/page.tsx", type: "service", titleField: "title", summaryField: "summary", path: (slug) => "/services/" + slug, llmsSection: "services" }`, and `seoRoutesQuery` gains its `"service"` list (published, visible, ordered by `orderRank`, with `slug`, `market`, `_updatedAt`, and the title and summary in `$locale`). Each visible service then appears in `sitemap.xml` once per edition where its market fits, with its hreflang set and `lastmod` from its `_updatedAt`, and in `llms.txt` under Services. The Vitest page contract guard passes.
- **AC-16**: Editors preview a service on its real URL from the Presentation tool. `sanity.config.ts` sets `resolve.locations` for `service` (one location per edition where its market fits, titled with the edition name) and `mainDocuments` for `/:edition/services/:slug`; this resolves the spec 0003 Follow-up. In draft mode, the page shows draft content with live updates for a visible published service. For a hidden or never published service, the first build step checks whether reading only `draftMode()` (no cookies) outside `<Suspense>` keeps the page prerendered and the public 404 real. If yes, the gate lets draft mode through: a hidden or unpublished service renders for editors only. If no, a draft only route `src/app/(site)/[edition]/(pages)/preview/services/[slug]/page.tsx` serves them (a 404 outside draft mode, `robots: { index: false }`, on the noindex allowlist in `seo-contract.test.ts`), and `resolve.locations` points hidden services there. Either way a public visitor never sees a hidden service.
- **AC-17**: The Studio schema matches the data model in `## Feature design`: `coverImage` turns required; the new `hero` object and the `story` array hold the eight block objects with their limits, tone defaults and required headings; `hero.clip` is required when `mediaKind` is `clip`, and `hero.video` when it is `video`; `fullBleed` with `video` is rejected with a message naming the two layouts that allow video; a `storyQuote` whose testimonial is hidden shows a warning (publishing still works). Each block has a Studio preview (its type name and its heading or first line). The story block objects live under `src/sanity/schemaTypes/objects/story/` and reference nothing service specific, so other types can adopt `storyBlocks` later. `npm run typegen` is run and `types.ts` committed.
- **AC-18**: The seed (`seed/seed.ndjson`) grows, with `[Test]` / `[تجربة]` prefixes, and `npm run seed` stays repeatable:
  - `seed.service.web` (Built) uses the `split` hero with `image` media and all eight blocks.
  - `seed.service.video` (Seen) uses the `fullBleed` hero with `clip` media (the seed clip and `placeholder-wide.jpg`) and a different mix: statement, gallery with an image and a clip item, video, quote, pinned story.
  - One more Built service, `seed.service.ksa`, with market `sa` and the `oversized` hero.
  - Two FAQs linked to `seed.service.web`, one of them with market `sa`.
  - `seed.work.portal` linked to `seed.service.web`.
  - A testimonial with market `ye` used by a quote block (so the block hides on `/sa`).
  - A permanent redirect from `/services/test-old-web` to `/services/test-web-development`.
- **AC-19**: Accessibility, at every motion level: axe reports zero violations on the three seed service pages in all four editions, before and after a player starts. Headings go `h1`, then `h2` per section or block, then `h3` inside, with no skipped level. Every link, button, disclosure and player control is reachable with Tab in DOM order and shows an unclipped focus ring. Text over a `fullBleed` hero keeps 4.5:1 contrast. With reduced motion, nothing pins or moves.
- **AC-20**: Mobile Core Web Vitals stay "good", using the spec 0005 AC-11 method (production build, Chromium 412 px, 4x CPU, slow 4G, cache off, median of 5 runs). On `seed.service.web` and `seed.service.video` in `/ar` and `/en` at each of the three levels: LCP at most 2500 ms, CLS at most 0.1, and no `/_next/image` request. At `light` and `still`, zero bytes of video are transferred. The page adds no new client component: the only client code is the existing `PinSection`, `AmbientVideo`, `VideoPlayer` (inline and dialog mode), `Reveal`, `SplitHeadline` and the switches (`RichText`, `DisclosureGroup`, `Card` and every block component are server components). With JavaScript off, every block's text is visible (`Reveal` and `SplitHeadline` render their content on the server).
- **AC-21**: You sign off the visual bar on a Vercel preview: each hero layout and each block type, in Arabic and English, on mobile and desktop, at `full` and `light`. Each one is recorded as approved, or sent back with a note, in the feature's `verify.md`. The feature is not `done` until every item is approved.

## Decision

**Chosen option**: Option 1: a fixed spine with editor composed story blocks, three hero layouts and a hero media kind per service.

The service page keeps a fixed spine of trust parts and lets editors compose each service's middle from eight shared, tested story blocks, with the hero layout and media picked per service.

**Implementation skills**: `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`) · `content-modeling-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/content-modeling-best-practices/`) · `portable-text-serialization` (`sanity-io/agent-toolkit`, `.agents/skills/portable-text-serialization/`) · `seo-aeo-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/seo-aeo-best-practices/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `gsap-scrolltrigger` (`greensock/gsap-skills`, `.agents/skills/gsap-scrolltrigger/`) · `playwright-best-practices` (`currents-dev/playwright-best-practices-skill`, `.agents/skills/playwright-best-practices/`). Design, on top of `design.md` (which wins on any conflict): `build-awwwards-quality-sites`, `high-end-visual-design`, `design-taste-frontend` (user level, `~/.claude/skills/`) and `frontend-design` (the `frontend-design` Claude Code plugin). These four are not in the repo; see Follow-up.

## Feature design

**Design source**: `design.md` and the components in `src/components/ui/`, `src/components/media/` and `src/components/motion/`, plus the four design skills above for art direction. `design.md` wins on conflicts (tokens, square corners, no shadows, facets, logical directions). Every new component is added to `design.md` and to the design preview page.

**Data model sketch** (Sanity, `development` and `production` datasets; no Neon change):

`service` (document, changed)
| Field | Type | Required | Rule |
|---|---|---|---|
| title, slug, side, summary, body, seo, showOnHome, market, visible, orderRank | unchanged | as today | body stays required |
| coverImage | `accessibleImage` | **yes** (was optional) | 1600 px width warning stays |
| hero | `serviceHero` object | yes | see below |
| story | `storyBlocks` | no | 0 to 12 blocks |

`serviceHero` (object)
| Field | Type | Required | Rule |
|---|---|---|---|
| layout | string: `split` · `fullBleed` · `oversized` | yes | default `split`; `fullBleed` not allowed with `video` |
| mediaKind | string: `image` · `clip` · `video` | yes | default `image`; `image` uses `coverImage` |
| clip | `ambientVideo` | when `clip` | hidden unless `clip` |
| video | `youtubeVideo` | when `video` | hidden unless `video`; its `poster` required here (non 16/9 safety, spec 0007 AC-7) |

`storyBlocks` (array type, shared): one of the eight objects below, at most 12. Every block has `tone` (`dark` · `light`, with the default per type shown) and, except statement and quote, `heading: localeString` (required, max 80) and `eyebrow: localeString` (optional, max 40).

| Object | Default tone | Fields |
|---|---|---|
| `storyProcess` | dark | `steps[]` 3 to 8: `title: localeString` (req), `text: localeText` (req, max 240), `image: accessibleImage` (opt) |
| `storyDeliverables` | light | `items[]` 3 to 12: `title: localeString` (req), `note: localeText` (opt, max 160) |
| `storyPinned` | dark | `panels[]` 3 to 6: `title: localeString` (req), `text: localeText` (req, max 320), `image: accessibleImage` (req) |
| `storyGallery` | dark | `items[]` 3 to 12: `kind` (`image` · `clip`, req), `image: accessibleImage` (when image), `clip: ambientVideo` (when clip), `ratio` (`16/9` · `4/3` · `1/1` · `3/4`, req, from the shared ratio map) |
| `storyVideo` | dark | `video: youtubeVideo` (req), `caption: localeText` (opt, max 200) |
| `storyQuote` | light | `testimonial: reference → testimonial` (req) |
| `storyStatement` | dark | `line: localeText` (req, max 140), `support: localeText` (opt, max 240) |
| `storyTools` | light | `tools: string[]` 1 to 24, unique, each max 40, the same in both languages |

Paired language fields use the existing `requireLocales` and `maxLocaleLength` rules.

Relationships
| From | To | Cardinality | How it is read |
|---|---|---|---|
| `work.services[]` | `service` | N:M (existing) | reverse: `*[_type == "work" && references($serviceId)]` |
| `faq.services[]` | `service` | N:M (existing) | reverse: `*[_type == "faq" && references($serviceId)]` |
| `storyQuote.testimonial` | `testimonial` | N:1 (new) | dereferenced, with the visible and market filters |
| `service.side` | other services | grouping | same `side`, excluding `$serviceId` |

`$serviceId` here means the published id: in draft mode `_id` is `drafts.<id>`, and references always point to the published id. A new fragment `publishedId` (`string::split(_id, "drafts.")[-1]`) gives it. The reverse reads use `references(<publishedId of ^>)`, and the "other services" exclusion compares `publishedId` on both sides, so draft mode never matches the service itself.

**Query projections** (in `src/sanity/lib/queries.ts` and `fragments.ts`):
- `serviceSlugsQuery`: params `$market` only. Published, `visible == true`, `marketFilter`, returns `slug.current[]`. `generateStaticParams` passes `editions[edition].market`.
- `servicePageQuery` returns `_id`, `slug`, `side`, `market`, `_updatedAt`, `title`, `summary`, `body`, `coverImage{ imageProjection }`, `hero{ "layout": coalesce(layout, "split"), "mediaKind": coalesce(mediaKind, "image"), clip{ ambientVideoProjection }, video{ youtubeVideoProjection } }`, `story`, `relatedWork`, `faqs`, `otherServices` and `seoProjectionCoverImage`. The `coalesce` defaults let documents saved before `hero` existed still render. `serviceNode` gets `name` (title), `description` (summary), `path`, `side` and `markets` (`marketsFor(market, "service")`) from this result.
- `story[]` projects `_type`, `_key`, `"tone": coalesce(tone, <the type's default>)` (a `select()` on `_type`), `heading` and `eyebrow` in `$locale`, then one branch per `_type` with that block's own fields in `$locale`. Gallery items project `kind` and both `image{ imageProjection }` and `clip{ ambientVideoProjection }`; the component reads the one that `kind` names. The quote branch is `"testimonial": testimonial->[visibleFilter && marketFilter][0]{ testimonialProjection }`, which gives null when the testimonial is hidden or out of market, and the block then renders nothing.
- `testimonialProjection` is a new shared fragment, extracted from `testimonialsListQuery` (which then uses it, unchanged in output).
- Related work uses the existing `clientProjection`, but the card renders only `client.name`.

**State transitions** (one service, per edition):
- draft only → published hidden (404 for the public; visible to editors per AC-16) → published visible (200, in the sitemap and `llms.txt`) → hidden again (404 after the webhook refresh, out of the sitemap) → deleted (404, and a redirect if the editor added one).
- A slug change behaves like a delete of the old URL: the editor adds a redirect under Redirects (the slug field already says so).

**API surface** (no HTTP endpoints; the surface is the page, its functions and its queries):
| Surface | Kind | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `services/[slug]/page.tsx` | page | `edition`, `slug` (params) | the page HTML | public; drafts only in draft mode | 404 or 307/308 (AC-2) |
| `generateStaticParams` | build | `edition` | `{ slug }[]`, never empty | build time | `_none` sentinel when empty |
| `generateMetadata` | page | `edition`, `slug` | `Metadata` via `pageMetadata()` | public | missing service: no metadata work, the page 404s |
| `serviceSlugsQuery` | GROQ | `$market` | `slug[]` | published | none |
| `servicePageQuery` | GROQ | `$locale`, `$market`, `$includeHidden`, `$slug` | service, hero, story (quote resolved), relatedWork, faqs, otherServices, `seo` | published, or drafts in draft mode | null → AC-2 |
| `seoRoutesQuery` | GROQ (changed) | `$ids`, `$types`, `$locale` | adds `"service"` list | published | none |
| `whatsappHref()`, `mailtoHref()` | pure functions | number or email, optional message | a link string | none | the caller skips a missing value |
| `RichText` | server component | Portable Text value | rendered blocks | none | unknown types: plain text |
| `StoryBlocks` | server component | resolved story array, locale, door | one `Section` per block | none | unknown block: nothing |
| `preview/services/[slug]/page.tsx` | page (only if AC-16 needs it) | `edition`, `slug` | the page in draft mode | draft mode only | 404 outside draft mode |

Tags for every page read: `service`, `work`, `client`, `faq`, `testimonial`, `siteSettings`. `generateMetadata`, the gate and `<JsonLd>` make the same published `servicePageQuery` call, so `fetchSanity` serves them from one cache entry.

**Page flow**:
1. `Page` awaits `params` and `getEdition()` outside `<Suspense>`, then reads, in parallel and published: `servicePageQuery` (`includeHidden: false`) and `siteSettingsQuery` (for the CTA's WhatsApp number and email, tagged `siteSettings`). The CTA always uses this published settings read, in draft mode too.
2. No result: if the AC-16 experiment passed and `draftMode()` is on, continue. Otherwise `redirectOrNotFound(...)`.
3. Render `<JsonLd>` from the published result, then `<Suspense>` around `ServiceContent`, which calls `getDynamicFetchOptions()`. Outside draft mode it reuses the published result. In draft mode it reads `servicePageQuery` with the draft perspective, `includeHidden: true` and stega.

**Value sourcing**:
| Action | Value produced or displayed | Source |
|---|---|---|
| route | edition, locale, market, direction | `getEdition()` from the `[edition]` root param (spec 0003) |
| route | slug | the `slug` param |
| gate | exists, visible, market fits | `servicePageQuery` filters: `slug.current == $slug`, `visibleFilter`, `marketFilter` |
| gate | draft mode on | `draftMode()` (AC-16 experiment), else the preview route |
| gate | redirect target and status | `redirect` documents through `redirectOrNotFound()` (spec 0006) |
| hero | title, summary | `title`, `summary` in `$locale` |
| hero | layout, media kind | `hero.layout`, `hero.mediaKind` |
| hero | media | `coverImage` (image), `hero.clip` (clip), `hero.video` (video) |
| hero, blocks | door color | `service.side` → `Section door` |
| blocks | tone | `block.tone`, else the default per type (schema `initialValue`) |
| blocks | step numbers | the step's position in `steps[]`, through `formatNumber` |
| quote | quote, person, role, client name, translated label | `testimonial` through the existing testimonial projection (`isTranslated` from `originalLanguage != $locale`) |
| quote | shown or not | the testimonial's `visible` and `market` through `visibleFilter` and `marketFilter` |
| related work | list, order, cap 6 | reverse reference, `visibleFilter`, `marketOrder`, `[0...6]` |
| related work | client name, sides, year, cover | `clientProjection`, `sidesProjection`, `year`, `coverImage` |
| FAQ | entries | reverse reference, `visibleFilter`, `marketFilter`, `orderRank` |
| FAQ structured data | answer text | `toPlainText(answer)` |
| CTA | WhatsApp number, email | `siteSettingsQuery` `whatsapp` (Saudi override on `sa`) and `email` |
| CTA | prefilled message | `ui.service.cta.message(title)` in the page dictionary |
| other services | list and order | same `side`, `_id != ^._id`, `visibleFilter`, `marketFilter`, `marketOrder` |
| other services | link | `editionPath(edition, "/services/" + slug)` |
| fixed section headings | related work, FAQ, CTA, more services | `ui.service.*` in both dictionaries |
| related work | side tag labels | `ui.side.built`, `ui.side.seen` |
| related work | year | `year` as plain digits, no `formatNumber` |
| reverse reads | the service's published id | the `publishedId` fragment |
| metadata | title, description, share image | the `seoProjectionCoverImage` fragment |
| metadata, sitemap | markets | `marketsFor(service.market, "service")` |
| structured data | service type, area served, home crumb name | `dictionary.seo.side[side]`, `country()`, `dictionary.seo.home` |
| sitemap | `lastmod` | `service._updatedAt` |
| `llms.txt` | title, summary, section | the registry entry's `titleField`, `summaryField`, `dictionary.seo.llms.sections.services` |
| Presentation | locations | the editions table and `marketsFor` |

New dictionary keys (both languages, typed by the shared shape): `ui.service.relatedWork`, `ui.service.faq`, `ui.service.moreServices.built`, `ui.service.moreServices.seen`, `ui.service.cta.heading`, `ui.service.cta.text`, `ui.service.cta.whatsapp`, `ui.service.cta.email`, `ui.service.cta.message(title)`, `ui.service.translated`, `ui.side.built`, `ui.side.seen`.

**Key invariants**:
- A hidden service, or one outside the edition's market, is never rendered for a public visitor, never in the sitemap, `llms.txt`, hreflang or "other services".
- The page and its structured data read the same published result: the FAQ on the page equals the `FAQPage` node.
- No price, offer, rating or review anywhere on the page or in its data. No link is `#` or empty. No client logo on this page.
- No block renders an empty band. Every visible section has real content.
- Every query uses the shared fragments (`visibleFilter`, `marketFilter`, `marketOrder`, the projections); none writes its own language, market or visibility rule.
- The hero never moves on first load (spec 0005 AC-8).
- `generateStaticParams` never returns an empty list.

**Security model**: public, read only. No personal data (the WhatsApp and email links are company contacts from site settings). Drafts and hidden services are readable only in draft mode, which only the Presentation tool turns on through the existing `/api/draft-mode/enable` secret check. The page reads with the existing Viewer token on the server only. No new write path.

**Configuration required**: none. No new environment variables or services.

**Critical test scenarios**:
- Happy path: `seed.service.web` at `/ar/services/test-web-development` and `/en/...` answers 200, shows hero, overview, all eight blocks, related work, FAQ, CTA and other services in order, with the JSON-LD graph and the right hreflang. With JavaScript off, the text is all there, verifies **AC-1**, **AC-5** to **AC-14**
- Gate: `/ar/services/test-old-web` answers 308 to `/ar/services/test-web-development` on a production build; an unknown slug answers 404 with the not found body; `seed.service.ksa` answers 404 on `/ar` and `/en` and 200 on `/sa` and `/sa-en`; `/ar/services/_none` is 404, verifies **AC-2**, **AC-3**
- Refresh: on a production deployment, hide `seed.service.video`, then its URL answers 404 and it leaves `sitemap.xml` and `llms.txt`; show it again and it returns 200. Visit an unknown slug (404), then publish a redirect for it, and it answers 308, verifies **AC-4**, **AC-15**
- Draft ids: in draft mode, `seed.service.web` still shows its related work, its FAQ, and other services without itself, verifies **AC-9**, **AC-10**, **AC-12**, **AC-16**
- Market rules: on `/sa`, the `ye` testimonial quote block is absent and the `sa` FAQ is present; on `/ar`, the reverse. The market switch on `seed.service.ksa` goes to `/ar` home, verifies **AC-8**, **AC-10**, **AC-13**
- Levels: at `light` and `still`, the pinned story stacks, gallery and hero clips show posters, and zero video bytes load; at `full`, block headings split and the pinned story pins, mirrored in RTL, verifies **AC-7**, **AC-8**, **AC-20**
- CTA: the WhatsApp link uses the Yemen number on `/ar` and the Saudi one on `/sa`, with the encoded service name; with `whatsapp` and `email` both missing in a unit test, the block does not render; `llms.test.ts` still passes unchanged, verifies **AC-11**
- Draft mode: from Presentation, a hidden service previews on the path AC-16 settles; without draft mode the same URL is 404, verifies **AC-16**
- Studio rules: `fullBleed` with `video`, a `clip` hero without a clip, 2 process steps and 13 blocks are each rejected; a quote pointing at a hidden testimonial warns, verifies **AC-17**
- Accessibility and vitals: axe on all three seed services in four editions at each level; the Web Vitals runs, verifies **AC-19**, **AC-20**

## Build plan

Tracer Bullet: milestone 1 is a thin but real service page through every layer (content, gate, page, both languages, SEO, sitemap, refresh, tests). Each later milestone thickens it and stays shippable.

**Milestone 1: thin thread**
1. Prove the gate first, on a production build (`npm run test:e2e:prod`): a throwaway `services/[slug]/page.tsx` that calls `redirectOrNotFound()` outside `<Suspense>` for a seeded redirect, and checks for a real 308 with `Location`. In the same step, read only `draftMode()` outside `<Suspense>` and check that `next build` still prerenders the page and an unknown slug still answers 404. Record both results in the spec (AC-2 and AC-16 lines) before going on, satisfies **AC-2**, **AC-16**
2. Schema, part one: `coverImage` required; seed redirect `/services/test-old-web`; `seed.service.ksa` (market `sa`); typegen, satisfies **AC-17**, **AC-18**
3. `serviceSlugsQuery` and a first `servicePageQuery` (service fields, `seo`, no blocks yet); `generateStaticParams` with the `_none` sentinel; the page flow (gate, `<JsonLd>`, `ServiceContent` under `<Suspense>`), satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**
4. Hero in the `split` layout with `image` media and the side door; `RichText` and the light overview section; `whatsappHref()` and `mailtoHref()` in `src/lib/contact.ts` (and `llms.ts` switched to `whatsappHref`) and the CTA block; the `ui.service.*` keys in both dictionaries; `EditionBar` on the page, satisfies **AC-1**, **AC-5**, **AC-6**, **AC-11**
5. `generateMetadata` with `pageMetadata()`; the `graph()` of `serviceNode` and `breadcrumbNode`; the `routes.ts` content entry and the `"service"` list in `seoRoutesQuery`; the page contract guard passing, satisfies **AC-13**, **AC-14**, **AC-15**
6. Tests for the thread: Vitest for the contact helpers, the sentinel and the query params; Playwright across four editions (200, 404, 308, Saudi only, market switch, JavaScript off text, hreflang, sitemap and `llms.txt` lines); a production check that hiding refreshes to 404, publishing refreshes a cached 404 to 200, and a new redirect refreshes a cached 404 to 308 (the `@live` webhook check on the Production dataset, run by hand), satisfies **AC-1** to **AC-4**, **AC-11**, **AC-13** to **AC-15**

**Milestone 2: heroes and preview**
7. Schema: `serviceHero` (layout, media kind, clip, video, the rules); typegen, satisfies **AC-17**
8. The `fullBleed` and `oversized` layouts; `clip` media through `AmbientVideo`, `video` media through `VideoPlayer` with the new `lcp` prop; the scrim contrast check; the seed heroes per AC-18, satisfies **AC-5**, **AC-18**
9. Presentation `resolve.locations` and `mainDocuments` for `service`; the draft mode gate, or the preview route, per step 1's result; Playwright for the draft path and the public 404, satisfies **AC-16**

**Milestone 3: story blocks**
10. Schema: the eight objects under `src/sanity/schemaTypes/objects/story/`, the `storyBlocks` array, limits, tone defaults, required headings, the quote warning, Studio previews; `story` on `service`; schema unit tests for each rule; typegen, satisfies **AC-17**
11. `servicePageQuery` gains `story` per the query projections (tone `coalesce`, one branch per block, the quote's filtered dereference), with `testimonialProjection` extracted and `testimonialsListQuery` switched to it; `StoryBlocks` and one server component per block under `src/components/story/`, using `SplitHeadline`, `Reveal`, `PinSection`, `AmbientVideo`, `VideoPlayer`, `SanityImage`, `Tag`, satisfies **AC-7**, **AC-8**
12. Seed both showcase services with their block mixes and the `ye` testimonial; Playwright for each block in four editions at each level (order, headings, pin and stack, posters at `light`, quote hidden on `/sa`), satisfies **AC-8**, **AC-18**

**Milestone 4: related parts**
13. The `publishedId` fragment; `servicePageQuery` gains `relatedWork`, `faqs` and `otherServices` through it; the three sections with their headings and empty rules; the `FAQPage` node from the same list; seed FAQs and the work link; Playwright for each section, its order and its empty state, satisfies **AC-9**, **AC-10**, **AC-12**, **AC-14**, **AC-18**

**Milestone 5: quality bar and sign off**
14. Axe at every level in four editions on the three seed services; heading order and Tab order checks; reduced motion; the Web Vitals runs per spec 0005 AC-11, satisfies **AC-19**, **AC-20**
15. `design.md`: a Service page section (spine, hero layouts, each block and its tone default) and the new components; the blocks and heroes on the design preview page, satisfies **AC-7**, **AC-21**
16. Your review on a Vercel preview of each hero layout and block (Arabic and English, mobile and desktop, `full` and `light`), recorded in `verify.md`; fixes until each is approved, satisfies **AC-21**

## Consequences

**Positive**:
- Every service page reads differently while staying managed content, and editors can make a new service feel special without a developer.
- The page pattern (gate, prerender, tags, metadata, JSON-LD, registry entry, preview) is proven once and copied by case studies, sectors and bundles.
- The story blocks are shared objects, so later page types adopt them with no rework.
- The page carries real indexable text (required overview) whatever blocks an editor picks.

**Negative / tradeoffs**:
- Eight blocks times three tones times two directions times three motion levels is a large test surface; each block costs a Playwright and axe pass.
- Editors carry more responsibility: a badly composed story (three heavy media blocks in a row) can still look busy. The limits and tone defaults reduce this, but do not remove it.
- `coverImage` turning required means any existing service without a cover fails validation on its next edit (the seed has covers; production has no services yet).
- The hero cannot animate on load (spec 0005 AC-8), so the "signature motion" lives in the clip, the block headings and the pinned story, not the `<h1>`.
- Until features 11, 13 and 15 ship, the breadcrumb has no side step, work cards don't link, and the CTA goes to WhatsApp and email rather than a contact form.
- The four design skills live outside the repo, so a machine without them builds from `design.md` alone.

**Neutral**:
- `llms.ts` moves its WhatsApp link building to the shared `whatsappHref()`.
- `VideoPlayer` gains an `lcp` prop.
- A new `src/components/story/` folder and `src/components/content/rich-text.tsx`; the FAQ page (feature 20) and case studies reuse `RichText`.

## Follow-up

- [ ] Feature 10 (site shell): move `EditionBar` from this page into the header.
- [ ] Feature 11: add the Built or Seen step to the breadcrumb (structured data and a visible trail) and link each side's overview from the service page.
- [ ] Feature 13: turn related work cards into links to their case studies, and consider adopting `storyBlocks` on `work`.
- [ ] Feature 15: make the contact page the primary CTA action and keep WhatsApp and email beside it.
- [ ] Feature 18: decide whether services need Saudi wording overrides (like `siteSettings.sa`), since `/sa` shows the same service text today.
- [ ] Feature 21: track CTA clicks (WhatsApp, email) as analytics events after consent.
- [ ] Spec 0006 Follow-up on the Production webhook delete trigger: confirm it before this feature ships, since AC-4 depends on it.
- [ ] The design skills `build-awwwards-quality-sites`, `high-end-visual-design`, `design-taste-frontend` and the `frontend-design` plugin are installed at user level only. Consider adding them to the project's skills (or listing them under `## Agent skills` in root `AGENTS.md`), so `/develop` on any machine follows the same art direction.
- [ ] `portable-text-serialization` is installed but listed only in `src/sanity/AGENTS.md`; `RichText` lives in `src/components/content/`, so a pointer there belongs in the nested context once it exists.
