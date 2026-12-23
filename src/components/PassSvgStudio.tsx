import React, { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { ArrowDown, ArrowUp, Download, Eye, EyeOff, Palette } from 'lucide-react';
import type { SvgLayerItem } from '../types';

interface PassSvgStudioProps {
  defaultName: string;
  defaultBranch: string;
}

const INITIAL_LAYERS: SvgLayerItem[] = [
  { id: 'bg', label: 'Background card', visible: true },
  { id: 'stripes', label: 'Speed stripes', visible: true },
  { id: 'badge', label: 'Verified emblem', visible: true },
  { id: 'copy', label: 'Student text', visible: true },
];

export const PassSvgStudio: React.FC<PassSvgStudioProps> = ({ defaultName, defaultBranch }) => {
  const [layers, setLayers] = useState<SvgLayerItem[]>(INITIAL_LAYERS);
  const [studentName, setStudentName] = useState(defaultName);
  const [passTag, setPassTag] = useState(defaultBranch);
  const [primaryColor, setPrimaryColor] = useState('#FF5722');
  const [accentColor, setAccentColor] = useState('#0F9D58');

  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const rawSvg = useMemo(() => {
    const snippets: Record<string, string> = {
      bg: `<g id="layer-bg">
        <rect x="10" y="10" width="380" height="200" rx="22" fill="#141817" />
        <rect x="12" y="12" width="376" height="196" rx="20" fill="none" stroke="${primaryColor}" stroke-width="2" stroke-opacity="0.55" />
      </g>`,
      stripes: `<g id="layer-stripes">
        <path d="M250 10 L390 10 L390 95 Z" fill="${primaryColor}" opacity="0.9" />
        <path d="M290 210 L390 115 L390 210 Z" fill="${accentColor}" opacity="0.85" />
      </g>`,
      badge: `<g id="layer-badge">
        <circle cx="58" cy="64" r="24" fill="${accentColor}" />
        <path d="M47 64 L55 72 L70 55" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      </g>`,
      copy: `<g id="layer-copy">
        <text x="98" y="60" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="18" font-weight="800">CampusRide Pass</text>
        <text x="98" y="80" fill="#D4D4D8" font-family="DM Sans, sans-serif" font-size="12" font-weight="600">By Students · For Students</text>
        <text x="34" y="148" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="22" font-weight="700">${escapeXml(studentName || 'Student Rider')}</text>
        <text x="34" y="176" fill="${primaryColor}" font-family="JetBrains Mono, monospace" font-size="13" font-weight="600">${escapeXml(passTag || 'Verified Campus ID')}</text>
      </g>`,
    };

    const ordered = layers
      .filter((l) => l.visible)
      .map((l) => snippets[l.id] ?? '')
      .join('\n');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" width="400" height="220">${ordered}</svg>`;
  }, [layers, studentName, passTag, primaryColor, accentColor]);

  const sanitizedSvg = useMemo(
    () => DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } }),
    [rawSvg]
  );

  const toggleLayer = (id: string) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));
  };

  const moveLayer = (index: number, delta: -1 | 1) => {
    const next = index + delta;
    if (next < 0 || next >= layers.length) return;
    setLayers((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  const downloadSvg = () => {
    const blob = new Blob([sanitizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campusride-student-pass.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div
        className="w-full overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900/60 p-2 [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
        dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
      />

      <div className="grid grid-cols-2 gap-2.5">
        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-300 space-y-1">
          <span>Display name</span>
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
          />
        </label>
        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-300 space-y-1">
          <span>Branch / decal line</span>
          <input
            type="text"
            value={passTag}
            onChange={(e) => setPassTag(e.target.value)}
            className="w-full h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
          />
        </label>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <Palette className="w-3.5 h-3.5" />
            Primary
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              aria-label="Primary pass color"
              className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            Accent
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              aria-label="Accent pass color"
              className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={downloadSvg}
          className="h-9 px-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export .svg
        </button>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
          Layers (bottom to top)
        </p>
        {layers.map((layer, index) => (
          <div
            key={layer.id}
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800/70 text-xs"
          >
            <button
              type="button"
              onClick={() => toggleLayer(layer.id)}
              aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.label}`}
              className="inline-flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-100"
            >
              {layer.visible ? (
                <Eye className="w-3.5 h-3.5 text-[#0F9D58]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
              )}
              {layer.label}
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => moveLayer(index, -1)}
                disabled={index === 0}
                aria-label={`Move ${layer.label} down`}
                className="p-1 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => moveLayer(index, 1)}
                disabled={index === layers.length - 1}
                aria-label={`Move ${layer.label} up`}
                className="p-1 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
