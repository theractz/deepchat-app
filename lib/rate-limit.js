import 'server-only';
import { getDb } from './db';
import { ApiError } from './http';

export function checkRateLimit(key, limit, windowMs) {
  const db = getDb();
  const now = Date.now();
  const resetAt = now + windowMs;

  if (Math.random() < 0.02) {
    try {
      db.prepare('DELETE FROM rate_limits WHERE reset_at < ?').run(now - 86_400_000);
    } catch {
      // cleanup is best-effort
    }
  }

  const tx = db.transaction(() => {
    const row = db.prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?').get(key);
    if (!row || row.reset_at <= now) {
      db.prepare(
        `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`
      ).run(key, resetAt);
      return { allowed: true, remaining: Math.max(0, limit - 1), resetAt };
    }
    if (row.count >= limit) {
      return { allowed: false, remaining: 0, resetAt: row.reset_at };
    }
    db.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').run(key);
    return { allowed: true, remaining: Math.max(0, limit - row.count - 1), resetAt: row.reset_at };
  });

  return tx();
}

export function enforceRateLimit(key, limit, windowMs, message) {
  const result = checkRateLimit(key, limit, windowMs);
  if (!result.allowed) {
    const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    throw new ApiError(429, message || 'Terlalu banyak permintaan. Coba lagi nanti.', {
      retryAfter,
    });
  }
  return result;
}
