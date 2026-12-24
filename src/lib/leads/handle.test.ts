import { describe, expect, it, vi } from "vitest";

import {
  handleLead,
  hourlyLimit,
  type LeadContext,
  type LeadDeps,
} from "./handle";

// Spec 0016, AC-2 to AC-5, and AC-8 to AC-11 for repeat sends.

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
  isStored: vi.fn(async () => false),
  insert: vi.fn(async () => ({
    id: "3f2a9c1e-7b44-4d2e-9a10-0c5b2f6e8d11",
    created: true,
  })),
  claimNotify: vi.fn(async () => true),
  releaseNotify: vi.fn(async () => {}),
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

const sendId = "0b9f5d1c-3a52-4f0e-8f6e-5d3c2b1a0f9e";

interface Row {
  id: string;
  sendId: string | null;
  notifying: boolean;
  notified: boolean;
}

/**
 * The deps over a list of rows, with the rules `store.ts` gets from
 * Postgres: one row per send id, and one holder of the email lease.
 */
const memory = (over: Partial<LeadDeps> = {}) => {
  const rows: Row[] = [];
  const find = (id: string) => rows.find((row) => row.id === id)!;
  const emails: (string | null)[] = [];
  const d = deps({
    countRecent: vi.fn(async () => rows.length),
    isStored: vi.fn(async (value) => rows.some((r) => r.sendId === value)),
    insert: vi.fn(async (_lead, _context, value) => {
      const existing = rows.find((r) => value !== null && r.sendId === value);
      if (existing) return { id: existing.id, created: false };
      const id = `0000000${rows.length + 1}-0000-4000-8000-000000000000`;
      rows.push({ id, sendId: value, notifying: true, notified: false });
      return { id, created: true };
    }),
    claimNotify: vi.fn(async (id) => {
      const row = find(id);
      if (row.notified || row.notifying) return false;
      return (row.notifying = true);
    }),
    releaseNotify: vi.fn(async (id) => {
      find(id).notifying = false;
    }),
    notify: vi.fn(async (_lead, meta) => {
      emails.push(meta.reference);
    }),
    markNotified: vi.fn(async (id) => {
      find(id).notified = true;
    }),
    ...over,
  });
  return { d, rows, emails };
};

describe("handleLead, the same request sent again", () => {
  // covers: AC-8
  it("stores and mails once, and answers with the first reference", async () => {
    const { d, rows, emails } = memory();
    const first = await handleLead(form({ sendId }), context, d);
    const again = await handleLead(form({ sendId }), context, d);
    expect(first).toEqual({ status: "sent", reference: "00000001" });
    expect(again).toEqual(first);
    expect(rows).toHaveLength(1);
    expect(emails).toEqual(["00000001"]);
  });

  // covers: AC-8
  it("stores and mails once when both sends arrive together", async () => {
    const { d, rows, emails } = memory();
    const answers = await Promise.all([
      handleLead(form({ sendId }), context, d),
      handleLead(form({ sendId }), context, d),
    ]);
    expect(answers).toEqual([
      { status: "sent", reference: "00000001" },
      { status: "sent", reference: "00000001" },
    ]);
    expect(rows).toHaveLength(1);
    expect(emails).toHaveLength(1);
  });

  // covers: AC-9
  it("mails once on the retry when the first email failed", async () => {
    const { d, rows, emails } = memory();
    vi.mocked(d.notify).mockRejectedValueOnce(new Error("smtp down"));
    await handleLead(form({ sendId }), context, d);
    expect(emails).toHaveLength(0);

    await handleLead(form({ sendId }), context, d);
    await handleLead(form({ sendId }), context, d);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.notified).toBe(true);
    expect(emails).toEqual(["00000001"]);
  });

  // covers: AC-8 (the mail went out, only its record failed)
  it("keeps the lease when the email went out but could not be recorded", async () => {
    const { d, emails } = memory({
      markNotified: vi.fn(async () => {
        throw new Error("db down");
      }),
    });
    await handleLead(form({ sendId }), context, d);
    await handleLead(form({ sendId }), context, d);
    expect(emails).toHaveLength(1);
  });

  it("mails anyway when the lease cannot be checked, and survives a failed release", async () => {
    const down = async () => {
      throw new Error("db down");
    };
    const { d, emails } = memory({
      claimNotify: vi.fn(down),
      releaseNotify: vi.fn(down),
    });
    vi.mocked(d.notify).mockRejectedValueOnce(new Error("smtp down"));
    expect((await handleLead(form({ sendId }), context, d)).status).toBe(
      "sent",
    );
    expect((await handleLead(form({ sendId }), context, d)).status).toBe(
      "sent",
    );
    expect(emails).toHaveLength(1);
    expect(d.logError).toHaveBeenCalledTimes(3);
  });

  // covers: AC-10
  it.each([
    ["no id", {}],
    ["an invalid id", { sendId: "42" }],
    ["an oversized id", { sendId: "a".repeat(100_000) }],
  ])("stores and mails each send with %s", async (_name, extra) => {
    const { d, rows, emails } = memory();
    await handleLead(form(extra), context, d);
    await handleLead(form(extra), context, d);
    expect(rows.map((row) => row.sendId)).toEqual([null, null]);
    expect(emails).toEqual(["00000001", "00000002"]);
  });

  // covers: AC-11
  it("lets a stored request through at the hourly limit, and still refuses a new one", async () => {
    const { d, rows, emails } = memory();
    const ids = Array.from(
      { length: hourlyLimit },
      (_, i) => `${i}${sendId.slice(1)}`,
    );
    for (const value of ids) {
      await handleLead(form({ sendId: value }), context, d);
    }
    const last = ids.at(-1)!;
    expect(await handleLead(form({ sendId: last }), context, d)).toEqual({
      status: "sent",
      reference: `0000000${hourlyLimit}`,
    });
    const fresh: Record<string, string>[] = [
      { sendId: `f${sendId.slice(1)}` },
      {},
    ];
    for (const extra of fresh) {
      expect(await handleLead(form(extra), context, d)).toEqual({
        status: "failed",
        reason: "limit",
      });
    }
    expect(rows).toHaveLength(hourlyLimit);
    expect(emails).toHaveLength(hourlyLimit);
  });

  // covers: AC-11
  it("does not count repeats toward the hourly limit", async () => {
    const { d } = memory();
    for (let i = 0; i < hourlyLimit + 2; i += 1) {
      await handleLead(form({ sendId }), context, d);
    }
    const next = { sendId: `1${sendId.slice(1)}` };
    expect(await handleLead(form(next), context, d)).toEqual({
      status: "sent",
      reference: "00000002",
    });
  });

  it("refuses at the limit when the stored request cannot be looked up", async () => {
    const d = deps({
      countRecent: vi.fn(async () => hourlyLimit),
      isStored: vi.fn(async () => {
        throw new Error("db down");
      }),
    });
    expect(await handleLead(form({ sendId }), context, d)).toEqual({
      status: "failed",
      reason: "limit",
    });
    expect(d.logError).toHaveBeenCalled();
  });
});
