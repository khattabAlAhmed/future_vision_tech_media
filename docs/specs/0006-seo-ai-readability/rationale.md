# 0006. Rationale and options

## Context

Future Vision sells to companies in Yemen and Saudi Arabia, who find studios through Google, through links shared on WhatsApp and LinkedIn, and more and more through AI assistants. The PRD makes search and AI readability one of four required qualities for every page: a dashboard editable title, description and share image; a sitemap that follows the content; hreflang across both languages and both markets; structured data for the company, services, work, articles and FAQ; a `robots.txt` that records the AI crawler decision; and a generated `llms.txt`. The main text must be in the HTML without JavaScript.

Some pieces already exist. Spec 0002 gave service, sector and work an optional `seo` object with a fallback chain that never returns empty values, plus a `defaultSeo` in site settings. Spec 0003 built canonical and hreflang through `buildAlternates` and `marketsFor`, and left the sitemap to this feature. Spec 0002 also left redirects for changed slugs here. The edition layout still hardcodes an English title on every page, including Arabic ones.

The real risk sits in the 20 or so page features still to come, more than in this one. Each will add a page, and each is a chance to forget a description, a sitemap entry or a structured data block. Those misses are silent: the page looks fine to a visitor, and nobody notices until rankings or AI answers suffer weeks later. The engineer asked for a rule that every upcoming feature must follow, enforced rather than remembered.

Constraints: pages are prerendered with `cacheComponents` and refreshed by `_type` tag through the publish webhook, so anything here must be cacheable and must not read request time values. Nothing may push mobile Core Web Vitals out of "good". Honesty rules apply to machine readable data too: no prices, no fake reviews, no hint of a Saudi office, and the same numbers everywhere. Previews run on public `vercel.app` addresses with the `development` dataset, so they must never be indexed.

## Options considered

### Option 1: One server toolkit, a route registry and automated guards

A small server only toolkit (`pageMetadata()`, JSON-LD builders, share image URLs, sitemap and `llms.txt` builders, redirects) plus one registry listing every indexable page. The registry feeds the sitemap and `llms.txt`; a Vitest guard checks that every page uses the helper and has a registry entry; a Playwright run walks every sitemap URL on a production build.

**Pros**:
- One place for each rule (title form, fallbacks, honesty limits), so 20 pages can't drift apart.
- The sitemap and `llms.txt` can't forget a page type, because the registry is the only source, and the guard ties the registry to the real page files.
- Misses fail `npm test` or the Playwright run, in CI, before merge.
- Fully server side and cached: no client JavaScript and no effect on vitals.

**Cons**:
- More code up front than the home page alone needs (builders for types that have no page yet).
- The source guard checks text shapes (a call to `pageMetadata(`), so a clever misuse could still pass it; the browser check is the real safety net.
- One more convention for every page feature to learn: the registry entry.

### Option 2: Per page metadata by hand, with a written checklist

Each page writes its own `generateMetadata` and JSON-LD by hand, following a checklist in `AGENTS.md`. The sitemap is a hand kept list of queries.

**Pros**:
- The least code today, and each page stays fully in charge of its own tags.
- Nothing new to learn beyond Next.js metadata.

**Cons**:
- Twenty hand written copies of the same logic drift: one page forgets the suffix, another the hreflang, another the fallback image.
- The sitemap and the pages can disagree, and nothing notices.
- A checklist depends on memory, which is exactly what the engineer asked not to rely on.

### Option 3: An SEO library or Sanity SEO plugin

Use a metadata or JSON-LD component library and a Sanity SEO plugin (field sets, previews, sitemap helpers).

**Pros**:
- Ready made fields and components, plus Studio previews of the search snippet.
- Less code of our own to test.

**Cons**:
- The Next.js metadata API already covers what these libraries used to add, so most of the library is dead weight, and some add client runtime code.
- Plugins bring their own field shapes, which clash with spec 0002's `seo` object and its `localeString` pairs and fallbacks.
- None knows about the four editions, `marketsFor` or the honesty rules, so the important logic is still ours.

