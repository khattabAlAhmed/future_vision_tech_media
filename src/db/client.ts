import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

// Created on first use, not at import, so a build without DATABASE_URL still works.
// The neon-http driver has no interactive transactions: use `db.batch` for multi statement writes.
// Node runtime only, never Edge.
let db: ReturnType<typeof createDb> | undefined;

function createDb(url: string) {
  return drizzle({ client: neon(url), schema });
}

export function getDb() {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "Missing environment variable: DATABASE_URL. See .env.example.",
      );
    }
    db = createDb(url);
  }
  return db;
}
