# 0023.9 The shared service page: the work takes shape

Part of [spec 0023](index.md). It has no page name: every service whose `page` is empty shows it, on both sides.

## Summary

Every service without a page of its own, and every service added later, gets this page from the dashboard alone. Its first screen shows the service's own object being made: an empty base, and stage by stage the finished piece, as the visitor drags a handle through the steps of the work. The answers follow, and the page ends with a request: the visitor writes what they know about each point that affects the cost, ticks what they have ready, and the sheet becomes a WhatsApp or email message.

It replaces the two templates `BuiltService` and `SeenService`.

**Approved prototype**: a working page the owner tried and approved on 2026-12-31, shown with UI and UX design (Built) and Motion graphics (Seen). The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**From the dashboard alone**
- **AC-I1 Any service.** The page needs only a title and a side. Each part without content is left out, heading included. No code names a service: the object follows `glyph`, everything else the fields. A service added in the dashboard is complete with no deploy.
- **AC-I2 The fields open.** `steps`, `costFactors`, `needs` and `comparison` show in the dashboard for every service, with the same limits. `body`, `specs` and `coverImage` are no longer required and stay on the shared page only.
- **AC-I3 Eight services today.** Integrations, UI and UX design, Technical SEO, Hosting and domains, Support and maintenance, Motion graphics, Paid ads and Content writing have full content in the showcase, in both languages, with one more question in the Saudi editions.

**The stage**
- **AC-I4 Whole first.** The server HTML shows the path, the `h1`, the summary, the quote button, the finished object and every step with its text. It needs no code to look finished.
- **AC-I5 The object is made.** The track is a real range input, named, and it says the stage and its title. Dragging it, or the object itself, moves the film with the hand, forward and back. Letting go rests at the nearest stage. Pressing a step runs the film there. One button plays all the steps, and any touch stops it.
- **AC-I6 Any number of steps.** From 2 to 8 steps share one film: step `k` of `n` rests at the film's own rest nearest to `k / n` of the way, and never at the rest of another step while there are rests enough. With one step or none there is no track.
- **AC-I7 It runs.** A film may carry a loop for the end. When the film arrives there by a drag, a press, the button or scrolling on a phone, the loop runs once, slows down and stops on the finished picture. Only at `full`.
- **AC-I8 On a phone.** Up to 900 wide the object and its track stay under the header while the steps pass below, and the step at the reading line moves the film to it.
- **AC-I9 Without a film.** A piece without a film shows its finished picture, the steps as a list, no track and no button. A service with no `glyph` shows its `coverImage`; with neither, the emblem of its side.
- **AC-I10 Two rooms.** Built follows the theme, with a brass track and amber. Seen stands on a dark stage in both themes, with a track of coloured glass and coral.

**The answers**
- **AC-I11** What the client receives, the comparison under "{other} or {ours}", the details (`body` and `specs`, when there are any), the film and stills of the service (`reel`, `stills`, when there are any), related work, questions, the request and other services.
- **AC-I12 The request.** Each cost factor is a labelled line to write on (60 letters), each need a real checkbox. What is written or ticked lands on the sheet at once and in the message of both buttons. The buttons open the visitor's own app with the message; the page stores nothing and sends nothing. What a visitor writes is only ever text.
- **AC-I13 Never a dead end.** With only WhatsApp or only email there is one button. With neither, the request is left out, cost and needs show as the plain answer the other pages use, and the quote button at the top leads to the contact page. With no cost factors and no needs, the plain quote takes the place of the request.
- **AC-I14 Wording for Saudi Arabia.** The page says that we work remotely from Yemen, and nothing suggests an office in Saudi Arabia.

**Everywhere**
- **AC-I15 Read by machines.** The structured data stays as on every service. `llms.txt` gives "receives" and "affects the cost" for every service that has them, not only for main pages.
- **AC-I16 Sizes and access.** No sideways scrolling from 360 to 1920 wide. Everything works by keyboard, every control has a name, a visible focus and a target of at least 44 pixels. The stage is announced once, when it rests. At `light` the film moves between its rests only; at `still` at once. A slow connection or a weak device loads only the resting frames, and only when the visitor touches the track.
- **AC-I17 Weight.** Code at most 30 KB and styles at most 12 KB compressed, shared part included. The finished picture is at most 130 KB, on a phone 60 KB. The film is asked for only once the page is quiet or touched: at most 600 KB, on a phone 250 KB. Only the theme in use is loaded.

## Design

**Order and grounds**: stage (page ground, dark for Seen), receive (teal), comparison (raised), details, film and stills, related work, questions, request (amber or coral), other services. `groundsFor` keeps two neighbours apart when a part is missing.

