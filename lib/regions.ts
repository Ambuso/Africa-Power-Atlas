/* ==================== lib/regions.ts ====================
 * World regions the atlas can focus on. `continent` values match the
 * `region` property written by scripts/build_world_plants.py
 * (Natural Earth CONTINENT names).
 * ======================================================== */

export type RegionId =
  | 'world'
  | 'africa'
  | 'europe'
  | 'asia'
  | 'north-america'
  | 'south-america'
  | 'oceania';

export interface RegionDef {
  id: RegionId;
  label: string;
  /** Natural Earth continent name; null = everything. */
  continent: string | null;
  /** [west, south, east, north] */
  bounds: [number, number, number, number];
}

export const REGIONS: RegionDef[] = [
  { id: 'world', label: 'World', continent: null, bounds: [-170, -50, 179, 72] },
  { id: 'africa', label: 'Africa', continent: 'Africa', bounds: [-26, -36, 58, 38] },
  { id: 'europe', label: 'Europe', continent: 'Europe', bounds: [-25, 34, 45, 71] },
  { id: 'asia', label: 'Asia', continent: 'Asia', bounds: [25, -11, 150, 56] },
  { id: 'north-america', label: 'North America', continent: 'North America', bounds: [-168, 7, -52, 72] },
  { id: 'south-america', label: 'South America', continent: 'South America', bounds: [-82, -56, -34, 13] },
  { id: 'oceania', label: 'Oceania', continent: 'Oceania', bounds: [110, -48, 180, 2] },
];

export const DEFAULT_REGION: RegionId = 'africa';

export function regionById(id: RegionId): RegionDef {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[1]!;
}

/** Does a plant (or any feature with a `region` prop) belong to the region? */
export function featureInRegion(
  props: Record<string, unknown> | null | undefined,
  region: RegionId,
): boolean {
  const def = regionById(region);
  if (!def.continent) return true;
  const r = props?.region;
  // Features without a region tag come from the Africa-only dataset.
  if (r == null) return def.continent === 'Africa';
  return r === def.continent;
}
