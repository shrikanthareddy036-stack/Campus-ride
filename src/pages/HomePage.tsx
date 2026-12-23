import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  BatteryCharging,
  Fuel,
  Heart,
  MapPin,
  Search,
  Shield,
  Star,
  X,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { HERO_BANNER_IMAGE, PROMO_BANNERS } from '../data/campusData';
import type { VehicleCategory } from '../types';
import { VehicleArtwork } from '../components/VehicleArtwork';

type FilterChip =
  | 'all'
  | VehicleCategory
  | 'under20'
  | 'nearest'
  | 'toprated';

const FILTER_CHIPS: Array<{ id: FilterChip; label: string }> = [
  { id: 'all', label: 'All rides' },
  { id: 'cycle', label: 'Cycles' },
  { id: 'ecycle', label: 'E-Cycles' },
  { id: 'scooter', label: 'Scooters' },
  { id: 'bike', label: 'Gear Bikes' },
  { id: 'under20', label: 'Under ₹20/hr' },
  { id: 'nearest', label: 'Nearest (<200m)' },
  { id: 'toprated', label: 'Top Rated' },
];

export const HomePage: React.FC = () => {
  const {
    vehicles,
    activeZone,
    setActiveZone,
    favorites,
    toggleFavorite,
    openBooking,
    pushToast,
    student,
  } = useCampusRide();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterChip>('all');

  const filteredVehicles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (!v.available) return false;
      if (activeZone !== 'All Zones' && v.zone !== activeZone) return false;
      if (query) {
        const hay = `${v.model} ${v.zone} ${v.pickupSpot} ${v.host.name} ${v.host.department}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (activeFilter === 'cycle' || activeFilter === 'ecycle' || activeFilter === 'scooter' || activeFilter === 'bike') {
        return v.category === activeFilter;
      }
      if (activeFilter === 'under20') return v.hourlyRate <= 20;
      if (activeFilter === 'nearest') return v.distanceMeters < 200;
      if (activeFilter === 'toprated') return v.rating >= 4.8;
      return true;
    });
  }, [vehicles, activeZone, search, activeFilter]);

  const firstName = student?.name.split(' ')[0] ?? 'Rider';

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      {/* Greeting & Search */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Hey {firstName} · {student?.branch ?? 'CSE'} {student?.year ?? '3rd Year'}
            </p>
            <h1 className="text-[22px] font-extrabold font-display tracking-tight text-zinc-900 dark:text-white leading-tight">
              Need a ride to class?
            </h1>
          </div>
          <span className="text-xs font-semibold text-[#0F9D58] whitespace-nowrap">
            {filteredVehicles.length} nearby
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Activa, Yulu, Hostel A, host..."
            aria-label="Search bikes, zones, or hosts"
            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FF5722] shadow-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Offer Banner Carousel */}
      <section aria-label="Student offers" className="-mx-4 px-4 overflow-x-auto no-scrollbar">
        <div className="flex gap-3 w-max">
          {/* Primary photo hero banner */}
          <div className="relative w-[308px] h-[138px] rounded-[20px] overflow-hidden shrink-0 shadow-sm">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Students riding on campus"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/68 to-black/15" />
            <div className="absolute inset-0 p-4 flex flex-col justify-between text-white">
              <div>
                <p className="text-[11px] font-semibold text-orange-300">First Ride Offer</p>
                <h2 className="text-[17px] font-extrabold leading-tight max-w-[185px] mt-0.5 text-balance">
                  Zero Deposit for 1st Ride
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText('CAMPUS50').catch(() => {});
                  pushToast('Promo code CAMPUS50 copied! Apply it at checkout.', 'success');
                }}
                className="self-start px-3 py-1.5 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] text-white text-[11px] font-bold font-mono tracking-wide transition-colors"
              >
                Code: CAMPUS50
              </button>
            </div>
          </div>

          {PROMO_BANNERS.slice(1).map((promo) => (
            <div
              key={promo.code}
              className={`w-[258px] h-[138px] rounded-[20px] p-4 flex flex-col justify-between shrink-0 text-white shadow-sm ${
                promo.accent === 'emerald'
                  ? 'bg-gradient-to-br from-[#0F9D58] to-[#0B6F3E]'
                  : 'bg-gradient-to-br from-zinc-900 to-zinc-800'
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold opacity-85">Student Special</p>
                <h2 className="text-base font-extrabold leading-snug mt-0.5">{promo.title}</h2>
                <p className="text-[11px] opacity-85 mt-1">{promo.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(promo.code).catch(() => {});
                  pushToast(`Promo code ${promo.code} copied!`, 'info');
                }}
                className="self-start px-3 py-1.5 rounded-xl bg-white/18 hover:bg-white/28 text-white text-[11px] font-bold font-mono transition-colors"
              >
                Copy {promo.code}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Filter Chips */}
      <section aria-label="Filter vehicles" className="-mx-4 px-4 overflow-x-auto no-scrollbar">
        <div className="flex gap-2 w-max">
          {FILTER_CHIPS.map((chip) => {
            const active = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveFilter(chip.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                  active
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white'
                    : 'bg-white dark:bg-[#161B19] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Vehicle Cards Feed */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">
            {activeZone === 'All Zones' ? 'Available across campus' : `Rides near ${activeZone}`}
          </h2>
          {activeZone !== 'All Zones' && (
            <button
              type="button"
              onClick={() => setActiveZone('All Zones')}
              className="text-xs font-semibold text-[#FF5722]"
            >
              Show all
            </button>
          )}
        </div>

        {filteredVehicles.length === 0 ? (
          <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-zinc-900 dark:text-white">No matching rides right now</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Try switching to All Zones or clearing your filter chips.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setActiveFilter('all');
                setActiveZone('All Zones');
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-[#FF5722] text-white text-xs font-bold"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVehicles.map((vehicle) => {
              const isFav = favorites.includes(vehicle.id);
              const EnergyIcon = vehicle.energyLabel === 'Battery' ? BatteryCharging : Fuel;
              return (
                <article
                  key={vehicle.id}
                  className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200/80 dark:border-zinc-800 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.12)] overflow-hidden transition-transform"
                >
                  {/* Visual media */}
                  <div className="relative h-[168px] overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                    <VehicleArtwork vehicle={vehicle} />
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 to-transparent pointer-events-none" />

                    <button
                      type="button"
                      onClick={() => toggleFavorite(vehicle.id)}
                      aria-label={isFav ? `Remove ${vehicle.model} from favorites` : `Save ${vehicle.model} to favorites`}
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-sm flex items-center justify-center shadow-sm active:scale-90 transition-transform"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav ? 'fill-[#FF5722] text-[#FF5722]' : 'text-zinc-700 dark:text-zinc-200'
                        }`}
                      />
                    </button>

                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-orange-300" />
                        {vehicle.distanceMeters}m · {vehicle.walkMinutes} min walk
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {vehicle.rating.toFixed(1)} ({vehicle.reviewCount})
                      </span>
                    </div>
                  </div>

                  {/* Card details */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-[16px] font-bold text-zinc-900 dark:text-white leading-snug truncate">
                          {vehicle.model}
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                          {vehicle.pickupSpot}
                          {vehicle.helmetIncluded ? ' · Helmet included' : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-base font-extrabold font-mono tabular-nums text-zinc-900 dark:text-white leading-none">
                          ₹{vehicle.hourlyRate}
                          <span className="text-[11px] font-sans font-medium text-zinc-500">/hr</span>
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 mt-1">
                          ₹{vehicle.dailyRate}/day
                        </p>
                      </div>
                    </div>

                    {/* Energy / Fuel bar */}
                    {vehicle.energyLabel !== 'Manual' ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <EnergyIcon className="w-3.5 h-3.5 text-[#0F9D58]" />
                            {vehicle.energyLabel} level
                          </span>
                          <span className="font-mono tabular-nums font-semibold">
                            {vehicle.energyLevel}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              vehicle.energyLevel > 50 ? 'bg-[#0F9D58]' : 'bg-[#FF5722]'
                            }`}
                            style={{ width: `${vehicle.energyLevel}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] text-[#0F9D58] font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5" />
                          Zero emission · Pedal cycle
                        </span>
                        <span>Ready at rack</span>
                      </div>
                    )}

                    {/* Host row & Book CTA */}
                    <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-zinc-900 dark:bg-zinc-200 text-white dark:text-zinc-900 text-[11px] font-bold flex items-center justify-center shrink-0">
                          {vehicle.host.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                            {vehicle.host.name}
                            <BadgeCheck className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            {vehicle.host.department} · {vehicle.host.year}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openBooking(vehicle)}
                        aria-label={`Book ${vehicle.model}`}
                        className="h-10 px-5 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] text-white text-xs font-bold whitespace-nowrap shrink-0 active:scale-[0.97] transition-all shadow-xs"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
