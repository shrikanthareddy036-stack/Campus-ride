import React, { useState } from 'react';
import {
  ArrowRight,
  Bike,
  Clock,
  IndianRupee,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { QUICK_TIME_SLOTS, VEHICLE_CATEGORIES } from '../data/campusData';
import type { VehicleCategory } from '../types';
import { formatInr } from '../utils/fare';
import { validateRidePostInput } from '../utils/validation';
import { UserAvatar } from '../components/UserAvatar';

export const HostPage: React.FC = () => {
  const { user, publishRide, myPostedRides, isSubmitting } = useCampusRide();

  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [time, setTime] = useState('');
  const [bikeDetails, setBikeDetails] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('scooter');
  const [price, setPrice] = useState('');
  const [helmetIncluded, setHelmetIncluded] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numericPrice = price.trim() === '' ? 0 : Number(price);

    const check = validateRidePostInput({
      pickup,
      drop,
      time,
      bikeDetails,
      price: numericPrice,
    });
    if (!check.valid) {
      setError(check.error ?? 'Check your ride details and try again.');
      return;
    }

    const result = await publishRide({
      pickup,
      drop,
      time,
      bikeDetails,
      category,
      helmetIncluded,
      price: numericPrice,
    });
    if (result.ok) {
      setPickup('');
      setDrop('');
      setTime('');
      setBikeDetails('');
      setPrice('');
    } else {
      setError(result.error ?? 'Could not publish your ride to Firestore. Please try again.');
    }
  };

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#0F9D58]">Share Your Ride</p>
          <h1 className="text-[22px] font-extrabold font-display text-zinc-900 dark:text-white leading-tight">
            Post a Bike Ride
          </h1>
        </div>
        {user && <UserAvatar name={user.name} photo={user.photo} size="md" />}
      </div>

      {/* Live Post Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-[22px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3.5 shadow-sm"
      >
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0F9D58]/8 text-[#0B7A44] dark:text-emerald-300 text-[11px] font-semibold">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Your Name, Google Email &amp; Phone attach automatically so riders can reach you.</span>
        </div>

        {/* Open Pickup Location */}
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#0F9D58]" />
            Pickup Location
          </span>
          <input
            type="text"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
            placeholder="e.g. Indiranagar Metro Station"
            className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D58]"
          />
        </label>

        {/* Open Drop Location */}
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#FF5722]" />
            Drop Location
          </span>
          <input
            type="text"
            value={drop}
            onChange={(e) => setDrop(e.target.value)}
            placeholder="e.g. Electronic City Phase 1"
            className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
          />
        </label>

        {/* Departure Time */}
        <div className="space-y-1.5">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#FF5722]" />
              Departure Time
            </span>
            <input
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="e.g. Today, 6:00 PM"
              className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_TIME_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setTime(slot)}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        {/* Bike Category */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Vehicle Type</p>
          <div className="grid grid-cols-4 gap-1.5">
            {VEHICLE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`h-9 rounded-xl border text-[11px] font-bold transition-colors ${
                  category === cat.id
                    ? 'bg-[#0F9D58]/10 border-[#0F9D58] text-[#0F9D58]'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bike Details & Price */}
        <div className="grid grid-cols-1 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
              <Bike className="w-3.5 h-3.5 text-zinc-400" />
              Bike / Helmet Details
            </span>
            <input
              type="text"
              value={bikeDetails}
              onChange={(e) => setBikeDetails(e.target.value)}
              placeholder="e.g. Honda Activa 6G · White · Spare Helmet"
              className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 text-[#0F9D58]" />
              Price / Fuel Contribution (₹)
            </span>
            <input
              type="number"
              min={0}
              max={5000}
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 50"
              className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0F9D58]"
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer">
          <input
            type="checkbox"
            checked={helmetIncluded}
            onChange={(e) => setHelmetIncluded(e.target.checked)}
            className="w-4 h-4 accent-[#0F9D58]"
          />
          Spare helmet available for passenger
        </label>

        {error && (
          <p
            role="alert"
            className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Publishing to Firestore...
            </>
          ) : (
            'Publish Live Ride'
          )}
        </button>
      </form>

      {/* My Posted Rides & Passenger Face Photo */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">
          Your posted rides ({myPostedRides.length})
        </h2>
        {myPostedRides.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Rides you post will appear here with any booked passenger’s face photo and contact.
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
                    <p className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                      {ride.pickup}
                      <ArrowRight className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                      {ride.drop}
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
                  <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    Open — waiting for a passenger to book
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
