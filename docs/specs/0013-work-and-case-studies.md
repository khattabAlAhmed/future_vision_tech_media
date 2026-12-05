# 0013. Work listing, filter and case study pages

**Date**: 2026-12-05
**Status**: Built (verify pending)
**Authorized by**: decided by the agent while the owner asked it to keep building without stopping ("continue doing next steps or phases, don't stop"). Every decision below is open to the owner's revision.

## Summary

Two pages for features 12 and 13. `/work` lists every visible case study as large image led cards (the Pentagram reference), with a filter by tech or media and by sector that the URL reflects. `/work/<slug>` is one case study: the challenge, what was done, the result in real numbers, large media, and links to the services behind it. Both pages exist in all four editions and come only from managed content. With no visible case study the listing does not exist (404) and no link points to it.

## Context

The content model (spec 0002) already holds `work` with a bilingual title and summary, year, the three story parts as rich text, one to six result metrics, a cover, an optional hero video and gallery, a client, the linked services (which decide tech, media or both) and sectors. `workListQuery` reads the list with no market filter: every visible case study shows on all editions, Saudi work first on `/sa`. Pages are prerendered with `cacheComponents` and must not read request values outside `<Suspense>` (spec 0010).

## Decision

- **Paths**: `/work` and `/work/[slug]`, in the SEO registry (a fixed listing route and a `content` route of type `work`), so sitemap and `llms.txt` follow on their own. Breadcrumbs: home, Work, the case study.
- **The listing renders everything on the server.** The filter is a small client island over the prerendered list: it reads `?side=built|seen` and `?sector=<slug>` once on mount, hides the cards that do not match (the `hidden` attribute on the item, which React never renders), and writes the URL with `history.replaceState` on each choice, so a shared URL opens filtered. The controls are links to those URLs. Without JavaScript the controls are not shown (a `<noscript>` style), and the whole list is the page. The server never reads `searchParams`, so the page stays prerendered.
- **Filter values come from the content**: the side group shows only sides that have work; the sector group shows only visible sectors linked from visible work. A group with one option or none is not shown. A combination with no match shows a short line and a "show all" control; a polite live region says how many projects show.
- **Cards**: the first case study spans the full width at 16/9, the rest sit two per row at 4/3. Each shows the cover, the title, the client name, the year and a Built or Seen tag per side. The title is the link (`Card`).
- **Case study**: a hero with the title, summary, client, year, sides and sectors, then the cover (the page's LCP image) or the hero video when set (the custom player, spec 0007). Then the three story parts in a reading column with the metrics as a large stat row after the result, then the gallery at full width (images and videos, lazy), then the linked services as links to their pages, then the next case study, then "request a quote" naming the project. The client logo shows only when `logoApproved` (already enforced by `clientProjection`).
- **No empty pages**: with no visible work the listing route answers 404, the nav item hides, and the sitemap leaves it out. A nav item can now say `requires: "work"`; the shell reads one cached count to decide.
- **Structured data**: `creativeWorkNode` (`CreativeWork` with `name`, `description`, `image`, `url`, `dateCreated` from `year`, `creator` as the Organization `@id`, `about` naming the linked services) on the case study, and an `ItemList` on the listing. Neither ever carries an offer, price, rating or review.
- **Market**: no market filter on work (spec 0002); `/sa` orders Saudi work first.

## Acceptance criteria

- **AC-1**: `/work` in all four editions lists every visible case study in dashboard order (Saudi first on `/sa`), each card linking to `/work/<slug>` in the same edition, all in the HTML without JavaScript.
- **AC-2**: Choosing Tech, Media or a sector hides the cards that do not match, updates the URL (`?side=`, `?sector=`), and announces the count; opening that URL shows the same filtered list; "show all" clears it. An empty combination shows the empty line, never a blank page. Without JavaScript the controls are not shown.
- **AC-3**: `/work/<slug>` shows the title, summary, client, year, sides and sectors, the cover or hero video, challenge, what was done, result, the metrics, the gallery, the linked services and the next case study; a hidden or unknown slug is a real 404.
- **AC-4**: Both pages carry `pageMetadata` with hreflang across the four editions; the case study's share image is its SEO image or cover; JSON-LD is `BreadcrumbList` plus `ItemList` (listing) or `CreativeWork` (case study), with no offer, price, rating or review keys.
- **AC-5**: With no visible case study, `/work` answers 404, and neither the header nor the footer links to it.
- **AC-6**: axe finds no WCAG A or AA violation on either page in both directions and both themes; the filter is keyboard operable with visible focus.
- **AC-7**: The case study's cover is its one `lcp` image; the first listing card's cover is eager; every other image is lazy.

## Code area

`src/app/(site)/[edition]/(pages)/work/`, `src/components/work/`, `src/sanity/lib/queries.ts` (`workPageQuery`, `workSlugsQuery`, `workCountQuery`), `src/lib/seo/json-ld/creative-work.ts`, `src/lib/seo/routes.ts`, `src/lib/nav/items.ts`, `src/components/shell/`, `seed/seed.ndjson`, `e2e/work.spec.ts`.
