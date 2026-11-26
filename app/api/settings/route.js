import { handleApi, json, readJson } from '@/lib/http';
import { requireUser } from '@/lib/auth';
import { ensureUser } from '@/lib/credits';
import { getDb } from '@/lib/db';
import { enforceRateLimit } from '@/lib/rate-limit';
import { MAX_PERSONA_CHARS } from '@/lib/limits';
import { sanitizeStoredSkills } from '@/lib/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function loadSettings(uid) {
  const db = getDb();
  let row = db.prepare('SELECT * FROM user_settings WHERE uid = ?').get(uid);
  if (!row) {
    db.prepare(
      'INSERT INTO user_settings (uid, persona, skills_json, updated_at) VALUES (?, ?, ?, ?)'
    ).run(uid, '', '[]', new Date().toISOString());
    row = db.prepare('SELECT * FROM user_settings WHERE uid = ?').get(uid);
  }
  let skills = [];
  try {
    skills = JSON.parse(row.skills_json || '[]');
  } catch {
    skills = [];
  }
  return { persona: row.persona || '', skills: Array.isArray(skills) ? skills : [] };
}

export const GET = handleApi(async (request) => {
  const user = await requireUser(request);
  ensureUser(user.uid, user.email);
  return json(loadSettings(user.uid));
});

export const PUT = handleApi(async (request) => {
  const user = await requireUser(request);
  enforceRateLimit(`settings:${user.uid}`, 60, 60 * 1000, 'Terlalu banyak permintaan.');

  const body = await readJson(request, 400_000);
  const persona = String(body.persona ?? '').trim().slice(0, MAX_PERSONA_CHARS);
  const skills = sanitizeStoredSkills(body.skills);

  getDb()
    .prepare(
      `INSERT INTO user_settings (uid, persona, skills_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(uid) DO UPDATE SET
         persona = excluded.persona,
         skills_json = excluded.skills_json,
         updated_at = excluded.updated_at`
    )
    .run(user.uid, persona, JSON.stringify(skills), new Date().toISOString());

  return json({ ok: true, persona, skills });
});
