# 0010. Render published content first, and keep the shell inside a byte budget

**Date**: 2026-10-21
**Status**: Accepted

## Summary

Every public page renders its published content directly, with no `<Suspense>` around it, so the text is always visible in the server HTML, with or without JavaScript. Only when an editor has draft mode on does the page swap to the draft version, through one small helper, `DraftSwap`. The few `<Suspense>` boundaries left (for client hooks like `usePathname()`) must have a fallback that works on its own. A production test checks every route for hidden content, checks that draft mode still works, and holds the shell (everything before `<main>`, plus the header and footer) to a byte budget.

## Context

React's server renderer (the version bundled with Next 16.4.2) decides, for each finished `<Suspense>` boundary, whether to send its content inline or "outlined". Outlined means the content goes into a hidden `<div hidden id="S:n">` and a small script (`$RC`) swaps it in. In `react-dom-server.node.production.js`, a boundary is outlined when its own size is over 500 bytes and the bytes flushed so far plus its own size pass `progressiveChunkSize`, which defaults to 12,800 bytes. The count starts at the shell's byte size, so everything rendered before the boundary counts against the limit. Next never sets `progressiveChunkSize` for the page stream (it only sets it for its own inserted HTML), so the project cannot raise the limit.

The site shell from spec 0009 renders the header before `<main>` on every page, and the header alone is about 20 KB of HTML (door panels with previews, the no JavaScript menu, the switches). The home and service page bodies sit under `<Suspense>`, because they read `draftMode()` through `getDynamicFetchOptions()` in a small component under `<Suspense>`, as the project convention says. With the header ahead of them, both bodies are past the limit and get outlined. With JavaScript off, the visitor and many crawlers see an empty `<main>`. This breaks two rules every change must keep: main page text present in the HTML without JavaScript, and the no JavaScript promise in spec 0009 (navigation and content work as plain HTML).

The bug only shows in a production build. The dev server streams differently, so the existing JavaScript off tests in `e2e/editions.spec.ts`, `e2e/service-page.spec.ts` and the design system specs pass on dev. Nothing in the test suite measures the shell's size, so the header can keep growing until some other boundary crosses the line without anyone noticing.

Two facts shape the fix. First, the Next docs for `'use cache'` say `draftMode().isEnabled` may be read even inside a cached scope. So it is not a value that blocks a prerender: during the build it reads `false`, and a draft mode request bypasses the prerendered page and renders on demand. The page should therefore be able to branch on it without a `<Suspense>`. This is not yet proved in this repo's `cacheComponents` build, and it could fail quietly (the route turning dynamic) rather than with a build error. Second, `cookies()`, which draft mode needs to resolve the perspective, does block a prerender, and must stay under `<Suspense>`. It is only ever called when draft mode is on.

## Options considered

### Option 1: Published first, with a draft branch

The page reads `draftMode()` at the top through one helper. With draft mode off (every visitor and every prerender), it renders the published content with no `<Suspense>` at all, so nothing can be outlined. With draft mode on (editors only), it renders the draft reader under `<Suspense>`, where outlining is harmless because editors always run JavaScript.

**Pros**:
- The visible text never depends on a script, whatever the shell weighs.
- Pages already read published content outside `<Suspense>` for metadata and structured data (specs 0006 and 0008), so this reuses the same cached read.
- One helper holds the rule, so the next page cannot get it wrong by hand.

**Cons**:
- Rests on `draftMode()` being allowed outside `<Suspense>` in a `cacheComponents` prerender without making the route dynamic. That has to be proved by a build first.
- Draft and published rendering share one body component, so a page has to separate "read" from "render" (a small refactor of today's pages).

### Option 2: Published content as the Suspense fallback

Keep `<Suspense>` around the draft aware part, and pass the published content as its fallback. Fallbacks are always sent inline, so the no JavaScript view shows the published content even when the boundary is outlined.

**Pros**:
- Works whatever `draftMode()` does in a prerender.
- Small change to today's pages.

**Cons**:
- The page body is sent twice in the HTML (fallback plus the outlined copy), and again in the inline RSC payload, which hurts the mobile budget.
- With JavaScript on, React swaps the fallback for an identical copy. Client components remount, so reveals replay and the hero video flashes.
- The hidden copy holds the same headings, so a check for content hidden in outlined segments can't tell a real bug from this pattern.

### Option 3: Shrink the shell under the limit

Keep today's pattern and make everything before `<main>` fit under 12,800 bytes, for example by moving the door previews and the menu copy out of the server HTML.

**Pros**:
- No change to how pages read content.

**Cons**:
- Fragile: the next header item, font preload or script silently hides pages again.
- Conflicts with spec 0009 AC-3 (CSS previews with no JavaScript) and AC-12 (a menu that works without JavaScript).
- Only covers boundaries in the shell's path. A long page body with a later boundary still crosses the line.

## Decision

**Chosen option**: Option 1: published first, with a draft branch through one `DraftSwap` helper. The step 1 spike is a hard gate. If it shows `draftMode()` can't be read outside `<Suspense>` while the routes stay prerendered, the build stops and the decision comes back to `/architect` with the result in hand. Option 2 is not a silent fallback.

Public pages render published content with no `<Suspense>` around it, swap to drafts only in draft mode, keep every remaining boundary's fallback working on its own, and keep the shell under a byte budget that a production test enforces.

**Implementation skills**: `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.agents/skills/vercel-react-best-practices/`) · `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`, draft mode and Live) · `playwright-best-practices` (`currents-dev/playwright-best-practices-skill`, `.agents/skills/playwright-best-practices/`, the production guard)

