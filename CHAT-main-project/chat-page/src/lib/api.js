/**
 * Firebase-only data layer.
 * Sirf Firebase/Firestore connection use hota hai.
 */
import { firebaseConfig, FIREBASE_ATTACHMENT_LIMIT } from './config.js';
import { api as firebaseApi } from './firebaseApi.js';

const api = firebaseApi;
export { api, firebaseConfig };
export const MAX_BYTES = FIREBASE_ATTACHMENT_LIMIT;
