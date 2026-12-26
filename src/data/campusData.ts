import type { VehicleCategory } from '../types';

export const HERO_BANNER_IMAGE = '/src/assets/images/campus_hero_students_1798028604766.jpg';

export const VEHICLE_CATEGORIES: Array<{ id: VehicleCategory; label: string }> = [
  { id: 'scooter', label: 'Scooter' },
  { id: 'bike', label: 'Gear Bike' },
  { id: 'ecycle', label: 'E-Bike / EV' },
  { id: 'cycle', label: 'Cycle' },
];

export const QUICK_TIME_SLOTS = [
  'Now / Next 15 min',
  'Today, 9:00 AM',
  'Today, 12:30 PM',
  'Today, 5:30 PM',
  'Tomorrow, 8:30 AM',
];
