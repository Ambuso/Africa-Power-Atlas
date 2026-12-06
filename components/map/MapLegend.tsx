/* ==================== components/map/MapLegend.tsx ====================
 * Map legend — only shows sections for currently-visible layers.
 * Compact, collapsible, bottom-right.
 *
 * Includes a "Data sources" section so users always know provenance.
 * ==================================================== */

'use client';

import { useState } from 'react';
import { ChevronDown, Database } from 'lucide-react';
import { colorForFuel } from './fuelColors';
import type { LayerVisibility } from '@/lib/types';
import Link from 'next/link';
import { DATA_SOURCES } from '@/lib/dataSources';
import { TRANSITION_KEYS, TRANSITION_DATASETS } from '@/lib/transition';

const VOLTAGE_LEGEND: { label: string; color: string }[] = [
  { label: '735 kV+',    color: '#ef4444' },
  { label: '500–734 kV', color: '#f97316' },
  { label: '345–499 kV', color: '#fbbf24' },
  { label: '230–344 kV', color: '#38bdf8' },
  { label: '100–229 kV', color: '#22c55e' },
  { label: '31–99 kV',   color: '#a78bfa' },
];

const WATER_STRESS_LEGEND: { label: string; color: string }[] = [
  { label: 'Low (<10%)', color: '#38bdf8' },
  { label: 'Low–medium (10–20%)', color: '#22c55e' },
  { label: 'Medium–high (20–40%)', color: '#facc15' },
  { label: 'High (40–80%)', color: '#f97316' },
  { label: 'Extremely high (>80%)', color: '#ef4444' },
];

const FUEL_ORDER: string[] = [
  'Solar', 'Wind', 'Hydro', 'Geothermal', 'Biomass',
  'Gas', 'Coal', 'Oil', 'Nuclear', 'Storage',
];

/* ─────────── data sources ─────────── */

interface Props {
  visibility: LayerVisibility;
}

