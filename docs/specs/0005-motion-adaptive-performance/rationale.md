# 0005. Motion and adaptive performance: decision record

## Context

The brand promise in `prd.md` leans on motion: smooth scrolling, crafted transitions and small details in the spirit of Locomotive, and a single strong 3D moment later (feature 17). The same document makes performance a hard condition: part of the Yemeni audience is on weak connections or paid data plans, so the site must detect connection speed and device strength and serve a lighter version on its own, and mobile Core Web Vitals must stay "good".

Spec 0001 already fixed the tools (GSAP, Lenis, React Three Fiber, client only and lazy loaded) and left the loading rules and the light version to this feature. It also fixed how pages are delivered: prebuilt with `cacheComponents`, refreshed by a publish webhook, with request time values read only in small components under `<Suspense>`. Anything that makes the HTML differ per visitor fights that model. Spec 0004 shipped components that expose `data-*` state for motion, removes all transitions under `prefers-reduced-motion`, and keeps static parts free of JavaScript.

The browser signals available are uneven. Data saver, effective connection type, downlink and device memory are reported by Chromium only; Safari and Firefox report hardware cores and the reduced motion setting and little else. Client Hints carry the same Chromium only signals to the server, but only after the first response opts in. So any detection will be a best guess on part of the audience, and the visitor needs a way to correct it.

Without a decision, every later feature (media delivery, the home page, the 3D hero, case studies) would either run motion for everyone, hurting weak phones, or invent its own detection, producing pages that disagree about what a visitor can handle.

## Options considered

### Option 1: Three levels resolved in the browser on prebuilt pages, light first

The server always ships the light page. A tiny inline head script resolves `full`, `light` or `still` before paint from the reduced motion setting, the visitor's saved choice, and the Chromium signals; it writes the answer to `<html data-motion>`. CSS reacts at once; only `full` loads a lazy layer with GSAP and Lenis after the load event.

**Pros**:
- HTML stays identical for every visitor, so prebuilding, caching and webhook refresh are untouched.
- Weak devices never download motion JavaScript; the decision happens before paint, so there is no flash.
- One attribute and one hook give every later feature the same answer.

**Cons**:
- Detection is only as good as the browser's signals; Safari and Firefox visitors mostly resolve to `full`.
- An inline script in `<head>` must stay tiny and later needs a CSP hash.
- Leaving `full` mid page needs careful teardown in every piece.

### Option 2: Server side level through Client Hints

The site sends `Accept-CH` for `Save-Data`, `ECT`, `Downlink` and `Device-Memory`, and the server renders a different page per level, varying the cache on those headers.

**Pros**:
- The light page never even contains the hooks for heavy motion; the decision is in the HTML.
- Works without a client script for the decision itself.

**Cons**:
- Varying cached pages on several headers multiplies cache entries and fights `cacheComponents` prerendering; pages would turn dynamic.
- Hints arrive only from the second request on, and only from Chromium, so first visits and Safari get no benefit.
- Reduced motion and the visitor's choice still need the client, so detection ends up split across two places.

### Option 3: CSS only motion

No GSAP and no Lenis. Motion is CSS transitions, scroll driven animations and View Transitions, all switched off by `prefers-reduced-motion`; no device detection at all.

**Pros**:
- The lightest possible site; zero motion JavaScript for anyone.
- Nothing to load lazily or tear down.

**Cons**:
- Loses the smooth scroll, pinned and scrubbed scenes and text reveals the PRD references call for; scroll driven animations are not yet in every browser.
- Does not answer the PRD's explicit rule to detect weak connections and devices, which feature 17's 3D fallback depends on.

### Option 4: Full motion for everyone, only reduced motion respected

Load GSAP and Lenis on every page for every visitor, lazily after hydration, and honor only the reduced motion setting.

**Pros**:
- Simplest mental model: one experience, one test matrix.
- The richest first impression on every device.

**Cons**:
- Weak phones and paid data plans pay for motion they cannot run well, which the PRD forbids.
- Puts mobile INP and LCP at risk on exactly the devices the "good" target is hardest for.

## Rationale

Option 1 is the only one that keeps both of the project's hard rules at once: pages prebuilt and identical for everyone (spec 0001), and a lighter version for weak connections and devices (`prd.md`). Option 2 would detect the same Chromium signals but pay for it by turning prebuilt pages dynamic and splitting the decision between server and client, since reduced motion and the visitor's choice only exist in the browser anyway. Making the decision in the browser, before paint, and expressing it as one attribute keeps the server simple and gives CSS and React the same answer.

Starting every page at `light` is what makes the guesswork safe. A wrong guess toward light costs a strong device some polish, which the visitor can fix with the switch; a wrong guess toward full costs a weak device data and responsiveness, which is the failure the PRD names. Loading the full layer only after `load` and on idle keeps it out of the LCP window even when the guess is `full` on a weaker iPhone that reports no signals. The 80 KB budget and the Playwright Web Vitals check under CPU and network slowdown turn "motion never hurts Core Web Vitals" into a test that fails, instead of a hope.

The visitor switch exists because the signals are uneven: Safari reports almost nothing, and many capable 4 GB Android phones will be downgraded by design. The engineer chose that an explicit Full beats the device's reduced motion setting, since the visitor made that choice on the site after the setting; an explicit Light with reduced motion on resolves to `still`, because choosing the lighter version should never add motion the device asked to remove. Option 3 was the strongest alternative on weight, and the light level effectively is Option 3; Option 1 keeps it as the floor and adds the crafted layer on top only where it can run.
