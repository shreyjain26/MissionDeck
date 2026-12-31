import json
from pathlib import Path

import numpy as np
import pytest

from pipeline.bodies import (
    DEGREES_PER_DAY,
    FACTS,
    build_bodies,
    orientation,
    write_bodies,
)
from pipeline.download import EPHEMERIS, fetch


@pytest.mark.parametrize("body", FACTS)
def test_orientation_is_two_unit_vectors_at_right_angles(body: str) -> None:
    pole, prime = orientation(body, days=-11_000)

    assert np.linalg.norm(pole) == pytest.approx(1)
    assert np.linalg.norm(prime) == pytest.approx(1)
    assert pole @ prime == pytest.approx(0, abs=1e-12)


def test_earths_pole_is_the_z_axis_in_2000() -> None:
    pole, _ = orientation("earth", days=0)

    assert pole == pytest.approx([0, 0, 1])


def test_a_body_spins_eastward_and_comes_back_round() -> None:
    day = 360 / DEGREES_PER_DAY["mars"]
    pole, start = orientation("mars", days=0)
    _, quarter = orientation("mars", days=day / 4)
    _, full = orientation("mars", days=day)

    assert quarter == pytest.approx(np.cross(pole, start), abs=1e-5)
    assert full == pytest.approx(start, abs=1e-5)


PLANETS = [body for body in FACTS if body not in ("sun", "moon")]


@pytest.mark.parametrize("body", PLANETS)
def test_poles_lean_as_much_as_the_textbooks_say(body: str) -> None:
    """Checks each pole formula against two independent things: the tilt and the orbit."""
    raw = Path(__file__).parents[2] / "data" / "raw"
    ephemeris = fetch(EPHEMERIS, raw)

    def place(moment: str) -> np.ndarray:
        found = {b["id"]: b for b in build_bodies(ephemeris, moment)["bodies"]}
        return np.array(found[body]["position_km"])

    # The orbit's own "up" is at a right angle to two places along it.
    orbit = np.cross(place("1969-07-20T00:00:00"), place("1969-08-05T00:00:00"))
    pole, _ = orientation(body, days=-11_121)
    # The IAU calls the pole north of the solar system "north". The tilt counts from the
    # pole that a body spins eastward around, so backward spinners are flipped.
    if DEGREES_PER_DAY[body] < 0:
        pole = -pole
    tilt = np.degrees(np.arccos(pole @ orbit / np.linalg.norm(orbit)))
    assert tilt == pytest.approx(FACTS[body]["tilt_deg"], abs=0.3)


def test_writes_json(tmp_path: Path) -> None:
    write_bodies({"bodies": []}, tmp_path)

    assert json.loads((tmp_path / "bodies.json").read_text()) == {"bodies": []}
