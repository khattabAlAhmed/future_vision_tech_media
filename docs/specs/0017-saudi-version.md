# 0017. Saudi market version

**Date**: 2026-12-05
**Status**: Built (verify pending)
**Authorized by**: decided by the agent while the owner asked it to keep building without stopping ("don't ask, just build"). Every decision below is open to the owner's revision.

## Summary

The fixed Saudi version (`/sa`, `/sa-en`) already exists as an edition with its own number, headline override, market filtered services and testimonials, and Saudi work first. This feature adds the one thing still missing from the plan: the "Yemeni talent, Gulf standards" line, entered once in the dashboard, shown on the Saudi version only. It also makes the Saudi rules explicit and tested in one place.

## Decision

- **Tagline**: `siteSettings.sa.tagline` (`localeString`, both languages or neither). On the Saudi version it shows above the home headline (as the hero eyebrow) and under the brand in the footer. On the Yemen editions, and when empty, it is absent.
- **What already holds, kept and tested**: the Saudi number on every WhatsApp and phone link (header CTA target, footer, contact page); the headline and supporting line overrides; services and testimonials filtered by market; every case study reachable on both versions, Saudi and Gulf work first (`marketOrder`); the footer address stays Yemen.
- **Honesty**: the tagline field's description tells editors it must not name a Saudi office or registration. No Saudi address, no Saudi company number anywhere.

## Acceptance criteria

- **AC-1**: With a tagline set, `/sa` and `/sa-en` show it in the home hero and in the footer, in their language; `/ar` and `/en` never show it.
- **AC-2**: On the Saudi version every WhatsApp link uses the Saudi number; the footer address is Yemen.
- **AC-3**: The Saudi work listing puts Saudi market work first and still lists every visible case study.

## Code area

`src/sanity/schemaTypes/documents/site-settings.ts`, `src/sanity/lib/queries.ts`, `src/components/home/`, `src/components/shell/site-footer.tsx`, `seed/`, `e2e/saudi-version.spec.ts`.
