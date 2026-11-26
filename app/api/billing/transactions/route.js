import { clampInt, handleApi, json } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handleApi(async (request) => {
  const user = await requireUser(request);
  const limit = clampInt(new URL(request.url).searchParams.get('limit'), 1, 100, 50);

  const transactions = getDb()
    .prepare(
      `SELECT created_at, model_id, input_tokens, output_tokens, credit_deducted, kind, balance_after
       FROM credit_transactions
       WHERE uid = ? AND kind IN ('chat', 'transcribe')
       ORDER BY id DESC LIMIT ?`
    )
    .all(user.uid, limit);

  return json({ transactions });
});
