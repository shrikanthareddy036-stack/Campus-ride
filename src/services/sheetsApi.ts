import type { LiveRide, UserProfile, VehicleCategory } from '../types';
import { parseSheetsResponse } from '../utils/rides';

export const SHEETS_API_URL =
  'https://script.google.com/macros/s/AKfycbzwd82trbNV4JwSqlbFZDRwHr7xbrSWIMBKCu_cPYeLC9X8NV_IF_rvUFcy_97xQEMY/exec';

export interface SheetsPostPayloadData {
  id?: string | number;
  name?: string;
  email?: string;
  phone?: string;
  photo?: string;
  [key: string]: unknown;
}

export interface SheetsPostResult {
  status?: 'success' | 'error';
  id?: string | number;
  row?: unknown[];
  user?: SheetsPostPayloadData;
  data?: SheetsPostPayloadData;
  message?: string;
}

export interface RegisteredUserResult {
  id: string;
  user: UserProfile;
  raw: SheetsPostResult;
}

export function generateFallbackUserId(): string {
  return 'ID_' + Date.now();
}

export function extractResponseId(result: unknown): string {
  if (!result || typeof result !== 'object') return '';
  const obj = result as SheetsPostResult;
  const userObj =
    obj?.user && typeof obj.user === 'object' && !Array.isArray(obj.user) ? obj.user : undefined;
  const dataObj =
    obj?.data && typeof obj.data === 'object' && !Array.isArray(obj.data) ? obj.data : undefined;
  const rowFirst =
    Array.isArray(obj?.row) && obj.row.length > 0 && obj.row[0] !== undefined && obj.row[0] !== null
      ? obj.row[0]
      : undefined;

  const candidate = obj?.id ?? userObj?.id ?? dataObj?.id ?? rowFirst;
  if (candidate === undefined || candidate === null) return '';
  return String(candidate).trim();
}

export function parsePostResponse(text: string): SheetsPostResult {
  const trimmed = (text ?? '').trim();
  if (!trimmed) {
    return { status: 'success' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(
      'Unexpected response format from Google Sheets. Please check your Apps Script deployment.'
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid response payload received from Google Sheets.');
  }

  const result = parsed as SheetsPostResult;
  if (result?.status === 'error') {
    throw new Error(
      typeof result?.message === 'string' && result.message.trim()
        ? result.message.trim()
        : 'Could not save to Google Sheets. Please try again.'
    );
  }

  return result;
}

async function postToSheets(payload: Record<string, unknown>): Promise<SheetsPostResult> {
  const response = await fetch(SHEETS_API_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Server responded with status ${response.status}. Please try again.`);
  }

  const text = await response.text();
  return parsePostResponse(text);
}

export async function fetchLiveRides(): Promise<LiveRide[]> {
  const response = await fetch(SHEETS_API_URL, {
    method: 'GET',
    redirect: 'follow',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Could not load live rides (HTTP ${response.status}).`);
  }

  const text = await response.text();
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error('Could not parse live rides response from Google Sheets.');
  }
  return parseSheetsResponse(payload);
}

