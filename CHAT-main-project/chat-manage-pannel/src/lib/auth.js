/** ADMIN AUTH — Firebase Authentication (email + password) only. */

/** Kaun admin panel khol sakta hai — Firebase user ke UID. */
export const ALLOWED_UIDS = ['SDjExWySqgNIEH1qb3KG0Zmxe912'];

export const authErrorMessage = (code) => {
  const map = {
    'auth/invalid-email': 'Email address theek nahi hai',
    'auth/user-disabled': 'Ye account band kar diya gaya hai',
    'auth/user-not-found': 'Is email ka koi account nahi hai',
    'auth/wrong-password': 'Password galat hai',
    'auth/invalid-credential': 'Email ya password galat hai',
    'auth/invalid-login-credentials': 'Email ya password galat hai',
    'auth/too-many-requests': 'Bahut zyada koshish — thodi der baad try karo',
    'auth/network-request-failed': 'Internet/Firebase se connect nahi ho paya',
    'auth/operation-not-allowed':
      'Firebase me Email/Password login ON nahi hai (Console → Authentication → Sign-in method)',
    'auth/configuration-not-found':
      'Firebase Authentication set up nahi hai (Console → Authentication → Get started)',
  };
  return map[code] || 'Login nahi ho paya — dobara try karo';
};

const shapeUser = (user) => ({
  uid: user.uid,
  email: user.email || '',
  name: user.displayName || 'Admin',
});

const getFirebaseApp = async () => {
  const { getApps, initializeApp } = await import('firebase/app');
  const { firebaseConfig } = await import('./config.js');
  return getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
};

/** Firebase saved session check. Return: { status: 'in' | 'out' | 'blocked', user? }. */
export const checkSession = async () => {
  const { getAuth, onAuthStateChanged, signOut } = await import('firebase/auth');
  const app = await getFirebaseApp();
  const auth = getAuth(app);
  const firebaseUser = await new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, (user) => {
      stop();
      resolve(user);
    });
  });

  if (!firebaseUser) return { status: 'out' };
  if (!ALLOWED_UIDS.includes(firebaseUser.uid)) {
    await signOut(auth);
    return { status: 'blocked' };
  }
  return { status: 'in', user: shapeUser(firebaseUser) };
};

/** Email + password se Firebase login. */
export const signIn = async (email, password) => {
  const { getAuth, signInWithEmailAndPassword, signOut } = await import('firebase/auth');
  const app = await getFirebaseApp();
  const auth = getAuth(app);

  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (!ALLOWED_UIDS.includes(cred.user.uid)) {
      await signOut(auth);
      return { status: 'blocked' };
    }
    return { status: 'in', user: shapeUser(cred.user) };
  } catch (err) {
    throw new Error(authErrorMessage(err?.code));
  }
};

export const signOutAdmin = async () => {
  try {
    const { getAuth, signOut } = await import('firebase/auth');
    const app = await getFirebaseApp();
    await signOut(getAuth(app));
  } catch {
    /* ignore */
  }
};

/** Support avatar ke saath admin ka pehla akshar. */
export const adminInitials = (user) => {
  const source = (user?.name || user?.email || 'A').trim();
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('');
  return letters || 'A';
};
