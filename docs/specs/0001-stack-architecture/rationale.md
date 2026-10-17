# 0001. Stack and architecture: rationale

The decision record for [index.md](index.md). `/develop` does not need this file.

## Context

Future Vision needs a bilingual (Arabic RTL, English LTR) company site with a fixed Saudi market version, where every item is managed content. `prd.md` already fixes the main layers: Next.js + TypeScript + Tailwind, Sanity, GSAP + Lenis + React Three Fiber, YouTube with a custom player, Vercel, Cloudflare DNS only, PostHog, and the Sanity MCP server (basis: `prd.md`, Stack section). A bare `create-next-app` scaffold exists on Next.js 16.4.2 with Cache Components turned on.

`prd.md` leaves four points open: where client requests are stored, given that Sanity Free datasets are public; caching and Sanity usage limits; the Vercel plan before launch; and PostHog setup (owned by feature 21). Private lead data in a public dataset would be a data exposure, not a style issue (basis: your `AGENTS.md`, "Lead data stays private").

Forces: a small team in Yemen serving Saudi clients; part of the audience is on weak connections, so pages must be prebuilt and light; content must refresh on publish without a redeploy; costs should stay near zero during the build; the setup must be operable by one person on a bad day.

## Options considered

### Option 1: Single Next.js app, Sanity for content, Neon for private leads (chosen)

The `prd.md` stack as is, plus Neon Postgres (Frankfurt) through Drizzle for leads, a publish webhook for refresh with draft only Live preview, an embedded Studio, and Zoho SMTP for notifications.

**Pros**: leads isolated from the CMS at no cost; public pages free of live connections; one deploy; reuses the existing mail provider.
**Cons**: two data stores to operate; one webhook secret to manage; Neon cold start on the first write after idle; Zoho SMTP is slower and less observable than a transactional API.

### Option 2: All in Sanity (Growth plan, private dataset for leads)

Upgrade Sanity to Growth ($15 per seat each month) and store leads in a private dataset; the team reads leads in Studio. Refresh through a GROQ webhook to `revalidateTag`.

**Pros**: one tool and one dashboard; draft only roles likely available on Growth.
**Cons**: a monthly cost from day one; personal data sits inside the content project, where agent tokens and editors also work; a CMS is a poor fit for an inbox with statuses and partial vision tool answers.

### Option 3: Supabase as the lead store and inbox

Same as Option 1, but Supabase Postgres instead of Neon, using its table editor as a ready inbox.

**Pros**: a usable inbox UI with no code; auth and storage available later.
**Cons**: free projects can be paused after 7 days of low activity, which a low traffic contact form would trigger; backups not downloadable on Free; a larger platform than one table needs.

## Rationale

Option 1 meets the hard rule (leads never in the public dataset) at zero added cost, which Option 2 cannot do without a monthly bill and without mixing personal data into the content project (basis: Sanity pricing, private datasets are Growth only). Option 3's inactivity pause is the deciding flaw for a form that may go days without a submission. A paused database loses leads, the worst outcome for this site (basis: Supabase production guide). Neon only suspends compute and wakes on the next query, and Frankfurt is its nearest region to the audience (basis: Neon regions list).

Relational storage is the right default for leads (they will gain statuses, notes, and vision tool transcripts), and Drizzle keeps those tables typed and their migrations reviewable without Prisma's serverless weight (basis: relational database as the default; ORM for CRUD).

For refresh, next-sanity 13 supports Cache Components natively, and its Live mode can expire cache tags for every visitor with no webhook (basis: next-sanity v13 changelog; Sanity Cache Components guide). That was the first choice. The cross check showed the cost: every public page would hold a live connection, which is extra JS for visitors on weak connections and Sanity API use that grows with traffic. Weak connections are a hard force for this audience. So the final design keeps Live only in draft mode for editors, and refreshes public pages through a signed publish webhook that calls `revalidateTag` by content type (basis: Next.js revalidation docs, `revalidateTag` with `'max'`). One extra secret is a fair price. The engineer chose to embed the Studio and wire Presentation now because every later page then gets preview for free.

On hosting, the recommendation was Vercel Pro from day one, because Vercel's fair use terms restrict Hobby to non commercial personal use, and paid work on a company site is commercial (basis: Vercel fair use guidelines). The engineer chose Hobby until public launch to save cost during the build. That works technically, but it is a conscious terms risk, recorded in Consequences and Follow-up.

For email, Resend was the recommended pick (free tier, HTTP API). The engineer chose Zoho Mail SMTP because the company already runs its mail on Zoho, and SMTP through `nodemailer` is a sound way to send at this volume. The cost is a slower send and a Node runtime requirement, so feature 15 must store each lead before sending its notification.

## Landscape check (2026-10-17)

- Sanity Free: 2 public datasets, 10K documents, 250K API and 1M CDN requests a month. Growth: $15 per seat a month, private datasets.
- next-sanity latest 13.3.4, peer `next ^16`. Version 13 adds Cache Components support (`sanityFetch` with `'use cache'` and `cacheTag`, `<SanityLive>`); recommends Next 16.2+.
- Vercel Hobby: non commercial only; 5K image transformations a month, then it stops. Pro: $20 per developer seat a month.
- Supabase Free: may pause after 7 days of low activity.
- Neon regions include `aws-eu-central-1` (Frankfurt) and `eu-west-2` (London); no Middle East region.
- Not verified: Zoho SMTP limits, Cloudflare Turnstile plan (feature 15), Neon on Vercel Marketplace, Sanity Free plan roles.

## References

**Project sources**:
- `prd.md`, Stack section and open points
- `AGENTS.md`, rules on private lead data, two languages, performance
- `docs/scope/scope.md`, feature 1 and the features this spec defers to (3, 4, 5, 6, 7, 8, 15, 21)
- `node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md` (Cache Components, `cacheTag`, `revalidateTag`)
- Installed skill `sanity-best-practices`

**Practices & standards**:
- Monolith first for a small team
- Relational database as the default store; ORM for CRUD
- Store first, notify second (durable write before side effects)
- Separate personal data from public content

**Links** (web verified 2026-10-17):
- Sanity pricing: https://www.sanity.io/pricing
- Sanity quotas: https://www.sanity.io/docs/help/understanding-quotas
- next-sanity v13 changelog: https://www.sanity.io/docs/changelog/1b810aef-7d2e-4422-bece-dc317bbd2995.md
- Sanity and Next.js Cache Components: https://www.sanity.io/docs/nextjs/cache-components
- next-sanity on npm: https://registry.npmjs.org/next-sanity/latest
- Vercel fair use guidelines: https://vercel.com/docs/limits/fair-use-guidelines
- Vercel pricing: https://vercel.com/pricing
- Supabase going into production: https://supabase.com/docs/guides/platform/going-into-prod
- Neon regions: https://neon.com/docs/introduction/regions
