import React, { useEffect, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Leaf,
  MessageCircle,
  QrCode,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { COMPLIMENT_TAGS } from '../data/campusData';
import {
  calculateCo2SavedGrams,
  calculateRunningFare,
  formatDurationTimer,
} from '../utils/fare';
import { QrHandoverModal } from '../components/QrHandoverModal';
import { HostContactModal } from '../components/HostContactModal';

export const RidesPage: React.FC = () => {
  const {
    activeRide,
    pastRides,
    updateChecklist,
    startActiveRide,
    endActiveRide,
    submitRideReview,
    setSosOpen,
    setActiveTab,
  } = useCampusRide();

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [qrOpen, setQrOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [selectedCompliments, setSelectedCompliments] = useState<string[]>([
    'On-time handover',
    'Smooth brakes',
  ]);

  useEffect(() => {
    if (!activeRide || activeRide.status !== 'in_progress' || !activeRide.startedAt) {
      setElapsedSeconds(0);
      return;
    }
    const tick = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - activeRide.startedAt!) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeRide]);

  const checklistReady =
    activeRide &&
    activeRide.checklist.brakes &&
    activeRide.checklist.tyres &&
    activeRide.checklist.helmet;

  const runningFare = activeRide
    ? calculateRunningFare(activeRide.hourlyRate, elapsedSeconds)
    : 0;

  const toggleCompliment = (tag: string) => {
    setSelectedCompliments((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-extrabold font-display text-zinc-900 dark:text-white">
          Your Rides
        </h1>
        <button
          type="button"
          onClick={() => setSosOpen(true)}
          aria-label="Open SOS Campus Security"
          className="h-9 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
        >
          <ShieldAlert className="w-4 h-4" />
          SOS 112
        </button>
      </div>

      {/* Active Ride Panel */}
      {activeRide ? (
        <section className="rounded-[22px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 shadow-md overflow-hidden">
          <div className="bg-zinc-900 dark:bg-zinc-950 text-white p-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-orange-300">
                {activeRide.status === 'awaiting_handover'
                  ? 'Ready for pickup'
                  : activeRide.status === 'in_progress'
                    ? 'Ride in progress'
                    : 'Ride completed'}
              </p>
              <h2 className="text-lg font-extrabold leading-tight mt-0.5">
                {activeRide.vehicleModel}
              </h2>
              <p className="text-xs text-zinc-300 mt-0.5">{activeRide.pickupSpot}</p>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              aria-label="Chat or call host"
              className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              Host
            </button>
          </div>

          <div className="p-4 space-y-4">
            {/* Step 1: Handover OTP, QR & Pre-Ride Checklist */}
            {activeRide.status === 'awaiting_handover' && (
              <>
                <div className="p-3.5 rounded-2xl bg-[#FF5722]/8 border border-[#FF5722]/25 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                      4-Digit Handover OTP
                    </p>
                    <p className="font-mono text-2xl font-extrabold tracking-[0.2em] tabular-nums text-[#FF5722]">
                      {activeRide.otp}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQrOpen(true)}
                    className="h-10 px-3.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <QrCode className="w-4 h-4" />
                    Scan QR
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-700 dark:text-zinc-200">
                    Quick pre-ride safety checklist
                  </p>
                  {(
                    [
                      ['brakes', 'Brakes & bell checked'],
                      ['tyres', 'Tyres & lights look good'],
                      ['helmet', 'Helmet fastened & ready'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/70 text-xs font-medium cursor-pointer"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={activeRide.checklist[key]}
                        onChange={(e) => updateChecklist({ [key]: e.target.checked })}
                        className="w-4 h-4 accent-[#0F9D58]"
                      />
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={!checklistReady}
                  onClick={() => setQrOpen(true)}
                  className="w-full h-12 rounded-2xl bg-[#0F9D58] hover:bg-[#0B7A44] disabled:opacity-45 text-white text-sm font-bold transition-colors"
                >
                  {checklistReady ? 'Verify OTP / QR & Start Ride' : 'Complete checklist to unlock'}
                </button>
              </>
            )}

            {/* Step 2: Live Ride Timer & Running Fare Meter */}
            {activeRide.status === 'in_progress' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800/70">
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Ride timer</p>
                    <p className="font-mono text-2xl font-extrabold tabular-nums mt-0.5 text-zinc-900 dark:text-white">
                      {formatDurationTimer(elapsedSeconds)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800/70">
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Running meter</p>
                    <p className="font-mono text-2xl font-extrabold tabular-nums mt-0.5 text-[#FF5722]">
                      ₹{runningFare}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Booked: {activeRide.durationLabel} (₹{activeRide.totalPaid} paid)</span>
                  <span className="text-[#0F9D58] font-semibold">Live</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSosOpen(true)}
                    className="h-12 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <ShieldAlert className="w-4 h-4" />
                    SOS Security (112)
                  </button>
                  <button
                    type="button"
                    onClick={endActiveRide}
                    className="h-12 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold"
                  >
                    End Ride &amp; Return
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Post-Ride Summary & Rating */}
            {activeRide.status === 'completed_pending_review' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#0F9D58]/10 text-center space-y-1">
                  <CheckCircle2 className="w-7 h-7 text-[#0F9D58] mx-auto" />
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                    Ride finished smoothly!
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 font-mono tabular-nums">
                    Paid ₹{activeRide.totalPaid} · Saved{' '}
                    {(calculateCo2SavedGrams(activeRide.category, 30) / 1000).toFixed(2)} kg CO₂
                  </p>
                </div>

                <div className="space-y-2 text-center">
                  <p className="text-xs font-bold text-zinc-700 dark:text-zinc-200">
                    Rate {activeRide.hostName}
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-1"
                      >
                        <Star
                          className={`w-7 h-7 ${
                            star <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300 dark:text-zinc-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 justify-center">
                  {COMPLIMENT_TAGS.map((tag) => {
                    const active = selectedCompliments.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleCompliment(tag)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-[#0F9D58] text-white border-[#0F9D58]'
                            : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => submitRideReview(rating, selectedCompliments)}
                  className="w-full h-12 rounded-2xl bg-[#FF5722] text-white text-sm font-bold"
                >
                  Submit Rating &amp; Finish
                </button>
              </div>
            )}
          </div>

          <QrHandoverModal
            open={qrOpen}
            onClose={() => setQrOpen(false)}
            otp={activeRide.otp}
            qrCodeToken={activeRide.qrCodeToken}
            vehicleModel={activeRide.vehicleModel}
            onVerified={() => {
              setQrOpen(false);
              startActiveRide();
            }}
          />

          <HostContactModal
            open={chatOpen}
            onClose={() => setChatOpen(false)}
            hostName={activeRide.hostName}
            hostPhone={activeRide.hostPhone}
            vehicleModel={activeRide.vehicleModel}
          />
        </section>
      ) : (
        <section className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-5 text-center space-y-2">
          <span className="w-11 h-11 rounded-2xl bg-[#FF5722]/12 text-[#FF5722] flex items-center justify-center mx-auto">
            <Bike className="w-5 h-5" />
          </span>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white">No active ride</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Book a cycle or scooter nearby to track your pickup OTP and live meter here.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="mt-1 h-10 px-5 rounded-xl bg-[#FF5722] text-white text-xs font-bold"
          >
            Browse Campus Rides
          </button>
        </section>
      )}

      {/* Past Rides */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">Past rides</h2>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9D58] font-mono tabular-nums">
            <Leaf className="w-3.5 h-3.5" />
            {(
              pastRides.reduce((sum, r) => sum + r.co2SavedGrams, 0) / 1000
            ).toFixed(1)}{' '}
            kg CO₂ saved
          </span>
        </div>

        <div className="space-y-2.5">
          {pastRides.map((ride) => (
            <article
              key={ride.id}
              className="rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                    {ride.vehicleModel}
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {ride.dateLabel} · {ride.durationLabel} · {ride.zone}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-zinc-900 dark:text-white">
                  ₹{ride.totalPaid}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>Host: {ride.hostName}</span>
                {ride.rating && (
                  <span className="inline-flex items-center gap-0.5 font-mono text-amber-500 font-semibold">
                    <Star className="w-3 h-3 fill-amber-400" />
                    {ride.rating}.0
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
