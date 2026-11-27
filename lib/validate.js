import {
  MAX_FILE_CONTEXT_CHARS,
  MAX_PERSONA_CHARS,
  MAX_SKILLS,
  MAX_SKILL_CHARS,
  MAX_SKILL_DESCRIPTION,
  MAX_SKILL_NAME,
  MAX_SKILL_TOTAL,
  MAX_STORED_SKILLS,
} from './limits';

function cleanText(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

export function sanitizeSkills(skills, limit = MAX_SKILLS) {
  if (!Array.isArray(skills)) return [];
  let total = 0;
  const out = [];

  for (const skill of skills.slice(0, limit)) {
    if (!skill || typeof skill.instructions !== 'string') continue;
    const instructions = cleanText(skill.instructions, MAX_SKILL_CHARS);
    if (!instructions) continue;
    if (total + instructions.length > MAX_SKILL_TOTAL) continue;
    total += instructions.length;
    out.push({
      name: cleanText(skill.name, MAX_SKILL_NAME) || 'Skill',
      description: cleanText(skill.description, MAX_SKILL_DESCRIPTION),
      instructions,
    });
  }

  return out;
}

export function sanitizeStoredSkills(skills) {
  if (!Array.isArray(skills)) return [];
  let total = 0;
  const out = [];

  for (const skill of skills.slice(0, MAX_STORED_SKILLS)) {
    if (!skill || typeof skill.instructions !== 'string') continue;
    const instructions = cleanText(skill.instructions, MAX_SKILL_CHARS);
    if (!instructions) continue;
    if (total + instructions.length > MAX_SKILL_TOTAL) continue;
    total += instructions.length;

    const rawId = typeof skill.id === 'string' ? skill.id.trim().slice(0, 80) : '';
    const id =
      rawId ||
      (globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : `skill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);

    out.push({
      id,
      name: cleanText(skill.name, MAX_SKILL_NAME) || 'Skill',
      description: cleanText(skill.description, MAX_SKILL_DESCRIPTION),
      instructions,
      enabled: Boolean(skill.enabled),
    });
  }

  return out;
}

export function buildSkillsPrompt(skills) {
  const safe = sanitizeSkills(skills);
  if (!safe.length) return '';

  const parts = safe.map((skill) => {
    const description = skill.description ? `Kapan dipakai: ${skill.description}\n` : '';
    return `### Skill: ${skill.name}\n${description}${skill.instructions}`;
  });

  return `SKILL AKTIF:\nGunakan skill di bawah hanya jika relevan dengan permintaan user.\n\n${parts.join('\n\n')}`;
}

export function buildSystemMessages({ modelLabel, persona, skills, fileContext, fileName }) {
  const messages = [];

  const safePersona = cleanText(persona, MAX_PERSONA_CHARS);
  if (safePersona) {
    messages.push({ role: 'system', content: `Persona: ${safePersona}.` });
  }

  messages.push({
    role: 'system',
    content:
      `ATURAN: 1. Kamu adalah ${modelLabel}. ` +
      '2. Gaya bahasa santai, natural, dan jelas. ' +
      '3. Jangan menulis kode kecuali user membahas programming; kalau hanya bertanya konsep, jelaskan tanpa kode. ' +
      '4. Bahkan saat topik programming, jangan menulis kode kalau diskusi belum di tahap menulis atau mengubah kode — cukup jelaskan ide dan pendekatannya. ' +
      '5. Kalau memang diminta kode, berikan dalam blok kode beserta penjelasan singkat. ' +
      '6. Jangan ulangi pertanyaan user.',
  });

  const skillsPrompt = buildSkillsPrompt(skills);
  if (skillsPrompt) messages.push({ role: 'system', content: skillsPrompt });

  const safeContext = cleanText(fileContext, MAX_FILE_CONTEXT_CHARS);
  if (safeContext) {
    const name = cleanText(fileName, 160);
    messages.push({
      role: 'system',
      content: `File ${name ? `(${name})` : ''}:\n---\n${safeContext}\n---`,
    });
  }

  return messages;
}
