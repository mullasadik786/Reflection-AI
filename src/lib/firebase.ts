import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut as fbSignOut, 
  onAuthStateChanged,
  type User as FirebaseUser,
  signInWithCredential
} from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore, 
  type Firestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';

// Fallback config from provisioned applet if not in env
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyC_bpiaeA0b3ZSu9Fuu-PLbzUijZyGaAeA",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "primordial-mile-497717-r3.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "primordial-mile-497717-r3",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "primordial-mile-497717-r3.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "719677888699",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:719677888699:web:f2c74fed98d40792e2f19e",
};

const customDatabaseId = import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || "ai-studio-8ba925fa-3914-4c9a-91e8-ee73a459ec57";

let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Initialize Firestore with custom database ID if available or standard default
let dbInstance: Firestore;
try {
  if (customDatabaseId && customDatabaseId !== '(default)') {
    dbInstance = getFirestore(app, customDatabaseId);
  } else {
    dbInstance = getFirestore(app);
  }
} catch (e) {
  console.warn('Firestore custom DB init warning, falling back to default db:', e);
  dbInstance = getFirestore(app);
}

export const db = dbInstance;
export { signInWithPopup, fbSignOut, onAuthStateChanged, signInWithCredential };
export type { FirebaseUser };
