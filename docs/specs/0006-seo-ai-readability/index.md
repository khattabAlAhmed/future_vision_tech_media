# 0006. SEO and AI readability through one server toolkit, a route registry and guards

**Date**: 2026-10-20
**Status**: In Progress

## Summary

Search engines and AI readers get everything they need from one small server toolkit in `src/lib/seo/`: a `pageMetadata()` helper for titles, descriptions, share images, canonical and hreflang; typed structured data (JSON-LD, the hidden facts block search engines read); and `sitemap.xml`, `robots.txt` and `llms.txt` generated from managed content. Every page the site will ever have is listed once in an SEO route registry, which feeds the sitemap and `llms.txt`, and two automatic guards (a Vitest source check and a Playwright check of every sitemap URL) fail the build when a later page skips the contract. Editors also get a Redirects list in the Studio for changed slugs and old site addresses. Only the Production site can be indexed; previews and local builds tell every crawler to stay away, while all crawlers, AI ones included, are welcome on Production.

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:
- As a business owner in Yemen or Saudi Arabia searching for a tech or media studio, I want Future Vision to show up with a clear title, description and image in my language, so I can tell at a glance what the company does.
- As someone who asks ChatGPT, Claude or Perplexity about studios in the region, I want the AI to read accurate facts about Future Vision (services, work, contact, where it is based), so the answer it gives me is right.
- As someone sharing a page on WhatsApp or LinkedIn, I want a proper preview card with the page image and title, so the link looks trustworthy.
- As an editor, I want to set a page's title, description and share image in the Studio, and add a redirect when I rename a slug, without asking a developer.
- As a developer building features 9 onward, I want one helper, one registry entry and a failing check that tells me what is missing, so no page ships without its SEO.

