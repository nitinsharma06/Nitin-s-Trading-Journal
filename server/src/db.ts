import { neon } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema.js";

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!databaseUrl) {
  throw new Error("Missing DATABASE_URL or POSTGRES_URL. Connect a Neon Postgres database before starting the journal.");
}

export const db = drizzle(neon(databaseUrl), { schema });

let schemaPromise: Promise<void> | undefined;

export function ensureDatabase(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = initializeSchema().catch((error: unknown) => {
      schemaPromise = undefined;
      throw error;
    });
  }
  return schemaPromise;
}

async function initializeSchema() {
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY,
      firm_name TEXT NOT NULL DEFAULT 'The Funded Room',
      account_label TEXT NOT NULL DEFAULT '',
      starting_balance DOUBLE PRECISION,
      currency TEXT NOT NULL DEFAULT 'USD',
      daily_loss_pct DOUBLE PRECISION,
      max_drawdown_pct DOUBLE PRECISION,
      profit_target_pct DOUBLE PRECISION,
      max_lot_cap DOUBLE PRECISION DEFAULT 0.1,
      guard_daily_loss DOUBLE PRECISION DEFAULT 100,
      max_trades_per_day INTEGER DEFAULT 2,
      warn_friday_london INTEGER NOT NULL DEFAULT 1,
      warn_after_loss INTEGER NOT NULL DEFAULT 1,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `));
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS trades (
      id SERIAL PRIMARY KEY,
      external_id TEXT,
      dedupe_key TEXT NOT NULL UNIQUE,
      symbol TEXT NOT NULL,
      direction TEXT NOT NULL,
      volume DOUBLE PRECISION,
      open_time TIMESTAMPTZ,
      close_time TIMESTAMPTZ NOT NULL,
      open_price DOUBLE PRECISION,
      close_price DOUBLE PRECISION,
      stop_loss DOUBLE PRECISION,
      take_profit DOUBLE PRECISION,
      net_pnl DOUBLE PRECISION NOT NULL,
      gross_pnl DOUBLE PRECISION,
      commission DOUBLE PRECISION,
      swap DOUBLE PRECISION,
      r_multiple DOUBLE PRECISION,
      setup TEXT,
      session TEXT,
      bias TEXT,
      followed_plan INTEGER,
      mistake TEXT,
      checklist TEXT,
      feel TEXT,
      notes TEXT,
      screenshot_blob_key TEXT,
      screenshot_link TEXT,
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `));
  await db.execute(
    sql.raw("CREATE INDEX IF NOT EXISTS trades_close_time_idx ON trades (close_time)"),
  );
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS import_batches (
      id SERIAL PRIMARY KEY,
      filename TEXT NOT NULL,
      rows_total INTEGER NOT NULL,
      rows_imported INTEGER NOT NULL,
      rows_skipped INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `));
}
