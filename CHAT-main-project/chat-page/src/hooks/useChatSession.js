import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

/**
 * Ek chat ka live data (Firestore realtime snapshot) + actions.
 *
 * Messages optimistic hain: send karte hi bubble turant dikhta hai. Optimistic
 * aur Firestore message ki ID same rahti hai, isliye snapshot aate hi wahi
 * bubble replace hota hai — duplicate bubble nahi banta.
 */
const makeMessageId = () =>
  `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

export function useChatSession(chatId) {
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState(chatId ? 'loading' : 'idle');
  const [error, setError] = useState(null);
  const chatIdRef = useRef(chatId);
  const pendingRef = useRef([]); // optimistic (abhi save ho rahe) messages

  useEffect(() => {
    chatIdRef.current = chatId;
  }, [chatId]);

  useEffect(() => {
    if (!chatId) {
      setChat(null);
      setMessages([]);
      setStatus('idle');
      return undefined;
    }
    setChat(null);
    setMessages([]);
    setStatus('loading');
    setError(null);
    pendingRef.current = [];

    const unsubChat = api.subscribeChat(
      chatId,
      (data) => {
        setChat(data);
        setStatus('ready');
      },
      (err) => {
        setError(err);
        setStatus('error');
      },
    );

    // Server list + abhi pending wale messages. IDs same hone ki wajah se
    // snapshot ka saved message aur optimistic message duplicate nahi hote.
    const unsubMessages = api.subscribeMessages(
      chatId,
      (list) => {
        const serverMessages = Array.isArray(list) ? list : [];
        const saved = new Set(serverMessages.map((message) => message.id));
        const stillPending = pendingRef.current.filter((message) => !saved.has(message.id));
        pendingRef.current = stillPending;
        setMessages([...serverMessages, ...stillPending]);
      },
      (err) => {
        setError(err);
        setStatus('error');
      },
    );

    return () => {
      unsubChat?.();
      unsubMessages?.();
    };
  }, [chatId]);

  const send = useCallback(async (payload) => {
    // Ye ID optimistic bubble aur Firestore document dono ke liye use hogi.
    const id = makeMessageId();
    const createdAt = Date.now();
    const optimistic = {
      id,
      from: payload.from === 'support' ? 'support' : 'user',
      text: String(payload.text || '').trim(),
      attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
      replyTo: payload.replyTo || null,
      edited: false,
      status: 'sent',
      createdAt,
      pending: true,
    };

    pendingRef.current = [...pendingRef.current, optimistic];
    setMessages((prev) => [...prev, optimistic]);

    try {
      const saved = await api.sendMessage(chatIdRef.current, {
        ...payload,
        messageId: id,
        createdAt,
      });

      pendingRef.current = pendingRef.current.filter((message) => message.id !== id);
      setMessages((prev) => {
        const without = prev.filter((message) => message.id !== id);
        if (!saved) return without;
        if (without.some((message) => message.id === saved.id)) {
          return without.map((message) =>
            message.id === saved.id ? { ...message, ...saved } : message,
          );
        }
        return [...without, saved];
      });
      return saved;
    } catch (err) {
      const wasPending = pendingRef.current.some((message) => message.id === id);
      pendingRef.current = pendingRef.current.filter((message) => message.id !== id);
      // Snapshot ne saved message pehle se la diya ho to use na hatao.
      setMessages((prev) => (wasPending ? prev.filter((message) => message.id !== id) : prev));
      throw err;
    }
  }, []);

  const edit = useCallback(
    (messageId, text) => api.editMessage(chatIdRef.current, messageId, text),
    [],
  );
  const remove = useCallback(
    (messageId) => api.deleteMessage(chatIdRef.current, messageId),
    [],
  );
  const markRead = useCallback((who) => api.markRead(chatIdRef.current, who), []);

  return { chat, messages, status, error, send, edit, remove, markRead };
}
