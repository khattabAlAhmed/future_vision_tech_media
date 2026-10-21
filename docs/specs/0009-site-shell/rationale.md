# 0009. Site shell: rationale

The decision record behind [index.md](index.md). `/develop` doesn't need this file.

## Context

So far, every page draws its own `EditionBar`: the wordmark plus the two switches, a stopgap from feature 4. The site now has real pages (home placeholder, service pages, not found pages), and every later feature adds more. Without one shell, each page wires its own navigation, and the "two doors" message (Built and Seen) has no structural home.

Forces that shaped the shell:
- **Honesty rules**: no link to `#`, no empty pages, no dead links. Yet most pages in the nav (work, about, contact, legal, the Built and Seen overviews) don't exist yet and will ship one feature at a time.
- **Managed content**: services, contact channels, numbers and brand text must come from Sanity. The two doors only make sense if they list the services that are actually live for the visitor's market.
- **Static and readable without JavaScript**: pages are prerendered under `cacheComponents`, and main text must be in the HTML. A shell that reads draft mode or needs JavaScript for navigation breaks one of those.
- **Motion levels** (spec 0005): `full`, `light`, `still`. The owner wants a "special" header at `full`, and the plain hide and show pattern at `light`.
- **Four editions, two directions**: everything mirrors in RTL, and switches keep the visitor on the same page (spec 0003).
- **Feature 9 is still in progress** and edits the same page files.

## Options considered

### Option 1: code nav list plus CMS doors, native disclosures, level adaptive header (chosen)

Doors and footer columns list live services from Sanity. Fixed pages join through a test guarded list in code. Doors and menus are `<details>` enhanced by small client components. At `full`, the header morphs into an island; at `light`, it hides and shows.

**Pros**: no dead link possible (guard); works with JavaScript off; doors always match the content; tiny client code outside the full layer.
**Cons**: menu labels and order are code, not dashboard edits; `<details>` limits opening animations; the island is complex motion work.

### Option 2: a navigation singleton in Sanity

Editors build the menu from references and labels in a `navigation` document.

**Pros**: editors control order and labels; follows "everything is managed" literally.
**Cons**: an editor can link to a page that isn't built (needs custom validation against routes the Studio can't see); labels can drift from page titles; one more document to keep in four editions.

### Option 3: React Aria menus and a plain sticky header

Doors as React Aria `Menu` or popovers; the header always sticky and solid at every level.

**Pros**: least custom code; consistent React Aria keyboard behaviour; no scroll logic.
**Cons**: navigation needs JavaScript (fails the no JavaScript rule); no special moment at `full`; a sticky bar costs reading height on phones; `Menu` items navigate on the client, which fights the switches' full page loads.

## Rationale

Option 1 is the only one that satisfies both the honesty rules and the no JavaScript rule while pages ship one at a time. The guard turns "is this page built?" into a test instead of an editor's judgment, which Option 2 can't do from inside the Studio. What *is* content (which services exist, the intro lines, contact channels, numbers) stays in Sanity. What is structure (which pages exist, their interface labels) stays in code, beside the pages themselves. Option 3 is simpler, but it puts navigation behind JavaScript and gives up the `full` level moment the owner asked for.

Sub decisions made while writing (pick, why, runner up):
- **Published reads only in the shell.** This keeps every page prerendered and the shell text in the HTML. Runner up: following drafts like `Wordmark` does, which would push the shell behind a `<Suspense>` boundary on a request time read.
- **`<details name>` for doors and the market menu.** Native one at a time behaviour, keyboard and no JavaScript support for free. Runner up: React Aria `DisclosureGroup`, which needs hydration.
- **Header in the edition layout, outside `PageTransition`.** One place, no crossfade flicker, and it covers the not found pages too. Runner up: a `(pages)` layout, which would miss the root `not-found.tsx`.
- **`checkAlternate` on the language switch instead of `toHome`.** Not found pages have no hreflang alternates, so the same component sends them home with no page awareness in the layout. Runner up: a context flag set by the not found bodies.
- **`absolute` without JavaScript, `fixed` with it.** A transparent fixed header over scrolling content would fail contrast with no script to make it solid. Runner up: always solid without JavaScript, which loses the hero overlay.
- **Light first section detected with CSS `:has()`.** There's no per page prop to forget. Runner up: a `headerTone` export per page.
- **The door hint word ("Tech" / "التقنية")** beside "Built" / "ما يُبنى". The metaphor alone is unclear to a first time visitor. Runner up: the name only.
- **The island at the inline end corner.** It keeps the reading start edge clear in both directions, and matches where the sheet opens. Runner up: the inline start corner.
- **Copyright through a `"use cache"` year with `cacheLife("days")`.** `new Date()` in a prerendered component is rejected under `cacheComponents`. Accepted cost: the old year may show for up to a day after New Year (until the cache expires or a publish refreshes it). Runner up: the founding year only.
- **CSS driven door preview** (`:has()` on the hovered or focused item). It works with no JavaScript and no client code. Runner up: one image whose `src` a client component swaps, which needs JavaScript and flashes.
- **The sheet loaded on demand on the first menu tap**, with the `<details>` menu kept in the DOM. React Aria's overlay code stays out of the initial bundle, and there is no hydration swap. Runner up: swapping the `<details>` for a trigger after mount.
- **`main` carries the header offset, and bleed heroes opt out.** It works for any page, whatever its first child. Runner up: padding only the first `section`, which misses pages without one.
- **A slim `navServicesQuery`.** The layout runs it on every page, so it projects only what the shell shows. Runner up: reusing `servicesListQuery`, which carries SEO and home fields.
- Cross checked on another model before acceptance; its gaps were resolved as above.
- **A shared stats helper for home and footer.** This guarantees the footer and home show the same numbers. Runner up: duplicating the three field mapping.
