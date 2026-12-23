export type AppTab = 'home' | 'map' | 'host' | 'rides' | 'profile';

export type AppMode = 'rider' | 'host';

export type VehicleCategory = 'cycle' | 'ecycle' | 'scooter' | 'bike';

export type CampusZone =
  | 'All Zones'
  | 'Main Gate'
  | 'Hostel Block A'
  | 'Central Library'
  | 'Tech Park'
  | 'Food Court';

export type BookingDurationKey = '30m' | '1h' | '3h' | 'day';

export interface VehicleHost {
  name: string;
  department: string;
  year: string;
  rating: number;
  ridesHosted: number;
  phone: string;
  initials: string;
}

export interface Vehicle {
  id: string;
  model: string;
  category: VehicleCategory;
  zone: Exclude<CampusZone, 'All Zones'>;
  pickupSpot: string;
  distanceMeters: number;
  walkMinutes: number;
  hourlyRate: number;
  dailyRate: number;
  energyLevel: number; // % battery or fuel
  energyLabel: 'Battery' | 'Fuel' | 'Manual';
  helmetIncluded: boolean;
  rating: number;
  reviewCount: number;
  host: VehicleHost;
  image?: string;
  artworkVariant?: 'ather' | 'firefox' | 'pulsar' | 'rockrider';
  colorTag: string;
  plateSuffix: string;
  mapX: number; // 0-100 coordinate on campus SVG map
  mapY: number; // 0-100 coordinate on campus SVG map
  availableSlots: string[];
  available: boolean;
  isUserListing?: boolean;
}

export interface StudentProfile {
  name: string;
  email: string;
  branch: string;
  year: string;
  rollNumber: string;
  hostel: string;
  verified: boolean;
  idCardName?: string;
  idCardPreview?: string;
  verifiedAt?: string;
}

export interface PromoOffer {
  code: string;
  title: string;
  subtitle: string;
  accent: 'orange' | 'emerald' | 'ink';
  discountFlat: number;
  discountPercent: number;
  maxDiscount: number;
  minSubtotal: number;
  zeroDeposit?: boolean;
}

export interface RideChecklist {
  brakes: boolean;
  tyres: boolean;
  helmet: boolean;
}

export type ActiveRideStatus = 'awaiting_handover' | 'in_progress' | 'completed_pending_review';

export interface ActiveRide {
  id: string;
  vehicleId: string;
  durationKey: BookingDurationKey;
  durationLabel: string;
  otp: string;
  qrCodeToken: string;
  status: ActiveRideStatus;
  paymentMethod: 'wallet' | 'upi';
  promoCode?: string;
  baseFare: number;
  discount: number;
  platformFee: number;
  deposit: number;
  totalPaid: number;
  bookedAt: number;
  startedAt?: number;
  endedAt?: number;
  checklist: RideChecklist;
  hostName: string;
  hostPhone: string;
  vehicleModel: string;
  pickupSpot: string;
  zone: Exclude<CampusZone, 'All Zones'>;
  category: VehicleCategory;
  hourlyRate: number;
}

export interface PastRide {
  id: string;
  vehicleId: string;
  vehicleModel: string;
  hostName: string;
  category: VehicleCategory;
  zone: Exclude<CampusZone, 'All Zones'>;
  dateLabel: string;
  durationLabel: string;
  totalPaid: number;
  co2SavedGrams: number;
  rating?: number;
  compliments?: string[];
}

export interface HostRequest {
  id: string;
  vehicleId: string;
  vehicleModel: string;
  riderName: string;
  riderBranch: string;
  riderYear: string;
  durationLabel: string;
  pickupSlot: string;
  payout: number;
  otp: string;
  status: 'pending' | 'accepted' | 'declined' | 'handed_over';
}

export interface WalletTransaction {
  id: string;
  title: string;
  subtitle: string;
  amount: number; // positive credit, negative debit
  timestamp: string;
  type: 'ride' | 'topup' | 'earning' | 'refund' | 'withdrawal';
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
}

export interface SvgLayerItem {
  id: string;
  label: string;
  visible: boolean;
}
