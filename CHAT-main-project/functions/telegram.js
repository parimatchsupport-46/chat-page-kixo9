'use strict';

const { Buffer } = require('node:buffer');

const DEFAULT_TIMEOUT_MS = 15000;

/**
 * Telegram API helper. Token/chat ID ko kabhi log ya client code me store
 * nahi kiya jata; caller runtime secrets se values deta hai.
 */
async function callTelegram({
  token,
  chatId,
  method,
  body,
  form,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  if (!token || !chatId) throw new Error('Telegram credentials are not configured');
  if (typeof fetchImpl !== 'function') throw new Error('Fetch is not available');

  const response = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    ...(form
      ? { body: form }
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    const error = new Error(data.description || `Telegram request failed (${response.status})`);
    error.status = response.status;
    error.retryAfter = data.parameters?.retry_after;
    throw error;
  }
  return data;
}

function createTelegramSender({
  token,
  chatId,
  fetchImpl = globalThis.fetch,
  logger = console,
}) {
  const config = () => {
    const cleanToken = String(token || '').trim();
    const cleanChatId = String(chatId || '').trim();
    if (!cleanToken || !cleanChatId) {
      logger.warn('Telegram notifications skipped: credentials are not configured');
      return null;
    }
    return { token: cleanToken, chatId: cleanChatId };
  };

  const sendText = async (value) => {
    const cfg = config();
    if (!cfg) return { skipped: true };
    return callTelegram({
      ...cfg,
      method: 'sendMessage',
      body: { chat_id: cfg.chatId, text: String(value || '').slice(0, 4000) },
      fetchImpl,
    });
  };

  const sendFile = async ({ buffer, mime, filename, kind = 'file', caption = '' }) => {
    const cfg = config();
    if (!cfg) return { skipped: true };
    const data = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || []);
    if (!data.length) throw new Error('Attachment is empty');

    const cleanMime = String(mime || 'application/octet-stream');
    const isImage = kind === 'image' && !/^image\/gif/i.test(cleanMime);
    const field = isImage ? 'photo' : 'document';
    const form = new FormData();
    form.append('chat_id', cfg.chatId);
    if (caption) form.append('caption', String(caption).slice(0, 1000));
    form.append(
      field,
      new Blob([data], { type: cleanMime }),
      String(filename || (isImage ? 'photo.jpg' : 'file')),
    );

    return callTelegram({
      ...cfg,
      method: isImage ? 'sendPhoto' : 'sendDocument',
      form,
      fetchImpl,
    });
  };

  return { sendText, sendFile };
}

/** Data URL ko Buffer + MIME me convert karta hai. */
function dataUrlToBuffer(dataUrl) {
  const value = String(dataUrl || '');
  const comma = value.indexOf(',');
  if (!/^data:/i.test(value) || comma < 0) throw new Error('Invalid attachment data URL');
  const meta = value.slice(5, comma);
  if (!/(?:^|;)base64$/i.test(meta)) throw new Error('Attachment is not base64 encoded');
  const mime = meta.split(';')[0] || 'application/octet-stream';
  const buffer = Buffer.from(value.slice(comma + 1), 'base64');
  if (!buffer.length) throw new Error('Attachment is empty');
  return { buffer, mime };
}

module.exports = { callTelegram, createTelegramSender, dataUrlToBuffer };
