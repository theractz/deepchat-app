import { NextResponse } from 'next/server';
import { assertSameOrigin, handleApi } from '@/lib/http';
import { ADMIN_COOKIE, adminCookieOptions } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handleApi(async (request) => {
  assertSameOrigin(request);
  const response = NextResponse.json(
    { success: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  response.cookies.set(ADMIN_COOKIE, '', { ...adminCookieOptions(), maxAge: 0 });
  return response;
});
