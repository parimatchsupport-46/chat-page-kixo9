'use strict';

const { Buffer } = require('node:buffer');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { logger } = require('firebase-functions');
const { createTelegramSender, dataUrlToBuffer } = require('./telegram.js');

// Actual values Firebase Secret Manager me rahengi; code/ZIP me kuch bhi hardcode nahi.
const botToken = defineSecret('TELEGRAM_BOT_TOKEN');
const telegramChatId = defineSecret('TELEGRAM_CHAT_ID');
const secrets = [botToken, telegramChatId];

if (getApps().length === 0) initializeApp();
const db = getFirestore();

const clean = (value) => String(value ?? '').trim();
const userLabel = (chat) => clean(chat?.userUid) || clean(chat?.profile?.name) || 'Guest';
const notificationKey = (...parts) => parts.join('_').replace(/[^A-Za-z0-9_-]/g, '_');
const notificationRef = (key) => db.collection('telegramNotifications').doc(key);

function getSender() {
  try {
    const token = botToken.value();
    const chatId = telegramChatId.value();
    if (!token || !chatId) {
      logger.warn('Telegram notifications skipped: secrets are not configured');
      return null;
    }
    return createTelegramSender({ token, chatId, logger });
  } catch {
    logger.warn('Telegram notifications skipped: secrets are unavailable');
    return null;
  }
}

/** Firestore trigger retries/duplicate events par ek hi notification key claim karta hai. */
async function claimNotification(key) {
  const ref = notificationRef(key);
  const claimed = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.data() || {};
    if (data.status === 'sent') return false;
    if (
      data.status === 'processing' &&
      Date.now() - Number(data.startedAt || 0) < 5 * 60 * 1000
    ) {
      return false;
    }
    transaction.set(
      ref,
      {
        status: 'processing',
        startedAt: Date.now(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    return true;
  });
  return claimed ? ref : null;
}

async function runNotification(key, action) {
  const ref = await claimNotification(key);
  if (!ref) return;
  try {
    await action();
    await ref.update({
      status: 'sent',
      sentAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      error: FieldValue.delete(),
    });
  } catch (error) {
    // Token ya request URL error logs/ZIP me na jaye; sirf generic status rakhein.
    await ref
      .update({
        status: 'failed',
        error: 'Telegram delivery failed',
        updatedAt: FieldValue.serverTimestamp(),
      })
      .catch(() => {});
    const safeError = new Error('Telegram delivery failed');
    safeError.status = error?.status;
    throw safeError;
  }
}

function chatDetails(chat, chatId) {
  return [
    `👤 User: ${userLabel(chat)}`,
    clean(chat?.userUid) ? `🆔 User ID: ${clean(chat.userUid)}` : '',
    `🔑 Chat: ${chatId}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function handleNewChat(event) {
  const chat = event.data?.data();
  if (!chat || (!chat.userUid && !chat.profile)) return;
  const sender = getSender();
  if (!sender) return;

  const chatId = event.params.chatId;
  const lines = ['🆕 New user', chatDetails(chat, chatId)];
  if (clean(chat.profile?.project)) lines.push(`Project: ${clean(chat.profile.project)}`);
  await runNotification(notificationKey('chat', chatId), () =>
    sender.sendText(lines.join('\n')),
  );
}

function mimeFromHead(head) {
  return /^data:([^;,]+)/i.exec(String(head || ''))?.[1] || 'application/octet-stream';
}

/** Inline data URL ya chunked Firestore parts se file ka data wapas laata hai. */
async function readAttachment(chatId, messageId, attachment) {
  if (attachment.dataUrl) {
    const parsed = dataUrlToBuffer(attachment.dataUrl);
    return { ...parsed, mime: clean(attachment.mime) || parsed.mime };
  }
  if (!attachment.chunked) return null;

  // Sirf owner par single-field query; baaki filters memory me, taaki composite index na chahiye.
  const snapshot = await db
    .collection('chats')
    .doc(chatId)
    .collection('messages')
    .where('owner', '==', messageId)
    .get();
  if (snapshot.empty) return null;

  const parts = snapshot.docs
    .map((document) => document.data())
    .filter((part) => part.part === true && part.attId === attachment.id)
    .sort((a, b) => Number(a.idx || 0) - Number(b.idx || 0));
  const base64 = parts.map((part) => part.data || '').join('');
  if (!base64) return null;
  const buffer = Buffer.from(base64, 'base64');
  if (!buffer.length) return null;
  return {
    buffer,
    mime: clean(attachment.mime) || mimeFromHead(attachment.head),
  };
}

async function handleUserMessage(event) {
  const message = event.data?.data();
  if (!message || message.part === true || message.from !== 'user') return;

  const text = clean(message.text);
  const attachments = Array.isArray(message.attachments) ? message.attachments : [];
  if (!text && !attachments.length) return;

  // Problem/language onboarding messages new-user alert ke saath duplicate noise na banen.
  if (/^(?:User ID:[\s\S]*\nProblem:|Language: )/i.test(text)) return;

  const chatId = event.params.chatId;
  const messageId = event.params.messageId;
  const chatSnapshot = await db.doc(`chats/${chatId}`).get();
  const chat = chatSnapshot.exists ? chatSnapshot.data() : {};
  const sender = getSender();
  if (!sender) return;
  const uid = userLabel(chat);

  if (text) {
    await runNotification(notificationKey('message-text', chatId, messageId), () =>
      sender.sendText(
        ['📩 Message received', `👤 User: ${uid}`, `🔑 Chat: ${chatId}`, '', text].join('\n'),
      ),
    );
  }

  for (let index = 0; index < attachments.length; index += 1) {
    const attachment = attachments[index];
    let file;
    try {
      file = await readAttachment(chatId, messageId, attachment);
    } catch {
      logger.warn('Telegram attachment skipped: data could not be read');
      continue;
    }
    if (!file) {
      logger.warn('Telegram attachment skipped: data unavailable');
      continue;
    }
    const attachmentId = clean(attachment.id) || String(index);
    await runNotification(
      notificationKey('message-file', chatId, messageId, attachmentId),
      () =>
        sender.sendFile({
          ...file,
          kind: attachment.kind,
          filename: attachment.name,
          caption: `User ID: ${uid}`,
        }),
    );
  }
}

exports.telegramNewChat = onDocumentCreated(
  { document: 'chats/{chatId}', secrets },
  handleNewChat,
);

exports.telegramUserMessage = onDocumentCreated(
  { document: 'chats/{chatId}/messages/{messageId}', secrets },
  handleUserMessage,
);
