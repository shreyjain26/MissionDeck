"""Checks the real output files against facts about the sky.

The first run downloads the catalogues (about 34 MB) into data/raw/.
"""

import json
from itertools import pairwise
from pathlib import Path

import numpy as np
import pytest

from pipeline.build import build


class Sky:
    """The output files, read the way the browser will read them."""

    def __init__(self, folder: Path) -> None:
        meta = json.loads((folder / "stars_meta.json").read_text(encoding="utf-8"))
        text = (folder / "constellations.json").read_text(encoding="utf-8")
        values = np.fromfile(folder / "stars.bin", dtype="<f4")

        self.count = meta["count"]
        assert len(values) == 5 * self.count
        self.positions = values[: 3 * self.count].reshape(-1, 3)
        self.magnitudes = values[3 * self.count : 4 * self.count]
        self.index = {star["name"]: star["index"] for star in meta["names"]}
        self.constellations = {item["id"]: item for item in json.loads(text)}

    def direction(self, name: str) -> np.ndarray:
        position = self.positions[self.index[name]]
        return position / np.linalg.norm(position)

    def angle(self, a: str, b: str) -> float:
        cosine = float(self.direction(a) @ self.direction(b))
        return float(np.degrees(np.arccos(cosine)))


@pytest.fixture(scope="module")
def sky(tmp_path_factory: pytest.TempPathFactory) -> Sky:
    folder = tmp_path_factory.mktemp("out")
    build(out_dir=folder)
    return Sky(folder)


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
