import React, { useState } from 'react';
import { CheckCircle2, QrCode, ScanLine, X } from 'lucide-react';

interface QrHandoverModalProps {
  open: boolean;
  onClose: () => void;
  otp: string;
  qrCodeToken: string;
  vehicleModel: string;
  onVerified: () => void;
}

export const QrHandoverModal: React.FC<QrHandoverModalProps> = ({
  open,
  onClose,
  otp,
  qrCodeToken,
  vehicleModel,
  onVerified,
}) => {
  const [mode, setMode] = useState<'qr' | 'otp'>('qr');
  const [scanning, setScanning] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const simulateScan = () => {
    setScanning(true);
    setError('');
    window.setTimeout(() => {
      setScanning(false);
      onVerified();
    }, 900);
  };

  const submitOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() === otp) {
      setError('');
      onVerified();
    } else {
      setError(`Enter the 4-digit handover OTP shown above (${otp}).`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-end md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="QR Scanner and OTP Handover"
    >
      <div className="w-full max-w-[430px] rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#161B19] text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden animate-sheet-up">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Unlock {vehicleModel}</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Scan host QR or confirm 4-digit OTP</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner modal"
            className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setMode('qr')}
              className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                mode === 'qr'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              Scan QR Code
            </button>
            <button
              type="button"
              onClick={() => setMode('otp')}
              className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                mode === 'otp'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              Enter 4-Digit OTP
            </button>
          </div>

          {mode === 'qr' ? (
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="relative w-52 h-52 rounded-3xl bg-zinc-950 flex flex-col items-center justify-center text-white overflow-hidden border-2 border-[#FF5722]/60">
                <QrCode className={`w-28 h-28 ${scanning ? 'text-[#0F9D58]' : 'text-white/90'}`} />
                <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-0.5 bg-[#FF5722] shadow-[0_0_10px_#FF5722]" />
                <span className="mt-2 font-mono text-[10px] text-white/70">{qrCodeToken}</span>
              </div>
              <button
                type="button"
                onClick={simulateScan}
                disabled={scanning}
                className="w-full h-12 rounded-2xl bg-[#0F9D58] hover:bg-[#0B7A44] disabled:opacity-70 text-white text-sm font-bold flex items-center justify-center gap-2"
              >
                {scanning ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Verifying sticker QR...
                  </>
                ) : (
                  <>
                    <ScanLine className="w-4 h-4" />
                    Simulate QR Scan &amp; Unlock
                  </>
                )}
              </button>
            </div>
          ) : (
            <form onSubmit={submitOtp} className="space-y-3">
              <div className="p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-center">
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Your pickup OTP</p>
                <p className="font-mono text-2xl font-bold tracking-[0.25em] tabular-nums mt-0.5 text-zinc-900 dark:text-white">
                  {otp}
                </p>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Type 4-digit OTP"
                aria-label="Enter 4-digit handover OTP"
                className="w-full h-12 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 text-center font-mono text-lg tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
              />
              {error && <p className="text-xs text-red-600 dark:text-red-400 text-center">{error}</p>}
              <button
                type="submit"
                className="w-full h-12 rounded-2xl bg-[#FF5722] text-white text-sm font-bold"
              >
                Verify OTP &amp; Unlock Ride
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
