import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from pipeline.routes import FACTS, STARS, above, build_routes, write_routes
from pipeline.sites import SITES


def ball(id_: str, x: float) -> dict:
    return {
        "id": id_,
        "name": id_.title(),
        "radius_km": 1000.0,
        "position_km": [x, 0.0, 0.0],
        "pole": [0.0, 0.0, 1.0],
        "prime_meridian": [1.0, 0.0, 0.0],
    }


@pytest.fixture
def routes() -> dict[str, dict]:
    bodies = {"bodies": [ball(b, i * 1e6) for i, b in enumerate(FACTS)]}
    stars = pd.DataFrame(
        {"proper": ["Other", *STARS], "mag": 0.45, "ci": 1.5, "dist": 150.0}
        | {"x": 0.0, "y": 150.0, "z": 0.0, "known_radius_km": np.nan}
    )
    planet = ball("far-b", 1e15 + 1e7) | {"fact": "Far."}
    system = ball("far", 1e15) | {"fact": "Farther.", "planets": [planet]}
    routes = build_routes(bodies, SITES, stars, [system])
    return {route["id"]: route for route in routes}


def test_latitude_and_longitude() -> None:
    body = ball("moon", 0)
    assert above(body, 0, 90, 5) == pytest.approx([0, 5, 0], abs=1e-9)
    assert above(body, 90, 0, 5) == pytest.approx([0, 0, 5], abs=1e-9)


def test_has_every_destination(routes: dict[str, dict]) -> None:
    kinds = [route["kind"] for route in routes.values()]
    counts = {kind: kinds.count(kind) for kind in kinds}
    assert counts == {
        "body": 10,
        "site": 6,
        "star": len(STARS) + 1,
        "exoplanet": 1,
        "viewpoint": 1,
    }
    assert routes["far-b"]["group"] == routes["far"]["group"] == "Far"


@pytest.mark.parametrize(("id_", "light"), [("saturn", 0), ("far-b", 1e15)])
def test_arrives_over_the_sunny_side(
    routes: dict[str, dict], id_: str, light: float
) -> None:
    up = np.subtract(routes[id_]["arrival_km"], routes[id_]["look_at_km"])
    to_light = np.array([light, 0, 0]) - routes[id_]["look_at_km"]
    cosine = up @ to_light / np.linalg.norm(up) / np.linalg.norm(to_light)
    assert 30 < np.degrees(np.arccos(cosine)) < 60


def test_sites_are_seen_from_900_km_up(routes: dict[str, dict]) -> None:
    route = routes["apollo11"]
    distance = np.linalg.norm(np.subtract(route["arrival_km"], route["look_at_km"]))
    assert distance - route["radius_km"] == pytest.approx(900)


def test_a_star_is_seen_from_the_suns_side(routes: dict[str, dict]) -> None:
    route = routes["betelgeuse"]
    to_star = route["look_at_km"][1] - route["arrival_km"][1]
    assert to_star == pytest.approx(5 * route["radius_km"], rel=1e-6)


def test_file_round_trip(routes: dict[str, dict], tmp_path: Path) -> None:
    write_routes(list(routes.values()), tmp_path)
    assert len(
        json.loads((tmp_path / "routes.json").read_text(encoding="utf-8"))
    ) == len(routes)
