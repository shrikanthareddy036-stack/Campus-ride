import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Camera,
  Fingerprint,
  Heart,
  ImagePlus,
  Loader2,
  LogOut,
  Mail,
  Moon,
  Phone,
  Sun,
  Trash2,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { formatInr } from '../utils/fare';
import { compressFacePhoto } from '../utils/image';
import { isBiometricAvailable } from '../utils/webauthn';
import { UserAvatar } from '../components/UserAvatar';

export const ProfilePage: React.FC = () => {
  const {
    user,
    updateUserPhoto,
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
    pushToast,
  } = useCampusRide();

  const [biometricSupported, setBiometricSupported] = useState(false);
  const [updatingPhoto, setUpdatingPhoto] = useState(false);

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

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUpdatingPhoto(true);
    try {
      const compressed = await compressFacePhoto(file);
      await updateUserPhoto(compressed);
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Could not update your face photo.',
        'danger'
      );
    } finally {
      setUpdatingPhoto(false);
    }
  };

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      {/* User Profile Card with Face Photo Update */}
      <section className="rounded-[22px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <UserAvatar name={user?.name ?? 'User'} photo={user?.photo} size="xl" />
            {(updatingPhoto || isSubmitting) && (
              <span className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              </span>
            )}
          </div>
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
              {user?.phone}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="h-9 rounded-xl bg-[#FF5722]/10 hover:bg-[#FF5722]/18 text-[#FF5722] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
            <Camera className="w-3.5 h-3.5" />
            Retake Selfie
            <input
              type="file"
              accept="image/*"
              capture="user"
              onChange={(e) => void handlePhotoChange(e)}
              className="sr-only"
              aria-label="Retake face photo with camera"
            />
          </label>
          <label className="h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
            <ImagePlus className="w-3.5 h-3.5" />
            Upload Photo
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handlePhotoChange(e)}
              className="sr-only"
              aria-label="Upload new face photo from gallery"
            />
          </label>
        </div>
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
                  : 'Not available in this browser — standard Gmail login stays active.'}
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
          onClick={logout}
          className="w-full h-11 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-bold text-red-600 dark:text-red-400 inline-flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </section>
    </div>
  );
};
