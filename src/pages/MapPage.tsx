import React, { useMemo, useState } from 'react';
import { ArrowRight, Bike, Clock, Loader2, MapPin, Plus, RefreshCw } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { formatInr } from '../utils/fare';
import { UserAvatar } from '../components/UserAvatar';

export const MapPage: React.FC = () => {
  const { rides, isLoadingRides, refreshRides, openBooking, setActiveTab } = useCampusRide();
  const [filterOpenOnly, setFilterOpenOnly] = useState(true);

  const visibleRides = useMemo(
    () => (filterOpenOnly ? rides.filter((r) => r.status === 'available') : rides),
    [rides, filterOpenOnly]
  );

  return (
    <div className="px-4 py-4 space-y-4 pb-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-extrabold font-display text-zinc-900 dark:text-white leading-tight">
            Open Routes Board
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Browse live Pickup → Drop rides anywhere
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshRides()}
          disabled={isLoadingRides}
          aria-label="Refresh routes"
          className="w-9 h-9 rounded-xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shrink-0"
        >
          {isLoadingRides ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#FF5722]" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Filter toggle */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80">
        <button
          type="button"
          onClick={() => setFilterOpenOnly(true)}
          className={`h-9 rounded-lg text-xs font-bold transition-colors ${
            filterOpenOnly
              ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Open Rides ({rides.filter((r) => r.status === 'available').length})
        </button>
        <button
          type="button"
          onClick={() => setFilterOpenOnly(false)}
          className={`h-9 rounded-lg text-xs font-bold transition-colors ${
            !filterOpenOnly
              ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          All Live ({rides.length})
        </button>
      </div>

      {isLoadingRides && rides.length === 0 ? (
        <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF5722] mx-auto" />
          <p className="text-xs font-semibold text-zinc-500">Loading live routes...</p>
        </div>
      ) : visibleRides.length === 0 ? (
        <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-3">
          <span className="w-12 h-12 rounded-2xl bg-[#0F9D58]/12 text-[#0F9D58] flex items-center justify-center mx-auto">
            <MapPin className="w-6 h-6" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-bold text-zinc-900 dark:text-white">No routes on board yet</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Any pickup and drop location works. Post a ride to appear here live.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('host')}
            className="h-10 px-4 rounded-xl bg-[#0F9D58] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Post First Route
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleRides.map((ride) => (
            <button
              key={ride.id}
              type="button"
              onClick={() => openBooking(ride)}
              className="w-full text-left rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 shadow-xs hover:border-[#FF5722]/50 transition-colors space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar name={ride.riderName} photo={ride.riderPhoto} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                      {ride.riderName}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate flex items-center gap-1">
                      <Bike className="w-3 h-3" />
                      {ride.bikeDetails}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-base font-extrabold text-[#FF5722] tabular-nums shrink-0">
                  {formatInr(ride.price)}
                </span>
              </div>

              {/* Route Timeline */}
              <div className="pl-2 border-l-2 border-dashed border-zinc-300 dark:border-zinc-700 space-y-2 ml-2">
                <div className="relative pl-3">
                  <span className="absolute -left-[13px] top-1 w-2.5 h-2.5 rounded-full bg-[#0F9D58] ring-4 ring-white dark:ring-[#161B19]" />
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">{ride.pickup}</p>
                </div>
                <div className="relative pl-3">
                  <span className="absolute -left-[13px] top-1 w-2.5 h-2.5 rounded-full bg-[#FF5722] ring-4 ring-white dark:ring-[#161B19]" />
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">{ride.drop}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {ride.time}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#FF5722]">
                  {ride.status === 'available' ? 'Tap to book' : 'Booked'}
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
