import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const globalForAdmin = globalThis;

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT.replace(/\\n/g, '\n'));
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT bukan JSON valid.');
    }
  }

  const configured = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './secrets/serviceAccountKey.json';
  const filePath = path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    throw new Error('Service account Firebase tidak ditemukan. Isi FIREBASE_SERVICE_ACCOUNT atau FIREBASE_SERVICE_ACCOUNT_PATH.');
  }
}

export function getAdminAuth() {
  if (!globalForAdmin.__deepchatAdminApp) {
    const existing = getApps()[0];
    globalForAdmin.__deepchatAdminApp =
      existing || initializeApp({ credential: cert(loadServiceAccount()) });
  }
  return getAuth(globalForAdmin.__deepchatAdminApp);
}
