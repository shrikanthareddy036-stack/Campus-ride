import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Bike,
  Clock,
  Heart,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import type { PreferredVehicle, VehicleCategory } from '../types';
import { formatInr } from '../utils/fare';
import {
  filterLiveRides,
  filterRideRequests,
  formatPreferredVehicleLabel,
} from '../utils/rides';
import { UserAvatar } from '../components/UserAvatar';

type FeedTab = 'rides' | 'requests';
type FilterChip = 'all' | 'available' | VehicleCategory | 'helmet' | 'under50';
type RequestFilterChip = 'all' | 'open' | PreferredVehicle;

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

const REQUEST_FILTER_CHIPS: Array<{ id: RequestFilterChip; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'scooter', label: 'Scooters' },
  { id: 'bike', label: 'Gear Bikes' },
  { id: 'ecycle', label: 'E-Bikes' },
  { id: 'cycle', label: 'Cycles' },
  { id: 'any', label: 'Any Vehicle' },
];

export const HomePage: React.FC = () => {
  const {
    user,
    rides,
    isLoadingRides,
    ridesError,
    refreshRides,
    rideRequests,
    isLoadingRequests,
    requestsError,
    refreshRideRequests,
    locationSearch,
    setLocationSearch,
    favorites,
    toggleFavorite,
    openBooking,
    setActiveTab,
  } = useCampusRide();

  const [feedTab, setFeedTab] = useState<FeedTab>('rides');
  const [activeFilter, setActiveFilter] = useState<FilterChip>('all');
  const [requestFilter, setRequestFilter] = useState<RequestFilterChip>('all');

  const filteredRides = useMemo(
    () => filterLiveRides(rides, locationSearch, activeFilter),
    [rides, locationSearch, activeFilter]
  );

  const filteredRequests = useMemo(
    () => filterRideRequests(rideRequests, locationSearch, requestFilter),
    [rideRequests, locationSearch, requestFilter]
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
            placeholder={
              feedTab === 'rides'
                ? 'Search pickup, drop, bike, or rider...'
                : 'Search pickup, drop, or passenger...'
            }
            aria-label="Search rides or passenger requests"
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

        {/* Feed Switcher: Available Driver Rides vs Passenger Ride Requests */}
        <div
          role="tablist"
          aria-label="Switch between available rides and passenger requests"
          className="grid grid-cols-2 p-1 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/80 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedTab === 'rides'}
            onClick={() => setFeedTab('rides')}
            className={`h-9 rounded-xl text-xs font-bold transition-colors ${
              feedTab === 'rides'
                ? 'bg-white dark:bg-[#161B19] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-300'
            }`}
          >
            Available Rides ({rides.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feedTab === 'requests'}
            onClick={() => setFeedTab('requests')}
            className={`h-9 rounded-xl text-xs font-bold transition-colors ${
              feedTab === 'requests'
                ? 'bg-white dark:bg-[#161B19] text-[#FF5722] shadow-xs'
                : 'text-zinc-600 dark:text-zinc-300'
            }`}
          >
            Requests ({rideRequests.length})
          </button>
        </div>
      </section>

      {feedTab === 'rides' ? (
        <>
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

          {/* Loading / Empty / List */}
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
                            isBooked ? 'text-zinc-500 dark:text-zinc-400' : 'text-[#0F9D58]'
                          }`}
                        >
                          {isBooked ? 'Booked' : 'Open'}
                        </p>
                      </div>
                    </div>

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

                    <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar name={ride.riderName} photo={ride.riderPhoto} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                            {ride.riderName}
                            <BadgeCheck className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            {isMine ? 'Posted by you' : ride.riderPhone || ride.riderEmail || 'Rider'}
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
        </>
      ) : (
        <>
          {/* Passenger Requests Filter Chips */}
          <section
            aria-label="Filter passenger requests"
            className="-mx-4 px-4 overflow-x-auto no-scrollbar"
          >
            <div className="flex gap-2 w-max">
              {REQUEST_FILTER_CHIPS.map((chip) => {
                const active = requestFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setRequestFilter(chip.id)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                      active
                        ? 'bg-[#FF5722] text-white border-[#FF5722]'
                        : 'bg-white dark:bg-[#161B19] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-900 dark:text-white">
              Passenger requests ({filteredRequests.length})
            </h2>
            <button
              type="button"
              onClick={() => void refreshRideRequests()}
              disabled={isLoadingRequests}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF5722] disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRequests ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {requestsError && (
            <div
              role="alert"
              className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-4 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-xs font-bold text-red-700 dark:text-red-300">
                  Could not load passenger requests
                </p>
                <p className="text-[11px] text-red-600/90 dark:text-red-300/80">{requestsError}</p>
                <button
                  type="button"
                  onClick={() => void refreshRideRequests()}
                  className="text-xs font-bold text-red-700 dark:text-red-200 underline"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {isLoadingRequests && rideRequests.length === 0 ? (
            <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-2.5">
              <Loader2 className="w-7 h-7 animate-spin text-[#FF5722] mx-auto" />
              <p className="text-sm font-bold text-zinc-900 dark:text-white">
                Loading passenger requests...
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Fetching latest requirements from Firebase Firestore
              </p>
            </div>
          ) : requestsError && filteredRequests.length === 0 ? null : filteredRequests.length === 0 ? (
            <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-8 text-center space-y-3">
              <span className="w-12 h-12 rounded-2xl bg-[#FF5722]/12 text-[#FF5722] flex items-center justify-center mx-auto">
                <MessageSquare className="w-6 h-6" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  {rideRequests.length === 0
                    ? 'No passenger requests yet'
                    : 'No requests match your filter'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-[260px] mx-auto">
                  {rideRequests.length === 0
                    ? 'Passengers can post where they need to go so nearby drivers can offer rides.'
                    : 'Try clearing your search or selecting another vehicle preference.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {rideRequests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocationSearch('');
                      setRequestFilter('all');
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
                  Post Requirement
                </button>
              </div>
            </div>
          ) : (
            <section className="space-y-3.5">
              {filteredRequests.map((req) => {
                const isMine =
                  Boolean(user?.email) &&
                  Boolean(req.passengerEmail) &&
                  user!.email.toLowerCase() === req.passengerEmail.toLowerCase();

                return (
                  <article
                    key={req.id}
                    className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200/80 dark:border-zinc-800 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.12)] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5 flex-1">
                        <div className="flex items-center gap-1.5 text-sm font-extrabold text-zinc-900 dark:text-white leading-snug">
                          <MapPin className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                          <span className="truncate">{req.pickup}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-extrabold text-zinc-900 dark:text-white leading-snug">
                          <ArrowRight className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                          <span className="truncate">{req.drop}</span>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                          req.status === 'open' ? 'text-[#FF5722]' : 'text-[#0F9D58]'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-[#FF5722]" />
                        {req.time}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Bike className="w-3.5 h-3.5 text-zinc-400" />
                        Prefers {formatPreferredVehicleLabel(req.preferredVehicle)}
                      </span>
                    </div>

                    {req.notes && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl px-3 py-2">
                        {req.notes}
                      </p>
                    )}

                    <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar name={req.passengerName} photo={req.passengerPhoto} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                            {req.passengerName}
                            <BadgeCheck className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            {isMine
                              ? 'Posted by you'
                              : req.passengerPhone || req.passengerEmail || 'Passenger'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isMine && req.passengerPhone && (
                          <a
                            href={`tel:${req.passengerPhone}`}
                            aria-label={`Call ${req.passengerName}`}
                            className="h-9 px-3 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            Call
                          </a>
                        )}
                        {!isMine && !req.passengerPhone && req.passengerEmail && (
                          <a
                            href={`mailto:${req.passengerEmail}?subject=${encodeURIComponent(
                              `CampusRide Offer: ${req.pickup} to ${req.drop}`
                            )}`}
                            aria-label={`Email ${req.passengerName}`}
                            className="h-9 px-3 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Connect
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveTab('host')}
                          className="h-9 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-bold whitespace-nowrap"
                        >
                          {isMine ? 'Manage' : 'Offer Ride'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
};
