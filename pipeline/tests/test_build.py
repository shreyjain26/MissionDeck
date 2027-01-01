"""Checks the real output files against facts about the sky.

The first run downloads the sources (about 155 MB) into data/raw/.
"""

import json
from itertools import pairwise
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from pipeline.audio import BARS, SAMPLE_RATE, read_audio
from pipeline.build import build
from pipeline.landings import LANDINGS, Landing


class Sky:
    """The output files, read the way the browser will read them."""

    def __init__(self, folder: Path) -> None:
        meta = json.loads((folder / "stars_meta.json").read_text(encoding="utf-8"))
        text = (folder / "constellations.json").read_text(encoding="utf-8")
        values = np.fromfile(folder / "stars.bin", dtype="<f4")

        self.count = meta["count"]
        assert len(values) == 6 * self.count
        self.positions = values[: 3 * self.count].reshape(-1, 3)
        self.magnitudes = values[3 * self.count : 4 * self.count]
        self.radii = values[5 * self.count :]
        self.index = {star["name"]: star["index"] for star in meta["names"]}
        self.constellations = {item["id"]: item for item in json.loads(text)}

    def direction(self, name: str) -> np.ndarray:
        position = self.positions[self.index[name]]
        return position / np.linalg.norm(position)

    def angle(self, a: str, b: str) -> float:
        cosine = float(self.direction(a) @ self.direction(b))
        return float(np.degrees(np.arccos(cosine)))


class Globe:
    """One body from bodies.json, with its map's latitude and longitude."""

    def __init__(self, body: dict) -> None:
        self.position = np.array(body["position_km"])
        self.north = np.array(body["pole"])
        self.prime = np.array(body["prime_meridian"])
        self.east = np.cross(self.north, self.prime)

    def up(self, lat: float, lon: float) -> np.ndarray:
        """The direction straight up from a place on the surface."""
        lat, lon = np.radians([lat, lon])
        equator = np.cos(lon) * self.prime + np.sin(lon) * self.east
        return np.cos(lat) * equator + np.sin(lat) * self.north

    def height_of(self, target: np.ndarray, lat: float, lon: float) -> float:
        """How many degrees above the horizon the target is, seen from a place."""
        direction = target - self.position
        sine = direction @ self.up(lat, lon) / np.linalg.norm(direction)
        return float(np.degrees(np.arcsin(sine)))


@pytest.fixture(scope="module")
def folder(tmp_path_factory: pytest.TempPathFactory) -> Path:
    folder = tmp_path_factory.mktemp("out")
    build(out_dir=folder, database=folder / "missiondeck.db")
    return folder


@pytest.fixture(scope="module")
def sky(folder: Path) -> Sky:
    return Sky(folder)


@pytest.fixture(scope="module")
def globes(folder: Path) -> dict[str, Globe]:
    data = json.loads((folder / "bodies.json").read_text(encoding="utf-8"))
    return {body["id"]: Globe(body) for body in data["bodies"]}


@pytest.fixture(scope="module")
def tranquility(folder: Path) -> tuple[float, float]:
    sites = json.loads((folder / "sites.json").read_text(encoding="utf-8"))
    [site] = [site for site in sites if site["id"] == "apollo11"]
    return site["lat"], site["lon"]


def test_star_count(sky: Sky) -> None:
    assert 8_900 < sky.count < 9_200


def test_sirius_is_the_brightest_star(sky: Sky) -> None:
    assert sky.index["Sirius"] == 0
    assert (np.diff(sky.magnitudes) >= 0).all()


def test_known_distances(sky: Sky) -> None:
    def parsecs(name: str) -> float:
        return float(np.linalg.norm(sky.positions[sky.index[name]]))

    assert parsecs("Sirius") == pytest.approx(2.64, abs=0.02)
    assert parsecs("Proxima Centauri") == pytest.approx(1.30, abs=0.01)


def test_estimated_sizes_are_within_a_factor_of_two_or_so(sky: Sky) -> None:
    # Measured sizes, in Suns.
    for name, suns in {"Sirius": 1.71, "Rigel": 79, "Betelgeuse": 760}.items():
        ratio = sky.radii[sky.index[name]] / 695_700 / suns
        assert 0.4 < ratio < 2.5, name


def test_known_directions(sky: Sky) -> None:
    assert sky.direction("Polaris")[2] > 0.999  # almost exactly north
    assert sky.angle("Betelgeuse", "Rigel") == pytest.approx(18.6, abs=0.1)


def test_all_88_constellations_use_real_stars(sky: Sky) -> None:
    assert len(sky.constellations) == 88
    for constellation in sky.constellations.values():
        lines = np.array(constellation["lines"])
        assert lines.min() >= 0
        assert lines.max() < sky.count
        assert np.linalg.norm(constellation["center"]) == pytest.approx(1, abs=1e-5)


