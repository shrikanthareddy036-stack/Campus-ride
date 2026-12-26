import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, requireFirebaseAuth } from '../firebase';
import type { LiveRide, PreferredVehicle, RideRequest, UserProfile, VehicleCategory } from '../types';
import {
  buildBookingUpdateData,
  buildGuaranteedUserObject,
  buildRideRequestWriteData,
  buildRideWriteData,
  formatFriendlyFirestoreError,
  sortRideRequestsNewestFirst,
  sortRidesNewestFirst,
} from '../utils/firestoreHelpers';
import { normalizeRideDoc, normalizeRideRequestDoc } from '../utils/rides';

export const USERS_COLLECTION = 'users';
export const RIDES_COLLECTION = 'rides';
export const RIDE_REQUESTS_COLLECTION = 'ride_requests';

export interface PostRidePayload {
  pickup: string;
  drop: string;
  time: string;
  bikeDetails: string;
  category: VehicleCategory;
  helmetIncluded: boolean;
  price: number;
}

export interface PostRideRequestPayload {
  pickup: string;
  drop: string;
  time: string;
  preferredVehicle: PreferredVehicle;
  notes?: string;
}

export interface RegisterUserResult {
  id: string;
  user: UserProfile;
}

export interface PostRideResult {
  id: string;
  ride: LiveRide;
}

export interface PostRideRequestResult {
  id: string;
  request: RideRequest;
}

function buildRidesQuery() {
  return query(collection(db, RIDES_COLLECTION), orderBy('createdAt', 'desc'), limit(100));
}

function buildRideRequestsQuery() {
  return query(collection(db, RIDE_REQUESTS_COLLECTION), orderBy('createdAt', 'desc'), limit(100));
}

/**
 * Fetches an existing profile document from Firestore `users/{uid}` if present.
 */
export async function fetchUserProfileByUid(uid: string): Promise<UserProfile | null> {
  const cleanUid = uid.trim();
  if (!cleanUid) return null;
  const path = `${USERS_COLLECTION}/${cleanUid}`;

  try {
    await requireFirebaseAuth();
    const snap = await getDoc(doc(db, USERS_COLLECTION, cleanUid));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<UserProfile>;
    return buildGuaranteedUserObject(data, snap.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

/**
 * Saves or updates a user profile in Firestore `users/{request.auth.uid}`.
 * No face photo or image payload is required.
 */
export async function registerUserInFirestore(
  user: Partial<UserProfile>,
  explicitUid?: string
): Promise<RegisterUserResult> {
  try {
    const authUser = await requireFirebaseAuth();
    const docId = explicitUid?.trim() || authUser.uid;
    const safeUser = buildGuaranteedUserObject(user, docId);
    const path = `${USERS_COLLECTION}/${docId}`;

    await setDoc(
      doc(db, USERS_COLLECTION, docId),
      {
        id: docId,
        authUid: authUser.uid,
        name: safeUser.name,
        email: safeUser.email,
        phone: safeUser.phone,
        photo: safeUser.photo,
        verifiedAt: safeUser.verifiedAt,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return {
      id: docId,
      user: safeUser,
    };
  } catch (error) {
    const targetPath = explicitUid ? `${USERS_COLLECTION}/${explicitUid}` : USERS_COLLECTION;
    handleFirestoreError(error, OperationType.WRITE, targetPath);
    throw new Error(formatFriendlyFirestoreError(error, 'saving your profile'));
  }
}

/**
 * Fetches the latest live rides once from Firestore `rides` collection.
 */
export async function fetchLiveRides(): Promise<LiveRide[]> {
  try {
    await requireFirebaseAuth();
    const snapshot = await getDocs(buildRidesQuery());
    const parsed: LiveRide[] = [];
    snapshot.forEach((docSnap) => {
      const ride = normalizeRideDoc(docSnap.id, docSnap.data());
      if (ride) parsed.push(ride);
    });
    return sortRidesNewestFirst(parsed);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, RIDES_COLLECTION);
    throw new Error(formatFriendlyFirestoreError(error, 'loading live rides'));
  }
}

/**
 * Subscribes to real-time updates on the latest 100 rides in Firestore for the
 * currently authenticated Google user.
 */
export function subscribeLiveRides(
  onData: (rides: LiveRide[]) => void,
  onError: (message: string) => void
): () => void {
  if (!auth.currentUser) {
    return () => {};
  }

  return onSnapshot(
    buildRidesQuery(),
    (snapshot) => {
      const parsed: LiveRide[] = [];
      snapshot.forEach((docSnap) => {
        const ride = normalizeRideDoc(docSnap.id, docSnap.data());
        if (ride) parsed.push(ride);
      });
      onData(sortRidesNewestFirst(parsed));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, RIDES_COLLECTION);
      onError(formatFriendlyFirestoreError(error, 'syncing live rides'));
    }
  );
}

/**
 * Publishes a new open ride to the Firestore `rides` collection.
 */
export async function postRideToFirestore(
  input: PostRidePayload,
  user: UserProfile
): Promise<PostRideResult> {
  try {
    const authUser = await requireFirebaseAuth();
    const payload = buildRideWriteData(input, user, new Date().toISOString(), authUser.uid);
    const docRef = await addDoc(collection(db, RIDES_COLLECTION), payload);
    const ride = normalizeRideDoc(docRef.id, payload) ?? {
      id: docRef.id,
      pickup: payload.pickup,
      drop: payload.drop,
      time: payload.time,
      bikeDetails: payload.bikeDetails,
      category: payload.category,
      helmetIncluded: payload.helmetIncluded,
      price: payload.price,
      riderName: payload.riderName,
      riderEmail: payload.riderEmail,
      riderPhone: payload.riderPhone,
      riderPhoto: payload.riderPhoto,
      status: payload.status,
      createdAt: payload.createdAt,
    };
    return { id: docRef.id, ride };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, RIDES_COLLECTION);
    throw new Error(formatFriendlyFirestoreError(error, 'posting your ride'));
  }
}

/**
 * Books an available ride atomically using a Firestore transaction so two
 * passengers cannot overwrite each other's booking on the same ride.
 */
export async function bookRideInFirestore(
  ride: LiveRide,
  passenger: UserProfile
): Promise<void> {
  const rideId = ride?.id?.trim();
  if (!rideId) {
    throw new Error('This ride is missing an ID and cannot be booked right now.');
  }

  const path = `${RIDES_COLLECTION}/${rideId}`;
  const rideRef = doc(db, RIDES_COLLECTION, rideId);

  try {
    const authUser = await requireFirebaseAuth();
    const bookingUpdate = buildBookingUpdateData(
      passenger,
      new Date().toISOString(),
      authUser.uid
    );
    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(rideRef);
      if (!snap.exists()) {
        throw new Error('This ride is no longer available.');
      }
      const current = snap.data() as Record<string, unknown>;
      const currentStatus = String(current?.status ?? 'available').toLowerCase();
      if (currentStatus !== 'available') {
        throw new Error('This ride has already been booked by another passenger.');
      }
      transaction.update(rideRef, bookingUpdate);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw new Error(formatFriendlyFirestoreError(error, 'booking this ride'));
  }
}

/**
 * Fetches passenger ride requests once from Firestore `ride_requests` collection.
 */
export async function fetchRideRequests(): Promise<RideRequest[]> {
  try {
    await requireFirebaseAuth();
    const snapshot = await getDocs(buildRideRequestsQuery());
    const parsed: RideRequest[] = [];
    snapshot.forEach((docSnap) => {
      const req = normalizeRideRequestDoc(docSnap.id, docSnap.data());
      if (req) parsed.push(req);
    });
    return sortRideRequestsNewestFirst(parsed);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, RIDE_REQUESTS_COLLECTION);
    throw new Error(formatFriendlyFirestoreError(error, 'loading passenger requests'));
  }
}

/**
 * Subscribes to real-time updates on the latest 100 passenger ride requests.
 */
export function subscribeRideRequests(
  onData: (requests: RideRequest[]) => void,
  onError: (message: string) => void
): () => void {
  if (!auth.currentUser) {
    return () => {};
  }

  return onSnapshot(
    buildRideRequestsQuery(),
    (snapshot) => {
      const parsed: RideRequest[] = [];
      snapshot.forEach((docSnap) => {
        const req = normalizeRideRequestDoc(docSnap.id, docSnap.data());
        if (req) parsed.push(req);
      });
      onData(sortRideRequestsNewestFirst(parsed));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, RIDE_REQUESTS_COLLECTION);
      onError(formatFriendlyFirestoreError(error, 'syncing passenger requests'));
    }
  );
}

