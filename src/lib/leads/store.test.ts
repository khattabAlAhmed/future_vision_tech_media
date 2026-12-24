import { drizzle } from "drizzle-orm/pg-proxy";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LeadContext } from "./handle";
import type { Lead } from "./parse";

// Spec 0016, AC-8 to AC-11: the statements behind the repeat send rules,
// built by the real Drizzle and answered by hand. Nothing reaches Neon.

const db = vi.hoisted(() => ({
  statements: [] as { sql: string; params: unknown[] }[],
  answers: [] as unknown[][][],
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/email/transport", () => ({
  getTransport: () => {
    throw new Error("No test may send mail.");
  },
}));
vi.mock("@/db/client", () => ({
  getDb: () =>
    drizzle(async (sql, params) => {
      db.statements.push({ sql, params });
      return { rows: db.answers.shift() ?? [] };
    }),
}));

const { leadDeps } = await import("./store");

const id = "3f2a9c1e-7b44-4d2e-9a10-0c5b2f6e8d11";
const sendId = "0b9f5d1c-3a52-4f0e-8f6e-5d3c2b1a0f9e";
const lead: Lead = {
  name: "Sara",
  email: "sara@example.com",
  phone: null,
  company: null,
  interest: "built",
  message: "We need a booking site for our clinic in Riyadh.",
};
const context: LeadContext = {
  edition: "en",
  locale: "en",
  market: "ye",
  page: "/en/contact",
  ipHash: "hash",
  now: 1_800_000_000_000,
};

beforeEach(() => {
  db.statements.length = 0;
  db.answers.length = 0;
});

describe("insert", () => {
  it("stores a new request in one statement, holding the email lease", async () => {
    db.answers.push([[id]]);
    expect(await leadDeps.insert(lead, context, sendId)).toEqual({
      id,
      created: true,
    });
    expect(db.statements).toHaveLength(1);
    const [insert] = db.statements;
    expect(insert?.sql).toContain('on conflict ("send_id") do nothing');
    expect(insert?.params).toContain(sendId);
    expect(insert?.sql).toMatch(/"notify_started_at"\) values \(.*now\(\)\)/);
  });

  // covers: AC-8
  it("returns the row already stored under the send id", async () => {
    db.answers.push([], [[id]]);
    expect(await leadDeps.insert(lead, context, sendId)).toEqual({
      id,
      created: false,
    });
    expect(db.statements[1]?.sql).toMatch(/^select .*"send_id" = \$1/);
    expect(db.statements[1]?.params).toContain(sendId);
  });

  it("throws when nothing was stored and nothing is found", async () => {
    await expect(leadDeps.insert(lead, context, sendId)).rejects.toThrow();
    await expect(leadDeps.insert(lead, context, null)).rejects.toThrow();
  });
});

describe("claimNotify", () => {
  // covers: AC-9
  it("takes the lease in one update that reports whether it won", async () => {
    db.answers.push([[id]], []);
    expect(await leadDeps.claimNotify(id)).toBe(true);
    expect(await leadDeps.claimNotify(id)).toBe(false);
    expect(db.statements[0]?.sql).toMatch(
      /^update "leads" set "notify_started_at" = now\(\) where .*"notified_at" is null.*"notify_started_at" is null.*"notify_started_at" < now\(\) - interval/,
    );
  });
});

describe("isStored", () => {
  // covers: AC-11
  it("answers whether a row has the send id", async () => {
    db.answers.push([[id]], []);
    expect(await leadDeps.isStored(sendId)).toBe(true);
    expect(await leadDeps.isStored(sendId)).toBe(false);
  });
});
