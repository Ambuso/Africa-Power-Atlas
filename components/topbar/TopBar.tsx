/* ==================== components/topbar/TopBar.tsx ====================
 * Top bar — the primary discoverability surface.
 *
 * Left:   brand mark + country picker
 * Center: live KPI stats (capacity / plants / visible)
 * Right:  view mode, renewable toggle, bubble size slider
 * ==================================================== */

'use client';

import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown, CircleDot, Flame, Globe2, Grid2X2,
  Leaf, MapPin,
} from 'lucide-react';
import type { ViewMode } from '@/lib/types';
import { AFRICAN_COUNTRIES } from '@/lib/countries';
import { REGIONS, type RegionId } from '@/lib/regions';

/* ─────────── view mode ─────────── */

const VIEW_MODES: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
  { id: 'cluster', label: 'Cluster',  icon: <Grid2X2 size={12} /> },
  { id: 'points',  label: 'Points',   icon: <MapPin size={12} /> },
  { id: 'heatmap', label: 'Heatmap',  icon: <Flame size={12} /> },
];

/* ─────────── props ─────────── */

interface Props {
  region?: RegionId;
  onRegionChange?: (r: RegionId) => void;

  selectedCountries: string[];
  onToggleCountry: (code: string) => void;
  onSelectAllCountries?: () => void;
  onClearCountries?: () => void;

  viewMode: ViewMode;
  onViewModeChange: (m: ViewMode) => void;

  bubbleScale: number;
  onBubbleScaleChange: (v: number) => void;

  renewableOnly: boolean;
  onRenewableOnlyChange: (v: boolean) => void;

  totalGW: string;
  totalPlants: number;
  visiblePlantCount: number;

  loading?: boolean;
}

/* ─────────── component ─────────── */

