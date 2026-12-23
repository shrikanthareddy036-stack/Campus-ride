import React, { useEffect, useState } from 'react';
import { ArrowRight, Bike, KeyRound } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { calculateRunningFare, formatDurationTimer } from '../utils/fare';

export const LiveRideBanner: React.FC = () => {
  const { activeRide, activeTab, setActiveTab } = useCampusRide();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!activeRide || activeRide.status !== 'in_progress' || !activeRide.startedAt) {
      setElapsed(0);
      return;
    }
    const update = () => {
      setElapsed(Math.max(0, Math.floor((Date.now() - activeRide.startedAt!) / 1000)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [activeRide]);

  if (!activeRide || activeTab === 'rides') {
    return null;
  }

  const runningFare =
    activeRide.status === 'in_progress'
      ? calculateRunningFare(activeRide.hourlyRate, elapsed)
      : activeRide.totalPaid;

  return (
    <div className="sticky bottom-[70px] z-20 px-3 pointer-events-none">
      <button
        type="button"
        onClick={() => setActiveTab('rides')}
        aria-label={`Open active ride for ${activeRide.vehicleModel}`}
        className="pointer-events-auto w-full rounded-2xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-3 active:scale-[0.98] transition-transform"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#FF5722] text-white flex items-center justify-center shrink-0">
            {activeRide.status === 'awaiting_handover' ? (
              <KeyRound className="w-4 h-4" />
            ) : (
              <Bike className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0 text-left">
            <p className="text-[12px] font-bold leading-tight truncate">{activeRide.vehicleModel}</p>
            <p className="text-[11px] opacity-80 leading-tight mt-0.5 font-mono tabular-nums truncate">
              {activeRide.status === 'awaiting_handover'
                ? `OTP ${activeRide.otp} · Tap to unlock`
                : activeRide.status === 'in_progress'
                  ? `Live · ${formatDurationTimer(elapsed)} · ₹${runningFare}`
                  : 'Ended · Rate your host'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF5722] whitespace-nowrap shrink-0">
          View
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
};
