"""Steps 1.6 and 1.7: turns the hand-checked transcript into mission JSON.

The words live in pipeline/missions/*.csv, so corrections are made there. Each
row that differs from NASA's typed page says why in its `note` column.
"""

import csv
import json
from pathlib import Path

TRANSCRIPT = Path(__file__).parent / "missions" / "apollo11-landing.csv"

# Mission time: hours, minutes and seconds since launch.
START = "102:27:50"
END = "102:47:40"

SPEAKERS = {
    "CDR": {"name": "Neil Armstrong", "role": "Commander", "side": "crew"},
    "LMP": {"name": "Buzz Aldrin", "role": "Lunar module pilot", "side": "crew"},
    "CMP": {"name": "Michael Collins", "role": "Command module pilot", "side": "crew"},
    "CC": {"name": "Charlie Duke", "role": "CapCom", "side": "ground"},
    "PAO": {"name": "Public Affairs", "role": "Announcer", "side": "ground"},
}


def to_seconds(mission_time: str) -> int:
    hours, minutes, seconds = mission_time.split(":")
    return int(hours) * 3600 + int(minutes) * 60 + int(seconds)


def build_mission(path: Path = TRANSCRIPT) -> dict:
    """`time` is seconds into the audio; add `start` to get mission time."""
    start, end = to_seconds(START), to_seconds(END)
    utterances = []
    previous = start
    with path.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            time = to_seconds(row["time"])
            if not previous <= time < end:
                raise ValueError(f"{row['time']} is out of order or out of range")
            if row["speaker"] not in SPEAKERS:
                raise ValueError(f"Unknown speaker {row['speaker']} at {row['time']}")
            utterances.append(
                {"time": time - start, "speaker": row["speaker"], "text": row["text"]}
            )
            previous = time

    return {
        "id": "apollo11-landing",
        "title": "Apollo 11 landing",
        "site": "apollo11",
        "start": start,
        "duration": end - start,
        "audio": "apollo11-landing.opus",
        "speakers": SPEAKERS,
        "utterances": utterances,
    }


def write_mission(mission: dict, out_dir: Path) -> None:
    folder = out_dir / "missions"
    folder.mkdir(parents=True, exist_ok=True)
    text = json.dumps(mission, ensure_ascii=False)
    (folder / f"{mission['id']}.json").write_text(text, encoding="utf-8")
