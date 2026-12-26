import type { VehicleCategory } from '../types';

export function calculateCo2SavedGrams(category: VehicleCategory, estimatedKm = 6): number {
  const safeKm = Math.max(1, estimatedKm);
  // Approximate savings vs solo car trip (~180g CO2/km)
  const perKmSaving =
    category === 'cycle' ? 180 : category === 'ecycle' ? 165 : category === 'scooter' ? 125 : 95;
  return Math.round(safeKm * perKmSaving);
}

export function formatDurationTimer(elapsedSeconds: number): string {
  const total = Math.max(0, Math.floor(elapsedSeconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function formatInr(amount: number): string {
  const clean = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${clean.toLocaleString('en-IN')}`;
}
