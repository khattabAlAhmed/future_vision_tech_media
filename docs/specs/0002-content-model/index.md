# 0002. Bilingual Sanity content model with market, visibility and order

**Date**: 2026-10-17
**Status**: In Progress

## Summary

This spec decides the shape of every piece of managed content on the site: which content types exist in Sanity, what fields they have, and how they link. Each text field holds Arabic and English side by side in one document, and every listable item carries a market (all, Yemen, Saudi), a visible switch and a drag order. Pages read content through a few shared query pieces that apply the language, market and visibility rules in one place, so no page can get them wrong. This feature builds the shared pieces and the Phase 1 types now; later types (bundles, posts, reports, page singletons) follow the same pattern and arrive with the feature that needs them.

## Requirements

**User stories**:
- As an editor, I want to add, edit, hide and reorder services, work, testimonials, team members and FAQ in one place, in both languages, so that the site stays current without a developer.
- As an editor, I want to set a market on each item, so that Saudi visitors on `/sa` see Saudi content first while nothing is hidden by location.
- As an editor, I want to enter the shared numbers (projects, years, clients, markets, team size) once, so that every page and both languages show the same numbers.
- As a visitor, I want every page fully in my language, so that I never meet untranslated text.
- As a developer, I want one typed set of query pieces for language, market and visibility, so that each page feature reads content the same way.

**Acceptance criteria** (the contract):
- **AC-1**: The Studio at `/studio` shows these types, grouped: Site settings (a singleton, see Feature design), Services, Sectors, Work, Clients, Testimonials, Team, FAQ. Site settings opens directly as one document and has no create or duplicate action.
- **AC-2**: Every text field a visitor can see has an Arabic and an English value. For a required field, Publish is blocked with a clear message naming the missing language while the draft can still be saved. An optional text field must have both languages or neither (one language alone blocks publishing).
- **AC-3**: Service, sector, work, testimonial, team member and FAQ each have `market` (`all` by default, `ye`, `sa`), `visible` (off by default) and a drag and drop order in the Studio. Service, work and testimonial also have `showOnHome` (off by default).
- **AC-4**: Lists read through the shared query pieces follow the market rule. The default version (`$market` = `ye`) returns visible items with market `all` or `ye` in drag order. The Saudi version (`$market` = `sa`) returns visible items with market `all` or `sa`, `sa` items first, each group in drag order. Work is the exception: every visible case study is returned on both versions (on `sa`, `sa` work first). Hidden items never appear outside draft mode, and links to hidden services, sectors or clients are dropped from results.
- **AC-5**: In draft mode (Presentation preview), hidden items are returned too, so an editor can preview an item before switching it visible.
- **AC-6**: Service, sector and work have an optional per item `seo` object (title, description per language, share image). The resolved SEO values are never empty: title falls back to the item title, description to the item summary then the site default, share image to the item cover image then the site default share image.
- **AC-7**: The shared numbers (projects delivered, years of experience, clients served, markets served, team size) exist only in site settings as whole numbers of zero or more. One query returns them, and no other type or source file stores them.
- **AC-8**: The existing scaffold page at `/ar` and `/en` reads site settings and shows the short brand name and the proof line built from the shared numbers in its language. Publishing a new number on `production` updates the page without a redeploy (through the existing `/api/revalidate` tag refresh).
- **AC-9**: Site settings has default contact details and message plus a Saudi override group (phone, WhatsApp, headline, supporting line). The settings query returns, for a given `$market`, the Saudi value when `$market` is `sa` and the override is filled, else the default.
- **AC-10**: Service, sector and work have one slug shared by both languages: required, lowercase Latin letters, digits and single hyphens, unique within its type, generated from the English title on request.
- **AC-11**: Deleting a client, service or sector that another document links to is refused by the Studio, which shows what links to it. Links inside rich text accept only `http`, `https`, `mailto` and `tel` URLs (so `#` and relative links are rejected). Phone and WhatsApp numbers must be in international form (`+967…`, `+966…`).
- **AC-12**: Work links to at least one service and to zero or more sectors and one optional client. Whether a case study is tech, media or both is derived at read time from the `side` of its visible linked services and is never stored on the work.
- **AC-13**: A case study has required challenge, what we did and result sections (rich text, both languages) and at least one result metric (`value` plus a label in both languages).
- **AC-14**: A testimonial requires a client, the quote in both languages and the language it was originally said in. The query returns `isTranslated` = true when the page language differs from the original language.
- **AC-15**: A client logo is returned by queries only when that client's `logoApproved` switch is on.
- **AC-16**: Every non decorative image requires alt text in both languages; an image marked decorative needs none. A client logo always uses the client's name as its alt text.
- **AC-17**: No schema type has a price, cost or fee field.
- **AC-18**: `npm run seed` loads a small labeled test set (site settings, 2 services on different sides, 1 sector, 1 client, 1 case study, 1 testimonial, 1 team member, 2 FAQ, with at least one `sa` item and one hidden item) into the `development` dataset only. The script has no way to target `production`.
- **AC-19**: `npm run typegen` produces types for every schema type and query, and `npm run typecheck` and `npm run lint` pass.
- **AC-20**: Every language pick in a query is typed as the plain field type (for example `headline: string | null`, `challenge: BlockContent | null`), never as an array. `npm run lint` fails if a GROQ template in `src/sanity/lib/` contains `[$locale]` or a `$locale == "en"` arm.

