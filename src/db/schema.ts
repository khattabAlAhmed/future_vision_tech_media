import { sql } from "drizzle-orm";
import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Private data only (spec 0001): never mirrored to Sanity or analytics.

export const leadInterest = pgEnum("lead_interest", [
  "built",
  "seen",
  "both",
  "unsure",
]);

export const leadStatus = pgEnum("lead_status", [
  "new",
  "contacted",
  "closed",
  "spam",
]);

/**
 * Contact form requests (spec 0016). The visitor's address is never
 * stored: `ip_hash` is an hour bucketed SHA-256 of it, only for the rate
 * limit.
 */
export const leads = pgTable(
  "leads",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    edition: varchar("edition", { length: 8 }).notNull(),
    locale: varchar("locale", { length: 2 }).notNull(),
    market: varchar("market", { length: 2 }).notNull(),
    name: varchar("name", { length: 80 }).notNull(),
    email: varchar("email", { length: 254 }),
    phone: varchar("phone", { length: 16 }),
    company: varchar("company", { length: 120 }),
    interest: leadInterest("interest").notNull(),
    message: text("message").notNull(),
    page: varchar("page", { length: 200 }),
    ipHash: varchar("ip_hash", { length: 64 }),
    status: leadStatus("status").notNull().default("new"),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
  },
  (table) => [
    index("leads_created_at_idx").on(table.createdAt),
    index("leads_ip_hash_created_at_idx").on(table.ipHash, table.createdAt),
  ],
);

export type LeadRow = typeof leads.$inferSelect;
export type NewLeadRow = typeof leads.$inferInsert;
