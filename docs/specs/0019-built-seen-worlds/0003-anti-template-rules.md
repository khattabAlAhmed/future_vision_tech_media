# 0019.3 Anti template rules: written into design.md, enforced by tests where code can catch them

## Summary

These are the rules that keep every page from looking like a generic template: no tiny labels stacked above headings, no two neighboring sections with the same shape, no glows or library icons standing in for the brand, specific copy, and stand in pictures only in the development content. The rules live in `design.md`. The ones code can catch are checked by tests on every push; the rest are checked by people in `/check`.

## Requirements

- **AC-R1**: `design.md` gains an "Anti template rules" section, marked as required reading for every page, with these rules:
  1. **Door pages use their door's template.** A Built or Seen page is built from its world's components (0001), never from a shared template recolored.
  2. **Labels beside, not above.** A section's index or name sits in an aside column beside its heading (as in both worlds). A small uppercase label alone directly above a heading (an eyebrow) is allowed on at most one in three sections of a page.
  3. **No two neighbors alike.** No two neighboring sections in `<main>` share a layout shape.
  4. **No borrowed effects.** No glows, radial gradient washes, drop shadows, glass blur, rounded cards, colored side borders on cards, or emoji. No library icon stands for the brand, a door or a service (0002).
  5. **Specific words.** Headings say something about this studio ("Ten services, one working system"), never filler ("Our services", "Why choose us", "Elevate your brand"). At most one short "X, not Y" style line per page. No invented numbers: shared numbers come only from `siteSettings.stats`.
  6. **Real pictures.** Pictures and video are the studio's own work, or licensed stand ins in the development dataset only (AC-R6).
  7. **Readable and reachable.** Functional text (links, buttons, labels, captions, meta rows) is at least 11px (legal small print at least 10px); every pointer target is at least 44 by 44px.
- **AC-R2**: `Section` (`src/components/ui/section.tsx`) takes a required `shape` prop, one of `hero`, `grid`, `rows`, `reel`, `plates`, `credits`, `steps`, `prose`, `faq`, `band`, `closing`, rendered as `data-shape`. `Heading` renders a set eyebrow with `data-eyebrow`. TypeScript fails the build for a `Section` without a shape.
- **AC-R3**: A Playwright check (`e2e/anti-template.spec.ts`) runs on the home page, both door overviews, one service per door, the work page, one case study, about, contact and the Gulf clients page, in `/ar` and `/en`, and fails when: any `main > section` has no `data-shape`; two neighboring sections share a `data-shape`; the count of `[data-eyebrow]` is more than one third of the sections (rounded up); any visible link, button or label renders below 11px; any visible pointer target is smaller than 44 by 44px (inline text links inside a paragraph are exempt, as WCAG allows).
- **AC-R4**: A Vitest check (`src/components/ui/design-rules.test.ts`, extended) fails when: a file imports a Phosphor icon outside the allowlist in [0020.4 AC-Y9](../0020-brand-art-system/0004-system-art.md) (0002 AC-G5 is superseded); any `.tsx` or `.css` under `src/` contains `radial-gradient(`, `box-shadow`, a `shadow-` utility, `backdrop-blur` or `rounded-` (beyond `rounded-full` for round controls such as the play button and the iris); any dictionary string contains an emoji. The existing "no hex in components" check stays.
- **AC-R5**: The door template check: `/[edition]/built` and Built service pages render `<main data-world="built">`, `/[edition]/seen` and Seen service pages render `<main data-world="seen">`, and the old `DoorOverview` component no longer exists; a unit test asserts the route modules import their world's template.
- **AC-R6**: Stand in media. `accessibleImage` gains `standIn` (boolean, default `false`) and `standInSource` (url, required when `standIn` is true: the license page or the owner's source). In the Studio, a stand in image shows "Stand in" in its preview, and its validation fails with "Stand in pictures are not allowed in production" when the Studio's dataset is `production`. `npm run check:standins` (a script in `scripts/`) counts images with `standIn == true` in the `production` dataset and exits non zero with their document ids when any exist; feature 22 (launch readiness) runs it as a launch gate.
- **AC-R7**: So the checks in AC-R2 to AC-R4 pass on the day they land, this feature also does the small part of the retrofit they force: it adds a `shape` to every existing `Section` call (choosing shapes so no two neighbors repeat) and removes the home hero's `radial-gradient`. Feature 37 (the retrofit) then applies the full rules and the door worlds to every page already built, and every later page spec names this part as a rule it follows.

## Value sourcing

| Action | Value | Source |
|---|---|---|
| Neighbor shape check | each section's shape | `Section`'s `shape` prop, as `data-shape` |
| Eyebrow count | eyebrows per page | `Heading`'s `data-eyebrow` |
| Phosphor allowlist | allowed names | the list in 0002 AC-G5, kept in the test file |
| Stand in check | dataset | the `production` dataset name from `src/sanity/env.ts` |

## Rationale (short)

Written rules alone drift; the review that scored the build 5 out of 10 found mostly patterns a test can catch (repeated section shapes, eyebrow labels, library icons, glows). Checking those on every push keeps later features honest without a reviewer catching each one by eye. Taste (copy quality, art direction) still needs a person, so those rules stay in review. The stand in flag lives on the image itself, because a list kept elsewhere goes stale.
