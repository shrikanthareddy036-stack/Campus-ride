import React, { useEffect, useState } from 'react';
import {
  Bike,
  Fingerprint,
  Loader2,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { HERO_BANNER_IMAGE } from '../data/campusData';
import { isBiometricAvailable } from '../utils/webauthn';
import { UserAvatar } from '../components/UserAvatar';

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54V6.62H1.27a12 12 0 0 0 0 10.76l4-3.11z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.11C6.22 6.88 8.87 4.77 12 4.77z"
    />
  </svg>
);

export const OnboardingPage: React.FC = () => {
  const {
    signInWithGoogleAccount,
    loginWithFingerprint,
    biometricRecord,
    forgetSavedBiometric,
    isSubmitting,
    ridesError,
  } = useCampusRide();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [enableBiometric, setEnableBiometric] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void isBiometricAvailable().then((supported) => {
      if (active) setBiometricSupported(supported);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleGoogleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = await signInWithGoogleAccount({
      name: name.trim() || undefined,
      phone: phone.trim() || undefined,
      enableBiometric: biometricSupported && enableBiometric,
    });
    if (!result.ok) {
      setError(result.error ?? 'Could not complete Google Sign-In. Please try again.');
    }
  };

  const handleFingerprintLogin = async () => {
    setError('');
    await loginWithFingerprint();
  };

  return (
    <div className="min-h-full bg-[#F6F6F4] dark:bg-[#0D100F] flex flex-col">
      {/* Hero Banner */}
      <div className="relative h-[196px] overflow-hidden shrink-0">
        <img
          src={HERO_BANNER_IMAGE}
          alt="People sharing bike and scooter rides"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 to-black/15" />
        <div className="absolute bottom-4 left-4 right-4 text-white">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-orange-300 mb-1">
            <Bike className="w-3.5 h-3.5" />
            Peer-to-Peer Bike Sharing
          </div>
          <h1 className="text-[28px] font-extrabold font-display tracking-tight leading-tight">
            CampusRide
          </h1>
          <p className="text-xs text-white/90 mt-1 max-w-[310px]">
            Sign in instantly with Google and share bike or scooter rides between any pickup and drop location.
          </p>
        </div>
      </div>

      {/* Returning User Biometric Quick Login */}
      {biometricRecord && (
        <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-white dark:bg-[#161B19] border border-[#0F9D58]/35 shadow-sm space-y-2.5">
          <div className="flex items-center gap-3">
            <UserAvatar
              name={biometricRecord.user.name}
              photo={biometricRecord.user.photo}
              size="md"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                Welcome back, {biometricRecord.user.name}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {biometricRecord.user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={forgetSavedBiometric}
              className="text-[10px] font-semibold text-zinc-500 hover:text-red-600 shrink-0"
            >
              Switch
            </button>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleFingerprintLogin()}
            className="w-full h-11 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Fingerprint className="w-4 h-4" />
            )}
            Unlock with Fingerprint
          </button>
        </div>
      )}

      {/* Google Sign-In Form (no face photo required) */}
      <form onSubmit={(e) => void handleGoogleSignIn(e)} className="flex-1 px-4 py-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-zinc-900 dark:text-white leading-tight">
              {biometricRecord ? 'Or continue with Google' : 'Sign in to get started'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              One tap with Google — synced live with Firebase Firestore
            </p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-[#0F9D58]/12 text-[#0F9D58] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3.5 shadow-xs">
          {/* Optional Display Name */}
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-zinc-400" />
              Display Name <span className="text-zinc-400 font-normal">(optional)</span>
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Auto-filled from your Google account"
              autoComplete="name"
              className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            />
          </label>

          {/* Optional Phone Number */}
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-zinc-400" />
              Phone Number <span className="text-zinc-400 font-normal">(optional — add anytime)</span>
            </span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
              autoComplete="tel"
              inputMode="tel"
              className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            />
          </label>

          {/* Optional WebAuthn Biometric Quick Login opt-in */}
          {biometricSupported && (
            <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#0F9D58]/8 border border-[#0F9D58]/25 cursor-pointer">
              <input
                type="checkbox"
                checked={enableBiometric}
                onChange={(e) => setEnableBiometric(e.target.checked)}
                className="w-4 h-4 accent-[#0F9D58]"
              />
              <Fingerprint className="w-4 h-4 text-[#0F9D58] shrink-0" />
              <span className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
                Enable Fingerprint quick login on this device
              </span>
            </label>
          )}
        </div>

        {(error || ridesError) && (
          <p
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300 leading-relaxed"
          >
            {error || ridesError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl bg-white dark:bg-[#1C2220] hover:bg-zinc-50 dark:hover:bg-[#232A28] border border-zinc-300 dark:border-zinc-700 disabled:opacity-60 text-zinc-900 dark:text-white text-sm font-bold shadow-sm transition-colors inline-flex items-center justify-center gap-2.5"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#FF5722]" />
              Signing in with Google...
            </>
          ) : (
            <>
              <GoogleMark />
              Continue with Google
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
          No selfie or college email required. Your Google account secures all live ride bookings in Firestore.
        </p>
      </form>
    </div>
  );
};
