import React from 'react';
import { Bike, Moon, RefreshCw, ShieldCheck, Sun } from 'lucide-react';
import { CampusRideProvider, useCampusRide } from './context/CampusRideContext';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { LiveRideBanner } from './components/LiveRideBanner';
import { BookingSheet } from './components/BookingSheet';
import { SosModal } from './components/SosModal';
import { ToastContainer } from './components/ToastContainer';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { MapPage } from './pages/MapPage';
import { HostPage } from './pages/HostPage';
import { RidesPage } from './pages/RidesPage';
import { ProfilePage } from './pages/ProfilePage';

const AppShell: React.FC = () => {
  const { user, activeTab, rides, isLoadingRides, refreshRides, darkMode, toggleDarkMode } =
    useCampusRide();

  const availableCount = rides.filter((r) => r.status === 'available').length;

  return (
    <div className="min-h-screen w-full bg-[#ECECE8] dark:bg-[#080B0A] text-zinc-900 dark:text-zinc-100 flex items-stretch md:items-center justify-center md:py-6 md:px-6 transition-colors">
      <div className="w-full max-w-[1060px] flex flex-col lg:flex-row items-center justify-center gap-10">
        {/* Desktop preview context rail (hidden on mobile so mobile stays full-screen) */}
        <aside className="hidden lg:flex flex-col justify-between w-[380px] space-y-8 pr-2">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FF5722]">
              <span className="w-8 h-8 rounded-xl bg-[#FF5722] text-white flex items-center justify-center">
                <Bike className="w-4 h-4" />
              </span>
              Open Bike Sharing · Live Sync
            </div>
            <h1 className="text-4xl font-extrabold font-display tracking-tight leading-[1.1] text-zinc-900 dark:text-white text-balance">
              CampusRide mobile app
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-[340px]">
              Share bike and scooter rides between any pickup and drop location. Sign in with Gmail,
              upload a face photo for easy recognition, and sync rides live with Google Sheets.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#141917] border border-zinc-200/80 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Open rides live</p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-zinc-900 dark:text-white mt-0.5">
                {availableCount}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#141917] border border-zinc-200/80 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Total sheet rows</p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-[#0F9D58] mt-0.5">
                {rides.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refreshRides()}
            disabled={isLoadingRides}
            className="h-10 px-4 rounded-xl bg-white dark:bg-[#141917] border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-center gap-2 self-start hover:border-[#FF5722] disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRides ? 'animate-spin' : ''}`} />
            {isLoadingRides ? 'Syncing Google Sheets...' : 'Refresh live rides'}
          </button>

          <div className="flex items-center justify-between pt-4 border-t border-zinc-300/70 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0F9D58]" />
              Connected to Google Sheets
            </span>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1 font-semibold text-zinc-800 dark:text-zinc-200 hover:text-[#FF5722]"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Light' : 'Dark'}
            </button>
          </div>
        </aside>

        {/* Primary Mobile-First Android App Shell */}
        <div className="w-full md:w-[420px] h-screen md:h-[812px] bg-[#F6F6F4] dark:bg-[#0D100F] md:rounded-[34px] md:border-[7px] md:border-zinc-900 md:dark:border-zinc-800 md:shadow-[0_30px_80px_-25px_rgba(0,0,0,0.35)] flex flex-col overflow-hidden relative">
          {/* Android Camera Punch Hole (desktop preview only) */}
          <div
            aria-hidden="true"
            className="hidden md:flex items-center justify-center h-5 bg-white dark:bg-[#161B19] shrink-0"
          >
            <span className="w-16 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-700" />
          </div>

          {!user ? (
            <main className="flex-1 overflow-y-auto no-scrollbar">
              <OnboardingPage />
            </main>
          ) : (
            <>
              <TopBar />
              <main className="flex-1 overflow-y-auto no-scrollbar">
                {activeTab === 'home' && <HomePage />}
                {activeTab === 'map' && <MapPage />}
                {activeTab === 'host' && <HostPage />}
                {activeTab === 'rides' && <RidesPage />}
                {activeTab === 'profile' && <ProfilePage />}
              </main>
              <LiveRideBanner />
              <BottomNav />
            </>
          )}
        </div>
      </div>

      <BookingSheet />
      <SosModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <CampusRideProvider>
      <AppShell />
    </CampusRideProvider>
  );
}
