'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { isTransitionDataset } from '@/lib/transition';

import { SiteHeader } from '@/components/marketing/SiteHeader';
import LayerPanel from '@/components/sidebar/LayerPanel';
import TopBar from '@/components/topbar/TopBar';
import MapLegend from '@/components/map/MapLegend';
import StatsPanel from '@/components/panels/StatsPanel';
import LoadingScreen from '@/components/map/LoadingScreen';
import { loadAndPreparePowerGridData, loadWorldLayers, summarizePlants, type WorldLayers } from '@/components/map/dataPrep';
import { DEFAULT_REGION, REGIONS, featureInRegion, regionById, type RegionId } from '@/lib/regions';
import { ALL_AFRICAN_ISO2, featureMatchesCountries, resolveIso2 } from '@/lib/countries';
import type {
  MapDataBundle,
  PlantBundle,
  LayerVisibility,
  MapThemeKey,
  ViewMode,
} from '@/lib/types';

// Map is dynamic (client-only, MapLibre requires window)
const MapCanvas = dynamic(() => import('@/components/map/MapCanvas'), {
  ssr: false,
  loading: () => null,
});

export default function AtlasPage() {
  /* ─── data ─── */
  const [data, setData] = useState<Partial<MapDataBundle> | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [initialFiltersReady, setInitialFiltersReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  /* ─── loading flow state ─── */
  // dataLoaded    → GeoJSON fetch completed
  // mapReady      → MapCanvas has installed layers + pushed data + first paint happened
  // loaderGone    → fade-out animation completed → we can unmount LoadingScreen
  const [mapReady, setMapReady] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);

  /* ─── UI state ─── */
  const [theme, setTheme] = useState<MapThemeKey>('dark');
  const [viewMode, setViewMode] = useState<ViewMode>('points');
  const [bubbleScale, setBubbleScale] = useState(1.0);

  const [focusRecord, setFocusRecord] = useState<string | undefined>();
  const [transitionStatus, setTransitionStatus] = useState('all');
  const [visibleLayers, setVisibleLayers] = useState<LayerVisibility>({
    hydrogen: false, carbonCapture: false, geothermal: false, emissions: false,
    plants: true,
    dataCenters: true,
    transmission: true,
    substations: false,
    submarineCables: true,
    plannedUpgrades: false,
    waterStress: false,
    admin0: true,
    admin1: false,
    admin2: false,
    placeLabels: true,
  });

  const [renewableOnly, setRenewableOnly] = useState(false);
  const [selectedFuels, setSelectedFuels] = useState<string[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [region, setRegion] = useState<RegionId>(DEFAULT_REGION);
  const [worldLayers, setWorldLayers] = useState<WorldLayers | null>(null);
  const [worldLoading, setWorldLoading] = useState(false);

  /* ─── effects ─── */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const regionParam = params.get('region');
    if (regionParam && REGIONS.some((r) => r.id === regionParam)) setRegion(regionParam as RegionId);
    const dataset = params.get('dataset');
    if (isTransitionDataset(dataset)) setVisibleLayers((current) => ({ ...current, plants: false, dataCenters: false, submarineCables: false, transmission: false, [dataset]: true }));
    const iso2 = resolveIso2(params.get('country'));
    if (iso2) setSelectedCountries([iso2]);
    setFocusRecord(params.get('record') || undefined);
    setTransitionStatus(params.get('status') || 'all');
    setInitialFiltersReady(true);
  }, []);


  const load = useCallback(() => setRetryKey((key) => key + 1), []);

  useEffect(() => {
    if (!initialFiltersReady) return;
    let cancelled = false;
    setLoadError(null);
    void loadAndPreparePowerGridData({
      visibleLayers,
      onLayerLoaded: (layer) => {
        if (cancelled) return;
        setData((current) => ({ ...current, ...layer }));
        // Let people use the map while larger supporting layers load.
        if (layer.plants) setLoading(false);
      },
    }).catch((error: unknown) => {
      if (!cancelled) {
        setLoadError(error instanceof Error ? error.message : 'Unable to load map data.');
      }
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [visibleLayers, retryKey, initialFiltersReady]);

  /* Safety net: if something gets stuck, still reveal the map after 8s */
  useEffect(() => {
    const t = setTimeout(() => setMapReady(true), 8000);
    return () => clearTimeout(t);
  }, []);

  /* ─── handlers ─── */

  const handleVisibilityChange = useCallback((key: keyof LayerVisibility) => {
    setVisibleLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleToggleFuel = useCallback((fuel: string) => {
    setSelectedFuels((prev) =>
      prev.includes(fuel) ? prev.filter((f) => f !== fuel) : [...prev, fuel],
    );
  }, []);

  const handleResetFuelFilter = useCallback(() => {
    setSelectedFuels([]);
    setRenewableOnly(false);
  }, []);

  const handleToggleCountry = useCallback((raw: string) => {
    const iso2 = resolveIso2(raw) ?? raw;
    setSelectedCountries((prev) =>
      prev.includes(iso2) ? prev.filter((c) => c !== iso2) : [...prev, iso2],
    );
  }, []);

  const handleSelectAllCountries = useCallback(
    () => setSelectedCountries([...ALL_AFRICAN_ISO2]),
    [],
  );
  const handleClearCountries = useCallback(() => setSelectedCountries([]), []);

  const handleMapReady = useCallback(() => {
    setMapReady(true);
  }, []);

  const handleLoaderFadeComplete = useCallback(() => {
    setLoaderGone(true);
  }, []);

  const handleRegionChange = useCallback((next: RegionId) => {
    setRegion(next);
    // The country picker is Africa-only; drop country filters when leaving Africa.
    if (next !== 'africa') setSelectedCountries([]);
    try {
      const url = new URL(window.location.href);
      if (next === DEFAULT_REGION) url.searchParams.delete('region');
      else url.searchParams.set('region', next);
      window.history.replaceState(null, '', url);
    } catch { /* ignore */ }
  }, []);

  // The worldwide plants file is only fetched once someone leaves Africa.
  useEffect(() => {
    if (region === 'africa' || worldLayers || worldLoading) return;
    setWorldLoading(true);
    loadWorldLayers()
      .then(setWorldLayers)
      .catch((error: unknown) => {
        setLoadError(error instanceof Error ? error.message : 'Unable to load world power plants.');
      })
      .finally(() => setWorldLoading(false));
  }, [region, worldLayers, worldLoading]);

  /* ─── derived ─── */

  /** Plants (and their stats) restricted to the selected region. */
  const regionData = useMemo<Partial<MapDataBundle> | null>(() => {
    // Outside Africa, swap in the worldwide plants, cables, borders and water stress.
    const world = region !== 'africa' ? worldLayers : null;
    const base = world ? { ...data, ...world } : data;
    const bundle = base?.plants;
    if (!base || !bundle) return base;
    const features = region === 'world'
      ? bundle.plants.features
      : bundle.plants.features.filter((f) => featureInRegion(f.properties as any, region));
    return {
      ...base,
      plants: {
        ...summarizePlants(features),
        plants: { ...bundle.plants, features },
      },
    };
  }, [data, region, worldLayers]);

  const visiblePlantCount = useMemo(() => {
    if (!visibleLayers.plants) return 0;
    const plants = regionData?.plants?.plants?.features ?? [];
    return plants.filter((f) => {
      const renewable = f.properties?.renewable === true;
      const fuel = f.properties?.fuel;
      if (renewableOnly && !renewable) return false;
      if (selectedFuels.length && !selectedFuels.includes(String(fuel))) return false;
      if (!featureMatchesCountries(f.properties as any, selectedCountries)) return false;
      return true;
    }).length;
  }, [regionData, renewableOnly, selectedFuels, selectedCountries, visibleLayers.plants]);

  const totalGW = regionData?.plants?.totalGW ?? '0.0';
  const totalPlants = regionData?.plants?.totalPlants ?? 0;

  /* Loading is "truly ready" when BOTH data has arrived AND map has had
   * its first paint. This keeps the loader on screen through the most
   * expensive step (GeoJSON parsing + first GPU paint of thousands of points)
   * so the user never sees a half-rendered globe.
   */
  const readyForFadeOut = !loading && mapReady;

  return (
    <div className="mk-atlas flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--mk-bg)] text-white">
    <SiteHeader variant="app" />
    <main id="main" className="relative min-h-0 flex-1 overflow-hidden">
      <h1 className="kw-sr-only">MapKwetu infrastructure atlas</h1>
      {/* Map always mounts immediately so it can start fetching tiles
          behind the loading screen */}
      <MapCanvas
        theme={theme}
        visibleLayers={visibleLayers}
        viewMode={viewMode}
        data={regionData}
        regionBounds={regionById(region).bounds}
        selectedFuels={selectedFuels}
        renewableOnly={renewableOnly}
        selectedCountries={selectedCountries}
        bubbleScale={bubbleScale}
        onMapReady={handleMapReady}
        focusRecord={focusRecord}
        transitionStatus={transitionStatus}
      />

      {/* Loading screen — fades out when readyForFadeOut, then unmounts */}
      {!loaderGone && (
        <LoadingScreen
          ready={readyForFadeOut}
          onFadeComplete={handleLoaderFadeComplete}
        />
      )}

      <TopBar
        region={region}
        onRegionChange={handleRegionChange}
        selectedCountries={selectedCountries}
        onToggleCountry={handleToggleCountry}
        onSelectAllCountries={handleSelectAllCountries}
        onClearCountries={handleClearCountries}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        bubbleScale={bubbleScale}
        onBubbleScaleChange={setBubbleScale}
        renewableOnly={renewableOnly}
        onRenewableOnlyChange={setRenewableOnly}
        totalGW={totalGW}
        totalPlants={totalPlants}
        visiblePlantCount={visiblePlantCount}
        loading={loading || worldLoading}
      />

      <LayerPanel
        theme={theme}
        transitionStatus={transitionStatus}
        onTransitionStatusChange={setTransitionStatus}
        onThemeChange={setTheme}
        visibility={visibleLayers}
        onVisibilityChange={handleVisibilityChange}
        techStats={regionData?.plants?.techStats ?? []}
        renewableOnly={renewableOnly}
        onRenewableOnlyChange={setRenewableOnly}
        selectedFuels={selectedFuels}
        onToggleFuel={handleToggleFuel}
        onResetFuelFilter={handleResetFuelFilter}
        totalPlants={totalPlants}
        totalGW={totalGW}
        visiblePlantCount={visiblePlantCount}
      />

      <StatsPanel
        countryStats={regionData?.plants?.countryStats ?? []}
        techStats={regionData?.plants?.techStats ?? []}
        totalGW={totalGW}
        selectedCountries={selectedCountries}
        onCountryClick={handleToggleCountry}
      />

      <MapLegend visibility={visibleLayers} />

      {loadError && (
        <div className="absolute bottom-6 left-1/2 z-50 w-[min(92vw,520px)] -translate-x-1/2 rounded-[22px] border border-red-500/25 bg-olive-950/95 p-5 shadow-2xl backdrop-blur-xl animate-fade-in-up">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/10 text-red-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-red-300">Data load failed</div>
              <div className="text-xs text-olive-300">
                Some layers could not load. Available layers remain visible.
              </div>
            </div>
          </div>
          <p className="mb-4 text-sm leading-6 text-olive-200">{loadError}</p>
          <button
            onClick={load}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      )}
    </main>
    </div>
  );
}
