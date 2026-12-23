# Leads (spec 0016)

The contact form's private data path. Nothing here ever reaches Sanity or analytics.

- `parse.ts`: pure rules: `parseLead`, `looksAutomated` (honeypot `website`, fill time under 3 s from `startedAt`), `leadReference`.
- `handle.ts`: the whole send as one pure flow with injected side effects (`LeadDeps`): validate, hold spam quietly (answers "sent", stores nothing), hourly limit per hashed address, insert, notify, mark notified. A repeat with a known `sendId` skips the limit, gets the first reference, and mails only when no send has (the `notify_started_at` lease). "Sent" when either the insert or the email worked.
- `send-id.ts`: the id that links a repeated send to the first: `nextSend` (browser: same text keeps the id, an edit makes a new one) and `readSendId` (server: a UUID, or null). A send without an id must keep working.
- `form-state.ts`: the state the form shows, plus the visitor's values while the form is still on screen.
- `store.ts` (`server-only`): the real deps: Neon through `getDb()`, Zoho through `getTransport()`, and `hashAddress` (hour bucketed SHA-256; the address itself is never stored).
- `submit.ts`: the `"use server"` action. The edition comes from a hidden field and is checked against the edition list.

The table lives in `src/db/schema.ts`; after a change run `npm run db:generate`, then `npm run db:migrate` by hand against Neon `main` before deploying. The team email text is `src/lib/email/lead-email.ts` (pure, labels in both languages).

Env: `DATABASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `LEAD_NOTIFY_TO` (see `.env.example`). Without them the form answers `failed` and shows WhatsApp and email.
