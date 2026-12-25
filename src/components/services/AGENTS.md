# Main service pages (spec 0023)

A page made for one service, built around one small working example. A service without one keeps the shared page of its side (`src/components/worlds/`). All of them answer on the same route, `/services/<slug>`, and that one fact is behind most rules here.

- `types.ts`: `ServicePageProps`, all that a page gets. `main-pages.ts`: which page a name shows, or null for the shared one.
- `web-development/`: the first page, and the one to copy from. Its spec is [0023.1](../../../docs/specs/0023-main-service-pages/0001-web-development.md).

## The one door

- **`gate.tsx` is the only way to a page's styles and client code.** It is a client file that holds nothing but `dynamic(() => import(...))`. A static import of CSS, or of a `"use client"` file, from a server file would send it to every service page. `main-pages.test.ts` follows the imports and fails; fix the import, not the test.
- `import()` in a server file splits nothing. Never use `ssr: false`: the text must be in the HTML.
- `page-shell.tsx` imports all the page's CSS, in order, and everything else stands inside it. Rules live in `@layer components`, with a prefix for each part (`ws-`, `ww-`, `wa-`). The site's `[data-tone]` tokens are outside every layer, so they win over yours.

## Words and content

- What an editor would change comes from the dashboard, through `service`. Words of a control or an example live in `words.ts`, one record for both languages.
- **Only the page file reads `words.ts` and `sample.ts`.** Every other file imports their types and gets its words as props, or the browser downloads both languages. `words.test.ts` checks it.
- A part with no content is left out with its heading. Add a section in `answers-order.ts`: it decides which answers show and gives each a ground that never repeats the one before.
- The quote section is not there when site settings has neither WhatsApp nor email. Any button that leads to it takes its address from `quoteHref()`, never `#quote` by hand.

## Without code, and with less motion

- Everything reads with JavaScript off. A state that only code can change (`aria-expanded`, `tabIndex`) is added after the page wakes, as in `kinds-live.tsx`.
- Read the motion level from `html[data-motion]` or `useMotionLevel()`. At `still` a change lands at once.
- A drawing in space uses physical sides, and `--motion-dir` turns it for Arabic.

## Weight

30 KB of code and 12 KB of styles for a page, compressed. `weight.test.ts` builds what the gate loads and adds it up. No new package, and no GSAP.

## How to add a page

1. The owner approves a prototype, and the page gets its own part in `docs/specs/0023-main-service-pages/`.
2. Make its folder here: the page, its `gate.tsx`, a shell with the styles, `words.ts`, and the tests for the outline, the empty service and the weight.
3. Join it last, when it is finished: a line in `src/lib/services/page-names.ts` (the dashboard offers it from then on), and one in `main-pages.ts`, which will not compile without it.
4. Describe it in `design.md`, under Content.