## Decision

**Chosen option**: Option 1: One document per item with paired `{ar, en}` fields, a shared common field set, and shared GROQ query pieces (reasoning and options: see [rationale.md](rationale.md)).

Model every content item as a single Sanity document whose visible text fields are `{ar, en}` objects, give every listable type the same `market`, `visible` and `orderRank` fields from shared helpers, link items with strong references in one direction, and have pages read through shared GROQ fragments that pick the language by `$locale` and apply the market and visibility rules.

**Implementation skills**: `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`, schema, localization, GROQ, TypeGen) · `content-modeling-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/content-modeling-best-practices/`, reference vs embedding, reuse) · `sanity-singletons` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-singletons/`, the `document.singletons` registry for site settings and later page singletons)

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Feature design

### Settled picks (from the design conversation)

| Dimension | Pick |
|---|---|
| Language storage | Paired `{ar, en}` object fields in one document |
| Market | Single choice `all` \| `ye` \| `sa`, default `all` |
| Show or hide | `visible` boolean, default off |
| Ordering | Drag and drop with `@sanity/orderable-document-list` (`orderRank` field) |
| Build now | Shared pieces plus Phase 1 types; `bundle`, `post`, `report` and page singletons later |
| Home picks | `showOnHome` switch; home lists use the normal drag order |
| Slugs | One shared English slug per item |
| Saudi order | Derived: `sa` items first, then the rest |
| Market rule | Filter with a work exception (see AC-4) |
| Clients | Own `client` type with `logoApproved` |
| Agent drafts | By process now, Contributor role when on Growth |
| Fixed pages | One singleton per page with typed fields, built by each page feature |
| FAQ | `faq` documents, optionally linked to services |
| SEO fields | Optional, fall back to content |
| Saudi copy | Override group inside the one site settings document |
| Work and services | Work references services; reverse query on the service page |
| Tech or media | Derived from linked services' `side` |
| Case study | Fixed sections plus required metrics |
| Testimonial | Original language plus marked translation |
| Missing text | Blocks publishing |
| References | Strong; queries skip hidden targets |
| Language in query | GROQ picks with `select($locale == "ar" => field.ar, field.en)` |
| Seed data | NDJSON seed imported into `development` only |

### Implementation calls made in this spec

- **Default for `visible`: off on every listable type.** Nothing goes public by accident, which matters most when agents draft content. Runner up: on by default for everything except services (fewer clicks, but an agent's draft becomes public the moment a human publishes it without a second look).
- **Paired fields are fixed `ar` and `en` subfields**, defined from the existing `locales` list in `src/app/(site)/locales.ts` so the language list lives in one place. Runner up: a hardcoded pair (simpler, but a second copy of the list).
- **Draft mode shows hidden items** through an `$includeHidden` query parameter. The page computes it from the options it already has, `includeHidden: opts.perspective !== "published"`, and passes it inside `params` (not as a new `DynamicFetchOptions` field, which `fetchSanity()` would silently drop). Published reads always pass `false`, so the public cache stays shared. Runner up: always filter hidden (simpler, but an editor cannot preview before going live).
- **Every query param is always passed as a primitive** (GROQ has no optional params): `$locale` (`ar` \| `en`, narrowed at the boundary with the `Locale` type and `isLocale()` from `src/app/(site)/locales.ts`, so the language pick's default arm only ever means English), `$market` (`ye` \| `sa`, narrowed at the boundary with a `Market` literal type so no other value reaches the cache key), `$includeHidden` (boolean), and `$side` (`built` \| `seen` \| `null`, where null means both).
- **Draft content can be incomplete.** Validation only guards publishing, so a draft may have one language empty. Query result types stay nullable and page code renders null text as nothing (it never falls back to the other language on the public site; published documents always have both).
- **Proof line on the scaffold page** shows projects, years and clients only, from a two language template in code (for example `{projects}+ projects · {years} years · {clients} clients` and its Arabic twin). Digits are Latin until feature 5 decides digit display. Markets and team size are stored now for the about page and the home page.
- **Fragments and TypeGen.** Fragments are `const` strings interpolated into `defineQuery` templates; TypeGen resolves constant string interpolation. Milestone 1 proved this on `siteSettingsQuery`: the interpolated `siteSettingsDoc` fragment types correctly, so fragments stay in `fragments.ts`. Picking a language is a writing convention, not a helper function, because TypeGen cannot evaluate function calls.
- **The language pick is spelled `select($locale == "ar" => x.ar, x.en)`**, for every paired field in every query and fragment, including inside `coalesce` and list projections. TypeGen does not know `$locale` is a string, so `x[$locale]` is typed as an array filter (`Array<{ar, en}> | null`) even though it returns the right string at runtime. The `select` form is typed precisely: `string | null` for `localeString` and `localeText`, `BlockContent | null` for `localeBlockContent` (checked against the extracted schema with `groq-js` 2.0.0 on 2026-10-17). An ESLint `no-restricted-syntax` rule in `eslint.config.mjs`, scoped to `src/sanity/lib/**/*.ts`, matches template literal text (`TemplateElement[value.raw=...]`, so comments are never checked) against two patterns: `/\[\s*\$locale\s*\]/` (the array typed pick, with or without spaces) and `/\$locale\s*==\s*"en"/` (only the `"ar"` arm is allowed, which catches swapped arms). Write each selector with `String.raw` so the backslashes reach esquery intact (checked on 2026-10-17: both flag the bad forms, and a comment or `isTranslated` passes). It runs in `npm run lint`, pre commit and CI today, without waiting for Vitest. Uses of `$locale` that are not a field pick stay allowed: today only `"isTranslated": originalLanguage != $locale`. A bare `title.en` cannot be caught by a pattern; `/check verify` catches it by running both languages. The route boundary calls `notFound()` for a segment that fails `isLocale()`, never falls back to English, so the default arm cannot hide a bad locale. A `coalesce` whose last arm is a required field (SEO title) is still typed `string | null`; consumers handle null as usual. Runner up: both arms explicit (`select($locale == "ar" => x.ar, $locale == "en" => x.en)`), same type and a null for an unknown locale, but longer on every field and redundant once `$locale` is narrowed. Rejected: fetching `x{ar, en}` and picking in TypeScript (doubles the payload and breaks the per language `coalesce` fallbacks in SEO and the Saudi overrides), and casting the generated types (hides real mistakes).
- **Seed by `sanity dataset import`** of a committed NDJSON file into the literal dataset `development`, using the developer's Sanity CLI login. No write token is added to any env file, which keeps the "no write token" rule from spec 0001. Runner up: a Node script with a write token (more flexible, but adds a secret and a way to point at `production`).
- **Seed documents use ids prefixed `seed.`** and titles prefixed `[Test]` / `[تجربة]`, and the import uses `--replace`, so running it twice gives the same result. The one exception is site settings, which keeps its fixed id `siteSettings`. Seed images point at one small committed PNG (`seed/assets/placeholder.png`) through `_sanityAsset: "image@file://./seed/assets/placeholder.png"`, and every listable seed document carries an explicit `orderRank` value so the order is defined. Removing a document from the seed file does not delete it from the dataset; delete it in the Studio.
- **Stat labels live in code**, in the UI text dictionary of feature 4/5, not in Sanity. Only the numbers are managed content. Runner up: label fields in Sanity (more editor control, but the labels never change and would be one more thing to translate).
- **Result metric `value` is one string shared by both languages** (for example `+40%`), so the number cannot differ between languages. How digits are displayed per language is a design system question (feature 5).
- **Slug changes after publish** show a warning description in the Studio ("changing this breaks shared links"). Redirects for changed slugs are left to the SEO foundation (feature 7).

### Data model sketch

**Shared objects** (`src/sanity/schemaTypes/objects/`):

| Object | Fields | Rules |
|---|---|---|
| `localeString` | `ar: string`, `en: string` | Requiredness set per use through the helper rule `requireLocales()` (both) or `bothOrNeither()` (optional fields) |
| `localeText` | `ar: text`, `en: text` | Same helper rules; optional `max` length per use |
| `blockContent` (array) | blocks: `normal`, `h2`, `h3`; lists: bullet, number; marks: `strong`, `em`; annotation `link { href: url }` | `href` must be `http`, `https`, `mailto` or `tel` |
| `localeBlockContent` | `ar: blockContent`, `en: blockContent` | Same helper rules |
| `accessibleImage` | `image` (hotspot on), `alt: localeString`, `decorative: boolean` (default false) | `alt` required in both languages unless `decorative` |
| `youtubeVideo` | `url: url`, `title: localeString` (required) | `url` must be a `youtube.com/watch`, `youtu.be` or `youtube.com/embed` URL |
| `seo` | `title: localeString` (max 60, warning), `description: localeText` (max 160, warning), `shareImage: image` | All optional; each text field both or neither |
| `metric` | `value: string` (required, max 12), `label: localeString` (required) | none |
| `socialLink` | `platform: string` (list: `instagram`, `x`, `linkedin`, `youtube`, `tiktok`, `facebook`, `behance`), `url: url` (required) | none |

**Common field helpers** (`src/sanity/schemaTypes/shared/fields.ts`), pure functions returning field definitions:
- `marketField()`: `market: string`, list `all` / `ye` / `sa` shown as radio, initial `all`, required.
- `visibleField()`: `visible: boolean`, initial `false`.
- `orderRankField(type)`: from `@sanity/orderable-document-list`, hidden in the form, with `newItemPosition: "after"` so a new item gets a rank (last) instead of none.
- `showOnHomeField()`: `showOnHome: boolean`, initial `false`.
- `slugField()`: `slug: slug`, source `title.en`, a `slugify` that lowercases and keeps `[a-z0-9-]`, required, pattern `^[a-z0-9]+(?:-[a-z0-9]+)*$`, unique within its type.

**Documents built in this feature** (all text fields below are `localeString` / `localeText` / `localeBlockContent` unless the type says otherwise; "req" means required in both languages):

| Type | Fields | Links |
|---|---|---|
| `siteSettings` (singleton, id `siteSettings`) | `brandFull` req, `brandShort` req, `headline` req, `supportingLine` req, `email: string` (email, req), `phone: string` (req, international), `whatsapp: string` (req, international), `socialLinks: socialLink[]`, `stats { projects, yearsExperience, clients, markets, teamSize }` (each `number`, integer, min 0, req), `defaultSeo { description: localeText req, shareImage: image req }`, `sa { phone?, whatsapp?, headline?, supportingLine? }` (each optional; text ones both or neither) | none |
| `service` | `title` req, `slug`, `side: string` (`built` \| `seen`, req), `summary` req (max 200), `body` req, `coverImage: accessibleImage` (optional), `seo`, `showOnHome`, common | none (work and FAQ point to it) |
| `sector` | `title` req, `slug`, `summary` req, `image: accessibleImage` (optional), `seo`, common | none |
| `client` | `name` req, `country: string` (ISO 3166 alpha 2, req, list with `YE`, `SA` first then other Gulf codes), `logo: image` (optional; its alt text is always the client name, so it needs no alt field), `logoApproved: boolean` (initial false), `website: url` (optional), `sector` (optional) | → `sector` (N:1) |
| `work` | `title` req, `slug`, `year: number` (integer, req, 2018 to next calendar year, upper bound computed when validation runs), `summary` req (max 240), `coverImage: accessibleImage` (req), `heroVideo: youtubeVideo` (optional), `challenge` req, `approach` req, `result` req (all `localeBlockContent`), `metrics: metric[]` (min 1, max 6), `gallery: (accessibleImage \| youtubeVideo)[]` (max 20), `client` (optional), `services` (min 1, unique), `sectors` (unique), `seo`, `showOnHome`, common | → `client` (N:1), → `service` (N:M), → `sector` (N:M) |
| `testimonial` | `quote` req (`localeText`, max 600), `originalLanguage: string` (`ar` \| `en`, req), `personName` req, `personRole` (optional, both or neither), `photo: accessibleImage` (optional), `video: youtubeVideo` (optional), `client` (req), `work` (optional), `showOnHome`, common | → `client` (N:1), → `work` (N:1) |
| `teamMember` | `name` req, `role` req, `photo: accessibleImage` (req, not decorative), `bio` (optional `localeText`, max 400), common | none |
| `faq` | `question` req, `answer` req (`localeBlockContent`), `services` (optional, unique), common | → `service` (N:M) |

"common" = `market`, `visible`, `orderRank`. `client` has none of them because it never shows on its own. All references are strong (the default), so Sanity refuses to delete a referenced document. There is no stored tech or media field on `work`, and no price, cost or fee field anywhere.

**Specified now, built by a later feature** (same patterns, no new decisions needed):

| Type | Built by | Shape |
|---|---|---|
| `bundle` | feature 26 | `title`, `slug`, `summary`, `includes: localeString[]`, `services` (N:M), `seo`, `showOnHome`, common. No price field. |
| `post` | feature 29 (its `/architect` settles topics and authors) | one document per article with paired fields, `slug`, `publishedAt`, `excerpt`, `body` (a richer `localeBlockContent` with images and video), `author` → `teamMember`, `services`, `sectors`, `seo`, common |
| `report` | feature 30 | like `post`, plus an optional downloadable file |
| Page singletons: `homePage`, `builtPage`, `seenPage`, `aboutPage`, `gulfClientsPage`, `contactPage`, `faqPage`, `privacyPage`, `termsPage`, `cookiesPage` | each page's feature (9, 11, 14, 15, 16, 19, 20) | a document type per page (pages with the same shape may share a type, for example one `legalPage` type behind three singletons), registered in `document.singletons` with a fixed id, holding the page's typed fields plus `seo`. No `market` field: Saudi differences go in an `sa` override group like site settings. |

### Studio structure

`src/sanity/structure.ts` builds this list (replacing the default list):

1. Site settings (`S.listItem().singleton('siteSettings')`)
2. Divider
3. Services, Sectors, Work, Testimonials, Team, FAQ, each as an `orderableDocumentListDeskItem` (drag list)
4. Clients (plain list, sorted by English name)

`sanity.config.ts` registers `document.singletons: ['siteSettings']` (the API requires `sanity` 6.17 or later; the project has `^6.19.0`). Each document preview shows the Arabic title, with the English title, market and a "hidden" marker in the subtitle so editors see state at a glance.

### API surface (GROQ query pieces and queries)

There are no HTTP endpoints. The surface is the shared fragments and queries in `src/sanity/lib/`, read through `fetchSanity()` (published) or `sanityFetch` (draft mode).

Shared fragments (`src/sanity/lib/fragments.ts`, plain string constants interpolated into `defineQuery` templates):

| Fragment | GROQ | Purpose |
|---|---|---|
| `visibleFilter` | `($includeHidden == true \|\| visible == true)` | Hide hidden items outside draft mode |
| `marketFilter` | `market in ["all", $market]` | Market rule for everything except work |
| `marketOrder` | `\| order(select($market == "sa" && market == "sa" => 0, 1) asc, orderRank asc)` | A pipe piece appended right after the filter: Saudi items first on `/sa`, plain drag order elsewhere (`orderRank` is a string that sorts correctly as text) |
| `sideFilter` | `($side == null \|\| side == $side)` | Optional Built or Seen filter on services |
| (convention) | `"<field>": select($locale == "ar" => <field>.ar, <field>.en)` | Pick the page language; written inline, not a function (see the language pick call above) |
| `imageProjection` | `"image": image{asset, hotspot, crop}, "alt": select($locale == "ar" => alt.ar, alt.en), decorative` | An `accessibleImage` plus its alt in the page language |
| `seoProjection(imagePath)` | `"seo": { "title": coalesce(select($locale == "ar" => seo.title.ar, seo.title.en), select($locale == "ar" => title.ar, title.en)), "description": coalesce(select($locale == "ar" => seo.description.ar, seo.description.en), select($locale == "ar" => summary.ar, summary.en), select($locale == "ar" => *[_id == "siteSettings"][0].defaultSeo.description.ar, *[_id == "siteSettings"][0].defaultSeo.description.en)), "image": coalesce(seo.shareImage.asset, <imagePath>.image.asset, *[_id == "siteSettings"][0].defaultSeo.shareImage.asset) }` | Never empty SEO values; returns the image as an asset reference only. `<imagePath>` is `coverImage` for service and work, `image` for sector (one constant per type, so TypeGen still sees plain strings) |
| `sidesProjection` | `"sides": array::unique(services[]->[(<visibleFilter>) && defined(side)].side)` | Derived tech or media for work; an empty array means no badge |
| `sectorsProjection` | `"sectors": sectors[]->[(<visibleFilter>)]{ "slug": slug.current, "title": select($locale == "ar" => title.ar, title.en) }` | Visible linked sectors only |
| `clientProjection` | `"client": client->{ "name": select($locale == "ar" => name.ar, name.en), country, "logo": select(logoApproved == true => logo.asset, null), "logoAlt": select($locale == "ar" => name.ar, name.en) }` | Client name always; logo only when approved, with the name as its alt |

Queries added in this feature (`src/sanity/lib/queries.ts`):

| Query | Params | Returns | Tags |
|---|---|---|---|
| `siteSettingsQuery` | `$locale`, `$market` | brand names, headline and supporting line (Saudi override applied), email, phone, WhatsApp (override applied), social links, `stats`, default SEO. Ignores `$includeHidden` (site settings has no `visible`). | `siteSettings` |
| `servicesListQuery` | `$locale`, `$market`, `$includeHidden`, `$side` (always passed, null for both) | services `{ _id, "slug": slug.current, side, title, summary, coverImage, showOnHome, seo }` filtered by `visibleFilter`, `marketFilter`, `sideFilter`, then `marketOrder` | `service`, `siteSettings` |
| `workListQuery` | `$locale`, `$market`, `$includeHidden` | work `{ _id, "slug": slug.current, title, summary, year, coverImage, sides, sectors, client }` filtered by `visibleFilter` only (no market filter: every visible case study shows on both versions), then `marketOrder` | `work`, `service`, `sector`, `client` |
| `testimonialsListQuery` | `$locale`, `$market`, `$includeHidden` | testimonials `{ "quote": select($locale == "ar" => quote.ar, quote.en), "isTranslated": originalLanguage != $locale, personName, personRole, photo, video, client }`; the quote always shows in the page language, `isTranslated` only drives a "translated" label | `testimonial`, `client` |

The page features add their own queries (service page, case study, about, FAQ) from these fragments; they do not invent new filter logic. Pages build `params` from the route (`locale`, `market`) and from `getDynamicFetchOptions()` (`includeHidden`), always passing every param the query declares.

**Value sourcing**:

| Action | Value produced / displayed | Source |
|---|---|---|
| Any query | page language | `$locale` param from the `[locale]` route segment (`ar` \| `en`) |
| Any query | market | `$market` param: `ye` for the default routes, `sa` for `/sa` (routing is feature 4; until it ships, every page passes `ye`) |
| Any query | include hidden items | `$includeHidden` = `opts.perspective !== "published"`, where `opts` comes from `getDynamicFetchOptions()`; passed in `params` |
| `servicesListQuery` | Built or Seen filter | `$side` param, `null` for both |
| Client projection | logo alt text | derived: the client's name in the page language |
| `seoProjection` | share image for a sector | `seo.shareImage`, then `sector.image`, then the site default |
| `siteSettingsQuery` | headline, supporting line, phone, WhatsApp | when `$market == "sa"`, `coalesce` of the Saudi override and the default field, each picked in the page language; else the default field |
| `siteSettingsQuery` | proof line numbers | `siteSettings.stats.*` columns |
| Scaffold page (AC-8) | proof line text | `stats.projects`, `stats.yearsExperience`, `stats.clients` from Sanity, placed into a two language template in code; Latin digits |
| `workListQuery` | tech or media | derived: unique `side` values of the work's visible linked services |
| `testimonialsListQuery` | `isTranslated` | derived: `originalLanguage != $locale` |
| Any client projection | logo | `client.logo` only when `client.logoApproved == true`, else null |
| `seoProjection` | title, description, share image | `seo.*` then item `title` / `summary` / `coverImage`, then `siteSettings.defaultSeo` |
| Lists | order | `orderRank` from the orderable plugin, after the Saudi first rule on `sa` |
| Home blocks (later) | which items show | `showOnHome == true` plus `visibleFilter` and `marketFilter` |
| `npm run seed` | target dataset | the literal `development` in the npm script |

**Key invariants**:
- Every visible text field has both `ar` and `en` at publish time (Studio validation errors block publishing).
- Shared numbers live only in `siteSettings.stats`; no other type has a field for them, and no source file contains them.
- Market is exactly one of `all`, `ye`, `sa` on every listable item.
- Tech or media on work is always derived from its services, never stored.
- A client logo is shown only with `logoApproved`.
- A referenced document cannot be deleted (strong references).
- No price, cost or fee field exists in any schema.
- No page writes its own visibility or market filter; it uses the shared fragments.
- Every query is fetched with tags for every `_type` that appears anywhere in its text: its own type, types followed through references, and types read in subqueries (any query using `seoProjection` is also tagged `siteSettings`).
- Required strings reject empty or whitespace only values, so `coalesce` fallbacks (which skip only null) behave as intended.
- Query params are primitives only, and every declared param is always passed.

**Security model**:
- Public visitors read published documents from the public `production` dataset. Nothing private lives in Sanity: leads stay in Neon (spec 0001). The model adds no personal data beyond team members' names, roles and photos, which they agree to publish, and testimonial authors' names and roles, which the client approves before publishing.
- Editors use Studio roles on the Sanity Free plan (Administrator and Viewer). Publishing is a human action in the Studio.
- AI agents work through the hosted Sanity MCP server and are instructed to create drafts only; a human reviews and publishes. On the Free plan this is enforced by process, not by a role (known gap, see Follow-up).
- No write token exists in the app or its env. The seed uses the developer's own CLI login.

**Configuration required**:
- No new environment variables. One new dependency: `@sanity/orderable-document-list` (confirm it supports the installed `sanity` 6 major before installing; never use `--force` or `--legacy-peer-deps`).

**Critical test scenarios**:
- Happy path: publish a service with both languages, `visible` on, market `all`; `servicesListQuery` returns it for `ar` and `en` and both markets in drag order, verifies **AC-3**, **AC-4**
- Market rule: an `sa` testimonial is returned on `sa` (first) and not on `ye`; an `sa` case study is returned on both, first on `sa`, verifies **AC-4**
- Hidden: a hidden service is absent from lists and from a work item's `sides`, but present when `$includeHidden` is true, verifies **AC-4**, **AC-5**, **AC-12**
- Failure case: a service with an empty English summary cannot be published and the message names English; the draft still saves, verifies **AC-2**
- Failure case: deleting a client linked from a published case study is refused (a draft only referrer does not block deletion), verifies **AC-11**
- Cache: publishing a new site default share image refreshes the services list (it is tagged `siteSettings`), verifies **AC-6**
- SEO fallback: a work item with no `seo` returns its title, summary and cover image as SEO values; with no cover image on a service, the site default share image, verifies **AC-6**
- Numbers: change `stats.projects` in the development Studio and see the scaffold page update in draft mode; on production through the webhook, verifies **AC-7**, **AC-8**
- Logo rule: a client with a logo but `logoApproved` off returns `logo: null`, verifies **AC-15**
- Seed safety: `npm run seed` imports into `development`; the script text contains no dataset variable, verifies **AC-18**
- Language pick types: after `npm run typegen`, `SiteSettingsQueryResult` has `headline: string | null` (not an array); adding `title[$locale]` or `select($locale == "en" => title.en, title.ar)` to `queries.ts` makes `npm run lint` fail, while a comment mentioning `[$locale]` does not, verifies **AC-20**
- Permission: an agent working through the MCP creates a draft; it is not visible on the public site until a human publishes it, verifies the scope's agent rule (process, see Security model)

## Build plan

Tracer Bullet: the first slice threads site settings from the Studio to a real page and back through the publish refresh, then each slice adds types on that proven path.

**Milestone 1: thin thread through site settings**
1. Add the shared objects (`localeString`, `localeText`, `blockContent`, `localeBlockContent`, `accessibleImage`, `youtubeVideo`, `seo`, `metric`, `socialLink`) and the validation helpers (`requireLocales`, `bothOrNeither`, international phone pattern), satisfies **AC-2**, **AC-11**, **AC-16**
2. Add `siteSettings` with stats, default SEO and the `sa` override group; register it in `document.singletons`; build the new Studio structure with the Site settings item, satisfies **AC-1**, **AC-7**, **AC-9**
3. Add `fragments.ts` and `siteSettingsQuery` built from an interpolated fragment; run `npm run typegen` and confirm the result type is precise (not `unknown`), satisfies **AC-9**, **AC-19**
3a. Rewrite every `[$locale]` pick in `siteSettingsQuery` to the `select` spelling (including the Saudi `coalesce` arms and `defaultSeo.description`), update the convention comment in `fragments.ts`, add the ESLint guard rule, and rerun `npm run typegen`; confirm `brandShort`, `headline` and `defaultSeo.description` are `string | null` and `npm run lint` passes, satisfies **AC-20**
4. Read site settings on the scaffold `[locale]` page (short brand name plus the proof line, labels from a small two language dictionary in code), tagged `siteSettings`, satisfies **AC-8**
5. Add the NDJSON seed with site settings and the `npm run seed` script targeting `development`, satisfies **AC-18**

**Milestone 2: listable types and the shared rules**
6. Install `@sanity/orderable-document-list`; add the common field helpers (`marketField`, `visibleField`, `orderRankField`, `showOnHomeField`, `slugField`), satisfies **AC-3**, **AC-10**
7. Add `service` and `sector`; add their drag lists and previews to the Studio structure, satisfies **AC-1**, **AC-3**, **AC-6**, **AC-10**
8. Add `visibleFilter`, `marketFilter`, `marketOrder`, `sideFilter`, `seoProjection` and `servicesListQuery`; add a small helper that builds `params` (`locale`, `market`, `includeHidden` from the perspective), satisfies **AC-4**, **AC-5**, **AC-6**

**Milestone 3: work, clients and testimonials**
9. Add `client` (logo rule) and `work` (sections, metrics, gallery, references), satisfies **AC-11**, **AC-12**, **AC-13**, **AC-15**
10. Add `testimonial` with `originalLanguage`, satisfies **AC-14**
11. Add `sidesProjection`, `sectorsProjection`, `clientProjection`, `workListQuery` and `testimonialsListQuery` with their full tag lists, satisfies **AC-4**, **AC-12**, **AC-14**, **AC-15**

**Milestone 4: team, FAQ, full seed and checks**
12. Add `teamMember` and `faq`, and their drag lists, satisfies **AC-1**, **AC-3**
13. Extend the seed to the full labeled set (both sides, an `sa` item, a hidden item, a linked client and case study), satisfies **AC-18**
14. Run `npm run typegen`, `npm run typecheck` and `npm run lint`; confirm no schema has a price, cost or fee field, satisfies **AC-17**, **AC-19**

## Consequences

**Positive**:
- Every page feature after this one gets language, market, visibility and order for free from shared pieces, so the honesty and translation rules hold by construction.
- Editors work on one document per item and see both languages side by side; images, links, market and order are set once.
- Numbers, client names and logo permissions each live in one place, so they cannot disagree across pages or languages.
- TypeGen types every query result, so a missing field breaks the build instead of a live page.

**Negative / tradeoffs**:
- Publishing is all or nothing per item: an editor cannot publish the Arabic version while the English is still being written.
- Cache refresh is by `_type`, so publishing one client refreshes every page that reads work or testimonials. Fine at this size (spec 0001 already accepts it).
- `visible` off by default means two steps to go live (switch on, then publish). Deliberate, but editors will forget it at first.
- Adding a third language later means a schema migration of every paired field (the internationalized array plugin would have avoided that).
- Every language pick is a `select(...)` that names both languages, so queries are longer than `field[$locale]`, and a third language also means adding an arm to each one (find them with a search for every use of `$locale`).
- Agent drafts are approved by process only until the Growth plan.
- One more Studio plugin to keep compatible with Sanity major upgrades.

**Neutral**:
- Page singletons, bundles, posts and reports arrive with their features and must follow this spec's patterns.
- `$market` is `ye` everywhere until feature 4 adds the `/sa` routes.
- The scaffold page's proof line is a temporary reader; the home page feature replaces it.

## Follow-up

- [ ] Confirm `@sanity/orderable-document-list` supports the installed `sanity` 6 major before installing; if it does not, fall back to a numeric `order` field (the runner up) and record it here.
- [ ] Agent publishing gap: keep the drafts only rule as process, and switch the agent's MCP token to the Contributor role when the project moves to Sanity Growth (ties to the spec 0001 follow-up on Sanity roles).
- [ ] Feature 7 (SEO foundation) owns redirects for changed slugs, sitemap and `llms.txt` built on `visibleFilter`.
- [ ] Feature 4 (languages and market routing) supplies `$market` from the route and the UI text dictionary that holds stat labels.
- [ ] Each page feature (9, 11, 14, 15, 16, 19, 20) adds its page singleton following the page singleton contract above.
- [ ] `src/sanity/AGENTS.md` should gain the shared fragment rule ("no page writes its own visibility or market filter") and the seed command; `/sync` owns that edit.
- [ ] Record `@sanity/orderable-document-list` under the Sanity area, and the declined Agent Skill search for it, in the `## Agent skills` notes; `/sync` owns that edit.
