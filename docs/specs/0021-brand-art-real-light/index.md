# 0021. Brand art in real light

**Date**: 2026-12-24
**Status**: In Progress

## Summary

The first art system (spec 0020) drew everything with flat triangles and thin lines at six fixed angles, so every service came out as the same small diamond. This spec replaces it. Each service becomes its own solid object, made of real materials and lit by real light, rendered once on our own machine and shipped as a small picture. Every icon and small drawing on the site is redrawn to match, as solid cut shapes instead of thin lines. The owner approved the direction ("A. Real light") on 2026-12-24 from real samples, and added "icons and svgs" to the redesign.

## Structure

This index holds the shared contract. The parts:

- [0001-rendered-art.md](0001-rendered-art.md): the render studio, the art direction for every scene, the door emblems, the process, numbers, sector and state art.
- [0002-icons-and-svgs.md](0002-icons-and-svgs.md): the new icon family (it replaces the marks and the Phosphor interface icons) and every other hand drawn SVG, with the country map refresh.
- [rationale.md](rationale.md): why, and what else was weighed.
- [verify.md](verify.md): how to check it, without Playwright.

**Approved look**: [dark](samples/approved-direction-dark.webp) (middle column) and [light](samples/approved-direction-light.webp). They are samples: the build must beat them on grain, background match and detail.

**Supersedes**: [0020 brand art system](../0020-brand-art-system/index.md). These parts of 0020 stay in force: the country registry and map behaviour (0020.3, all but the drawing style), the app icon and manifest files (AC-Y6), the share image route (AC-Y7), text selection (AC-Y8), and where each piece is placed (AC-S4).

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Requirements

**User stories**:

- As a visitor, I want each service to look like its own thing, so I understand it before I read.
- As a visitor on a slow phone, I want the art to be light and still, so it never costs me time.
- As a visitor using icons to find my way, I want them clear at a small size and plainly from one family.
- As an editor, I want to keep picking a service's art with the one field I already have.
- As the owner, I want nothing on the site that looks like a stock icon pack.

**Acceptance criteria** (shared; the parts add `R` for rendered art and `I` for icons):

- **AC-1**: One object per service. Each of the 16 scenes has a different main silhouette, camera angle and focal point (the table in 0001). No two scenes share a composition. The object fills 70% to 88% of the board on its longer side; an empty board with a small shape in the middle is a failure.
- **AC-2**: Two worlds, one light. Built is a dark workshop floor: teal and ink metal, clear glass, brass, one amber part. Seen is a plaster room: white gypsum, coloured glass, coral, and light you can see. In both, the key light comes from the upper left as seen on screen, so pieces sit together on one page. Colours come from the brand list in `design.md`.
- **AC-3**: The logo's V appears only where it means something (the emblems, `web`, `identity`, `motion`, the states), always with its true geometry from `src/components/hero/v3d/geometry.ts`, never mirrored.
- **AC-4**: Themes. Every rendered piece has a dark and a light version, rendered separately, never a filter. Its edges fade to transparent, so it melts into any ground with no visible box. A visitor downloads only the version in use.
- **AC-5**: Weight. Per file: at most 60 KB at 960 wide, 25 KB at 480 wide, 130 KB at 1440 wide, 110 KB for the WebP fallback. An icon is at most 1.2 KB of markup. No new runtime dependency, and no 3D library or WebGL in the pages beyond today's hero.
- **AC-6**: Motion levels (spec 0005). At `full`: one short entrance and, on the emblems only, slow moving light. At `light`: a fade of at most 400 ms, no loops, and no extra file. At `still` or with reduced motion: the finished picture. With no JavaScript, the art is visible and finished. No GSAP or Lenis in art.
- **AC-7**: No layout shift: every picture has its width and height, and its box holds its shape before it loads. Art below the first screen loads lazily.
- **AC-8**: Access. Art is decoration (`alt=""`) unless it says something the text does not; then it has a name from the dictionary. No text is baked into a picture. An icon that is a control's only sign meets 3:1 on its ground in all four theme blocks.
- **AC-9**: Direction. Pictures never mirror in Arabic. Only icons that point somewhere do.
- **AC-10**: Honesty. No picture shows a client, a price, a figure, a rating, a ranking, an uptime claim, an office, or a real person. No letters, real or made up, appear in any picture.
- **AC-11**: The preview page (`/[edition]/design/art`) shows every rendered piece on dark and light, at full and card size, and every icon at each size, in both directions, with the motion switch.
- **AC-12**: `design.md` and the design rules page describe this system and no longer describe the old kit, the old marks or Phosphor as an interface icon source.
- **AC-13**: Nothing of the old system stays: the old kit, scenes, emblems, marks and their tests are gone, no page imports them, and no `data-art` drawing from 0020 is left in a page.

## Decision