**Files** in `src/components/services/shared-service/`:

| File | Holds |
|---|---|
| `shared-service-page.tsx` | server: puts the sections in order |
| `words.ts` | the template's own words, both languages, typed |
| `films.ts` | which piece has a film: frames, rests, loop, themes, box, weights. Data only |
| `stage-state.ts` | pure: step to moment, moment to frame, nearest step, the order frames load in. Tested |
| `film-player.ts` | loads, decodes and paints the frames on one canvas |
| `stage.tsx`, `stage-live.tsx` | the first screen, and what moves in it |
| `track.tsx` | the brass rail and the glass row |
| `request-state.ts` | pure: the lines of the sheet and the message. Tested |
| `request.tsx`, `request-live.tsx` | the questions and the sheet |
| `details.tsx`, `media.tsx` | the optional parts of the dashboard |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| the styles | prefix `sv-` |

The route picks `mainPageFor(...)` or this page. `built-service.tsx`, `seen-service.tsx` and what only they used are removed. The two door overviews keep their parts.

**State**: the moment of the film is a number outside React state; React holds only the resting stage. The request is one reducer. A reload starts again.

**Pictures** in `public/art/stages/<glyph>/<theme>/`: `f-00.avif` and on, `run-0.avif` and on, the same at 480 wide in `s/`, and the finished picture `rest` and `rest-s` in AVIF and WebP. Made by `npm run art:stages -- <glyph>` from the scenes in `art/scenes/`, where one number `T` runs from 0, the empty base, to 5, the finished piece. Seen pieces are drawn dark only. No people, no letters, no real brand.

**The eight objects**

| Service | The object, stage by stage |
|---|---|
| UI and UX design | a drawing board; the ruler and the grid; the compass draws its circle; the beds are cut; the petals drop in; the rose is complete |
| Motion graphics | a plinth; brass feet; clear panes; colour and drawings; each drawing in its own pose; the lamp comes on and the drum turns |
| Integrations | an empty bench; a metal block; a glass block facing it; the two meet; the amber key goes in; light passes through |
| Technical SEO | an empty tray; cards stand up in disorder; they line up; the magnifier comes; one card turns amber; the beam falls on it |
| Hosting and domains | the ground; the stone base; the floors stack; the doors and bands; the crown; the windows light |
| Support and maintenance | a plate; the bolt; the parts come out in order; the nut goes down its thread; the wrench takes it; it is tight |
| Paid ads | the ground; the posts; the frame; the panel gets its picture; lamps and ladder; the lamps light it |
| Content writing | the desk; the sheet; the guide lines; the ink pot; the pen is dipped; the coral stroke is written |

A new object needs a scene once. Until then its service uses AC-I9.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| The object and its film | service `glyph` and `films.ts` |
| Steps | service `steps`; empty takes the steps of its side from site settings |
| The questions of the request | service `costFactors` and `needs` |
| Title of the comparison | the two column names, joined by the template's word for "or" |
| The message | the title in the page's language, then what the visitor wrote and ticked |
| WhatsApp and email | published site settings, as on every page |
| Path, date, structured data, questions | as in [spec 0023](index.md) |

**Critical tests**: rests for 2 to 8 steps are in order, end on the finished frame and are never shared (**AC-I6**); the message has only what was written, in order, and special signs survive the address (**AC-I12**); with one way, none, no factors and no needs (**AC-I13**); the server HTML has every step and answer and no empty heading (**AC-I1**, **AC-I4**); a service with only a title (**AC-I1**); every film named in `films.ts` has all its files within the weights (**AC-I17**); the weight of code and styles (**AC-I17**); the fields show for every service (**AC-I2**); `llms.txt` (**AC-I15**).

## Build plan

1. Schema, data, route and `llms.txt`, with tests: **AC-I2**, **AC-I15**
2. The page with its first two films, with tests: **AC-I1**, **AC-I4** to **AC-I14**, **AC-I16**, **AC-I17**
3. The showcase content of the eight services: **AC-I3**
4. The films of the other six, one line each in `films.ts`

## For the team to confirm before launch

- Accounts, domains, keys and design files are registered or kept in the client's name.
- Backups follow a written schedule and a restore is tried.
- Response times and hours of change are written in the support contract.
- The advertising budget is paid by the client directly to the platform.
- A writer on the team reviews every text, also when AI helped with research. The text belongs to the client after delivery.
- Voice samples are sent before a voice over is recorded, with a Saudi voice when it is asked for.

## Follow-up

- The owner tries the stage on a real phone.
- The dashboard needs the content of the eight services before launch. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
