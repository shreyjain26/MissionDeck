"""Builds every data file the app needs into data/out/.

Run with: uv run python -m pipeline.build
"""

from pathlib import Path

from pipeline import download
from pipeline.audio import Clip, join_clips, write_opus
from pipeline.bodies import build_bodies, write_bodies
from pipeline.constellations import (
    build_constellations,
    read_strokes,
    write_constellations,
)
from pipeline.download import fetch
from pipeline.routes import build_routes, write_routes
from pipeline.sites import SITES, write_sites
from pipeline.stars import load_catalogue, select_stars, write_stars
from pipeline.textures import write_textures
from pipeline.transcript import build_mission, to_seconds, write_mission

DATA_DIR = Path(__file__).parents[1] / "data"
RAW_DIR = DATA_DIR / "raw"
OUT_DIR = DATA_DIR / "out"


def build(raw_dir: Path = RAW_DIR, out_dir: Path = OUT_DIR) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)

    strokes = read_strokes(fetch(download.CONSTELLATION_LINES, raw_dir))
    needed_hr = {hr for stroke in strokes for hr in stroke.hr}
    catalogue = load_catalogue(fetch(download.HYG, raw_dir))
    stars = select_stars(catalogue, needed_hr)
    write_stars(stars, out_dir)
    print(f"Stars: {len(stars)}")

    constellations = build_constellations(strokes, stars)
    write_constellations(constellations, out_dir)
    print(f"Constellations: {len(constellations)}")

    bodies = build_bodies(fetch(download.EPHEMERIS, raw_dir))
    write_bodies(bodies, out_dir)
    write_sites(out_dir)
    write_routes(build_routes(bodies, SITES, stars), out_dir)
    print("Bodies, landing sites and routes: done")

    write_textures("earth", fetch(download.EARTH_MAP, raw_dir), out_dir)
    write_textures("moon", fetch(download.MOON_MAP, raw_dir), out_dir)
    write_textures("mars", fetch(download.MARS_MAP, raw_dir), out_dir)
    print("Textures: done")

    mission = build_mission()
    write_mission(mission, out_dir)
    clips = [
        Clip(
            fetch(download.APOLLO_11_AUDIO_1, raw_dir),
            start=to_seconds("102:11:33"),
            lasts=1180,
        ),
        # This tape runs 0.3% fast: 989 seconds of tape cover 992 of mission.
        Clip(
            fetch(download.APOLLO_11_AUDIO_2, raw_dir),
            start=to_seconds("102:31:14"),
            lasts=992,
        ),
    ]
    start, end = mission["start"], mission["start"] + mission["duration"]
    write_opus(join_clips(clips, start, end), out_dir / "missions" / mission["audio"])
    print(f"Apollo 11 landing: {len(mission['utterances'])} lines and audio")


if __name__ == "__main__":
    build()
