import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import {
  ONBOARD_KEY,
  PROFILE_KEY,
  UID_KEY,
  labelOfLanguage,
  labelOfProblem,
} from '../data/constants.js';
import { isUid, makeUid } from '../lib/uid.js';

const CHAT_KEY = 'helpcenter.guest.chat.v1';
// Old handoff profiles already stored in a browser can still be reused.
const LEGACY_PROFILE_KEY = 'helpcenter.secure.profile.v1';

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
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/** Read an existing profile without calling the removed VPS handoff API. */
const readProfile = () => {
  for (const key of [PROFILE_KEY, LEGACY_PROFILE_KEY]) {
    try {
      const profile = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (profile) return profile;
    } catch {
      /* try the next storage key */
    }
  }
  return null;
};

const profileRequiredError = () =>
  new Error('A valid chat profile is required to start a new chat.');

/** Popup se chuni hui problem ka message. */
const problemMessage = (uid, problemId) => ({
  from: 'user',
  text: `User ID: ${uid}\nProblem: ${labelOfProblem(problemId)}`,
  attachments: [],
  replyTo: null,
});

/** Language chunne ke baad ka message. */
const languageMessage = (langId) => ({
  from: 'user',
  text: `Language: ${labelOfLanguage(langId)}`,
  attachments: [],
  replyTo: null,
});

export function useGuestSession() {
  const [uid, setUid] = useState(() => readKey(UID_KEY));
  const [session, setSession] = useState(null); // { chatId, profile }
  const [step, setStep] = useState('loading'); // loading | profile | problem | chat | language | error
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const busyRef = useRef(false);

  useEffect(() => {
    let alive = true;
    if (busyRef.current) return undefined;
    busyRef.current = true;
    setError(null);

    const run = async () => {
      try {
        let myUid = readKey(UID_KEY);
        if (!isUid(myUid)) {
          myUid = makeUid();
          writeKey(UID_KEY, myUid);
        }
        if (!alive) return;
        setUid(myUid);

        const profile = readProfile();
        const saved = readOnboard();
        const savedChatId = readKey(CHAT_KEY);

        // Purana chat hai to popup dobara nahi; saved chat resume karo.
        if (saved?.problem && savedChatId) {
          try {
            const chat = await api.getChat(savedChatId);
            if (alive && chat?.id) {
              setSession({ chatId: chat.id, profile: chat.profile || {} });
              setStep(saved.language ? 'chat' : 'language');
              return;
            }
          } catch {
            /* chat delete ho gayi — naya banayenge */
          }
        }

        if (!alive) return;
        if (!profile) {
          setStep('profile');
          return;
        }
        setStep('problem');
      } catch (err) {
        if (!alive) return;
        setError(err);
        setStep('error');
      } finally {
        busyRef.current = false;
      }
    };

    run();
    return () => {
      alive = false;
      busyRef.current = false;
    };
  }, [attempt]);

  /** Profile form se details save karke existing ProblemGate kholo. */
  const saveProfile = useCallback((profile) => {
    try {
      sessionStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      const err = new Error('Please enable browser session storage to save your profile.');
      setError(err);
      throw err;
    }
    setError(null);
    setStep('problem');
  }, []);

  /* Problem chuni: existing profile ke saath nayi owned chat banao. */
  const chooseProblem = useCallback(
    async (problemId) => {
      setBusy(true);
      setError(null);
      try {
        const myUid = uid || readKey(UID_KEY);
        const profile = readProfile();
        if (!profile) throw profileRequiredError();
        const chat = await api.upsertChat(profile);
        writeKey(CHAT_KEY, chat.id);
        writeKey(
          ONBOARD_KEY,
          JSON.stringify({ uid: myUid, problem: problemId, language: '', at: Date.now() }),
        );

        await api.sendMessages(chat.id, [problemMessage(myUid, problemId)]);

        setSession({ chatId: chat.id, profile: chat.profile || {} });
        setStep('language');
      } catch (err) {
        setError(err);
      } finally {
        setBusy(false);
      }
    },
    [uid],
  );

  /* Language chuni: selection message. */
  const chooseLanguage = useCallback(
    async (langId) => {
      setBusy(true);
      setError(null);
      try {
        const current = readOnboard() || {};
        writeKey(ONBOARD_KEY, JSON.stringify({ ...current, language: langId }));
        const chatId = session?.chatId || readKey(CHAT_KEY);
        await api.sendMessages(chatId, [languageMessage(langId)]);
        setStep('chat');
      } catch (err) {
        setError(err);
      } finally {
        setBusy(false);
      }
    },
    [session],
  );

  /** Start a new chat — purana local session/profile clear karo. */
  const restart = useCallback(() => {
    [UID_KEY, CHAT_KEY, ONBOARD_KEY, PROFILE_KEY, LEGACY_PROFILE_KEY].forEach(removeKey);
    setUid('');
    setSession(null);
    setStep('loading');
    setAttempt((n) => n + 1);
  }, []);

  const retry = useCallback(() => {
    setStep('loading');
    setAttempt((n) => n + 1);
  }, []);

  return { uid, session, step, error, busy, chooseProblem, chooseLanguage, saveProfile, restart, retry };
}
