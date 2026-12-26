import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, signInWithGoogle, signOutFirebase } from '../firebase';
import {
  bookRideInFirestore,
  fetchLiveRides,
  fetchRideRequests,
  fetchUserProfileByUid,
  markRideRequestFulfilledInFirestore,
  postRideRequestToFirestore,
  postRideToFirestore,
  registerUserInFirestore,
  subscribeLiveRides,
  subscribeRideRequests,
  type PostRidePayload,
  type PostRideRequestPayload,
} from '../services/firestoreService';
import { buildGuaranteedUserObject } from '../utils/firestoreHelpers';
import type {
  AppMode,
  AppTab,
  LiveRide,
  RideRequest,
  ToastMessage,
  UserProfile,
} from '../types';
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
  authReady: boolean;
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
  rideRequests: RideRequest[];
  isLoadingRequests: boolean;
  requestsError: string | null;
  isSubmitting: boolean;
  refreshRides: (options?: { silent?: boolean }) => Promise<void>;
  refreshRideRequests: (options?: { silent?: boolean }) => Promise<void>;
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
  publishRideRequest: (input: PostRideRequestPayload) => Promise<{ ok: boolean; error?: string }>;
  fulfillRideRequest: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  confirmBooking: (ride: LiveRide) => Promise<{ ok: boolean; error?: string }>;
  myPostedRides: LiveRide[];
  myBookedRides: LiveRide[];
  myPostedRequests: RideRequest[];
  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const CampusRideContext = createContext<CampusRideContextValue | null>(null);

export const CampusRideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(loadSavedUser);
  const [authUid, setAuthUid] = useState<string | null>(() => auth.currentUser?.uid ?? null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [biometricRecord, setBiometricRecord] = useState<BiometricRecord | null>(loadBiometricRecord);
  const [prefs, setPrefs] = useState<PreferencesState>(loadPreferences);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [mode, setModeState] = useState<AppMode>('rider');
  const [locationSearch, setLocationSearch] = useState('');

  const [rides, setRides] = useState<LiveRide[]>([]);
  const [isLoadingRides, setIsLoadingRides] = useState(false);
  const [ridesError, setRidesError] = useState<string | null>(null);

  const [rideRequests, setRideRequests] = useState<RideRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState<string | null>(null);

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

  // Track Firebase Auth state (never invokes Anonymous Sign-In)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setAuthUid(firebaseUser?.uid ?? null);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const refreshRides = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!auth.currentUser) {
        setRides([]);
        setRidesError(null);
        setIsLoadingRides(false);
        return;
      }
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

  const refreshRideRequests = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!auth.currentUser) {
        setRideRequests([]);
        setRequestsError(null);
        setIsLoadingRequests(false);
        return;
      }
      if (!options?.silent) {
        setIsLoadingRequests(true);
      }
      setRequestsError(null);
      try {
        const live = await fetchRideRequests();
        setRideRequests(live);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load passenger requests right now.';
        setRequestsError(message);
        if (!options?.silent) {
          pushToast(message, 'danger');
        }
      } finally {
        setIsLoadingRequests(false);
      }
    },
    [pushToast]
  );

  // Subscribe to real-time rides & passenger requests strictly after Google Sign-In
  useEffect(() => {
    if (!authReady || !authUid) {
      setRides([]);
      setRidesError(null);
      setIsLoadingRides(false);
      setRideRequests([]);
      setRequestsError(null);
      setIsLoadingRequests(false);
      return;
    }

    setIsLoadingRides(true);
    setRidesError(null);
    const unsubRides = subscribeLiveRides(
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

    setIsLoadingRequests(true);
    setRequestsError(null);
    const unsubRequests = subscribeRideRequests(
      (live) => {
        setRideRequests(live);
        setRequestsError(null);
        setIsLoadingRequests(false);
      },
      (message) => {
        setRequestsError(message);
        setIsLoadingRequests(false);
      }
    );

    return () => {
      unsubRides();
      unsubRequests();
    };
  }, [authReady, authUid]);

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
    [persistUser, pushToast]
  );

  const updateUserProfileDetails = useCallback(
    async (updates: { name?: string; phone?: string }): Promise<{ ok: boolean; error?: string }> => {
      if (!user) {
        return { ok: false, error: 'Please sign in with Google first.' };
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
      if (auth.currentUser) {
        pushToast(`Welcome back, ${unlockedUser.name}!`, 'success');
      } else {
        pushToast(`Unlocked profile. Tap Continue with Google to sync live rides.`, 'info');
      }
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Fingerprint login failed. Use Google Sign-In.';
      pushToast(msg, 'warning');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [persistUser, pushToast]);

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
      if (!user || !auth.currentUser) {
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

  const publishRideRequest = useCallback(
    async (input: PostRideRequestPayload): Promise<{ ok: boolean; error?: string }> => {
      if (!user || !auth.currentUser) {
        const msg = 'Please sign in with Google first to post a ride requirement.';
        pushToast(msg, 'warning');
        return { ok: false, error: msg };
      }
      setIsSubmitting(true);
      try {
        const result = await postRideRequestToFirestore(input, user);
        setRideRequests((prev) =>
          prev.some((item) => item.id === result.id) ? prev : [result.request, ...prev]
        );
        setRequestsError(null);
        pushToast(`Requirement posted: ${input.pickup} → ${input.drop}!`, 'success');
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not post your requirement to Firestore.';
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      } finally {
        setIsSubmitting(false);
      }
    },
    [pushToast, user]
  );

  const fulfillRideRequest = useCallback(
    async (requestId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!auth.currentUser) {
        const msg = 'Please sign in with Google first.';
        pushToast(msg, 'warning');
        return { ok: false, error: msg };
      }
      setIsSubmitting(true);
      try {
        await markRideRequestFulfilledInFirestore(requestId);
        setRideRequests((prev) =>
          prev.map((req) =>
            req.id === requestId ? { ...req, status: 'fulfilled' } : req
          )
        );
        pushToast('Request marked as fulfilled!', 'success');
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not update request status.';
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      } finally {
        setIsSubmitting(false);
      }
    },
    [pushToast]
  );

  const confirmBooking = useCallback(
    async (ride: LiveRide): Promise<{ ok: boolean; error?: string }> => {
      if (!user || !auth.currentUser) {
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

  const myPostedRequests = useMemo(() => {
    if (!user) return [];
    const me = user.email.toLowerCase();
    return rideRequests.filter(
      (r) =>
        (r.passengerAuthUid && authUid && r.passengerAuthUid === authUid) ||
        r.passengerEmail.toLowerCase() === me
    );
  }, [rideRequests, user, authUid]);

  const value: CampusRideContextValue = {
    user,
    authUid,
    authReady,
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
    rideRequests,
    isLoadingRequests,
    requestsError,
    isSubmitting,
    refreshRides,
    refreshRideRequests,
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
    publishRideRequest,
    fulfillRideRequest,
    confirmBooking,
    myPostedRides,
    myBookedRides,
    myPostedRequests,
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
