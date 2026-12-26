import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  bookRideInSheet,
  fetchLiveRides,
  postRideToSheet,
  registerUserInSheet,
  type PostRidePayload,
} from '../services/sheetsApi';
import type { AppMode, AppTab, LiveRide, ToastMessage, UserProfile } from '../types';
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
    if (!parsed.name || !parsed.email || !parsed.phone) return null;
    return {
      id:
        typeof parsed?.id === 'string' && parsed.id.trim()
          ? parsed.id.trim()
          : 'ID_' + Date.now(),
      name: parsed.name,
      email: parsed.email.toLowerCase(),
      phone: parsed.phone,
      photo: typeof parsed.photo === 'string' ? parsed.photo : '',
      verifiedAt: parsed.verifiedAt,
    };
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
  signUpWithGmail: (
    profile: UserProfile,
    enableBiometric?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  updateUserPhoto: (photo: string) => Promise<void>;
  loginWithFingerprint: () => Promise<boolean>;
  enableFingerprintForCurrentUser: () => Promise<boolean>;
  forgetSavedBiometric: () => void;
  logout: () => void;
  publishRide: (input: PostRidePayload) => Promise<boolean>;
  confirmBooking: (ride: LiveRide) => Promise<boolean>;
  myPostedRides: LiveRide[];
  myBookedRides: LiveRide[];
  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const CampusRideContext = createContext<CampusRideContextValue | null>(null);

export const CampusRideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(loadSavedUser);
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
          err instanceof Error ? err.message : 'Unable to reach Google Sheets right now.';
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

  // Fetch live rides from Google Sheets on app load
  useEffect(() => {
    void refreshRides();
  }, [refreshRides]);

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

  const setMode = useCallback(
    (nextMode: AppMode) => {
      setModeState(nextMode);
      if (nextMode === 'host') {
        setActiveTab('host');
      } else {
        setActiveTab('home');
      }
    },
    []
  );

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

  const signUpWithGmail = useCallback(
    async (
      profile: UserProfile,
      enableBiometric = false
    ): Promise<{ ok: boolean; error?: string }> => {
      setIsSubmitting(true);
      try {
        const normalized: UserProfile = {
          name: profile.name.trim(),
          email: profile.email.trim().toLowerCase(),
          phone: profile.phone.trim(),
          photo: profile.photo,
          verifiedAt: new Date().toISOString(),
        };

        const registration = await registerUserInSheet(normalized);
        const safeUserObject: UserProfile = {
          id:
            registration?.id ||
            registration?.raw?.id?.toString() ||
            registration?.raw?.user?.id?.toString() ||
            registration?.raw?.data?.id?.toString() ||
            'ID_' + Date.now(),
          name: registration?.user?.name || normalized.name,
          email: registration?.user?.email || normalized.email,
          phone: registration?.user?.phone || normalized.phone,
          photo: registration?.user?.photo || normalized.photo,
          verifiedAt: registration?.user?.verifiedAt || normalized.verifiedAt,
        };
        persistUser(safeUserObject);
        const savedUser = safeUserObject;

        if (enableBiometric) {
          try {
            const record = await registerBiometricCredential(savedUser);
            setBiometricRecord(record);
            pushToast('Account saved & Fingerprint quick login enabled!', 'success');
          } catch (bioErr) {
            const bioMsg =
              bioErr instanceof Error ? bioErr.message : 'Biometric setup skipped.';
            pushToast(`Signed in! (${bioMsg})`, 'info');
          }
        } else {
          pushToast(`Welcome, ${savedUser.name}! Profile saved to Google Sheets.`, 'success');
        }

        setActiveTab('home');
        void refreshRides({ silent: true });
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not save your account to Google Sheets. Check connection and retry.';
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      } finally {
        setIsSubmitting(false);
      }
    },
    [persistUser, pushToast, refreshRides]
  );

  const updateUserPhoto = useCallback(
    async (photo: string) => {
      if (!user) return;
      const updated: UserProfile = { ...user, photo };
      setIsSubmitting(true);
      try {
        const res = await registerUserInSheet(updated);
        persistUser({ ...updated, id: updated?.id || res?.id || 'ID_' + Date.now() });
        setBiometricRecord(loadBiometricRecord());
        pushToast('Face photo updated!', 'success');
      } catch (err) {
        // Still update local session so user sees their photo immediately, while reporting sync error
        persistUser(updated);
        const msg = err instanceof Error ? err.message : 'Photo saved locally; sync failed.';
        pushToast(msg, 'warning');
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
        err instanceof Error ? err.message : 'Fingerprint login failed. Sign in with Gmail.';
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

  const logout = useCallback(() => {
    persistUser(null);
    setBookingRide(null);
    setActiveTab('home');
    setModeState('rider');
    setBiometricRecord(loadBiometricRecord());
    pushToast('Logged out successfully.', 'info');
  }, [persistUser, pushToast]);

  const publishRide = useCallback(
    async (input: PostRidePayload): Promise<boolean> => {
      if (!user) {
        pushToast('Please sign in first to post a ride.', 'warning');
        return false;
      }
      setIsSubmitting(true);
      try {
        await postRideToSheet(input, user);
        pushToast(`Ride posted: ${input.pickup} → ${input.drop}!`, 'success');
        await refreshRides();
        setActiveTab('home');
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not post ride to Google Sheets.';
        pushToast(msg, 'danger');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [pushToast, refreshRides, user]
  );

  const confirmBooking = useCallback(
    async (ride: LiveRide): Promise<boolean> => {
      if (!user) {
        pushToast('Please sign in first to book a ride.', 'warning');
        return false;
      }
      if (ride.riderEmail && ride.riderEmail.toLowerCase() === user.email.toLowerCase()) {
        pushToast('You cannot book your own posted ride.', 'warning');
        return false;
      }
      setIsSubmitting(true);
      try {
        await bookRideInSheet(ride, user);
        setBookingRide(null);
        pushToast(`Booking confirmed with ${ride.riderName}!`, 'success');
        await refreshRides();
        setActiveTab('rides');
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Booking failed. Please try again.';
        pushToast(msg, 'danger');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [pushToast, refreshRides, user]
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
    signUpWithGmail,
    updateUserPhoto,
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
