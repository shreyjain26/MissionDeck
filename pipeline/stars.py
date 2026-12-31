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

SUN_ID = 0
COLUMNS = ["id", "hr", "proper", "dist", "mag", "ci", "x", "y", "z"]


def load_catalogue(path: Path) -> pd.DataFrame:
    return pd.read_csv(path, usecols=COLUMNS, dtype={"hr": "Int64"})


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


def write_stars(stars: pd.DataFrame, out_dir: Path) -> None:
    """Write stars.bin and stars_meta.json.

    stars.bin holds little-endian 32-bit floats, for N stars:
      3N positions (x, y, z, x, y, z, ...), then N magnitudes, then N colour
      indices.
    """
    values = np.concatenate(
        [
            stars[["x", "y", "z"]].to_numpy().ravel(),
            stars["mag"].to_numpy(),
            stars["ci"].to_numpy(),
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
