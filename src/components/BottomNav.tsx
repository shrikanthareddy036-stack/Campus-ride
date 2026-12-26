import React from 'react';
import { Bike, Home, Map, PlusCircle, User } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import type { AppTab } from '../types';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'map', label: 'Routes', icon: Map },
  { id: 'host', label: 'Post Ride', icon: PlusCircle },
  { id: 'rides', label: 'My Rides', icon: Bike },
  { id: 'profile', label: 'Profile', icon: User },
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, myPostedRides, myBookedRides } = useCampusRide();
  const bookedOnMyPosts = myPostedRides.filter((r) => r.status === 'booked').length;

  return (
    <nav
      aria-label="Primary app navigation"
      className="sticky bottom-0 z-30 bg-white/95 dark:bg-[#161B19]/95 backdrop-blur-md border-t border-zinc-200/80 dark:border-zinc-800 grid grid-cols-5 h-[64px] px-1"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        const showHostCount = item.id === 'host' && bookedOnMyPosts > 0;
        const showRideTag = item.id === 'rides' && myBookedRides.length > 0;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            aria-current={active ? 'page' : undefined}
            aria-label={item.label}
            className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
              active
                ? 'text-[#FF5722]'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <span className="relative flex items-center justify-center">
              <Icon className="w-5 h-5" />
              {showHostCount && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0F9D58] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {bookedOnMyPosts}
                </span>
              )}
              {showRideTag && (
                <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FF5722] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {myBookedRides.length}
                </span>
              )}
            </span>
            <span className={`text-[10px] mt-1 tracking-tight whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
