import "server-only";

import { createHash } from "node:crypto";

import { and, count, eq, gte } from "drizzle-orm";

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

export const leadDeps: LeadDeps = {
  async countRecent(ipHash, since) {
    const [row] = await getDb()
      .select({ value: count() })
      .from(leads)
      .where(and(eq(leads.ipHash, ipHash), gte(leads.createdAt, since)));
    return row?.value ?? 0;
  },
  async insert(lead, context) {
    const [row] = await getDb()
      .insert(leads)
      .values({
        ...lead,
        edition: context.edition,
        locale: context.locale,
        market: context.market,
        page: context.page.slice(0, 200),
        ipHash: context.ipHash,
      })
      .returning({ id: leads.id });
    if (!row) throw new Error("The lead insert returned no row.");
    return row;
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
