"""
Build worldwide context layers for the atlas region picker:

  public/data/grid/world_submarine_cables.geojson   TeleGeography cable routes
  public/data/admin/world_admin0.geojson            Natural Earth country borders
  public/data/context/world_water_stress.geojson    WRI Aqueduct 4.0 baseline water stress

It also rewrites public/data/context/africa_water_stress.geojson from the
same scores (the old Africa file had none: Aqueduct ships no country table,
so the country score is an area-weighted mean of its sub-basins' bws_score).

Run:
    python scripts/build_world_context.py
"""
import json
import sys
import zipfile
from pathlib import Path

import geopandas as gpd
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_basemap import load, round_coords  # noqa: E402
from prepare_data import (  # noqa: E402
    ADMIN_DIR, AFRICA_ISO3, AQUEDUCT_ZIP_URL, CACHE_DIR, CONTEXT_DIR, GRID_DIR,
    SUBMARINE_CABLES_URL, classify_bws, download,
)
from shapely.geometry import mapping  # noqa: E402

AQ_CSV = "Aqueduct40_waterrisk_download_Y2023M07D05/CVS/Aqueduct40_baseline_annual_y2023m07d05.csv"
PALETTE = {
    "Low": "#38bdf8", "Low-Medium": "#22c55e", "Medium": "#facc15",
    "High": "#f97316", "Extremely High": "#ef4444", "Unknown": "#94a3b8",
}


def write_fc(gdf: gpd.GeoDataFrame, path: Path, keep: list[str], tolerance: float = 0, nd: int = 3):
    gdf = gdf[gdf.geometry.notna() & ~gdf.geometry.is_empty].copy()
    if tolerance:
        gdf["geometry"] = gdf.geometry.simplify(tolerance, preserve_topology=True)
    features = []
    for _, row in gdf.iterrows():
        geom = mapping(row.geometry)
        props = {}
        for k in keep:
            v = row.get(k)
            props[k] = None if v is None or (isinstance(v, float) and v != v) else (
                round(v, 3) if isinstance(v, float) else v)
        features.append({"type": "Feature", "properties": props,
                         "geometry": {"type": geom["type"], "coordinates": round_coords(geom["coordinates"], nd)}})
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"type": "FeatureCollection", "features": features}, separators=(",", ":")))
    print(f"  {path.relative_to(path.parents[3])}: {len(features):,} features, {path.stat().st_size / 1024:,.0f} KB")


def countries() -> gpd.GeoDataFrame:
    ne = load("50m_cultural/ne_50m_admin_0_countries")
    iso3 = ne["ADM0_A3"].where(ne["ISO_A3"] == "-99", ne["ISO_A3"])
    iso2 = ne["ISO_A2_EH"] if "ISO_A2_EH" in ne.columns else ne["ISO_A2"]
    return gpd.GeoDataFrame({
        "name": ne["NAME"], "iso3": iso3, "iso2": iso2.where(iso2 != "-99", None),
        "region": ne["CONTINENT"].replace({"Seven seas (open ocean)": "Africa"}),
        "geometry": ne.geometry,
    }, crs=ne.crs)


def build_cables():
    cache = CACHE_DIR / "submarine_cables.geojson"
    if not download(SUBMARINE_CABLES_URL, cache, expect_json=True):
        print("  cables: download failed, skipped"); return
    gdf = gpd.read_file(cache).to_crs(4326)
    gdf["name"] = gdf["name"].fillna("Submarine cable") if "name" in gdf else "Submarine cable"
    gdf["color"] = "#22d3ee"
    gdf["width"] = 2.5
    gdf["type"] = "submarine_cable"
    write_fc(gdf, GRID_DIR / "world_submarine_cables.geojson", ["name", "color", "width", "type"], 0.01)


def water_scores() -> pd.DataFrame:
    zip_path = CACHE_DIR / "aqueduct_4_0.zip"
    if not download(AQUEDUCT_ZIP_URL, zip_path, timeout=600):
        return pd.DataFrame(columns=["iso3", "bws_score"])
    with zipfile.ZipFile(zip_path) as z, z.open(AQ_CSV) as f:
        df = pd.read_csv(f, usecols=["gid_0", "area_km2", "bws_score"])
    df = df[(df["bws_score"] >= 0) & (df["area_km2"] > 0)]
    df["w"] = df["bws_score"] * df["area_km2"]
    g = df.groupby("gid_0").agg(w=("w", "sum"), a=("area_km2", "sum"))
    out = (g["w"] / g["a"]).rename("bws_score").reset_index().rename(columns={"gid_0": "iso3"})
    print(f"  aqueduct: scores for {len(out)} countries")
    return out


def build_borders_and_water():
    world = countries()
    write_fc(world, ADMIN_DIR / "world_admin0.geojson", ["name", "iso3", "iso2", "region"], 0.02)

    scores = water_scores()
    # Natural Earth codes that Aqueduct (GADM) files under another code.
    world["aq_iso3"] = world["iso3"].replace({"SOL": "SOM", "KOS": "XKO"})
    water = world.merge(scores.rename(columns={"iso3": "aq_iso3"}), on="aq_iso3", how="left")
    water["stress_class"] = water["bws_score"].apply(lambda v: classify_bws(v) if pd.notna(v) else "Unknown")
    water["color"] = water["stress_class"].map(PALETTE)
    water["type"] = "water_stress"
    keep = ["name", "iso3", "region", "bws_score", "stress_class", "color", "type"]
    write_fc(water, CONTEXT_DIR / "world_water_stress.geojson", keep, 0.03)
    write_fc(water[water["iso3"].isin(AFRICA_ISO3)], CONTEXT_DIR / "africa_water_stress.geojson", keep, 0.03)


def main():
    print("[world context] building")
    build_cables()
    build_borders_and_water()


if __name__ == "__main__":
    main()
