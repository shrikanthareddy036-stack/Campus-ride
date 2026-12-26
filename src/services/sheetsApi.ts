import type { LiveRide, UserProfile, VehicleCategory } from '../types';
import { parseSheetsResponse } from '../utils/rides';

export const SHEETS_API_URL =
  'https://script.google.com/macros/s/AKfycbzwd82trbNV4JwSqlbFZDRwHr7xbrSWIMBKCu_cPYeLC9X8NV_IF_rvUFcy_97xQEMY/exec';

export interface SheetsPostResult {
  status: 'success' | 'error';
  message?: string;
  data?: unknown;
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
  if (!text.trim()) {
    return { status: 'success' };
  }

  try {
    const parsed = JSON.parse(text) as SheetsPostResult;
    if (parsed && parsed.status === 'error') {
      throw new Error(parsed.message || 'Could not save to Google Sheets.');
    }
    return parsed;
  } catch (err) {
    if (err instanceof Error && err.message && !err.message.startsWith('Unexpected token')) {
      throw err;
    }
    // Apps Script sometimes returns plain text on success redirects
    return { status: 'success', message: 'Saved successfully.' };
  }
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

  const payload = (await response.json()) as unknown;
  return parseSheetsResponse(payload);
}

export async function registerUserInSheet(user: UserProfile): Promise<SheetsPostResult> {
  return postToSheets({
    action: 'register',
    type: 'user',
    sheet: 'Users',
    name: user.name.trim(),
    email: user.email.trim().toLowerCase(),
    phone: user.phone.trim(),
    photo: user.photo,
    createdAt: new Date().toISOString(),
  });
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
    action: 'postRide',
    type: 'ride',
    sheet: 'Rides',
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
    action: 'bookRide',
    type: 'booking',
    sheet: 'Rides',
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
