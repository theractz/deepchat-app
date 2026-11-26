import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const globalForDb = globalThis;

function resolveDbPath() {
  const configured = process.env.DB_PATH || './data/deepchat.sqlite';
  return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
}

function addColumnIfMissing(db, table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function createDb() {
  const dbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY,
      email TEXT,
      credit_balance INTEGER NOT NULL DEFAULT 0,
      credit_capacity INTEGER NOT NULL DEFAULT 0,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS redeem_codes (
      code TEXT PRIMARY KEY,
      credit_amount INTEGER NOT NULL DEFAULT 0,
      is_used INTEGER NOT NULL DEFAULT 0,
      used_by TEXT,
      used_at TEXT,
      created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS credit_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uid TEXT NOT NULL,
      model_id TEXT,
      input_tokens INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0,
      credit_deducted INTEGER NOT NULL DEFAULT 0,
      kind TEXT NOT NULL DEFAULT 'chat',
      balance_after INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lite_usage (
      uid TEXT NOT NULL,
      day TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (uid, day)
    );

    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      title TEXT NOT NULL,
      model_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id TEXT NOT NULL,
      uid TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      model_id TEXT,
      file_name TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      uid TEXT PRIMARY KEY,
      persona TEXT NOT NULL DEFAULT '',
      skills_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS chat_locks (
      uid TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 0,
      reset_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      detail TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_chats_uid_updated ON chats (uid, updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_chat_messages_chat ON chat_messages (chat_id, id);
    CREATE INDEX IF NOT EXISTS idx_credit_tx_uid ON credit_transactions (uid, id DESC);
    CREATE INDEX IF NOT EXISTS idx_redeem_used ON redeem_codes (is_used);
    CREATE INDEX IF NOT EXISTS idx_rate_reset ON rate_limits (reset_at);
  `);

  addColumnIfMissing(db, 'users', 'credit_capacity', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'users', 'created_at', 'TEXT');
  addColumnIfMissing(db, 'users', 'updated_at', 'TEXT');
  addColumnIfMissing(db, 'credit_transactions', 'kind', "TEXT NOT NULL DEFAULT 'chat'");
  addColumnIfMissing(db, 'credit_transactions', 'balance_after', 'INTEGER');
  addColumnIfMissing(db, 'redeem_codes', 'used_by', 'TEXT');
  addColumnIfMissing(db, 'redeem_codes', 'used_at', 'TEXT');
  addColumnIfMissing(db, 'redeem_codes', 'created_at', 'TEXT');

  return db;
}

export function getDb() {
  if (!globalForDb.__deepchatDb) {
    globalForDb.__deepchatDb = createDb();
  }
  return globalForDb.__deepchatDb;
}
