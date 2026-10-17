# 0001. Stack and architecture for the Future Vision site

**Date**: 2026-10-17
**Status**: Accepted

## Summary

The site is one Next.js app on Vercel. Content comes from Sanity, and the Sanity dashboard lives inside the same app at `/studio`. Private client requests (leads) go into a separate small Postgres database (Neon, in Frankfurt), never into Sanity, because Sanity's free plan only has public datasets. Pages are prebuilt, and when content is published Sanity calls the site to refresh just the affected pages. Editors also get a live preview, and the team gets new lead emails through the company's Zoho mailbox. Everything else (motion, 3D, video, analytics) keeps the choices already made in `prd.md`.

## Decision

**Chosen option**: Option 1: Single Next.js app, Sanity for content, Neon for private leads (see [rationale.md](rationale.md)).

Build one Next.js 16 monolith (a single deployable app) that holds the public site, the embedded Sanity Studio, and a few server endpoints (draft mode, the publish webhook, and lead submission later). Public pages are cached by content type tags and refreshed by a signed Sanity webhook. Live updates run only in draft mode for editors. Private data goes to Neon Postgres through Drizzle ORM.

**Implementation skills**: `sanity-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/sanity-best-practices/`) · `content-modeling-best-practices` (`sanity-io/agent-toolkit`, `.agents/skills/content-modeling-best-practices/`, for the schema folder shape only; the model itself is spec for feature 3) · `vercel-react-best-practices` + `deploy-to-vercel` (`vercel-labs/agent-skills`, `.agents/skills/`) · `neon-postgres` + `neon-postgres-branches` (`neondatabase/agent-skills`, `.agents/skills/`) · `gsap-core`, `gsap-scrolltrigger`, `gsap-react`, `gsap-performance` (`greensock/gsap-skills`, `.agents/skills/`, for feature 6) · `posthog-instrumentation` (`posthog/posthog-for-claude`, `.agents/skills/`, for feature 21)

