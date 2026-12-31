import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from pipeline.stars import select_stars, temperature
from pipeline.systems import (
    KM_PER_AU,
    NAMES,
    _on_orbit,
    add_hosts,
    build_systems,
    guess_look,
    load_exoplanets,
    write_systems,
)

HIPS = [70890, 114622, 113357, 98505, 114189]


@pytest.fixture(scope="module")
def stars() -> pd.DataFrame:
    count = len(HIPS)
    catalogue = pd.DataFrame(
        {"id": range(1, count + 1), "hip": HIPS, "hr": pd.NA, "proper": pd.NA}
        | {"host": pd.NA, "known_radius_km": np.nan, "dist": 10.0, "mag": 5.0}
        | {"ci": 0.6, "x": 6.0, "y": 0.0, "z": 8.0}
    ).astype({"proper": "object", "host": "object"})
    catalogue.loc[2, "proper"] = "Helvetios"
    return select_stars(add_hosts(catalogue, load_exoplanets()), needed_hr=set())


@pytest.fixture(scope="module")
def systems(stars: pd.DataFrame) -> dict[str, dict]:
    return {
        system["name"]: system for system in build_systems(stars, load_exoplanets())
    }


def test_every_host_becomes_a_star(stars: pd.DataFrame) -> None:
    assert set(stars["host"]) == set(NAMES.values())
    trappist = stars[stars["host"] == "TRAPPIST-1"].iloc[0]
    assert np.linalg.norm(trappist[["x", "y", "z"]].astype(float)) == pytest.approx(
        12.43, abs=0.01
    )
    assert temperature(trappist["ci"]) == pytest.approx(2566, abs=10)
    # A star that already has a name keeps it.
    assert stars[stars["host"] == "51 Pegasi"]["proper"].tolist() == ["Helvetios"]


def test_planets_are_at_the_right_distance(systems: dict[str, dict]) -> None:
    assert sum(len(system["planets"]) for system in systems.values()) == 40
    trappist = systems["TRAPPIST-1"]
    assert [planet["name"][-1] for planet in trappist["planets"]] == list("bcdefgh")
    planet = trappist["planets"][3]  # e
    away = np.subtract(planet["position_km"], trappist["position_km"])
    assert np.linalg.norm(away) / KM_PER_AU == pytest.approx(0.02925)


def test_planets_stay_clear_of_the_heat_of_their_star(
    systems: dict[str, dict],
) -> None:
    # The app warns within 4 radii of a star (web/src/ship/safety.ts).
    for system in systems.values():
        for planet in system["planets"]:
            away = np.subtract(planet["position_km"], system["position_km"])
            assert np.linalg.norm(away) > 5.5 * system["radius_km"], planet["name"]


def test_tilt_90_is_edge_on_and_0_is_face_on() -> None:
    star = np.array([1e15, 2e15, 5e14])
    to_sun = -star / np.linalg.norm(star)
    side = np.cross([0, 0, 1], to_sun)
    up = np.cross(to_sun, side / np.linalg.norm(side))
    for order in range(5):
        assert _on_orbit(star, 1, 90, order) @ up == pytest.approx(0, abs=1e-12)
        assert _on_orbit(star, 1, 0, order) @ to_sun == pytest.approx(0, abs=1e-12)


@pytest.mark.parametrize(
    ("earths", "kelvin", "look"),
    [
        (1, 288, "ocean"),
        (1, 200, "ice"),
        (1, 500, "rock"),
        (1.5, 1000, "lava"),
        (2.5, 300, "haze"),
        (11, 120, "giant"),
        (13, 1300, "hot-giant"),
    ],
)
def test_looks(earths: float, kelvin: float, look: str) -> None:
    assert guess_look(earths, kelvin) == look


def test_facts_read_well(systems: dict[str, dict]) -> None:
    facts = [p["fact"] for system in systems.values() for p in system["planets"]]
    assert not any("-0 °C" in fact or "nan" in fact for fact in facts)


def test_writes_json(systems: dict[str, dict], tmp_path: Path) -> None:
    write_systems(list(systems.values()), tmp_path)
    saved = json.loads((tmp_path / "systems.json").read_text(encoding="utf-8"))
    assert len(saved) == 10
