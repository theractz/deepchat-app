import { ApiError, handleApi, json, readJson } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { deleteChat, getChatWithMessages, renameChat } from '@/lib/chats';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function assertChatId(id) {
  if (!/^[a-zA-Z0-9-]{8,80}$/.test(String(id || ''))) {
    throw new ApiError(400, 'ID chat tidak valid.');
  }
}

export const GET = handleApi(async (request, { params }) => {
  const user = await requireUser(request);
  assertChatId(params.id);
  const chat = getChatWithMessages(user.uid, params.id);
  if (!chat) throw new ApiError(404, 'Chat tidak ditemukan.');
  return json({ chat });
});

export const PATCH = handleApi(async (request, { params }) => {
  const user = await requireUser(request);
  assertChatId(params.id);
  enforceRateLimit(`chats:rename:${user.uid}`, 60, 60 * 1000, 'Terlalu banyak permintaan.');

  const body = await readJson(request, 8_000);
  const title = String(body.title || '').trim().slice(0, 80);
  if (!title) throw new ApiError(400, 'Judul chat wajib diisi.');

  if (!getChatWithMessages(user.uid, params.id)) {
    throw new ApiError(404, 'Chat tidak ditemukan.');
  }
  renameChat(user.uid, params.id, title);
  return json({ ok: true });
});

export const DELETE = handleApi(async (request, { params }) => {
  const user = await requireUser(request);
  assertChatId(params.id);
  enforceRateLimit(`chats:delete:${user.uid}`, 30, 60 * 1000, 'Terlalu banyak permintaan.');
  const deleted = deleteChat(user.uid, params.id);
  if (!deleted) throw new ApiError(404, 'Chat tidak ditemukan.');
  return json({ ok: true });
});
