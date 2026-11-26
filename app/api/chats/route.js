import { handleApi, json } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { clearChats, listChats } from '@/lib/chats';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = handleApi(async (request) => {
  const user = await requireUser(request);
  enforceRateLimit(`chats:list:${user.uid}`, 300, 60 * 1000, 'Terlalu banyak permintaan.');
  return json({ chats: listChats(user.uid) });
});

export const DELETE = handleApi(async (request) => {
  const user = await requireUser(request);
  enforceRateLimit(`chats:clear:${user.uid}`, 10, 60 * 1000, 'Terlalu banyak permintaan.');
  const deleted = clearChats(user.uid);
  return json({ ok: true, deleted });
});