def test_orion_and_big_dipper_are_drawn(sky: Sky) -> None:
    def has_line(constellation: str, a: str, b: str) -> bool:
        line = sorted([sky.index[a], sky.index[b]])
        return line in sky.constellations[constellation]["lines"]

    assert has_line("Ori", "Alnitak", "Alnilam")
    assert has_line("Ori", "Alnilam", "Mintaka")

    dipper = ["Alkaid", "Mizar", "Alioth", "Megrez", "Phecda", "Merak", "Dubhe"]
    for a, b in pairwise(dipper):
        assert has_line("UMa", a, b), f"{a} to {b}"


def test_positions_start_at_the_sun(globes: dict[str, Globe]) -> None:
    # The stars are measured from the Sun too, so both fit together.
    assert globes["sun"].position.tolist() == [0, 0, 0]


def test_distances_between_bodies(globes: dict[str, Globe]) -> None:
    def distance(a: str, b: str) -> float:
        return float(np.linalg.norm(globes[a].position - globes[b].position))

    # The Moon averages 384,000 km away, and ranges from 356,000 to 407,000.
    assert distance("earth", "moon") == pytest.approx(389_500, abs=1_000)
    # Earth is at its furthest from the Sun in early July.
    assert distance("earth", "sun") == pytest.approx(152.0e6, abs=0.2e6)
    assert 206e6 < distance("mars", "sun") < 250e6


def test_planets_are_as_far_from_the_sun_as_they_should_be(
    globes: dict[str, Globe],
) -> None:
    # The closest and furthest each one gets, in millions of km.
    ranges = {
        "mercury": (46, 70),
        "venus": (107, 109),
        "jupiter": (740, 817),
        "saturn": (1_347, 1_507),
        "uranus": (2_732, 3_006),
        "neptune": (4_450, 4_560),
    }
    for body, (nearest, furthest) in ranges.items():
        distance = np.linalg.norm(globes[body].position) / 1e6
        assert nearest < distance < furthest, body


def test_star_systems_match_the_stars(sky: Sky, folder: Path) -> None:
    systems = json.loads((folder / "systems.json").read_text(encoding="utf-8"))
    for system in systems:
        parsecs = np.array(system["position_km"]) / 30_856_775_814_913.67
        assert parsecs.tolist() == pytest.approx(sky.positions[system["star"]].tolist())
        assert system["radius_km"] == sky.radii[system["star"]]


def test_the_sky_over_the_landing_site(
    globes: dict[str, Globe], tranquility: tuple[float, float]
) -> None:
    sun, earth, moon = globes["sun"], globes["earth"], globes["moon"]

    # Apollo 11 landed just after local sunrise, with the Sun 10.8 degrees up.
    assert moon.height_of(sun.position, *tranquility) == pytest.approx(10.8, abs=0.3)
    # Earth hung high overhead: the Moon always shows us the same side.
    assert moon.height_of(earth.position, *tranquility) > 55


def test_it_was_afternoon_in_houston(globes: dict[str, Globe]) -> None:
    houston = (29.76, -95.37)
    later = (29.76, -110.0)  # further west, so nearer to noon
    earth, sun = globes["earth"], globes["sun"].position

    assert 45 < earth.height_of(sun, *houston) < earth.height_of(sun, *later)


def test_maps_line_up_with_latitude_and_longitude(
    folder: Path, tranquility: tuple[float, float]
) -> None:
    def colour(body: str, lat: float, lon: float) -> tuple[int, int, int]:
        with Image.open(folder / "textures" / f"{body}_2k.webp") as image:
            x = (lon + 180) / 360 * image.width
            y = (90 - lat) / 180 * image.height
            return image.getpixel((int(x), int(y)))

    red, _, blue = colour("earth", 23, 10)  # the Sahara
    assert red > blue + 40
    red, _, blue = colour("earth", 0, -150)  # the Pacific
    assert blue > red
    # The landing was on a dark plain; the far side is brighter highland.
    assert sum(colour("moon", *tranquility)) + 100 < sum(colour("moon", 10, -160))
    # Syrtis Major is a dark patch on Mars; Arabia, to its west, is bright.
    assert sum(colour("mars", 10, 70)) + 100 < sum(colour("mars", 20, 30))


@pytest.mark.parametrize("landing", LANDINGS, ids=lambda landing: landing.id)
def test_audio_matches_the_mission(folder: Path, landing: Landing) -> None:
    text = (folder / "missions" / f"{landing.id}.json").read_text(encoding="utf-8")
    mission = json.loads(text)
    samples = read_audio(folder / "missions" / mission["audio"])

    assert len(samples) / SAMPLE_RATE == pytest.approx(mission["duration"], abs=0.1)
    assert len(mission["waveform"]) == BARS
    assert max(mission["waveform"]) == 100
    # There is sound in every minute, so no recording is missing.
    count = mission["duration"] // 60
    minutes = samples[: count * 60 * SAMPLE_RATE].reshape(count, -1)
    assert (np.abs(minutes.astype(float)).mean(axis=1) > 50).all()
