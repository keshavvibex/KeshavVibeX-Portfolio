import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { SEED } from "./seed.js";
import { SECTION_ORDER } from "./sections.js";

export const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true, mode: 0o700 });

export const db = new Database(path.join(DATA_DIR, "portfolio.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(`
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, pass_hash TEXT NOT NULL,
  failed INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sections (key TEXT PRIMARY KEY, visible INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, username TEXT, action TEXT NOT NULL, ip TEXT);
`);

const ins = db.prepare("INSERT OR IGNORE INTO sections(key, visible, data, updated_at) VALUES (?, ?, ?, ?)");
for (const k of SECTION_ORDER) ins.run(k, k === "booking" ? 0 : 1, JSON.stringify(SEED[k]), Date.now()); // booking starts hidden

export const audit = (username, action, ip) =>
  db.prepare("INSERT INTO audit(ts, username, action, ip) VALUES (?, ?, ?, ?)").run(Date.now(), username ?? null, action, ip ?? null);
