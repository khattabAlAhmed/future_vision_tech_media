# 0008. Service page: rationale

The decision record behind [index.md](index.md). `/develop` builds from `index.md` and can skip this file.

## Context

> ⚠️ Premise note: you asked for signature headline motion in the hero. Spec 0005 AC-8 forbids `SplitHeadline` or `Reveal` on the `<h1>`, the hero and the LCP element, because animating text that is already painted makes it disappear and come back (a visible flash) and pushes LCP out of "good" on weak phones. So the hero title stays still on first load. The signature motion moves to where it is safe: the hero clip fading in over its poster at `full`, `SplitHeadline` on every block heading below the fold, and the pinned scroll story. If you want the hero title itself to move, that is a change to spec 0005, not to this page.

> ⚠️ Premise note: "every service page should be unique and impressive" plus eight blocks, three hero layouts and three media kinds makes this the largest page feature so far. It stays one spec because the blocks only make sense together with the page that composes them, but the build plan is sliced into five milestones, and the thin thread (milestone 1) ships a real page before any block exists.

This is feature 9, the first real page. Every later page (case studies, sectors, bundles, the home page) copies what it settles: how a dynamic page answers a missing or hidden item (a real 404 or a redirect, spec 0006 AC-13), how it is prerendered under `cacheComponents`, how it is tagged so a publish refreshes it, how it plugs into the SEO route registry, and how editors preview it. Spec 0006 left one thing unproven on purpose: whether `redirectOrNotFound()` inside a page sends a real 308 under `cacheComponents`. This feature has to prove it first.

The product forces are specific. The PRD splits services into Built (tech) and Seen (media), each with its own page, and a service is only added the day it is ready to deliver. The site must prove the work rather than describe it, so a service page that only repeats a paragraph fails its job. You asked for every service page to feel unique and impressive, at the bar of the references (Active Theory, Monks, Locomotive). At the same time, everything must stay managed content with market rules, both languages, real text in the HTML, "good" mobile Web Vitals for visitors on weak connections in Yemen, and no prices, fake logos or dead links.

Several dependencies are not built yet: the Built and Seen overview pages (feature 11), case study pages (feature 13), and the contact page (feature 15). The service page must not link to any of them, yet must still lead the visitor to a real next step.

A technical constraint shapes the preview path. A real 404 needs `notFound()` outside any `<Suspense>`, while the project reads draft mode and its cookies inside `<Suspense>` (spec 0001), and spec 0002 AC-5 promises editors can preview hidden items. The two collide for hidden or never published services.

## Options considered

### Option 1: Fixed spine plus editor composed story blocks

The trust parts (hero, overview, related work, FAQ, CTA, other services) are fixed on every page. Between them, editors compose each service's story from a catalog of eight shared, tested blocks, and pick a hero layout and media kind.

**Pros**:
- Each page reads differently, chosen by editors, with no developer.
- SEO, the CTA, the FAQ and the structured data are the same everywhere, so nothing a search engine or a visitor relies on depends on an editor's choices.
- Each block is designed and tested once, in both directions and at every motion level.

**Cons**:
- Eight blocks is a large build and test surface.
- Editors can still compose a busy page; the limits and tone defaults only reduce it.

### Option 2: Full page builder

The whole page, hero included, is one array of blocks the editor arranges freely.

**Pros**:
- The most freedom; any page shape is possible.
- One rendering path for everything.

**Cons**:
- The CTA, FAQ or overview can be left out, which breaks the trust spine and the "real text in the HTML" rule.
- Metadata, structured data and LCP become editor dependent, so Web Vitals and SEO can regress on any edit.
- Harder for the next page types to copy, since the page has no fixed shape.

### Option 3: One template with art direction fields

Every service has the same sections, and each picks a hero variant, a signature visual and a motion style.

**Pros**:
- The smallest build; one layout to test.
- Very consistent.

**Cons**:
- Pages differ only in their hero and images, which falls short of "every page unique".
- Content like process or deliverables lands in the body as plain rich text, so it can't get a composed design.

### Option 4: A hand built page per service

Each service gets bespoke code.

**Pros**:
- The most impressive result per page.

**Cons**:
- Breaks "everything is managed content": every new service needs a developer.
- Each page is tested on its own; costs grow with every service.

## Rationale

Option 1 is the only one that meets both hard forces at once: pages that feel unique, and a site where editors manage everything and SEO, honesty and Web Vitals cannot regress through an edit. The full page builder gives more freedom than the product needs, and puts the trust spine and the LCP element in the editor's hands. The one template option is safe but fails the uniqueness bar you set. Hand built pages break the managed content rule outright.

The blocks are shared objects (not fields on `service`) because case studies, sectors and bundles will want the same story language, and redoing them later would cost more than defining them well now. The required overview `body` stays because a page made only of blocks could ship with almost no indexable text, and AI readers and `llms.txt` lean on it. The hero media reuses `coverImage` because it is already the card image and the share image fallback, so the editor fills one image for three uses; that is also why it turns required.

Settled during writing (the calls you left to me):

- **Rich text renderer**: `PortableText` from `next-sanity` (already installed, a thin wrapper over `@portabletext/react`) in one shared `RichText` server component. It adds nothing to the bundle and ships no JavaScript. Runner up: a hand written serializer, more code for no gain.
- **Empty `generateStaticParams`**: under `cacheComponents`, an empty list is a build error (Next.js 16 `generateStaticParams` docs). A `_none` sentinel can never collide with a real slug (the slug rule forbids `_`) and renders a plain 404. Runner up: failing the build when no service exists, which blocks deploys on an empty dataset.
- **Preview gate**: the home placeholder already calls `draftMode()` inside its prerendered path through `getDynamicFetchOptions()` (cookies are read only once draft mode is on), which suggests `draftMode()` alone does not stop prerendering. That is promising but unproven for a gate outside `<Suspense>`, so step 1 proves it, and a draft only preview route is the fallback. Runner up: the preview route from the start, which is safe but adds a route and Presentation logic that may not be needed.
- **One published read**: `generateMetadata`, the gate and `<JsonLd>` make the identical `fetchSanity()` call, so they share one cache entry and can never disagree. Runner up: a light metadata query, one more query to keep in sync.
- **Overview tone**: light, because `design.md` says long reading goes in a light section, and the hero above is dark.
- **`fullBleed` with `video` blocked**: the player's control bar sits below the video (spec 0007 AC-8), which cannot work with text over edge to edge media. Runner up: a play facade over a full bleed poster, which hides the controls rule.
- **Shared `whatsappHref()` and `mailtoHref()`**: `llms.ts` already builds `wa.me` links inline, but it prints both numbers with no message, while the page prints one number with a message. Two small link helpers fit both callers. A combined `contactLinks()` would not, so it was dropped after the cross check.
- **Published id in the reverse reads**: in draft mode `_id` carries a `drafts.` prefix while references point to the published id, so related work, FAQ and the "other services" exclusion all read through one `publishedId` fragment (found by the cross check).
- **Preview gate kept as an experiment**: the cross check argued `draftMode()` outside `<Suspense>` will probably fail, and suggested deciding the preview route now. The experiment is one cheap step, the fallback is fully specified, and the home page evidence points the other way, so it stays.
- **Section order**: proof right after the story (related work, then FAQ for the remaining doubts), then the ask (CTA), then onward paths (other services), so the CTA lands when the visitor has the most reasons to act.
- **Related work without links**: cards show real work now, and feature 13 adds the links, so there is never a link to a page that doesn't exist.
