import React, { useMemo, useState } from 'react';
import { Check, ChevronRight, ShieldCheck, Tag, Wallet, X } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import type { BookingDurationKey } from '../types';
import { calculateFareBreakdown, DURATION_OPTIONS } from '../utils/fare';
import { VehicleArtwork } from './VehicleArtwork';

export const BookingSheet: React.FC = () => {
  const { bookingVehicle, closeBooking, bookVehicle, walletBalance } = useCampusRide();
  const [durationKey, setDurationKey] = useState<BookingDurationKey>('1h');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'upi'>('wallet');
  const [sliderValue, setSliderValue] = useState(0);

  const breakdown = useMemo(() => {
    if (!bookingVehicle) return null;
    return calculateFareBreakdown(
      bookingVehicle.hourlyRate,
      bookingVehicle.dailyRate,
      bookingVehicle.category,
      durationKey,
      appliedPromo
    );
  }, [bookingVehicle, durationKey, appliedPromo]);

  if (!bookingVehicle || !breakdown) return null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedPromo(promoInput.trim().toUpperCase());
  };

  const handleConfirm = () => {
    const ok = bookVehicle(bookingVehicle, durationKey, appliedPromo, paymentMethod);
    if (ok) {
      setSliderValue(0);
      setPromoInput('');
      setAppliedPromo('');
      setDurationKey('1h');
    } else {
      setSliderValue(0);
    }
  };

  const handleSlideChange = (val: number) => {
    setSliderValue(val);
    if (val >= 92) {
      handleConfirm();
    }
  };

  const lowWallet = paymentMethod === 'wallet' && walletBalance < breakdown.total;

  return (
    <div
      className="fixed inset-0 z-[55] bg-black/55 backdrop-blur-xs flex items-end md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Book ${bookingVehicle.model}`}
    >
      <div className="w-full max-w-[430px] max-h-[90vh] flex flex-col rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#161B19] text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden animate-sheet-up">
        {/* Drag handle & Header */}
        <div className="pt-2.5 pb-3 px-5 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-3" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-16 h-12 rounded-xl overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-700">
                <VehicleArtwork vehicle={bookingVehicle} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold leading-tight truncate">{bookingVehicle.model}</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                  {bookingVehicle.pickupSpot} · {bookingVehicle.walkMinutes} min walk
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeBooking}
              aria-label="Close booking sheet"
              className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Duration Picker */}
          <section>
            <h3 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 mb-2.5">
              Select ride duration
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {DURATION_OPTIONS.map((opt) => {
                const selected = durationKey === opt.key;
                const pricePreview = calculateFareBreakdown(
                  bookingVehicle.hourlyRate,
                  bookingVehicle.dailyRate,
                  bookingVehicle.category,
                  opt.key
                ).baseFare;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setDurationKey(opt.key)}
                    className={`p-3 rounded-2xl border text-left transition-colors ${
                      selected
                        ? 'border-[#FF5722] bg-[#FF5722]/8 text-zinc-900 dark:text-white'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/40 text-zinc-700 dark:text-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{opt.label}</span>
                      <span className="text-sm font-bold font-mono tabular-nums text-[#FF5722]">
                        ₹{pricePreview}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{opt.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Promo Code */}
          <section>
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. CAMPUS50)"
                  aria-label="Promo code"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 text-sm uppercase placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
                />
              </div>
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold whitespace-nowrap shrink-0"
              >
                Apply
              </button>
            </form>
            <div className="flex items-center gap-2 mt-2">
              {['CAMPUS50', 'HOSTEL20'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setPromoInput(code);
                    setAppliedPromo(code);
                  }}
                  className="text-[11px] font-semibold text-[#0F9D58] hover:underline"
                >
                  Tap to try {code}
                </button>
              ))}
            </div>
            {breakdown.promoApplied && (
              <p className="mt-1.5 text-xs font-medium text-[#0F9D58] flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {breakdown.promoApplied.code} applied · saved ₹{breakdown.discount}
                {breakdown.promoApplied.zeroDeposit ? ' + ₹0 deposit' : ''}
              </p>
            )}
            {breakdown.promoError && (
              <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {breakdown.promoError}
              </p>
            )}
          </section>

          {/* Transparent Fare Breakdown */}
          <section className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/70 space-y-2 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-zinc-600 dark:text-zinc-300">Base ride fare</span>
              <span className="font-mono tabular-nums font-semibold">₹{breakdown.baseFare}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-600 dark:text-zinc-300">Student safety &amp; platform fee</span>
              <span className="font-mono tabular-nums font-semibold">₹{breakdown.platformFee}</span>
            </div>
            {breakdown.discount > 0 && (
              <div className="flex items-center justify-between text-[#0F9D58]">
                <span>Promo savings ({breakdown.promoApplied?.code})</span>
                <span className="font-mono tabular-nums font-semibold">-₹{breakdown.discount}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-1 border-t border-zinc-200 dark:border-zinc-700">
              <span>Refundable security hold (no charge now)</span>
              <span className="font-mono tabular-nums">₹{breakdown.deposit}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-700 text-[15px] font-bold">
              <span>Total payable now</span>
              <span className="font-mono tabular-nums text-[#FF5722]">₹{breakdown.total}</span>
            </div>
          </section>

          {/* Payment method */}
          <section className="space-y-2">
            <h3 className="text-xs font-bold text-zinc-500 dark:text-zinc-400">Pay instantly</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('wallet')}
                className={`p-3 rounded-2xl border text-left transition-colors ${
                  paymentMethod === 'wallet'
                    ? 'border-[#0F9D58] bg-[#0F9D58]/8'
                    : 'border-zinc-200 dark:border-zinc-700'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <Wallet className="w-3.5 h-3.5 text-[#0F9D58]" />
                  Campus Wallet
                </span>
                <span className="block text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 mt-1">
                  Bal: ₹{walletBalance}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`p-3 rounded-2xl border text-left transition-colors ${
                  paymentMethod === 'upi'
                    ? 'border-[#0F9D58] bg-[#0F9D58]/8'
                    : 'border-zinc-200 dark:border-zinc-700'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#FF5722]" />
                  UPI Instant
                </span>
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                  GPay · PhonePe · Paytm
                </span>
              </button>
            </div>
            {lowWallet && (
              <p className="text-xs text-red-600 dark:text-red-400">
                Wallet balance is lower than ₹{breakdown.total}. Choose UPI Instant or top up in Profile.
              </p>
            )}
          </section>
        </div>

        {/* Sticky Footer CTA + Slide-to-Unlock feel */}
        <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161B19] space-y-2.5 shrink-0">
          <div className="relative h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center overflow-hidden px-2">
            <div
              className="absolute inset-y-0 left-0 bg-[#FF5722]/20 transition-[width] duration-75"
              style={{ width: `${sliderValue}%` }}
            />
            <span className="relative text-xs font-bold text-zinc-700 dark:text-zinc-200 pointer-events-none">
              Slide to pay ₹{breakdown.total} &amp; reserve
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderValue}
              onChange={(e) => handleSlideChange(Number(e.target.value))}
              aria-label="Slide to confirm booking"
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
          </div>

          <button
            type="button"
            disabled={lowWallet}
            onClick={handleConfirm}
            className="w-full h-12 rounded-2xl bg-[#FF5722] hover:bg-[#E64A19] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            Pay ₹{breakdown.total} with {paymentMethod === 'wallet' ? 'Wallet' : 'UPI'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
