import React from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { formatInr } from '../utils/fare';
import { formatPreferredVehicleLabel } from '../utils/rides';
import { UserAvatar } from '../components/UserAvatar';

export const RidesPage: React.FC = () => {
  const {
    myBookedRides,
    myPostedRides,
    myPostedRequests,
    fulfillRideRequest,
    isLoadingRides,
    refreshRides,
    refreshRideRequests,
    isSubmitting,
    setSosOpen,
    setActiveTab,
    openBooking,
  } = useCampusRide();

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-extrabold font-display text-zinc-900 dark:text-white">
          My Rides
        </h1>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              void refreshRides();
              void refreshRideRequests({ silent: true });
            }}
            disabled={isLoadingRides}
            aria-label="Refresh my rides"
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-700 flex items-center justify-center"
          >
            {isLoadingRides ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FF5722]" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSosOpen(true)}
            aria-label="Open Emergency SOS"
            className="h-9 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <ShieldAlert className="w-4 h-4" />
            SOS 112
          </button>
        </div>
      </div>

      {/* Booked by Me (Passenger View — shows Rider's Face Photo) */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">
          Booked by you ({myBookedRides.length})
        </h2>

        {myBookedRides.length === 0 ? (
          <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-5 text-center space-y-2">
            <span className="w-11 h-11 rounded-2xl bg-[#FF5722]/12 text-[#FF5722] flex items-center justify-center mx-auto">
              <Bike className="w-5 h-5" />
            </span>
            <p className="text-sm font-bold text-zinc-900 dark:text-white">No booked rides yet</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Book any live ride from Home to view the rider’s face photo and contact number here.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="mt-1 h-10 px-5 rounded-xl bg-[#FF5722] text-white text-xs font-bold"
            >
              Find a Ride
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {myBookedRides.map((ride) => (
              <article
                key={ride.id}
                className="rounded-[20px] bg-white dark:bg-[#161B19] border border-[#FF5722]/30 p-4 space-y-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-extrabold text-zinc-900 dark:text-white flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                      <span className="truncate">{ride.pickup}</span>
                    </p>
                    <p className="text-sm font-extrabold text-zinc-900 dark:text-white flex items-center gap-1">
                      <ArrowRight className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                      <span className="truncate">{ride.drop}</span>
                    </p>
                  </div>
                  <span className="font-mono text-base font-extrabold text-[#FF5722] shrink-0">
                    {formatInr(ride.price)}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {ride.time}
                  </span>
                  <span className="truncate">{ride.bikeDetails}</span>
                </div>

                {/* Rider Identity Card */}
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex items-center gap-3">
                  <UserAvatar name={ride.riderName} photo={ride.riderPhoto} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-[#0F9D58]">
                      Your Rider
                    </p>
                    <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                      {ride.riderName}
                      <BadgeCheck className="w-3.5 h-3.5 text-[#0F9D58] shrink-0" />
                    </p>
                    {ride.riderPhone && (
                      <a
                        href={`tel:${ride.riderPhone}`}
                        className="text-[11px] font-mono text-[#0F9D58] inline-flex items-center gap-1 hover:underline"
                      >
                        <Phone className="w-3 h-3" />
                        {ride.riderPhone}
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openBooking(ride)}
                    className="h-8 px-3 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[11px] font-bold shrink-0"
                  >
                    Details
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Posted by Me (Rider/Host View — shows Passenger's Face Photo when booked) */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">
          Posted by you ({myPostedRides.length})
        </h2>

        {myPostedRides.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Have an extra seat on your bike? Post a ride from the Post Ride tab.
          </p>
        ) : (
          <div className="space-y-3">
            {myPostedRides.map((ride) => (
              <article
                key={ride.id}
                className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                      {ride.pickup} → {ride.drop}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {ride.time} · {ride.bikeDetails}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-[#0F9D58] shrink-0">
                    {formatInr(ride.price)}
                  </span>
                </div>

                {ride.passengerName ? (
                  <div className="p-3 rounded-xl bg-[#0F9D58]/8 border border-[#0F9D58]/25 flex items-center gap-3">
                    <UserAvatar
                      name={ride.passengerName}
                      photo={ride.passengerPhoto}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-[#0F9D58]">
                        Passenger Booked
                      </p>
                      <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                        {ride.passengerName}
                      </p>
                      {ride.passengerPhone && (
                        <a
                          href={`tel:${ride.passengerPhone}`}
                          className="text-[11px] font-mono text-[#0F9D58] inline-flex items-center gap-1 hover:underline"
                        >
                          <Phone className="w-3 h-3" />
                          {ride.passengerPhone}
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Open · Waiting for a passenger
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
      {/* Posted Ride Requests by Me */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">
          Your ride requests ({myPostedRequests.length})
        </h2>
        {myPostedRequests.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Need a ride somewhere? Post your requirement from the Post Ride tab.
          </p>
        ) : (
          <div className="space-y-3">
            {myPostedRequests.map((req) => (
              <article
                key={req.id}
                className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                      {req.pickup} → {req.drop}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {req.time} · {formatPreferredVehicleLabel(req.preferredVehicle)}
                    </p>
                    {req.notes && (
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-1">
                        {req.notes}
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                      req.status === 'open' ? 'text-[#FF5722]' : 'text-[#0F9D58]'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
                {req.status === 'open' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void fulfillRideRequest(req.id)}
                    className="h-8 px-3 rounded-xl bg-[#0F9D58]/10 hover:bg-[#0F9D58]/20 text-[#0F9D58] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Fulfilled
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
