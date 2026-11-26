export const MODELS = [
  {
    id: 'deepseek-lite',
    name: 'DeepSeek Lite',
    subtitle: 'Kuota gratis 20/hari',
    color: '#22c55e',
    free: true,
  },
  {
    id: 'deepseek/deepseek-v4-flash',
    name: 'DeepSeek V4 Flash',
    subtitle: 'Murah & cepat',
    color: '#4d6bfe',
  },
  {
    id: 'deepseek/deepseek-v4.1-flash',
    name: 'DeepSeek V4.1 Flash',
    subtitle: 'Paling cerdas',
    color: '#4d6bfe',
  },
  {
    id: 'deepseek/deepseek-v4-pro',
    name: 'DeepSeek V4 Pro',
    subtitle: 'Logika kuat',
    color: '#4d6bfe',
  },
  {
    id: 'gpt/gpt-6-luna',
    name: 'GPT-6 Luna',
    subtitle: 'Premium OpenAI',
    color: '#10a37f',
  },
  {
    id: 'glm/glm-5.3-flash',
    name: 'GLM-5.3 Flash',
    subtitle: 'Alternatif cerdas',
    color: '#f08c1a',
  },
];

export const DEFAULT_MODEL_ID = 'deepseek/deepseek-v4.1-flash';

export const MODEL_PRICING = {
  'deepseek/deepseek-v4-flash': { in: 5, out: 10 },
  'deepseek/deepseek-v4.1-flash': { in: 5, out: 25 },
  'deepseek/deepseek-v4-pro': { in: 8, out: 20 },
  'glm/glm-5.3-flash': { in: 8, out: 25 },
  'gpt/gpt-6-luna': { in: 5, out: 20 },
};

export const UPSTREAM_MODELS = {
  'deepseek-lite': {
    type: 'lite',
    provider: 'groq',
    upstreamModel: 'openai/gpt-oss-120b',
    label: 'DeepSeek Lite',
  },
  'deepseek/deepseek-v4-flash': { type: 'deepseek', label: 'DeepSeek V4 Flash' },
  'deepseek/deepseek-v4.1-flash': { type: 'deepseek', label: 'DeepSeek V4.1 Flash' },
  'deepseek/deepseek-v4-pro': { type: 'deepseek', label: 'DeepSeek V4 Pro' },
  'glm/glm-5.3-flash': { type: 'glm', label: 'GLM-5.3 Flash' },
  'gpt/gpt-6-luna': { type: 'gpt', label: 'GPT-6 Luna' },
};

export const ALLOWED_MODEL_IDS = Object.keys(UPSTREAM_MODELS);

export const FREE_DAILY_LIMIT = 20;

export function getModel(modelId) {
  return MODELS.find((m) => m.id === modelId) || MODELS.find((m) => m.id === DEFAULT_MODEL_ID);
}

export function getUpstreamModel(modelId) {
  return UPSTREAM_MODELS[modelId] || null;
}

export function estimateTokens(text) {
  return Math.ceil(String(text || '').length / 4);
}

export function computeCost(modelId, inputTokens, outputTokens) {
  const price = MODEL_PRICING[modelId];
  if (!price) return 0;
  return Math.max(1, Math.ceil((inputTokens * price.in + outputTokens * price.out) / 1000));
}
