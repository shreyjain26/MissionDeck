import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from pipeline.stars import (
    SUN_RADIUS_KM,
    color_index_from_temperature,
    index_by_hr,
    load_catalogue,
    select_stars,
    star_radii,
    temperature,
    write_stars,
)

CATALOGUE = """id,hip,hr,proper,dist,mag,ci,x,y,z,unused
0,,,Sol,0,-26.7,0.656,0,0,0,a
1,,10,,5,6.5,0.5,5,0,0,b
2,,20,Bright,2,1.0,,0,2,0,c
3,,30,,9,6.51,0.5,9,0,0,d
4,,40,,9,7.2,0.5,0,9,0,e
5,,,Faint Neighbour,1,11,1.8,0,0,1,f
6,,,Faint Unknown,100000,12,0.1,100000,0,0,g
7,,20,,2,3.0,0.5,0,2,0.1,h
"""


@pytest.fixture
def stars(tmp_path: Path) -> pd.DataFrame:
    path = tmp_path / "catalogue.csv"
    path.write_text(CATALOGUE)
    return select_stars(load_catalogue(path), needed_hr={40})


def test_keeps_the_right_stars_brightest_first(stars: pd.DataFrame) -> None:
    # Out: the Sun (0), just too faint (3), named but no known distance (6).
    # In despite being faint: needed for a line (4), named neighbour (5).
    assert stars["id"].tolist() == [2, 7, 1, 4, 5]


def test_fills_in_a_missing_colour(stars: pd.DataFrame) -> None:
    assert stars["ci"].tolist() == [0.3, 0.5, 0.5, 0.5, 1.8]


def test_shared_hr_means_the_brighter_star(stars: pd.DataFrame) -> None:
    assert index_by_hr(stars) == {20: 0, 10: 2, 40: 3}


def test_a_star_like_the_sun_is_as_big_as_the_sun() -> None:
    twin = pd.DataFrame({"mag": [4.83], "dist": [10.0], "ci": [0.656]})
    twin["known_radius_km"] = np.nan
    assert star_radii(twin)[0] == pytest.approx(SUN_RADIUS_KM)


def test_a_measured_size_beats_an_estimate() -> None:
    star = {"mag": [4.83], "dist": [10.0], "ci": [0.656], "known_radius_km": [5.0]}
    assert star_radii(pd.DataFrame(star))[0] == 5


def test_colour_and_temperature_match_both_ways() -> None:
    assert temperature(0.656) == pytest.approx(5770, abs=50)  # the Sun
    for kelvin in (2600, 5770, 9000):
        assert temperature(color_index_from_temperature(kelvin)) == pytest.approx(
            kelvin, rel=0.001
        )


def test_files_hold_the_same_stars(stars: pd.DataFrame, tmp_path: Path) -> None:
    write_stars(stars, tmp_path)

    values = np.fromfile(tmp_path / "stars.bin", dtype="<f4")
    assert values[:15].reshape(5, 3).tolist()[0] == [0, 2, 0]
    assert values[15:20].tolist() == pytest.approx([1.0, 3.0, 6.5, 7.2, 11])
    assert values[20:25].tolist() == pytest.approx([0.3, 0.5, 0.5, 0.5, 1.8])

    assert values[25:].tolist() == pytest.approx(star_radii(stars), rel=1e-6)

    meta = json.loads((tmp_path / "stars_meta.json").read_text(encoding="utf-8"))
    assert meta == {
        "count": 5,
        "names": [
            {"index": 0, "name": "Bright"},
            {"index": 4, "name": "Faint Neighbour"},
        ],
        "hr": [20, 20, 10, 40, None],
    }


def test_refuses_to_write_missing_numbers(stars: pd.DataFrame, tmp_path: Path) -> None:
    stars.loc[0, "x"] = np.nan

    with pytest.raises(ValueError, match="missing"):
        write_stars(stars, tmp_path)
