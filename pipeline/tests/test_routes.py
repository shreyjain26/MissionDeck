import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from pipeline.routes import above, build_routes, write_routes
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
    bodies = {
        "bodies": [
            ball(b, i * 1e6) for i, b in enumerate(["sun", "earth", "moon", "mars"])
        ]
    }
    stars = pd.DataFrame(
        {"proper": ["Other", "Betelgeuse"], "mag": [0.0, 0.45], "ci": [0.0, 1.5]}
        | {"dist": [5.0, 150.0], "x": [5.0, 0.0], "y": [0.0, 150.0], "z": [0.0, 0.0]}
    )
    return {route["id"]: route for route in build_routes(bodies, SITES, stars)}


def test_latitude_and_longitude() -> None:
    body = ball("moon", 0)
    assert above(body, 0, 90, 5) == pytest.approx([0, 5, 0], abs=1e-9)
    assert above(body, 90, 0, 5) == pytest.approx([0, 0, 5], abs=1e-9)


def test_has_every_destination(routes: dict[str, dict]) -> None:
    kinds = [route["kind"] for route in routes.values()]
    assert [kinds.count(k) for k in ("body", "site", "star", "viewpoint")] == [
        4,
        6,
        1,
        1,
    ]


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
    assert len(json.loads((tmp_path / "routes.json").read_text(encoding="utf-8"))) == 12
