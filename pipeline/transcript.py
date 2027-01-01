"""Steps 1.6 and 1.7: turns the hand-checked transcript into mission JSON.

The words live in pipeline/missions/*.csv, so corrections are made there. Each
row that differs from NASA's typed page says why in its `note` column.
"""

import csv
import json
from pathlib import Path

from pipeline.landings import Landing

TRANSCRIPTS = Path(__file__).parent / "missions"


def to_seconds(mission_time: str) -> float:
    hours, minutes, seconds = mission_time.split(":")
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def speakers_of(landing: Landing) -> dict[str, dict[str, str]]:
    return {
        "CDR": {"name": landing.commander, "role": "Commander", "side": "crew"},
        "LMP": {
            "name": landing.lunar_module_pilot,
            "role": "Lunar module pilot",
            "side": "crew",
        },
        "CMP": {
            "name": landing.command_module_pilot,
            "role": "Command module pilot",
            "side": "crew",
        },
        "CC": {"name": landing.capcom, "role": "CapCom", "side": "ground"},
        "PAO": {"name": "Public Affairs", "role": "Announcer", "side": "ground"},
    }


def build_mission(landing: Landing, folder: Path = TRANSCRIPTS) -> dict:
    """`time`, `landing` and `landed_call` are seconds into the audio; add `start` to get mission time."""
    path = folder / f"{landing.id}.csv"
    speakers = speakers_of(landing)
    start, end = int(to_seconds(landing.start)), int(to_seconds(landing.end))
    utterances = []
    previous = start
    with path.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            time = int(to_seconds(row["time"]))
            if not previous <= time < end:
                raise ValueError(f"{row['time']} is out of order or out of range")
            if row["speaker"] not in speakers:
                raise ValueError(f"Unknown speaker {row['speaker']} at {row['time']}")
            utterances.append(
                {"time": time - start, "speaker": row["speaker"], "text": row["text"]}
            )
            previous = time

    return {
        "id": landing.id,
        "title": landing.title,
        "site": landing.site,
        "start": start,
        "duration": end - start,
        "landing": int(to_seconds(landing.contact)) - start,
        "landed_call": int(to_seconds(landing.landed_call)) - start,
        "audio": f"{landing.id}.opus",
        "speakers": speakers,
        "utterances": utterances,
    }


def write_mission(mission: dict, out_dir: Path) -> None:
    folder = out_dir / "missions"
    folder.mkdir(parents=True, exist_ok=True)
    text = json.dumps(mission, ensure_ascii=False)
    (folder / f"{mission['id']}.json").write_text(text, encoding="utf-8")
