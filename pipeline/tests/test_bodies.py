import json
from pathlib import Path

import numpy as np
import pytest

from pipeline.bodies import DEGREES_PER_DAY, FACTS, orientation, write_bodies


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


def test_writes_json(tmp_path: Path) -> None:
    write_bodies({"bodies": []}, tmp_path)

    assert json.loads((tmp_path / "bodies.json").read_text()) == {"bodies": []}
