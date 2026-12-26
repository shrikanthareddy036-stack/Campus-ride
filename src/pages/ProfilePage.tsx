import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Check,
  Fingerprint,
  Heart,
  Loader2,
  LogOut,
  Mail,
  Moon,
  Phone,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { formatInr } from '../utils/fare';
import { isBiometricAvailable } from '../utils/webauthn';
import { UserAvatar } from '../components/UserAvatar';

export const ProfilePage: React.FC = () => {
  const {
    user,
    updateUserProfileDetails,
    biometricRecord,
    enableFingerprintForCurrentUser,
    forgetSavedBiometric,
    favorites,
    rides,
    openBooking,
    darkMode,
    toggleDarkMode,
    logout,
    isSubmitting,
  } = useCampusRide();

  const [biometricSupported, setBiometricSupported] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [phoneInput, setPhoneInput] = useState(user?.phone ?? '');
  const [profileError, setProfileError] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    setNameInput(user?.name ?? '');
    setPhoneInput(user?.phone ?? '');
  }, [user?.name, user?.phone]);

  useEffect(() => {
    let active = true;
    void isBiometricAvailable().then((supported) => {
      if (active) setBiometricSupported(supported);
    });
    return () => {
      active = false;
    };
  }, []);

  const favRides = rides.filter((r) => favorites.includes(r.id));
  const biometricEnabledForMe =
    Boolean(biometricRecord) &&
    Boolean(user?.email) &&
    biometricRecord!.user.email.toLowerCase() === user!.email.toLowerCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSaved(false);
    const res = await updateUserProfileDetails({
      name: nameInput,
      phone: phoneInput,
    });
    if (!res.ok) {
      setProfileError(res.error ?? 'Could not save profile changes.');
    } else {
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2500);
    }
  };

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      {/* User Profile Card (Google Account Info + Editable Name/Phone, no image upload) */}
      <section className="rounded-[22px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm space-y-4">
        <div className="flex items-center gap-3.5">
          <UserAvatar name={user?.name ?? 'User'} photo={user?.photo} size="xl" />
          <div className="flex-1 min-w-0 space-y-0.5">
            <h1 className="text-base font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5 truncate">
              {user?.name ?? 'Guest'}
              <BadgeCheck className="w-4 h-4 text-[#0F9D58] shrink-0" />
            </h1>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 flex items-center gap-1 truncate">
              <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              {user?.email}
            </p>
            <p className="text-xs font-mono text-zinc-600 dark:text-zinc-300 flex items-center gap-1 truncate">
              <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              {user?.phone || 'Add phone number below'}
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-zinc-400" />
              Display Name
            </span>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-xs focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-zinc-400" />
              Contact Phone Number
            </span>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="98765 43210"
              inputMode="tel"
              className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            />
          </label>

          {profileError && (
            <p
              role="alert"
              className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-[11px] font-medium text-red-700 dark:text-red-300 flex items-start gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{profileError}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-10 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Saving...
              </>
            ) : profileSaved ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Saved to Firestore
              </>
            ) : (
              'Save Profile Details'
            )}
          </button>
        </form>
      </section>

      {/* Biometric Fingerprint Quick Login Setup */}
      <section className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Fingerprint className="w-4 h-4 text-[#0F9D58]" />
              Fingerprint Quick Login
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {biometricEnabledForMe
                ? 'Active on this device. Unlock quickly after logout.'
                : biometricSupported
                  ? 'Use your phone’s fingerprint or biometrics on next login.'
                  : 'Not available in this browser — Google Sign-In stays active.'}
            </p>
          </div>
        </div>

        {biometricEnabledForMe ? (
          <button
            type="button"
            onClick={forgetSavedBiometric}
            className="w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove saved fingerprint
          </button>
        ) : (
          <button
            type="button"
            disabled={!biometricSupported}
            onClick={() => void enableFingerprintForCurrentUser()}
            className="w-full h-10 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Fingerprint className="w-4 h-4" />
            Enable Fingerprint Login
          </button>
        )}
      </section>

      {/* Saved Favourite Rides */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
          <Heart className="w-4 h-4 text-[#FF5722]" />
          Saved rides ({favRides.length})
        </h2>
        {favRides.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Tap the heart on any live ride to bookmark it here.
          </p>
        ) : (
          <div className="space-y-2">
            {favRides.map((ride) => (
              <div
                key={ride.id}
                className="rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar name={ride.riderName} photo={ride.riderPhoto} size="xs" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                      {ride.pickup} → {ride.drop}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {ride.time} · {formatInr(ride.price)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openBooking(ride)}
                  className="h-8 px-3 rounded-xl bg-[#FF5722] text-white text-[11px] font-bold shrink-0"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Preferences & Logout */}
      <section className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={toggleDarkMode}
          className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold"
        >
          <span className="inline-flex items-center gap-2">
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-600" />
            )}
            Appearance
          </span>
          <span className="text-zinc-500 dark:text-zinc-400">
            {darkMode ? 'Dark Mode' : 'Light Mode'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void logout()}
          className="w-full h-11 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-bold text-red-600 dark:text-red-400 inline-flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </section>
    </div>
  );
};
