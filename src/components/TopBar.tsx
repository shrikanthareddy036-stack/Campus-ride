import React from 'react';
import { Bike, Loader2, LogOut, Moon, RefreshCw, Sun } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';

export const TopBar: React.FC = () => {
  const {
    darkMode,
    toggleDarkMode,
    mode,
    setMode,
    isLoadingRides,
    refreshRides,
    logout,
    rides,
  } = useCampusRide();

  const availableCount = rides.filter((r) => r.status === 'available').length;

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#161B19]/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800 px-3.5 h-[58px] flex items-center justify-between gap-2">
      {/* Brand & Open Ride Count */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-8 h-8 rounded-xl bg-[#FF5722] text-white flex items-center justify-center shrink-0">
          <Bike className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[14px] font-extrabold font-display text-zinc-900 dark:text-white leading-none truncate">
            CampusRide
          </p>
          <p className="text-[10px] font-medium text-[#0F9D58] leading-tight mt-0.5 truncate">
            {isLoadingRides ? 'Syncing live...' : `${availableCount} live rides`}
          </p>
        </div>
      </div>

      {/* Right controls: Ride/Host Switch, Refresh, Dark Mode, Logout */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          role="group"
          aria-label="Switch Find or Post mode"
          className="inline-flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-xl p-0.5"
        >
          <button
            type="button"
            onClick={() => setMode('rider')}
            className={`px-2 py-1.5 rounded-[10px] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'rider'
                ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            Find
          </button>
          <button
            type="button"
            onClick={() => setMode('host')}
            className={`px-2 py-1.5 rounded-[10px] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'host'
                ? 'bg-[#0F9D58] text-white shadow-sm'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            Post
          </button>
        </div>

        <button
          type="button"
          onClick={() => void refreshRides()}
          disabled={isLoadingRides}
          aria-label="Refresh live rides"
          className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-60 transition-colors shrink-0"
        >
          {isLoadingRides ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF5722]" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors shrink-0"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={logout}
          aria-label="Logout"
          title="Logout"
          className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