## Rationale

The real force here is that React's limit is fixed, and the shell in front of every page body will only grow (doors, island, later nav items). Any fix that depends on staying under the limit (Option 3) fails silently the next time someone adds to the header, and it also takes away no JavaScript features spec 0009 promised. Removing `<Suspense>` from the visitor's path removes the failure mode itself, not just today's case.

Option 2 also fixes the visible bug, but it doubles every page body in the HTML and again in the RSC payload. On a site whose rule is "mobile Core Web Vitals in good" with a heavy, motion led design, paying twice for every page's text is the wrong default. It also blinds the guard: its hidden copy looks exactly like the bug. Keeping it as an automatic fallback would mean two code paths inside `DraftSwap` and a test that has to know which one ran. So it is not kept as a fallback. If the spike fails, that is new information and deserves a real decision.

Option 1 matches what the pages already half do: specs 0006 and 0008 put metadata, the gate and structured data on published reads outside `<Suspense>`. Draft mode is an editor tool. It runs on demand, with JavaScript, through Presentation, so it is the one place where streaming and outlining are fine. The draft branch's fallback is `null` rather than the published body, so client components mount once and editors never see a stale copy without the editing overlay. Putting the rule in one helper beside `live.ts` means a new page uses `DraftSwap` and is correct by default.

The budget (24 KB of body markup before `<main>`, 40 KB for header plus footer, raw UTF-8 bytes) is about speed and keeping bloat out, not about outlining any more. It sits above today's roughly 20 KB header with some room, and each KB counts about twice because the inline RSC payload repeats the same content. Raw bytes rather than gzip, because raw bytes are what React counts and what the device parses. Arabic text takes two bytes per character, so the Arabic editions are the worst case, and one budget checked on every edition covers both languages.

## Standard definition

**Canonical pattern**:

```tsx
// src/sanity/lib/draft-swap.tsx
import "server-only";

import { draftMode } from "next/headers";
import { Suspense, type ReactNode } from "react";

/**
 * Published first (spec 0010). Visitors and the prerender get `published`
 * with no Suspense, so it is never outlined. Draft mode renders `draft`
 * under Suspense; editors run JavaScript, so it streams in.
 */
export async function DraftSwap({
  published,
  draft,
}: {
  published: ReactNode;
  draft: ReactNode;
}) {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return published;
  return <Suspense fallback={null}>{draft}</Suspense>;
}
```

```tsx
// A page: read published outside Suspense, render one pure body for both branches.
async function DraftServiceBody({ slug, published }: { slug: string; published: Service }) {
  const { locale, market } = await getEdition();
  const options = await getDynamicFetchOptions(); // cookies(): draft branch only
  const draft =
    options.perspective === "published"
      ? null
      : await fetchSanity({
          query: servicePageQuery,
          params: { ...listParams(locale, market, options.perspective), slug },
          tags: serviceTags,
          ...options,
        });
  return <ServiceBody service={draft ?? published} />;
}

export default async function Page({ params }: PageProps<"/[edition]/services/[slug]">) {
  // ...gate and structured data, as today
  return (
    <main id="main" tabIndex={-1}>
      <DraftSwap
        published={<ServiceBody service={service} />}
        draft={<DraftServiceBody slug={slug} published={service} />}
      />
    </main>
  );
}
```

