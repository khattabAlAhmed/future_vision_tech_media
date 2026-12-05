# 0016. Contact form and lead inbox

**Date**: 2026-12-05
**Status**: Built (verify and review pending)
**Tier**: GA (personal data)
**Authorized by**: decided by the agent while the owner asked it to keep building without stopping ("don't ask, just build"). Every decision below is open to the owner's revision.

## Summary

`/contact` in all four editions: WhatsApp and email first (real links from site settings), then a short form. A request is validated on the server, stored in Neon Postgres (never in Sanity), and the team is emailed through Zoho SMTP. The visitor sees a confirmation in their language. Spam is held back without a CAPTCHA. The form works without JavaScript.

## Context

Spec 0001 fixed the stores: leads go to Neon (Frankfurt) through Drizzle `neon-http`, mail goes through Zoho SMTP with `nodemailer`, both on the Node runtime, both reading their env vars on first call (`getDb()`, `getTransport()`). The header CTA already points at a nav item with id `contact` when one exists, else WhatsApp (spec 0009).

## Decision

- **Page**: a type led hero, then two direct channels (WhatsApp, email; each shown only when set, the Saudi number on `/sa`), then the form. Nav item `contact` (footer, company group), which turns the header CTA into a link to this page.
- **Fields**: name (required, 2 to 80), email and phone (at least one; email checked for shape, phone as international digits), company (optional, up to 120), interest (tech, media, both, not sure; required), message (required, 20 to 2000), consent to be contacted about this request (required). Labels, hints and errors from the dictionaries, errors per field, focus moves to the first invalid field.
- **Server action** `submitLead(previous, formData)` returns `{ status: "idle" } | { status: "invalid", errors } | { status: "sent", reference } | { status: "failed" }`. Parsing is a pure function (`parseLead`). The edition comes from a hidden field checked against the edition list, never trusted for anything else.
- **Spam, held back quietly**: a honeypot field (`website`, hidden from people and assistive tech) and a minimum fill time (3 s from the first focus in the form, stamped by the page script; absent without JavaScript, where the honeypot and the rate limit still apply) answer as if sent and store nothing. At most 5 requests per hour per address: the address is never stored, only an hour bucketed SHA-256 of it; the 6th answers `failed` with the direct channels shown.
- **Storage**: table `leads` (id, created_at, edition, locale, market, name, email, phone, company, interest, message, page, ip_hash, status `new`, notified_at). The team email is sent after the insert, with the visitor's email as reply-to when given; `notified_at` is set when it succeeds. If the insert fails but the email goes out, the visitor still sees "sent"; if both fail, `failed`, and the page offers WhatsApp and email. Real errors are logged on the server only.
- **Reference**: the first 8 characters of the lead id, shown in the confirmation and the team email.
- **No JavaScript**: the interest is a group of native radios and the consent a native checkbox, so the form sends before hydration; the visitor's values come back with an invalid or failed state (`ContactFormState.values`) and are never stored.
- **Privacy**: the consent line links to the privacy page once feature 20 exists; until then it states the purpose in plain words. Nothing about the lead reaches analytics or Sanity.

## Acceptance criteria

- **AC-1**: `/contact` exists in all four editions with real WhatsApp and email links (Saudi number on `/sa`), and the header CTA points to it.
- **AC-2**: Submitting empty or invalid values shows a message per field in the page language and keeps the entered values; nothing is stored.
- **AC-3**: A valid request is stored in `leads` and the team is emailed; the visitor sees a confirmation with a reference, in their language, with and without JavaScript.
- **AC-4**: The honeypot or a fill time under 3 s answers as sent and stores nothing; a 6th request from one address within the hour is refused with the direct channels shown.
- **AC-5**: With the database and mail both unavailable, the visitor sees a clear failure message with WhatsApp and email, never a stack trace.
- **AC-6**: No lead data in Sanity, in the page HTML of other visitors, or in client logs.
- **AC-7**: axe finds no WCAG A or AA violation in both directions and both themes, including the error and confirmation states.

## Code area

`src/db/schema.ts`, `drizzle/`, `src/lib/leads/`, `src/lib/email/`, `src/components/contact/`, `src/app/(site)/[edition]/(pages)/contact/`, `src/lib/nav/items.ts`, `src/lib/seo/routes.ts`, `e2e/contact.spec.ts`.
