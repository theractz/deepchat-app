import { handleApi, json } from '@/lib/http';
import { getAdminAuth } from '@/lib/firebase-admin';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handleApi(async () => {
  const checks = {};

  try {
    getAdminAuth();
    checks.firebase = 'ok';
  } catch (error) {
    checks.firebase = `${error.name || 'Error'}: ${error.message}`;
  }

  try {
    getDb().prepare('SELECT 1 AS ok').get();
    checks.db = 'ok';
  } catch (error) {
    checks.db = `${error.name || 'Error'}: ${error.message}`;
  }

  const ok = checks.firebase === 'ok' && checks.db === 'ok';
  return json({ ok, ...checks }, { status: ok ? 200 : 500 });
});