"""Step 1.2: turns the constellation-lines dataset into constellations.json."""

import csv
import json
from dataclasses import dataclass
from itertools import pairwise
from pathlib import Path

import numpy as np
import pandas as pd

from pipeline.stars import index_by_hr

# The dataset names one half of these double stars by an ID that HYG doesn't
# have. HYG lists the pair under the other half's ID.
HR_IN_HYG = {
    596: 595,  # Alpha Piscium
    888: 887,  # Epsilon Arietis
    898: 897,  # Theta Eridani
    1190: 1189,  # f Eridani
    3206: 3207,  # Gamma Velorum
    4058: 4057,  # Gamma Leonis
    5506: 5505,  # Epsilon Bootis
}

NAMES = {
    "And": "Andromeda",
    "Ant": "Antlia",
    "Aps": "Apus",
    "Aql": "Aquila",
    "Aqr": "Aquarius",
    "Ara": "Ara",
    "Ari": "Aries",
    "Aur": "Auriga",
    "Boo": "Boötes",
    "CMa": "Canis Major",
    "CMi": "Canis Minor",
    "CVn": "Canes Venatici",
    "Cae": "Caelum",
    "Cam": "Camelopardalis",
    "Cap": "Capricornus",
    "Car": "Carina",
    "Cas": "Cassiopeia",
    "Cen": "Centaurus",
    "Cep": "Cepheus",
    "Cet": "Cetus",
    "Cha": "Chamaeleon",
    "Cir": "Circinus",
    "Cnc": "Cancer",
    "Col": "Columba",
    "Com": "Coma Berenices",
    "CrA": "Corona Australis",
    "CrB": "Corona Borealis",
    "Crt": "Crater",
    "Cru": "Crux",
    "Crv": "Corvus",
    "Cyg": "Cygnus",
    "Del": "Delphinus",
    "Dor": "Dorado",
    "Dra": "Draco",
    "Equ": "Equuleus",
    "Eri": "Eridanus",
    "For": "Fornax",
    "Gem": "Gemini",
    "Gru": "Grus",
    "Her": "Hercules",
    "Hor": "Horologium",
    "Hya": "Hydra",
    "Hyi": "Hydrus",
    "Ind": "Indus",
    "LMi": "Leo Minor",
    "Lac": "Lacerta",
    "Leo": "Leo",
    "Lep": "Lepus",
    "Lib": "Libra",
    "Lup": "Lupus",
    "Lyn": "Lynx",
    "Lyr": "Lyra",
    "Men": "Mensa",
    "Mic": "Microscopium",
    "Mon": "Monoceros",
    "Mus": "Musca",
    "Nor": "Norma",
    "Oct": "Octans",
    "Oph": "Ophiuchus",
    "Ori": "Orion",
    "Pav": "Pavo",
    "Peg": "Pegasus",
    "Per": "Perseus",
    "Phe": "Phoenix",
    "Pic": "Pictor",
    "PsA": "Piscis Austrinus",
    "Psc": "Pisces",
    "Pup": "Puppis",
    "Pyx": "Pyxis",
    "Ret": "Reticulum",
    "Scl": "Sculptor",
    "Sco": "Scorpius",
    "Sct": "Scutum",
    "Ser": "Serpens",
    "Sex": "Sextans",
    "Sge": "Sagitta",
    "Sgr": "Sagittarius",
    "Tau": "Taurus",
    "Tel": "Telescopium",
    "TrA": "Triangulum Australe",
    "Tri": "Triangulum",
    "Tuc": "Tucana",
    "UMa": "Ursa Major",
    "UMi": "Ursa Minor",
    "Vel": "Vela",
    "Vir": "Virgo",
    "Vol": "Volans",
    "Vul": "Vulpecula",
}


@dataclass(frozen=True)
class Stroke:
    """One pen stroke: the stars to join up, in order."""

    constellation: str
    hr: list[int]


def read_strokes(path: Path) -> list[Stroke]:
    with path.open(encoding="utf-8", newline="") as file:
        rows = [[cell.strip() for cell in row] for row in csv.reader(file)]

    strokes: list[Stroke] = []
    for name, _count, *cells in rows[1:]:
        # A blank name carries on the constellation above (Crux's second line).
        constellation = name or strokes[-1].constellation
        ids = [int(cell) for cell in cells if cell]
        strokes.append(Stroke(constellation, [HR_IN_HYG.get(hr, hr) for hr in ids]))
    return strokes


def build_constellations(strokes: list[Stroke], stars: pd.DataFrame) -> list[dict]:
    index_of = index_by_hr(stars)
    positions = stars[["x", "y", "z"]].to_numpy()

    # Strokes sometimes go back over themselves; a set keeps each line once.
    lines: dict[str, set[tuple[int, int]]] = {}
    for stroke in strokes:
        indices = [index_of[hr] for hr in stroke.hr]
        pairs = {(min(pair), max(pair)) for pair in pairwise(indices)}
        lines.setdefault(stroke.constellation, set()).update(pairs)

    return [
        {
            "id": constellation,
            "name": NAMES[constellation],
            "lines": sorted(pairs),
            "center": _center(positions[sorted({i for pair in pairs for i in pair})]),
        }
        for constellation, pairs in sorted(lines.items())
    ]


def write_constellations(constellations: list[dict], out_dir: Path) -> None:
    text = json.dumps(constellations, ensure_ascii=False, separators=(",", ":"))
    (out_dir / "constellations.json").write_text(text, encoding="utf-8")


def _center(positions: np.ndarray) -> list[float]:
    """Average direction as seen from the Sun, as a vector of length 1."""
    directions = positions / np.linalg.norm(positions, axis=1, keepdims=True)
    mean = directions.mean(axis=0)
    return [round(float(value), 6) for value in mean / np.linalg.norm(mean)]
