import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Bike,
  Clock,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { formatInr } from '../utils/fare';
import { UserAvatar } from './UserAvatar';

export const BookingSheet: React.FC = () => {
  const { bookingRide, closeBooking, confirmBooking, user, isSubmitting } = useCampusRide();
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    setBookingError('');
  }, [bookingRide?.id]);

  if (!bookingRide) return null;

  const isOwnRide =
    Boolean(user?.email) &&
    Boolean(bookingRide.riderEmail) &&
    user!.email.toLowerCase() === bookingRide.riderEmail.toLowerCase();
  const isBooked = bookingRide.status !== 'available';

  return (
    <div
      className="fixed inset-0 z-[55] bg-black/55 backdrop-blur-xs flex items-end md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Ride details from ${bookingRide.pickup} to ${bookingRide.drop}`}
    >
      <div className="w-full max-w-[430px] max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#161B19] text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden animate-sheet-up">
        {/* Header */}
        <div className="pt-2.5 pb-3 px-5 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-3" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">
                {bookingRide.bikeDetails}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                {bookingRide.helmetIncluded ? 'Spare helmet included' : 'Bring your own helmet'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeBooking}
              aria-label="Close booking details"
              className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Route Summary */}
          <section className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/70 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0F9D58] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Pickup
                </p>
                <p className="text-sm font-bold text-zinc-900 dark:text-white break-words">
                  {bookingRide.pickup}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 pl-1">
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 rotate-90" />
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#FF5722] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Drop
                </p>
                <p className="text-sm font-bold text-zinc-900 dark:text-white break-words">
                  {bookingRide.drop}
                </p>
              </div>
            </div>
            <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-700 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300 font-medium">
                <Clock className="w-3.5 h-3.5 text-[#FF5722]" />
                {bookingRide.time}
              </span>
              <span className="font-mono text-base font-extrabold text-[#FF5722] tabular-nums">
                {formatInr(bookingRide.price)}
              </span>
            </div>
          </section>

          {/* Rider (Host) Identity Card with Face Photo */}
          <section className="p-3.5 rounded-2xl bg-white dark:bg-[#1C2220] border border-zinc-200 dark:border-zinc-700 space-y-2">
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              Rider (Bike Owner)
            </p>
            <div className="flex items-center gap-3">
              <UserAvatar name={bookingRide.riderName} photo={bookingRide.riderPhoto} size="lg" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1 truncate">
                  {bookingRide.riderName}
                  <BadgeCheck className="w-4 h-4 text-[#0F9D58] shrink-0" />
                </p>
                {bookingRide.riderPhone && (
                  <a
                    href={`tel:${bookingRide.riderPhone}`}
                    className="text-xs font-mono text-[#0F9D58] inline-flex items-center gap-1 mt-0.5 hover:underline"
                  >
                    <Phone className="w-3 h-3" />
                    {bookingRide.riderPhone}
                  </a>
                )}
                {bookingRide.riderEmail && (
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {bookingRide.riderEmail}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Passenger Face Photo Preview (Booking Person or Already Booked Passenger) */}
          {bookingRide.passengerName ? (
            <section className="p-3.5 rounded-2xl bg-[#0F9D58]/8 border border-[#0F9D58]/30 space-y-2">
              <p className="text-[11px] font-semibold text-[#0B7A44] dark:text-emerald-300">
                Booked Passenger
              </p>
              <div className="flex items-center gap-3">
                <UserAvatar
                  name={bookingRide.passengerName}
                  photo={bookingRide.passengerPhoto}
                  size="lg"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                    {bookingRide.passengerName}
                  </p>
                  {bookingRide.passengerPhone && (
                    <a
                      href={`tel:${bookingRide.passengerPhone}`}
                      className="text-xs font-mono text-[#0F9D58] inline-flex items-center gap-1 mt-0.5 hover:underline"
                    >
                      <Phone className="w-3 h-3" />
                      {bookingRide.passengerPhone}
                    </a>
                  )}
                  {bookingRide.passengerEmail && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {bookingRide.passengerEmail}
                    </p>
                  )}
                </div>
              </div>
            </section>
          ) : (
            user &&
            !isOwnRide && (
              <section className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/80 space-y-2">
                <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  Your passenger profile shared with rider
                </p>
                <div className="flex items-center gap-3">
                  <UserAvatar name={user.name} photo={user.photo} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                      {user.phone}
                    </p>
                    <p className="text-[10px] text-zinc-400 truncate">{user.email}</p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-[#0F9D58] shrink-0" />
                </div>
              </section>
            )
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161B19] shrink-0 space-y-2.5">
          {bookingError && (
            <div
              role="alert"
              className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2 text-xs font-medium text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{bookingError}</span>
            </div>
          )}
          {isBooked ? (
            <button
              type="button"
              disabled
              className="w-full h-12 rounded-2xl bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <Bike className="w-4 h-4" />
              Already Booked
            </button>
          ) : isOwnRide ? (
            <button
              type="button"
              disabled
              className="w-full h-12 rounded-2xl bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-sm font-bold"
            >
              This is your posted ride
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setBookingError('');
                void confirmBooking(bookingRide).then((res) => {
                  if (!res.ok) {
                    setBookingError(res.error ?? 'Could not complete booking. Please try again.');
                  }
                });
              }}
              className="w-full h-12 rounded-2xl bg-[#FF5722] hover:bg-[#E64A19] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Confirming booking...
                </>
              ) : (
                <>
                  Confirm Booking · {formatInr(bookingRide.price)}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
