# 0015. Home page

**Date**: 2026-12-05
**Status**: Built (verify pending)
**Authorized by**: decided by the agent while the owner asked it to keep building without stopping ("continue doing next steps or phases, don't stop"). Every decision below is open to the owner's revision.

## Summary

The front door, in all four editions: the message in its three layers (headline, supporting line, proof line with the shared numbers) inside the 3D V hero, the two doors (Built and Seen) with the services marked "show on home", selected work, testimonials, the showreel, and "request a quote". Every block reads from the dashboard and is left out when it has nothing to show. The vision tool invite (feature 19) gets no placeholder: it joins when it exists.

## Decision

- **Hero**: `VHero` (spec 0012). The poster is the site settings hero clip (`AmbientVideo`, its poster the one `lcp` image), or, with no clip, a decorative brand gradient, so the headline is the LCP. The text layer holds the `h1` (the headline, with the Saudi override on `/sa`), the supporting line, the proof line and two actions (the Built and Seen overview pages). The text layer lets pointer events through except on its links, so the clip's pause control stays usable.
- **Numbers**: the proof line and `StatRow` from `buildStats(settings.stats)`, the same as the footer.
- **Doors**: two large panels, Built then Seen, each with its door name, intro from site settings, the services of that side marked "show on home" (dashboard order, market filtered) as links, and a link to its overview. A side with no service marked keeps its panel with the overview link only.
- **Selected work**: visible case studies marked "show on home", up to four, with `WorkCard` (the first across the row), and a link to `/work`. Hidden when none is marked.
- **Testimonials**: visible testimonials marked "show on home" whose market fits, up to three: the quote, the person, their role and client, the "translated" label when the quote is shown in the other language, and the client logo only when approved. Hidden when none.
- **Showreel**: the site settings showreel in the custom player (dialog mode), hidden when not set.
- **Structured data**: unchanged (Organization and WebSite).

## Acceptance criteria

- **AC-1**: The `h1` is the headline (Saudi override on `/sa`), followed by the supporting line and the proof line, in the HTML without JavaScript, in all four editions.
- **AC-2**: The proof line and stat row equal the shared numbers (the footer reads the same).
- **AC-3**: Each door panel lists only its side's visible, market fitting services marked "show on home", in dashboard order, and links to its overview page.
- **AC-4**: Selected work shows only visible work marked "show on home" (none hidden); testimonials only visible, market fitting ones marked "show on home"; each block is absent, not empty, when nothing qualifies.
- **AC-5**: The page has one `lcp` image at most (the clip poster); no other image is eager.
- **AC-6**: axe finds no WCAG A or AA violation in both directions and both themes.

## Code area

`src/app/(site)/[edition]/(pages)/page.tsx`, `src/components/home/`, `src/sanity/lib/queries.ts` (`homePageQuery`), `e2e/home.spec.ts`.
