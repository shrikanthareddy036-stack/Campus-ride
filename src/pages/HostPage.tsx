import React, { useState } from 'react';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  IndianRupee,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { QUICK_TIME_SLOTS, VEHICLE_CATEGORIES } from '../data/campusData';
import type { PreferredVehicle, VehicleCategory } from '../types';
import { formatInr } from '../utils/fare';
import { formatPreferredVehicleLabel } from '../utils/rides';
import { validateRidePostInput, validateRideRequestInput } from '../utils/validation';
import { UserAvatar } from '../components/UserAvatar';

type PostTab = 'ride' | 'request';

const PREFERRED_VEHICLE_OPTIONS: Array<{ id: PreferredVehicle; label: string }> = [
  { id: 'any', label: 'Any' },
  { id: 'scooter', label: 'Scooter' },
  { id: 'bike', label: 'Gear Bike' },
  { id: 'ecycle', label: 'E-Bike' },
  { id: 'cycle', label: 'Cycle' },
];

export const HostPage: React.FC = () => {
  const {
    user,
    publishRide,
    publishRideRequest,
    fulfillRideRequest,
    myPostedRides,
    myPostedRequests,
    isSubmitting,
  } = useCampusRide();

  const [postTab, setPostTab] = useState<PostTab>('ride');

  // Driver "Post a Ride" state
  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [time, setTime] = useState('');
  const [bikeDetails, setBikeDetails] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('scooter');
  const [price, setPrice] = useState('');
  const [helmetIncluded, setHelmetIncluded] = useState(true);
  const [rideError, setRideError] = useState('');

  // Passenger "Post Your Requirement" state
  const [reqPickup, setReqPickup] = useState('');
  const [reqDrop, setReqDrop] = useState('');
  const [reqTime, setReqTime] = useState('');
  const [reqVehicle, setReqVehicle] = useState<PreferredVehicle>('scooter');
  const [reqNotes, setReqNotes] = useState('');
  const [reqError, setReqError] = useState('');

  const handleRideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRideError('');
    const numericPrice = price.trim() === '' ? 0 : Number(price);

    const check = validateRidePostInput({
      pickup,
      drop,
      time,
      bikeDetails,
      price: numericPrice,
    });
    if (!check.valid) {
      setRideError(check.error ?? 'Check your ride details and try again.');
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
      setRideError(result.error ?? 'Could not publish your ride to Firestore. Please try again.');
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError('');

    const check = validateRideRequestInput({
      pickup: reqPickup,
      drop: reqDrop,
      time: reqTime,
    });
    if (!check.valid) {
      setReqError(check.error ?? 'Check your requirement details and try again.');
      return;
    }

    const result = await publishRideRequest({
      pickup: reqPickup,
      drop: reqDrop,
      time: reqTime,
      preferredVehicle: reqVehicle,
      notes: reqNotes,
    });
    if (result.ok) {
      setReqPickup('');
      setReqDrop('');
      setReqTime('');
      setReqNotes('');
    } else {
      setReqError(result.error ?? 'Could not publish your requirement. Please try again.');
    }
  };

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#0F9D58]">
            {postTab === 'ride' ? 'Share Your Ride' : 'Looking for a Ride'}
          </p>
          <h1 className="text-[22px] font-extrabold font-display text-zinc-900 dark:text-white leading-tight">
            {postTab === 'ride' ? 'Post a Bike Ride' : 'Post Your Requirement'}
          </h1>
        </div>
        {user && <UserAvatar name={user.name} photo={user.photo} size="md" />}
      </div>

      {/* Mode Switcher: Offer a Ride vs Post Your Requirement */}
      <div
        role="tablist"
        aria-label="Choose driver ride offer or passenger requirement"
        className="grid grid-cols-2 p-1 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/80 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={postTab === 'ride'}
          onClick={() => setPostTab('ride')}
          className={`h-10 rounded-xl text-xs font-bold transition-colors ${
            postTab === 'ride'
              ? 'bg-white dark:bg-[#161B19] text-[#0F9D58] shadow-xs'
              : 'text-zinc-600 dark:text-zinc-300'
          }`}
        >
          Post a Ride
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={postTab === 'request'}
          onClick={() => setPostTab('request')}
          className={`h-10 rounded-xl text-xs font-bold transition-colors ${
            postTab === 'request'
              ? 'bg-white dark:bg-[#161B19] text-[#FF5722] shadow-xs'
              : 'text-zinc-600 dark:text-zinc-300'
          }`}
        >
          Post Requirement
        </button>
      </div>

      {postTab === 'ride' ? (
        <>
          {/* Driver Live Post Form */}
          <form
            onSubmit={(e) => void handleRideSubmit(e)}
            className="rounded-[22px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3.5 shadow-sm"
          >
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0F9D58]/8 text-[#0B7A44] dark:text-emerald-300 text-[11px] font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Your Name, Google Email &amp; Phone attach automatically so riders can reach you.</span>
            </div>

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

            {rideError && (
              <p
                role="alert"
                className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {rideError}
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

          {/* My Posted Rides */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-zinc-900 dark:text-white">
              Your posted rides ({myPostedRides.length})
            </h2>
            {myPostedRides.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Rides you post will appear here with any booked passenger’s details and contact.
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
        </>
      ) : (
        <>
          {/* Passenger "Post Your Requirement" Form */}
          <form
            onSubmit={(e) => void handleRequestSubmit(e)}
            className="rounded-[22px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3.5 shadow-sm"
          >
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FF5722]/8 text-[#D84315] dark:text-orange-300 text-[11px] font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Drivers heading your way can see this request and contact you directly.</span>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0F9D58]" />
                Pickup Location
              </span>
              <input
                type="text"
                value={reqPickup}
                onChange={(e) => setReqPickup(e.target.value)}
                placeholder="e.g. Koramangala 4th Block"
                className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#FF5722]" />
                Drop Location
              </span>
              <input
                type="text"
                value={reqDrop}
                onChange={(e) => setReqDrop(e.target.value)}
                placeholder="e.g. Manyata Tech Park"
                className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
              />
            </label>

            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#FF5722]" />
                  Desired Departure Time
                </span>
                <input
                  type="text"
                  value={reqTime}
                  onChange={(e) => setReqTime(e.target.value)}
                  placeholder="e.g. Tomorrow, 8:30 AM"
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setReqTime(slot)}
                    className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Preferred Vehicle Type
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PREFERRED_VEHICLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReqVehicle(opt.id)}
                    className={`h-9 px-3 rounded-xl border text-[11px] font-bold transition-colors ${
                      reqVehicle === opt.id
                        ? 'bg-[#FF5722]/10 border-[#FF5722] text-[#FF5722]'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
                Notes <span className="text-zinc-400 font-normal">(optional)</span>
              </span>
              <input
                type="text"
                value={reqNotes}
                onChange={(e) => setReqNotes(e.target.value)}
                placeholder="e.g. Need spare helmet, flexible ±15 mins"
                className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
              />
            </label>

            {reqError && (
              <p
                role="alert"
                className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {reqError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Posting requirement...
                </>
              ) : (
                'Post Ride Requirement'
              )}
            </button>
          </form>

          {/* My Posted Passenger Requests */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-zinc-900 dark:text-white">
              Your posted requests ({myPostedRequests.length})
            </h2>
            {myPostedRequests.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Requirements you post appear here so drivers can reach out and offer a ride.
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
                        <p className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                          {req.pickup}
                          <ArrowRight className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                          {req.drop}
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
                          req.status === 'open'
                            ? 'text-[#FF5722]'
                            : 'text-[#0F9D58]'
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
        </>
      )}
    </div>
  );
};
