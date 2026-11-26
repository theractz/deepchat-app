import { handleApi, json } from '@/lib/http';
import { requireAdmin } from '@/lib/admin';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handleApi(async (request) => {
  requireAdmin(request);
  const db = getDb();

  const users = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const credits = db
    .prepare('SELECT COALESCE(SUM(credit_balance), 0) AS total FROM users')
    .get().total;
  const chats = db.prepare('SELECT COUNT(*) AS count FROM chats').get().count;
  const messages = db.prepare('SELECT COUNT(*) AS count FROM chat_messages').get().count;
  const usedCodes = db
    .prepare('SELECT COUNT(*) AS count FROM redeem_codes WHERE is_used = 1')
    .get().count;
  const unusedCodes = db
    .prepare('SELECT COUNT(*) AS count FROM redeem_codes WHERE is_used = 0')
    .get().count;

  return json({ users, credits, chats, messages, usedCodes, unusedCodes });
});
