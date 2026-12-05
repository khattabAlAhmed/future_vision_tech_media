import type { Edition, Locale, Market } from "@/lib/i18n/editions";

import {
  leadReference,
  looksAutomated,
  parseLead,
  type Lead,
  type LeadError,
  type LeadField,
} from "./parse";

// What the contact form shows after a send (spec 0016). Never carries the
// real error: that is logged on the server.
export type LeadState =
  | { status: "idle" }
  | { status: "invalid"; errors: Partial<Record<LeadField, LeadError>> }
  | { status: "sent"; reference: string | null }
  | { status: "failed"; reason: "limit" | "unavailable" };

export const idleLeadState: LeadState = { status: "idle" };

/** At most this many requests per address per hour (AC-4). */
export const hourlyLimit = 5;

export interface LeadContext {
  edition: Edition;
  locale: Locale;
  market: Market;
  /** The page the form sits on, for the team. */
  page: string;
  /** Hour bucketed hash of the address, or null when unknown. */
  ipHash: string | null;
  now: number;
}

export interface LeadMeta extends LeadContext {
  reference: string | null;
}

/** The side effects, injected so the flow is tested without Neon or SMTP. */
export interface LeadDeps {
  countRecent: (ipHash: string, since: Date) => Promise<number>;
  insert: (lead: Lead, context: LeadContext) => Promise<{ id: string }>;
  notify: (lead: Lead, meta: LeadMeta) => Promise<void>;
  markNotified: (id: string) => Promise<void>;
  logError: (message: string, error: unknown) => void;
}

const hourMs = 60 * 60 * 1000;

/**
 * The whole send: validate, hold back spam quietly, rate limit, store, then
 * notify. "Sent" when the request is stored or the team is told; "failed"
 * only when neither worked.
 */
export async function handleLead(
  form: FormData,
  context: LeadContext,
  deps: LeadDeps,
): Promise<LeadState> {
  const parsed = parseLead(form);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors };
  if (looksAutomated(form, context.now)) {
    return { status: "sent", reference: null };
  }

  if (context.ipHash) {
    try {
      const recent = await deps.countRecent(
        context.ipHash,
        new Date(context.now - hourMs),
      );
      if (recent >= hourlyLimit) return { status: "failed", reason: "limit" };
    } catch (error) {
      // The limit is a guard, not a gate: a failed count lets the send on.
      deps.logError("Lead rate limit check failed.", error);
    }
  }

  let id: string | null = null;
  try {
    ({ id } = await deps.insert(parsed.lead, context));
  } catch (error) {
    deps.logError("Storing a lead failed.", error);
  }
  const reference = id ? leadReference(id) : null;

  let notified = false;
  try {
    await deps.notify(parsed.lead, { ...context, reference });
    notified = true;
  } catch (error) {
    deps.logError("Sending the lead notification failed.", error);
  }
  if (id && notified) {
    try {
      await deps.markNotified(id);
    } catch (error) {
      deps.logError("Marking a lead as notified failed.", error);
    }
  }

  if (!id && !notified) return { status: "failed", reason: "unavailable" };
  return { status: "sent", reference };
}
