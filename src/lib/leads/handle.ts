import type { Edition, Locale, Market } from "@/lib/i18n/editions";

import {
  leadReference,
  looksAutomated,
  parseLead,
  type Lead,
  type LeadError,
  type LeadField,
} from "./parse";
import { readSendId } from "./send-id";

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
  /** Whether a request with this send id is stored already. */
  isStored: (sendId: string) => Promise<boolean>;
  /**
   * Stores the request and takes its email lease. With a send id that is
   * stored already, changes nothing and answers with that row.
   */
  insert: (
    lead: Lead,
    context: LeadContext,
    sendId: string | null,
  ) => Promise<{ id: string; created: boolean }>;
  /** Takes the email lease; false when mailed already or being mailed now. */
  claimNotify: (id: string) => Promise<boolean>;
  /** Gives the lease back after a failed email, so a repeat can mail. */
  releaseNotify: (id: string) => Promise<void>;
  notify: (lead: Lead, meta: LeadMeta) => Promise<void>;
  markNotified: (id: string) => Promise<void>;
  logError: (message: string, error: unknown) => void;
}

const hourMs = 60 * 60 * 1000;

/** Whether a send over the limit repeats a stored request (AC-11). */
async function isRepeat(
  sendId: string | null,
  deps: LeadDeps,
): Promise<boolean> {
  if (!sendId) return false;
  try {
    return await deps.isStored(sendId);
  } catch (error) {
    deps.logError("Looking up a repeated lead failed.", error);
    return false;
  }
}

/** Whether a repeat should mail the team: only when no send has (AC-9). */
async function claimRepeat(id: string, deps: LeadDeps): Promise<boolean> {
  try {
    return await deps.claimNotify(id);
  } catch (error) {
    // Better told twice than never.
    deps.logError("Checking a repeated lead's email failed.", error);
    return true;
  }
}

/**
 * The whole send: validate, hold back spam quietly, rate limit, store, then
 * notify. "Sent" when the request is stored or the team is told; "failed"
 * only when neither worked. A repeat of a stored request (the same send id)
 * gets the first answer again, and mails only when no send has yet.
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

  const sendId = readSendId(form);
  if (context.ipHash) {
    let recent = 0;
    try {
      recent = await deps.countRecent(
        context.ipHash,
        new Date(context.now - hourMs),
      );
    } catch (error) {
      // The limit is a guard, not a gate: a failed count lets the send on.
      deps.logError("Lead rate limit check failed.", error);
    }
    // Counted first, looked up second: a row that filled the limit is then
    // always visible to its own repeat.
    if (recent >= hourlyLimit && !(await isRepeat(sendId, deps))) {
      return { status: "failed", reason: "limit" };
    }
  }

  let id: string | null = null;
  let created = false;
  try {
    ({ id, created } = await deps.insert(parsed.lead, context, sendId));
  } catch (error) {
    deps.logError("Storing a lead failed.", error);
  }
  const reference = id ? leadReference(id) : null;
  if (id && !created && !(await claimRepeat(id, deps))) {
    return { status: "sent", reference };
  }

  let notified = false;
  try {
    await deps.notify(parsed.lead, { ...context, reference });
    notified = true;
  } catch (error) {
    deps.logError("Sending the lead notification failed.", error);
  }
  if (id) {
    try {
      await (notified ? deps.markNotified(id) : deps.releaseNotify(id));
    } catch (error) {
      deps.logError("Recording a lead's email result failed.", error);
    }
  }

  if (!id && !notified) return { status: "failed", reason: "unavailable" };
  return { status: "sent", reference };
}
