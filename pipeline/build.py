"""Builds every data file the app needs into data/out/.

Run with: uv run python -m pipeline.build
"""

from pathlib import Path

from pipeline.constellations import (
    build_constellations,
    read_strokes,
    write_constellations,
)
from pipeline.download import CONSTELLATION_LINES, HYG, fetch
from pipeline.stars import load_catalogue, select_stars, write_stars

DATA_DIR = Path(__file__).parents[1] / "data"
RAW_DIR = DATA_DIR / "raw"
OUT_DIR = DATA_DIR / "out"


def build(raw_dir: Path = RAW_DIR, out_dir: Path = OUT_DIR) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)

    strokes = read_strokes(fetch(CONSTELLATION_LINES, raw_dir))
    needed_hr = {hr for stroke in strokes for hr in stroke.hr}
    stars = select_stars(load_catalogue(fetch(HYG, raw_dir)), needed_hr)
    write_stars(stars, out_dir)
    print(f"Stars: {len(stars)}")

    constellations = build_constellations(strokes, stars)
    write_constellations(constellations, out_dir)
    print(f"Constellations: {len(constellations)}")


if __name__ == "__main__":
    build()
