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
from pipeline.database import write_database
from pipeline.download import fetch
from pipeline.routes import build_routes, write_routes
from pipeline.sites import SITES, write_sites
from pipeline.stars import load_catalogue, select_stars, write_stars
from pipeline.systems import (
    add_hosts,
    build_systems,
    load_exoplanets,
    write_systems,
)
from pipeline.textures import write_saturn_rings, write_textures, write_uranus_rings
from pipeline.transcript import build_mission, to_seconds, write_mission

DATA_DIR = Path(__file__).parents[1] / "data"
RAW_DIR = DATA_DIR / "raw"
OUT_DIR = DATA_DIR / "out"
DATABASE = (
    DATA_DIR / "api" / "missiondeck.db"
)  # not in out/: the website doesn't need it

PLANET_MAPS = {
    "mercury": download.MERCURY_MAP,
    "venus": download.VENUS_MAP,
    "earth": download.EARTH_MAP,
    "moon": download.MOON_MAP,
    "mars": download.MARS_MAP,
    "jupiter": download.JUPITER_MAP,
    "saturn": download.SATURN_MAP,
    "uranus": download.URANUS_MAP,
    "neptune": download.NEPTUNE_MAP,
}


def build(
    raw_dir: Path = RAW_DIR, out_dir: Path = OUT_DIR, database: Path = DATABASE
) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)

    strokes = read_strokes(fetch(download.CONSTELLATION_LINES, raw_dir))
    needed_hr = {hr for stroke in strokes for hr in stroke.hr}
    exoplanets = load_exoplanets()
    catalogue = add_hosts(load_catalogue(fetch(download.HYG, raw_dir)), exoplanets)
    stars = select_stars(catalogue, needed_hr)
    write_stars(stars, out_dir)
    print(f"Stars: {len(stars)}")

    constellations = build_constellations(strokes, stars)
    write_constellations(constellations, out_dir)
    print(f"Constellations: {len(constellations)}")

    bodies = build_bodies(fetch(download.EPHEMERIS, raw_dir))
    write_bodies(bodies, out_dir)
    write_sites(out_dir)
    systems = build_systems(stars, exoplanets)
    write_systems(systems, out_dir)
    routes = build_routes(bodies, SITES, stars, systems)
    write_routes(routes, out_dir)
    print(f"Bodies, landing sites, {len(systems)} star systems and routes: done")

    for body, source in PLANET_MAPS.items():
        write_textures(body, fetch(source, raw_dir), out_dir)
    write_saturn_rings(fetch(download.SATURN_RINGS, raw_dir), out_dir)
    write_uranus_rings(out_dir)
    print("Textures: done")

    mission = build_mission()
    write_mission(mission, out_dir)
    write_database(database, routes, SITES, [mission])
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
