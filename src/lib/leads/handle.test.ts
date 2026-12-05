import { describe, expect, it, vi } from "vitest";

import {
  handleLead,
  hourlyLimit,
  type LeadContext,
  type LeadDeps,
} from "./handle";

// Spec 0016, AC-2 to AC-5.

const now = 1_800_000_000_000;
const context: LeadContext = {
  edition: "sa-en",
  locale: "en",
  market: "sa",
  page: "/sa-en/contact",
  ipHash: "hash",
  now,
};

const form = (extra: Record<string, string> = {}) => {
  const data = new FormData();
  const values = {
    name: "Sara",
    email: "sara@example.com",
    interest: "built",
    message: "We need a booking site for our clinic in Riyadh.",
    consent: "on",
    ...extra,
  };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

const deps = (over: Partial<LeadDeps> = {}): LeadDeps => ({
  countRecent: vi.fn(async () => 0),
  insert: vi.fn(async () => ({ id: "3f2a9c1e-7b44-4d2e-9a10-0c5b2f6e8d11" })),
  notify: vi.fn(async () => {}),
  markNotified: vi.fn(async () => {}),
  logError: vi.fn(),
  ...over,
});

describe("handleLead", () => {
  // covers: AC-3
  it("stores, notifies, marks notified and answers with the reference", async () => {
    const d = deps();
    expect(await handleLead(form(), context, d)).toEqual({
      status: "sent",
      reference: "3F2A9C1E",
    });
    expect(d.insert).toHaveBeenCalledOnce();
    expect(d.notify).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Sara" }),
      expect.objectContaining({ reference: "3F2A9C1E", market: "sa" }),
    );
    expect(d.markNotified).toHaveBeenCalledWith(
      "3f2a9c1e-7b44-4d2e-9a10-0c5b2f6e8d11",
    );
  });

  // covers: AC-2
  it("stores nothing for an invalid request", async () => {
    const d = deps();
    const state = await handleLead(form({ name: "" }), context, d);
    expect(state).toEqual({ status: "invalid", errors: { name: "required" } });
    expect(d.insert).not.toHaveBeenCalled();
  });

  // covers: AC-4
  it("answers a honeypot as sent and stores nothing", async () => {
    const d = deps();
    expect(await handleLead(form({ website: "x" }), context, d)).toEqual({
      status: "sent",
      reference: null,
    });
    expect(d.insert).not.toHaveBeenCalled();
    expect(d.notify).not.toHaveBeenCalled();
  });

  // covers: AC-4
  it("refuses the request over the hourly limit", async () => {
    const d = deps({ countRecent: vi.fn(async () => hourlyLimit) });
    expect(await handleLead(form(), context, d)).toEqual({
      status: "failed",
      reason: "limit",
    });
    expect(d.countRecent).toHaveBeenCalledWith(
      "hash",
      new Date(now - 60 * 60 * 1000),
    );
    expect(d.insert).not.toHaveBeenCalled();
  });

  it("skips the limit when the address is unknown, and survives a failed count", async () => {
    const unknown = deps();
    await handleLead(form(), { ...context, ipHash: null }, unknown);
    expect(unknown.countRecent).not.toHaveBeenCalled();

    const broken = deps({
      countRecent: vi.fn(async () => {
        throw new Error("down");
      }),
    });
    expect((await handleLead(form(), context, broken)).status).toBe("sent");
    expect(broken.logError).toHaveBeenCalled();
  });

  // covers: AC-3
  it("still answers sent when only the email goes out", async () => {
    const d = deps({
      insert: vi.fn(async () => {
        throw new Error("db down");
      }),
    });
    expect(await handleLead(form(), context, d)).toEqual({
      status: "sent",
      reference: null,
    });
    expect(d.markNotified).not.toHaveBeenCalled();
  });

  it("still answers sent when only the store works", async () => {
    const d = deps({
      notify: vi.fn(async () => {
        throw new Error("smtp down");
      }),
    });
    expect(await handleLead(form(), context, d)).toEqual({
      status: "sent",
      reference: "3F2A9C1E",
    });
    expect(d.markNotified).not.toHaveBeenCalled();
  });

  // covers: AC-5
  it("fails cleanly when neither the store nor the email works", async () => {
    const fail = vi.fn(async () => {
      throw new Error("down");
    });
    const d = deps({ insert: fail, notify: fail });
    expect(await handleLead(form(), context, d)).toEqual({
      status: "failed",
      reason: "unavailable",
    });
    expect(d.logError).toHaveBeenCalledTimes(2);
  });
});
