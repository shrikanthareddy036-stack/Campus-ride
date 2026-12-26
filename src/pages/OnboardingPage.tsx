import React, { useEffect, useState } from 'react';
import {
  Bike,
  Camera,
  CheckCircle2,
  Fingerprint,
  ImagePlus,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { HERO_BANNER_IMAGE } from '../data/campusData';
import { compressFacePhoto } from '../utils/image';
import { isSafeImageUrl, normalizePhone, validateSignupInput } from '../utils/validation';
import { isBiometricAvailable } from '../utils/webauthn';
import { UserAvatar } from '../components/UserAvatar';

export const OnboardingPage: React.FC = () => {
  const {
    signUpWithGmail,
    loginWithFingerprint,
    biometricRecord,
    forgetSavedBiometric,
    isSubmitting,
  } = useCampusRide();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [photo, setPhoto] = useState('');
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);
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

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setCompressing(true);
    try {
      const compressed = await compressFacePhoto(file);
      setPhoto(compressed);
      setPhotoSizeKb(Math.max(1, Math.round((compressed.length * 0.75) / 1024)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process this photo.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = normalizePhone(phone);
    const check = validateSignupInput(
      {
        name,
        email,
        phone: cleanPhone,
        photo,
      },
      true
    );

    if (!check.valid) {
      setError(check.error ?? 'Please fill in all required fields.');
      return;
    }

    const result = await signUpWithGmail(
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: cleanPhone,
        photo,
      },
      biometricSupported && enableBiometric
    );

    if (!result.ok) {
      setError(result.error ?? 'Could not complete sign-up. Please try again.');
    }
  };

  const handleFingerprintLogin = async () => {
    setError('');
    await loginWithFingerprint();
  };

  return (
    <div className="min-h-full bg-[#F6F6F4] dark:bg-[#0D100F] flex flex-col">
      {/* Hero Banner */}
      <div className="relative h-[160px] overflow-hidden shrink-0">
        <img
          src={HERO_BANNER_IMAGE}
          alt="People sharing bike and scooter rides"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 to-black/15" />
        <div className="absolute bottom-3.5 left-4 right-4 text-white">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-orange-300 mb-0.5">
            <Bike className="w-3.5 h-3.5" />
            Peer-to-Peer Bike Sharing
          </div>
          <h1 className="text-[26px] font-extrabold font-display tracking-tight leading-tight">
            CampusRide
          </h1>
          <p className="text-[11px] text-white/90 mt-0.5 max-w-[300px]">
            Quick sign-in with Gmail &amp; face photo. Ride anywhere with verified people.
          </p>
        </div>
      </div>

      {/* Returning User Biometric Quick Login */}
      {biometricRecord && (
        <div className="mx-4 mt-3 p-3 rounded-2xl bg-white dark:bg-[#161B19] border border-[#0F9D58]/35 shadow-sm space-y-2.5">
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

      {/* Minimal Sign-Up Form (ONLY Name, Gmail, Phone, Face Photo) */}
      <form onSubmit={(e) => void handleSubmit(e)} className="flex-1 px-4 py-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-zinc-900 dark:text-white leading-tight">
              {biometricRecord ? 'Or sign in with Gmail' : 'Quick sign-up'}
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Only 4 details — synced live with Google Sheets
            </p>
          </div>
          <span className="w-9 h-9 rounded-xl bg-[#0F9D58]/12 text-[#0F9D58] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
        </div>

        {/* Face Photo Upload / Camera Capture */}
        <div className="p-3 rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
          {isSafeImageUrl(photo) ? (
            <div className="relative shrink-0">
              <img
                src={photo}
                alt="Your face photo preview"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#0F9D58]"
              />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#0F9D58] text-white flex items-center justify-center ring-2 ring-white dark:ring-[#161B19]">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            </div>
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-dashed border-zinc-300 dark:border-zinc-600 flex flex-col items-center justify-center text-zinc-400 shrink-0">
              {compressing ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#FF5722]" />
              ) : (
                <>
                  <Camera className="w-5 h-5" />
                  <span className="text-[9px] font-semibold mt-0.5">Selfie</span>
                </>
              )}
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-1.5">
            <div>
              <p className="text-xs font-bold text-zinc-900 dark:text-white leading-tight">
                Face Photo <span className="text-[#FF5722]">*</span>
              </p>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-snug">
                {photoSizeKb
                  ? `Compressed 150×150 JPEG · ~${photoSizeKb} KB`
                  : 'Required for easy in-person recognition'}
              </p>
            </div>
            <div className="flex gap-1.5">
              <label className="h-8 px-2.5 rounded-lg bg-[#FF5722] hover:bg-[#E64A19] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors">
                <Camera className="w-3.5 h-3.5" />
                Camera
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="sr-only"
                  aria-label="Capture face photo with camera"
                />
              </label>
              <label className="h-8 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors">
                <ImagePlus className="w-3.5 h-3.5" />
                Gallery
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="sr-only"
                  aria-label="Upload face photo from gallery"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Full Name */}
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-zinc-400" />
            Full Name
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name"
            autoComplete="name"
            className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
          />
        </label>

        {/* Gmail ID */}
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
            <Mail className="w-3.5 h-3.5 text-zinc-400" />
            Gmail ID (@gmail.com)
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="yourname@gmail.com"
            autoComplete="email"
            className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
          />
        </label>

        {/* Phone Number */}
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
            <Phone className="w-3.5 h-3.5 text-zinc-400" />
            Phone Number
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="98765 43210"
            autoComplete="tel"
            inputMode="tel"
            className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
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
              Enable Fingerprint / Biometric quick login
            </span>
          </label>
        )}

        {error && (
          <p
            role="alert"
            className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting || compressing}
          className="w-full h-12 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] disabled:opacity-60 text-white text-sm font-bold shadow-md transition-colors inline-flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving to Google Sheets...
            </>
          ) : (
            'Continue with Gmail'
          )}
        </button>
      </form>
    </div>
  );
};
