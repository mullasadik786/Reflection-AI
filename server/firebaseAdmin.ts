import { initializeApp, getApps, getApp, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'primordial-mile-497717-r3';

let appInstance: App;
if (!getApps().length) {
  try {
    appInstance = initializeApp({
      projectId: projectId,
    });
    console.log(`[Firebase Admin] Initialized for project: ${projectId}`);
  } catch (error) {
    console.error('[Firebase Admin] Initialization error:', error);
    appInstance = getApps()[0];
  }
} else {
  appInstance = getApp();
}

export const adminAuth = getAuth(appInstance);

// Support custom database if specified
const customDbId = process.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || 'ai-studio-8ba925fa-3914-4c9a-91e8-ee73a459ec57';
export const adminDb: Firestore = (customDbId && customDbId !== '(default)') 
  ? getFirestore(appInstance, customDbId)
  : getFirestore(appInstance);

/**
 * Strict undefined-stripping utility (Zero-Crash Payload Hygiene)
 */
export function sanitizeFirestorePayload<T extends Record<string, any>>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;
  return JSON.parse(JSON.stringify(obj, (_, value) => (value === undefined ? null : value)));
}

