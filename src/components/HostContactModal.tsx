import React, { useState } from 'react';
import { Phone, Send, X } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';

interface HostContactModalProps {
  open: boolean;
  onClose: () => void;
  hostName: string;
  hostPhone: string;
  vehicleModel: string;
}

const QUICK_REPLIES = [
  'I am at the pickup point.',
  'Running 5 mins late due to lab.',
  'Please bring the extra helmet.',
];

export const HostContactModal: React.FC<HostContactModalProps> = ({
  open,
  onClose,
  hostName,
  hostPhone,
  vehicleModel,
}) => {
  const { pushToast } = useCampusRide();
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Array<{ from: 'me' | 'host'; text: string }>>([
    { from: 'host', text: `Hey! I've parked the ${vehicleModel} right near the stand. Ping me when you arrive.` },
  ]);

  if (!open) return null;

  const sendMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setMessages((prev) => [
      ...prev,
      { from: 'me', text: clean },
      { from: 'host', text: 'Got it! Coming down in 2 mins.' },
    ]);
    setDraft('');
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-end md:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat with ${hostName}`}
    >
      <div className="w-full max-w-[430px] rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#161B19] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-sheet-up">
        <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{hostName}</h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Verified Host · {hostPhone}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => pushToast(`Calling ${hostName} (${hostPhone}) — simulated`, 'info')}
              aria-label={`Call ${hostName}`}
              className="h-9 px-3 rounded-xl bg-[#0F9D58] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              Call
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-2.5 max-h-[240px] overflow-y-auto">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
              <p
                className={`max-w-[82%] px-3 py-2 rounded-2xl text-[13px] ${
                  m.from === 'me'
                    ? 'bg-[#FF5722] text-white rounded-br-sm'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 rounded-bl-sm'
                }`}
              >
                {m.text}
              </p>
            </div>
          ))}
        </div>

        <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => sendMessage(reply)}
              className="px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap shrink-0 hover:bg-zinc-200 dark:hover:bg-zinc-700"
            >
              {reply}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(draft);
          }}
          className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message your host..."
            aria-label="Message host"
            className="flex-1 h-10 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="w-10 h-10 rounded-xl bg-[#FF5722] text-white flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