### Option 4: Generate the static files at build time

A build script writes `sitemap.xml`, `robots.txt` and `llms.txt` into `public/`, and a Vercel deploy hook rebuilds the site whenever content is published.

**Pros**:
- Plain files with zero runtime cost, easy to inspect.
- No cache tags to get right.

**Cons**:
- Every publish costs a full rebuild of about 2 minutes, and a deploy hook secret to manage, while the rest of the site already refreshes in seconds by tag.
- Two refresh mechanisms to understand instead of one.
- It still needs Option 1's helpers for page metadata and JSON-LD, so it saves little.

## Rationale

Option 1 is chosen because the force that matters most is the long tail of page features, not this one. The engineer asked for a rule that later features can't skip, and only Option 1 turns that rule into checks that fail. The registry is the key piece: it gives the sitemap and `llms.txt` one source of pages, and it gives the guard something concrete to compare against the page files, so a new page can't exist without being listed, and a listed page can't point at nothing. Option 2 is what the project would drift into without a decision, and its failure mode is exactly the silent, slow kind described in Context. Option 3 fights spec 0002's content model and leaves the edition and honesty logic to us anyway. Option 4 adds a second, slower refresh path beside the tag webhook the project already relies on.

The toolkit stays on the server and reads only published, cached content. That's how it fits `cacheComponents` and the "good" vitals rule: metadata and JSON-LD land in the prerendered HTML, with no client code and no request time reads. The cost, accepted, is that editors don't see draft titles in the browser tab.

The smaller calls, and why:
- **Allow all crawlers, AI included.** A studio that wants to be quoted by AI assistants gains more from reach than it loses by having its public marketing copy in training data. Blocking training bots while allowing answer bots was the runner up, and it stays a few lines away in `robots.ts`.
- **`{page} | {brandShort}` titles.** `AGENTS.md` asks for one consistent brand form, and the short form is the documented one. A shorter "Future Vision" suffix would fit search results better, but it would invent a third name form.
- **CMS share images only.** The OG image renderer in `next/og` has weak Arabic letter joining and RTL support, so generated cards would break half the site's titles. The fallback chain from spec 0002 already guarantees an image on every page. JPEG at 1200×630 is the format every share preview reads reliably, and WhatsApp, the main sharing channel in the region, drops previews over about 300 KB.
- **`Organization`, not `LocalBusiness`.** The studio mostly works remotely, and a local business type implies a place customers visit, with opening hours. Both phone numbers sit in `contactPoint`, each with its own `areaServed`, so every edition states the same facts and the +966 number reads as a contact line, not an office.
- **One bilingual `llms.txt`.** It's small, follows the llmstxt.org shape, and is built from the same content as the pages. `llms-full.txt` and Markdown copies of pages would duplicate content that the HTML already carries without JavaScript; they make more sense once the blog brings long form text.
- **One sitemap with alternates.** A few hundred URLs fit one file easily, and putting the same `buildAlternates` output in both the sitemap and the pages means they can never disagree.
- **Redirects as Sanity documents, checked on a miss.** Editors own slugs, so editors should own redirects. Checking only on a miss means live pages never pay for it and a redirect can never hide a live page. Writing paths after the edition means one entry covers all four editions. The `exact` switch covers the old site's addresses at launch. Rebuilding into `next.config` redirects was the runner up; spec 0003 already moved away from `redirects()`, and it would bring back the slow deploy hook path from Option 4.
- **`foundedYear` beside `yearsExperience`, with a warning.** Computing the years would make cached pages show last year's number after New Year until the next publish. A warning keeps one human in the loop without changing anything that renders today.
- **No per page noindex switch.** Hidden items already have no page, and a switch would be one more way to hide a real page by accident.
- **`schema-dts` for types.** Property name typos then fail `npm run typecheck`, at zero runtime cost.