The draft element is only created, never rendered, outside draft mode, so its reads never run for visitors. `ServiceBody` (and each page's body component) is a plain server component that takes data and renders it. It does no reads of its own that depend on draft mode. When the Presentation perspective resolves to `published`, the draft body reuses the published data instead of reading again.

The home page follows the same shape: the page reads `getSiteSettings(locale, market)` (published by default) outside `DraftSwap` and renders a pure `HomeBody` from it. `DraftHomeBody` reads `siteSettingsQuery` with the draft options (skipping the read when the perspective is `published`) and renders the same `HomeBody`.

**Rules** (each is checkable):

- **R-1**: On a public page, no content a visitor needs (`<main>`, headings, paragraphs, lists, images that carry meaning) sits inside a `<Suspense>` boundary when draft mode is off.
- **R-2**: Draft aware rendering goes through `DraftSwap`. `getDynamicFetchOptions()` is only called from a component passed as `DraftSwap`'s `draft` element (or from `DraftModeTools` in the layout).
- **R-3**: A server component that shows managed content takes its data as props and does no draft aware reads. `Wordmark` becomes a pure component with a `brand: string | null | undefined` prop (renders nothing when it is empty after trimming). Its `getDynamicFetchOptions()` and `getSiteSettings()` calls and its "wrap it in `<Suspense>`" note are removed, and its tests in `src/components/ui/components.test.ts` are rewritten to pass the prop (the draft mode case is dropped). It has no consumer today. When one appears, the caller passes the published or draft value from its own read.
- **R-4**: Every other `<Suspense>` boundary in a public page or the shell (client hooks such as `usePathname()` in `EditionLink`, `LanguageSwitch`, `MarketSwitch`) has a fallback that is a working stand in without JavaScript, like the plain `<a>` to the edition home in `market-switch.tsx` today. An empty or `null` fallback is allowed only when the content is decoration or a JavaScript only control.
- **R-5**: In the production build, on every edition, for every route in the table below: the body markup before `<main` (from `<body` to the first `<main`, with every `<script>…</script>` element removed) is at most 24 KB (24,576 bytes). The first `<header…>…</header>` plus the last `<footer…>…</footer>` (the shell's own, matched case insensitively and tolerant of attributes) together are at most 40 KB (40,960 bytes). Sizes are UTF-8 bytes (`Buffer.byteLength(html, "utf8")`), never string length.
- **R-6**: Shell data stays published only (spec 0009 AC-1): the header and footer never read `draftMode()`, so they never need `DraftSwap`.
- **R-7**: Draft mode still works: with the draft mode bypass cookie set, home and a service page render on demand, `DraftModeTools` mounts (Sanity Live and Visual Editing load), and the draft body replaces the published one.

**Replaces**:

- A page body wrapped in `<Suspense>` around a component that calls `getDynamicFetchOptions()`: today `Placeholder` on the home page (`(pages)/page.tsx`) and `ServiceContent` on the service page (`(pages)/services/[slug]/page.tsx`). The design preview page reads no drafts and is not affected.
- The convention "draft mode, cookies and other request time values are read in a small uncached component under `<Suspense>`, then passed in" for page content. It still holds for `cookies()` and any other blocking value, which now only ever runs inside `DraftSwap`'s draft branch.
- `Wordmark`'s own draft aware read (R-3).

**Enforcement**:

A production only Playwright spec, `e2e/render-pattern.spec.ts`, run by `npm run test:e2e:prod` (skipped unless `metadata.prod`, like the other production checks). It runs in all four editions (`ar`, `en`, `sa`, `sa-en`) over this route table:

| Route | How the URL is found | Expected status | `h1` expected |
|---|---|---|---|
| Home | `/<edition>` | 200 | yes |
| One service | the first `/<edition>/services/<slug>` URL listed in `/sitemap.xml` (so no Sanity credentials are needed in CI) | 200 | yes |
| Not found body | `/<edition>/services/__missing__` (answered by `EditionNotFound`, which renders `<main id="main">`) | 404 | yes |

Each later page feature (11 to 20) adds its row to this table when it ships, with the same columns.

For each row, with no cookies set:

1. Fetch the raw HTML with `request.get`. Split out every outlined segment: the text from each `<div hidden id="S:n">` up to the next `<div hidden id="S:`, `<script` or `</body>`, whichever comes first. Ignore a segment whose only element is an `<a>` (the switch fallbacks under R-4). Fail if any other segment contains `<main`, `<h1`, `<h2`, `<h3` or `<p` (R-1, R-4).
2. Open the page with `javaScriptEnabled: false`. Assert the status from the table, that `main` is visible, and, where the table says so, that its `h1` is visible with non empty text (R-1).
3. Measure the R-5 budgets on the same HTML and fail with the measured size and the budget in the message (R-5).

Then, for R-7: enable draft mode the way editors do (the draft mode enable route Presentation uses, which sets the `__prerender_bypass` cookie), open home and the service row's URL with JavaScript on, and assert the page responds 200, the published `h1` text (or its draft replacement) is visible, and the Sanity Live and Visual Editing scripts are on the page. Then follow one client side link from the header to the other page, and assert the body is still the draft rendered one (no prefetched published shell is shown).

The R-2 and R-3 rules are kept by review and by the checks above, since breaking them puts content back under `<Suspense>` and fails check 1. A custom ESLint rule was considered and left out (see *Exceptions*).

**Rollout**: one migration, as a milestone of feature 10 (site shell), before its thin thread is signed off. This is the order, for `/develop` to refine:

1. Spike, a hard gate: add `DraftSwap`, move the home page to it (`HomeBody` plus `DraftHomeBody`), and run `npm run build`. It passes only when all three hold: the build accepts `draftMode()` outside `<Suspense>`; the build route table still shows every `[edition]` home route as prerendered (not on demand); and the service page's `ensureStatic = "navigation"` gate still answers a real 404 for an unknown slug on the production server. If any fails, stop and bring the result back to `/architect`. Record the result in Follow-up either way.
2. Move the service page (`ServiceContent` into a pure `ServiceBody` plus `DraftServiceBody`) to `DraftSwap`, and make `Wordmark` pure (R-3) with its tests.
3. Check every remaining `<Suspense>` in `src/components/` and `src/app/(site)/` against R-4.
4. Add `e2e/render-pattern.spec.ts` and run `npm run test:e2e:prod`. Record the measured R-5 sizes per edition in Follow-up as the baseline. If any edition is over budget, trim the header (for example fewer preview `srcset` widths, or shorter repeated class lists in the menu copy) until it passes, or come back to `/architect` if the budget itself is wrong.
5. Update `src/sanity/AGENTS.md` and the root `AGENTS.md` lines about request time values through `/sync`.

**Exceptions**:

- `/studio` and route handlers: not public pages, outside this standard.
- The design preview page: a 404 in Production (`VERCEL_ENV=production`), so the production suite can't reach it. It reads no drafts and keeps its own JavaScript off checks on dev.
- `DraftModeTools` in the edition layout stays under `<Suspense>`: it renders nothing for visitors.
- A boundary whose content is decoration or a JavaScript only control (for example a player button with a server rendered poster beside it) may keep an empty fallback (R-4).
- No custom ESLint rule: the production test catches the outcome, which is what matters, and a rule that tracks `getDynamicFetchOptions()` call sites would be custom code to keep up.

## Consequences

**Positive**:

- Page text is in the visible HTML on every page, in every edition, whatever the shell weighs, so the "main text without JavaScript" rule holds and crawlers see the content.
- No duplicated page body, so HTML and RSC payload sizes stay lean.
- New pages get the rule by using `DraftSwap`, and the production test catches the ones that don't.
- Draft mode gets its first automated check (R-7), which nothing covered before.
- The shell finally has a measured budget, so header growth is a visible decision, not a surprise.

**Negative / tradeoffs**:

- Each page splits into a read and a pure body component. That is a small refactor now, and a pattern every later page (features 11 to 20) has to follow, including adding its row to the route table.
- The guard only runs on a production build (`test:e2e:prod`, a full `next build` every run since the server is never reused), so it is slower feedback than a unit test, and dev runs will never show the bug.
- In draft mode, the body area is empty for a moment before the draft streams in (the `null` fallback). That is acceptable for editors, and it avoids a flash of stale content.
- If the spike fails, feature 10's sign off waits on a new decision.
- Removing the page level `<Suspense>` removes the streamed reveal on first load that `PageTransition`'s comment mentions. That comment needs an update; the transition's behaviour doesn't change.

**Neutral**:

- `getSiteSettings()` already defaults to published, so the shell needs no change.
- The 24 KB and 40 KB numbers are a starting budget. Changing them later is a one line change in the test, through an update to this spec.
- Specs 0008 (the `ServiceContent` under `<Suspense>` pattern) and 0009 (AC-19 performance, which gains R-5) now point here.

## Follow-up

- [ ] Add a milestone to feature 10 in `docs/scope/scope.md` for this rollout, before the thin thread is signed off.
- [ ] Record the step 1 spike result here: build accepted, home routes prerendered, service 404 gate intact (or which one failed).
- [ ] Record the R-5 baseline per edition here after step 4 (before `<main`, and header plus footer, in bytes). Before `<main`, measured 2026-12-23 after a trim: `/ar` 21,690, `/en` 20,969, `/sa` 23,667, `/sa-en` 22,910 (from 40,093 on `/en` and 46,274 on `/sa`). `/sa` has about 900 bytes left, so a few more services can put it over. Header plus footer passes but is not recorded yet.
- [ ] `/sync`: the request time values convention in root `AGENTS.md` and `src/sanity/AGENTS.md` (draft mode read under `<Suspense>`) is stale once this ships. Point it at `DraftSwap` and R-2.
- [ ] Spec 0008 describes `ServiceContent` under `<Suspense>`, and spec 0009 AC-19 has no byte budget. Note both as pointing to this spec when they are next updated.
