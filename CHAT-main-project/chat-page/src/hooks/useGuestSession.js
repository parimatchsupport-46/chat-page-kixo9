import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { ONBOARD_KEY, UID_KEY, labelOfLanguage, labelOfProblem } from '../data/constants.js';
import { isUid, makeUid } from '../lib/uid.js';

const CHAT_KEY = 'helpcenter.guest.chat.v1';

const readKey = (key) => {
  try {
    return sessionStorage.getItem(key) || '';
  } catch {
    return '';
  }
};

const writeKey = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
};

const removeKey = (key) => {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};

const readOnboard = () => {
  try {
    const raw = sessionStorage.getItem(ONBOARD_KEY);
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
};

const problemMessage = (uid, problemId) => ({
  from: 'user',
  text: `User ID: ${uid}\nProblem: ${labelOfProblem(problemId)}`,
  attachments: [],
  replyTo: null,
});

const languageMessage = (langId) => ({
  from: 'user',
  text: `Language: ${labelOfLanguage(langId)}`,
  attachments: [],
  replyTo: null,
});

/**
 * Firebase-only guest session with the two requested popups.
 *
 * 1. Auto UID + Problem popup.
 * 2. Problem selection message, phir Language popup.
 * 3. Language selection message, phir normal chat.
 *
 * Chat UID/chat ID sessionStorage me rehte hain; profile form, VPS aur
 * handoff/backend integrations wapas nahi aate.
 */
export function useGuestSession() {
  const [uid, setUid] = useState(() => readKey(UID_KEY));
  const [session, setSession] = useState(null); // { chatId, profile }
  const [step, setStep] = useState('loading'); // loading | problem | language | chat | error
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const bootRef = useRef(null);
  const bootGenerationRef = useRef(0);
  const busyRef = useRef(false);

  useEffect(() => {
    let alive = true;
    const generation = bootGenerationRef.current;
    setError(null);

    // StrictMode ke double effect me bhi ek hi boot promise share hota hai.
    if (!bootRef.current) {
      bootRef.current = (async () => {
        const active = () => generation === bootGenerationRef.current;
        let myUid = readKey(UID_KEY);
        if (!isUid(myUid)) {
          myUid = makeUid();
          writeKey(UID_KEY, myUid);
        }
        if (!active()) return null;

        const savedChatId = readKey(CHAT_KEY);
        let onboard = readOnboard();
        let chat = null;
        if (savedChatId) {
          chat = await api.getChat(savedChatId);
          if (!active()) return null;
        }

        if (!chat) {
          // Nayi guest chat background me banti hai; popup ke baad usme messages jate hain.
          chat = await api.createGuestChat(myUid);
          if (!active()) return null;
          writeKey(CHAT_KEY, chat.id);
          if (onboard) {
            removeKey(ONBOARD_KEY);
            onboard = null;
          }
        }

        const sessionUid = chat.userUid || myUid;
        if (onboard && (onboard.uid !== sessionUid || !onboard.problem)) {
          removeKey(ONBOARD_KEY);
          onboard = null;
        }
        if (!active()) return null;

        return {
          uid: sessionUid,
          session: {
            chatId: chat.id,
            profile: chat.profile || { userUid: sessionUid },
          },
          step: onboard?.problem ? (onboard.language ? 'chat' : 'language') : 'problem',
        };
      })();
    }

    bootRef.current
      .then((result) => {
        if (!alive || !result || generation !== bootGenerationRef.current) return;
        setUid(result.uid);
        setSession(result.session);
        setStep(result.step);
      })
      .catch((err) => {
        if (!alive || generation !== bootGenerationRef.current) return;
        setError(err);
        setStep('error');
      });

    return () => {
      alive = false;
    };
  }, [attempt]);

  const chooseProblem = useCallback(
    async (problemId) => {
      // Gate ka busy state async update hone se pehle bhi double submit rokta hai.
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      try {
        const myUid = uid || readKey(UID_KEY);
        let chat = session;
        let chatId = session?.chatId || readKey(CHAT_KEY);
        if (!chatId) {
          chat = await api.createGuestChat(myUid);
          chatId = chat.id;
          writeKey(CHAT_KEY, chatId);
        }

        await api.sendMessage(chatId, problemMessage(myUid, problemId));
        writeKey(
          ONBOARD_KEY,
          JSON.stringify({ uid: myUid, problem: problemId, language: '', at: Date.now() }),
        );
        setSession((current) =>
          current || { chatId, profile: chat?.profile || { userUid: myUid } },
        );
        setStep('language');
      } catch (err) {
        setError(err);
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [session, uid],
  );

  const chooseLanguage = useCallback(
    async (langId) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      try {
        const chatId = session?.chatId || readKey(CHAT_KEY);
        if (!chatId) throw new Error('Chat session unavailable. Please try again.');
        await api.sendMessage(chatId, languageMessage(langId));
        const current = readOnboard() || {};
        writeKey(
          ONBOARD_KEY,
          JSON.stringify({ ...current, uid: current.uid || uid, language: langId }),
        );
        setSession((currentSession) =>
          currentSession || { chatId, profile: { userUid: uid } },
        );
        setStep('chat');
      } catch (err) {
        setError(err);
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [session, uid],
  );

  const restart = useCallback(() => {
    bootGenerationRef.current += 1;
    bootRef.current = null;
    busyRef.current = false;
    [UID_KEY, CHAT_KEY, ONBOARD_KEY].forEach(removeKey);
    setUid('');
    setSession(null);
    setStep('loading');
    setError(null);
    setBusy(false);
    setAttempt((value) => value + 1);
  }, []);

  const retry = useCallback(() => {
    bootGenerationRef.current += 1;
    bootRef.current = null;
    busyRef.current = false;
    setStep('loading');
    setError(null);
    setBusy(false);
    setAttempt((value) => value + 1);
  }, []);

  return {
    uid,
    session,
    step,
    error,
    busy,
    chooseProblem,
    chooseLanguage,
    restart,
    retry,
  };
}
