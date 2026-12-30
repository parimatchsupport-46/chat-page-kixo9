/**
 * Firebase-only data layer.
 * Local dev-server fallback aur VPS integrations remove kar diye gaye hain.
 */
import { firebaseConfig, FIREBASE_ATTACHMENT_LIMIT } from './config.js';
import { api as firebaseApi } from './firebaseApi.js';

const api = firebaseApi;
export { api, firebaseConfig };
export const MAX_BYTES = FIREBASE_ATTACHMENT_LIMIT;
