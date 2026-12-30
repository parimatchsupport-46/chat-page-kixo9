import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { UID_KEY } from '../data/constants.js';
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

/**
 * Direct guest session: koi profile/details form nahi.
 * Pehle auto UID banti hai, phir saved chat resume ya nayi Firebase chat banti hai.
 */
export function useGuestSession() {
  const [uid, setUid] = useState(() => readKey(UID_KEY));
  const [session, setSession] = useState(null); // { chatId, profile }
  const [step, setStep] = useState('loading'); // loading | chat | error
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // StrictMode ke double effect me bhi ek hi boot promise share hota hai.
  const bootRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setError(null);

    if (!bootRef.current) {
      bootRef.current = (async () => {
        let myUid = readKey(UID_KEY);
        if (!isUid(myUid)) {
          myUid = makeUid();
          writeKey(UID_KEY, myUid);
        }

        const savedChatId = readKey(CHAT_KEY);
        let chat = null;
        if (savedChatId) {
          chat = await api.getChat(savedChatId);
        }
        if (!chat) {
          chat = await api.createGuestChat(myUid);
          writeKey(CHAT_KEY, chat.id);
        }

        return {
          uid: chat.userUid || myUid,
          session: {
            chatId: chat.id,
            profile: chat.profile || { userUid: chat.userUid || myUid },
          },
        };
      })();
    }

    bootRef.current
      .then(({ uid: myUid, session: nextSession }) => {
        if (!alive) return;
        setUid(myUid);
        setSession(nextSession);
        setStep('chat');
      })
      .catch((err) => {
        if (!alive) return;
        setError(err);
        setStep('error');
      });

    return () => {
      alive = false;
    };
  }, [attempt]);

  const restart = useCallback(() => {
    [UID_KEY, CHAT_KEY].forEach(removeKey);
    bootRef.current = null;
    setUid('');
    setSession(null);
    setStep('loading');
    setAttempt((value) => value + 1);
  }, []);

  const retry = useCallback(() => {
    bootRef.current = null;
    setStep('loading');
    setAttempt((value) => value + 1);
  }, []);

  return { uid, session, step, error, restart, retry };
}
