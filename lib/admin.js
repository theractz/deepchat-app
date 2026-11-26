import 'server-only';
import crypto from 'node:crypto';
import { ApiError } from './http';

export const ADMIN_COOKIE = 'deepchat_admin';
export const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;

function secret() {
  const value = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASS;
  if (!value) throw new Error('ADMIN_SESSION_SECRET belum diisi.');
  return value;
}

export function constantTimeEqual(a, b) {
  const left = Buffer.from(String(a ?? ''));
  const right = Buffer.from(String(b ?? ''));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export function signAdminToken(expiresAt) {
  const payload = `admin.${expiresAt}`;
  const signature = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${expiresAt}.${signature}`;
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return false;
  const [expRaw, signature] = token.split('.');
  const expiresAt = Number(expRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;
  const expected = crypto
    .createHmac('sha256', secret())
    .update(`admin.${expiresAt}`)
    .digest('base64url');
  return constantTimeEqual(signature, expected);
}

export function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      return decodeURIComponent(part.slice(index + 1).trim());
    }
  }
  return null;
}

export function isAdminRequest(request) {
  return verifyAdminToken(readCookie(request, ADMIN_COOKIE));
}

export function requireAdmin(request) {
  if (!isAdminRequest(request)) {
    throw new ApiError(401, 'Sesi admin habis. Silakan login ulang.');
  }
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(ADMIN_SESSION_MS / 1000),
  };
}
