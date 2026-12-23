import React, { useState } from 'react';
import { Bike, Zap } from 'lucide-react';
import type { Vehicle } from '../types';

interface VehicleArtworkProps {
  vehicle: Vehicle;
  className?: string;
}

export const VehicleArtwork: React.FC<VehicleArtworkProps> = ({ vehicle, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (vehicle.image && !imgFailed) {
    return (
      <img
        src={vehicle.image}
        alt={vehicle.model}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // Crafted studio SVG/CSS artwork for additional student listings
  const palettes: Record<NonNullable<Vehicle['artworkVariant']>, { bg: string; body: string; accent: string; glow: string }> = {
    ather: {
      bg: 'from-zinc-900 via-zinc-800 to-zinc-700',
      body: '#E4E4E7',
      accent: '#FF5722',
      glow: 'rgba(255,87,34,0.22)',
    },
    firefox: {
      bg: 'from-orange-50 via-amber-50 to-orange-100',
      body: '#18181B',
      accent: '#FF5722',
      glow: 'rgba(255,87,34,0.18)',
    },
    pulsar: {
      bg: 'from-slate-900 via-zinc-900 to-slate-800',
      body: '#D4D4D8',
      accent: '#0F9D58',
      glow: 'rgba(15,157,88,0.22)',
    },
    rockrider: {
      bg: 'from-emerald-50 via-teal-50 to-emerald-100',
      body: '#0F9D58',
      accent: '#18181B',
      glow: 'rgba(15,157,88,0.16)',
    },
  };

  const variant = vehicle.artworkVariant ?? (vehicle.category === 'cycle' ? 'rockrider' : 'ather');
  const p = palettes[variant];
  const isCycle = vehicle.category === 'cycle';
  const isDarkBg = variant === 'ather' || variant === 'pulsar';

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br ${p.bg} flex items-center justify-center ${className}`}
      role="img"
      aria-label={`${vehicle.model} illustration`}
    >
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(circle at 65% 38%, ${p.glow}, transparent 58%)` }}
      />
      <svg viewBox="0 0 280 180" className="relative w-[84%] h-[84%] drop-shadow-sm" aria-hidden="true">
        {/* Ground shadow */}
        <ellipse
          cx="140"
          cy="148"
          rx="92"
          ry="9"
          fill={isDarkBg ? 'rgba(0,0,0,0.45)' : 'rgba(24,24,27,0.12)'}
        />

        {isCycle ? (
          <>
            {/* Wheels */}
            <circle cx="78" cy="118" r="30" fill="none" stroke={p.accent} strokeWidth="6" />
            <circle cx="78" cy="118" r="5" fill={p.accent} />
            <circle cx="202" cy="118" r="30" fill="none" stroke={p.accent} strokeWidth="6" />
            <circle cx="202" cy="118" r="5" fill={p.accent} />
            {/* Spokes */}
            <line x1="78" y1="88" x2="78" y2="148" stroke={p.accent} strokeWidth="1.5" opacity="0.35" />
            <line x1="48" y1="118" x2="108" y2="118" stroke={p.accent} strokeWidth="1.5" opacity="0.35" />
            <line x1="202" y1="88" x2="202" y2="148" stroke={p.accent} strokeWidth="1.5" opacity="0.35" />
            <line x1="172" y1="118" x2="232" y2="118" stroke={p.accent} strokeWidth="1.5" opacity="0.35" />
            {/* Frame */}
            <path
              d="M78 118 L126 118 L174 74 L112 74 Z M126 118 L108 62 M174 74 L202 118 M174 74 L168 56"
              fill="none"
              stroke={p.body}
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Seat & Handlebar */}
            <rect x="94" y="54" width="28" height="7" rx="3.5" fill={p.accent} />
            <path d="M156 54 L182 54" stroke={p.accent} strokeWidth="7" strokeLinecap="round" />
            {/* Crank */}
            <circle cx="126" cy="118" r="9" fill={p.accent} />
          </>
        ) : (
          <>
            {/* Wheels */}
            <circle cx="80" cy="122" r="24" fill="#18181B" stroke={p.body} strokeWidth="5" />
            <circle cx="80" cy="122" r="9" fill={p.accent} />
            <circle cx="198" cy="122" r="24" fill="#18181B" stroke={p.body} strokeWidth="5" />
            <circle cx="198" cy="122" r="9" fill={p.accent} />
            {/* Body Silhouette */}
            <path
              d="M76 116 C86 86, 118 82, 134 98 L166 98 L184 58 L206 116 Z"
              fill={p.body}
              opacity="0.95"
            />
            <path d="M98 92 L152 92 C158 92 162 98 158 102 L104 102 Z" fill="#18181B" />
            <path d="M174 62 L192 62 L198 100 L182 100 Z" fill={p.accent} />
            {/* Headlight & Handle */}
            <rect x="171" y="50" width="24" height="8" rx="4" fill={p.body} />
            <circle cx="198" cy="64" r="5" fill="#FEF08A" />
            <path d="M168 48 L188 48" stroke={p.accent} strokeWidth="5" strokeLinecap="round" />
          </>
        )}
      </svg>

      <div
        className={`absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium ${
          isDarkBg ? 'text-white/80' : 'text-zinc-700'
        }`}
      >
        <span className="inline-flex items-center gap-1 truncate">
          {vehicle.category === 'ecycle' ? <Zap className="w-3.5 h-3.5" /> : <Bike className="w-3.5 h-3.5" />}
          {vehicle.colorTag}
        </span>
        <span className="font-mono text-[10px] opacity-80">{vehicle.plateSuffix}</span>
      </div>
    </div>
  );
};
