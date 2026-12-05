# 0014. About page

**Date**: 2026-12-05
**Status**: Built (verify pending)
**Authorized by**: decided by the agent while the owner asked it to keep building without stopping ("continue doing next steps or phases, don't stop"). Every decision below is open to the owner's revision.

## Summary

`/about` in all four editions: the story since the founding year, the shared numbers, how the studio works (a short ordered process), the team with real photos, and written commitments (reply time, delivery, the client owns the files, support). Everything comes from the dashboard; nothing on the page is typed in code except fixed headings.

## Context

The content model (spec 0002) has `teamMember` (name, role, a photo that can never be decorative, a short bio, visibility, market, order) and `siteSettings` (founding year, the shared numbers). Nothing holds the story, the process or the commitments yet. The honesty rules apply in full: no number that differs from the shared numbers, no slogan posing as a commitment, nothing that hints at a Saudi office.

## Decision

- **Content**: a new **About** group on `siteSettings` with one `about` object: `story` (bilingual rich text, required for the page to exist), `process` (2 to 6 steps, each a bilingual title and short text), and `commitments` (2 to 8, each a bilingual title, a bilingual short text, and an optional short `value` such as "24h" shared by both languages, so the promise is concrete and never differs between languages). No new singleton, so no new Studio structure or webhook tag: the page reads `siteSettings` and `teamMember`.
- **Team**: every visible team member whose market fits the edition, in dashboard order, as a portrait grid (4/5 photo, name, role, bio). A member without a photo is left out, since the photos must be real. With no member the team section is not rendered.
- **Numbers**: the shared numbers from site settings (the same `stats` the shell and `llms.txt` read), never a copy.
- **No empty page**: with no story the page answers 404, the nav item hides (`requires: "about"`, read from one cached presence query), and the sitemap and `llms.txt` leave it out.
- **Layout**: a type led hero ("since <founding year>" as eyebrow, the page title at `display-1`, the story's first paragraph as the lead), the rest of the story in a reading column beside the numbers, then the process as a numbered ruled list, the team grid, the commitments as large cards with their values at `display-2`, then "request a quote".
- **Structured data**: `BreadcrumbList` plus an `AboutPage` node whose `about` is the Organization `@id`, and the team as `Person` entries with `worksFor` the Organization. No offer, price, rating or review.

## Acceptance criteria

- **AC-1**: `/about` in all four editions shows the story, the shared numbers, the process, the team and the commitments from the dashboard, in the HTML without JavaScript.
- **AC-2**: Team members show in dashboard order, filtered by market; a hidden member or one without a photo never shows; every portrait has a real alt text.
- **AC-3**: The numbers on the page equal the site settings numbers in both languages.
- **AC-4**: With no story, `/about` answers 404 and no nav link, sitemap entry or `llms.txt` line points to it.
- **AC-5**: `pageMetadata` with hreflang across the four editions; JSON-LD is `BreadcrumbList` plus `AboutPage` with the team as `Person`, with no offer, price, rating or review keys.
- **AC-6**: axe finds no WCAG A or AA violation in both directions and both themes.

## Code area

`src/sanity/schemaTypes/documents/site-settings.ts`, `src/sanity/lib/queries.ts` (`aboutPageQuery`, `aboutPresenceQuery`), `src/components/about/`, `src/app/(site)/[edition]/(pages)/about/`, `src/lib/seo/routes.ts`, `src/lib/seo/json-ld/about-page.ts`, `src/lib/nav/items.ts`, `seed/`, `e2e/about.spec.ts`.
