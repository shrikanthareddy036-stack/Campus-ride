export type AppTab = 'home' | 'map' | 'host' | 'rides' | 'profile';

export type AppMode = 'rider' | 'host';

export type VehicleCategory = 'cycle' | 'ecycle' | 'scooter' | 'bike';

export type RideStatus = 'available' | 'booked' | 'completed' | 'cancelled';

export interface UserProfile {
  id?: string;
  name: string;
  email: string; // Standard @gmail.com address
  phone: string;
  photo: string; // Compressed ~150x150 JPEG base64 data URL
  verifiedAt?: string;
}

export interface LiveRide {
  id: string;
  pickup: string;
  drop: string;
  time: string;
  bikeDetails: string;
  category: VehicleCategory;
  helmetIncluded: boolean;
  price: number; // Contribution / price in INR
  riderName: string;
  riderEmail: string;
  riderPhone: string;
  riderPhoto: string;
  passengerName?: string;
  passengerEmail?: string;
  passengerPhone?: string;
  passengerPhoto?: string;
  status: RideStatus;
  createdAt?: string;
  bookedAt?: string;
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
