import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const globalForAdmin = globalThis;

function fromEnvJson() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;

  // Coba validdi JSON dulu: private_key berisi escape "\n" yang sudah benar secara
  // JSON, dan JSON.parse langsung mengubahnya menjadi newline asli. Abaikan replace
  // secara prematur karena itu akan memecah JSON yang valid.
  const candidates = [raw, raw.replace(/\\n/g, '\n')];
  let lastError = null;
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (
        parsed &&
        typeof parsed.private_key === 'string' &&
        parsed.private_key.includes('\\n')
      ) {
        lastError = new Error('private_key masih memakai literal \\n');
        continue;
      }
      return parsed;
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(
    'FIREBASE_SERVICE_ACCOUNT tidak bisa di-parse sebagai JSON. ' +
      'Cara paling mudah di Railway: set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, ' +
      'dan FIREBASE_PRIVATE_KEY secara terpisah (aman untuk key multiline).'
  );
}

function fromEnvParts() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey.replace(/\\n/g, '\n'),
      private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID || '',
    };
  }
  return null;
}

function fromFile() {
  const configured =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './secrets/serviceAccountKey.json';
  const filePath = path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function loadServiceAccount() {
  const sources = [
    { name: 'FIREBASE_SERVICE_ACCOUNT', load: fromEnvJson },
    {
      name: 'FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY',
      load: fromEnvParts,
    },
    { name: 'FIREBASE_SERVICE_ACCOUNT_PATH / secrets/serviceAccountKey.json', load: fromFile },
  ];

  for (const source of sources) {
    try {
      const account = source.load();
      if (account && account.project_id && account.client_email && account.private_key) {
        console.log(`[firebase-admin] Service account dimuat dari ${source.name}.`);
        return account;
      }
    } catch (error) {
      console.error(
        `[firebase-admin] Gagal memuat service account dari ${source.name}:`,
        error?.message || String(error)
      );
    }
  }

  throw new Error(
    'Service account Firebase tidak ditemukan. Di Railway, set environment variable ' +
      'FIREBASE_SERVICE_ACCOUNT (isi lengkap file serviceAccountKey.json) ATAU set ' +
      'FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, dan FIREBASE_PRIVATE_KEY secara terpisah.'
  );
}

export function getAdminAuth() {
  if (!globalForAdmin.__deepchatAdminApp) {
    const existing = getApps()[0];
    globalForAdmin.__deepchatAdminApp =
      existing || initializeApp({ credential: cert(loadServiceAccount()) });
  }
  return getAuth(globalForAdmin.__deepchatAdminApp);
}