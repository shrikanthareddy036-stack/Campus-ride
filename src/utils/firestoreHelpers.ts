import type {
  LiveRide,
  PreferredVehicle,
  RideRequest,
  RideRequestStatus,
  RideStatus,
  UserProfile,
  VehicleCategory,
} from '../types';
import { isSafeImageUrl } from './validation';

export function buildUserDocId(email: string, existingId?: string): string {
  const cleanId = typeof existingId === 'string' ? existingId.trim() : '';
  if (cleanId && !cleanId.includes('/')) {
    return cleanId;
  }
  const cleanEmail = email.trim().toLowerCase().replace(/\//g, '_');
  if (cleanEmail) {
    return cleanEmail;
  }
  return `ID_${Date.now()}`;
}

export function buildGuaranteedUserObject(
  input: Partial<UserProfile>,
  fallbackId?: string
): UserProfile {
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const idCandidate =
    (typeof fallbackId === 'string' && fallbackId.trim()) ||
    (typeof input.id === 'string' && input.id.trim()) ||
    buildUserDocId(email);

  const safePhoto =
    typeof input.photo === 'string' && isSafeImageUrl(input.photo) ? input.photo : '';

  return {
    id: idCandidate || `ID_${Date.now()}`,
    name: typeof input.name === 'string' ? input.name.trim() : '',
    email,
    phone: typeof input.phone === 'string' ? input.phone.trim() : '',
    photo: safePhoto,
    verifiedAt:
      typeof input.verifiedAt === 'string' && input.verifiedAt.trim()
        ? input.verifiedAt
        : new Date().toISOString(),
  };
}

export interface RideWriteData {
  pickup: string;
  drop: string;
  time: string;
  bikeDetails: string;
  category: VehicleCategory;
  helmetIncluded: boolean;
  price: number;
  riderId: string;
  riderName: string;
  riderEmail: string;
  riderPhone: string;
  riderPhoto: string;
  riderAuthUid?: string;
  status: RideStatus;
  createdAt: string;
}

export function buildRideWriteData(
  input: {
    pickup: string;
    drop: string;
    time: string;
    bikeDetails: string;
    category: VehicleCategory;
    helmetIncluded: boolean;
    price: number;
  },
  user: UserProfile,
  nowIso = new Date().toISOString(),
  authUid?: string
): RideWriteData {
  const safeUser = buildGuaranteedUserObject(user, authUid);
  const payload: RideWriteData = {
    pickup: input.pickup.trim(),
    drop: input.drop.trim(),
    time: input.time.trim(),
    bikeDetails: input.bikeDetails.trim(),
    category: input.category,
    helmetIncluded: Boolean(input.helmetIncluded),
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    riderId: authUid ?? safeUser.id ?? `ID_${Date.now()}`,
    riderName: safeUser.name,
    riderEmail: safeUser.email,
    riderPhone: safeUser.phone,
    riderPhoto: safeUser.photo,
    status: 'available',
    createdAt: nowIso,
  };
  if (authUid) {
    payload.riderAuthUid = authUid;
  }
  return payload;
}

export function buildBookingUpdateData(
  passenger: UserProfile,
  nowIso = new Date().toISOString(),
  authUid?: string
): {
  passengerId: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone: string;
  passengerPhoto: string;
  passengerAuthUid?: string;
  status: RideStatus;
  bookedAt: string;
} {
  const safePassenger = buildGuaranteedUserObject(passenger, authUid);
  const payload: {
    passengerId: string;
    passengerName: string;
    passengerEmail: string;
    passengerPhone: string;
    passengerPhoto: string;
    passengerAuthUid?: string;
    status: RideStatus;
    bookedAt: string;
  } = {
    passengerId: authUid ?? safePassenger.id ?? `ID_${Date.now()}`,
    passengerName: safePassenger.name,
    passengerEmail: safePassenger.email,
    passengerPhone: safePassenger.phone,
    passengerPhoto: safePassenger.photo,
    status: 'booked',
    bookedAt: nowIso,
  };
  if (authUid) {
    payload.passengerAuthUid = authUid;
  }
  return payload;
}

export function formatFriendlyFirestoreError(error: unknown, action: string): string {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const hay = `${code} ${rawMessage}`.toLowerCase();

  if (hay.includes('unauthorized-domain')) {
    return rawMessage || 'This domain is not authorized for Google Sign-In in Firebase Console.';
  }
  if (hay.includes('popup-closed-by-user') || hay.includes('popup-blocked')) {
    return rawMessage;
  }
  if (
    hay.includes('operation-not-allowed') ||
    hay.includes('configuration-not-found') ||
    hay.includes('admin-restricted-operation') ||
    hay.includes('anonymous sign-in is disabled')
  ) {
    return 'Google Sign-In is disabled in Firebase Authentication. Enable it in Firebase Console → Authentication → Sign-in method → Google.';
  }
  if (hay.includes('permission-denied') || hay.includes('missing or insufficient permissions')) {
    return `Permission denied while ${action}. Check that you are signed in and your Firestore security rules allow authenticated access to "users" and "rides".`;
  }
  if (hay.includes('the client is offline') || hay.includes('unavailable') || hay.includes('network-request-failed')) {
    return `Could not reach Firebase Firestore while ${action}. Please check your internet connection and try again.`;
  }
  if (hay.includes('not-found')) {
    return `Firestore database not found. Make sure Cloud Firestore is created in your Firebase project (campusride-8b559).`;
  }
  if (hay.includes('resource-exhausted')) {
    return `Firestore quota limit reached while ${action}. Please try again shortly.`;
  }
  if (hay.includes('already been booked')) {
    return rawMessage;
  }
  return rawMessage || `Could not complete ${action}. Please try again.`;
}

export function sortRidesNewestFirst(rides: LiveRide[]): LiveRide[] {
  return [...rides].sort((a, b) => {
    const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
    const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
    if (Number.isFinite(bTime) && Number.isFinite(aTime) && bTime !== aTime) {
      return bTime - aTime;
    }
    return 0;
  });
}

export interface RideRequestWriteData {
  pickup: string;
  drop: string;
  time: string;
  preferredVehicle: PreferredVehicle;
  notes: string;
  passengerId: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone: string;
  passengerPhoto: string;
  passengerAuthUid?: string;
  status: RideRequestStatus;
  createdAt: string;
}

export function buildRideRequestWriteData(
  input: {
    pickup: string;
    drop: string;
    time: string;
    preferredVehicle: PreferredVehicle;
    notes?: string;
  },
  user: UserProfile,
  nowIso = new Date().toISOString(),
  authUid?: string
): RideRequestWriteData {
  const safeUser = buildGuaranteedUserObject(user, authUid);
  const payload: RideRequestWriteData = {
    pickup: input.pickup.trim(),
    drop: input.drop.trim(),
    time: input.time.trim(),
    preferredVehicle: input.preferredVehicle,
    notes: (input.notes ?? '').trim(),
    passengerId: authUid ?? safeUser.id ?? `ID_${Date.now()}`,
    passengerName: safeUser.name,
    passengerEmail: safeUser.email,
    passengerPhone: safeUser.phone,
    passengerPhoto: safeUser.photo,
    status: 'open',
    createdAt: nowIso,
  };
  if (authUid) {
    payload.passengerAuthUid = authUid;
  }
  return payload;
}

export function sortRideRequestsNewestFirst(requests: RideRequest[]): RideRequest[] {
  return [...requests].sort((a, b) => {
    const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
    const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
    if (Number.isFinite(bTime) && Number.isFinite(aTime) && bTime !== aTime) {
      return bTime - aTime;
    }
    return 0;
  });
}
