import 'server-only';
import crypto from 'node:crypto';
import { getDb } from './db';
import { MAX_CHAT_TITLE, MAX_HISTORY_MESSAGES } from './limits';

const nowIso = () => new Date().toISOString();

export function makeTitle(message) {
  const clean = String(message || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Chat Baru';
  return clean.length > MAX_CHAT_TITLE ? `${clean.slice(0, MAX_CHAT_TITLE)}...` : clean;
}

export function listChats(uid, limit = 100) {
  return getDb()
    .prepare(
      `SELECT id, title, model_id, created_at, updated_at
       FROM chats WHERE uid = ? ORDER BY updated_at DESC LIMIT ?`
    )
    .all(uid, Math.min(Math.max(limit, 1), 200));
}

export function getChat(uid, chatId) {
  return (
    getDb().prepare('SELECT * FROM chats WHERE id = ? AND uid = ?').get(chatId, uid) || null
  );
}

export function getChatWithMessages(uid, chatId) {
  const db = getDb();
  const chat = getChat(uid, chatId);
  if (!chat) return null;
  const messages = db
    .prepare(
      `SELECT id, role, content, model_id, file_name, created_at
       FROM chat_messages WHERE chat_id = ? AND uid = ? ORDER BY id ASC`
    )
    .all(chatId, uid);
  return { ...chat, messages };
}

export function getRecentMessages(uid, chatId, limit = MAX_HISTORY_MESSAGES) {
  const rows = getDb()
    .prepare(
      `SELECT role, content FROM chat_messages
       WHERE chat_id = ? AND uid = ? ORDER BY id DESC LIMIT ?`
    )
    .all(chatId, uid, Math.min(Math.max(limit, 1), 50));
  return rows.reverse();
}

export function getOrCreateChat(uid, chatId, firstMessage, modelId) {
  const db = getDb();
  const now = nowIso();

  return db.transaction(() => {
    if (chatId) {
      const existing = db
        .prepare('SELECT * FROM chats WHERE id = ? AND uid = ?')
        .get(chatId, uid);
      if (!existing) return null;
      return existing;
    }

    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO chats (id, uid, title, model_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, uid, makeTitle(firstMessage), modelId, now, now);
    return db.prepare('SELECT * FROM chats WHERE id = ?').get(id);
  })();
}

export function saveExchange(uid, chatId, { userContent, fileName, modelId, reply }) {
  const db = getDb();
  const now = nowIso();

  return db.transaction(() => {
    const chat = db.prepare('SELECT * FROM chats WHERE id = ? AND uid = ?').get(chatId, uid);
    if (!chat) return null;

    const user = db.prepare(
      `INSERT INTO chat_messages (chat_id, uid, role, content, model_id, file_name, created_at)
       VALUES (?, ?, 'user', ?, ?, ?, ?)`
    ).run(chatId, uid, userContent, null, fileName || null, now);

    const assistant = db.prepare(
      `INSERT INTO chat_messages (chat_id, uid, role, content, model_id, file_name, created_at)
       VALUES (?, ?, 'assistant', ?, ?, NULL, ?)`
    ).run(chatId, uid, reply, modelId, now);

    db.prepare('UPDATE chats SET model_id = ?, updated_at = ? WHERE id = ? AND uid = ?')
      .run(modelId, now, chatId, uid);

    return {
      userMessageId: Number(user.lastInsertRowid),
      assistantMessageId: Number(assistant.lastInsertRowid),
      chat: db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId),
    };
  })();
}

export function renameChat(uid, chatId, title) {
  getDb()
    .prepare('UPDATE chats SET title = ?, updated_at = ? WHERE id = ? AND uid = ?')
    .run(makeTitle(title), nowIso(), chatId, uid);
}

export function deleteChat(uid, chatId) {
  const db = getDb();
  return db.transaction(() => {
    const result = db.prepare('DELETE FROM chats WHERE id = ? AND uid = ?').run(chatId, uid);
    if (result.changes > 0) {
      db.prepare('DELETE FROM chat_messages WHERE chat_id = ? AND uid = ?').run(chatId, uid);
    }
    return result.changes > 0;
  })();
}

export function clearChats(uid) {
  const db = getDb();
  return db.transaction(() => {
    db.prepare('DELETE FROM chat_messages WHERE uid = ?').run(uid);
    const result = db.prepare('DELETE FROM chats WHERE uid = ?').run(uid);
    return result.changes;
  })();
}
