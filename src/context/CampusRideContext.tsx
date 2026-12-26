import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, signOutFirebase } from '../firebase';
import {
  bookRideInFirestore,
  fetchLiveRides,
  fetchUserProfileByUid,
  postRideToFirestore,
  registerUserInFirestore,
  subscribeLiveRides,
  type PostRidePayload,
} from '../services/firestoreService';
import { buildGuaranteedUserObject } from '../utils/firestoreHelpers';
import type { AppMode, AppTab, LiveRide, ToastMessage, UserProfile } from '../types';
import { isSafeImageUrl, isValidPhone, normalizePhone } from '../utils/validation';
import {
  clearBiometricRecord,
  loadBiometricRecord,
  registerBiometricCredential,
  updateBiometricUserProfile,
  verifyBiometricCredential,
  type BiometricRecord,
} from '../utils/webauthn';

const SESSION_KEY = 'campusride_session_v2';
const PREFS_KEY = 'campusride_prefs_v2';

interface PreferencesState {
  darkMode: boolean;
  favorites: string[];
}

function loadSavedUser(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (!parsed.name || !parsed.email) return null;
    return buildGuaranteedUserObject({
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      photo: typeof parsed.photo === 'string' ? parsed.photo : '',
      verifiedAt: parsed.verifiedAt,
    });
  } catch {
    return null;
  }
}

function loadPreferences(): PreferencesState {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { darkMode: false, favorites: [] };
    const parsed = JSON.parse(raw) as Partial<PreferencesState>;
    return {
      darkMode: Boolean(parsed.darkMode),
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
    };
  } catch {
    return { darkMode: false, favorites: [] };
  }
}

