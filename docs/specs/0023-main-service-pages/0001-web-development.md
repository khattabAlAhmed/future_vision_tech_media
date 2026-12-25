# 0023.1 Web development: the page takes itself apart

Part of [spec 0023](index.md). The page name is `web-development`, side Built.

## Summary

The visitor pulls a brass handle and the page they are reading comes apart into four layers: content, design, dashboard and search data. They can type a new headline and see it change everywhere. Lower on the page the "Why us" section lets them try a sample site: its size, theme and language, and how an AI assistant reads it and suggests it.

**Approved prototype**: a working page the owner tried and approved on 2026-12-25. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The stage**
- **AC-W1 Whole first.** The server HTML shows the assembled page: `h1`, summary, quote button and the V picture. It needs no code to look finished. The site's own header stays.
- **AC-W2 Apart.** The handle is a real range input. It works with a drag, a finger, the arrow keys and Escape (which puts the page together). Past halfway on release it opens, else it closes. The knob stays under the hand.
- **AC-W3 Four layers.** Content, design, dashboard and search data. Each button brings one forward and says what it is. The headline sits on the same spot in every layer.
- **AC-W4 The turn.** At `full` the V turns with the page, from one sheet of pictures that loads only when the handle is first touched. At `light` and `still` the V keeps its front picture and the sheet never loads.

**The editor and the numbers**
- **AC-W5 Try the dashboard.** Two headline fields, a picture ground choice and a Publish button. A change waits as a draft until Publish, then shows on both small pages, in the stage and in the `h1`. Nothing is sent or saved; a reload brings the real text back. Empty text keeps the last headline. The limit is 34 letters, so it always fits.
- **AC-W6 Real loading numbers.** First text, largest part and file size come from the visitor's own browser, on this page view. They stay on the device. A number the browser does not give is said to be missing, never guessed. After moving between pages inside the site, when the browser has no new numbers, the section says they belong to the first page opened.

**Why us**
- **AC-W7 The bench.** The sample site changes its width by a brass handle from phone to computer, with three buttons for the same sizes. It is one live layout that rearranges itself, not three pictures. On a phone it starts at the phone size.
- **AC-W8 Themes and languages.** Three themes (day, night, Ramadan), each with its own picture and colors, and two languages with their own direction. Only the picture on show downloads.
- **AC-W9 The assistant.** Three customer questions. Each answer suggests the sample roastery, and each claim is joined by a wire to the fact on the site it came from. On a phone the facts light up without wires.
- **AC-W10 Readable or not.** A switch shows the same site with its words inside pictures: the facts go blank and the assistant says it found no clear information.
- **AC-W11 Honest.** The section says the roastery is invented, that the answers are examples, that each assistant chooses its own sources, and that no company can guarantee a place in its answers.
- **AC-W12 The plate.** The technologies listed are ones this site really uses. A test compares the list with `package.json` and the code.

**The rest**
- **AC-W13 Answers.** Six kinds of site in blocks, the comparison, what the client receives, what affects the cost and what we need, the steps, related work when there is any, questions, the quote block and other services.
- **AC-W14 Both markets.** On `ye` the sample's first question and its delivery fact speak about Aden, on `sa` about Riyadh. The Saudi question in the list of questions shows only on `sa`.
- **AC-W15 Sizes and access.** No sideways scrolling from 360 to 1920 wide. Every control has a name, a visible focus and a target of at least 44 pixels. Text meets 4.5 to 1. What a control changed is announced. Hidden layers cannot be reached by keyboard.
- **AC-W16 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. The front picture is at most 80 KB, a turn sheet at most 300 KB, a sample picture at most 60 KB on a computer.

## Design

