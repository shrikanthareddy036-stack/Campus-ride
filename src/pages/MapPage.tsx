import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, LocateFixed, MapPin, Minus, Plus, Star } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { ZONE_COORDS } from '../data/campusData';
import type { CampusZone } from '../types';
import { VehicleArtwork } from '../components/VehicleArtwork';

export const MapPage: React.FC = () => {
  const { vehicles, activeZone, setActiveZone, openBooking } = useCampusRide();
  const visibleVehicles = useMemo(
    () =>
      vehicles.filter((v) => v.available && (activeZone === 'All Zones' || v.zone === activeZone)),
    [vehicles, activeZone]
  );

  const [selectedId, setSelectedId] = useState<string>(visibleVehicles[0]?.id ?? '');
  const [zoom, setZoom] = useState<number>(1);

  const selectedIndex = Math.max(
    0,
    visibleVehicles.findIndex((v) => v.id === selectedId)
  );
  const selectedVehicle = visibleVehicles[selectedIndex] ?? visibleVehicles[0];

  const cycleCard = (dir: -1 | 1) => {
    if (visibleVehicles.length === 0) return;
    const nextIdx = (selectedIndex + dir + visibleVehicles.length) % visibleVehicles.length;
    setSelectedId(visibleVehicles[nextIdx].id);
  };

  return (
    <div className="flex flex-col h-full min-h-[600px] pb-4">
      {/* Compact Header & Zone filter strip */}
      <div className="px-4 pt-4 pb-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-extrabold font-display text-zinc-900 dark:text-white leading-tight">
              Live Campus Map
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tap any ₹ price bubble to inspect and book
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out map"
              className="w-8 h-8 rounded-xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-700 flex items-center justify-center"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in map"
              className="w-8 h-8 rounded-xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-700 flex items-center justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4">
          {(['All Zones', 'Main Gate', 'Hostel Block A', 'Central Library', 'Tech Park', 'Food Court'] as CampusZone[]).map(
            (zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setActiveZone(zone)}
                className={`h-8 px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                  activeZone === zone
                    ? 'bg-[#0F9D58] text-white border-[#0F9D58]'
                    : 'bg-white dark:bg-[#161B19] text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                }`}
              >
                {zone}
              </button>
            )
          )}
        </div>
      </div>

      {/* Interactive Stylized Campus Map */}
      <div className="px-4 flex-1 min-h-[340px]">
        <div className="relative w-full h-[350px] rounded-[24px] overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-[#EAF2EC] dark:bg-[#141D18] shadow-inner">
          <div
            className="relative w-full h-full transition-transform duration-200 origin-center"
            style={{ transform: `scale(${zoom})` }}
          >
            {/* Vector Campus Layout */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
              {/* Green lawns */}
              <rect x="6" y="8" width="32" height="32" rx="4" className="fill-[#D7E9DC] dark:fill-[#1A2920]" />
              <rect x="44" y="24" width="24" height="30" rx="5" className="fill-[#D7E9DC] dark:fill-[#1A2920]" />
              <rect x="66" y="10" width="28" height="32" rx="4" className="fill-[#D7E9DC] dark:fill-[#1A2920]" />
              <rect x="52" y="60" width="38" height="28" rx="4" className="fill-[#D7E9DC] dark:fill-[#1A2920]" />

              {/* Main roads & avenues */}
              <path
                d="M12 88 L26 24 L82 24 L74 78 L12 88"
                fill="none"
                strokeWidth="4.2"
                className="stroke-white dark:stroke-[#232F28]"
                strokeLinejoin="round"
              />
              <path
                d="M10 52 L92 48"
                fill="none"
                strokeWidth="3.2"
                className="stroke-white dark:stroke-[#232F28]"
              />
              <path
                d="M50 8 L48 92"
                fill="none"
                strokeWidth="2.8"
                className="stroke-white dark:stroke-[#232F28]"
              />

              {/* Campus Buildings */}
              <rect x="13" y="13" width="16" height="10" rx="1.8" className="fill-[#C5D5CA] dark:fill-[#27362D]" />
              <rect x="46" y="34" width="15" height="12" rx="1.8" className="fill-[#C5D5CA] dark:fill-[#27362D]" />
              <rect x="72" y="16" width="17" height="12" rx="1.8" className="fill-[#C5D5CA] dark:fill-[#27362D]" />
              <rect x="62" y="68" width="16" height="11" rx="1.8" className="fill-[#C5D5CA] dark:fill-[#27362D]" />
              <rect x="14" y="72" width="13" height="10" rx="1.8" className="fill-[#C5D5CA] dark:fill-[#27362D]" />
            </svg>

            {/* Zone labels */}
            {(Object.entries(ZONE_COORDS) as Array<[Exclude<CampusZone, 'All Zones'>, { x: number; y: number; short: string }]>).map(
              ([zoneName, coord]) => (
                <button
                  key={zoneName}
                  type="button"
                  onClick={() => setActiveZone(zoneName === activeZone ? 'All Zones' : zoneName)}
                  style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-[9px] font-bold tracking-tight text-zinc-700/80 dark:text-zinc-300/80 bg-white/60 dark:bg-black/40 px-1.5 py-0.5 rounded-md pointer-events-auto whitespace-nowrap"
                >
                  {coord.short}
                </button>
              )
            )}

            {/* Pinned Bike Price Bubbles */}
            {visibleVehicles.map((vehicle) => {
              const isSelected = selectedVehicle?.id === vehicle.id;
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  onClick={() => setSelectedId(vehicle.id)}
                  aria-label={`${vehicle.model} at ₹${vehicle.hourlyRate} per hour in ${vehicle.zone}`}
                  style={{ left: `${vehicle.mapX}%`, top: `${vehicle.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-full font-mono text-[11px] font-bold tabular-nums shadow-md transition-transform whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#FF5722] text-white scale-115 z-20 ring-4 ring-[#FF5722]/25'
                      : 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 z-10 hover:scale-105'
                  }`}
                >
                  ₹{vehicle.hourlyRate}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setActiveZone('All Zones');
            }}
            aria-label="Reset campus map view"
            className="absolute right-3 bottom-3 w-9 h-9 rounded-xl bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-700 shadow-md flex items-center justify-center text-zinc-700 dark:text-zinc-200"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Swipeable Bottom Preview Card */}
      {selectedVehicle && (
        <div className="px-4 mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-mono tabular-nums">
              {selectedIndex + 1} / {visibleVehicles.length} rides pinned
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => cycleCard(-1)}
                aria-label="Previous vehicle"
                className="w-8 h-8 rounded-xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => cycleCard(1)}
                aria-label="Next vehicle"
                className="w-8 h-8 rounded-xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3 rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 shadow-lg flex items-center gap-3">
            <div className="w-24 h-20 rounded-2xl overflow-hidden shrink-0 bg-zinc-100 dark:bg-zinc-900">
              <VehicleArtwork vehicle={selectedVehicle} />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                  {selectedVehicle.model}
                </h2>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300 shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {selectedVehicle.rating.toFixed(1)}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-[#FF5722] shrink-0" />
                {selectedVehicle.pickupSpot}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-sm font-extrabold tabular-nums text-zinc-900 dark:text-white">
                  ₹{selectedVehicle.hourlyRate}
                  <span className="text-[10px] font-sans font-medium text-zinc-500">/hr</span>
                </span>
                <button
                  type="button"
                  onClick={() => openBooking(selectedVehicle)}
                  className="h-8 px-4 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] text-white text-xs font-bold"
                >
                  Book Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
