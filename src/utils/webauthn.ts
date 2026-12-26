import type { UserProfile } from '../types';

const BIOMETRIC_KEY = 'campusride_biometric_v1';

export interface BiometricRecord {
  credentialId: string;
  user: UserProfile;
  savedAt: string;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64url: string): ArrayBuffer {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function randomChallenge(): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(32));
  window.crypto.getRandomValues(bytes);
  return bytes;
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!window.isSecureContext) return false;
  if (!('PublicKeyCredential' in window) || !navigator.credentials) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function loadBiometricRecord(): BiometricRecord | null {
  try {
    const raw = window.localStorage.getItem(BIOMETRIC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BiometricRecord>;
    if (!parsed.credentialId || !parsed.user?.email || !parsed.user?.name) {
      return null;
    }
    return parsed as BiometricRecord;
  } catch {
    return null;
  }
}

export function clearBiometricRecord(): void {
  try {
    window.localStorage.removeItem(BIOMETRIC_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function updateBiometricUserProfile(user: UserProfile): void {
  const existing = loadBiometricRecord();
  if (!existing) return;
  if (existing.user.email.toLowerCase() !== user.email.toLowerCase()) return;
  try {
    const updated: BiometricRecord = { ...existing, user };
    window.localStorage.setItem(BIOMETRIC_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors
  }
}

export async function registerBiometricCredential(user: UserProfile): Promise<BiometricRecord> {
  const available = await isBiometricAvailable();
  if (!available) {
    throw new Error('Fingerprint / biometric login is not supported in this browser or preview frame.');
  }

  const encoder = new TextEncoder();
  const userIdBytes = encoder.encode(user.email.toLowerCase()).slice(0, 64);

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: randomChallenge(),
      rp: { name: 'CampusRide' },
      user: {
        id: userIdBytes,
        name: user.email.toLowerCase(),
        displayName: user.name,
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },
        { alg: -257, type: 'public-key' },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error('Biometric setup was cancelled.');
  }

  const record: BiometricRecord = {
    credentialId: bufferToBase64Url(credential.rawId),
    user,
    savedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(BIOMETRIC_KEY, JSON.stringify(record));
  return record;
}

export async function verifyBiometricCredential(): Promise<UserProfile> {
  const record = loadBiometricRecord();
  if (!record) {
    throw new Error('No fingerprint login saved yet. Sign in with Gmail first.');
  }
  const available = await isBiometricAvailable();
  if (!available) {
    throw new Error('Fingerprint unlock is unavailable here. Please sign in with Gmail.');
  }

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: randomChallenge(),
      allowCredentials: [
        {
          id: base64UrlToBuffer(record.credentialId),
          type: 'public-key',
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    },
  });

  if (!assertion) {
    throw new Error('Fingerprint verification cancelled. Use Gmail login instead.');
  }

  return record.user;
}
