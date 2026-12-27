# 0023.6 Brand identity: light through the qamariya

Part of [spec 0023](index.md). The page name is `brand-identity`, side Seen.

## Summary

A plaster room with a qamariya, the coloured half moon window of a Yemeni house. Its light falls on the sign, the card and the box of an invented sweets shop called Lawza. The visitor changes a piece of glass, and the light changes with the sign, the card and the box, so a person who never bought a brand sees that an identity is a system. Lower on the page: the Arabic and English name drawn together, our own logo opened up as a real case, and which file each person needs.

**Approved prototype**: a working page the owner tried and approved on 2026-12-27. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The room**
- **AC-B1 Whole first.** The server HTML shows the `h1`, the summary, the quote button and a finished picture of the room at its first colours, in the language of the page. It needs no code to look finished. The site's own header stays.
- **AC-B2 Change the glass.** Three colours, eight pieces of glass, three windows. A colour is chosen on the window itself or in the list, and both always agree. Glass that another colour already uses changes places with it, so no combination has the same glass twice. The window, the light, the mark, the sign, the card and the box all change together.
- **AC-B3 Real light.** The light of each colour is drawn alone and added in the browser, and the prints are lit by it: a print's colour times the light at that point, never a plain layer on top.
- **AC-B4 The check tells the truth.** The contrast between the name and the sign is worked out from the two colours shown, by the WCAG formula. It is called clear from 4.5 to 1 and weak under it. Two colours that are too close are named in a sentence.
- **AC-B5 Without the live picture.** Without WebGL, or when the browser takes the graphics away, the finished picture stays and the window, the colours, the check and the sentences still work. When the graphics come back, so does the live picture.
- **AC-B6 Invented, and said.** The page says that Lawza and its identity are a sample drawn by computer.

**The rest of the example**
- **AC-B7 One drawing.** The Arabic and Latin names are drawn from one set of measures. One range changes the thickness of both. The visitor can compare a ready made font, lay the letter a over the waw by a button or by hand, and light each of the four things the words share.
- **AC-B8 Our own logo.** A real case: the site's logo opens into its parts and closes again, and is shown at 16, 36, 180 and 640 pixels in the place it is used. No corner of a part ever moves, and the logo is never mirrored.
- **AC-B9 Which file.** Six people who ask, the file each one needs, what it is for and what to know. The file is drawn in the colours the visitor chose.

**Answers**
- **AC-B10** The comparison of a logo and a full identity, what the client receives, what affects the cost and what we need, six stages under a window of six panes, related work when there is any, questions, the quote block and other services. The page says when a logo alone is enough.
- **AC-B11 Sizes and access.** No sideways scrolling from 360 to 1920 wide. On a phone the picture and the glass are in view together. Everything works by keyboard. Every control has a name, a visible focus and a target of at least 44 pixels. Text meets 4.5 to 1, over the picture too. What a control changed is announced once.
- **AC-B12 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. The still picture is at most 64 KB. The live picture is asked for only after the page is ready: at most 330 KB on a wide screen and 210 KB on a phone, and only for the window that is shown. The other pictures load only near their place.

## Design

**Order of the sections**: room, how it works, the two names, our logo, the files, the comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/brand-identity/`:

| File | Holds |
|---|---|
| `brand-identity-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed |
| `glass-state.ts` | pure: the window, the three colours, the sets and the sentence, as one reducer. Tested |
| `color.ts` | pure: contrast and the distance between two colours. Tested |
| `lawza.ts` | pure: the invented brand's shapes as paths: marks, windows, pattern and the two names. Tested |
| `pictures.ts` | each file, its size, the corners of the prints, and its weight limit |
| `room.tsx`, `room-live.tsx`, `room-engine.ts` | the first screen: server first view, client controls, and the light |
| the two names, the logo, the files, the steps | one server part and one live part each |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| the styles | prefix `bi-` |

**State**: one reducer for the glass, shared by the room and the files. No storage; a reload starts again.

**The light**: the room is drawn once for each colour with everything else dark, in 8 bits with no tone curve. The browser adds `base + tint * (A a + B b + C c + M m)` in a small WebGL program of our own, then applies one tone curve. The prints are drawn into a canvas from the same paths as the window. The room is drawn with its words on the left; for Arabic the program turns the room round and leaves the prints as they are, so no word is ever mirrored.

**Pictures** in `public/art/identity/`, made by `scripts/art/identity-page.mjs` from the studio scenes. The still pictures are taken from the page's own light, so the live picture starts exactly where they end.

**Movement**: the light of a changed glass fades in half a second, by time, in a `requestAnimationFrame` loop that stops at rest, off screen and in a hidden tab. At `light` the change is short; at `still` it lands at once. No movement goes through React state. No GSAP.

**Without JavaScript**: the finished room, what it shows in words, both names with the four things they share, the logo's parts and sizes, the table of files and all answers are readable. Controls that would do nothing are hidden with `@media (scripting: none)`.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| Lawza, its trade, the names of the glass | `words.ts`, invented and said to be |
| The contrast | worked out from the colours shown |
| Our logo | the site's own logo parts |
| The files and who asks for them | `words.ts` |
| Comparison, receive, cost, needs, steps, questions | the dashboard fields of spec 0023 |

**Critical tests**: any order of choices never gives two colours the same glass, and the window, list and sentence agree (**AC-B2**); the contrast against known pairs, and clear or weak at the limit (**AC-B4**); both names keep their shared circle, height and baseline at every thickness (**AC-B7**); the logo's parts are the site's own and keep their corners (**AC-B8**); the server HTML holds every glass, file and stage (**AC-4**); an empty service leaves no empty section (**AC-B10**); picture and chunk weights (**AC-B12**).

## Sources

- Trademarks in Yemen: law 23 of 2010, from [WIPO Lex](https://www.wipo.int/wipolex/ar/legislation/details/9259).
- Trademarks in Saudi Arabia: the Saudi Authority for Intellectual Property, from [the British government's guide](https://www.gov.uk/guidance/ip-in-saudi-arabia).

## For the team to confirm before launch

- The client owns the logo and receives the source files and usage rights when the project ends.
- You present more than one direction, each on a sign and a card.
- You review the first print sample with the printer if the client asks.
- The client or their agent registers the trademark, with the two authorities named above, and you prepare the mark's file.

## Follow-up

- The owner tries it on a real phone.
- The dashboard needs this content before launch: `page`, the summary, `deliverables`, `steps`, `costFactors`, `needs`, `comparison` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
