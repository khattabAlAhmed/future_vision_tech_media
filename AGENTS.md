<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Future Vision | Tech & Media

The new bilingual company site for Future Vision (فيوتشر فيجن), a tech and media studio for companies and organizations in Yemen and the Gulf (Saudi Arabia first). Message: "نصنع ما يُبنى… وما يُرى / Built to work. Made to be seen." The site has two main doors: **Built** (ما يُبنى, tech services) and **Seen** (ما يُرى, media services).

## Where things live

- `prd.md`: the product plan (in Arabic). The source of truth for what the site is and why.
- `docs/scope/scope.md`: the ordered feature plan and status of every feature. Owned by `/scope`.
- `docs/specs/`: one spec per decided feature. Owned by `/architect`.
- `src/`: the Next.js app, laid out as in spec 0001 (`src/sanity/AGENTS.md` covers content reads).

## Workflow

- **Build approach:** Tracer Bullet. Build each feature end to end (managed content, page, both languages, SEO, speed) and working before starting the next.
- **Workflow tier:** Beta by default (after `/develop`, run `/check verify` then `/test`). Features tagged `· GA` in the scope (contact and leads, vision tool, AI agent) also get `/check review` and `/document`.
- Walk the scope in order. A feature tagged `needs a decision` goes through `/architect` first.

## Stack (decided in [spec 0001](docs/specs/0001-stack-architecture/index.md))

Next.js + TypeScript + Tailwind, Sanity for content, GSAP + Lenis + React Three Fiber for motion and 3D, YouTube with a custom player for full videos, Vercel hosting, Cloudflare for DNS only (no proxy in front of Vercel), PostHog for analytics, Sanity MCP server for agent drafted content (publishing needs human approval).

- **Runtime:** Node 22, npm. Next.js 16.5 App Router with `cacheComponents`, one monolith: site, embedded Studio at `/studio`, and route handlers.
- **Content refresh:** pages are cached by Sanity `_type` tags; a signed publish webhook (`/api/revalidate`) refreshes them. Live updates run only in draft mode for editors.
- **Private data:** leads go to Neon Postgres (Frankfurt) through Drizzle ORM (`neon-http`), never to Sanity.
- **Email:** Zoho Mail SMTP through `nodemailer`, Node runtime only.
- **Hosting:** Vercel functions in `fra1`. Local and Preview use the Sanity `development` dataset and Neon `dev` branch; Production uses `production` and `main`.

## Commands

```bash
npm install            # Node 22 (.nvmrc); never --force or --legacy-peer-deps
npm run dev            # local dev: Sanity `development` dataset, Neon `dev` branch
npm run build
npm run lint
npm run format         # Prettier write (format:check only reports)
npm run typecheck      # next typegen, then tsc --noEmit
npm run typegen        # after any Sanity schema or query change
npm test               # Vitest, unit and integration
npm run test:e2e       # Playwright against the dev server, mobile and desktop
npm run test:e2e:prod  # Playwright against a production build (port 3100)
npm run test:e2e:live  # only the @live checks that reach real third party services
npm run seed           # replace the Sanity `development` dataset with seed/seed.ndjson
npm run db:generate    # Drizzle migration from src/db/schema.ts
npm run db:migrate     # run by hand against Neon `main` before deploying code that needs it
```

## Code conventions

- **Style: functional.** Pure functions by default, no shared mutable state, side effects (Sanity, Neon, email, cookies) kept at the edges: server components, server actions, route handlers. Prefer plain functions over classes. Module level `let` only for lazily created clients (`getDb()`, `getTransport()`).
- **Types:** `strict` plus `noUncheckedIndexedAccess`. No `any`; narrow unknown input at the boundary.
- **Layout:** the `src/` layout in spec 0001, with the `[edition]` root segment from spec 0003 (`app/(site)/[edition]`, `app/(studio)`, `app/api`, `proxy.ts`, `sanity/`, `db/`, `lib/`, `components/`). Import with the `@/*` alias.
- **Direction:** `npm run lint` rejects physical left or right Tailwind classes in `.tsx` (`eslint.config.mjs`); use `ms`, `me`, `ps`, `pe`, `start`, `end`.
- **Errors:** server actions and route handlers return a typed result (for example `{ ok: true, data } | { ok: false, error }`) or a proper HTTP status. Log the real error on the server, never show it to the visitor.
- **Env:** server only modules (`src/db/`, `src/lib/email/`) read their env vars on first call, not at import, and throw `Missing environment variable: X. See .env.example.` Anything that writes to Neon or sends mail runs on the Node runtime, never Edge.
- **Request time values** (`draftMode()`, cookies) are read outside cached scopes, in a small component under `<Suspense>`, and passed in.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).

## Tooling

Chosen and installed in feature 2.

- **Lint:** ESLint 9 flat config with `eslint-config-next` (core web vitals + typescript). Installed.
- **Format:** Prettier with `prettier-plugin-tailwindcss`, plus `eslint-config-prettier` so the two never fight. Markdown is not formatted (`.prettierignore`). Line endings are LF everywhere (`.gitattributes`).
- **Pre commit:** Husky + lint-staged: ESLint and Prettier on staged files, then `npm run typecheck`.
- **Tests:** Vitest for unit and integration, Playwright for end to end on real pages in both languages (RTL and LTR) with axe accessibility checks. Config in `vitest.config.mts`, `playwright.config.ts` and `playwright.prod.config.ts`; browser tests live in `e2e/`.
- **CI:** GitHub Actions on push and PR: lint, format check, typecheck, test. Vercel still builds the preview.

## Git

- integration: on
- branch prefix: feat/
- commit: per-milestone

