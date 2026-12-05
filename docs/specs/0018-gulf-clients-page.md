# 0018. Working with Gulf clients page

**Date**: 2026-12-05
**Status**: Built (verify pending)
**Authorized by**: decided by the agent while the owner asked it to keep building without stopping ("don't ask, just build"). Every decision below is open to the owner's revision.

## Summary

`/gulf-clients` in all four editions answers a Gulf client's worries before they ask: contracts, payment, meeting hours, reply time and remote work. Its text comes from a "Gulf clients" group in site settings. It is in the header on the Saudi version, in the footer everywhere, and invited from the Saudi home.

## Decision

- **Content**: `siteSettings.gulf`: `intro` (`localeText`, the lead) and `topics[]` (`gulfTopic`: `topic` one of contract, payment, meetings, replyTime, remote; `title` `localeString`; `text` `localeText`), at most one per topic, in dashboard order. The page exists while the intro is filled in both languages and at least one topic is complete (`requires: "gulf"`, the same rule as About): otherwise a 404 and no nav link.
- **Never a price**: the payment topic's description tells editors to describe how payment works (stages, currency, transfer), never an amount.
- **Page**: a type led hero (eyebrow "For Gulf clients", the title, the intro), the topics as a ruled list with a Phosphor icon per topic (contract: FileText, payment: Bank, meetings: CalendarCheck, reply time: ChatCircleText, remote: GlobeHemisphereEast), then the quote block (WhatsApp with the Saudi number on `/sa`). The topics have no scroll reveal: they start near the fold.
- **Nav**: item `gulf` (group company, placement both) with `headerMarkets: ["sa"]`: in the header only on the Saudi version, in the footer on all editions.
- **Saudi home**: a band before the quote block: the intro and a link to the page, on the Saudi version only, when the page exists.
- **Structured data**: `WebPage` about the organization, plus the breadcrumb.

## Acceptance criteria

- **AC-1**: `/gulf-clients` shows the intro and every complete topic in dashboard order, in all four editions, in the HTML without JavaScript.
- **AC-2**: The header links to it on `/sa` and `/sa-en` only; the footer links to it on all editions.
- **AC-3**: The Saudi home invites to the page; the Yemen homes do not.
- **AC-4**: With no intro, the page is a 404, left out of the sitemap and llms.txt, and has no nav link.
- **AC-5**: No price on the page; axe finds no WCAG A or AA violation in both directions and both themes.

## Code area

`src/sanity/schemaTypes/documents/site-settings.ts`, `src/sanity/lib/queries.ts`, `src/components/gulf/`, `src/app/(site)/[edition]/(pages)/gulf-clients/`, `src/lib/nav/`, `src/lib/seo/routes.ts`, `seed/`, `e2e/gulf-clients.spec.ts`.
