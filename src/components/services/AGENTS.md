# Main service pages (spec 0023)

A page made for one service, built around one small working example. A service without one takes the shared page (`shared-service/`). All of them answer on the same route, `/services/<slug>`, and that one fact is behind most rules here.

- `types.ts`: `ServicePageProps`, all that a page gets. `main-pages.ts`: which page a name shows, or null for the shared one.
- `shared-service/` ([0023.9](../../../docs/specs/0023-main-service-pages/0009-shared-service.md)): the page of every other service, both sides, and it names none of them. The object on its stage follows `glyph`. **To add a film**: `npm run art:stages -- <glyph>`, then one entry in `films.ts`; `films.test.ts` checks the files. The handle's place, the frames and the message are pure (`stage-state.ts`, `request-state.ts`); `stage-engine.ts` moves the page. `scripts/art/stage-parts.mjs` draws the track and the paper.
- `shared/`: what every main page uses. `base.css` (values, column, headings, the cut corner), `answers.css` and `answers.tsx` (the sections a page ends with, in the order and on the grounds of `answers-order.ts`), `request-links.ts` (a WhatsApp and email address with a message in it), and for the tests `fixture.ts`, `outline.ts` and `weigh.ts`. A page passes its own `steps`, may show an answer `elsewhere`, and may want other `grounds`.
- `web-development/`: the first page, and the one to copy from. Its spec is [0023.1](../../../docs/specs/0023-main-service-pages/0001-web-development.md).
- `online-stores/` ([0023.2](../../../docs/specs/0023-main-service-pages/0002-online-stores.md)) and `mobile-apps/` ([0023.3](../../../docs/specs/0023-main-service-pages/0003-mobile-apps.md)): each has one reducer for its example, tested without a browser.
- `ai-agents/` ([0023.4](../../../docs/specs/0023-main-service-pages/0004-ai-agents.md)): no message leaves the page and no AI service is called. `custom-systems/` ([0023.5](../../../docs/specs/0023-main-service-pages/0005-custom-systems.md)): its sheet makes a real WhatsApp or email link from the visitor's choices (`request.ts`).
- `brand-identity/` ([0023.6](../../../docs/specs/0023-main-service-pages/0006-brand-identity.md)) and `video-production/` ([0023.7](../../../docs/specs/0023-main-service-pages/0007-video-production.md)): Seen pages, so `grounds` asks for a coral quote. Each first screen is a finished picture, and a small WebGL program of its own adds the light layers over it once the page is awake. Without WebGL the picture stays and everything else works.
- `social-media/` ([0023.8](../../../docs/specs/0023-main-service-pages/0008-social-media.md)): a Seen page too. The month (`month-state.ts`) is shared by the stage, the windows and the report. One small WebGL program (`house-engine.ts`) lights both houses, and `scripts/art/social-stills.mjs` draws the stills with it.
- `<page>/pictures.ts`: the page's pictures, their sizes and weights. `npm run art:web`, `art:store`, `art:apps`, `art:agents`, `art:systems`, `art:identity`, `art:film` and `art:social` make the files from it. Node runs these lists, so they import each other with `.ts`.

## The one door

- **`gate.tsx` is the only way to a page's styles and client code.** It is a client file that holds nothing but `dynamic(() => import(...))`. A static import of CSS, or of a `"use client"` file, from a server file would send it to every service page. `main-pages.test.ts` follows the imports and fails; fix the import, not the test.
- `import()` in a server file splits nothing. Never use `ssr: false`: the text must be in the HTML.
- `page-shell.tsx` imports all the page's CSS, `../shared/base.css` and `../shared/answers.css` first, and everything else stands inside it, in a `.web-page`. Rules live in `@layer components`, with a prefix for each part (`ws-`, `ww-`, `wa-`, and one of its own for each page). The site's `[data-tone]` tokens are outside every layer, so they win over yours.

## Words and content

- What an editor would change comes from the dashboard, through `service`. Words of a control or an example live in `words.ts`, one record for both languages.
- **Only the page file reads `words.ts` and `sample.ts`.** Every other file imports their types and gets its words as props, or the browser downloads both languages. `words.test.ts` checks it.
- A part with no content is left out with its heading. `shared/answers-order.ts` decides which answers show and gives each a ground that never repeats the one before.
- The quote section is not there when site settings has neither WhatsApp nor email. Any button that leads to it takes its address from `quoteHref()`, never `#quote` by hand.

## Without code, and with less motion

- Everything reads with JavaScript off. A state that only code can change (`aria-expanded`, `tabIndex`) is added after the page wakes, as in `kinds-live.tsx`.
- Read the motion level from `html[data-motion]` or `useMotionLevel()`. At `still` a change lands at once.
- A drawing in space uses physical sides, and `--motion-dir` turns it for Arabic.

## Weight

30 KB of code and 12 KB of styles for a page, compressed. `shared/weigh.ts` builds what the gate loads and adds it up, the shared part included. No new package, and no GSAP.

## How to add a page

1. The owner approves a prototype, and the page gets its own part in `docs/specs/0023-main-service-pages/`.
2. Make its folder here: the page, its `gate.tsx`, a shell with the styles, `words.ts`, and the tests for the outline, the empty service and the weight.
3. Join it last, when it is finished: a line in `src/lib/services/page-names.ts` (the dashboard offers it from then on), and one in `main-pages.ts`, which will not compile without it.
4. Describe it in `design.md`, under Content.