interface CampusRideContextValue {
  user: UserProfile | null;
  authUid: string | null;
  biometricRecord: BiometricRecord | null;
  darkMode: boolean;
  toggleDarkMode: () => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  locationSearch: string;
  setLocationSearch: (value: string) => void;
  rides: LiveRide[];
  isLoadingRides: boolean;
  ridesError: string | null;
  isSubmitting: boolean;
  refreshRides: (options?: { silent?: boolean }) => Promise<void>;
  favorites: string[];
  toggleFavorite: (rideId: string) => void;
  bookingRide: LiveRide | null;
  openBooking: (ride: LiveRide) => void;
  closeBooking: () => void;
  sosOpen: boolean;
  setSosOpen: (open: boolean) => void;
  signInWithGoogleAccount: (options?: {
    name?: string;
    phone?: string;
    enableBiometric?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateUserProfileDetails: (updates: {
    name?: string;
    phone?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginWithFingerprint: () => Promise<boolean>;
  enableFingerprintForCurrentUser: () => Promise<boolean>;
  forgetSavedBiometric: () => void;
  logout: () => Promise<void>;
  publishRide: (input: PostRidePayload) => Promise<{ ok: boolean; error?: string }>;
  confirmBooking: (ride: LiveRide) => Promise<{ ok: boolean; error?: string }>;
  myPostedRides: LiveRide[];
  myBookedRides: LiveRide[];
  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const CampusRideContext = createContext<CampusRideContextValue | null>(null);

export const CampusRideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(loadSavedUser);
  const [authUid, setAuthUid] = useState<string | null>(() => auth.currentUser?.uid ?? null);
  const [biometricRecord, setBiometricRecord] = useState<BiometricRecord | null>(loadBiometricRecord);
  const [prefs, setPrefs] = useState<PreferencesState>(loadPreferences);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [mode, setModeState] = useState<AppMode>('rider');
  const [locationSearch, setLocationSearch] = useState('');

  const [rides, setRides] = useState<LiveRide[]>([]);
  const [isLoadingRides, setIsLoadingRides] = useState(false);
  const [ridesError, setRidesError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [bookingRide, setBookingRide] = useState<LiveRide | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [prefs.darkMode]);

  const persistUser = useCallback((profile: UserProfile | null) => {
    setUser(profile);
    try {
      if (profile) {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
        updateBiometricUserProfile(profile);
      } else {
        window.localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Track Firebase Auth UID changes (e.g., anonymous -> Google Sign-In -> signed out)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setAuthUid(firebaseUser?.uid ?? null);
    });
    return () => unsubscribe();
  }, []);

  const refreshRides = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent) {
        setIsLoadingRides(true);
      }
      setRidesError(null);
      try {
        const live = await fetchLiveRides();
        setRides(live);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach Firebase Firestore right now.';
        setRidesError(message);
        if (!options?.silent) {
          pushToast(message, 'danger');
        }
      } finally {
        setIsLoadingRides(false);
      }
    },
    [pushToast]
  );

  // Subscribe to real-time live rides from Firebase Firestore whenever auth UID changes
  useEffect(() => {
    setIsLoadingRides(true);
    setRidesError(null);
    const unsubscribe = subscribeLiveRides(
      (live) => {
        setRides(live);
        setRidesError(null);
        setIsLoadingRides(false);
      },
      (message) => {
        setRidesError(message);
        setIsLoadingRides(false);
      }
    );
    return () => {
      unsubscribe();
    };
  }, [authUid]);

  const toggleDarkMode = useCallback(() => {
    setPrefs((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const setActiveTabSynced = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    if (tab === 'host') {
      setModeState('host');
    } else if (tab === 'home') {
      setModeState('rider');
    }
  }, []);

  const setMode = useCallback((nextMode: AppMode) => {
    setModeState(nextMode);
    if (nextMode === 'host') {
      setActiveTab('host');
    } else {
      setActiveTab('home');
    }
  }, []);

  const toggleFavorite = useCallback(
    (rideId: string) => {
      setPrefs((prev) => {
        const exists = prev.favorites.includes(rideId);
        const favorites = exists
          ? prev.favorites.filter((id) => id !== rideId)
          : [...prev.favorites, rideId];
        pushToast(exists ? 'Removed from saved rides' : 'Saved to favourites', 'info');
        return { ...prev, favorites };
      });
    },
    [pushToast]
  );

  const signInWithGoogleAccount = useCallback(
    async (options?: {
      name?: string;
      phone?: string;
      enableBiometric?: boolean;
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanPhone = options?.phone ? normalizePhone(options.phone) : '';
      if (cleanPhone && !isValidPhone(cleanPhone)) {
        const error = 'Please enter a valid 10-digit phone number (or leave it blank for now).';
        return { ok: false, error };
      }

      setIsSubmitting(true);
      try {
        const googleUser = await signInWithGoogle();
        const existingProfile = await fetchUserProfileByUid(googleUser.uid);

        const resolvedName =
          options?.name?.trim() ||
          googleUser.displayName?.trim() ||
          existingProfile?.name?.trim() ||
          googleUser.email?.split('@')[0] ||
          'Rider';

        const resolvedEmail = (
          googleUser.email ||
          existingProfile?.email ||
          ''
        )
          .trim()
          .toLowerCase();

        const resolvedPhone = cleanPhone || existingProfile?.phone || '';
        const googlePhoto =
          googleUser.photoURL && isSafeImageUrl(googleUser.photoURL)
            ? googleUser.photoURL
            : existingProfile?.photo || '';

        const registration = await registerUserInFirestore(
          {
            id: googleUser.uid,
            name: resolvedName,
            email: resolvedEmail,
            phone: resolvedPhone,
            photo: googlePhoto,
            verifiedAt: new Date().toISOString(),
          },
          googleUser.uid
        );

        const savedUser = buildGuaranteedUserObject(
          {
            id: googleUser.uid,
            name: registration?.user?.name || resolvedName,
            email: registration?.user?.email || resolvedEmail,
            phone: registration?.user?.phone || resolvedPhone,
            photo: registration?.user?.photo || googlePhoto,
            verifiedAt: registration?.user?.verifiedAt,
          },
          googleUser.uid
        );

        persistUser(savedUser);
        setAuthUid(googleUser.uid);

        if (options?.enableBiometric) {
          try {
            const record = await registerBiometricCredential(savedUser);
            setBiometricRecord(record);
            pushToast(`Signed in as ${savedUser.name} & Fingerprint login enabled!`, 'success');
          } catch (bioErr) {
            const bioMsg =
              bioErr instanceof Error ? bioErr.message : 'Biometric setup skipped.';
            pushToast(`Welcome, ${savedUser.name}! (${bioMsg})`, 'info');
          }
        } else {
          pushToast(`Welcome, ${savedUser.name}!`, 'success');
        }

        setActiveTab('home');
        void refreshRides({ silent: true });
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not complete Google Sign-In. Please try again.';
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      } finally {
        setIsSubmitting(false);
      }
    },
    [persistUser, pushToast, refreshRides]
  );

  const updateUserProfileDetails = useCallback(
    async (updates: { name?: string; phone?: string }): Promise<{ ok: boolean; error?: string }> => {
      if (!user) {
        return { ok: false, error: 'Please sign in first.' };
      }
      const nextName = (updates.name ?? user.name).trim();
      if (nextName.length < 2) {
        return { ok: false, error: 'Please enter a valid full name.' };
      }
      const nextPhone =
        updates.phone !== undefined ? normalizePhone(updates.phone) : user.phone;
      if (nextPhone && !isValidPhone(nextPhone)) {
        return { ok: false, error: 'Please enter a valid 10-digit phone number.' };
      }

      const updated = buildGuaranteedUserObject(
        {
          ...user,
          name: nextName,
          phone: nextPhone,
        },
        auth.currentUser?.uid ?? user.id
      );

      setIsSubmitting(true);
      try {
        const res = await registerUserInFirestore(updated, auth.currentUser?.uid ?? user.id);
        persistUser(buildGuaranteedUserObject(updated, res?.id));
        setBiometricRecord(loadBiometricRecord());
        pushToast('Profile updated!', 'success');
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not update profile in Firestore.';
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      } finally {
        setIsSubmitting(false);
      }
    },
    [persistUser, pushToast, user]
  );

  const enableFingerprintForCurrentUser = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    try {
      const record = await registerBiometricCredential(user);
      setBiometricRecord(record);
      pushToast('Fingerprint quick login enabled on this device!', 'success');
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not enable fingerprint login on this device.';
      pushToast(msg, 'warning');
      return false;
    }
  }, [pushToast, user]);

  const loginWithFingerprint = useCallback(async (): Promise<boolean> => {
    setIsSubmitting(true);
    try {
      const unlockedUser = await verifyBiometricCredential();
      persistUser(unlockedUser);
      setActiveTab('home');
      pushToast(`Welcome back, ${unlockedUser.name}!`, 'success');
      void refreshRides({ silent: true });
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Fingerprint login failed. Use Google Sign-In.';
      pushToast(msg, 'warning');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [persistUser, pushToast, refreshRides]);

  const forgetSavedBiometric = useCallback(() => {
    clearBiometricRecord();
    setBiometricRecord(null);
    pushToast('Saved fingerprint removed from this device.', 'info');
  }, [pushToast]);

  const logout = useCallback(async () => {
    await signOutFirebase();
    persistUser(null);
    setBookingRide(null);
    setActiveTab('home');
    setModeState('rider');
    setBiometricRecord(loadBiometricRecord());
    pushToast('Logged out successfully.', 'info');
  }, [persistUser, pushToast]);

  const publishRide = useCallback(
    async (input: PostRidePayload): Promise<{ ok: boolean; error?: string }> => {
      if (!user) {
        const msg = 'Please sign in with Google first to post a ride.';
        pushToast(msg, 'warning');
        return { ok: false, error: msg };
      }
      setIsSubmitting(true);
      try {
        const result = await postRideToFirestore(input, user);
        setRides((prev) =>
          prev.some((item) => item.id === result.id) ? prev : [result.ride, ...prev]
        );
        setRidesError(null);
        pushToast(`Ride posted: ${input.pickup} → ${input.drop}!`, 'success');
        setActiveTab('home');
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not post ride to Firestore.';
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      } finally {
        setIsSubmitting(false);
      }
    },
    [pushToast, user]
  );

  const confirmBooking = useCallback(
    async (ride: LiveRide): Promise<{ ok: boolean; error?: string }> => {
      if (!user) {
        const msg = 'Please sign in with Google first to book a ride.';
        pushToast(msg, 'warning');
        return { ok: false, error: msg };
      }
      if (ride.riderEmail && ride.riderEmail.toLowerCase() === user.email.toLowerCase()) {
        const msg = 'You cannot book your own posted ride.';
        pushToast(msg, 'warning');
        return { ok: false, error: msg };
      }
      setIsSubmitting(true);
      try {
        await bookRideInFirestore(ride, user);
        setBookingRide(null);
        pushToast(`Booking confirmed with ${ride.riderName}!`, 'success');
        setActiveTab('rides');
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Booking failed. Please try again.';
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      } finally {
        setIsSubmitting(false);
      }
    },
    [pushToast, user]
  );

  const myPostedRides = useMemo(() => {
    if (!user) return [];
    const me = user.email.toLowerCase();
    return rides.filter((r) => r.riderEmail.toLowerCase() === me);
  }, [rides, user]);

  const myBookedRides = useMemo(() => {
    if (!user) return [];
    const me = user.email.toLowerCase();
    return rides.filter((r) => (r.passengerEmail ?? '').toLowerCase() === me);
  }, [rides, user]);

  const value: CampusRideContextValue = {
    user,
    authUid,
    biometricRecord,
    darkMode: prefs.darkMode,
    toggleDarkMode,
    activeTab,
    setActiveTab: setActiveTabSynced,
    mode,
    setMode,
    locationSearch,
    setLocationSearch,
    rides,
    isLoadingRides,
    ridesError,
    isSubmitting,
    refreshRides,
    favorites: prefs.favorites,
    toggleFavorite,
    bookingRide,
    openBooking: (ride) => setBookingRide(ride),
    closeBooking: () => setBookingRide(null),
    sosOpen,
    setSosOpen,
    signInWithGoogleAccount,
    updateUserProfileDetails,
    loginWithFingerprint,
    enableFingerprintForCurrentUser,
    forgetSavedBiometric,
    logout,
    publishRide,
    confirmBooking,
    myPostedRides,
    myBookedRides,
    toasts,
    pushToast,
    dismissToast,
  };

  return <CampusRideContext.Provider value={value}>{children}</CampusRideContext.Provider>;
};

export function useCampusRide(): CampusRideContextValue {
  const ctx = useContext(CampusRideContext);
  if (!ctx) {
    throw new Error('useCampusRide must be used inside CampusRideProvider');
  }
  return ctx;
}
