import crypto from 'node:crypto';
import { ApiError, assertSameOrigin, handleApi, json, readJson } from '@/lib/http';
import { requireAdmin } from '@/lib/admin';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handleApi(async (request) => {
  assertSameOrigin(request);
  requireAdmin(request);

  const body = await readJson(request, 8_000);
  const prefix = String(body.prefix || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
  const amount = Number(body.amount);

  if (!prefix) throw new ApiError(400, 'Prefix kode wajib diisi.');
  if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) {
    throw new ApiError(400, 'Jumlah kredit tidak valid (1 - 1.000.000).');
  }

  const code = `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

  try {
    getDb()
      .prepare(
        'INSERT INTO redeem_codes (code, credit_amount, is_used, created_at) VALUES (?, ?, 0, ?)'
      )
      .run(code, amount, new Date().toISOString());
  } catch (error) {
    if (error?.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      throw new ApiError(409, 'Kode sudah ada. Coba lagi.');
    }
    throw error;
  }

  try {
    getDb()
      .prepare('INSERT INTO admin_audit (action, detail, created_at) VALUES (?, ?, ?)')
      .run('generate-code', `${code}:${amount}`, new Date().toISOString());
  } catch {
    // audit is best-effort
  }

  return json({ message: 'Kode berhasil dibuat!', code, amount });
});