export default function TopBar({
  region = 'africa',
  onRegionChange,
  selectedCountries,
  onToggleCountry,
  onSelectAllCountries,
  onClearCountries,
  viewMode,
  onViewModeChange,
  bubbleScale,
  onBubbleScaleChange,
  renewableOnly,
  onRenewableOnlyChange,
  totalGW,
  totalPlants,
  visiblePlantCount,
  loading = false,
}: Props) {
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!countryMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setCountryMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setCountryMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', onKey);
    };
  }, [countryMenuOpen]);

  const selectedLabel =
    selectedCountries.length === 0
      ? 'All of Africa'
      : selectedCountries.length === 1
      ? AFRICAN_COUNTRIES.find((c) => c.iso2 === selectedCountries[0])?.name ?? selectedCountries[0]
      : `${selectedCountries.length} countries`;

  const visibleFiltered = AFRICAN_COUNTRIES.filter((c) => {
    if (!countrySearch.trim()) return true;
    const q = countrySearch.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.iso2.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q)
    );
  });

  const regions: Record<string, typeof AFRICAN_COUNTRIES> = {};
  for (const c of visibleFiltered) {
    (regions[c.region] ||= []).push(c);
  }

  return (
    <>
      {loading && <div className="top-progress" />}

      <div className="pointer-events-auto absolute inset-x-0 top-0 z-40 h-14 border-b border-white/8 bg-olive-950/80 px-3 backdrop-blur-xl md:px-5">
        <div className="flex h-full items-center justify-between gap-4">
          {/* ─── LEFT ─── */}
          <div className="flex min-w-0 items-center gap-4">

            {/* Region picker */}
            {onRegionChange && (
              <label className="relative inline-flex items-center">
                <span className="kw-sr-only">Region</span>
                <select
                  aria-label="Region"
                  value={region}
                  onChange={(e) => onRegionChange(e.target.value as RegionId)}
                  className="appearance-none rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-3.5 pr-7 text-xs font-medium text-olive-100 transition hover:border-white/20 hover:bg-white/[0.07] focus:outline-none focus:ring-1 focus:ring-leaf-400/40"
                >
                  {REGIONS.map((r) => (
                    <option key={r.id} value={r.id} className="bg-olive-950 text-olive-100">
                      {r.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={12} className="pointer-events-none absolute right-2.5 text-olive-400" />
              </label>
            )}

            {/* Country picker (African countries) */}
            {region === 'africa' && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-expanded={countryMenuOpen}
                aria-controls="atlas-country-menu"
                aria-label={`Country filter: ${selectedLabel}`}
                onClick={() => setCountryMenuOpen((v) => !v)}
                className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-olive-100 transition hover:border-white/20 hover:bg-white/[0.07]"
              >
                <Globe2 size={13} className="text-leaf-400" />
                <span className="tabular-nums">{selectedLabel}</span>
                <ChevronDown
                  size={12}
                  className={`text-olive-400 transition-transform ${countryMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {countryMenuOpen && (
                <div id="atlas-country-menu" role="group" aria-label="Filter by country" className="panel-surface absolute left-0 top-[calc(100%+8px)] z-50 max-h-[min(70vh,560px)] w-[min(90vw,480px)] overflow-hidden rounded-2xl animate-fade-in-up">
                  <div className="flex items-center justify-between border-b border-white/8 px-4 py-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-olive-300">
                      Filter by country
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onSelectAllCountries?.()}
                        className="text-[11px] font-semibold text-leaf-400 transition hover:text-leaf-300"
                      >
                        All
                      </button>
                      <button
                        onClick={() => onClearCountries?.()}
                        className="text-[11px] font-semibold text-olive-400 transition hover:text-olive-200"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="border-b border-white/5 px-3 py-2">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search country or region…"
                      aria-label="Search countries or regions"
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      className="w-full rounded-lg border border-white/8 bg-white/[0.03] px-3 py-1.5 text-xs text-olive-100 placeholder:text-olive-400 focus:border-leaf-400/40 focus:bg-white/[0.05] focus:outline-none"
                    />
                  </div>

                  <div className="max-h-[calc(70vh-108px)] overflow-y-auto py-2">
                    {Object.entries(regions).length === 0 ? (
                      <p className="px-4 py-6 text-center text-[11px] text-olive-400">
                        No matching countries
                      </p>
                    ) : (
                      Object.entries(regions).map(([region, list]) => (
                        <div key={region} className="px-2 py-1.5">
                          <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-400">
                            {region} Africa
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            {list.map((c) => {
                              const active = selectedCountries.includes(c.iso2);
                              return (
                                <button
                                  key={c.iso2}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => onToggleCountry(c.iso2)}
                                  className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] transition ${
                                    active
                                      ? 'bg-leaf-500/15 text-leaf-200 ring-1 ring-leaf-400/30'
                                      : 'text-olive-300 hover:bg-white/5 hover:text-olive-100'
                                  }`}
                                >
                                  <span className="text-base leading-none">{c.flag}</span>
                                  <span className="flex-1 truncate font-medium">{c.name}</span>
                                  <span className="text-[11px] tabular-nums text-olive-400">{c.iso2}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            )}
          </div>

          {/* ─── CENTER ─── */}
          <div className="hidden items-center gap-5 lg:flex">
            <Stat label="GW reported" value={totalGW} accent="text-leaf-200" />
            <Divider />
            <Stat label="plant records" value={totalPlants.toLocaleString()} accent="text-olive-50" />
            <Divider />
            <Stat label="shown" value={visiblePlantCount.toLocaleString()} accent="text-olive-50" />
          </div>

          {/* ─── RIGHT ─── */}
          <div className="flex items-center gap-2.5">
            {/* View mode segmented */}
            <div className="hidden rounded-full border border-white/10 bg-white/[0.04] p-0.5 sm:inline-flex">
              {VIEW_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={viewMode === m.id}
                  onClick={() => onViewModeChange(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition ${
                    viewMode === m.id
                      ? 'bg-white/12 text-white shadow-sm'
                      : 'text-olive-400 hover:text-olive-200'
                  }`}
                  aria-label={`View as ${m.label}`}
                >
                  {m.icon}
                  <span className="hidden md:inline">{m.label}</span>
                </button>
              ))}
            </div>

            {/* Renewable */}
            <button
              type="button"
              aria-pressed={renewableOnly}
              onClick={() => onRenewableOnlyChange(!renewableOnly)}
              className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition sm:inline-flex ${
                renewableOnly
                  ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                  : 'border-white/10 bg-white/[0.04] text-olive-300 hover:border-white/20 hover:text-olive-100'
              }`}
            >
              <Leaf size={12} />
              Renewables only
            </button>

            {/* Bubble slider */}
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <CircleDot size={12} className="text-olive-300" />
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-olive-400 md:block">
                Marker size
              </span>
              <input
                type="range"
                min={0.3}
                max={3}
                step={0.1}
                value={bubbleScale}
                onChange={(e) => onBubbleScaleChange(parseFloat(e.target.value))}
                className="w-20 md:w-28"
                aria-label="Marker size"
              />
              <span className="w-8 text-right text-[11px] font-semibold tabular-nums text-leaf-300">
                {bubbleScale.toFixed(1)}×
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─────────── sub-components ─────────── */

function Stat({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className={`text-sm font-bold tabular-nums ${accent}`}>{value}</span>
      <span className="text-[11px] uppercase tracking-[0.2em] text-olive-400">{label}</span>
    </div>
  );
}

function Divider() {
  return <span className="h-3 w-px bg-white/10" />;
}

