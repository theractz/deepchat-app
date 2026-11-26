import { handleApi, json } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { ensureUser, getLiteUsage } from '@/lib/credits';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handleApi(async (request) => {
  const user = await requireUser(request);
  const row = ensureUser(user.uid, user.email);

  return json({
    balance: Number(row.credit_balance) || 0,
    capacity: Number(row.credit_capacity) || 0,
    audio_cost: Math.max(1, Number.parseInt(process.env.AUDIO_CREDIT_COST || '10', 10) || 10),
    lite: getLiteUsage(user.uid),
  });
});
