import "server-only";

import { createHash } from "node:crypto";

import { and, count, eq, gte, isNull, lt, or, sql } from "drizzle-orm";

import { getDb } from "@/db/client";
import { leads } from "@/db/schema";
import { leadEmail } from "@/lib/email/lead-email";
import { getTransport } from "@/lib/email/transport";

import type { LeadDeps } from "./handle";

// The real side effects behind `handleLead` (spec 0016): Neon through
// Drizzle and Zoho SMTP. Node runtime only.

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}. See .env.example.`);
  }
  return value;
}

/**
 * The visitor's address as an hour bucketed SHA-256, so the rate limit
 * works without ever storing the address itself.
 */
export function hashAddress(
  address: string | null,
  now: number,
): string | null {
  if (!address) return null;
  const hour = Math.floor(now / 3_600_000);
  return createHash("sha256").update(`${address}|${hour}`).digest("hex");
}

async function findBySendId(sendId: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ id: leads.id })
    .from(leads)
    .where(eq(leads.sendId, sendId))
    .limit(1);
  return row?.id ?? null;
}

export const leadDeps: LeadDeps = {
  async countRecent(ipHash, since) {
    const [row] = await getDb()
      .select({ value: count() })
      .from(leads)
      .where(and(eq(leads.ipHash, ipHash), gte(leads.createdAt, since)));
    return row?.value ?? 0;
  },
  async isStored(sendId) {
    return (await findBySendId(sendId)) !== null;
  },
  async insert(lead, context, sendId) {
    const [row] = await getDb()
      .insert(leads)
      .values({
        ...lead,
        edition: context.edition,
        locale: context.locale,
        market: context.market,
        page: context.page.slice(0, 200),
        ipHash: context.ipHash,
        sendId,
        notifyStartedAt: sql`now()`,
      })
      .onConflictDoNothing({ target: leads.sendId })
      .returning({ id: leads.id });
    if (row) return { id: row.id, created: true };
    // The conflict waits for a send still storing the same id, so its row
    // is there to read by now.
    const id = sendId ? await findBySendId(sendId) : null;
    if (!id) throw new Error("The lead insert returned no row.");
    return { id, created: false };
  },
  // One statement, so of two repeats at the same moment only one wins. A
  // lease left by a server that stopped midway ends after 2 minutes.
  async claimNotify(id) {
    const rows = await getDb()
      .update(leads)
      .set({ notifyStartedAt: sql`now()` })
      .where(
        and(
          eq(leads.id, id),
          isNull(leads.notifiedAt),
          or(
            isNull(leads.notifyStartedAt),
            lt(leads.notifyStartedAt, sql`now() - interval '2 minutes'`),
          ),
        ),
      )
      .returning({ id: leads.id });
    return rows.length > 0;
  },
  async releaseNotify(id) {
    await getDb()
      .update(leads)
      .set({ notifyStartedAt: null })
      .where(eq(leads.id, id));
  },
  async notify(lead, meta) {
    const { subject, text } = leadEmail(lead, meta);
    await getTransport().sendMail({
      from: requireEnv("SMTP_FROM"),
      to: requireEnv("LEAD_NOTIFY_TO"),
      ...(lead.email ? { replyTo: lead.email } : {}),
      subject,
      text,
    });
  },
  async markNotified(id) {
    await getDb()
      .update(leads)
      .set({ notifiedAt: new Date() })
      .where(eq(leads.id, id));
  },
  logError(message, error) {
    console.error(message, error);
  },
};