**Order of the sections**: stage, editor, numbers, why us, kinds, comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/web-development/`:

| File | Holds |
|---|---|
| `web-development-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed |
| `sample.ts` | the roastery: its words, facts, questions and answers, by language and market, pure |
| `pose.ts`, `wires.ts`, `plans.ts` | pure numbers: the stage pose, the wire paths, the block plans. Tested |
| `page-state.ts` | the headline and the picture ground shared by the stage and the editor |
| `stage.tsx`, `stage-live.tsx` | server layers, client movement |
| `editor.tsx`, `speed.tsx`, `kinds.tsx` | client islands |
| `why.tsx`, `bench.tsx`, `assistant.tsx`, `plate.tsx` | the "Why us" section |
| `answers.tsx` | server: comparison, receive, cost, steps, other services |
| `base.css`, `stage.css`, `why.css`, `answers.css` | styles, under `.web-page` |

**Pictures** in `public/art/web/`, made by `scripts/art/web-page.mjs` from the studio scenes `turn.glsl` and `coffee.glsl` (drafts in `art/pieces.mjs`, so the normal export skips them). The V keeps one direction of light and is never mirrored: Arabic and English each have their own turn sheet.

**Movement**: the stage sets styles from one number through `requestAnimationFrame`, by time and not by frame, and never through React state. It stops when it rests, off screen and in a hidden tab. No GSAP. Only the stage and the wires move by code; everything else is CSS.

**State**: `page-state.ts` is one small store read with `useSyncExternalStore`, made new for each page view. Text from drafts is cleaned with `stegaClean` before it enters the store.

**Without JavaScript**: all block lists, all three questions with their answers, and all facts are open. Controls that would do nothing are hidden with `@media (scripting: none)`.

**The kinds field**: `kinds`, only for this page: 2 to 6 entries with `title`, `text`, five `parts` and a `plan` (company, charity, booking, campaign, magazine, event), each plan once.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary, picture description | service `title`, `summary`; the description is in `words.ts` |
| Search preview in the fourth layer | the page's real title, description and address from `pageMetadata`'s inputs |
| Data in the fourth layer | the page's real `serviceNode`, shortened |
| Loading numbers | `performance` entries in the browser |
| Sample site, questions, answers | `sample.ts` |
| Receive, cost, needs, steps, comparison, kinds, questions | the dashboard fields of spec 0023 and `kinds` |
| Quote links | published site settings, as today |

**Critical tests**: the pose is flat at 0 and each layer comes to the same place when brought forward, in both directions (**AC-W3**); a draft does not leak before Publish, and empty text keeps the last headline (**AC-W5**); every quoted claim names a fact that exists, in both languages and markets (**AC-W9**, **AC-W14**); the server HTML holds every answer and fact (**AC-4**); the plate matches the project (**AC-W12**); an empty service leaves no empty section (**AC-W13**); picture and chunk weights (**AC-W16**).

## Build plan

1. Foundation: fields, queries, lookup, words, sample, base styles, pictures (**AC-W1**, **AC-W8**, **AC-W14**, **AC-W16**)
2. Stage, editor and numbers (**AC-W1** to **AC-W6**)
3. Why us (**AC-W7** to **AC-W12**)
4. The answers and the kinds (**AC-W13**)
5. Joining, structured data, local content, `design.md`, the review in four versions (**AC-W15**, **AC-W16**)

## Checking

Vitest, lint, typecheck and build. Then a production build looked at in a real browser: four versions, both themes, 360, 768, 1280 and 1920 wide, the three motion levels, JavaScript off, keyboard only. No Playwright (owner's rule).

## For the team to confirm before launch

- The domain and the accounts are in the client's name from the first day.
- All design and code files are handed over at the end.
- A training session and a short guide are included.
- Old links are redirected when a site is moved.
- A seasonal theme the client's team can turn on is something we offer.
- Clients in Saudi Arabia get one project manager, video meetings and WhatsApp.

## Follow-up

- The owner tries it on a real phone.
- The dashboard needs this content before launch: `page`, `steps`, `costFactors`, `needs`, `comparison`, `kinds` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
