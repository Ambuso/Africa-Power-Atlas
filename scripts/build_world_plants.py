"""
Build public/data/plants/world_power_plants.geojson — every plant in the
WRI Global Power Plant Database (~35k), tagged with ISO2 + continent so the
atlas can filter by region.

Run:
    python scripts/build_world_plants.py
"""
import json
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_basemap import load  # Natural Earth loader (cached)  # noqa: E402
from prepare_data import CACHE_DIR, PLANTS_DIR, TECHNOLOGY_COLORS, WRI_URL, download  # noqa: E402

OUT = PLANTS_DIR / "world_power_plants.geojson"

FUEL_MAP = {
    "Solar": "Solar", "Wind": "Wind", "Hydro": "Hydro", "Nuclear": "Nuclear",
    "Gas": "Gas", "Coal": "Coal", "Oil": "Oil", "Petcoke": "Oil",
    "Biomass": "Biomass", "Waste": "Biomass", "Geothermal": "Geothermal",
    "Storage": "Storage", "Wave And Tidal": "Hydro", "Cogeneration": "Gas",
}
RENEWABLES = {"Solar", "Wind", "Hydro", "Geothermal", "Biomass"}
REGION_FIX = {"Seven seas (open ocean)": "Africa"}  # Mauritius, Seychelles, ...
ISO3_FALLBACK = {"GUF": ("GF", "South America", "French Guiana")}
# Natural Earth's -99 ISO_A2 cases.
ISO2_FIX = {"FRA": "FR", "NOR": "NO", "KOS": "XK", "XKX": "XK"}


def main():
    cache = CACHE_DIR / "global_power_plant_database.csv"
    if not download(WRI_URL, cache):
        sys.exit("could not download WRI GPPD")
    df = pd.read_csv(cache, low_memory=False)
    df["capacity_mw"] = pd.to_numeric(df["capacity_mw"], errors="coerce")
    df = df.dropna(subset=["latitude", "longitude", "capacity_mw"])
    df = df[df["capacity_mw"] > 0]

    ne = load("10m_cultural/ne_10m_admin_0_countries")
    lookup = {}
    for _, r in ne.iterrows():
        iso2 = r["ISO_A2_EH"] if "ISO_A2_EH" in ne.columns else r["ISO_A2"]
        cont = REGION_FIX.get(r["CONTINENT"], r["CONTINENT"])
        for key in {r["ADM0_A3"], r.get("ISO_A3"), r.get("ISO_A3_EH")}:
            if isinstance(key, str) and key != "-99":
                lookup.setdefault(key, (iso2, cont, r["NAME"]))

    features, missing = [], set()
    for row in df.itertuples(index=False):
        iso3 = str(row.country).upper()
        iso2, cont, cname = lookup.get(iso3) or ISO3_FALLBACK.get(iso3, (None, None, row.country_long))
        if iso2 in (None, "-99"):
            iso2 = ISO2_FIX.get(iso3)
        if cont is None:
            missing.add(iso3)
            cont = "Other"
        fuel = FUEL_MAP.get(str(row.primary_fuel).title(), "Other")
        year = row.commissioning_year
        owner = row.owner if isinstance(row.owner, str) else None
        props = {
            "name": row.name if isinstance(row.name, str) else "Unknown Plant",
            "country": row.country_long if isinstance(row.country_long, str) else cname,
            "iso3": iso3,
            "iso2": iso2,
            "region": cont,
            "fuel": fuel,
            "capacity_mw": round(float(row.capacity_mw), 1),
            "commissioning_year": None if pd.isna(year) else int(year),
            "owner": owner,
            "renewable": fuel in RENEWABLES,
            "color": TECHNOLOGY_COLORS.get(fuel, "#94a3b8"),
        }
        features.append({
            "type": "Feature",
            "properties": props,
            "geometry": {"type": "Point", "coordinates": [round(row.longitude, 4), round(row.latitude, 4)]},
        })

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"type": "FeatureCollection", "features": features}, separators=(",", ":")))
    by_region = pd.Series([f["properties"]["region"] for f in features]).value_counts()
    print(f"[world plants] {len(features):,} plants → {OUT}  ({OUT.stat().st_size / 1e6:.1f} MB)")
    print(by_region.to_string())
    if missing:
        print("unmatched ISO3:", sorted(missing))


if __name__ == "__main__":
    main()
