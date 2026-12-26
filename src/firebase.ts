import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';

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

let pendingAuthPromise: Promise<User> | null = null;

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
    return 'Sign-in method is disabled in Firebase Authentication. Ensure Google Sign-In and Anonymous Sign-In are enabled in Firebase Console → Authentication → Sign-in method.';
  }
  if (code.includes('network-request-failed')) {
    return 'Network error while connecting to Firebase Authentication. Please check your internet connection and retry.';
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Signs the user in with Google via Firebase Authentication popup.
 * Replaces any temporary anonymous session with the verified Google account.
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
 * Ensures Firebase Auth has an active session (`request.auth != null`) before
 * reading or writing Firestore documents. Keeps an existing Google session if
 * signed in, or falls back to Anonymous Sign-In for browsing live rides.
 */
export async function ensureFirebaseAuth(): Promise<User> {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  if (pendingAuthPromise) {
    return pendingAuthPromise;
  }

  pendingAuthPromise = (async () => {
    try {
      const existing = await waitForInitialAuthState();
      if (existing) {
        return existing;
      }
      const credential = await signInAnonymously(auth);
      return credential.user;
    } catch (error) {
      throw new Error(
        formatAuthError(error, 'Could not connect to Firebase Authentication.')
      );
    } finally {
      pendingAuthPromise = null;
    }
  })();

  return pendingAuthPromise;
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

// Non-blocking connectivity check after auth resolves
async function testFirestoreConnection(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await ensureFirebaseAuth();
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore is offline. Please check your Firebase configuration and network.');
    }
  }
}

void testFirestoreConnection();
