import { NextResponse } from 'next/server';

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function json(data, init = {}) {
  return NextResponse.json(data, {
    ...init,
    headers: {
      'Cache-Control': 'no-store, max-age=0',
      ...(init.headers || {}),
    },
  });
}

export function handleApi(handler) {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) {
        return json(
          { error: error.message, ...(error.details ? { details: error.details } : {}) },
          { status: error.status }
        );
      }
      console.error('[api]', error?.name || 'Error', error?.message || 'unknown');
      return json({ error: 'Terjadi kesalahan server. Coba lagi.' }, { status: 500 });
    }
  };
}

export async function readJson(request, maxBytes = 1_000_000) {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > maxBytes) throw new ApiError(413, 'Permintaan terlalu besar.');
  const text = await request.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw new ApiError(413, 'Permintaan terlalu besar.');
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, 'Format permintaan tidak valid.');
  }
}

export function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim();
  return ip || request.headers.get('x-real-ip') || 'unknown';
}

export function assertSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  try {
    const parsed = new URL(origin);
    if (host && parsed.host !== host) throw new ApiError(403, 'Permintaan ditolak.');
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(403, 'Permintaan ditolak.');
  }
}

export function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
