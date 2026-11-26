import { handleApi, json } from '@/lib/http';
import { isAdminRequest } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handleApi(async (request) => {
  return json({ authenticated: isAdminRequest(request) });
});
