"""Step 1.1: turns the HYG catalogue into stars.bin and stars_meta.json.

Positions are in parsecs from the Sun, in HYG's equatorial frame: x points to
the March equinox and z to the north celestial pole.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

FAINTEST_VISIBLE = 6.5  # magnitudes run backwards: lower is brighter
UNKNOWN_DISTANCE = 100_000  # HYG's placeholder, in parsecs
DEFAULT_COLOR_INDEX = 0.3  # plain white, for the few stars with no colour

SUN_RADIUS_KM = 695_700
SUN_COLOR_INDEX = 0.656
SUN_ABSOLUTE_MAGNITUDE = 4.83

SUN_ID = 0
KM_PER_PARSEC = 30_856_775_814_913.67

COLUMNS = ["id", "hip", "hr", "proper", "dist", "mag", "ci", "x", "y", "z"]


def load_catalogue(path: Path) -> pd.DataFrame:
    catalogue = pd.read_csv(
        path, usecols=COLUMNS, dtype={"hip": "Int64", "hr": "Int64"}
    )
    # Only known for stars with planets: see add_hosts in systems.py.
    catalogue["host"] = pd.Series(pd.NA, index=catalogue.index, dtype="object")
    catalogue["known_radius_km"] = np.nan
    return catalogue


def select_stars(catalogue: pd.DataFrame, needed_hr: set[int]) -> pd.DataFrame:
    """Pick the stars for the app, brightest first.

    A star's row number here is its index everywhere else: in stars.bin, in
    stars_meta.json and in constellations.json.
    """
    visible = catalogue["mag"] <= FAINTEST_VISIBLE
    # Famous faint neighbours, such as Proxima Centauri.
    named = catalogue["proper"].notna() & (catalogue["dist"] < UNKNOWN_DISTANCE)
    needed = catalogue["hr"].isin(needed_hr)
    not_sun = catalogue["id"] != SUN_ID  # the Sun is a body, not a star point

    stars = catalogue[(visible | named | needed) & not_sun]
    stars = stars.sort_values(["mag", "id"], ignore_index=True)
    return stars.fillna({"ci": DEFAULT_COLOR_INDEX})


def index_by_hr(stars: pd.DataFrame) -> dict[int, int]:
    """Map each Yale Bright Star ID to its star index.

    A few double stars share one ID. Stars are sorted brightest first, so
    keeping the first one keeps the brighter of the pair.
    """
    with_hr = stars["hr"].dropna().drop_duplicates(keep="first")
    return {int(hr): int(index) for index, hr in with_hr.items()}


def temperature(color_index: pd.Series | float) -> pd.Series | float:
    """Ballesteros' formula: colour index to temperature in kelvin."""
    x = 0.92 * color_index
    return 4600 * (1 / (x + 1.7) + 1 / (x + 0.62))


def color_index_from_temperature(kelvin: float) -> float:
    """The same formula backwards, looked up in a table."""
    color_index = np.linspace(4, -0.4, 2000)  # np.interp wants rising temperatures
    return float(np.interp(kelvin, temperature(color_index), color_index))


def surface_glow(color_index: pd.Series | float) -> pd.Series | float:
    """How much visible light a patch of a star's surface gives off."""
    # Planck's law for green light (550 nm), without the constant factors.
    return 1 / (np.exp(14.388e-3 / (550e-9 * temperature(color_index))) - 1)


def star_radii(stars: pd.DataFrame) -> pd.Series:
    """Each star's radius in km: measured for stars with planets, estimated for the rest.

    Two stars with the same colour glow equally per patch of surface, so the
    one that gives off more light must be bigger. Good to about a factor of 2.
    """
    absolute_magnitude = stars["mag"] - 5 * np.log10(stars["dist"] / 10)
    light = 10 ** (0.4 * (SUN_ABSOLUTE_MAGNITUDE - absolute_magnitude))
    glow = surface_glow(stars["ci"]) / surface_glow(SUN_COLOR_INDEX)
    estimate = SUN_RADIUS_KM * np.sqrt(light / glow)
    return stars["known_radius_km"].fillna(estimate)


def write_stars(stars: pd.DataFrame, out_dir: Path) -> None:
    """Write stars.bin and stars_meta.json.

    stars.bin holds little-endian 32-bit floats, for N stars:
      3N positions (x, y, z, x, y, z, ...), then N magnitudes, then N colour
      indices, then N estimated radii in km.
    """
    values = np.concatenate(
        [
            stars[["x", "y", "z"]].to_numpy().ravel(),
            stars["mag"].to_numpy(),
            stars["ci"].to_numpy(),
            star_radii(stars).to_numpy(),
        ]
    ).astype("<f4")
    if not np.isfinite(values).all():
        raise ValueError("A star has a missing position, magnitude or colour")
    (out_dir / "stars.bin").write_bytes(values.tobytes())

    named = stars["proper"].dropna()
    meta = {
        "count": len(stars),
        "names": [{"index": int(index), "name": name} for index, name in named.items()],
        "hr": [None if pd.isna(hr) else int(hr) for hr in stars["hr"]],
    }
    text = json.dumps(meta, ensure_ascii=False, separators=(",", ":"))
    (out_dir / "stars_meta.json").write_text(text, encoding="utf-8")
