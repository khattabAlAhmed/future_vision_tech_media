# 0003. Rationale: languages, RTL and market routing

## Context

The site must serve Arabic (right to left) and English (left to right) at their own URLs, plus a fixed Saudi version that Google can crawl from abroad, without ever redirecting a visitor by location (Saudi visitors browse from abroad, some use a VPN). Switching language or market must keep the visitor on the same page. The PRD names `/ar`, `/en` and `/sa`.

The stack constrains the shape. Next 16 with `cacheComponents` sets `<html lang dir>` only in a root layout, and exposes the segments above the root layout through `next/root-params`, which any server code can read and which key the cache. `dynamicParams` is not allowed under `cacheComponents`, so unknown segments must be rejected with `notFound()`. The Next docs warn that with rewrites (in config or in a proxy), `usePathname()` can return a different path on the server than in the browser, which breaks any switch that rebuilds the current URL.

Spec 0002 already models a `market` on every item (`all`, `ye`, `sa`), passes `$locale` and `$market` to every query, and shares one Latin slug across languages. It left two items to this feature: supplying `$market` from the route, and the UI text dictionary. Arabic search users, Gulf clients who read English, and Yemeni visitors on weak connections all land on the same code, so whatever is chosen must stay prebuilt and cheap.

## Options considered

### Option 1: One edition root segment with four values

`/ar`, `/en`, `/sa`, `/sa-en` as one root param mapped by a table to locale and market.

**Pros**:
- One page tree, URL equals file path, no rewrites; `usePathname()` stays correct.
- Locale and market both available from one root param getter anywhere on the server.

**Cons**:
- `/sa-en` is an unusual URL; `/sa` implicitly means Arabic.
- Four prerendered copies of every page.

### Option 2: `/sa/ar` and `/sa/en` through rewrites

Public URLs rewritten in `next.config.ts` to an internal `[locale]/[market]` tree.

**Pros**:
- The neatest looking, most self explanatory URLs.
- Still one page tree.

**Cons**:
- The docs warn of `usePathname()` hydration mismatches under rewrites, so every switch link must be computed on the server per page.
- Internal paths need guarding against direct access (duplicate content).

### Option 3: `/sa/ar` and `/sa/en` through a second page tree

A static `sa/[locale]` root layout beside `[locale]`, whose pages are thin files that export the real page.

**Pros**:
- Neat URLs and no rewrites.

**Cons**:
- Two files for every page from now on, and the market is not a root param, so each wrapper must pass it in.

### Option 4: Saudi in Arabic only

`/sa` alone, no Saudi English.

**Pros**:
- Simplest: three editions.

**Cons**:
- English reading Gulf clients see the default version's message and contact details, with no `+966` number.

## Rationale

Option 1 is the only shape that keeps the URL equal to the file path while still giving Saudi visitors both languages. That matters more than the URL looking neat: the language and market switches must rebuild the current URL on every page, and the docs say rewrites make that unreliable (Option 2), while a second tree doubles every future page (Option 3). The root param also solves the second force from Context for free: `edition()` gives locale and market to every query and keys the cache, so pages stay prebuilt. The engineer chose `/sa` and `/sa-en` after seeing all four; `/sa` matches the PRD's fixed link, and the 308 from `/sa/en` covers people who guess the other shape.

The `/` redirect by browser language (not location) removes the extra click the picker page cost every visitor coming from WhatsApp or a business card, and the remembered `fv_edition` cookie returns Saudi visitors to `/sa` without geo detection. Pages never read the cookie, so they stay static. Typed dictionaries over next-intl: about a hundred strings, two languages, and the edition scheme would bypass next-intl's own routing anyway; `satisfies` gives a compile time check that a library cannot beat. The lint guard reuses the regex technique spec 0002 already uses for GROQ, so it costs no new tool.
