"""Builds every data file the app needs into data/out/.

Run with: uv run python -m pipeline.build
"""

from pathlib import Path

from pipeline import download
from pipeline.audio import Clip, join_clips, waveform, write_opus
from pipeline.bodies import build_bodies, write_bodies
from pipeline.constellations import (
    build_constellations,
    read_strokes,
    write_constellations,
)
from pipeline.database import write_database
from pipeline.download import fetch
from pipeline.landings import LANDINGS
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

    missions = [build_mission(landing) for landing in LANDINGS]
    write_database(database, routes, SITES, missions)
    for landing, mission in zip(LANDINGS, missions, strict=True):
        clips = [
            Clip(
                fetch(recording.source, raw_dir),
                start=to_seconds(recording.start),
                lasts=recording.lasts,
            )
            for recording in landing.recordings
        ]
        start, end = mission["start"], mission["start"] + mission["duration"]
        sound = join_clips(clips, start, end)
        write_opus(sound, out_dir / "missions" / mission["audio"])
        # Only the website draws the sound, so the API's database doesn't have this.
        write_mission({**mission, "waveform": waveform(sound)}, out_dir)
        print(f"{mission['title']}: {len(mission['utterances'])} lines and audio")


if __name__ == "__main__":
    build()