export default function MapLegend({ visibility }: Props) {
  const [open, setOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const anyVisible = TRANSITION_KEYS.some((key) => visibility[key]) ||
    visibility.plants ||
    visibility.transmission ||
    visibility.submarineCables ||
    visibility.dataCenters ||
    visibility.substations ||
    visibility.plannedUpgrades ||
    visibility.waterStress;

  if (!anyVisible) return null;

  return (
    <div className="pointer-events-auto absolute bottom-9 right-3 z-30 flex w-[min(232px,calc(100vw-72px))] flex-col gap-2 md:right-4">
      {/* ─── Main legend ─── */}
      <div className="panel-surface overflow-hidden rounded-2xl">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 transition hover:bg-white/[0.03]"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-300">
            Legend
          </span>
          <ChevronDown
            size={12}
            className={`text-olive-400 transition-transform ${open ? '' : '-rotate-90'}`}
          />
        </button>

        {open && (
          <div className="space-y-3.5 border-t border-white/8 px-3.5 py-3">
            {TRANSITION_KEYS.some((key) => visibility[key]) && <section><div className="mb-2 text-[11px] uppercase tracking-wider text-olive-400">Energy transition</div>{TRANSITION_KEYS.filter((key) => visibility[key]).map((key) => <div key={key} className="mb-1 flex items-center gap-2 text-[11px] text-olive-200"><span className="h-2 w-2 rounded-full" style={{ background: TRANSITION_DATASETS[key].color }} />{TRANSITION_DATASETS[key].label}</div>)}<p className="mt-2 text-[11px] leading-relaxed text-olive-400">Dots use source coordinates. Shaded countries summarise unlocated projects; they are not facility locations. Marker size does not compare unlike capacity units.</p><Link href="/datasets" className="mt-2 block text-[11px] text-leaf-300">Dataset releases & coverage ↗</Link></section>}
            {visibility.plants && (
              <section>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-400">
                  Power plants
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                  {FUEL_ORDER.map((fuel) => {
                    const color = colorForFuel(fuel);
                    return (
                      <div key={fuel} className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 flex-shrink-0 rounded-full"
                          style={{ background: color, boxShadow: `0 0 6px ${color}88` }}
                        />
                        <span className="text-[11px] text-olive-300">{fuel}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {visibility.transmission && (
              <section>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-400">
                  Transmission
                </div>
                <div className="space-y-1">
                  {VOLTAGE_LEGEND.map((v) => (
                    <div key={v.label} className="flex items-center gap-2">
                      <span
                        className="h-[2px] w-6 flex-shrink-0 rounded-full"
                        style={{ background: v.color }}
                      />
                      <span className="text-[11px] text-olive-300">{v.label}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {visibility.submarineCables && (
              <section>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-400">
                  Submarine cables
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-[2px] w-6 flex-shrink-0"
                    style={{
                      background: 'repeating-linear-gradient(90deg, #22d3ee 0 6px, transparent 6px 10px)',
                    }}
                  />
                  <span className="text-[11px] text-olive-300">Fiber-optic</span>
                </div>
              </section>
            )}

            {visibility.waterStress && (
              <section>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-400">
                  Water stress
                </div>
                <div className="space-y-1">
                  {WATER_STRESS_LEGEND.map((w) => (
                    <div key={w.label} className="flex items-center gap-2">
                      <span className="h-2.5 w-4 flex-shrink-0 rounded-sm" style={{ background: w.color, opacity: 0.8 }} />
                      <span className="text-[11px] text-olive-300">{w.label}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-olive-400">
                  WRI Aqueduct 4.0 baseline, area-weighted country average.
                </p>
              </section>
            )}

            {visibility.dataCenters && (
              <section>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-400">
                  Data centers
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 flex-shrink-0 rounded-full border"
                    style={{
                      background: '#67e8f9',
                      borderColor: '#0891b2',
                      boxShadow: '0 0 8px rgba(103,232,249,0.6)',
                    }}
                  />
                  <span className="text-[11px] text-olive-300">Facility</span>
                </div>
              </section>
            )}

            {TRANSITION_KEYS.some((key) => visibility[key]) && <section><div className="mb-2 text-[11px] uppercase tracking-wider text-olive-400">Energy transition</div>{TRANSITION_KEYS.filter((key) => visibility[key]).map((key) => <div key={key} className="mb-1 flex items-center gap-2 text-[11px] text-olive-200"><span className="h-2 w-2 rounded-full" style={{ background: TRANSITION_DATASETS[key].color }} />{TRANSITION_DATASETS[key].label}</div>)}<p className="mt-2 text-[11px] leading-relaxed text-olive-400">Dots use source coordinates. Shaded countries summarise unlocated projects; they are not facility locations. Marker size does not compare unlike capacity units.</p><Link href="/datasets" className="mt-2 block text-[11px] text-leaf-300">Dataset releases & coverage ↗</Link></section>}
            {visibility.plants && (
              <section>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-400">
                  Size = capacity
                </div>
                <div className="flex items-end gap-2">
                  <SizeDot size={4}  label="100" />
                  <SizeDot size={7}  label="500" />
                  <SizeDot size={10} label="1 GW" />
                  <SizeDot size={14} label="5 GW" />
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* ─── Data sources (separate panel) ─── */}
      <div className="panel-surface overflow-hidden rounded-2xl">
        <button
          onClick={() => setSourcesOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 transition hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-2">
            <Database size={10} className="text-leaf-400/80" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-olive-300">
              Data sources
            </span>
          </div>
          <ChevronDown
            size={12}
            className={`text-olive-400 transition-transform ${sourcesOpen ? '' : '-rotate-90'}`}
          />
        </button>

        {sourcesOpen && (
          <div className="max-h-[55vh] overflow-y-auto border-t border-white/8 px-3.5 py-3 space-y-2">
            {DATA_SOURCES.map((src) => (
              <a
                key={src.label}
                href={src.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-lg px-2 py-1.5 -mx-2 transition hover:bg-white/[0.04]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-olive-200 group-hover:text-leaf-300">
                    {src.label}
                  </span>
                  <span className="text-[11px] text-olive-400 group-hover:text-olive-300">↗</span>
                </div>
                <div className="mt-0.5 text-[11px] leading-snug text-olive-400 group-hover:text-olive-300">
                  {src.detail}
                </div>
              </a>
            ))}

            <div className="mt-2 border-t border-white/5 pt-2 text-[11px] leading-relaxed text-olive-400">
              Data compiled from open sources. Values are indicative and may
              not reflect the most recent project updates.
              <Link href="/sources" className="mt-2 block text-leaf-300 hover:underline">Read all source notes and limitations ↗</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SizeDot({ size, label }: { size: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className="rounded-full border border-white/30"
        style={{
          width: `${size * 2}px`,
          height: `${size * 2}px`,
          background: 'rgba(34,211,238,0.4)',
          boxShadow: '0 0 8px rgba(34,211,238,0.3)',
        }}
      />
      <span className="text-[11px] tabular-nums text-olive-400">{label}</span>
    </div>
  );
}

