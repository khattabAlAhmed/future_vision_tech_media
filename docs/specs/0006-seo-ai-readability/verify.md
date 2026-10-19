# Verify: SEO and AI readability foundation · spec 0006 · updated 2026-10-20
_Steps derived from spec 0006 acceptance criteria and its Value sourcing table. `/check verify` runs these; `/test` locks the durable ones. Run `npm run seed` first (the development dataset then holds the 12 seed documents)._

## UI / manual
- [ ] Production build (`VERCEL_ENV=production npm run build && VERCEL_ENV=production npm run start -- -p 3100`), open `/ar`, `/en`, `/sa`, `/sa-en` → `<title>` is `{headline} | {brandShort}` in the page language; `/sa` and `/sa-en` show the Saudi headline override → AC-1
- [ ] On `/sa`, view source → `og:locale` `ar_SA`, `og:locale:alternate` `ar`, `en`, `en_SA` (never `ar_SA`), one `og:image` with width 1200, height 630 and alt equal to the title without the suffix, and matching `twitter:*` tags → AC-1
- [ ] Copy the `og:image` URL → it is on `cdn.sanity.io` with `w=1200&h=630&fit=crop&fm=jpg&q=80`, serves `image/jpeg` under 300 KB → AC-2
- [ ] In the Studio, set a hotspot on the default share image and publish → the `og:image` URL gains a `rect=` crop around it (after refresh) → AC-2
- [ ] In the Studio, clear an item's SEO share image (leave the empty field) → the share image falls back to its cover, then the site default, never empty → AC-2
- [ ] Open `/en/design` and `/ar/not-found` → title ends with ` | {brandShort}` from the template, and the page is `noindex` → AC-3
- [ ] View source on `/ar` (production build) → one `application/ld+json` script with an `@graph` of `Organization` (`@id` `{origin}/#organization`, `legalName`, `logo` 512×512 PNG, `foundingDate` `2021`, Yemen `PostalAddress` with `addressCountry` `YE`, two `areaServed` countries, two `contactPoint`s, `sameAs`) and `WebSite` (`inLanguage` `ar`) → AC-8
- [ ] Compare the JSON-LD on all four editions → only names and languages differ; phones, email, founding year and `@id` are identical → AC-8
- [ ] In the Studio, empty the logo, address city or founding year in a draft and preview → publishing is blocked with a clear message (logo must be square and at least 112×112) → AC-14
- [ ] Set `stats.yearsExperience` to a number other than current year minus `foundedYear` → a warning shows, publishing still works → AC-14
- [ ] In the Studio, open Redirects → create one with `from` `/ar/x` and Exact off → blocked ("after the language"); `to` `//evil.example` → blocked; `to` equal to `from` → blocked; `to` equal to another redirect's `from` → warning only; a second redirect with an existing `from` → blocked → AC-12
- [ ] Open any slug field in the Studio → its description ends with "add a redirect under Redirects." → AC-12
- [ ] Vercel preview: `sitemap.xml` and `llms.txt` render, every response carries `X-Robots-Tag: noindex, nofollow`, and `robots.txt` disallows all → AC-4
- [ ] Vercel preview: paste the preview URL into the WhatsApp or LinkedIn post inspector → the share card shows the image, title and description → AC-2
- [ ] Production: confirm the Sanity webhook fires on create, update **and delete**; publish a new headline → by the second request the home `<title>`, the sitemap `lastmod` and `llms.txt` change, with no redeploy → AC-7
- [ ] Production: hide a test item, then delete it → it leaves the sitemap and `llms.txt` by the second request → AC-7
- [ ] Production, after each deploy: `robots.txt` is the Production group (`Allow: /`, `Disallow: /studio`, `Disallow: /api/`, `Sitemap:` line) → AC-5

## Commands
- [ ] `npm test` → all pass, including `src/lib/seo/*.test.ts`, `src/lib/seo/json-ld/*.test.ts`, `src/components/seo/json-ld.test.ts`, the redirect rule tests and the updated query, seed, proxy and catch-all tests → AC-1, AC-2, AC-4, AC-6, AC-8 to AC-15
- [ ] `npx vitest run src/lib/seo/seo-contract.test.ts` → passes; add a throwaway `(pages)/x/page.tsx` without `pageMetadata(` → the test fails naming `x/page.tsx` and both rules; remove it → AC-15
- [ ] `npx vitest run src/lib/seo/json-ld/builders.test.ts` → the forbidden keys test passes for every builder (no `offers`, `price`, `priceRange`, `priceSpecification`, `aggregateRating`, `review`) → AC-9
- [ ] `npx vitest run src/components/seo/json-ld.test.ts` → a `</script>` title serializes as `</script>` → AC-10
- [ ] `npm run build` → route table shows `/ar`, `/en` (and the two Saudi paths) still prerendered, `/sitemap.xml`, `/robots.txt`, `/llms.txt` and `/api/redirects` static with revalidate 30d → AC-17, AC-7
- [ ] `npm run test:e2e:prod` → `e2e/seo.spec.ts` sitemap walk, Production `robots.txt`, `llms.txt` links, `/{edition}/old-home` 308 in all four editions, `/about-us` 308 to `/ar`, unknown path 404; all other suites and spec 0005 vitals pass → AC-16, AC-13, AC-17
- [ ] `npm run test:e2e -- e2e/seo.spec.ts --project=desktop` → dev server `noindex` meta, `X-Robots-Tag` on page, `sitemap.xml`, `llms.txt` and `/api/redirects`, disallow all `robots.txt` → AC-4
- [ ] `curl -sI http://localhost:3100/llms.txt` (production build) → `content-type: text/plain; charset=utf-8`; body follows the order H1, quote, facts, `## العربية`, `## English`, `## Saudi Arabia`, `## Contact`, `## Optional` → AC-11
- [ ] `curl -s -o /dev/null -w "%{http_code} %{redirect_url}" "http://localhost:3100/ar/OLD-HOME/?x=1"` → follows to `/ar/OLD-HOME?x=1` then 308 to `/ar?x=1` → AC-13

