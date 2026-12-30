'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createTelegramSender, dataUrlToBuffer } = require('../telegram.js');

const response = (body = { ok: true }) => ({
  ok: true,
  status: 200,
  json: async () => body,
});

test('data URL ko buffer aur MIME me convert karta hai', () => {
  const result = dataUrlToBuffer('data:text/plain;base64,SGVsbG8=');
  assert.equal(result.mime, 'text/plain');
  assert.equal(result.buffer.toString(), 'Hello');
});

test('text alert JSON body me sirf configured chat ID use karta hai', async () => {
  const calls = [];
  const sender = createTelegramSender({
    token: 'test-token',
    chatId: 'test-chat',
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return response();
    },
  });
  await sender.sendText('Hello admin');
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/sendMessage$/);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    chat_id: 'test-chat',
    text: 'Hello admin',
  });
});

test('document alert multipart form me file bhejta hai', async () => {
  const calls = [];
  const sender = createTelegramSender({
    token: 'test-token',
    chatId: 'test-chat',
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return response();
    },
  });
  await sender.sendFile({
    buffer: Buffer.from('hello'),
    mime: 'text/plain',
    filename: 'note.txt',
    caption: 'User 1D54TD',
  });
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/sendDocument$/);
  const form = calls[0].options.body;
  assert.equal(form.get('chat_id'), 'test-chat');
  assert.equal(form.get('caption'), 'User 1D54TD');
  assert.equal(form.get('document').name, 'note.txt');
});

test('missing credentials par network call nahi hoti', async () => {
  let called = false;
  const sender = createTelegramSender({
    token: '',
    chatId: '',
    fetchImpl: async () => {
      called = true;
      return response();
    },
    logger: { warn: () => {} },
  });
  const result = await sender.sendText('hello');
  assert.equal(result.skipped, true);
  assert.equal(called, false);
});
