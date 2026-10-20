# Verify: Service page · spec 0008 · updated 2026-10-21
_Steps derived from spec 0008 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Milestone 1 (thin thread). Run `npm run seed` first. Later milestones append their own steps here.

## UI / manual
- [ ] Open `/ar/services/test-web-development` → one `<h1>` with the Arabic title; hero (text on the right, cover on the left from `lg`), light overview with the body text, then "اطلب عرض سعر" with two buttons → AC-1, AC-5, AC-6, AC-11
- [ ] Same page with JavaScript off → title, summary, body and quote text all visible → AC-1
- [ ] On `/ar` the WhatsApp button opens `wa.me/967700000001` with the Arabic message naming the service; on `/sa-en` it uses `966500000001` and the English message → AC-11
- [ ] Email button opens `mailto:` with the same message as the subject; no link on the page is `#` or empty → AC-11
- [ ] Language switch on `/en/services/test-web-development` lands on `/ar/services/test-web-development` → AC-13
- [ ] Market switch "اليمن" on `/sa/services/test-cloud-hosting` lands on `/ar` (no Yemen version exists) → AC-13
- [ ] View source on `/sa-en/services/test-cloud-hosting` → hreflang lists only `ar-SA`, `en-SA` and `x-default` at `/sa/...`; JSON-LD is `Service` (areaServed Saudi Arabia) plus `BreadcrumbList`, no offer, price, rating or review → AC-13, AC-14
- [ ] Title and description come from the service (own SEO, else title and summary); the share image falls back to the cover → AC-13 (value sourcing: `seoProjectionCoverImage`)
- [ ] In the Studio, a service without a cover image cannot be published ("Image is required.") → AC-17

## Commands
- [ ] `npm run test:e2e:prod -- e2e/service-page.spec.ts e2e/seo.spec.ts` → all pass: 200 in every edition where the market fits, real 404 for `test-cloud-hosting` on `/ar` and `/en`, for an unknown slug and for `_none`, 308 from `test-old-web` to `test-web-development` in all four editions, sitemap and `llms.txt` lines → AC-1, AC-2, AC-3, AC-15
- [ ] `npm run test:e2e -- e2e/service-page.spec.ts` → page order, hero LCP image, quote links, JavaScript off text, switches, JSON-LD, axe in four editions → AC-1, AC-5, AC-6, AC-11, AC-13, AC-14
- [ ] `npx vitest run src/sanity/lib/queries.test.ts src/lib/seo src/lib/contact.test.ts src/lib/static-params.test.ts src/components/service seed` → pass; `llms.test.ts` output unchanged → AC-2, AC-3, AC-11, AC-15
- [ ] `npm run build` output lists the seed services as `○` static under `/[edition]/services/[slug]` → AC-3
- [ ] Production refresh (by hand, on a Production deployment with the publish webhook): hide a visible service → its URL answers 404 and it leaves `sitemap.xml` and `llms.txt`; show it again → 200 → AC-4, AC-15
- [ ] Production refresh (by hand): visit an unknown slug (404), publish a matching redirect → the same URL answers 308; publish a service with that slug instead → 200 → AC-4

## Acceptance-criteria coverage
- AC-1 … page order, one `<h1>`, JavaScript off text, EditionBar · AC-2 … 404, 308, Saudi only 404 (prod) · AC-3 … `_none`, static seed pages · AC-4 … the two Production refresh steps (owed) · AC-5 … split image hero, LCP · AC-6 … `RichText` overview · AC-11 … quote block numbers, messages, missing values · AC-13 … metadata, hreflang, switches · AC-14 … JSON-LD · AC-15 … sitemap and `llms.txt` · AC-17 … required cover (in part)