## Value sourcing (one step per row; vary the input and check the output)
- [ ] Page title: change the Saudi headline override, `/sa` title changes and `/ar` does not → `siteSettingsQuery.headline`
- [ ] Brand suffix and `og:site_name`: change `brandShort` (English) → `/en` and `/sa-en` titles and `og:site_name` change, Arabic editions do not → `brandShort`
- [ ] Description: clear an item's SEO description → falls back to its summary, then `defaultSeo.description` → `seo.description`
- [ ] Share image and size: swap the default share image → `og:image` asset id changes, size stays 1200×630 → `shareImageUrl()`
- [ ] Image alt: equals the page title without ` | {brandShort}` → page title
- [ ] Canonical, hreflang, `alternateLocale`: on `/sa-en` canonical is `/sa-en`, hreflang lists all four plus `x-default` `/` → `buildAlternates` and `editions[...].ogLocale`
- [ ] Edition and OG locale: `/sa` gives `ar_SA`, `/en` gives `en` → `getEdition()`
- [ ] Indexable: the same build run with `VERCEL_ENV` unset shows `noindex`; with `production` it does not → `process.env.VERCEL_ENV`
- [ ] Organization `@id` and URLs: change `NEXT_PUBLIC_SITE_URL` and rebuild → `@id`, `url`, sitemap and `llms.txt` origins all follow → `getSiteUrl()`
- [ ] Name, legal name, description: edit `brandFull` (Arabic) → `/ar` and `/sa` `legalName` change only → `organizationQuery`
- [ ] Logo URL: replace the logo → `logo.url` is the new asset at `w=512&h=512&fit=max&fm=png` → `urlFor()`
- [ ] Founding date: change `foundedYear` → `foundingDate` and the `llms.txt` founding sentence change in both languages → `foundedYear`
- [ ] Address: clear the street (both languages) → `streetAddress` disappears, `addressCountry` stays `YE` → address fields plus `YE`
- [ ] `areaServed` names: Arabic editions say `اليمن`, `السعودية`; English say `Yemen`, `Saudi Arabia` → `dictionary.market`
- [ ] Phones and email: clear `sa.phone` → the second `contactPoint` and the Saudi `tel:` in `llms.txt` disappear on all editions → `phone`, `saPhone`, `email`
- [ ] `sameAs`: add a social link → appears in the JSON-LD on all four editions → social link URLs
- [ ] `websiteNode.inLanguage`: `ar`, `en`, `ar-SA`, `en-SA` per edition → `editions[edition].hreflang`
- [ ] Breadcrumb labels: unit test shows the first item is the dictionary home label in the edition language → `dictionary.seo.home`
- [ ] Sitemap URLs per edition: a content entry with a `sa` item lists only `/sa` and `/sa-en` (unit test) → `seoRoutes`, `marketsFor`
- [ ] Sitemap `lastmod`: publish site settings → home `lastmod` becomes its `_updatedAt` → `fixed[]._updatedAt`
- [ ] `serviceNode` type and areas: a `seen` service on `sa` gives the media label and one Saudi country (unit test) → `dictionary.seo.side`, `marketsFor`
- [ ] Sitemap alternates: equal the page's own `<link rel="alternate">` set by path (e2e) → `buildAlternates`
- [ ] `llms.txt` names, description, facts: change `stats.projects` → the number changes in both language paragraphs and equals the home proof line → `organizationQuery`, `stats`
- [ ] `llms.txt` item lines and order: reorder items in a future content entry → order follows `orderRank` (unit test covers query order) → `seoRoutesQuery`
- [ ] `llms.txt` headings and labels: all fixed words come from the dictionaries (unit test) → `dictionary.seo.llms`
- [ ] WhatsApp link: `whatsapp` `+967700000001` gives `https://wa.me/967700000001` → digits of `whatsapp`
- [ ] Redirect target and status: switch `/old-home` to not permanent → `/ar/old-home` answers 307 → `redirectsQuery`
- [ ] Proxy lookup: block `/api/redirects` (or stop Sanity access) → `/about-us` gives the normal 404 within about 2 seconds, error logged → internal fetch with 2 second timeout
- [ ] `Location`: a redirect to `/services/تصميم` sends a percent encoded `Location` → `new URL(...)`

## Acceptance-criteria coverage
- AC-1 UI 1, 2 · Value sourcing rows 1 to 7 · Commands `npm test`
- AC-2 UI 3, 4, 5, 14 · Value sourcing row 4
- AC-3 UI 6
- AC-4 UI 13 · Commands dev e2e · Value sourcing row 8
- AC-5 UI 17 · Commands prod e2e
- AC-6 Commands prod e2e · Value sourcing rows 19, 20, 22
- AC-7 UI 15, 16 · Commands build
- AC-8 UI 7, 8 · Value sourcing rows 9 to 17
- AC-9 Commands builders test
- AC-10 Commands json-ld test
- AC-11 Commands `llms.txt` curl · Value sourcing rows 23 to 26
- AC-12 UI 11, 12
- AC-13 Commands prod e2e, redirect curl · Value sourcing rows 27 to 29
- AC-14 UI 9, 10
- AC-15 Commands guard
- AC-16 Commands prod e2e
- AC-17 Commands build, prod e2e (vitals)
