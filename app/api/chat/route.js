import { ApiError, handleApi, json, readJson } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/rate-limit';
import {
  FREE_DAILY_LIMIT,
  computeCost,
  estimateTokens,
  getUpstreamModel,
} from '@/lib/models';
import {
  MAX_FILE_CONTEXT_CHARS,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_CHARS,
  MAX_PERSONA_CHARS,
} from '@/lib/limits';
import {
  acquireChatLock,
  ensureUser,
  getLiteUsage,
  getUser,
  refundLite,
  releaseChatLock,
  reserveLite,
} from '@/lib/credits';
import { buildSystemMessages, sanitizeSkills } from '@/lib/validate';
import { getOrCreateChat, getRecentMessages } from '@/lib/chats';
import { callModel } from '@/lib/ai';
import { finalizeExchange } from '@/lib/finalize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = handleApi(async (request) => {
  const user = await requireUser(request);

  enforceRateLimit(
    `chat:day:${user.uid}`,
    100,
    24 * 60 * 60 * 1000,
    'Terlalu banyak request. Coba lagi besok.'
  );

  const body = await readJson(request, 1_500_000);

  const modelId = String(body.modelId || '');
  const model = getUpstreamModel(modelId);
  if (!model) throw new ApiError(400, 'Model tidak tersedia.');

  const message = String(body.message || '').trim();
  if (!message) throw new ApiError(400, 'Pesan kosong.');
  if (message.length > MAX_MESSAGE_CHARS) {
    throw new ApiError(
      400,
      `Pesan maksimal ${MAX_MESSAGE_CHARS.toLocaleString('id-ID')} karakter.`
    );
  }

  const chatIdRaw = body.chatId == null ? null : String(body.chatId);
  if (chatIdRaw && !/^[a-zA-Z0-9-]{8,80}$/.test(chatIdRaw)) {
    throw new ApiError(400, 'ID chat tidak valid.');
  }

  const persona = String(body.persona || '').trim().slice(0, MAX_PERSONA_CHARS);
  const fileContext = String(body.fileContext || '').trim().slice(0, MAX_FILE_CONTEXT_CHARS);
  const fileName = String(body.fileName || '').trim().slice(0, 160);
  const skills = sanitizeSkills(body.skills);

  const locked = acquireChatLock(user.uid);
  if (!locked) throw new ApiError(429, 'Tunggu balasan sebelumnya selesai dulu.');

  let refund = null;

  try {
    ensureUser(user.uid, user.email);

    const isLite = model.provider === 'groq';

    if (isLite) {
      const liteDay = reserveLite(user.uid);
      if (!liteDay) {
        throw new ApiError(
          403,
          `Kuota gratis DeepSeek Lite hari ini habis (${FREE_DAILY_LIMIT}/hari).`
        );
      }
      refund = () => refundLite(user.uid, liteDay);
    } else {
      const row = getUser(user.uid);
      if (!row || Number(row.credit_balance) < 1) {
        throw new ApiError(403, 'Saldo habis. Silakan Top Up.');
      }
    }

    const chat = getOrCreateChat(user.uid, chatIdRaw, message, modelId);
    if (!chat) throw new ApiError(404, 'Chat tidak ditemukan.');

    const prior = getRecentMessages(user.uid, chat.id, MAX_HISTORY_MESSAGES);
    const system = buildSystemMessages({
      modelLabel: model.label,
      persona,
      skills,
      fileContext,
      fileName,
    });

    const messages = [
      ...system,
      ...prior.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: message },
    ];

    const { reply, usage } = await callModel({ modelId, messages });

    const inputTokens =
      Number(usage.prompt_tokens) || estimateTokens(JSON.stringify(messages));
    const outputTokens = Number(usage.completion_tokens) || estimateTokens(reply);
    const cost = isLite ? 0 : computeCost(modelId, inputTokens, outputTokens);

    const result = finalizeExchange(user.uid, chat.id, {
      userContent: message,
      fileName: fileName || null,
      modelId,
      reply,
      cost,
      inputTokens,
      outputTokens,
    });
    if (!result) throw new ApiError(500, 'Gagal menyimpan chat.');

    refund = null;

    return json({
      chatId: chat.id,
      chatTitle: result.chat?.title || chat.title,
      reply,
      cost: result.deducted,
      remaining_balance: result.balance,
      capacity: result.capacity,
      lite: getLiteUsage(user.uid),
      userMessageId: result.userMessageId,
      assistantMessageId: result.assistantMessageId,
    });
  } finally {
    if (refund) {
      try {
        refund();
      } catch {
        // best-effort refund
      }
    }
    releaseChatLock(user.uid);
  }
});
