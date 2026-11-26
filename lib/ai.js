import 'server-only';
import { getUpstreamModel } from './models';
import { ApiError } from './http';

const MAX_OUTPUT_TOKENS = 10_000;
const UPSTREAM_TIMEOUT_MS = 120_000;

function resolveUpstream(modelId) {
  const config = getUpstreamModel(modelId);
  if (!config) throw new ApiError(400, 'Model tidak tersedia.');

  if (config.provider === 'groq') {
    if (!process.env.GROQ_API_KEY) {
      throw new ApiError(503, 'DeepSeek Lite belum dikonfigurasi.');
    }
    return {
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: config.upstreamModel,
      name: 'Groq',
      config,
    };
  }

  const base = String(process.env.VIKEY_BASE_URL || '').replace(/\/+$/, '');
  if (!base || !process.env.VIKEY_API_KEY) {
    throw new ApiError(503, 'Layanan AI belum dikonfigurasi.');
  }
  if (!/^https:\/\//i.test(base)) {
    throw new ApiError(503, 'Konfigurasi layanan AI tidak valid.');
  }

  return {
    url: `${base}/chat/completions`,
    key: process.env.VIKEY_API_KEY,
    model: modelId,
    name: 'Vikey',
    config,
  };
}

export async function callModel({ modelId, messages }) {
  const upstream = resolveUpstream(modelId);

  let response;
  try {
    response = await fetch(upstream.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${upstream.key}`,
      },
      body: JSON.stringify({
        model: upstream.model,
        messages,
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      throw new ApiError(504, 'AI terlalu lama menjawab. Coba lagi.');
    }
    throw new ApiError(502, 'Layanan AI tidak bisa dihubungi. Coba lagi.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(502, `Layanan AI sedang bermasalah (${response.status}). Coba lagi.`);
  }

  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== 'string' || !reply.trim()) {
    throw new ApiError(502, `Balasan API ${upstream.name} tidak valid.`);
  }

  return {
    reply,
    usage: data.usage || {},
    config: upstream.config,
  };
}
