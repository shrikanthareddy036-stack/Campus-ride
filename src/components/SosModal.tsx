import React, { useState } from 'react';
import { MapPin, PhoneCall, ShieldAlert, X } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';

export const SosModal: React.FC = () => {
  const { sosOpen, setSosOpen, activeRide, activeZone, pushToast } = useCampusRide();
  const [alertSent, setAlertSent] = useState(false);

  if (!sosOpen) return null;

  const triggerAlert = (target: string) => {
    setAlertSent(true);
    pushToast(`Alert dispatched to ${target} with your campus location.`, 'danger');
  };

  const close = () => {
    setAlertSent(false);
    setSosOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="SOS and Campus Security"
    >
      <div className="w-full max-w-[430px] rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#161B19] text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden animate-sheet-up">
        <div className="bg-red-600 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-base font-bold leading-tight">Campus SOS & Security</h2>
              <p className="text-xs text-red-100">24×7 emergency desk · Response in 3 mins</p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close SOS panel"
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-800/80 text-sm">
            <MapPin className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Shared live zone</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5">
                {activeRide
                  ? `${activeRide.zone} · ${activeRide.pickupSpot} · Ride ${activeRide.vehicleModel}`
                  : `${activeZone} · Campus Main Corridor`}
              </p>
            </div>
          </div>

          {alertSent ? (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-center space-y-2">
              <p className="text-sm font-bold text-red-700 dark:text-red-300">
                Emergency alert logged with Campus Security
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300">
                Stay near a well-lit academic building or hostel gate. Security patrol is notified (simulated).
              </p>
              <button
                type="button"
                onClick={close}
                className="mt-2 w-full h-11 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-semibold"
              >
                I am safe · Close
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => triggerAlert('Emergency Helpline 112')}
                className="w-full h-12 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                Call Emergency Helpline (112)
              </button>
              <button
                type="button"
                onClick={() => triggerAlert('Campus Security Control Room')}
                className="w-full h-12 rounded-2xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-sm flex items-center justify-center gap-2"
              >
                <ShieldAlert className="w-4 h-4" />
                Alert Campus Security Desk
              </button>
              <button
                type="button"
                onClick={() => triggerAlert('Hostel Warden & Emergency Contact')}
                className="w-full h-11 rounded-2xl border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-medium text-sm"
              >
                Share live ride link with Hostel Mate
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