**Chosen option**: Option 1: objects modelled in code, rendered ahead of time on our own machine, shipped as pictures; icons as solid SVG shapes in code.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`) · `vitest` (`antfu/skills`, `.agents/skills/vitest/`)

## Feature design

**Where the code lives**:

| Path | What |
|---|---|
| `art/studio/` | The render studio: a small local page and server that draws a scene and saves the master. Developer tool only, never in the site bundle |
| `art/studio/lib/*.glsl` | Shared light, materials and shape helpers |
| `art/scenes/<piece>.glsl` | One file per piece: its shapes, materials, camera |
| `art/pieces.mjs` | The list of pieces: name, layer, world, samples, exposure. The one source the studio, the export and the tests read |
| `art/masters/` | Full size renders. Ignored by git |
| `scripts/art/export.mjs` | Cleans, fades the edges, resizes and encodes the masters, then writes the manifest |
| `public/art/r/` | The shipped pictures, named with a content hash |
| `src/lib/brand/art-manifest.json` | Generated: each piece, theme and width, with its file, size, and the hash of the scene source it came from |
| `src/components/brand/art/rendered-art.tsx` | `RenderedArt`, the one component that shows a picture |
| `src/components/brand/icons/` | The icon shapes and `BrandIcon` |

**Data model**: no change. `service.glyph` keeps choosing the scene and the icon. No Sanity migration and no reseed.

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Scene on a service | which picture | `service.glyph`; with none, the emblem of `service.side` |
| Picture file | URL, width, height | `art-manifest.json` by piece, theme and width |
| Theme version | dark or light | the page's own theme and tone rules in CSS, not JavaScript |
| Motion level | `full`, `light`, `still` | `html[data-motion]` (spec 0005) |
| In view state | `data-art-state` | `ArtTrigger`, as today |
| Process art | which stage | the step's position and the number of steps (0001 AC-R8) |
| Icon on a service or topic | which icon | the existing `service.glyph` and Gulf topic keys |
| Icon colour | main tone and accent | `currentColor` and `--icon-accent` |
| Is a render out of date | yes or no | the scene source hash in the manifest against the file on disk |

**Key invariants**:

- A picture is only ever produced by the studio from a scene file in the repo, so any piece can be rendered again.
- A page never names a picture file; it names a piece, and the manifest answers.
- The studio and the masters never reach the site bundle or the deployment.

**Security model**: public decorative files only. The studio server listens on `127.0.0.1` only, accepts a save only for a name in `art/pieces.mjs`, and only from its own page. No visitor input anywhere.

**Critical test scenarios**:

- Every service glyph and both doors have both themes at every width, on disk and within budget; verifies **AC-4**, **AC-5**.
- A scene file changed but not rendered again fails the test; verifies the first invariant.
- With the light theme on, no dark picture is requested, and the other way round; verifies **AC-4**.
- At `still`, no art element has a running animation and no light layer is requested; verifies **AC-6**.
- An icon with a stroke, a shape outside its grid or more than one accent fails; verifies 0002.
- No file in `src` imports Phosphor for anything but third party logos; verifies **AC-13**, 0002.

## Build plan

Tracer Bullet: one thin thread through everything first, then widen.

1. The studio, the export script, the manifest, `RenderedArt` and the tests, with `web` end to end on the web service page, both themes, all levels, satisfies **AC-3** to **AC-9**
2. The icon family: the shapes, `BrandIcon`, the tests and an icon sheet for the owner to see, satisfies 0002 and **AC-8**, **AC-9**
3. The two door emblems with their moving light, on the home doors, the iris and the share images, satisfies **AC-2**, **AC-3**, **AC-6**
4. The other nine Built scenes, satisfies **AC-1**, **AC-2**, **AC-10**
5. The six Seen scenes, satisfies **AC-1**, **AC-2**, **AC-10**
6. Process, numbers, sector and state art, satisfies **AC-1**, **AC-6**
7. Icons across the site, Phosphor reduced to third party logos, the other SVGs and the map refresh, satisfies **AC-8**, **AC-9**, **AC-13**
8. The preview page, `design.md`, the design rules page, and removing the old system, satisfies **AC-11** to **AC-13**

## Consequences

**Positive**:

- Each service has a picture of its own that no template or icon pack contains.
- Pages carry a picture instead of up to 24 KB of inline drawing, so the HTML gets smaller.
- Every picture can be made again from code, so there is no licence and no lost source file.

**Negative / tradeoffs**:

- A change to a scene needs a new render, a minute or more for each version on a laptop with a graphics chip.
- Pictures do not recolour with the theme, so each piece exists twice.
- The repo grows by a few megabytes, and again whenever pieces are re rendered.
- Writing shapes as distance functions is a rare skill; the shared helpers and one worked scene are there to lower that.
- Tests cannot judge beauty. The owner's eye on the preview page is the gate.

**Neutral**:

- The six angle rule is dropped as a rule for art. The V keeps its geometry; everything else may take the shape it needs.
- The browser specs in `e2e/` that name old art are updated in the same change but not run, by the owner's decision (no Playwright).

## Migration plan

**Strategy**: strangler (build the new beside the old, move page by page, then remove the old).
**Phases**:

1. The new components sit beside the old ones; `web` moves first.
2. Each batch of pieces moves its pages in one commit.
3. When nothing imports the old kit, it is deleted in one commit.

**Rollback**: revert the commit of the batch; the old pieces are still there until phase 3.
**Risks**: a new icon can be wider than the line mark it replaces and push a tight row, so the header, the buttons and the player are checked at 360 px in both languages.

## Follow-up

- [ ] A web speed reading for the pages with new art needs the GitHub speed job, which runs Playwright. Ask the owner first.
- [ ] Brand art for outside the site (on the scope's Deferred list) can now use the same studio at print size.
- [ ] Sector scenes, once the real sector list is final.
