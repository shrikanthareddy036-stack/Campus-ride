import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeCheck,
  Heart,
  Layers,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Wallet,
} from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { PassSvgStudio } from '../components/PassSvgStudio';

export const ProfilePage: React.FC = () => {
  const {
    student,
    walletBalance,
    addWalletMoney,
    transactions,
    favorites,
    vehicles,
    openBooking,
    darkMode,
    toggleDarkMode,
    signOutStudent,
    resetDemo,
  } = useCampusRide();

  const [studioOpen, setStudioOpen] = useState(false);
  const favVehicles = vehicles.filter((v) => favorites.includes(v.id));

  return (
    <div className="px-4 py-4 space-y-5 pb-8">
      {/* Verified Student Card */}
      <section className="rounded-[22px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-[#FF5722] text-white font-display text-xl font-extrabold flex items-center justify-center shrink-0">
          {(student?.name ?? 'AN')
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5 truncate">
            {student?.name ?? 'Aarav Nair'}
            <BadgeCheck className="w-4 h-4 text-[#0F9D58] shrink-0" />
          </h1>
          <p className="text-xs font-semibold text-[#0F9D58]">
            Verified Student · {student?.branch ?? 'CSE'} · {student?.year ?? '3rd Year'}
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
            {student?.email ?? 'aarav.nair@iitb.ac.in'}
          </p>
        </div>
      </section>

      {/* Campus Wallet */}
      <section className="rounded-[22px] bg-zinc-900 dark:bg-[#1C2420] text-white p-4 space-y-3 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-300 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              Campus Wallet
            </p>
            <p className="font-mono text-3xl font-extrabold tabular-nums mt-0.5">
              ₹{walletBalance}
            </p>
          </div>
          <button
            type="button"
            onClick={() => addWalletMoney(200)}
            className="h-9 px-3.5 rounded-xl bg-[#0F9D58] hover:bg-[#0B7A44] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add ₹200
          </button>
        </div>
        <div className="flex gap-2">
          {[100, 500].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => addWalletMoney(amt)}
              className="flex-1 h-8 rounded-xl bg-white/12 hover:bg-white/20 text-[11px] font-semibold font-mono transition-colors"
            >
              + ₹{amt} via UPI
            </button>
          ))}
        </div>
      </section>

      {/* Editable Layered SVG Campus Pass Studio */}
      <section className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#FF5722]" />
              Layered Pass &amp; Decal Studio
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Toggle layers, edit text, restyle colors &amp; export .svg
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStudioOpen((p) => !p)}
            className="h-8 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs font-bold text-zinc-900 dark:text-white shrink-0"
          >
            {studioOpen ? 'Hide' : 'Customize'}
          </button>
        </div>
        {studioOpen && (
          <PassSvgStudio
            defaultName={student?.name ?? 'Aarav Nair'}
            defaultBranch={`${student?.branch ?? 'CSE'} · ${student?.year ?? '3rd Year'}`}
          />
        )}
      </section>

      {/* Saved Favorites */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
          <Heart className="w-4 h-4 text-[#FF5722]" />
          Saved favourite rides ({favVehicles.length})
        </h2>
        {favVehicles.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Tap the heart on any ride card to bookmark it for fast morning bookings.
          </p>
        ) : (
          <div className="space-y-2">
            {favVehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">{v.model}</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {v.zone} · ₹{v.hourlyRate}/hr
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openBooking(v)}
                  className="h-8 px-3 rounded-xl bg-[#FF5722] text-white text-[11px] font-bold shrink-0"
                >
                  Book
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Wallet Transactions */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Wallet history</h2>
        <div className="rounded-[20px] bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
          {transactions.slice(0, 6).map((txn) => {
            const isCredit = txn.amount > 0 && txn.type !== 'withdrawal';
            return (
              <div key={txn.id} className="px-3.5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isCredit
                        ? 'bg-[#0F9D58]/12 text-[#0F9D58]'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {isCredit ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                      {txn.title}
                    </p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                      {txn.subtitle} · {txn.timestamp}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                    isCredit ? 'text-[#0F9D58]' : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {isCredit ? '+' : '-'}₹{Math.abs(txn.amount)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Preferences */}
      <section className="space-y-2 pt-1">
        <button
          type="button"
          onClick={toggleDarkMode}
          className="w-full h-11 px-4 rounded-2xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs font-semibold"
        >
          <span className="inline-flex items-center gap-2">
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-600" />}
            Appearance
          </span>
          <span className="text-zinc-500 dark:text-zinc-400">{darkMode ? 'Dark Mode' : 'Light Mode'}</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={resetDemo}
            className="h-10 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
          <button
            type="button"
            onClick={signOutStudent}
            className="h-10 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-red-600 dark:text-red-400 inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Re-verify ID
          </button>
        </div>
      </section>
    </div>
  );
};
