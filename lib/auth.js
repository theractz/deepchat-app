import 'server-only';
import { getAdminAuth } from './firebase-admin';
import { ApiError } from './http';

export async function requireUser(request) {
  const header = request.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Akses ditolak. Silakan login.');
  }

  const token = header.slice(7).trim();
  if (!token || token.length > 4096) {
    throw new ApiError(401, 'Sesi login tidak valid. Silakan login ulang.');
  }

  // Inisialisasi Admin SDK di luar blok try verifikasi agar kegagalan konfigurasi
  // (mis. service account tidak terbaca) muncul sebagai 500, bukan 401 yang menyesatkan.
  const auth = getAdminAuth();

  let decoded;
  try {
    decoded = await auth.verifyIdToken(token);
  } catch (error) {
    console.error('[auth] Token tidak valid:', error?.message || 'unknown');
    throw new ApiError(401, 'Sesi login tidak valid. Silakan login ulang.');
  }

  if (!decoded?.uid) {
    throw new ApiError(401, 'Sesi login tidak valid. Silakan login ulang.');
  }

  return {
    uid: decoded.uid,
    email: decoded.email || null,
    name: decoded.name || null,
    picture: decoded.picture || null,
  };
}
