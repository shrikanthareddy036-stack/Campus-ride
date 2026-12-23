import type { BookingDurationKey, PromoOffer, VehicleCategory } from '../types';

export const DURATION_OPTIONS: Array<{
  key: BookingDurationKey;
  label: string;
  hours: number;
  subtitle: string;
}> = [
  { key: '30m', label: '30 mins', hours: 0.5, subtitle: 'Quick hop' },
  { key: '1h', label: '1 hr', hours: 1, subtitle: 'Between lectures' },
  { key: '3h', label: '3 hrs', hours: 3, subtitle: 'Lab or library' },
  { key: 'day', label: 'Full Day', hours: 12, subtitle: 'Best value' },
];

export const VALID_PROMOS: Record<string, PromoOffer> = {
  CAMPUS50: {
    code: 'CAMPUS50',
    title: 'Zero Deposit for 1st Ride',
    subtitle: '50% off up to ₹50 + ₹0 security deposit',
    accent: 'orange',
    discountFlat: 0,
    discountPercent: 50,
    maxDiscount: 50,
    minSubtotal: 10,
    zeroDeposit: true,
  },
  HOSTEL20: {
    code: 'HOSTEL20',
    title: 'Hostel Mate Saver',
    subtitle: 'Flat ₹20 off on rides above ₹40',
    accent: 'emerald',
    discountFlat: 20,
    discountPercent: 0,
    maxDiscount: 20,
    minSubtotal: 40,
  },
  LIBRARY15: {
    code: 'LIBRARY15',
    title: 'Late Night Library Pass',
    subtitle: '₹15 off on Central Library pickups',
    accent: 'ink',
    discountFlat: 15,
    discountPercent: 0,
    maxDiscount: 15,
    minSubtotal: 25,
  },
};

export interface FareBreakdown {
  baseFare: number;
  platformFee: number;
  deposit: number;
  discount: number;
  total: number;
  promoApplied?: PromoOffer;
  promoError?: string;
}

export function calculateFareBreakdown(
  hourlyRate: number,
  dailyRate: number,
  category: VehicleCategory,
  durationKey: BookingDurationKey,
  rawPromoCode?: string
): FareBreakdown {
  const safeHourly = Math.max(0, Math.round(hourlyRate));
  const safeDaily = Math.max(0, Math.round(dailyRate));

  let baseFare = safeHourly;
  if (durationKey === '30m') {
    baseFare = Math.max(10, Math.round(safeHourly * 0.6));
  } else if (durationKey === '1h') {
    baseFare = safeHourly;
  } else if (durationKey === '3h') {
    baseFare = Math.round(safeHourly * 2.8);
  } else if (durationKey === 'day') {
    baseFare = safeDaily;
  }

  const platformFee = baseFare >= 50 ? 5 : 2;
  let deposit = category === 'cycle' ? 0 : category === 'ecycle' ? 50 : category === 'scooter' ? 100 : 150;

  let discount = 0;
  let promoApplied: PromoOffer | undefined;
  let promoError: string | undefined;

  const trimmed = (rawPromoCode ?? '').trim().toUpperCase();
  if (trimmed.length > 0) {
    const offer = VALID_PROMOS[trimmed];
    if (!offer) {
      promoError = `Code "${trimmed}" is not valid on campus right now.`;
    } else if (baseFare < offer.minSubtotal) {
      promoError = `${offer.code} requires a minimum fare of ₹${offer.minSubtotal}.`;
    } else {
      promoApplied = offer;
      if (offer.discountPercent > 0) {
        discount = Math.min(offer.maxDiscount, Math.round((baseFare * offer.discountPercent) / 100));
      } else {
        discount = Math.min(offer.maxDiscount, offer.discountFlat);
      }
      if (offer.zeroDeposit) {
        deposit = 0;
      }
    }
  }

  const total = Math.max(5, baseFare + platformFee - discount);
  return {
    baseFare,
    platformFee,
    deposit,
    discount,
    total,
    promoApplied,
    promoError,
  };
}

export function calculateRunningFare(hourlyRate: number, elapsedSeconds: number): number {
  const safeSeconds = Math.max(0, elapsedSeconds);
  const billedHours = Math.max(0.25, safeSeconds / 3600);
  return Math.max(5, Math.round(hourlyRate * billedHours));
}

export function calculateCo2SavedGrams(category: VehicleCategory, durationMinutes: number): number {
  const mins = Math.max(10, Math.round(durationMinutes));
  const avgKm = (mins / 60) * (category === 'cycle' ? 9 : category === 'ecycle' ? 15 : 20);
  // Car emits ~180g CO2/km; cycles/e-cycles save nearly all, scooters save vs solo car ride
  const perKmSaving =
    category === 'cycle' ? 180 : category === 'ecycle' ? 165 : category === 'scooter' ? 125 : 95;
  return Math.round(avgKm * perKmSaving);
}

export function formatDurationTimer(elapsedSeconds: number): string {
  const total = Math.max(0, Math.floor(elapsedSeconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function isValidCollegeEmail(email: string): boolean {
  const cleaned = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    return false;
  }
  const domain = cleaned.split('@')[1] ?? '';
  return domain.endsWith('.ac.in') || domain.endsWith('.edu') || domain.endsWith('.edu.in');
}

export function generateHandoverOtp(seed?: string): string {
  if (!seed) {
    return String(Math.floor(1000 + Math.random() * 9000));
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

export interface NewListingInput {
  model: string;
  hourlyRate: number;
  dailyRate: number;
  pickupSpot: string;
  slots: string[];
}

export function validateNewListing(input: NewListingInput): { valid: boolean; error?: string } {
  if (input.model.trim().length < 3) {
    return { valid: false, error: 'Enter your vehicle model (at least 3 characters).' };
  }
  if (!Number.isFinite(input.hourlyRate) || input.hourlyRate < 5 || input.hourlyRate > 300) {
    return { valid: false, error: 'Hourly rate must be between ₹5 and ₹300.' };
  }
  if (!Number.isFinite(input.dailyRate) || input.dailyRate < input.hourlyRate) {
    return { valid: false, error: 'Daily rate should be at least equal to the hourly rate.' };
  }
  if (input.pickupSpot.trim().length < 4) {
    return { valid: false, error: 'Specify a clear campus pickup spot (e.g., Hostel A Gate).' };
  }
  if (input.slots.length === 0) {
    return { valid: false, error: 'Select at least one free class-hour slot.' };
  }
  return { valid: true };
}
