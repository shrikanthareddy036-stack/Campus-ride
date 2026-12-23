import React, { useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  ChevronRight,
  IndianRupee,
  KeyRound,
  Plus,
  X,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { CLASS_HOUR_SLOTS } from '../data/campusData';
import type { CampusZone, VehicleCategory } from '../types';
import { validateNewListing } from '../utils/fare';

const ZONES: Array<Exclude<CampusZone, 'All Zones'>> = [
  'Main Gate',
  'Hostel Block A',
  'Central Library',
  'Tech Park',
  'Food Court',
];

export const HostPage: React.FC = () => {
  const {
    todayEarnings,
    weeklyEarnings,
    hostRequests,
    respondHostRequest,
    withdrawEarnings,
    vehicles,
    addHostListing,
    toggleVehicleAvailability,
  } = useCampusRide();

  const [upiDraft, setUpiDraft] = useState('');
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});

  // 3-step Listing Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [category, setCategory] = useState<VehicleCategory>('scooter');
  const [model, setModel] = useState('');
  const [hourlyRate, setHourlyRate] = useState('30');
  const [dailyRate, setDailyRate] = useState('180');
  const [zone, setZone] = useState<Exclude<CampusZone, 'All Zones'>>('Hostel Block A');
  const [pickupSpot, setPickupSpot] = useState('Hostel Block A · Parking Bay');
  const [helmetIncluded, setHelmetIncluded] = useState(true);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([
    '10:00 AM – 12:00 PM',
    '2:00 PM – 4:00 PM',
  ]);
  const [wizardError, setWizardError] = useState('');

  const myListings = vehicles.filter((v) => v.isUserListing || v.id === 'veh-activa-6g');
  const activeBookingCount = hostRequests.filter((r) => r.status === 'accepted').length;

  const toggleSlot = (slot: string) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateNewListing({
      model,
      hourlyRate: Number(hourlyRate),
      dailyRate: Number(dailyRate),
      pickupSpot,
      slots: selectedSlots,
    });
    if (!check.valid) {
      setWizardError(check.error ?? 'Check your vehicle details.');
      return;
    }
    addHostListing({
      category,
      model,
      hourlyRate: Number(hourlyRate),
      dailyRate: Number(dailyRate),
      zone,
      pickupSpot,
      helmetIncluded,
      slots: selectedSlots,
    });
    setWizardOpen(false);
    setStep(1);
    setModel('');
    setWizardError('');
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawEarnings(upiDraft)) {
      setWithdrawOpen(false);
      setUpiDraft('');
    }
  };

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#0F9D58]">Student Host Mode</p>
          <h1 className="text-[22px] font-extrabold font-display text-zinc-900 dark:text-white leading-tight">
            Lend My Bike
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setWizardOpen((prev) => !prev);
            setStep(1);
            setWizardError('');
          }}
          className="h-10 px-3.5 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {wizardOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {wizardOpen ? 'Close' : 'List Bike'}
        </button>
      </div>

      {/* Earnings Card */}
      <section className="rounded-[22px] bg-gradient-to-br from-zinc-900 via-zinc-900 to-[#0B4F30] text-white p-5 shadow-lg space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-zinc-300">Today’s Earnings</p>
            <p className="text-3xl font-extrabold font-mono tabular-nums mt-0.5 flex items-center">
              <IndianRupee className="w-6 h-6 mr-0.5" />
              {todayEarnings}
            </p>
          </div>
          <span className="text-xs font-semibold text-emerald-300 font-mono tabular-nums">
            {activeBookingCount} active
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
          <div>
            <p className="text-[11px] text-zinc-300">This week</p>
            <p className="text-base font-bold font-mono tabular-nums">₹{weeklyEarnings}</p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-300">Avg. payout</p>
            <p className="text-base font-bold font-mono tabular-nums">₹68/ride</p>
          </div>
        </div>

        {withdrawOpen ? (
          <form onSubmit={handleWithdraw} className="flex gap-2">
            <input
              type="text"
              value={upiDraft}
              onChange={(e) => setUpiDraft(e.target.value)}
              placeholder="name@okaxis"
              aria-label="UPI ID for withdrawal"
              className="flex-1 h-10 px-3 rounded-xl bg-white/15 text-white placeholder:text-white/60 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            <button
              type="submit"
              className="px-3.5 h-10 rounded-xl bg-[#0F9D58] text-white text-xs font-bold shrink-0"
            >
              Send
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setWithdrawOpen(true)}
            className="w-full h-10 rounded-xl bg-white text-zinc-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-zinc-100 transition-colors"
          >
            Withdraw to UPI
            <ArrowUpRight className="w-4 h-4" />
          </button>
        )}
      </section>

      {/* 3-Step List Your Bike Wizard */}
      {wizardOpen && (
        <form
          onSubmit={handlePublish}
          className="rounded-[20px] bg-white dark:bg-[#161B19] border border-[#0F9D58]/40 p-4 space-y-4 shadow-md animate-fade-fast"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              List your ride · Step {step} of 3
            </h2>
            <div className="flex gap-1">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`h-1.5 w-6 rounded-full ${
                    n <= step ? 'bg-[#0F9D58]' : 'bg-zinc-200 dark:bg-zinc-700'
                  }`}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-2">
                  Vehicle type
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['cycle', 'Pedal Cycle'],
                      ['ecycle', 'E-Cycle / EV'],
                      ['scooter', 'Scooter'],
                      ['bike', 'Gear Bike'],
                    ] as Array<[VehicleCategory, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCategory(val)}
                      className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                        category === val
                          ? 'bg-[#0F9D58]/10 border-[#0F9D58] text-[#0F9D58]'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  Brand &amp; Model
                </span>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Suzuki Access 125"
                  className="w-full h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F9D58]"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  if (model.trim().length < 3) {
                    setWizardError('Enter your bike or cycle model first.');
                    return;
                  }
                  setWizardError('');
                  setStep(2);
                }}
                className="w-full h-11 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                Next: Pricing &amp; pickup
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                    Hourly rate (₹)
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                    Full day (₹)
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={1500}
                    value={dailyRate}
                    onChange={(e) => setDailyRate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm font-mono"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  Campus zone
                </span>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value as Exclude<CampusZone, 'All Zones'>)}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm"
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  Exact pickup landmark
                </span>
                <input
                  type="text"
                  value={pickupSpot}
                  onChange={(e) => setPickupSpot(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-200">
                <input
                  type="checkbox"
                  checked={helmetIncluded}
                  onChange={(e) => setHelmetIncluded(e.target.checked)}
                  className="w-4 h-4 accent-[#0F9D58]"
                />
                Spare helmet included for rider
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 h-10 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold"
                >
                  Next: Free slots
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                Select idle class-hour slots
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {CLASS_HOUR_SLOTS.map((slot) => {
                  const selected = selectedSlots.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleSlot(slot)}
                      className={`h-9 px-3 rounded-xl border text-xs font-medium flex items-center justify-between transition-colors ${
                        selected
                          ? 'bg-[#0F9D58]/10 border-[#0F9D58] text-[#0F9D58] font-semibold'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      <span>{slot}</span>
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-11 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] text-white text-xs font-bold"
                >
                  Publish listing
                </button>
              </div>
            </div>
          )}

          {wizardError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{wizardError}</p>
          )}
        </form>
      )}

      {/* Incoming Ride Requests */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">
          Incoming student requests
        </h2>
        {hostRequests.map((req) => (
          <article
            key={req.id}
            className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1">
                  {req.riderName}
                  <BadgeCheck className="w-3.5 h-3.5 text-[#0F9D58]" />
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {req.riderBranch} · {req.riderYear} · {req.vehicleModel}
                </p>
              </div>
              <span className="font-mono text-sm font-extrabold tabular-nums text-[#0F9D58]">
                +₹{req.payout}
              </span>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-300">
              {req.durationLabel} · Slot: {req.pickupSlot}
            </p>

            {req.status === 'pending' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => respondHostRequest(req.id, 'declined')}
                  className="h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-200"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => respondHostRequest(req.id, 'accepted')}
                  className="h-10 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] text-white text-xs font-bold"
                >
                  Accept Request
                </button>
              </div>
            )}

            {req.status === 'accepted' && (
              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-[#FF5722]" />
                  Verify rider OTP to hand over keys (Demo OTP: <span className="font-mono font-bold">{req.otp}</span>)
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={otpInputs[req.id] ?? ''}
                    onChange={(e) =>
                      setOtpInputs((prev) => ({
                        ...prev,
                        [req.id]: e.target.value.replace(/\D/g, ''),
                      }))
                    }
                    placeholder="4-digit OTP"
                    aria-label={`Enter handover OTP for ${req.riderName}`}
                    className="flex-1 h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => respondHostRequest(req.id, 'handed_over', otpInputs[req.id] ?? '')}
                    className="h-9 px-3.5 rounded-xl bg-[#FF5722] text-white text-xs font-bold shrink-0"
                  >
                    Verify &amp; Handover
                  </button>
                </div>
              </div>
            )}

            {req.status === 'handed_over' && (
              <p className="text-xs font-semibold text-[#0F9D58]">
                Handover verified · ₹{req.payout} credited to your earnings
              </p>
            )}

            {req.status === 'declined' && (
              <p className="text-xs font-medium text-zinc-500">Request declined</p>
            )}
          </article>
        ))}
      </section>

      {/* My Listed Bikes */}
      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">Your listed rides</h2>
        {myListings.map((v) => (
          <div
            key={v.id}
            className="rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-3.5 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">{v.model}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {v.zone} · ₹{v.hourlyRate}/hr · {v.availableSlots.length} slots
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleVehicleAvailability(v.id)}
              className={`h-8 px-3 rounded-xl text-[11px] font-bold shrink-0 transition-colors ${
                v.available
                  ? 'bg-[#0F9D58]/12 text-[#0F9D58]'
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {v.available ? 'Active' : 'Paused'}
            </button>
          </div>
        ))}
      </section>
    </div>
  );
};
