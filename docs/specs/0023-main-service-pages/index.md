# 0023. Main service pages

**Date**: 2026-12-25
**Status**: In Progress

## Summary

The eight main services each get a page of their own. Every page is built around one small working example of the service, so the visitor tries the thing before reading about it. All other services share one page that fills itself from the dashboard. The address of a service stays the same, and an editor picks the page from the dashboard.

This file holds the rules every main page shares. Each page has a part of its own.

## Structure

- [0023.1 Web development](0001-web-development.md): the page takes itself apart, with the "Why us" section. Approved by the owner on 2026-12-25.
- [0023.2 Online stores](0002-online-stores.md): buy something, and see both sides of the counter. Approved by the owner on 2026-12-26.
- [0023.3 Mobile apps](0003-mobile-apps.md): a phone that keeps working without the internet. Approved by the owner on 2026-12-26.
- [0023.4 AI agents](0004-ai-agents.md): a lamp over a desk of papers shows where each answer comes from. Approved by the owner on 2026-12-26.
- [0023.5 Custom systems](0005-custom-systems.md): a machine the visitor assembles. Approved by the owner on 2026-12-26.
- [0023.6 Brand identity](0006-brand-identity.md): a coloured window lights a whole identity. Approved by the owner on 2026-12-27.
- [0023.7 Photography and video production](0007-video-production.md): the visitor directs one shot. Approved by the owner on 2026-12-27.
- [0023.8 Social media management](0008-social-media.md): a month in one building. Approved by the owner on 2026-12-28.
- [0023.9 The shared service page](0009-shared-service.md): the work takes shape, stage by stage, for every other service. Approved by the owner on 2026-12-31.

## Rationale

See [rationale.md](rationale.md).

## Requirements

- **AC-1 One address, two kinds of page.** `/services/<slug>` serves the shared page or a main page. The address, the metadata, the redirects and the sitemap entry work the same for both.
- **AC-2 The editor chooses.** The service has a "Page" choice in the dashboard: the shared page (empty) or one of the main pages that exist in the code, listed only for its own side. Changing it refreshes the page after publishing, with no deploy. An unknown value shows the shared page.
- **AC-3 The answer first.** The `h1` is the plain name of the service. The summary under it answers what we do, for whom, and what the client receives. Both are the first text in the HTML.
- **AC-4 Readable by everyone.** With JavaScript off every word is there and nothing is hidden behind a control. Text is never inside a picture. Headings run in order, and each working example has a text that says the same thing.
- **AC-5 Data that matches the page.** Structured data has the service, the page with its last change date, the path Home, side, service, and the questions when the page shows them. It holds nothing the page does not show. No price, offer, rating or review.
- **AC-6 `llms.txt` says more.** Under each service: what the client receives and what affects the cost, taken from the same dashboard fields.
- **AC-7 Honesty.** No price, no promise of a ranking or of a place in an AI answer, no uptime or speed claim except a number measured in the visitor's own browser. An invented example says it is invented. Nothing suggests an office in Saudi Arabia.
- **AC-8 Speed.** Code for a main page is its own chunk and never loads on another page. No package is added. The largest paint is text or a picture that is in the HTML. Layout shift stays under 0.05.
- **AC-9 Motion.** The page reads the site's motion level and never detects a device itself. At `still` a control changes the page at once, with no movement. Nothing plays by itself except one short entrance.

## Decision

**Chosen option**: one route, one field that picks the page, and shared optional answers on every service.

**Implementation skills**: `sanity-best-practices` (`.agents/skills/sanity-best-practices/`) · `vercel-react-best-practices` (`.agents/skills/vercel-react-best-practices/`) · `seo-aeo-best-practices` (`.agents/skills/seo-aeo-best-practices/`) · `vitest` (`.agents/skills/vitest/`)

## Shared design

**Names of the pages**: `src/lib/services/page-names.ts`, a list of `{ value, title, side }`, shared by the schema and the site. It starts with `web-development`. A page is added to the list only when its code is finished.

**New fields on `service`**, all optional and all in both languages:

| Field | Shape | Limits |
|---|---|---|
| `page` | text from the list above | empty means the shared page |
| `steps` | list of title and text | up to 8; empty uses the side's own steps |
| `costFactors` | list of short texts | up to 8, 100 letters |
| `needs` | list of short texts, what we need from the client | up to 8, 100 letters |
| `comparison` | `intro`, `other`, `ours`, and rows of `label`, `other`, `ours` | 3 to 8 rows |

`steps`, `costFactors`, `needs` and `comparison` show for every service since [0023.9](0009-shared-service.md). `body`, `specs` and `coverImage` are hidden when `page` is set, because main pages do not show them, and are optional on the shared page.

**Where words live**: what an editor would change comes from the dashboard: name, summary, deliverables, steps, cost, needs, comparison, questions. Words that belong to a control or an example live in a typed words file beside the page, one record for both languages, so a missing word fails `npm run typecheck`. They reach client code as props.

**Which page renders**: `ServiceBody` looks up `page` in `src/components/services/main-pages.ts`; no match gives the shared page. The published side and page are read outside `DraftSwap`, as the side is today.

**What the pages share in code**: `src/components/services/shared/` holds the base styles, the sections every page ends with (comparison, receive, cost and needs, related work, questions, quote, other services) and the helpers of their tests. A page passes its own part where it differs, such as its steps, and keeps everything else of its own in its own folder.

**Empty parts**: a section with no content is left out, heading included. The page still works with only a title and a summary.

**Value sourcing**:

| Value | Source |
|---|---|
| Path data | Home from `dictionary.seo.home`, the side from `ui.shell.door.<side>.name` at `/built` or `/seen`, then the service |
| Last change date | the service's `_updatedAt` |
| `llms.txt` facts | `deliverables[].title` and `costFactors[]` of every service that has them |
| Questions | published `faq` documents linked to the service, filtered by market, as today |

## Build plan

1. The fields, the page list, the queries, the types and the lookup, with tests: **AC-1**, **AC-2**
2. The path, page and `llms.txt` data, with tests: **AC-5**, **AC-6**
3. Each page by its own part: **AC-3**, **AC-4**, **AC-7**, **AC-8**, **AC-9**
4. The shared page shows `steps`, `costFactors`, `needs` and `comparison`, and the fields open for every service: [0023.9](0009-shared-service.md)

## Consequences

**Good**: visitors and search engines get a real answer and a real example for each main service. Editors keep control of the text. New services need no code.

**Costs**: eight pages to design and look after. Example words need a developer to change. Eight sets of fields show only when they apply, so the service form is longer.

## Follow-up

- The team confirms, before launch, each promise the pages make to clients (listed in each part).
- A share picture per main page. Until then the side's picture or the one set in the dashboard is used.
