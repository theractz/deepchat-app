import { NextResponse } from 'next/server';
import { ApiError, assertSameOrigin, getClientIp, handleApi, readJson } from '@/lib/http';
import { enforceRateLimit } from '@/lib/rate-limit';
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MS,
  adminCookieOptions,
  constantTimeEqual,
  signAdminToken,
} from '@/lib/admin';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handleApi(async (request) => {
  assertSameOrigin(request);

  const ip = getClientIp(request);
  enforceRateLimit(
    `admin-login:${ip}`,
    10,
    15 * 60 * 1000,
    'Terlalu banyak percobaan. Coba lagi 15 menit lagi.'
  );

  const body = await readJson(request, 8_000);
  const username = String(body.username || '').slice(0, 200);
  const password = String(body.password || '').slice(0, 200);

  const valid =
    Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASS) &&
    constantTimeEqual(username, process.env.ADMIN_USER) &&
    constantTimeEqual(password, process.env.ADMIN_PASS);

  if (!valid) throw new ApiError(401, 'Username atau Password salah!');

  const expiresAt = Date.now() + ADMIN_SESSION_MS;
  const response = NextResponse.json(
    { success: true, expiresAt },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  response.cookies.set(ADMIN_COOKIE, signAdminToken(expiresAt), adminCookieOptions());

  try {
    getDb()
      .prepare('INSERT INTO admin_audit (action, detail, created_at) VALUES (?, ?, ?)')
      .run('login', ip, new Date().toISOString());
  } catch {
    // audit is best-effort
  }

  return response;
});