export async function registerUserInSheet(user: UserProfile): Promise<RegisteredUserResult> {
  const now = new Date().toISOString();
  const initialId = user?.id?.trim() || generateFallbackUserId();

  const userRecord = {
    id: initialId,
    name: user.name.trim(),
    email: user.email.trim().toLowerCase(),
    phone: user.phone.trim(),
    photo: user.photo,
    createdAt: now,
  };

  // Send both top-level fields and nested `data`/`user` objects so Apps Script
  // handlers reading either `payload.id`, `payload.data.id`, or `payload.user.id`
  // never crash with "Cannot read properties of undefined (reading 'id')".
  const result = await postToSheets({
    sheet: 'Users',
    action: 'register',
    type: 'user',
    ...userRecord,
    user: userRecord,
    data: userRecord,
  });

  // Stop immediately on explicit error (already thrown in parsePostResponse, double-guarded here)
  if (result?.status === 'error') {
    throw new Error(
      typeof result?.message === 'string' && result.message.trim()
        ? result.message.trim()
        : 'Could not save your account to Google Sheets.'
    );
  }

  const resolvedId =
    extractResponseId(result) ||
    (result?.id !== undefined && result?.id !== null ? String(result.id).trim() : '') ||
    (result?.user?.id !== undefined && result?.user?.id !== null
      ? String(result.user.id).trim()
      : '') ||
    (result?.data?.id !== undefined && result?.data?.id !== null
      ? String(result.data.id).trim()
      : '') ||
    initialId ||
    generateFallbackUserId();

  const source =
    result?.data && typeof result.data === 'object' && !Array.isArray(result.data)
      ? result.data
      : result?.user && typeof result.user === 'object' && !Array.isArray(result.user)
        ? result.user
        : undefined;

  const userObject: UserProfile = {
    id: resolvedId,
    name:
      typeof source?.name === 'string' && source.name.trim()
        ? source.name.trim()
        : userRecord.name,
    email:
      typeof source?.email === 'string' && source.email.trim()
        ? source.email.trim().toLowerCase()
        : userRecord.email,
    phone:
      typeof source?.phone === 'string' && source.phone.trim()
        ? source.phone.trim()
        : userRecord.phone,
    photo:
      typeof source?.photo === 'string' && source.photo.trim()
        ? source.photo.trim()
        : userRecord.photo,
    verifiedAt: user?.verifiedAt ?? now,
  };

  return {
    id: resolvedId,
    user: userObject,
    raw: result,
  };
}

export interface PostRidePayload {
  pickup: string;
  drop: string;
  time: string;
  bikeDetails: string;
  category: VehicleCategory;
  helmetIncluded: boolean;
  price: number;
}

export async function postRideToSheet(
  input: PostRidePayload,
  user: UserProfile
): Promise<SheetsPostResult> {
  const rideId = `RIDE-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  const rideRecord = {
    id: rideId,
    pickup: input.pickup.trim(),
    drop: input.drop.trim(),
    time: input.time.trim(),
    bikeDetails: input.bikeDetails.trim(),
    category: input.category,
    helmetIncluded: input.helmetIncluded ? 'Yes' : 'No',
    price: Math.round(input.price),
    riderId: user?.id ?? '',
    riderName: user.name.trim(),
    riderEmail: user.email.trim().toLowerCase(),
    riderPhone: user.phone.trim(),
    riderPhoto: user.photo,
    status: 'available',
    createdAt: new Date().toISOString(),
  };

  return postToSheets({
    sheet: 'Rides',
    action: 'postRide',
    type: 'ride',
    ...rideRecord,
    data: rideRecord,
  });
}

export async function bookRideInSheet(
  ride: LiveRide,
  passenger: UserProfile
): Promise<SheetsPostResult> {
  const rideId = ride?.id ?? `RIDE-${Date.now()}`;
  const bookingRecord = {
    rideId,
    id: rideId,
    pickup: ride.pickup,
    drop: ride.drop,
    time: ride.time,
    bikeDetails: ride.bikeDetails,
    category: ride.category,
    helmetIncluded: ride.helmetIncluded ? 'Yes' : 'No',
    price: ride.price,
    riderName: ride.riderName,
    riderEmail: ride.riderEmail,
    riderPhone: ride.riderPhone,
    riderPhoto: ride.riderPhoto,
    passengerId: passenger?.id ?? '',
    passengerName: passenger.name.trim(),
    passengerEmail: passenger.email.trim().toLowerCase(),
    passengerPhone: passenger.phone.trim(),
    passengerPhoto: passenger.photo,
    status: 'booked',
    bookedAt: new Date().toISOString(),
  };

  return postToSheets({
    sheet: 'Rides',
    action: 'bookRide',
    type: 'booking',
    ...bookingRecord,
    data: bookingRecord,
  });
}
