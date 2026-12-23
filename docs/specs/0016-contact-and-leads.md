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
- **Storage**: table `leads` (id, created_at, edition, locale, market, name, email, phone, company, interest, message, page, ip_hash, status `new`, notified_at, and since the amendment below send_id and notify_started_at). The team email is sent after the insert, with the visitor's email as reply-to when given; `notified_at` is set when it succeeds. If the insert fails but the email goes out, the visitor still sees "sent"; if both fail, `failed`, and the page offers WhatsApp and email. Real errors are logged on the server only.
- **Reference**: the first 8 characters of the lead id, shown in the confirmation and the team email.
- **No JavaScript**: the interest is a group of native radios and the consent a native checkbox, so the form sends before hydration; the visitor's values come back with an invalid or failed state (`ContactFormState.values`) and are never stored.
- **Privacy**: the consent line links to the privacy page once feature 20 exists; until then it states the purpose in plain words. Nothing about the lead reaches analytics or Sanity.

## Amendment: one request, sent again (2026-12-24)

**Authorized by**: decided by the agent on a brief from the session that found the bug. Open to the owner's revision, like the rest of this spec.

**The problem.** The server can store a request and mail the team, and then the reply is lost on the way back. The form shows `failed` and keeps the text, so the visitor sends again. Nothing linked the two sends, so the team got two leads and two emails.

**Decision.**

- **Send id**: the browser makes a random UUID when it sends (`crypto.randomUUID()`, there on https and localhost) and adds it to that send as `sendId`. A send with the same fields as the last one keeps its id. Any changed field makes a new id, so an edit is never dropped as a repeat of the old text. A finished request ends with a fresh page of the form, which starts with no id. The id lives in the page's memory only.
- **No id is fine**: a send without JavaScript or before hydration has no id. A missing, malformed or oversized id is read as none, never as an error, and the request is stored as before.
- **Storage**: `leads.send_id` is a nullable `uuid` with a unique index. The insert does nothing on a conflict, then reads the row that is already there. Two sends at the same moment therefore end with one row and the same reference.
- **One email**: `leads.notify_started_at` is a short lease on the team email. The send that stores the row takes the lease in the same insert. A repeat may mail only when `notified_at` is empty and the lease is free or older than 2 minutes, checked and taken in one `UPDATE`. A failed email gives the lease back at once, so the next repeat can mail.
- **Rate limit**: the limit counts stored rows, so a repeat adds nothing to it. When the count is at the limit, the send is refused only if no row has its id. Without that check, a repeat of the 5th request would be refused even though it was stored.

**Options considered.** Matching repeats by content (same person and message within some minutes) needs no id, but it guesses, and it would drop a real second request. Setting `notified_at` before mailing would save a column, but a server that stops midway would leave a lead marked as mailed when nobody was told. Updating the stored row when a visitor edits after a drop would keep one row, but the team may already hold the first email with other details; a second request is clearer.

**What stays possible.** Two emails for one request when the mail server took the message and the server then stopped, or could not record it, and the visitor sends again after the lease ends. Also when the first send mailed the team but could not store the row: there is nothing to match, so the repeat is stored and mailed. In both cases the team hears twice rather than never. While a lease is held, a repeat answers `sent` without mailing: the request is stored, and the send that holds the lease is mailing it. If that send stopped midway and nobody sends again after the 2 minutes, the lead waits in the table with an empty `notified_at`.

**Deploy order.** The columns are nullable and additive, so the old code runs on the new table, but the new code cannot store a lead in the old table. Run the migration first, then deploy.

## Acceptance criteria

- **AC-1**: `/contact` exists in all four editions with real WhatsApp and email links (Saudi number on `/sa`), and the header CTA points to it.
- **AC-2**: Submitting empty or invalid values shows a message per field in the page language and keeps the entered values; nothing is stored.
- **AC-3**: A valid request is stored in `leads` and the team is emailed; the visitor sees a confirmation with a reference, in their language, with and without JavaScript.
- **AC-4**: The honeypot or a fill time under 3 s answers as sent and stores nothing; a 6th request from one address within the hour is refused with the direct channels shown.
- **AC-5**: With the database and mail both unavailable, the visitor sees a clear failure message with WhatsApp and email, never a stack trace.
- **AC-6**: No lead data in Sanity, in the page HTML of other visitors, or in client logs.
- **AC-7**: axe finds no WCAG A or AA violation in both directions and both themes, including the error and confirmation states.
- **AC-8**: Sending the same request again after a lost reply stores no second lead and sends no second email, and answers with the first reference. This also holds when both sends arrive at the same moment.
- **AC-9**: If the lead was stored and its email failed, sending it again mails the team once.
- **AC-10**: A send with no id, or with an invalid or oversized one, is stored and mailed as before.
- **AC-11**: Sending a stored request again is never refused by the hourly limit and never counts toward it.
- **AC-12**: Changing any field after a failed send makes the next send a new request.

## Code area

`src/db/schema.ts`, `drizzle/`, `src/lib/leads/`, `src/lib/email/`, `src/components/contact/`, `src/app/(site)/[edition]/(pages)/contact/`, `src/lib/nav/items.ts`, `src/lib/seo/routes.ts`, `e2e/contact.spec.ts`.
