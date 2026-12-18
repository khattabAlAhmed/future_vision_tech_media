# 0019. Built and Seen worlds: decision record

This is the reasoning behind [index.md](index.md). `/develop` reads the index and its child specs; this file is for people.

## Context

The design review of the live build (2026-12-18) scored it 5 out of 10 on looking generic. The two doors, Built (tech) and Seen (media), shared one page template, one icon library and one motion feel, and only a highlight color told them apart. Hide the color and a visitor could not tell a website service from a film service. For a studio that sells both engineering and image making, that sameness undersells both halves: the tech buyer sees no rigor, and the media buyer sees no craft.

The owner wants two distinct experiences inside one brand: one company, one shell, one logo, but two worlds a visitor can tell apart by layout, type, motion and media treatment alone. That has to hold in Arabic (RTL) and English, on a weak phone on a slow connection, at the three motion levels (full, light, still), with reduced motion, and inside WCAG 2.2 AA and the mobile Core Web Vitals budget. The site's content rules apply too: everything is managed in Sanity, nothing is invented (no fake numbers, clients or prices), and no section ships empty.

Several pieces already exist and constrain the answer: the tokens remap by `data-door` in `globals.css`, the motion tokens in `tokens.ts` are mirrored and tested, the fonts follow a 5 file first view budget, `PageTransition` already uses React `ViewTransition`, and spec 0008 planned a service page built from eight editor arranged story blocks and three hero layouts. Part of that plan (the story blocks, the hero layouts) was not built yet.

Without a decision, every later page (features 7 to 19 verify, 22 launch, 37 retrofit) would keep shipping the generic look and need reworking twice.

## Options considered

### Option 1: Two fixed door templates on shared tokens (chosen)

Built and Seen each get their own overview template, service template and home panel, drawn from two approved concepts: Built A "Live schematic" (a measured drawing, mono labels, the V as a blueprint, services as layers of a system) and Seen A "Screening room" (letterboxed frames, an iris opening onto the work, services as chapters, steps as film credits). Accents, motion timing and crossings split by door through tokens. The shell, logo, type scale and base components stay shared.

**Pros**:
- The distinction lives in structure, not paint, so it survives a hidden color and a light theme.
- Fixed templates are easy to test, to keep fast, and to keep honest (no empty or invented sections).
- Reuses the existing token remap, `ViewTransition`, the video player and the image loader; no new runtime library.

**Cons**:
- Editors lose per service layout freedom.
- Twice the visual surface to verify.
- Built pages need one more font file.

### Option 2: One template with door themes (color, type and motion tokens only)

Keep one layout and let `data-door` swap colors, fonts and motion values more strongly than today.

**Pros**:
- Smallest build; one template to maintain.
- Every later page gets both looks for free.

**Cons**:
- It is what the review already scored as generic: with the color hidden the two doors still read the same.
- A heavy token swap without a layout change tends to look like a skin, not a studio.

### Option 3: Editor composed pages with door styled blocks (spec 0008 extended)

Keep the eight story blocks and three hero layouts, style each block twice (once per door), and let editors compose every page.

**Pros**:
- The most freedom per service.
- Builds on a plan already written.

**Cons**:
- 8 blocks × 2 doors × 3 heroes is a large surface to build, test and keep fast.
- The world depends on editor choices; a page can drift back toward a template.
- The thin team edits content rarely; freedom it will not use costs build time it does need.

### Option 4: Separate microsites per door

Give Built and Seen their own sub sites with independent shells.

**Pros**:
- Total freedom for each side.

**Cons**:
- Breaks the "one company, two doors" message of `prd.md` and the shared shell.
- Doubles SEO, routing and maintenance work for a small team.

## Rationale

The force that matters most is the review's finding: sameness in structure, not in color. Option 2 changes only what the review already discounted, so it fails the "tell them apart with the color hidden" test in the scope's Done when line. Option 4 overshoots and breaks the brand promise of one studio with two doors. Between 1 and 3, the deciding forces are team size and honesty. Fixed templates fed by a few precise fields (layers, specs, deliverables, stills, reels, steps) keep every page complete and true, are testable at every motion level and in both directions, and remove most of the unbuilt story block work from spec 0008. The owner chose to retire the blocks rather than keep a few, which keeps the two worlds coherent.

The smaller calls follow from the same forces. Coral for Seen and amber for Built and the shared pages gives each door a signal without a third accent; coral stays a fill on light paper because it fails text contrast there (2.32 to 1). Plex Mono only on Built carries the engineering voice (Seen labels use Plex Sans with fixed width digits instead); it costs one more font file on Built pages, accepted because the alternative (faking mono with tabular Plex Sans) loses the drawing feel the concept depends on. The crossings run only at the full motion level so weak phones and reduced motion never pay for them. Our own glyphs replace library icons wherever the brand, a door or a service shows, since the library icons were the other half of the generic score. The rules are written and also tested where code can see the pattern (section shapes, eyebrows, icons, glows, sizes), because written rules alone drifted before.

The engineer earlier expected the mono face to fit inside the 5 file budget. The first view already uses all 5 files (Alexandria in its Arabic and Latin subsets, Plex Sans Arabic at 400 and 600, and Plex Sans as one variable file), so the budget is raised to 6 for Built pages only. The alternative, dropping a Plex weight on Built pages, would hurt body text everywhere on those pages to save one small file. Seen does not use mono at all: its labels use Plex Sans at 600 with fixed width digits, so Seen pages stay at 5 and mono stays Built's own voice.

### Recommendations made in this spec

- **`service.glyph` as an enum of drawn glyphs** (runner up: an uploaded SVG per service). An enum keeps every glyph on the drawing rules and the stroke grid; uploads would let off brand icons back in.
- **Iris and blueprint as server rendered SVG with CSS animation**, not WebGL or GSAP (runner up: GSAP timelines). The pages stay free of new client code and finish instantly at light and still.
- **Native scroll snap for the chapter reel** (runner up: a carousel library). Works with keyboard and without JavaScript, and costs no bundle.
- **Indexes derived at read time** (runner up: an editor typed number). Reordering in the Studio renumbers everything and nothing can disagree between pages.

### Mockup fidelity

The owner asked whether approval means the built pages will match the mockups exactly. They will not, and the spec says why: the mockups are English, desktop and stand in content; the build must also work in Arabic, on phones, with real content, in both themes and at three motion levels. The mockups fix the direction, the structure and the feel; the spec is the contract.
