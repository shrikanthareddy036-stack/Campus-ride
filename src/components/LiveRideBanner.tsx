import React from 'react';
import { ArrowRight, Bike } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';

export const LiveRideBanner: React.FC = () => {
  const { myBookedRides, activeTab, setActiveTab } = useCampusRide();
  const latestBooking = myBookedRides[0];

  if (!latestBooking || activeTab === 'rides') {
    return null;
  }

  return (
    <div className="sticky bottom-[70px] z-20 px-3 pointer-events-none">
      <button
        type="button"
        onClick={() => setActiveTab('rides')}
        aria-label={`Open booked ride from ${latestBooking.pickup} to ${latestBooking.drop}`}
        className="pointer-events-auto w-full rounded-2xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-3.5 py-2.5 shadow-xl flex items-center justify-between gap-3 active:scale-[0.98] transition-transform"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#FF5722] text-white flex items-center justify-center shrink-0">
            <Bike className="w-4 h-4" />
          </span>
          <div className="min-w-0 text-left">
            <p className="text-[12px] font-bold leading-tight truncate">
              {latestBooking.pickup} → {latestBooking.drop}
            </p>
            <p className="text-[11px] opacity-80 leading-tight mt-0.5 truncate">
              {latestBooking.time} · With {latestBooking.riderName}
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
