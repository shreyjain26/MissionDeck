"""Step 3.4: where the autopilot can take the ship, and where each trip ends.

Only the end of a trip is fixed. The ship can set off from anywhere, so the app
works out the path itself (web/src/ship/path.ts).

Positions are in kilometres from the Sun, like bodies.json.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

from pipeline.stars import estimate_radii

KM_PER_PARSEC = 30_856_775_814_913.67
SITE_HEIGHT_KM = 900

# Latitude and longitude to arrive above, and the distance in radii.
BODY_ARRIVALS = {
    "earth": (18, -88, 3.6),
    "moon": (8, 38, 3.6),  # half in sunlight: it was early morning at the landing site
    "mars": (5, -50, 3.6),
    "sun": (0, 0, 5),
}
STARS = ["Betelgeuse"]  # the app can fly to any star; these get their own button
STAR_DISTANCE = 5  # in radii

ORION = np.array([0.1, 0.99, -0.02])  # direction of Orion's belt


def above(body: dict, lat: float, lon: float, distance_km: float) -> np.ndarray:
    """The point `distance_km` from a body's centre, straight up from a place on it."""
    north, prime = np.array(body["pole"]), np.array(body["prime_meridian"])
    lat, lon = np.radians([lat, lon])
    equator = np.cos(lon) * prime + np.sin(lon) * np.cross(north, prime)
    up = np.cos(lat) * equator + np.sin(lat) * north
    return np.array(body["position_km"]) + distance_km * up


def build_routes(bodies: dict, sites: list[dict], stars: pd.DataFrame) -> list[dict]:
    by_id = {body["id"]: body for body in bodies["bodies"]}
    moon = by_id["moon"]
    routes = []

    for body_id, (lat, lon, radii) in BODY_ARRIVALS.items():
        body = by_id[body_id]
        arrival = above(body, lat, lon, radii * body["radius_km"])
        routes.append(_around(body_id, "body", body["name"], body, arrival))

    for site in sites:
        height = moon["radius_km"] + SITE_HEIGHT_KM
        arrival = above(moon, site["lat"], site["lon"], height)
        routes.append(_around(site["id"], "site", site["mission"], moon, arrival))

    radii_km = estimate_radii(stars)
    for name in STARS:
        [index] = stars.index[stars["proper"] == name]
        # Rounded to 32 bits like stars.bin, so both put the star in the same place.
        parsecs = stars.loc[index, ["x", "y", "z"]].to_numpy(dtype="<f4")
        centre = parsecs.astype(float) * KM_PER_PARSEC
        radius = float(np.float32(radii_km[index]))
        star = {"position_km": centre.tolist(), "radius_km": radius}
        # On the Sun's side, so the sky behind the star is the one we know.
        towards_sun = -centre / np.linalg.norm(centre)
        arrival = centre + towards_sun * radius * STAR_DISTANCE
        routes.append(_around(name.lower(), "star", name, star, arrival))

    routes.append(
        {
            "id": "orion-from-50-parsecs",
            "kind": "viewpoint",
            "name": "Orion from 50 parsecs away",
            "arrival_km": [0.0, 0.0, 50 * KM_PER_PARSEC],
            "look_at_km": (ORION * 200 * KM_PER_PARSEC).tolist(),
            "radius_km": None,
            "constellation": "Ori",
        }
    )
    return routes


def write_routes(routes: list[dict], out_dir: Path) -> None:
    (out_dir / "routes.json").write_text(json.dumps(routes), encoding="utf-8")


def _around(id_: str, kind: str, name: str, body: dict, arrival: np.ndarray) -> dict:
    return {
        "id": id_,
        "kind": kind,
        "name": name,
        "arrival_km": arrival.tolist(),
        "look_at_km": body["position_km"],
        "radius_km": body["radius_km"],
        "constellation": None,
    }
