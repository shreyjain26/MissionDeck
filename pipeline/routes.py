"""Step 3.4: where the autopilot can take the ship, and where each trip ends.

Only the end of a trip is fixed. The ship can set off from anywhere, so the app
works out the path itself (web/src/ship/path.ts).

Positions are in kilometres from the Sun, like bodies.json.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

from pipeline.stars import KM_PER_PARSEC, star_radii
from pipeline.systems import slug, star_position_km

SITE_HEIGHT_KM = 900

# Latitude and longitude to arrive above, and the distance in radii.
BODY_ARRIVALS = {
    "earth": (18, -88, 3.6),
    "moon": (8, 38, 3.6),  # half in sunlight: it was early morning at the landing site
    "mars": (5, -50, 3.6),
    "sun": (0, 0, 5),
}
# Latitude, degrees away from noon, and the distance in radii. This way the ship always
# arrives over the sunny side, with a strip of night still in view.
SUNNY_ARRIVALS = {
    "mercury": (5, 50, 3.6),
    "venus": (10, -45, 3.6),
    "jupiter": (8, 40, 3.6),
    "saturn": (24, 35, 6.5),  # from further out, so the rings fit in the view
    "uranus": (20, -35, 5),
    "neptune": (-15, 40, 3.6),
}
EXOPLANET_ARRIVAL = (12, 45, 3.6)

FACTS = {
    "sun": "A star. Every other star looks like this from close up, only bigger or smaller.",
    "mercury": "It has almost no air, but sunlight blows a faint tail of sodium off it.",
    "venus": "The hottest planet, 465 °C under clouds of acid. It spins backwards.",
    "earth": "The only place we know of with life. Look for the northern lights at night.",
    "moon": "Six Apollo crews landed here. Each beacon is one of their landing sites.",
    "mars": "Dust storms can cover the whole planet for weeks.",
    "jupiter": "The largest planet. Its Great Red Spot is a storm wider than Earth.",
    "saturn": "Its rings are nearly all ice, and in most places only about 10 metres thick.",
    "uranus": "It lies on its side, so its poles get 42 years of light, then 42 of dark.",
    "neptune": "The fastest winds of any planet here: about 2,000 km/h.",
}

STARS = {
    "Betelgeuse": "A red giant near the end of its life. It could swallow Mars's orbit.",
    "Rigel": "Orion's foot: a blue giant that gives off far more light than the Sun.",
    "Sirius": "The brightest star in Earth's night sky.",
    "Vega": "It spins so fast that it bulges at the middle.",
    "Polaris": "The North Star: it hardly moves in Earth's sky all night.",
    "Antares": "The red heart of Scorpius. Its name means 'rival of Mars'.",
    "Aldebaran": "The orange eye of Taurus, the bull.",
    "Arcturus": "The brightest star in the northern half of the sky.",
}
STAR_DISTANCE = 5  # in radii

ORION = np.array([0.1, 0.99, -0.02])  # direction of Orion's belt

Place = tuple[float, float, float]


def above(body: dict, lat: float, lon: float, distance_km: float) -> np.ndarray:
    """The point `distance_km` from a body's centre, straight up from a place on it."""
    north, prime = np.array(body["pole"]), np.array(body["prime_meridian"])
    return _from_centre(body, north, prime, lat, lon, distance_km)


def above_sunny_side(
    body: dict, light_km: np.ndarray, north: np.ndarray, place: Place
) -> np.ndarray:
    """Like `above`, but the longitude is counted from where it is noon."""
    lat, from_noon, radii = place
    to_light = light_km - np.array(body["position_km"])
    noon = to_light - (to_light @ north) * north
    noon /= np.linalg.norm(noon)
    distance = radii * body["radius_km"]
    return _from_centre(body, north, noon, lat, from_noon, distance)


def build_routes(
    bodies: dict, sites: list[dict], stars: pd.DataFrame, systems: list[dict]
) -> list[dict]:
    routes = []
    moon = next(body for body in bodies["bodies"] if body["id"] == "moon")

    for body in bodies["bodies"]:
        if body["id"] in BODY_ARRIVALS:
            lat, lon, radii = BODY_ARRIVALS[body["id"]]
            arrival = above(body, lat, lon, radii * body["radius_km"])
        else:
            place = SUNNY_ARRIVALS[body["id"]]
            arrival = above_sunny_side(body, np.zeros(3), np.array(body["pole"]), place)
        fact = FACTS[body["id"]]
        routes.append(_around(body, "body", "Solar system", fact, arrival))

    for site in sites:
        height = moon["radius_km"] + SITE_HEIGHT_KM
        arrival = above(moon, site["lat"], site["lon"], height)
        place = moon | {"id": site["id"], "name": site["mission"]}
        fact = f"{site['name']}. {site['description']}"
        routes.append(_around(place, "site", "Apollo landing sites", fact, arrival))

    radii_km = star_radii(stars)
    for name, fact in STARS.items():
        [index] = stars.index[stars["proper"] == name]
        star = {
            "id": slug(name),
            "name": name,
            "position_km": star_position_km(stars, index).tolist(),
            "radius_km": float(np.float32(radii_km[index])),
        }
        routes.append(_around(star, "star", "Stars", fact, _towards_sun(star)))

    for system in systems:
        group, fact = system["name"], system["fact"]
        routes.append(_around(system, "star", group, fact, _towards_sun(system)))
        centre = np.array(system["position_km"])
        for planet in system["planets"]:
            north = np.array([0.0, 0.0, 1.0])
            arrival = above_sunny_side(planet, centre, north, EXOPLANET_ARRIVAL)
            fact = planet["fact"]
            routes.append(_around(planet, "exoplanet", group, fact, arrival))

    routes.append(
        {
            "id": "orion-from-50-parsecs",
            "kind": "viewpoint",
            "group": "Viewpoints",
            "name": "Orion from 50 parsecs away",
            "fact": "From the side, Orion falls apart: its stars are not close together.",
            "arrival_km": [0.0, 0.0, 50 * KM_PER_PARSEC],
            "look_at_km": (ORION * 200 * KM_PER_PARSEC).tolist(),
            "radius_km": None,
            "constellation": "Ori",
        }
    )
    return routes


def write_routes(routes: list[dict], out_dir: Path) -> None:
    (out_dir / "routes.json").write_text(json.dumps(routes), encoding="utf-8")


def _from_centre(
    body: dict,
    north: np.ndarray,
    zero: np.ndarray,
    lat: float,
    lon: float,
    distance_km: float,
) -> np.ndarray:
    lat, lon = np.radians([lat, lon])
    equator = np.cos(lon) * zero + np.sin(lon) * np.cross(north, zero)
    up = np.cos(lat) * equator + np.sin(lat) * north
    return np.array(body["position_km"]) + distance_km * up


def _towards_sun(star: dict) -> np.ndarray:
    # On the Sun's side, so the sky behind the star is the one we know.
    centre = np.array(star["position_km"])
    back = -centre / np.linalg.norm(centre)
    return centre + back * star["radius_km"] * STAR_DISTANCE


def _around(body: dict, kind: str, group: str, fact: str, arrival: np.ndarray) -> dict:
    return {
        "id": body["id"],
        "kind": kind,
        "group": group,
        "name": body["name"],
        "fact": fact,
        "arrival_km": arrival.tolist(),
        "look_at_km": body["position_km"],
        "radius_km": body["radius_km"],
        "constellation": None,
    }
