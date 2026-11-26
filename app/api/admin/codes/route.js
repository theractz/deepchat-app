import { handleApi, json } from '@/lib/http';
import { requireAdmin } from '@/lib/admin';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handleApi(async (request) => {
  requireAdmin(request);
  const codes = getDb()
    .prepare(
      `SELECT code, credit_amount, is_used, used_at, created_at
       FROM redeem_codes ORDER BY created_at DESC, code DESC LIMIT 100`
    )
    .all();
  return json({ codes });
});
