// Server only. One SQLite file in state/ (bind mount, ADR 0002). Tests pass ":memory:".
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

export type Db = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS usage (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL,
  day TEXT NOT NULL,
  task TEXT NOT NULL,
  model TEXT NOT NULL,
  served_by TEXT NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cache_read_tokens INTEGER NOT NULL,
  cache_write_tokens INTEGER NOT NULL,
  usd REAL NOT NULL,
  build INTEGER NOT NULL DEFAULT 0,
  stop_reason TEXT
);
CREATE INDEX IF NOT EXISTS usage_day ON usage(day);
CREATE TABLE IF NOT EXISTS ip_count (
  day TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  task TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, ip_hash, task)
);
CREATE TABLE IF NOT EXISTS day_salt (
  day TEXT PRIMARY KEY,
  salt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS read_cache (
  key TEXT PRIMARY KEY,
  reading TEXT NOT NULL,
  model TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS share (
  id TEXT PRIMARY KEY,
  draft TEXT NOT NULL,
  locale TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS share_expires ON share(expires_at);
`;

export function openDb(file: string): Db {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 3000");
  db.exec(SCHEMA);
  return db;
}

let shared: Db | null = null;

/** The app database: FITCARRY_DB when set, otherwise state/fitcarry.db under the working directory. */
export function appDb(): Db {
  shared ??= openDb(process.env.FITCARRY_DB ?? join(process.cwd(), "state", "fitcarry.db"));
  return shared;
}
