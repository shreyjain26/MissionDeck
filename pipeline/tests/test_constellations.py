import json
from pathlib import Path

import pandas as pd
import pytest

from pipeline.constellations import (
    Stroke,
    build_constellations,
    read_strokes,
    write_constellations,
)


def test_reads_strokes(tmp_path: Path) -> None:
    path = tmp_path / "lines.csv"
    path.write_text(
        "abr, nr, s01, s02, s03\n"
        "Cru,  2, 4853, 4656,     \n"
        "   ,  2, 4730, 4763,     \n"  # blank name: still Crux
        "Leo,  2, 4058, 4031,     \n"  # 4058 is listed as 4057 in HYG
    )

    assert read_strokes(path) == [
        Stroke("Cru", [4853, 4656]),
        Stroke("Cru", [4730, 4763]),
        Stroke("Leo", [4057, 4031]),
    ]


@pytest.fixture
def stars() -> pd.DataFrame:
    # Two stars at right angles, at very different distances.
    return pd.DataFrame(
        {"hr": [10, 20, 30], "x": [1, 0, 0], "y": [0, 500, 0], "z": [0, 0, 1]}
    )


def test_joins_strokes_and_drops_repeated_lines(stars: pd.DataFrame) -> None:
    strokes = [Stroke("Ori", [20, 10, 20]), Stroke("Ori", [20, 30])]

    [orion] = build_constellations(strokes, stars)

    assert orion["id"] == "Ori"
    assert orion["name"] == "Orion"
    assert orion["lines"] == [(0, 1), (1, 2)]


def test_center_ignores_distance(stars: pd.DataFrame) -> None:
    [orion] = build_constellations([Stroke("Ori", [10, 20])], stars)

    assert orion["center"] == pytest.approx([0.707107, 0.707107, 0])


def test_unknown_star_is_an_error(stars: pd.DataFrame) -> None:
    with pytest.raises(KeyError):
        build_constellations([Stroke("Ori", [10, 99])], stars)


def test_writes_json(tmp_path: Path) -> None:
    write_constellations([{"name": "Boötes", "lines": [(0, 1)]}], tmp_path)

    text = (tmp_path / "constellations.json").read_text(encoding="utf-8")
    assert json.loads(text) == [{"name": "Boötes", "lines": [[0, 1]]}]
