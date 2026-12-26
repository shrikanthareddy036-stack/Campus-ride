import type {
  LiveRide,
  PreferredVehicle,
  RideRequest,
  RideRequestStatus,
  RideStatus,
  VehicleCategory,
} from '../types';
import { isSafeImageUrl } from './validation';

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CR';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function pickString(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const direct = row[key];
    if (direct !== undefined && direct !== null && String(direct).trim() !== '') {
      return String(direct).trim();
    }
  }
  const lowerMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(row)) {
    lowerMap.set(k.toLowerCase().replace(/[\s_-]+/g, ''), v);
  }
  for (const key of keys) {
    const normalized = key.toLowerCase().replace(/[\s_-]+/g, '');
    const found = lowerMap.get(normalized);
    if (found !== undefined && found !== null && String(found).trim() !== '') {
      return String(found).trim();
    }
  }
  return '';
}

function pickNumber(row: Record<string, unknown>, keys: string[], fallback = 0): number {
  const raw = pickString(row, keys);
  if (!raw) return fallback;
  const cleaned = raw.replace(/[^\d.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseBool(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw === 1;
  if (typeof raw === 'string') {
    const val = raw.trim().toLowerCase();
    return val === 'true' || val === 'yes' || val === '1' || val === 'included' || val === 'with helmet';
  }
  return false;
}

function inferCategory(rawCategory: string, bikeDetails: string): VehicleCategory {
  const hay = `${rawCategory} ${bikeDetails}`.toLowerCase();
  if (
    hay.includes('yulu') ||
    hay.includes('e-cycle') ||
    hay.includes('ecycle') ||
    hay.includes('electric') ||
    hay.includes('ather') ||
    hay.includes('ola')
  ) {
    return 'ecycle';
  }
  if (
    hay.includes('cycle') ||
    hay.includes('bicycle') ||
    hay.includes('hero sprint') ||
    hay.includes('firefox') ||
    hay.includes('rockrider')
  ) {
    return 'cycle';
  }
  if (
    hay.includes('activa') ||
    hay.includes('jupiter') ||
    hay.includes('access') ||
    hay.includes('scoot') ||
    hay.includes('ntorq') ||
    hay.includes('dio')
  ) {
    return 'scooter';
  }
  return 'bike';
}

function inferStatus(rawStatus: string, passengerEmail: string, passengerName: string): RideStatus {
  const val = rawStatus.trim().toLowerCase();
  if (val.includes('cancel')) return 'cancelled';
  if (val.includes('complete') || val.includes('done') || val.includes('finish')) return 'completed';
  if (val.includes('book') || val.includes('confirm') || val.includes('taken') || passengerEmail || passengerName) {
    return 'booked';
  }
  return 'available';
}

function normalizeTimestamp(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (value && typeof value === 'object' && 'toDate' in value) {
    const toDate = (value as { toDate?: () => Date }).toDate;
    if (typeof toDate === 'function') {
      try {
        return toDate().toISOString();
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export function normalizeRideDoc(docId: string, data: unknown): LiveRide | null {
  if (!data || typeof data !== 'object') return null;
  return normalizeRideRow({ ...(data as Record<string, unknown>), id: docId });
}

export function normalizeRideRow(input: unknown, index = 0): LiveRide | null {
  if (!input || typeof input !== 'object') return null;
  const row = input as Record<string, unknown>;

  const pickup = pickString(row, ['pickup', 'pickupLocation', 'from', 'origin', 'start']);
  const drop = pickString(row, ['drop', 'dropLocation', 'to', 'destination', 'end']);
  const bikeDetails = pickString(row, ['bikeDetails', 'bike', 'vehicle', 'vehicleModel', 'model', 'rideDetails']);
  const riderName = pickString(row, ['riderName', 'hostName', 'driverName', 'name', 'ownerName']);
  const riderEmail = pickString(row, ['riderEmail', 'hostEmail', 'driverEmail', 'email', 'gmail']);

  if (!pickup && !drop && !bikeDetails) {
    return null;
  }

  const time = pickString(row, ['time', 'departureTime', 'pickupTime', 'slot', 'when']) || 'Flexible time';
  const price = pickNumber(row, ['price', 'contribution', 'fare', 'amount', 'cost', 'rate'], 0);
  const rawHelmet = row.helmetIncluded ?? row.helmet ?? row.spareHelmet;
  const rawCategory = pickString(row, ['category', 'vehicleType', 'type']);
  const riderPhone = pickString(row, ['riderPhone', 'hostPhone', 'driverPhone', 'phone', 'mobile']);
  const rawRiderPhoto = pickString(row, ['riderPhoto', 'hostPhoto', 'driverPhoto', 'photo', 'facePhoto', 'avatar']);

  const passengerName = pickString(row, ['passengerName', 'bookedByName', 'bookerName', 'guestName']);
  const passengerEmail = pickString(row, ['passengerEmail', 'bookedByEmail', 'bookerEmail', 'guestEmail']);
  const passengerPhone = pickString(row, ['passengerPhone', 'bookedByPhone', 'bookerPhone', 'guestPhone']);
  const rawPassengerPhoto = pickString(row, ['passengerPhoto', 'bookedByPhoto', 'bookerPhoto', 'guestPhoto']);

  const rawStatus = pickString(row, ['status', 'rideStatus', 'bookingStatus']);
  const createdAt =
    normalizeTimestamp(row.createdAt) ||
    pickString(row, ['timestamp', 'date', 'postedAt']) ||
    undefined;
  const bookedAt =
    normalizeTimestamp(row.bookedAt) ||
    pickString(row, ['bookingTime']) ||
    undefined;
  const id =
    pickString(row, ['id', 'rideId', 'rowId', 'uuid']) ||
    `ride-${index}-${pickup.slice(0, 8)}-${time.slice(0, 6)}`;

  return {
    id,
    pickup: pickup || 'Pickup TBD',
    drop: drop || 'Drop TBD',
    time,
    bikeDetails: bikeDetails || 'Two-wheeler',
    category: inferCategory(rawCategory, bikeDetails),
    helmetIncluded: parseBool(rawHelmet) || bikeDetails.toLowerCase().includes('helmet'),
    price: Math.max(0, Math.round(price)),
    riderName: riderName || 'Ride Host',
    riderEmail: riderEmail.toLowerCase(),
    riderPhone,
    riderPhoto: isSafeImageUrl(rawRiderPhoto) ? rawRiderPhoto : '',
    passengerName: passengerName || undefined,
    passengerEmail: passengerEmail ? passengerEmail.toLowerCase() : undefined,
    passengerPhone: passengerPhone || undefined,
    passengerPhoto: isSafeImageUrl(rawPassengerPhoto) ? rawPassengerPhoto : undefined,
    status: inferStatus(rawStatus, passengerEmail, passengerName),
    createdAt,
    bookedAt,
  };
}

export function filterLiveRides(
  rides: LiveRide[],
  search: string,
  categoryFilter: 'all' | VehicleCategory | 'helmet' | 'under50' | 'available'
): LiveRide[] {
  const q = search.trim().toLowerCase();
  return rides.filter((ride) => {
    if (q) {
      const hay = `${ride.pickup} ${ride.drop} ${ride.bikeDetails} ${ride.riderName} ${ride.time}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (categoryFilter === 'available') return ride.status === 'available';
    if (categoryFilter === 'helmet') return ride.helmetIncluded;
    if (categoryFilter === 'under50') return ride.price <= 50;
    if (categoryFilter !== 'all') return ride.category === categoryFilter;
    return true;
  });
}

function inferPreferredVehicle(raw: string): PreferredVehicle {
  const val = raw.trim().toLowerCase();
  if (val === 'scooter' || val.includes('scoot') || val.includes('activa') || val.includes('jupiter')) {
    return 'scooter';
  }
  if (val === 'ecycle' || val.includes('e-bike') || val.includes('ebike') || val.includes('e-cycle') || val.includes('electric')) {
    return 'ecycle';
  }
  if (val === 'cycle' || val.includes('bicycle')) {
    return 'cycle';
  }
  if (val === 'bike' || val.includes('gear')) {
    return 'bike';
  }
  return 'any';
}

function inferRequestStatus(raw: string): RideRequestStatus {
  const val = raw.trim().toLowerCase();
  if (val.includes('fulfill') || val.includes('close') || val.includes('done') || val.includes('complete')) {
    return 'fulfilled';
  }
  if (val.includes('cancel')) {
    return 'cancelled';
  }
  return 'open';
}

export function formatPreferredVehicleLabel(vehicle: PreferredVehicle): string {
  switch (vehicle) {
    case 'scooter':
      return 'Scooter';
    case 'bike':
      return 'Gear Bike';
    case 'ecycle':
      return 'E-Bike / E-Cycle';
    case 'cycle':
      return 'Cycle';
    default:
      return 'Any Vehicle';
  }
}

export function normalizeRideRequestDoc(docId: string, data: unknown): RideRequest | null {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;

  const pickup = pickString(row, ['pickup', 'pickupLocation', 'from', 'origin']);
  const drop = pickString(row, ['drop', 'dropLocation', 'to', 'destination']);
  if (!pickup && !drop) return null;

  const time = pickString(row, ['time', 'desiredTime', 'departureTime', 'slot']) || 'Flexible time';
  const rawVehicle = pickString(row, ['preferredVehicle', 'vehicleType', 'category']);
  const notes = pickString(row, ['notes', 'note', 'comment', 'details']);
  const passengerId = pickString(row, ['passengerId', 'userId']);
  const passengerAuthUid = pickString(row, ['passengerAuthUid', 'authUid']);
  const passengerName = pickString(row, ['passengerName', 'name']) || 'Passenger';
  const passengerEmail = pickString(row, ['passengerEmail', 'email']).toLowerCase();
  const passengerPhone = pickString(row, ['passengerPhone', 'phone', 'mobile']);
  const rawPassengerPhoto = pickString(row, ['passengerPhoto', 'photo']);
  const rawStatus = pickString(row, ['status']);
  const createdAt = normalizeTimestamp(row.createdAt);
  const fulfilledAt = normalizeTimestamp(row.fulfilledAt);

  return {
    id: docId,
    pickup: pickup || 'Pickup TBD',
    drop: drop || 'Drop TBD',
    time,
    preferredVehicle: inferPreferredVehicle(rawVehicle),
    notes: notes || undefined,
    passengerId: passengerId || undefined,
    passengerAuthUid: passengerAuthUid || undefined,
    passengerName,
    passengerEmail,
    passengerPhone,
    passengerPhoto: isSafeImageUrl(rawPassengerPhoto) ? rawPassengerPhoto : '',
    status: inferRequestStatus(rawStatus),
    createdAt,
    fulfilledAt,
  };
}

export function filterRideRequests(
  requests: RideRequest[],
  search: string,
  filter: 'all' | 'open' | PreferredVehicle
): RideRequest[] {
  const q = search.trim().toLowerCase();
  return requests.filter((req) => {
    if (q) {
      const hay = `${req.pickup} ${req.drop} ${req.time} ${req.passengerName} ${req.notes ?? ''} ${formatPreferredVehicleLabel(req.preferredVehicle)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filter === 'open') return req.status === 'open';
    if (filter !== 'all') return req.preferredVehicle === filter;
    return true;
  });
}
