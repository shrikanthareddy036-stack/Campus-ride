import React, { useState } from 'react';
import { ChevronDown, MapPin, Moon, Sun, Wallet } from 'lucide-react';
import { CAMPUS_ZONES } from '../data/campusData';
import { useCampusRide } from '../context/CampusRideContext';

export const TopBar: React.FC = () => {
  const {
    activeZone,
    setActiveZone,
    darkMode,
    toggleDarkMode,
    walletBalance,
    setActiveTab,
    mode,
    setMode,
  } = useCampusRide();
  const [zoneOpen, setZoneOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#161B19]/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800 px-4 h-[58px] flex items-center justify-between gap-2">
      {/* Zone Selector */}
      <div className="relative min-w-0">
        <button
          type="button"
          onClick={() => setZoneOpen((prev) => !prev)}
          aria-expanded={zoneOpen}
          aria-label="Select campus pickup zone"
          className="flex items-center gap-1.5 min-h-[44px] pr-1 text-left group"
        >
          <span className="w-7 h-7 rounded-lg bg-[#FF5722]/12 text-[#FF5722] flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" />
          </span>
          <span className="min-w-0 flex flex-col">
            <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 leading-none">
              Campus zone
            </span>
            <span className="flex items-center gap-0.5 text-[14px] font-bold font-display text-zinc-900 dark:text-zinc-100 leading-tight truncate max-w-[140px]">
              {activeZone}
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            </span>
          </span>
        </button>

        {zoneOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setZoneOpen(false)}
              aria-hidden="true"
            />
            <div
              role="menu"
              aria-label="Campus zones"
              className="absolute left-0 top-[50px] z-40 w-52 rounded-2xl bg-white dark:bg-[#1C2220] border border-zinc-200 dark:border-zinc-700 shadow-xl py-1.5 animate-fade-fast"
            >
              {CAMPUS_ZONES.map((zone) => {
                const selected = zone === activeZone;
                return (
                  <button
                    key={zone}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setActiveZone(zone);
                      setZoneOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between transition-colors ${
                      selected
                        ? 'bg-[#FF5722]/10 text-[#FF5722] font-semibold'
                        : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span>{zone}</span>
                    {selected && <span className="text-[11px] font-mono">Active</span>}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Right controls: Mode switch, Wallet, Dark Mode */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          role="group"
          aria-label="Switch Rider or Host mode"
          className="inline-flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-xl p-0.5"
        >
          <button
            type="button"
            onClick={() => setMode('rider')}
            className={`px-2.5 py-1.5 rounded-[10px] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'rider'
                ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            Ride
          </button>
          <button
            type="button"
            onClick={() => setMode('host')}
            className={`px-2.5 py-1.5 rounded-[10px] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'host'
                ? 'bg-[#0F9D58] text-white shadow-sm'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            Host
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          aria-label={`Campus wallet balance ₹${walletBalance}`}
          className="hidden min-[380px]:inline-flex items-center gap-1 h-9 px-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-semibold font-mono tabular-nums hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Wallet className="w-3.5 h-3.5 text-[#0F9D58]" />
          ₹{walletBalance}
        </button>

        <button
          type="button"
          onClick={toggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors shrink-0"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
