import 'server-only';
import { getDb } from './db';
import { FREE_DAILY_LIMIT } from './models';

const nowIso = () => new Date().toISOString();

function signupCredits() {
  return Math.max(0, Number.parseInt(process.env.SIGNUP_CREDITS || '0', 10) || 0);
}

function ensureUserTx(db, uid, email, now) {
  const existing = db.prepare('SELECT * FROM users WHERE uid = ?').get(uid);
  if (existing) {
    const nextEmail = email || existing.email;
    const capacity = Math.max(
      Number(existing.credit_capacity) || 0,
      Number(existing.credit_balance) || 0
    );
    if (nextEmail !== existing.email || capacity !== existing.credit_capacity || !existing.updated_at) {
      db.prepare(
        'UPDATE users SET email = ?, credit_capacity = ?, updated_at = ? WHERE uid = ?'
      ).run(nextEmail || null, capacity, now, uid);
    }
    return db.prepare('SELECT * FROM users WHERE uid = ?').get(uid);
  }

  const initial = signupCredits();
  db.prepare(
    `INSERT INTO users (uid, email, credit_balance, credit_capacity, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(uid, email || null, initial, initial, now, now);

  return db.prepare('SELECT * FROM users WHERE uid = ?').get(uid);
}

export function ensureUser(uid, email) {
  const db = getDb();
  return db.transaction(() => ensureUserTx(db, uid, email, nowIso()))();
}

export function getUser(uid) {
  return getDb().prepare('SELECT * FROM users WHERE uid = ?').get(uid) || null;
}

export function chargeCredits(uid, { amount, modelId = null, inputTokens = 0, outputTokens = 0, kind = 'chat' }) {
  const db = getDb();
  const safeAmount = Math.max(0, Math.floor(Number(amount) || 0));
  const now = nowIso();

  return db.transaction(() => {
    const row = db.prepare('SELECT credit_balance, credit_capacity FROM users WHERE uid = ?').get(uid);
    if (!row) return { deducted: 0, balance: 0, capacity: 0 };

    if (safeAmount <= 0) {
      return {
        deducted: 0,
        balance: row.credit_balance,
        capacity: row.credit_capacity,
      };
    }

    const deducted = Math.min(safeAmount, row.credit_balance);
    const balance = row.credit_balance - deducted;
    const capacity = Math.max(row.credit_capacity, balance);

    db.prepare('UPDATE users SET credit_balance = ?, credit_capacity = ?, updated_at = ? WHERE uid = ?')
      .run(balance, capacity, now, uid);

    db.prepare(
      `INSERT INTO credit_transactions
        (uid, model_id, input_tokens, output_tokens, credit_deducted, kind, balance_after, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(uid, modelId, inputTokens, outputTokens, deducted, kind, balance, now);

    return { deducted, balance, capacity };
  })();
}

export function addCredits(uid, amount, { kind = 'redeem', modelId = null } = {}) {
  const db = getDb();
  const safeAmount = Math.max(0, Math.floor(Number(amount) || 0));
  const now = nowIso();

  return db.transaction(() => {
    const row = db.prepare('SELECT credit_balance, credit_capacity FROM users WHERE uid = ?').get(uid);
    if (!row) return { added: 0, balance: 0, capacity: 0 };

    const balance = row.credit_balance + safeAmount;
    const capacity = Math.max(row.credit_capacity, balance);
    db.prepare('UPDATE users SET credit_balance = ?, credit_capacity = ?, updated_at = ? WHERE uid = ?')
      .run(balance, capacity, now, uid);

    if (safeAmount > 0) {
      db.prepare(
        `INSERT INTO credit_transactions
          (uid, model_id, input_tokens, output_tokens, credit_deducted, kind, balance_after, created_at)
         VALUES (?, ?, 0, 0, 0, ?, ?, ?)`
      ).run(uid, modelId, kind, balance, now);
    }

    return { added: safeAmount, balance, capacity };
  })();
}

export function redeemCode(uid, email, code) {
  const db = getDb();
  const now = nowIso();

  return db.transaction(() => {
    ensureUserTx(db, uid, email, now);

    const mark = db.prepare(
      `UPDATE redeem_codes
       SET is_used = 1, used_by = ?, used_at = ?
       WHERE code = ? AND is_used = 0 AND credit_amount > 0`
    ).run(uid, now, code);

    if (mark.changes === 0) return null;

    const voucher = db.prepare('SELECT * FROM redeem_codes WHERE code = ?').get(code);
    if (!voucher) return null;

    const row = db.prepare('SELECT credit_balance, credit_capacity FROM users WHERE uid = ?').get(uid);
    const balance = row.credit_balance + voucher.credit_amount;
    const capacity = Math.max(row.credit_capacity, balance);

    db.prepare('UPDATE users SET credit_balance = ?, credit_capacity = ?, updated_at = ? WHERE uid = ?')
      .run(balance, capacity, now, uid);

    db.prepare(
      `INSERT INTO credit_transactions
        (uid, model_id, input_tokens, output_tokens, credit_deducted, kind, balance_after, created_at)
       VALUES (?, NULL, 0, 0, 0, 'redeem', ?, ?)`
    ).run(uid, balance, now);

    return { added: voucher.credit_amount, balance, capacity };
  })();
}

export function todayWIB() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export function reserveLite(uid) {
  const db = getDb();
  const day = todayWIB();

  return db.transaction(() => {
    db.prepare(
      `INSERT INTO lite_usage (uid, day, count) VALUES (?, ?, 0)
       ON CONFLICT(uid, day) DO NOTHING`
    ).run(uid, day);
    const result = db.prepare(
      'UPDATE lite_usage SET count = count + 1 WHERE uid = ? AND day = ? AND count < ?'
    ).run(uid, day, FREE_DAILY_LIMIT);
    return result.changes > 0 ? day : null;
  })();
}

export function refundLite(uid, day) {
  getDb().prepare('UPDATE lite_usage SET count = MAX(count - 1, 0) WHERE uid = ? AND day = ?').run(uid, day);
}

export function getLiteUsage(uid) {
  const day = todayWIB();
  const row = getDb().prepare('SELECT count FROM lite_usage WHERE uid = ? AND day = ?').get(uid, day);
  const used = Number(row?.count) || 0;
  return {
    day,
    limit: FREE_DAILY_LIMIT,
    used,
    remaining: Math.max(0, FREE_DAILY_LIMIT - used),
  };
}

export function acquireChatLock(uid, ttlMs = 150_000) {
  const db = getDb();
  const now = Date.now();
  const expiresAt = now + ttlMs;

  return db.transaction(() => {
    const row = db.prepare('SELECT expires_at FROM chat_locks WHERE uid = ?').get(uid);
    if (row && row.expires_at > now) return false;
    db.prepare(
      `INSERT INTO chat_locks (uid, expires_at) VALUES (?, ?)
       ON CONFLICT(uid) DO UPDATE SET expires_at = excluded.expires_at`
    ).run(uid, expiresAt);
    return true;
  })();
}

export function releaseChatLock(uid) {
  try {
    getDb().prepare('DELETE FROM chat_locks WHERE uid = ?').run(uid);
  } catch {
    // lock will expire on its own
  }
}