## Agent skills

- [sanity-best-practices](.agents/skills/sanity-best-practices/): `sanity-io/agent-toolkit`, Sanity schemas, GROQ, TypeGen, Visual Editing (more Sanity skills listed in `src/sanity/AGENTS.md`)
- [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/): `vercel-labs/agent-skills`, React and Next.js performance
- [deploy-to-vercel](.agents/skills/deploy-to-vercel/): `vercel-labs/agent-skills`, deploys and previews
- [neon-postgres](.agents/skills/neon-postgres/): `neondatabase/agent-skills`, Neon connections and migrations (feature 15)
- [neon-postgres-branches](.agents/skills/neon-postgres-branches/): `neondatabase/agent-skills`, the `main` and `dev` branches
- [gsap-core](.agents/skills/gsap-core/), [gsap-scrolltrigger](.agents/skills/gsap-scrolltrigger/), [gsap-react](.agents/skills/gsap-react/), [gsap-performance](.agents/skills/gsap-performance/): `greensock/gsap-skills`, motion (feature 6)
- [seo-aeo-best-practices](.agents/skills/seo-aeo-best-practices/): `sanity-io/agent-toolkit`, metadata, hreflang, JSON-LD, llms.txt (feature 7)
- [posthog-instrumentation](.agents/skills/posthog-instrumentation/): `posthog/posthog-for-claude`, analytics (feature 21)
- [vitest](.agents/skills/vitest/): `antfu/skills`, Vitest usage and conventions
- [playwright-best-practices](.agents/skills/playwright-best-practices/): `currents-dev/playwright-best-practices-skill`, writing Playwright tests, axe accessibility checks
- [playwright-cli](.agents/skills/playwright-cli/): `microsoft/playwright-cli`, driving a browser and running Playwright tests
- [webapp-testing](.agents/skills/webapp-testing/): `anthropics/skills`, testing the local app with Playwright (screenshots, logs)

Declined: community skills for Drizzle, React Three Fiber, Tailwind, Lenis
MCP servers: Sanity (recommended), Neon (recommended), PostHog (recommended), Zoho Mail (recommended), Playwright `@playwright/mcp` (recommended)

## Context files

- [src/sanity/AGENTS.md](src/sanity/AGENTS.md) (Sanity reads, tags and cache, TypeGen, Studio config)
- [src/lib/i18n/AGENTS.md](src/lib/i18n/AGENTS.md): editions, paths, switches, the proxy and server rendered 404s
- [src/lib/motion/AGENTS.md](src/lib/motion/AGENTS.md): motion levels, the head script, tokens and the lazy GSAP and Lenis layer
- [src/lib/seo/AGENTS.md](src/lib/seo/AGENTS.md): page metadata, structured data, the route registry, sitemap, robots, `llms.txt` and redirects
- [src/lib/media/AGENTS.md](src/lib/media/AGENTS.md): Sanity images and the CDN loader, the hero clip, and the custom YouTube player
- [src/lib/leads/AGENTS.md](src/lib/leads/AGENTS.md): the contact form's private data path (parse, flow, Neon store, team email, server action)
- [src/components/services/AGENTS.md](src/components/services/AGENTS.md): the main service pages (one door for styles and client code, words, weight, how to add a page)
- Design system: build all UI to `design.md` (art direction and the maximalist product bar); token values live in CSS.

## Rules every change must keep

- **Two languages:** Arabic (RTL) at `/ar`, English (LTR) at `/en`. Use logical CSS properties (start/end, never left/right) so one codebase serves both directions. Switching language stays on the same page. Never ship untranslated text.
- **Markets:** a fixed `/sa` route for Saudi Arabia beside any automatic personalization. Never force a redirect by location. Every content item has a market setting: Yemen, Saudi Arabia, or all.
- **Everything is managed content:** services, work, testimonials, bundles, sectors, team, posts and site settings come from the CMS, with show or hide, ordering and "show on home". Shared numbers (projects, years, clients) are entered once and read everywhere; never hardcode them.
- **Lead data stays private:** contact and vision tool requests never go into the public content dataset.
- **SEO and AI readability:** per page title, description and share image from the CMS; auto updating `sitemap.xml`; hreflang across languages and markets; structured data (organization, services, work, articles, FAQ); generated `llms.txt`; main page text present in the HTML without JavaScript.
- **Performance:** mobile Core Web Vitals in "good". Pages are prebuilt and refresh when content changes. Detect slow connections and weak devices and serve a light version (static images instead of 3D). Respect reduced motion.
- **Accessibility:** WCAG 2.2 AA.
- **Honesty:** no fake client logos, no prices anywhere ("request a quote" only), no numbers that differ between pages or languages, no empty pages, no contact links pointing to `#`, nothing that hints at a Saudi office or registration that does not exist. The Yemeni identity is shown as a strength, never hidden.
- **AI features:** the vision tool and site agent never state a price or make promises, stay on topic, and tell the visitor the chat is processed by AI.

## Brand

- Name forms: full "فيوتشر فيجن للخدمات التقنية والإعلامية / Future Vision for Tech & Media Services"; short "فيوتشر فيجن | تقنية وإعلام / Future Vision | Tech & Media". Keep the form consistent everywhere.
- Colors: deep teal `#1F5C5A`, turquoise `#5EC6D0`, accent amber `#F2A541` or coral `#FF7A59` (not decided yet, use sparingly for buttons and the media side), dark background `#0E1F21`, light background `#F5F3EF`.
- Feel: luxurious, bold, technical. References: Active Theory (hero), Monks (structure), Locomotive (motion), Pentagram (work page).

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
