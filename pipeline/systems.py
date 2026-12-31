"""Real planets around other stars, from NASA's Exoplanet Archive.

The sizes, distances and orbit tilts are measured (or NASA's best estimate). Nobody has
seen these planets up close, so `look` is only our guess, based on size and temperature.
NASA doesn't say where a planet was on a given day, so its place along the orbit is made up.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

from pipeline.stars import KM_PER_PARSEC, SUN_RADIUS_KM, color_index_from_temperature

EXOPLANETS = Path(__file__).parent / "exoplanets.csv"

KM_PER_AU = 149_597_870.7
EARTH_RADIUS_KM = 6371.0
CELSIUS_ZERO = 273.15
MEASURED_BLUE = "HD 189733 b"  # Hubble measured the colour of this one
GOLDEN_ANGLE = 137.5  # degrees: spreads the planets around their star

# NASA's name for the star: ours.
NAMES = {
    "Proxima Cen": "Proxima Centauri",
    "HD 219134": "HD 219134",
    "TRAPPIST-1": "TRAPPIST-1",
    "51 Peg": "51 Pegasi",
    "HD 189733": "HD 189733",
    "TOI-700": "TOI-700",
    "K2-18": "K2-18",
    "HR 8799": "HR 8799",
    "Kepler-186": "Kepler-186",
    "KOI-351": "Kepler-90",
}
KNOWN_FOR = {
    "Proxima Centauri": "The closest star to the Sun.",
    "HD 219134": "One of the closest stars with rocky planets that cross in front of it.",
    "TRAPPIST-1": "Seven worlds about the size of Earth around one small, cool star.",
    "51 Pegasi": "Home of the first planet found around a star like the Sun, in 1995.",
    "HD 189733": "Its giant planet is deep blue. The colour was measured by Hubble.",
    "TOI-700": "Two of its planets could be mild enough for liquid water.",
    "K2-18": "Webb found methane and carbon dioxide in the air of one of its planets.",
    "HR 8799": "Four young giants, among the first planets ever photographed.",
    "Kepler-186": "Home of the first Earth-sized planet found in a mild orbit.",
    "Kepler-90": "Eight planets, as many as our own solar system.",
}


def load_exoplanets(path: Path = EXOPLANETS) -> pd.DataFrame:
    return pd.read_csv(path)


def add_hosts(catalogue: pd.DataFrame, exoplanets: pd.DataFrame) -> pd.DataFrame:
    """Give every star with planets its name and measured size, adding missing stars."""
    catalogue = catalogue.copy()
    new = []
    for number, (host, name) in enumerate(NAMES.items(), start=1):
        star = exoplanets[exoplanets["hostname"] == host].iloc[0]
        radius = star["st_rad"] * SUN_RADIUS_KM
        if pd.notna(star["hip_name"]):
            hip = int(star["hip_name"].removeprefix("HIP "))
            [row] = catalogue.index[catalogue["hip"] == hip]
            catalogue.loc[row, ["host", "known_radius_km"]] = [name, radius]
            if pd.isna(catalogue.loc[row, "proper"]):
                catalogue.loc[row, "proper"] = name
            continue
        ra, dec = np.radians([star["ra"], star["dec"]])
        distance = star["sy_dist"]
        new.append(
            {
                "id": -number,  # HYG only uses positive numbers
                "proper": name,
                "host": name,
                "known_radius_km": radius,
                "dist": distance,
                "mag": star["sy_vmag"],
                "ci": color_index_from_temperature(star["st_teff"]),
                "x": distance * np.cos(dec) * np.cos(ra),
                "y": distance * np.cos(dec) * np.sin(ra),
                "z": distance * np.sin(dec),
            }
        )
    return pd.concat([catalogue, pd.DataFrame(new)], ignore_index=True)


def guess_look(earths: float, kelvin: float) -> str:
    """What a planet might look like, from its size and temperature."""
    if earths >= 6:
        return "hot-giant" if kelvin > 700 else "giant"
    if earths >= 2:
        return "haze"  # too light to be only rock: there must be a deep layer of gas
    if kelvin > 700:
        return "lava"
    if kelvin > 330:
        return "rock"
    return "ocean" if kelvin > 230 else "ice"


def build_systems(stars: pd.DataFrame, exoplanets: pd.DataFrame) -> list[dict]:
    systems = []
    for host, name in NAMES.items():
        [index] = stars.index[stars["host"] == name]
        centre = star_position_km(stars, index)
        planets = exoplanets[exoplanets["hostname"] == host]
        systems.append(
            {
                "id": slug(name),
                "name": name,
                "star": int(index),
                "position_km": centre.tolist(),
                "radius_km": float(np.float32(stars.loc[index, "known_radius_km"])),
                "fact": KNOWN_FOR[name],
                "planets": [
                    _planet(row, name, centre, order)
                    for order, row in enumerate(planets.to_dict("records"))
                ],
            }
        )
    return systems


def star_position_km(stars: pd.DataFrame, index: int) -> np.ndarray:
    # Rounded to 32 bits like stars.bin, so both put the star in the same place.
    parsecs = stars.loc[index, ["x", "y", "z"]].to_numpy(dtype="<f4")
    return parsecs.astype(float) * KM_PER_PARSEC


def write_systems(systems: list[dict], out_dir: Path) -> None:
    (out_dir / "systems.json").write_text(json.dumps(systems), encoding="utf-8")


def slug(name: str) -> str:
    return name.lower().replace(" ", "-")


def _planet(row: dict, star_name: str, centre: np.ndarray, order: int) -> dict:
    name = f"{star_name} {row['pl_letter']}"
    earths, kelvin = row["pl_rade"], row["pl_eqt"]
    year = row["pl_orbper"]
    year_text = (
        f"{year / 365.25:.0f} Earth years" if year > 1000 else f"{year:.1f} days"
    )
    tilt = 90 if pd.isna(row["pl_orbincl"]) else row["pl_orbincl"]
    offset = _on_orbit(centre, row["pl_orbsmax"] * KM_PER_AU, tilt, order)
    return {
        "id": slug(name),
        "name": name,
        "radius_km": round(earths * EARTH_RADIUS_KM, 1),
        "position_km": (centre + offset).tolist(),
        "look": "blue-giant" if name == MEASURED_BLUE else guess_look(earths, kelvin),
        "fact": (
            f"{earths:.1f} times as wide as Earth, about {round(kelvin - CELSIUS_ZERO)} °C, "
            f"and a year lasts {year_text}. What it looks like is our guess."
        ),
    }


def _on_orbit(
    centre: np.ndarray, distance_km: float, tilt: float, order: int
) -> np.ndarray:
    """A place on a circular orbit. Seen from the Sun, a tilt of 90 is edge-on."""
    to_sun = -centre / np.linalg.norm(centre)
    side = np.cross([0, 0, 1], to_sun)
    side /= np.linalg.norm(side)
    up = np.cross(to_sun, side)
    tilt = np.radians(tilt)
    depth = np.sin(tilt) * to_sun + np.cos(tilt) * up
    angle = np.radians(30 + GOLDEN_ANGLE * order)
    return distance_km * (np.cos(angle) * side + np.sin(angle) * depth)
