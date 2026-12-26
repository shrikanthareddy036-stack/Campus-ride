import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyATsEqQhUrYO34fhFvu8Tdl9FBv0FNyOpA',
  authDomain: 'campusride-8b559.firebaseapp.com',
  projectId: 'campusride-8b559',
  storageBucket: 'campusride-8b559.firebasestorage.app',
  messagingSenderId: '467739725978',
  appId: '1:467739725978:web:0c4b285b335623e17ccf23',
  measurementId: 'G-LN9718QB3J',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Initialize Analytics only in supported browser environments
if (typeof window !== 'undefined') {
  void isSupported()
    .then((supported) => {
      if (supported) {
        try {
          getAnalytics(app);
        } catch {
          // Ignore analytics errors (e.g., ad blockers or restricted iframes)
        }
      }
    })
    .catch(() => {
      // Ignore analytics support check errors
    });
}

function waitForInitialAuthState(): Promise<User | null> {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        unsubscribe();
        resolve(currentUser);
      },
      () => {
        unsubscribe();
        resolve(null);
      }
    );
  });
}

function formatAuthError(error: unknown, fallback: string): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';

  if (code.includes('popup-closed-by-user')) {
    return 'Google Sign-In was cancelled. Tap Continue with Google to try again.';
  }
  if (code.includes('cancelled-popup-request')) {
    return 'Another sign-in window is already open. Complete or close it and try again.';
  }
  if (code.includes('popup-blocked')) {
    return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (code.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized for Google Sign-In. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (
    code.includes('operation-not-allowed') ||
    code.includes('configuration-not-found') ||
    code.includes('admin-restricted-operation')
  ) {
    return 'Google Sign-In is disabled in Firebase Authentication. Enable it in Firebase Console → Authentication → Sign-in method → Google.';
  }
  if (code.includes('network-request-failed')) {
    return 'Network error while connecting to Firebase Authentication. Please check your internet connection and retry.';
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Signs the user in with Google via Firebase Authentication popup.
 */
export async function signInWithGoogle(): Promise<User> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return credential.user;
  } catch (error) {
    throw new Error(formatAuthError(error, 'Could not complete Google Sign-In. Please try again.'));
  }
}

/**
 * Signs out the current Firebase Auth session.
 */
export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Firebase signOut error:', error);
  }
}

/**
 * Returns the currently signed-in Firebase Auth user (waiting once for initial
 * auth restoration). Never invokes Anonymous Sign-In.
 */
export async function requireFirebaseAuth(): Promise<User> {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  const existing = await waitForInitialAuthState();
  if (existing) {
    return existing;
  }
  throw new Error('Please sign in with Google to access live rides.');
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  projectId: string;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    projectId: firebaseConfig.projectId,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}
