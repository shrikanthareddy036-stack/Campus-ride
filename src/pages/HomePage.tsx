import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Bike,
  Clock,
  Heart,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import type { VehicleCategory } from '../types';
import { formatInr } from '../utils/fare';
import { filterLiveRides } from '../utils/rides';
import { UserAvatar } from '../components/UserAvatar';

type FilterChip = 'all' | 'available' | VehicleCategory | 'helmet' | 'under50';

const FILTER_CHIPS: Array<{ id: FilterChip; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: 'scooter', label: 'Scooters' },
  { id: 'bike', label: 'Bikes' },
  { id: 'ecycle', label: 'E-Bikes' },
  { id: 'cycle', label: 'Cycles' },
  { id: 'helmet', label: 'Helmet Included' },
  { id: 'under50', label: 'Under ₹50' },
];

export const HomePage: React.FC = () => {
  const {
    user,
    rides,
    isLoadingRides,
    ridesError,
    refreshRides,
    locationSearch,
    setLocationSearch,
    favorites,
    toggleFavorite,
    openBooking,
    setActiveTab,
  } = useCampusRide();

  const [activeFilter, setActiveFilter] = useState<FilterChip>('all');

  const filteredRides = useMemo(
    () => filterLiveRides(rides, locationSearch, activeFilter),
    [rides, locationSearch, activeFilter]
  );

  const firstName = user?.name.split(' ')[0] ?? 'Rider';

  return (
    <div className="px-4 py-4 space-y-4 pb-8">
      {/* Greeting & Open Location Search */}
      <section className="space-y-3">
        <div className="flex items-center gap-3 min-w-0">
          <UserAvatar name={user?.name ?? 'User'} photo={user?.photo} size="md" />
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Hi, {firstName}
            </p>
            <h1 className="text-[20px] font-extrabold font-display tracking-tight text-zinc-900 dark:text-white leading-tight">
              Where are you headed?
            </h1>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={locationSearch}
            onChange={(e) => setLocationSearch(e.target.value)}
            placeholder="Search any pickup, drop, bike, or rider..."
            aria-label="Search pickup, drop, bike, or rider"
            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FF5722] shadow-xs"
          />
          {locationSearch && (
            <button
              type="button"
              onClick={() => setLocationSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Filter Chips */}
      <section aria-label="Filter live rides" className="-mx-4 px-4 overflow-x-auto no-scrollbar">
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

      {/* Live Feed Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">
          Live rides ({filteredRides.length})
        </h2>
        <button
          type="button"
          onClick={() => void refreshRides()}
          disabled={isLoadingRides}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF5722] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRides ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Error State */}
      {ridesError && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-4 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0 space-y-1.5">
            <p className="text-xs font-bold text-red-700 dark:text-red-300">
              Could not load rides from Firebase Firestore
            </p>
            <p className="text-[11px] text-red-600/90 dark:text-red-300/80">{ridesError}</p>
            <button
              type="button"
              onClick={() => void refreshRides()}
              className="text-xs font-bold text-red-700 dark:text-red-200 underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Loading Spinner */}
      {isLoadingRides && rides.length === 0 ? (
        <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-2.5">
          <Loader2 className="w-7 h-7 animate-spin text-[#FF5722] mx-auto" />
          <p className="text-sm font-bold text-zinc-900 dark:text-white">
            Loading live rides...
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Fetching latest posts from Firebase Firestore
          </p>
        </div>
      ) : ridesError && filteredRides.length === 0 ? null : filteredRides.length === 0 ? (
        <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-3">
          <span className="w-12 h-12 rounded-2xl bg-[#FF5722]/12 text-[#FF5722] flex items-center justify-center mx-auto">
            <Bike className="w-6 h-6" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-bold text-zinc-900 dark:text-white">
              {rides.length === 0 ? 'No live rides posted yet' : 'No rides match your search'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-[260px] mx-auto">
              {rides.length === 0
                ? 'Be the first to share a ride from your location and split travel costs.'
                : 'Try searching another pickup or drop location or clearing filters.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            {rides.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setLocationSearch('');
                  setActiveFilter('all');
                }}
                className="h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('host')}
              className="h-10 px-4 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Post a Ride
            </button>
          </div>
        </div>
      ) : (
        <section className="space-y-3.5">
          {filteredRides.map((ride) => {
            const isFav = favorites.includes(ride.id);
            const isBooked = ride.status !== 'available';
            const isMine =
              Boolean(user?.email) &&
              Boolean(ride.riderEmail) &&
              user!.email.toLowerCase() === ride.riderEmail.toLowerCase();

            return (
              <article
                key={ride.id}
                className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200/80 dark:border-zinc-800 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.12)] p-4 space-y-3"
              >
                {/* Top Route & Price Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-zinc-900 dark:text-white leading-snug">
                      <MapPin className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                      <span className="truncate">{ride.pickup}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-zinc-900 dark:text-white leading-snug">
                      <ArrowRight className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                      <span className="truncate">{ride.drop}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-lg font-extrabold font-mono tabular-nums text-[#FF5722] leading-none">
                      {formatInr(ride.price)}
                    </p>
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wide ${
                        isBooked
                          ? 'text-zinc-500 dark:text-zinc-400'
                          : 'text-[#0F9D58]'
                      }`}
                    >
                      {isBooked ? 'Booked' : 'Open'}
                    </p>
                  </div>
                </div>

                {/* Time & Bike Metadata */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-300">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#FF5722]" />
                    {ride.time}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Bike className="w-3.5 h-3.5 text-zinc-400" />
                    {ride.bikeDetails}
                  </span>
                  {ride.helmetIncluded && (
                    <span className="inline-flex items-center gap-1 text-[#0F9D58] font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Helmet
                    </span>
                  )}
                </div>

                {/* Rider Face Photo & Book CTA */}
                <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UserAvatar name={ride.riderName} photo={ride.riderPhoto} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                        {ride.riderName}
                        <BadgeCheck className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {isMine ? 'Posted by you' : ride.riderPhone || 'Rider'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(ride.id)}
                      aria-label={isFav ? 'Remove from favourites' : 'Save to favourites'}
                      className="w-9 h-9 rounded-xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-center hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav ? 'fill-[#FF5722] text-[#FF5722]' : 'text-zinc-500'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => openBooking(ride)}
                      aria-label={`${isBooked || isMine ? 'View' : 'Book'} ride from ${ride.pickup} to ${ride.drop}`}
                      className={`h-9 px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                        isBooked || isMine
                          ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200'
                          : 'bg-[#FF5722] hover:bg-[#E64A19] text-white'
                      }`}
                    >
                      {isBooked ? 'Details' : isMine ? 'Your Ride' : 'Book'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