**Acceptance criteria**:
- **AC-1**: Every indexable page's `generateMetadata` returns the result of `pageMetadata()` (`src/lib/seo/metadata.ts`). The output holds: `title.absolute` as `{page title} | {brandShort}` in the page language (the home page uses the headline, with the Saudi override applied on `/sa` and `/sa-en`, as its page title), never adding the suffix twice (a page title that already ends with ` | {brandShort}` is used as is); `description` (never truncated; the Studio already warns past 160 characters); `alternates` from `buildAlternates` (spec 0003 AC-9, unchanged); `openGraph` with `type` (`website`, or `article` with `publishedTime` and `modifiedTime` when the caller passes them), `title` (the full title), `description`, `url` (the absolute canonical), `siteName` (`brandShort`), `locale` (the edition's OG locale), `alternateLocale` (the unique OG locales of the other editions where the page exists, never the current one) and exactly one image (absolute URL, `width` 1200, `height` 630, `alt` set to the page title without the suffix); and `twitter` with `card: "summary_large_image"` and the same title, description and image. Every value comes from published content (never drafts) and is never empty: titles, descriptions and images fall back as in spec 0002 AC-6. If the site settings document cannot be read, `pageMetadata()` throws, so a build fails rather than ship empty tags.
- **AC-2**: The share image URL is built from the fallback chain image (the item's SEO image, then its own image, then the site default) with its hotspot and crop, through `urlFor(image)` (which turns the stored hotspot and crop into the crop rectangle) with `.width(1200).height(630).fit("crop").format("jpg").quality(80)`, so the URL is on `cdn.sanity.io` with `w=1200`, `h=630`, `fit=crop`, `fm=jpg` and `q=80`. A source smaller than 1200×630 is served as the CDN returns it; the Studio adds no size rule for share images. The SEO projections in `src/sanity/lib/fragments.ts` and `defaultSeo` in `siteSettingsQuery` return the chosen image as `{ asset, hotspot, crop }` (picked with `select(defined(x.asset) => x{asset, hotspot, crop}, ...)` so an emptied image field never wins), not a bare asset reference. The seed's share images are prepared as 1200×630 JPEG files, and each, served at that URL, weighs under 300 KB (the WhatsApp preview limit; AC-16 checks `content-length`).
- **AC-3**: The edition layout no longer hardcodes an English title. Its `generateMetadata` sets `title.default` to `brandShort` and `title.template` to `%s | {brandShort}`, both in the edition language from site settings, and keeps `metadataBase` and `openGraph.locale`. Pages outside the SEO contract (the design preview, the edition not found page and the bilingual not found page) keep `robots: { index: false }` and get the suffix through the template.
- **AC-4**: Only Production can be indexed. `isIndexable()` (`src/lib/seo/indexable.ts`) is true only when `process.env.VERCEL_ENV === "production"`. When it is false (Vercel Preview, `npm run dev`, a local `next build` without that value): every page carries `<meta name="robots" content="noindex, nofollow">`; every response, including `sitemap.xml`, `llms.txt`, images and route handlers, carries the `X-Robots-Tag: noindex, nofollow` header (set in `next.config.ts` `headers()`); `robots.txt` is exactly `User-agent: *` and `Disallow: /` with no `Sitemap` line. The edition layout's `generateMetadata` also sets this `robots` value when not indexable, so a page that skips `pageMetadata()` is still covered, and the Studio layout always sets `robots: { index: false, follow: false }`. `VERCEL_ENV` is fixed when the build runs, so Production is deployed only from git and a Preview build is never promoted to Production. `sitemap.xml` and `llms.txt` still render, so they can be checked on a preview.
- **AC-5**: On Production, `robots.txt` holds one group, `User-agent: *` with `Allow: /`, `Disallow: /studio` and `Disallow: /api/`, followed by `Sitemap: {origin}/sitemap.xml`. There is no group for any named AI crawler, so search engines, AI answer bots and AI training crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, CCBot and the rest) are all allowed. `src/app/robots.ts` carries a comment recording this decision and this spec.
- **AC-6**: `/sitemap.xml` is one file. It holds one `<url>` per page per edition where that page exists (editions from `marketsFor`, spec 0003), with absolute URLs from `NEXT_PUBLIC_SITE_URL`. Each `<url>` carries `xhtml:link` alternates equal to that page's own hreflang set (the same `buildAlternates` output, `x-default` included) and a `lastmod` equal to the newest `_updatedAt` among the documents its registry entry names (a content item's own; a fixed page's `lastModifiedIds` and the visible documents of its `lastModifiedTypes`). When none of those documents exists, `lastmod` is left out. No `changefreq` and no `priority`. Only published, visible items appear: a hidden, unpublished or deleted item is never listed, and drafts never are. Entries come only from the SEO route registry (`src/lib/seo/routes.ts`); today it holds the home page alone, so the sitemap lists `/ar`, `/en`, `/sa` and `/sa-en`.
- **AC-7**: Page metadata, JSON-LD, `sitemap.xml` and `llms.txt` are cached with the `_type` tags of every document they read and refresh through the existing publish webhook without a redeploy. The webhook's `revalidateTag(type, "max")` serves the old copy once while it refreshes, so a published title change shows in the page's `<title>`, the sitemap `lastmod` and `llms.txt` by the second request after the webhook runs; switching an item to hidden removes it from the sitemap and `llms.txt`. The Production webhook fires on create, update and delete, and deleting a document refreshes its type's tag.
- **AC-8**: Each edition's home page carries one `<script type="application/ld+json">` holding an `@graph` with an `Organization` and a `WebSite`, present in the prerendered HTML without JavaScript. `Organization`: `@id` `{origin}/#organization` (the same on every edition), `name` (`brandShort`), `legalName` (`brandFull`), `url` (`{origin}/{edition}`), `logo` (an `ImageObject` from the site settings logo at 512×512 PNG), `foundingDate` (`foundedYear`), `address` (a `PostalAddress` from the site settings address, `addressCountry` `YE`; empty parts are left out), `areaServed` (two `Country` items named with the dictionary's market names), `email`, `contactPoint` (the main phone with `areaServed` Yemen, plus the Saudi phone with `areaServed` Saudi Arabia only when the `sa.phone` override is filled; each with `contactType` `customer service` and `availableLanguage` `["ar", "en"]`), `sameAs` (the social link URLs) and `description` (the default SEO description). Phones are used as stored (the Studio already requires international format). It's built from `organizationQuery`, which reads both phone numbers on every edition, so the four editions differ only in language and never in facts. If `logo`, `address` or `foundedYear` is empty (for example on Production before an editor fills the new fields), the builder leaves that property out and never throws. `WebSite`: `@id` `{origin}/{edition}#website`, `url`, `name`, `inLanguage` (the edition hreflang) and `publisher` (the `Organization` `@id`).
- **AC-9**: The builders whose content already exists live in `src/lib/seo/json-ld/`, typed with `schema-dts` and unit tested on fixtures, with these exact shapes: `breadcrumbNode(trail: {name, path}[], edition)` gives a `BreadcrumbList` with absolute URLs in the same edition, the first item the edition home with the dictionary's home label; `serviceNode({ name, description, path, side, markets }, edition)` gives a `Service` with `name`, `description`, `url`, `serviceType` (the dictionary's Built or Seen label), `areaServed` (a `Country` per market, named from the dictionary) and `provider`; `faqPageNode(items: {question, answer}[])` gives a `FAQPage` whose answers are plain text (the caller converts Portable Text with `toPlainText`). Each refers to the company only as `{ "@id": "{origin}/#organization" }`. The `CreativeWork` builder for case studies moves to feature 13 and the `BlogPosting` builder to feature 29, where their data exists; each follows the same rules and joins the forbidden keys test. No builder ever emits `offers`, `price`, `priceRange`, `priceSpecification`, `aggregateRating` or `review`; a Vitest test walks every builder's output and fails if any of those keys appears.
- **AC-10**: JSON-LD renders only through `<JsonLd>` (`src/components/seo/json-ld.tsx`), a server component that writes `JSON.stringify(data)` with every `<` written as `<`, so content can never close the script tag. The SEO layer adds no client JavaScript.
- **AC-11**: `GET /llms.txt` returns `text/plain; charset=utf-8` Markdown in the llmstxt.org shape: an H1 with both short names (`فيوتشر فيجن | تقنية وإعلام / Future Vision | Tech & Media`); a blockquote with the default SEO description in Arabic, then English; a facts paragraph in each language (founding year, city and Yemen, the markets served, and the projects, years and clients from `stats`); an `## العربية` section and an `## English` section, each listing the edition's fixed pages, then one `###` heading per `llmsSection` in registry order, each listing (by `orderRank`) every item that exists on the Yemen market (`all`, `ye`, and all work), with its title and summary; a `## Saudi Arabia` section listing the `/sa` and `/sa-en` homes and every item that exists only on the Saudi market, linked in both Saudi editions; a `## Contact` section with `mailto:`, `https://wa.me/<digits>` and `tel:` links (the Saudi numbers too, when filled); and an `## Optional` section linking `sitemap.xml`. All fixed wording comes from the dictionaries, both languages. Every link is absolute, and every same site link answers 200. No price appears, and every number equals `stats`.
- **AC-12**: The Studio has a `redirect` document type and a Redirects list in the desk, as in the data model: `from` (required, unique among redirects, starts with `/`, no whitespace, `?` or `#`, no uppercase Latin letters; without `exact` it must not begin with an edition segment), `exact` (default off), `to` (required, starts with `/` but not `//`, no whitespace, `\`, `?` or `#`, no uppercase Latin letters; without `exact` it must not begin with an edition segment; with `exact` it must begin with one), `permanent` (default on) and `note` (optional). Publishing fails when `to` equals `from`; a warning shows when `to` is another redirect's `from`. The slug field description (`slugField()`) now reads "Part of the page address, shared by both languages. Changing it after publishing breaks shared links: add a redirect under Redirects."
- **AC-13**: A redirect is checked only for a path that would otherwise 404: in the proxy's not found branch (paths with no edition), in the `[...missing]` route handler, and through `redirectOrNotFound()` for dynamic pages whose item is missing. A live page is never redirected. Matching (`matchRedirect()`, pure): both sides are percent decoded (an undecodable path is compared raw), Latin letters are lowercased and one trailing slash is removed; an `exact` entry matches the whole path and wins; otherwise a non exact entry matches the path after a valid edition segment and sends the visitor to the same edition plus `to` (`to` of `/` means the edition home, `/ar` not `/ar/`). The visitor's query string is added to the target, and the `Location` header is built with `new URL(target, origin)` so non Latin characters are percent encoded. Status 308 when `permanent`, else 307. A target that is not a same site path (`//`, `\` or a scheme), or that equals the requested path, is ignored and logged. Only one hop: the target is never matched again. If the redirect list cannot be read within 2 seconds (the proxy's fetch timeout, and a `Promise.race` timer around `getRedirects()` in the route handler and `redirectOrNotFound()`), the visitor gets the normal 404 and the error is logged. In the proxy the redirect list and the 404 page are fetched at the same time, so a miss waits for one round trip, not two. Out of scope here: paths containing a dot (`/about.html`), which the proxy matcher skips, so they 404 without a redirect check (feature 22 revisits them once the old site's addresses are known). Not yet proven: whether `redirectOrNotFound()` inside a page sends a real 308 under `cacheComponents`, or only a meta refresh with status 200. Feature 9 tests this first, with a seeded redirect for a missing slug.
- **AC-14**: Site settings gains a Company group with `foundedYear` (required, integer, 2000 to the current year), `logo` (required image; publishing fails unless it is square and at least 112×112, read from the asset id's size), and `address` (`streetAddress` and `region` optional, both languages or neither; `locality` required in both languages; `postalCode` optional). The Studio warns, without blocking, when `stats.yearsExperience` differs from the current year minus `foundedYear`. The seed carries real looking values for all of them (a placeholder square logo in `seed/assets/`) and two redirects: a non exact `/old-home` to `/` and an exact `/about-us` to `/ar`.
- **AC-15**: A Vitest guard (`src/lib/seo/seo-contract.test.ts`) reads every `page.tsx` under `src/app/(site)/[edition]/(pages)/` and fails, naming the file and the rule, unless the page either calls `pageMetadata(` in its `generateMetadata` and is covered by exactly one registry entry, or is on the guard's noindex allowlist (today `design/page.tsx`, `not-found/page.tsx` and `not-found/bilingual/page.tsx`) and sets `robots: { index: false }`. It also fails when a registry entry's `page` names a file that does not exist.
- **AC-16**: A Playwright check (`e2e/seo.spec.ts`) on the production build (`npm run test:e2e:prod`, `VERCEL_ENV=production`) reads `/sitemap.xml` and, for every URL in it (requested by its path on the test server, since the sitemap's origin is `NEXT_PUBLIC_SITE_URL`; canonical and hreflang are compared by path): the status is 200; `<html lang>` matches the edition; `<title>` ends with ` | {brandShort}`; the meta description is not empty; `og:image` is absolute and fetches from `cdn.sanity.io` with status 200 as `image/jpeg` under 300 KB; the canonical equals the URL; the page's hreflang set equals that URL's sitemap alternates; every JSON-LD script parses and has `@context` `https://schema.org`; and there is no `noindex`. The same run checks the Production `robots.txt`, that every same site link in `llms.txt` answers 200 (`mailto:`, `tel:` and `wa.me` links are checked for shape only), that `/{edition}/old-home` answers 308 to `/{edition}` in all four editions, that `/about-us` (no edition) answers 308 to `/ar`, and that an unknown path still answers 404. A dev server check (`npm run test:e2e`) confirms the `noindex` meta, the `X-Robots-Tag` header and the disallow all `robots.txt`.
- **AC-17**: Speed holds: no new client JavaScript; every page stays prerendered as before (the `next build` route table shows no page turned dynamic); `/sitemap.xml`, `/robots.txt` and `/llms.txt` are cached; and spec 0005's Core Web Vitals checks on the home page still pass.

## Decision

**Chosen option**: Option 1: One server toolkit, a route registry and automated guards

Build a small server only SEO toolkit in `src/lib/seo/` (metadata, share image, JSON-LD builders typed with `schema-dts`, sitemap and `llms.txt` builders, redirects), generate `sitemap.xml`, `robots.txt` and `llms.txt` from managed content through one route registry, wire it into the home page now, and enforce the contract for every later page with a Vitest source guard and a Playwright check of every sitemap URL.

**Implementation skills**: `seo-aeo-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/seo-aeo-best-practices/`, metadata, hreflang, JSON-LD, llms.txt) · `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`, the new schema fields, GROQ and TypeGen) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`, server only work and caching) · `playwright-best-practices` (`currents-dev/playwright-best-practices-skill`, `.agents/skills/playwright-best-practices/`, the sitemap walk) · `vitest` (`antfu/skills`, `.agents/skills/vitest/`, the guard and builder tests)

Settled within the decision (picked in the design conversation unless marked as mine):
- **AI crawlers**: allow all, with no AI specific groups in `robots.txt`.
- **Title form**: `{page} | {brandShort}`; the home page uses its headline as the page part.
- **Share images**: CMS images only, through the existing fallback chain. No generated `opengraph-image`.
- **`llms.txt`**: one bilingual file. No `llms-full.txt` and no Markdown copies of pages for now.
- **Company type**: `Organization` with the public Yemen address, not `LocalBusiness` or `ProfessionalService`.
- **Breadcrumbs**: `BreadcrumbList` structured data on inner pages, with no visible trail required.
- **Sitemap**: one file with hreflang alternates and `lastmod`.
- **Redirects**: Sanity `redirect` documents, paths written after the edition (`exact` for old site URLs), checked only on a miss, at runtime.
- **Founding year**: kept beside `yearsExperience`, with a Studio warning when they disagree.
- **No per page noindex switch.**
- **Outside Production**: nothing is indexable.
- **Mine: metadata and JSON-LD read published content only**, never draft mode. They must sit in the prerendered HTML, and `draftMode()` is a request time value that would make every page dynamic. Editors see draft titles only after publishing. Runner up: reading drafts under `<Suspense>`, which can't work, since `<head>` tags are not streamed per Suspense boundary.
- **Mine: the `Organization` lives in full on the home page only**, and other pages refer to it by `@id`. That gives one copy of the facts. Runner up: the full node on every page (more bytes, the same facts).
- **Mine: both phone numbers go in `contactPoint` on every edition**, each with its own `areaServed`. The company's facts are the same everywhere, and the +966 number reads as a contact line, not an office. Runner up: only the edition's own phone (the facts would then differ between editions).
- **Mine: the proxy reaches the redirect list through an internal fetch** of `GET /api/redirects` (the same pattern as the not found page fetch, with the same Vercel protection headers). Route handlers and pages call `getRedirects()` directly. Runner up: calling the cached function inside the proxy, which this Next.js version doesn't document for the proxy.
- **Mine: the share image is JPEG at quality 80**, because WhatsApp, LinkedIn and X previews handle JPEG reliably and AVIF or WebP poorly.

## Feature design

**Module layout**:

| File | Owns |
|---|---|
| `src/lib/seo/indexable.ts` | `isIndexable()`: `VERCEL_ENV === "production"`, read on call |
| `src/lib/seo/metadata.ts` | `pageMetadata(input)`, `fullTitle(page, brandShort)` (pure, never doubles the suffix) |
| `src/lib/seo/share-image.ts` | `shareImageUrl(image)` through `urlFor()`: 1200×630, crop, hotspot, JPEG q80 |
| `src/lib/seo/routes.ts` | The SEO route registry (`seoRoutes`), the one list of every indexable page |
| `src/lib/seo/sitemap.ts` | `buildSitemap(routes, data, origin)`, pure, returns `MetadataRoute.Sitemap` |
| `src/lib/seo/llms.ts` | `buildLlmsTxt(input)`, pure, returns the file text |
| `src/lib/seo/redirects.ts` | `matchRedirect(list, pathname)` (pure), `getRedirects()` (cached read), `redirectOrNotFound(pathname)` |
| `src/lib/seo/json-ld/` | `organizationNode`, `websiteNode`, `breadcrumbNode`, `serviceNode`, `faqPageNode`, `graph(...nodes)`, `orgId(origin)` (features 13 and 29 add `creativeWorkNode` and `articleNode`) |
| `src/components/seo/json-ld.tsx` | `<JsonLd data>`, the safe script tag |
| `src/app/sitemap.ts`, `src/app/robots.ts` | Next.js metadata routes |
| `src/app/llms.txt/route.ts` | `GET`, the `llms.txt` file |
| `src/app/api/redirects/route.ts` | `GET`, the redirect list as JSON, for the proxy |
| `src/sanity/schemaTypes/documents/redirect.ts` | The `redirect` type |

`sitemap.xml`, `robots.txt` and `llms.txt` contain a dot, so the proxy matcher already skips them; `/api/` is skipped too.

**The page SEO contract** (what every page feature from 9 onward does; /sync copies this rule into root `AGENTS.md`):
1. `generateMetadata` returns `pageMetadata({ path, markets, seo, type })`, where `seo` is the page query's `seo` projection (or the page singleton's, once those exist).
2. Add one entry to `seoRoutes`: a `fixed` entry for a singleton page, a `content` entry for a type with slugs.
3. Render `<JsonLd>` with the node builder for its type, plus `breadcrumbNode` on every inner page.
4. A dynamic page that misses its item calls `redirectOrNotFound(pathname)` in place of `notFound()`, under the same placement rule as `notFound()` (outside any `<Suspense>`, see `src/lib/i18n/AGENTS.md`).
5. Tag the queries with every `_type` they read, as today.
The Vitest guard enforces 1 and 2. The Playwright sitemap walk enforces 1 and 3 on real pages.

**SEO route registry** (`src/lib/seo/routes.ts`):

```ts
type SeoRoute =
  | {
      kind: "fixed";
      page: string; // page file under (pages), e.g. "page.tsx"
      path: string; // after the edition: "" for home, "/about"
      markets?: readonly Market[]; // default: all
      lastModifiedIds: readonly string[]; // singleton _ids whose _updatedAt feeds lastmod
      lastModifiedTypes?: readonly string[]; // listing pages: newest visible document of these types
      llmsLabel: keyof Dictionary["seo"]["llms"]["pages"];
    }
  | {
      kind: "content";
      page: string; // e.g. "services/[slug]/page.tsx"
      type: string; // Sanity _type
      titleField: string; // localeString field for llms.txt, e.g. "title"
      summaryField: string; // localeString or localeText field, e.g. "summary" ("excerpt" for posts)
      path: (slug: string) => string; // e.g. (s) => `/services/${s}`
      llmsSection: keyof Dictionary["seo"]["llms"]["sections"];
    };

// Today: [{ kind: "fixed", page: "page.tsx", path: "", lastModifiedIds: ["siteSettings"], llmsLabel: "home" }]
```

`seoRoutesQuery` is one GROQ string per registered content type (built from `titleField` and `summaryField` with the `select($locale == "ar" => x.ar, x.en)` spelling, kept as plain string constants so TypeGen reads them), with results ordered by `orderRank`. A new content entry adds its query constant beside it.

**Data model sketch** (confirmed in the design conversation):

`siteSettings` (existing singleton; new Company group):

| Field | Type | Rule |
|---|---|---|
| `foundedYear` | `number` | required, integer, 2000 to the current year |
| `logo` | `image` | required; square and at least 112×112, parsed from the asset `_ref` (`image-<hash>-<w>x<h>-<ext>`) |
| `address.streetAddress` | `localeString` | optional, both or neither |
| `address.locality` | `localeString` | required, both languages |
| `address.region` | `localeString` | optional, both or neither |
| `address.postalCode` | `string` | optional |
| `stats.yearsExperience` | existing | new warning: equals current year minus `foundedYear` |

The country is the code constant `YE`, never a field.

`redirect` (new document type; not listable, so no market, visible or order fields):

| Field | Type | Rule |
|---|---|---|
| `from` | `string` | required, unique among `redirect` documents, `^/[^\s?#A-Z]*$`; without `exact`, its first segment is not in `editionKeys` |
| `exact` | `boolean` | initial `false` |
| `to` | `string` | required, starts with `/`, not `//`, no `\`; without `exact`, first segment not an edition; with `exact`, first segment is an edition |
| `permanent` | `boolean` | initial `true` |
| `note` | `string` | optional |

Relationships: none. Invariants are listed below.

**New and changed queries** (`src/sanity/lib/queries.ts`, all `defineQuery`):

| Query | Params | Returns | Tags |
|---|---|---|---|
| `siteSettingsQuery` (changed) | `$locale`, `$market` | adds `foundedYear`; `defaultSeo.image` becomes `{asset, hotspot, crop}` | `siteSettings` |
| `organizationQuery` | `$locale` | `brandShort`, `brandFull`, `foundedYear`, `logo{asset}`, address fields picked by language, `email`, `phone`, `whatsapp`, `"saPhone": sa.phone`, `"saWhatsapp": sa.whatsapp`, social URLs, default SEO description, `stats` | `siteSettings` |
| `seoRoutesQuery` | `$ids`, `$types`, `$locale` | `"fixed": *[_id in $ids]{_id, _updatedAt}`, `"listings": *[_type in $types && visible == true] \| order(_updatedAt desc)[0]._updatedAt`, plus one `"<type>": *[_type == "<type>" && visible == true && defined(slug.current)] \| order(orderRank asc){"slug": slug.current, market, _updatedAt, "title": <titleField picked>, "summary": <summaryField picked>}` per content entry (today none) | every registered `type`, every `lastModifiedTypes` entry, plus `siteSettings` |
| `redirectsQuery` | none | `*[_type == "redirect"]{from, exact, to, permanent}` | `redirect` |
| `seoProjectionCoverImage`, `seoProjectionImage` (changed) | as today | `image` becomes `{asset, hotspot, crop}` through `select(defined(...asset) => ...)` | as today |

Every read uses `fetchSanity()` with the published perspective and no draft options.

**API surface**:

| Endpoint or function | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/sitemap.xml` | GET | none | sitemap XML with `xhtml:link` alternates | public | a Sanity read failure during the build fails the build; behavior on a failed refresh after publish is unverified, so step 18 checks it on a preview |
| `/robots.txt` | GET | none | Production group or disallow all (AC-4, AC-5) | public | none (no data read) |
| `/llms.txt` | GET | none | `text/plain; charset=utf-8` Markdown | public | as for the sitemap |
| `/api/redirects` | GET | none | `{ redirects: {from, exact, to, permanent}[] }` (the handler may be prerendered under `cacheComponents`; it refreshes by the `redirect` tag either way, which step 15 confirms) | public (the list is not secret) | read fails: 500 with a generic body, real error logged |
| `pageMetadata` | function | `path: string` (req), `markets?: Market[]`, `seo: {title, description, image}` (req), `type?: "website" \| "article"`, `publishedTime?`, `modifiedTime?` | `Metadata` | server | throws when site settings is null |
| `matchRedirect` | function | `list`, `pathname` | `{ location: string, status: 307 \| 308 } \| null` | pure | never throws |
| `redirectOrNotFound` | function | `pathname` (from the page's own params) | calls `permanentRedirect`/`redirect` or `notFound()` | server | read failure: logs, then `notFound()` |
| `<JsonLd>` | component | `data: Graph \| Thing` | `<script type="application/ld+json">` | server | none |

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| `pageMetadata` | page title | the `seo.title` the page passes (spec 0002 projection); home: `siteSettingsQuery.headline` (Saudi override applied) |
| `pageMetadata` | brand suffix, `og:site_name` | `siteSettingsQuery.brandShort` |
| `pageMetadata` | description | `seo.description` (falls back to summary, then `defaultSeo.description`); home: `defaultSeo.description` |
| `pageMetadata` | share image URL, size | `seo.image` `{asset, hotspot, crop}` through `shareImageUrl()`; size fixed at 1200×630 |
| `pageMetadata` | image alt | the page title without the suffix |
| `pageMetadata` | canonical, hreflang, `alternateLocale` | `buildAlternates(edition, path, markets)` and `editions[...].ogLocale` (spec 0003) |
| `pageMetadata` | edition, OG locale | `getEdition()` from the root param |
| `pageMetadata`, `robots.ts`, `next.config.ts` | indexable or not | `process.env.VERCEL_ENV` (set by Vercel; `production` in `playwright.prod.config.ts`) |
| `organizationNode` | `@id`, URLs | `getSiteUrl()` origin plus the edition path |
| `organizationNode` | name, legal name, description | `organizationQuery.brandShort`, `.brandFull`, the default SEO description |
| `organizationNode` | logo URL | `organizationQuery.logo` through `urlFor().width(512).height(512).fit("max").format("png")` |
| `organizationNode` | founding date | `organizationQuery.foundedYear` as a string |
| `organizationNode` | address | `organizationQuery` address fields plus the constant `YE` |
| `organizationNode` | `areaServed` names | `dictionary.market.ye`, `dictionary.market.sa` |
| `organizationNode` | phones, email | `organizationQuery.phone`, `.saPhone`, `.email` |
| `organizationNode` | `sameAs` | `organizationQuery` social link URLs |
| `websiteNode` | `inLanguage` | `editions[edition].hreflang` |
| `breadcrumbNode` | labels | the caller's trail (page titles); home label from `dictionary.seo.home` (new key) |
| `buildSitemap` | URLs per edition | `seoRoutes` plus `seoRoutesQuery.items[].slug`, editions from `marketsFor(item.market, item._type)` (fixed pages: `markets`, default all) |
| `buildSitemap` | `lastmod` | the item's `_updatedAt`; fixed pages: the newest of `fixed[]._updatedAt` for `lastModifiedIds` and `listings` for `lastModifiedTypes`; left out when none exists |
| `serviceNode` | `serviceType`, `areaServed` | the service's `side` mapped to new `dictionary.seo.side.built` and `.seen` keys; `marketsFor(...)` mapped to `dictionary.market.*` |
| `buildSitemap` | alternates | `buildAlternates(...)` made absolute with the origin |
| `buildLlmsTxt` | names, description, facts | `organizationQuery` for `ar` and `en`; numbers from `stats` |
| `buildLlmsTxt` | item lines and order | `seoRoutesQuery` run once with `$locale` `ar` and once with `en`; sections in registry order, items by `orderRank` |
| `buildLlmsTxt` | section headings, labels, fact wording | new `dictionary.seo.llms.*` keys in both dictionaries |
| `buildLlmsTxt` | WhatsApp link | `https://wa.me/` plus the digits of `whatsapp` (and `saWhatsapp`) |
| `matchRedirect` | target, status | `redirectsQuery` (`to`, `exact`, `permanent`) plus the edition taken from the request path |
| proxy redirect lookup | the list | internal `fetch` of `{origin}/api/redirects` with `internalHeaders(request)` (exported from `not-found-response.ts`), 2 second timeout, started together with the 404 page fetch |
| `matchRedirect` | `Location` | `new URL(target + visitor query, request origin)` |

**Key invariants**:
- Every indexable page appears in `seoRoutes` exactly once, and every registry entry points to a real page (AC-15).
- A page's sitemap alternates and its `<link rel="alternate">` set are the same `buildAlternates` output (AC-6, AC-16).
- No SEO output reads drafts. Hidden items never appear in the sitemap or `llms.txt`.
- Structured data never states a price, an offer, a rating or a review (AC-9). It never names a Saudi office or entity: the only address is the Yemen one, with a fixed country code.
- One fact, one source: names, phones, numbers and the founding year come from site settings. No SEO file hardcodes them.
- A redirect never shadows a live page, never leaves the site, and never chains (AC-13).
- Nothing in the SEO layer ships to the browser (AC-10, AC-17).

**Security model**: All outputs are public, read only, and built from published content. The Sanity reads use the existing read setup; there is no new token, and the app still has no write token. `/api/redirects` exposes only what redirects already reveal. Redirect targets are restricted to same site paths in the Studio and checked again at runtime, so a bad entry cannot become an open redirect (sending visitors to another site through ours). JSON-LD escapes `<`, so CMS text can't inject markup. No personal data is involved beyond the company's own public contact details; lead data is untouched.

**Configuration required**:
- No new environment variables. `VERCEL_ENV` is set by Vercel (and already by `playwright.prod.config.ts`); add a comment line to `.env.example` saying it controls indexing and is left unset locally.
- On the Production Sanity webhook (the dashboard, done by hand): make sure the triggers include **delete** as well as create and update. If deletes arrive with an empty `_type`, change the projection to `{"_type": coalesce(_type, before()._type)}`.
- New dev dependency: `schema-dts` (types only, no runtime code).

**Critical test scenarios**:
- Happy path: on the production build, `/ar` and `/sa-en` have the right title, description, share image, canonical, hreflang and an `Organization` plus `WebSite` graph, and both appear in `/sitemap.xml` with matching alternates, verifies **AC-1**, **AC-6**, **AC-8**, **AC-16**
- Refresh: publishing a new headline on the production dataset changes the home `<title>`, the sitemap `lastmod` and `llms.txt` with no redeploy, verifies **AC-7**
- Hidden content: a hidden service fixture never reaches `buildSitemap` or `buildLlmsTxt` output (unit test on `seoRoutesQuery` filtering and the builders), verifies **AC-6**, **AC-11**
- Preview safety: on the dev server every page has `noindex`, the `X-Robots-Tag` header is present and `robots.txt` disallows everything, verifies **AC-4**
- Redirects: `/en/old-home` gives 308 to `/en`, `/about-us?x=1` gives 308 to `/ar?x=1`, `/ar/OLD-HOME/` matches, a target of `//evil.example` is ignored and logged, an unreadable list gives the normal 404 within about 2 seconds, verifies **AC-13**
- Missing facts: an `organizationQuery` result with no logo, address or founding year still gives a valid `Organization` without those properties, verifies **AC-8**
- Honesty: no builder output contains `offers`, `price`, `priceRange`, `aggregateRating` or `review`, verifies **AC-9**
- Guard: a new `page.tsx` without `pageMetadata(` or without a registry entry fails `npm test` with a message naming it, verifies **AC-15**
- Injection: a title containing `</script>` renders as `</script>` inside the JSON-LD, verifies **AC-10**
- Speed: `next build` shows the same prerendered routes as before, and spec 0005's vitals checks pass, verifies **AC-17**

## Build plan

Tracer Bullet: the first milestone runs one thin thread end to end (managed content, the home page in all four editions, its metadata, its structured data and its sitemap entry) before the remaining builders, the AI file, redirects and the guards thicken it.

**Milestone 1: Thin thread on the home page** (AC-1 to AC-8, AC-10, AC-14, AC-17)
1. [x] Add `schema-dts` as a dev dependency (`npm install -D schema-dts`), satisfies **AC-9**, **AC-8**
2. [x] Add the Company group to `siteSettings` (`foundedYear`, `logo` with the size rule, `address`) and the `yearsExperience` warning; extend the seed with those values and a placeholder square logo; make the seed's share images 1200×630 JPEG; run `npm run typegen`, satisfies **AC-14**, **AC-2**
3. [x] Change the SEO projections and `siteSettingsQuery.defaultSeo` to return `{asset, hotspot, crop}` through `select(defined(...))`; add `foundedYear`; add `organizationQuery`; run `npm run typegen` and update the spec 0002 query tests, satisfies **AC-2**, **AC-8**
4. [x] Add `isIndexable()`, `shareImageUrl()`, `fullTitle()` and `pageMetadata()` with unit tests (suffix never doubled, Saudi headline on `/sa`, fallbacks, throw on missing settings, `noindex` when not indexable), satisfies **AC-1**, **AC-2**, **AC-4**
5. [x] Rewrite the edition layout's `generateMetadata` (`title.default` and `title.template` from `brandShort`, keep `metadataBase` and `openGraph.locale`, add the not indexable `robots` value); give the Studio layout `robots: { index: false, follow: false }`; add the `X-Robots-Tag` header to `next.config.ts` `headers()` when `VERCEL_ENV` is not `production`, satisfies **AC-3**, **AC-4**
6. [x] Wire the home page: `generateMetadata` returns `pageMetadata({ path: "", seo: { title: headline, description: defaultSeo.description, image: defaultSeo.image } })`, satisfies **AC-1**
7. [x] Add `orgId`, `organizationNode`, `websiteNode`, `graph` and `<JsonLd>` with the escape; render the home graph from `organizationQuery` outside the draft mode `<Suspense>`, so it is in the prerendered HTML; add `dictionary.seo.home` and the `seo.llms` key shape to both dictionaries, satisfies **AC-8**, **AC-10**
8. [x] Add `seoRoutes` with the home entry, `seoRoutesQuery`, `buildSitemap()` (unit tested: editions per `marketsFor`, alternates equal to `buildAlternates`, newest `lastmod`, `lastmod` left out when nothing exists, a hidden item fixture never listed) and `src/app/sitemap.ts`, satisfies **AC-6**, **AC-7**
9. [x] Add `src/app/robots.ts` (Production group with the decision comment, disallow all otherwise), satisfies **AC-4**, **AC-5**
10. [x] Run `npm run build` and confirm the route table: pages still prerendered, the three files cached, no new client chunk, satisfies **AC-17**

**Milestone 2: Remaining builders and `llms.txt`** (AC-9, AC-11)
11. [x] Add `breadcrumbNode`, `serviceNode` and `faqPageNode` with fixture tests, the `dictionary.seo.side` keys, and the forbidden keys test across every builder (including `organizationNode` and `websiteNode`), satisfies **AC-9**
12. [x] Fill the `dictionary.seo.llms` wording in both languages; add `buildLlmsTxt()` (unit tested: section order, Yemen and Saudi splits, numbers equal `stats`, `wa.me` digits, no empty links) and `src/app/llms.txt/route.ts` reading `organizationQuery` and `seoRoutesQuery` for both languages, tagged like the sitemap, satisfies **AC-11**, **AC-7**

**Milestone 3: Redirects** (AC-12, AC-13)
13. [x] Add the `redirect` type with its validation (unique `from`, edition rules, `to` not `from`, chain warning), register it in `schemaTypes/index.ts`, add Redirects to `structure.ts`, update the `slugField()` description; add the two seed redirects; run `npm run typegen`, satisfies **AC-12**, **AC-14**
14. [x] Add `redirectsQuery`, `getRedirects()` and the pure `matchRedirect()` with unit tests (decode, lowercase, trailing slash, exact first, `/` to the edition home, visitor query added, non Latin target encoded, 307 or 308, unsafe and self targets ignored, no second hop), satisfies **AC-13**
15. [x] Add `GET /api/redirects` and confirm it refreshes after a `redirect` publish; export `internalHeaders` from `not-found-response.ts`; in the proxy's not found branch, start the list fetch (2 second timeout) and the 404 page fetch together, and redirect on a match, else return the 404; in `[...missing]/route.ts`, call `getRedirects()` (2 second `Promise.race`) before `notFoundResponse()`; add `redirectOrNotFound()` with the same timer; extend `proxy.test.ts`, satisfies **AC-13**

**Milestone 4: Guards and live checks** (AC-7, AC-15, AC-16)
16. [x] Add `src/lib/seo/seo-contract.test.ts` (the page and registry guard with the noindex allowlist), satisfies **AC-15**
17. [x] Add `e2e/seo.spec.ts`: the production sitemap walk with every per URL check, `robots.txt`, `llms.txt` links, the seeded redirects in all four editions and an unknown path 404; plus the dev server `noindex` checks, satisfies **AC-16**, **AC-4**, **AC-13**
18. On a Vercel preview, check `sitemap.xml`, `llms.txt`, the `noindex` header and a share card preview (the WhatsApp or LinkedIn post inspector on the preview URL), and what the sitemap serves when a refresh cannot reach Sanity; on Production, after the webhook delete trigger is confirmed, publish, hide and delete a test item and watch the sitemap follow (by the second request), and confirm the live `robots.txt` is the Production one after each deploy, satisfies **AC-7**, **AC-2**, **AC-4**

## Consequences

**Positive**:
- Every later page gets correct SEO by calling one helper and adding one registry line, and a forgotten step fails `npm test` or the Playwright run instead of slipping into production.
- Search engines and AI readers get the same facts from one source (site settings), in both languages, with no numbers that differ.
- Editors can fix titles, descriptions, share images and broken links themselves.
- Previews can never compete with the real site in search results.

**Negative / tradeoffs**:
- Metadata and JSON-LD show only published content, so editors can't preview a draft title in the browser tab.
- The guard reads source text (it looks for `pageMetadata(`), so it checks the shape, not the meaning; the Playwright sitemap walk covers what the guard can't.
- Allowing AI training crawlers means the copy and case studies may end up in model training data. That's accepted for reach, and changing it later is a few lines in `robots.ts`.
- FAQ structured data rarely produces Google rich results now (Google limits them to a few authority sites), so its value is mainly for AI readers and other engines.
- `yearsExperience` and `foundedYear` stay two fields; the Studio warns but doesn't stop a stale number.
- Every 404 on a path with no edition (often bots probing for things like `/wp-admin`) costs one extra internal fetch for the redirect list, run alongside the 404 page fetch.
- Production must be deployed from git, never by promoting a preview, because indexing is fixed when the build runs.
- Two JSON-LD builders (case study and article) wait for their features, so the scope's "structured data covers work and articles" is completed by features 13 and 29, not here.
- `llms.txt` is an emerging convention, not a standard; few crawlers read it yet.

**Neutral**:
- The SEO projections change shape (`image` becomes an object), so the spec 0002 query tests and TypeGen output change.
- A new `src/lib/seo/` area that deserves its own nested `AGENTS.md`.
- `schema-dts` becomes a dev dependency.

## Follow-up

- [ ] /sync: add the page SEO contract (the five steps under *The page SEO contract*) to root `AGENTS.md` under *Rules every change must keep*, and create `src/lib/seo/AGENTS.md` (key files, the registry, the guard, the redirect check points).
- [ ] Record in root `AGENTS.md` `## Agent skills`: `schema-dts` needs no skill (Agent Skill and MCP search declined for it on 2026-10-20).
- [ ] On the Production Sanity webhook, confirm the delete trigger (build step 18) before feature 9 ships.
- [ ] Feature 9 (service page) is the first real user of the contract: `serviceNode`, `breadcrumbNode`, a `content` registry entry and `redirectOrNotFound()`. Its first build step proves that a redirect from a page under `cacheComponents` answers a real 308 (a seeded redirect for a missing slug plus an e2e case); if it doesn't, route that miss through the proxy or `[...missing]` path instead.
- [ ] Feature 13 (case study) adds `creativeWorkNode` (`CreativeWork`: `name`, `description`, `image`, `url`, `dateCreated` from `year`, `creator` as the Organization `@id`); feature 29 (blog) adds `articleNode` (`BlogPosting` with the author team member as a `Person`, publisher as the Organization `@id`). Both join the forbidden keys test.
- [ ] Before launch, the owner enters the real founding year, square logo, Yemen address and phone numbers in Production site settings (the seed values are for development only).
- [ ] Feature 16 (home page): add the `homePage` singleton's `seo` and its `_id` to the home entry's `lastModifiedIds`.
- [ ] Feature 22 (launch readiness): enter the old site's addresses as `exact` redirects, and verify the domain in Search Console through a Cloudflare DNS record (no code). If old addresses contain a dot (`/about.html`), widen the proxy matcher for them, since dotted paths skip the redirect check today.
- [ ] Revisit `llms-full.txt` or Markdown page copies with the blog (feature 29), once there is long form text worth giving AI readers.
