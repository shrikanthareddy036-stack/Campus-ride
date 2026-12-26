import type { LiveRide, UserProfile, VehicleCategory } from '../types';
import { parseSheetsResponse } from '../utils/rides';

export const SHEETS_API_URL =
  'https://script.google.com/macros/s/AKfycbzwd82trbNV4JwSqlbFZDRwHr7xbrSWIMBKCu_cPYeLC9X8NV_IF_rvUFcy_97xQEMY/exec';

export interface SheetsPostPayloadData {
  id?: string | number;
  [key: string]: unknown;
}

export interface SheetsPostResult {
  status: 'success' | 'error';
  id?: string | number;
  user?: SheetsPostPayloadData;
  data?: SheetsPostPayloadData;
  message?: string;
}

export interface RegisteredUserResult {
  id: string;
  user: UserProfile;
  raw: SheetsPostResult;
}

export function extractResponseId(result: unknown): string {
  if (!result || typeof result !== 'object') return '';
  const obj = result as Record<string, unknown>;
  const userObj =
    obj.user && typeof obj.user === 'object' ? (obj.user as Record<string, unknown>) : undefined;
  const dataObj =
    obj.data && typeof obj.data === 'object' ? (obj.data as Record<string, unknown>) : undefined;

  const candidate = obj.id ?? userObj?.id ?? dataObj?.id;
  if (candidate === undefined || candidate === null) return '';
  return String(candidate).trim();
}

export function parsePostResponse(text: string): SheetsPostResult {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Empty response received from Google Sheets. Please try again.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('Unexpected response format from Google Sheets. Please check your Apps Script deployment.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid response payload received from Google Sheets.');
  }

  const result = parsed as SheetsPostResult;
  if (result.status === 'error') {
    throw new Error(
      typeof result.message === 'string' && result.message.trim()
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
  const userData = {
    action: 'register',
    type: 'user',
    name: user.name.trim(),
    email: user.email.trim().toLowerCase(),
    phone: user.phone.trim(),
    photo: user.photo,
    createdAt: new Date().toISOString(),
  };

  const result = await postToSheets({
    sheet: 'Users',
    ...userData,
  });

  const userId = extractResponseId(result);
  if (!userId) {
    throw new Error(
      result.message || 'Sign-up succeeded but no user ID was returned by the server. Please try again.'
    );
  }

  return {
    id: userId,
    user: {
      id: userId,
      name:
        typeof result?.user?.name === 'string' && result.user.name.trim()
          ? result.user.name.trim()
          : userData.name,
      email:
        typeof result?.user?.email === 'string' && result.user.email.trim()
          ? result.user.email.trim().toLowerCase()
          : userData.email,
      phone:
        typeof result?.user?.phone === 'string' && result.user.phone.trim()
          ? result.user.phone.trim()
          : userData.phone,
      photo:
        typeof result?.user?.photo === 'string' && result.user.photo.trim()
          ? result.user.photo.trim()
          : userData.photo,
      verifiedAt: user.verifiedAt ?? userData.createdAt,
    },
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
  return postToSheets({
    sheet: 'Rides',
    action: 'postRide',
    type: 'ride',
    id: rideId,
    pickup: input.pickup.trim(),
    drop: input.drop.trim(),
    time: input.time.trim(),
    bikeDetails: input.bikeDetails.trim(),
    category: input.category,
    helmetIncluded: input.helmetIncluded ? 'Yes' : 'No',
    price: Math.round(input.price),
    riderName: user.name.trim(),
    riderEmail: user.email.trim().toLowerCase(),
    riderPhone: user.phone.trim(),
    riderPhoto: user.photo,
    status: 'available',
    createdAt: new Date().toISOString(),
  });
}

export async function bookRideInSheet(
  ride: LiveRide,
  passenger: UserProfile
): Promise<SheetsPostResult> {
  return postToSheets({
    sheet: 'Rides',
    action: 'bookRide',
    type: 'booking',
    rideId: ride.id,
    id: ride.id,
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
    passengerName: passenger.name.trim(),
    passengerEmail: passenger.email.trim().toLowerCase(),
    passengerPhone: passenger.phone.trim(),
    passengerPhoto: passenger.photo,
    status: 'booked',
    bookedAt: new Date().toISOString(),
  });
}
