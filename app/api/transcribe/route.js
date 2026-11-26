import { ApiError, handleApi, json } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { enforceRateLimit } from '@/lib/rate-limit';
import { chargeCredits, ensureUser } from '@/lib/credits';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const AUDIO_EXTS = new Set([
  'flac',
  'mp3',
  'mp4',
  'mpeg',
  'mpga',
  'm4a',
  'ogg',
  'wav',
  'webm',
]);

export const POST = handleApi(async (request) => {
  const user = await requireUser(request);

  enforceRateLimit(
    `transcribe:${user.uid}`,
    20,
    24 * 60 * 60 * 1000,
    'Batas transkrip harian tercapai. Coba lagi besok.'
  );

  if (!process.env.GROQ_API_KEY) {
    throw new ApiError(503, 'Transkrip audio belum dikonfigurasi.');
  }

  let name = 'audio.mp3';
  try {
    name = decodeURIComponent(request.headers.get('x-file-name') || 'audio.mp3').slice(-120);
  } catch {
    name = 'audio.mp3';
  }

  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (!AUDIO_EXTS.has(ext)) {
    throw new ApiError(400, 'Format audio tidak didukung.');
  }

  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > MAX_AUDIO_BYTES) {
    throw new ApiError(413, 'File audio terlalu besar. Maksimal 25 MB.');
  }

  const buffer = Buffer.from(await request.arrayBuffer());
  if (!buffer.length) throw new ApiError(400, 'File kosong.');
  if (buffer.length > MAX_AUDIO_BYTES) {
    throw new ApiError(413, 'File audio terlalu besar. Maksimal 25 MB.');
  }

  const cost = Math.max(1, Number.parseInt(process.env.AUDIO_CREDIT_COST || '10', 10) || 10);
  const row = ensureUser(user.uid, user.email);
  if (Number(row.credit_balance) < cost) {
    throw new ApiError(403, `Saldo kurang. Transkrip audio butuh ${cost} kredit.`);
  }

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: 'application/octet-stream' }), name);
  form.append('model', 'whisper-large-v3-turbo');
  form.append('response_format', 'json');

  let response;
  try {
    response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout(120_000),
      cache: 'no-store',
    });
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      throw new ApiError(504, 'Transkrip terlalu lama. Coba lagi.');
    }
    throw new ApiError(502, 'Transkrip gagal. Coba lagi.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || typeof data.text !== 'string') {
    throw new ApiError(502, 'Transkrip gagal. Coba lagi.');
  }

  const charge = chargeCredits(user.uid, {
    amount: cost,
    modelId: 'whisper-large-v3-turbo',
    kind: 'transcribe',
  });

  return json({
    text: data.text,
    cost: charge.deducted,
    remaining_balance: charge.balance,
    capacity: charge.capacity,
  });
});
