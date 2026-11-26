import 'server-only';
import { getDb } from './db';

const nowIso = () => new Date().toISOString();

export function finalizeExchange(
  uid,
  chatId,
  { userContent, fileName, modelId, reply, cost = 0, inputTokens = 0, outputTokens = 0 }
) {
  const db = getDb();
  const now = nowIso();
  const safeCost = Math.max(0, Math.floor(Number(cost) || 0));

  return db.transaction(() => {
    const chat = db.prepare('SELECT * FROM chats WHERE id = ? AND uid = ?').get(chatId, uid);
    if (!chat) return null;

    const user = db.prepare(
      `INSERT INTO chat_messages (chat_id, uid, role, content, model_id, file_name, created_at)
       VALUES (?, ?, 'user', ?, NULL, ?, ?)`
    ).run(chatId, uid, userContent, fileName || null, now);

    const assistant = db.prepare(
      `INSERT INTO chat_messages (chat_id, uid, role, content, model_id, file_name, created_at)
       VALUES (?, ?, 'assistant', ?, ?, NULL, ?)`
    ).run(chatId, uid, reply, modelId, now);

    db.prepare('UPDATE chats SET model_id = ?, updated_at = ? WHERE id = ? AND uid = ?')
      .run(modelId, now, chatId, uid);

    const userRow = db
      .prepare('SELECT credit_balance, credit_capacity FROM users WHERE uid = ?')
      .get(uid);

    let deducted = 0;
    let balance = Number(userRow?.credit_balance) || 0;
    let capacity = Number(userRow?.credit_capacity) || 0;

    if (safeCost > 0 && userRow) {
      deducted = Math.min(safeCost, balance);
      balance = balance - deducted;
      capacity = Math.max(capacity, balance);

      db.prepare(
        'UPDATE users SET credit_balance = ?, credit_capacity = ?, updated_at = ? WHERE uid = ?'
      ).run(balance, capacity, now, uid);

      db.prepare(
        `INSERT INTO credit_transactions
          (uid, model_id, input_tokens, output_tokens, credit_deducted, kind, balance_after, created_at)
         VALUES (?, ?, ?, ?, ?, 'chat', ?, ?)`
      ).run(uid, modelId, inputTokens, outputTokens, deducted, balance, now);
    }

    return {
      deducted,
      balance,
      capacity,
      userMessageId: Number(user.lastInsertRowid),
      assistantMessageId: Number(assistant.lastInsertRowid),
      chat: db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId),
    };
  })();
}
