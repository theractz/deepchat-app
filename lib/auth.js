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

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    if (!decoded?.uid) throw new Error('missing uid');
    return {
      uid: decoded.uid,
      email: decoded.email || null,
      name: decoded.name || null,
      picture: decoded.picture || null,
    };
  } catch {
    throw new ApiError(401, 'Sesi login tidak valid. Silakan login ulang.');
  }
}
