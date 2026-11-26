import { ApiError, handleApi, json, readJson } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/rate-limit';
import { redeemCode } from '@/lib/credits';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handleApi(async (request) => {
  const user = await requireUser(request);
  enforceRateLimit(
    `redeem:${user.uid}`,
    15,
    60 * 60 * 1000,
    'Terlalu banyak percobaan kode. Coba lagi nanti.'
  );

  const body = await readJson(request, 8_000);
  const code = String(body.code || '').trim().toUpperCase().slice(0, 64);

  if (!/^[A-Z0-9-]{3,64}$/.test(code)) {
    throw new ApiError(400, 'Kode voucher tidak valid.');
  }

  const result = redeemCode(user.uid, user.email, code);
  if (!result) {
    throw new ApiError(400, 'Kode tidak valid atau sudah dipakai.');
  }

  return json({
    message: 'Kode berhasil ditukar!',
    added: result.added,
    balance: result.balance,
    capacity: result.capacity,
  });
});