/**
 * Posts a passenger ride requirement to the separate `ride_requests` collection.
 */
export async function postRideRequestToFirestore(
  input: PostRideRequestPayload,
  user: UserProfile
): Promise<PostRideRequestResult> {
  try {
    const authUser = await requireFirebaseAuth();
    const payload = buildRideRequestWriteData(input, user, new Date().toISOString(), authUser.uid);
    const docRef = await addDoc(collection(db, RIDE_REQUESTS_COLLECTION), payload);
    const request = normalizeRideRequestDoc(docRef.id, payload) ?? {
      id: docRef.id,
      pickup: payload.pickup,
      drop: payload.drop,
      time: payload.time,
      preferredVehicle: payload.preferredVehicle,
      notes: payload.notes || undefined,
      passengerId: payload.passengerId,
      passengerAuthUid: payload.passengerAuthUid,
      passengerName: payload.passengerName,
      passengerEmail: payload.passengerEmail,
      passengerPhone: payload.passengerPhone,
      passengerPhoto: payload.passengerPhoto,
      status: payload.status,
      createdAt: payload.createdAt,
    };
    return { id: docRef.id, request };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, RIDE_REQUESTS_COLLECTION);
    throw new Error(formatFriendlyFirestoreError(error, 'posting your requirement'));
  }
}

/**
 * Marks a passenger ride request as fulfilled once matched with a driver.
 */
export async function markRideRequestFulfilledInFirestore(requestId: string): Promise<void> {
  const cleanId = requestId.trim();
  if (!cleanId) {
    throw new Error('Request ID is missing.');
  }
  const path = `${RIDE_REQUESTS_COLLECTION}/${cleanId}`;
  try {
    await requireFirebaseAuth();
    await updateDoc(doc(db, RIDE_REQUESTS_COLLECTION, cleanId), {
      status: 'fulfilled',
      fulfilledAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw new Error(formatFriendlyFirestoreError(error, 'updating your request'));
  }
}
