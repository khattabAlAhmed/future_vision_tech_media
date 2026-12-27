# 0023.7 Photography and video production: direct the shot

Part of [spec 0023](index.md). The page name is `video-production`, side Seen.

## Summary

One frame of film: a glass of tea on a roof in old Sana'a at dusk. The visitor moves a lamp round it, warms or cools the light, changes the lens and the colour, and sees why each choice matters. With the lamp behind the glass, the steam appears. They keep up to three shots and compare them. Then a short advert for an invented café goes from the script to the final version under one divider. Lower on the page: the types of films, one shoot day by the colour of the sky, and the stages of production.

**Approved prototype**: a working page the owner tried and approved on 2026-12-27. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The shot**
- **AC-V1 Whole first.** The server HTML shows the `h1`, the summary, the quote button and the finished first frame. It needs no code to look finished. The site's own header stays.
- **AC-V2 Direct it.** The lamp moves freely round the glass, from the plan by hand or from a range by keyboard, and both always agree. The warmth, three lenses and four looks are real controls. The sentence under the frame says what the last change did.
- **AC-V3 Real light.** Nine places of the lamp are drawn alone and mixed in the browser with the dusk. The warmth is worked out from its number in kelvin. The looks are done after the light.
- **AC-V4 The steam teaches.** It is brightest with the lamp behind the glass, faint at the side and gone with the lamp in front.
- **AC-V5 Three shots.** A shot keeps its four settings and a small picture. Pressing it brings them back. A fourth is refused with a sentence, and each can be deleted.
- **AC-V6 Without the live picture.** Without WebGL, or when the browser takes the graphics away, the finished frame stays, the plan and the sentences still work, and what cannot work is not offered. When the graphics come back, so does the live picture.
- **AC-V7 Not our footage, and said.** The page says that the scene is drawn by computer and is not our footage, and that the café is invented.

**The rest of the example**
- **AC-V8 From script to final.** Four shots, each in four stages: script, drawing, shoot, final. One divider, moved by hand or by the arrow keys, shows two neighbouring stages at once. The advert plays its four final shots with their words, stops when it leaves the screen, and has no sound. The final stage is shown wide, tall and square.
- **AC-V9 Types of films.** One table: six types, what each is good for, its usual length and where it is published.
- **AC-V10 One shoot day.** One table: eight hours, the work, and who is needed from the client's team. Each row has the colour of the sky at its hour. The page says it is a sample schedule.
- **AC-V11 Your own reel.** When the service has a video of its own in the dashboard, the page shows it in the site's player after the types of films. With none, nothing marks the place.

**Answers**
- **AC-V12** The comparison of filming on a phone and professional production, what the client receives, what affects the cost and what we need, six stages in a film gate, related work when there is any, questions, the quote block and other services. The page says when a phone is enough.
- **AC-V13 Sizes and access.** No sideways scrolling from 360 to 1920 wide. On a phone the frame and the plan are in view together, and moving the lamp does not scroll the page. Everything works by keyboard. Every control has a name, a visible focus and a target of at least 44 pixels. Text meets 4.5 to 1. What a control changed is announced once. Nothing plays by itself.
- **AC-V14 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. The still frame is at most 64 KB. The live frame is asked for only after the page is ready: at most 330 KB for a lens on a wide screen and 190 KB on a phone, and another lens only when it is chosen. A picture of a shot is at most 96 KB, any other at most 92 KB, and each loads only near its place.

## Design

**Order of the sections**: the shot, how it works, from script to final, types of films, your reel when there is one, one shoot day, the comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/video-production/`:

| File | Holds |
|---|---|
| `video-production-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed |
| `shot-state.ts` | pure: the lamp, the warmth, the lens, the look, the kept shots and the sentence, as one reducer. Tested |
| `light.ts` | pure: the colour of a warmth, the share of each lamp place, the strength of the steam. Tested |
| `road-state.ts` | pure: the two stages beside the divider, and the shot at a moment of the advert. Tested |
| `pictures.ts` | each file, its size, the places in it, and its weight limit |
| `stage.tsx`, `stage-live.tsx`, `film-engine.ts` | the first screen: server first view, client controls, and the frame |
| the road, the day, the reel, the steps | one server part each, and a live part where something moves |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| the styles | prefix `vp-` |

**State**: one reducer for the shot and one for the road. No storage; a reload starts again.

**The light**: the roof is drawn once at dusk and once for each of nine lamp places, everything else dark, in 8 bits with no tone curve. The browser adds the dusk and the two nearest places in a small WebGL program of our own, then the look, then one tone curve. The steam is drawn live in the same program.

**Pictures** in `public/art/film/`, made by `scripts/art/film-page.mjs` from the studio scenes. The still frames are taken from the page's own light, so the live frame starts exactly where they end. The picture has no people, no letters and no real brand.

**Movement**: the lens change and the steam move by time in a `requestAnimationFrame` loop that stops at rest, off screen and in a hidden tab. The advert moves by the Web Animations API or CSS. At `light` the steam nearly stands and the shots do not move inside; at `still` every change lands at once and the play button steps from shot to shot. No movement goes through React state. No GSAP.

**Without JavaScript**: the finished frame, what the lamp does in words, the four shots with their script, both tables and all answers are readable. Controls that would do nothing are hidden with `@media (scripting: none)`.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| The café, its shots and the sample schedule | `words.ts`, invented and said to be |
| Types, usual lengths and places | `words.ts` |
| Your reel | the service's own video field, when it has one |
| Comparison, receive, cost, needs, steps, questions | the dashboard fields of spec 0023 |

**Critical tests**: the shares of the lamp places always add up to one, and each stop shows itself alone (**AC-V3**); a low warmth is redder than a high one and the middle is neutral (**AC-V3**); the steam falls as the lamp comes forward (**AC-V4**); kept shots come back exactly, never more than three, and a deleted one leaves the others as they were (**AC-V5**); the stages beside the divider at the ends and between (**AC-V8**); the shot at every moment of the advert (**AC-V8**); the server HTML holds every shot, type and hour (**AC-4**); the reel shows only when the service has one (**AC-V11**); an empty service leaves no empty section (**AC-V12**); picture and chunk weights (**AC-V14**).

## Sources

- Filming permits in Saudi Arabia: the sources disagree on who needs one ([Film Saudi's questions](https://film.sa/faq), [a report on the new rules](https://enterpriseam.com/ksa/?p=86082)). The page therefore says only that it depends on the city, the place and the type of filming.

## For the team to confirm before launch

- The original footage is handed over only when the agreement includes it.
- You film with a drone only when there is a permit.
- Music is licensed, and you tell the client where it may be used.
- The number of revision rounds is written in the scope of work.
- The usual lengths in the table of types match what you offer.

## Follow-up

- The owner tries it on a real phone.
- The dashboard needs this content before launch: `page`, the summary, `deliverables`, `steps`, `costFactors`, `needs`, `comparison` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
