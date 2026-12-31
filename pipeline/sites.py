"""Step 1.4: the six Apollo landing sites.

Latitude and longitude are in degrees (north and east are positive), measured
from Lunar Reconnaissance Orbiter photos of each lunar module.
"""

import json
from pathlib import Path

SITES = [
    {
        "id": "apollo11",
        "name": "Sea of Tranquility",
        "mission": "Apollo 11",
        "date": "1969-07-20",
        "lat": 0.67416,
        "lon": 23.47314,
        "description": "The first time people landed on the Moon.",
    },
    {
        "id": "apollo12",
        "name": "Ocean of Storms",
        "mission": "Apollo 12",
        "date": "1969-11-19",
        "lat": -3.0128,
        "lon": -23.4219,
        "description": "A pinpoint landing within walking distance of Surveyor 3.",
    },
    {
        "id": "apollo14",
        "name": "Fra Mauro",
        "mission": "Apollo 14",
        "date": "1971-02-05",
        "lat": -3.64589,
        "lon": -17.47194,
        "description": "Explored the hills that Apollo 13 had been meant to reach.",
    },
    {
        "id": "apollo15",
        "name": "Hadley Rille",
        "mission": "Apollo 15",
        "date": "1971-07-30",
        "lat": 26.13239,
        "lon": 3.63330,
        "description": "The first mission to drive a rover on the Moon.",
    },
    {
        "id": "apollo16",
        "name": "Descartes Highlands",
        "mission": "Apollo 16",
        "date": "1972-04-21",
        "lat": -8.9734,
        "lon": 15.5011,
        "description": "The first landing in the lunar highlands.",
    },
    {
        "id": "apollo17",
        "name": "Taurus-Littrow",
        "mission": "Apollo 17",
        "date": "1972-12-11",
        "lat": 20.1911,
        "lon": 30.7723,
        "description": "The last Apollo landing, and the first with a geologist.",
    },
]


def write_sites(out_dir: Path) -> None:
    (out_dir / "sites.json").write_text(json.dumps(SITES), encoding="utf-8")
