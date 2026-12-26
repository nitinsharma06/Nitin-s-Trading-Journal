import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  firmName: text("firm_name").notNull().default("The Funded Room"),
  accountLabel: text("account_label").notNull().default(""),
  startingBalance: doublePrecision("starting_balance"),
  currency: text("currency").notNull().default("USD"),
  dailyLossPct: doublePrecision("daily_loss_pct"),
  maxDrawdownPct: doublePrecision("max_drawdown_pct"),
  profitTargetPct: doublePrecision("profit_target_pct"),
  maxLotCap: doublePrecision("max_lot_cap").default(0.1),
  guardDailyLoss: doublePrecision("guard_daily_loss").default(100),
  maxTradesPerDay: integer("max_trades_per_day").default(2),
  warnFridayLondon: integer("warn_friday_london").notNull().default(1),
  warnAfterLoss: integer("warn_after_loss").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const trades = pgTable("trades", {
  id: serial("id").primaryKey(),
  externalId: text("external_id"),
  dedupeKey: text("dedupe_key").notNull().unique(),
  symbol: text("symbol").notNull(),
  direction: text("direction", { enum: ["long", "short"] }).notNull(),
  volume: doublePrecision("volume"),
  openTime: timestamp("open_time", { withTimezone: true, mode: "date" }),
  closeTime: timestamp("close_time", { withTimezone: true, mode: "date" }).notNull(),
  openPrice: doublePrecision("open_price"),
  closePrice: doublePrecision("close_price"),
  stopLoss: doublePrecision("stop_loss"),
  takeProfit: doublePrecision("take_profit"),
  netPnl: doublePrecision("net_pnl").notNull(),
  grossPnl: doublePrecision("gross_pnl"),
  commission: doublePrecision("commission"),
  swap: doublePrecision("swap"),
  rMultiple: doublePrecision("r_multiple"),
  setup: text("setup"),
  session: text("session"),
  bias: text("bias"),
  followedPlan: integer("followed_plan"),
  mistake: text("mistake"),
  checklist: text("checklist"),
  feel: text("feel"),
  notes: text("notes"),
  screenshotBlobKey: text("screenshot_blob_key"),
  screenshotLink: text("screenshot_link"),
  source: text("source", { enum: ["csv", "manual"] }).notNull().default("manual"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const importBatches = pgTable("import_batches", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  rowsTotal: integer("rows_total").notNull(),
  rowsImported: integer("rows_imported").notNull(),
  rowsSkipped: integer("rows_skipped").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});
