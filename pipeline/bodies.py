"""Step 1.3: where the Sun, the planets and the Moon were when Apollo 11 landed.

Positions are in kilometres from the Sun, along the same axes as the stars.
"""

import json
from pathlib import Path

import numpy as np
from astropy.time import Time
from skyfield.api import load, load_file

LANDING = "1969-07-20T20:17:40"  # UTC

J2000 = 2451545.0  # the date the rotation formulas count from
DAYS_PER_CENTURY = 36525

# Mean radius, and the angle between the spin axis and "straight up" from the
# orbit (from the plane of Earth's orbit, for the Sun).
FACTS = {
    "sun": {"name": "Sun", "radius_km": 695_700, "tilt_deg": 7.25},
    "mercury": {"name": "Mercury", "radius_km": 2439.7, "tilt_deg": 0.03},
    "venus": {"name": "Venus", "radius_km": 6051.8, "tilt_deg": 177.36},
    "earth": {"name": "Earth", "radius_km": 6371.0, "tilt_deg": 23.44},
    "moon": {"name": "Moon", "radius_km": 1737.4, "tilt_deg": 6.68},
    "mars": {"name": "Mars", "radius_km": 3389.5, "tilt_deg": 25.19},
    "jupiter": {"name": "Jupiter", "radius_km": 69_911, "tilt_deg": 3.13},
    "saturn": {"name": "Saturn", "radius_km": 58_232, "tilt_deg": 26.73},
    "uranus": {"name": "Uranus", "radius_km": 25_362, "tilt_deg": 97.77},
    "neptune": {"name": "Neptune", "radius_km": 24_622, "tilt_deg": 28.32},
}
# Venus and Uranus spin backwards.
DEGREES_PER_DAY = {
    "sun": 14.1844,
    "mercury": 6.1385025,
    "venus": -1.4813688,
    "earth": 360.9856235,
    "moon": 13.17635815,
    "mars": 350.89198226,
    "jupiter": 870.536,
    "saturn": 810.7939024,
    "uranus": -501.1600928,
    "neptune": 536.3128492,
}
# For the pole (right ascension, declination) and the spin: the angle in 2000, and how
# much the pole's two angles change per century. The tiny wobbles are left out.
STEADY_ROTATION = {
    "mercury": (281.0097, -0.0328, 61.4143, -0.0049, 329.5469),
    "venus": (272.76, 0, 67.16, 0, 160.20),
    "mars": (317.68143, -0.1061, 52.88650, -0.0609, 176.630),
    "jupiter": (268.056595, -0.006499, 64.495303, 0.002413, 284.95),
    "saturn": (40.589, -0.036, 83.537, -0.004, 38.90),
    "uranus": (257.311, 0, -15.175, 0, 203.81),
}


# For the giants, the file only has the balance point of the planet and its moons. That is
# at most a few hundred km from the planet's own centre.
GIANTS = ("jupiter", "saturn", "uranus", "neptune")
NAME_IN_EPHEMERIS = {body: f"{body} barycenter" for body in GIANTS}


def rotation_angles(body: str, days: float) -> tuple[float, float, float]:
    """The body's north pole (right ascension, declination) and spin, in degrees.

    Formulas: IAU Working Group on Cartographic Coordinates, 2009 report.
    `days` counts from J2000.
    """
    centuries = days / DAYS_PER_CENTURY
    turned = DEGREES_PER_DAY[body] * days
    if body == "sun":
        return 286.13, 63.87, 84.176 + turned
    if body == "earth":
        return -0.641 * centuries, 90 - 0.557 * centuries, 190.147 + turned
    if body == "neptune":
        wobble = np.radians(357.85 + 52.316 * centuries)
        return (
            299.36 + 0.70 * float(np.sin(wobble)),
            43.46 - 0.51 * float(np.cos(wobble)),
            253.18 + turned - 0.48 * float(np.sin(wobble)),
        )
    if body in STEADY_ROTATION:
        ra, ra_change, dec, dec_change, spin = STEADY_ROTATION[body]
        return ra + ra_change * centuries, dec + dec_change * centuries, spin + turned
    return _moon_rotation_angles(days, centuries, turned)


def orientation(body: str, days: float) -> tuple[np.ndarray, np.ndarray]:
    """Unit vectors to the north pole, and to latitude 0, longitude 0."""
    ra, dec, spin = rotation_angles(body, days)
    pole = _direction(ra, dec)
    # Longitude is measured from where the equator crosses the sky's equator.
    crossing = _direction(ra + 90, 0)
    spin = np.radians(spin)
    prime = np.cos(spin) * crossing + np.sin(spin) * np.cross(pole, crossing)
    return pole, prime


def build_bodies(ephemeris_path: Path, moment: str = LANDING) -> dict:
    julian_date = Time(moment, scale="utc").tdb.jd
    time = load.timescale(builtin=True).tdb_jd(julian_date)
    ephemeris = load_file(str(ephemeris_path))
    sun = ephemeris["sun"].at(time).position.km

    bodies = []
    for body, facts in FACTS.items():
        pole, prime = orientation(body, julian_date - J2000)
        position = (
            ephemeris[NAME_IN_EPHEMERIS.get(body, body)].at(time).position.km - sun
        )
        bodies.append(
            {
                "id": body,
                **facts,
                "position_km": [round(float(value), 3) for value in position],
                "rotation_hours": round(24 * 360 / DEGREES_PER_DAY[body], 4),
                "pole": [round(float(value), 8) for value in pole],
                "prime_meridian": [round(float(value), 8) for value in prime],
            }
        )
    ephemeris.close()
    return {"time": f"{moment}Z", "bodies": bodies}


def write_bodies(bodies: dict, out_dir: Path) -> None:
    (out_dir / "bodies.json").write_text(json.dumps(bodies), encoding="utf-8")


def _direction(ra: float, dec: float) -> np.ndarray:
    # Earth's pole formula gives slightly over 90 degrees before the year 2000.
    # That's fine here: it just points a little past the sky's pole.
    ra, dec = np.radians(ra), np.radians(dec)
    return np.array([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)])


def _moon_rotation_angles(
    days: float, centuries: float, turned: float
) -> tuple[float, float, float]:
    """The Moon wobbles, so its formula has many small corrections."""
    start = [125.045, 250.089, 260.008, 176.625, 357.529, 311.589, 134.963]
    start += [276.617, 34.226, 15.134, 119.743, 239.961, 25.053]
    rate = [-0.0529921, -0.1059842, 13.0120009, 13.3407154, 0.9856003]
    rate += [26.4057084, 13.0649930, 0.3287146, 1.7484877, -0.1589763]
    rate += [0.0036096, 0.1643573, 12.9590088]
    angles = np.radians(np.array(start) + np.array(rate) * days)
    sines, cosines = np.sin(angles), np.cos(angles)

    ra = [-3.8787, -0.1204, 0.0700, -0.0172, 0, 0.0072, 0]
    ra += [0, 0, -0.0052, 0, 0, 0.0043]
    dec = [1.5419, 0.0239, -0.0278, 0.0068, 0, -0.0029, 0.0009]
    dec += [0, 0, 0.0008, 0, 0, -0.0009]
    spin = [3.5610, 0.1208, -0.0642, 0.0158, 0.0252, -0.0066, -0.0047]
    spin += [-0.0046, 0.0028, 0.0052, 0.0040, 0.0019, -0.0044]
    return (
        float(269.9949 + 0.0031 * centuries + sines @ ra),
        float(66.5392 + 0.0130 * centuries + cosines @ dec),
        float(38.3213 + turned - 1.4e-12 * days**2 + sines @ spin),
    )
