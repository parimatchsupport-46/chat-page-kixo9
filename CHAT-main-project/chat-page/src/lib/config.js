/**
 * Firebase web config — dono apps me same project use hota hai.
 * Firebase web config browser me visible hoti hai; security Firestore rules se hoti hai.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyDZua1VMuclgOjICAIzm0zYM6hu-xPN3NU',
  authDomain: 'chat-kixo9.firebaseapp.com',
  projectId: 'chat-kixo9',
  storageBucket: 'chat-kixo9.firebasestorage.app',
  messagingSenderId: '325568378715',
  appId: '1:325568378715:web:2c436275dd966eedea8c7e',
};

/** Attachment limits for Firestore message documents and chunks. */
export const FIREBASE_ATTACHMENT_LIMIT = 6 * 1024 * 1024; // 6 MB per file
export const INLINE_ATTACHMENT_LIMIT = 600 * 1024;
export const CHUNK_CHARS = 300 * 1024;