**MCP servers** (the engineer connects these in their own MCP config): Neon (`https://mcp.neon.tech/mcp`), PostHog (`https://mcp.posthog.com/mcp`), Zoho Mail (official, through Zoho's MCP console), plus the hosted Sanity MCP below.

## Proposed stack

| Layer | Choice | Reason |
|---|---|---|
| Architecture pattern | One Next.js monolith: site + embedded Studio + server actions and route handlers | Small team, one deploy, one repo; nothing here needs a separate service. |
| Language | TypeScript, `strict` plus `noUncheckedIndexedAccess`; other compiler options stay as scaffolded | Missing translations and empty CMS fields surface at compile time, not on a live page. |
| Runtime | Node.js 22 LTS, pinned in `package.json` `engines`, `.nvmrc`, and the Vercel project setting; `@types/node` ^22 | Matches the local machine (v22.22.2) and is supported by Next 16, Sanity, and Vercel. |
| Package manager | npm (keep `package-lock.json`); install without `--force` or `--legacy-peer-deps` | Already in use; a peer conflict with React 19.3 must be solved by version choice, not forced. |
| Framework | Next.js 16.4 App Router with `cacheComponents: true`; keep the existing `experimental.agentFeedback` and `partialPrefetching` flags | Prebuilt pages with tag based refresh. Read the local docs in `node_modules/next/dist/docs/` before using any API. |
| Styling | Tailwind CSS v4 (already wired via `@tailwindcss/turbopack`), logical properties only (`ms-`, `pe-`, `start-`, `end-`) | One codebase serves RTL Arabic and LTR English. |
| Content store | Sanity, Free plan, datasets `production` and `development` | Already chosen in `prd.md`; the free plan's 2 dataset limit fits a prod plus dev split. |
| Studio (dashboard) | Embedded at `/studio` (`next-sanity/studio`), `basePath: '/studio'`, its own root layout, following next-sanity 13's documented Studio route pattern for Cache Components | One deploy, and Presentation works on the same origin. Route segment `dynamic` config is not available under Cache Components, so follow the library's pattern, not older examples. |
| Content reads | One read helper in `src/sanity/lib/fetch.ts`; every cached read is tagged with the document `_type`s it reads (for example `service`, `siteSettings`) and uses `cacheLife('max')` | The webhook can then refresh exactly the pages that use a changed type. |
| Content refresh (public) | Sanity GROQ webhook on the `production` dataset (create, update, delete of published documents, projection `{_type}`) → `POST /api/revalidate`, which checks the signature with `SANITY_REVALIDATE_SECRET` and calls `revalidateTag(_type, 'max')` | Public pages ship no live connection, which helps weak connections and keeps Sanity API usage tied to publishes, not visitors. |
| Draft preview (editors) | Sanity Presentation tool (`previewMode.enable: '/api/draft-mode/enable'`) + Next draft mode + `defineLive` from `next-sanity` ^13. `<SanityLive>` and `<VisualEditing>` render only when draft mode is on; stega (the hidden markers visual editing uses) is on only in draft mode | Editors check bilingual layouts live on the real page before publishing; public visitors pay nothing for it. |
| CMS types | Sanity TypeGen: `sanity schema extract` then `sanity typegen generate`, output `src/sanity/types.ts` (committed), `schema.json` gitignored; queries written with `defineQuery` | Query result types always match schemas and GROQ. |
| Private data (leads) | Neon Postgres, region `aws-eu-central-1` (Frankfurt), Free plan; one fixed `dev` branch plus `main` (no branch per preview) | Leads stay out of the public content dataset. Neon is not paused for inactivity (it only sleeps), and Frankfurt is the nearest region to Yemen and KSA. |
| DB access | Drizzle ORM with `drizzle-orm/neon-http` + `@neondatabase/serverless`. No interactive transactions on this driver, so multi statement writes use `db.batch`. `drizzle-kit` migrations committed in `drizzle/`, run against the unpooled URL | Typed tables, reviewable SQL migrations, tiny runtime that suits serverless functions. |
| Migrations on production | Run by hand with `npm run db:migrate` against `main`, before deploying code that needs the change | One person team; a CI migration step is not worth it until there is more than one schema change a month. |
| Team email | Zoho Mail SMTP through `nodemailer` (port 465, TLS), from a dedicated mailbox on `futurevisionye.com`, Node runtime only, always `await sendMail` (never fire and forget) | Reuses the company's existing mail provider; lead volume is far below Zoho's SMTP limits. A Vercel function freezes after it responds, so an unawaited send can be lost. |
| Motion and 3D | GSAP + Lenis + React Three Fiber, client only and lazy loaded, not installed in the scaffold | Kept from `prd.md`; loading rules and the light version are decided in feature 6. |
| Video | YouTube with a custom player for full videos; short silent hero clip as a compressed self hosted file | Kept from `prd.md`; details decided in feature 8. |
| Images | `next/image` with `images.remotePatterns` for `cdn.sanity.io`; `@sanity/image-url` for URLs | Sanity assets load sized per screen. The pipeline details are feature 8. |
| Analytics and errors | PostHog (consent gated, error tracking on), not installed in the scaffold, + Vercel runtime logs | No new vendor; consent setup is decided in feature 21. |
| Hosting | Vercel, functions in `fra1` (Frankfurt), set in `vercel.json` `regions`; Hobby during the build, Pro before public launch | Engineer's choice on plan timing; see the terms risk in Consequences. `fra1` keeps lead writes next to Neon. |
| DNS | Cloudflare, DNS only (grey cloud, no proxy in front of Vercel) | Kept from `prd.md`; avoids double caching and TLS conflicts with Vercel. |
| Source control and CI | GitHub private repo, Vercel Git integration (a preview URL per branch and PR) | Previews for every change; `gh` CLI already part of the workflow. |
| AI content agents | Hosted Sanity MCP server with the least privileged token the plan allows; drafts only, enforced by process until a role that cannot publish is confirmed | Matches the rule that publishing needs human approval. Sanity Free likely has no draft only role (see Follow-up). |

### Environments

| Environment | Sanity dataset | Neon | Vercel plan |
|---|---|---|---|
| Local dev (`npm run dev`) | `development` | `dev` branch | n/a |
| Vercel Preview (branches, PRs) | `development` | `dev` branch | Hobby until launch |
| Vercel Production | `production` | `main` branch | Pro from public launch |

`NEXT_PUBLIC_*` values are baked in at build time, so Preview and Production each get their own Vercel env scope. The Studio at the production domain edits `production`; the Studio on a preview URL edits `development`. The publish webhook is registered on `production` only. Previews refresh through draft mode Live or a redeploy.

### Code layout

```
src/
  app/
    (entry)/
      layout.tsx                minimal root layout for "/" only (bilingual, lang="ar" with English text marked lang="en")
      page.tsx                  "/" : a plain language picker (Arabic, English), no geo redirect, until feature 4
    (site)/
      [locale]/
        layout.tsx              ROOT layout of the site: <html lang dir> from locale, globals.css, draft mode tools
        page.tsx                scaffold placeholder inside <Suspense>
        not-found.tsx
      globals.css
    (studio)/studio/[[...tool]]/  embedded Studio with its own root layout
    api/
      draft-mode/enable/route.ts
      revalidate/route.ts       signed Sanity webhook → revalidateTag
  sanity/
    schemaTypes/                one file per type, index.ts exports all
    lib/                        client.ts, live.ts (defineLive), fetch.ts (tagged reads), queries.ts (defineQuery), image.ts
    env.ts                      reads and validates the Sanity env vars
    structure.ts                Studio desk structure
    types.ts                    TypeGen output
  db/
    schema.ts                   Drizzle tables (none until feature 15)
    client.ts                   Neon HTTP client + drizzle(), created lazily
  lib/email/                    nodemailer transport and templates, created lazily
  components/                   shared UI (built out in feature 5)
drizzle/                        generated SQL migrations
sanity.config.ts · sanity.cli.ts · drizzle.config.ts · vercel.json · .env.example · .nvmrc
proxy.ts                        not created yet (feature 4)
```

Rules for this layout:
- `(site)/[locale]/layout.tsx` is the site's root layout, the only place that can set `<html lang dir>` from the locale. Switching language does a full page load. That is accepted.
- `/` sits outside `[locale]`, so it lives in its own `(entry)` route group with its own minimal root layout (a `(site)/layout.tsx` would wrap `[locale]` and take over `<html>`, so there is none). Feature 4 may replace it. It must never redirect by location. Moving between root layouts is a full page load.
- The scaffold's `[locale]` uses `generateStaticParams` returning `ar` and `en`. Market segments (`/sa`) are feature 4.
- Path alias `@/*` → `./src/*` in `tsconfig.json`.
- Every Sanity read goes through `src/sanity/lib/fetch.ts` (tagged, cached), or through `sanityFetch` from `live.ts` when draft mode is on. Call it directly in the server component. Do not wrap it in another `'use cache'` function.
- `draftMode()`, cookies, and other request time values are read outside cached scopes, in a small uncached component under `<Suspense>`, and passed in as arguments.
- `src/db/` and `src/lib/email/` are server only and read their env vars when first called, not at import, so a build without `DATABASE_URL` or SMTP vars still succeeds.
- Anything that writes to Neon or sends mail runs on the Node runtime, never Edge.
- `sanity.cli.ts` loads env with `loadEnvConfig` from `@next/env`, since the Sanity CLI does not see Next's env.
- The scaffold's `app/` moves to `src/app/`; its placeholder page and Geist fonts are removed (fonts are chosen in feature 5).
- Feature 4 note: the `proxy.ts` matcher must exclude `/studio`, `/api`, `_next`, and static files, or the Studio breaks.

### Packages

Installed in the scaffold: `sanity`, `next-sanity` (^13), `@sanity/vision`, `@sanity/image-url`, `drizzle-orm`, `@neondatabase/serverless`, `nodemailer`; dev: `drizzle-kit`, `@types/nodemailer`, `@types/node` ^22. Add any Studio peer dependency (for example `styled-components`) only if the installed `sanity` major asks for it.

Not installed until their feature: `gsap`, `@gsap/react`, `lenis`, `three`, `@react-three/fiber`, `@react-three/drei` (feature 6 and 17), `posthog-js` (feature 21).

### npm scripts

`dev`, `build`, `start`, `lint` (as scaffolded), plus `typecheck` (`tsc --noEmit`), `typegen` (schema extract + typegen generate), `db:generate` (`drizzle-kit generate`), `db:migrate` (`drizzle-kit migrate`).

The scaffold is done when `npm run build` and `npm run typecheck` pass, `/ar` and `/en` render with the right `lang` and `dir`, `/studio` loads, and draft mode can be turned on from Presentation.

### Configuration required

All of these are listed, without values, in a committed `.env.example`.

- `NEXT_PUBLIC_SITE_URL`: the canonical origin (production domain; the preview URL on Preview). Used by feature 7 for canonical, hreflang, sitemap, OG.
- `NEXT_PUBLIC_SANITY_PROJECT_ID`: the Sanity project id.
- `NEXT_PUBLIC_SANITY_DATASET`: `production` on Vercel Production, `development` on Preview and local.
- `NEXT_PUBLIC_SANITY_API_VERSION`: a fixed dated API version, set once at scaffold time (for example `2026-10-01`).
- `NEXT_PUBLIC_SANITY_STUDIO_URL`: `/studio`, used by stega to link back to the Studio.
- `SANITY_API_READ_TOKEN`: Viewer token, server only, used by `defineLive` as the server token and by draft mode. Only the server token is used, so there is no browser token.
- `SANITY_REVALIDATE_SECRET`: shared secret the publish webhook signs with.
- `DATABASE_URL`: Neon pooled connection string (Production → `main`, Preview and local → `dev`).
- `DATABASE_URL_UNPOOLED`: Neon direct connection string, used only by `drizzle-kit`.
- `SMTP_HOST`: the Zoho SMTP host for the account's data center (see Follow-up). `SMTP_PORT`: `465`.
- `SMTP_USER`, `SMTP_PASSWORD`: the sending mailbox and its Zoho app password.
- `SMTP_FROM`: the From address, for example `Future Vision <noreply@futurevisionye.com>`.
- `LEAD_NOTIFY_TO`: the team inbox that receives new lead notifications.

No Sanity write token in the app. PostHog keys arrive with feature 21. The MCP tokens live in the agent's MCP config, never in the app's env.

## Consequences

**Positive**:
- One repo and one deploy hold the site, the dashboard, and the server endpoints.
- Public pages carry no live connection; Sanity API usage grows with publishes, not with visitors.
- Publishing in Studio refreshes only the pages that use the changed content type, with no redeploy.
- Personal data never touches the public Sanity dataset.
- No new paid vendor during the build (Sanity Free, Neon Free, Vercel Hobby, existing Zoho).

**Negative / tradeoffs**:
- **Vercel Hobby forbids commercial use**, and Vercel's terms count paid work on a company site as commercial. Staying on Hobby until launch was the engineer's choice. It saves about $20 a month per seat, but risks account action, and Hobby stops hard at 5K image transformations a month instead of charging overage.
- The publish webhook is one more secret and one more route. If it fails, published changes do not show until the next publish of that type or a redeploy. Sanity's webhook log is where to look first.
- Refresh is by content type, so publishing one service refreshes every page that reads any service. That is fine at this size; finer tags (per document id) can come later if needed.
- Two data stores (Sanity and Neon) mean two dashboards, two sets of credentials, and two backup stories. Neon Free restore only reaches back over a short history window.
- Neon Free compute sleeps when idle, so the first lead write after a quiet period pays a cold start of roughly a second.
- Zoho SMTP adds about a second per send and depends on one mailbox's app password. Feature 15 must store each lead first and notify second, so a mail failure never loses a lead.
- The embedded Studio adds build time and a heavy `/studio` bundle (it never loads on public pages).
- Switching language is a full page load, because `<html lang dir>` lives in the `[locale]` root layout.
- Sanity Free has fixed quotas (250K API, 1M CDN requests a month). Check the usage page monthly and move to Growth at about 70%.

**Neutral**:
- `proxy.ts` (Next 16's name for middleware) is reserved for locale and market handling in feature 4. It must never force a redirect by location.
- Lead tables, spam protection, and the inbox UI are decided in feature 15. This spec fixes only where leads live and how mail is sent.
- Motion loading rules (feature 6), media pipeline (feature 8), SEO plumbing (feature 7), and PostHog consent (feature 21) build on this stack without changing it.

## Follow-up

- [ ] Create the Sanity project with the `production` and `development` datasets and a Viewer token. Add CORS origins with credentials for `http://localhost:3000`, the production domain, and `https://*.vercel.app`. Register the GROQ publish webhook on `production` pointing at `/api/revalidate` with the shared secret. Confirm the Free plan includes GROQ webhooks.
- [ ] Move the Vercel project to Pro before the site carries any public or commercial traffic, and no later than launch readiness (feature 22). Revisit sooner if image transformations near the Hobby limit.
- [ ] Confirm the Zoho account's data center (`smtp.zoho.com`, `smtp.zoho.eu`, `smtp.zoho.sa`, and so on) and set `SMTP_HOST` to match. Create a dedicated sending mailbox with 2FA and an app password, and add Zoho's SPF and DKIM records in Cloudflare DNS.
- [ ] Check which Sanity roles the Free plan offers. If there is no role that can edit drafts but cannot publish, choose between moving to Growth and keeping approval by process only, then record that choice.
- [ ] Create the Neon project in `aws-eu-central-1` with `main` and `dev` branches, and wire the pooled and unpooled URLs into the Vercel env scopes.
- [ ] Root `AGENTS.md` should record the decided stack rows above (Neon, Drizzle, Zoho SMTP, webhook refresh plus draft only Live, `src/` layout, environments) and an `## Agent skills` section listing the installed skills (Sanity, Vercel, Neon, GSAP, PostHog) plus an `MCP servers:` line (Neon, PostHog, Zoho Mail, Sanity). Community skills for Drizzle, R3F, Tailwind and Lenis were declined (record them under `Declined:`). `/sync` owns that edit.
- [ ] Connect the chosen MCP servers in your MCP config (for example `claude mcp add --transport http neon https://mcp.neon.tech/mcp`, and the same for PostHog). Set up the Zoho Mail server from Zoho's MCP console. Give the Zoho server only the scopes you need, since it can send mail.

## Rationale

Reasoning, options, and references: see [rationale.md](rationale.md).
