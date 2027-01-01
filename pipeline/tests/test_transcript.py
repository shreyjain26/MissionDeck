import json
from itertools import pairwise
from pathlib import Path

import pytest

from pipeline.landings import LANDINGS, Landing
from pipeline.transcript import build_mission, to_seconds, write_mission

APOLLO_11 = LANDINGS[0]


def write_csv(tmp_path: Path, *rows: str) -> Path:
    text = "\n".join(["time,speaker,text,note", *rows]) + "\n"
    (tmp_path / "apollo11-landing.csv").write_text(text)
    return tmp_path


def test_to_seconds() -> None:
    assert to_seconds("102:45:40") == 369_940


def test_times_count_from_the_start_of_the_audio(tmp_path: Path) -> None:
    folder = write_csv(tmp_path, '102:28:00,CC,"Eagle, Houston.",a note')

    mission = build_mission(APOLLO_11, folder)

    assert mission["start"] == to_seconds("102:27:50")
    assert mission["utterances"] == [
        {"time": 10, "speaker": "CC", "text": "Eagle, Houston."}
    ]


@pytest.mark.parametrize(
    ("rows", "message"),
    [
        (["102:29:00,CC,a,", "102:28:59,CC,b,"], "102:28:59 is out of order"),
        (["102:27:49,CC,too early,"], "out of range"),
        (["102:47:40,CC,too late,"], "out of range"),
        (["102:29:00,CAPCOM,a,"], "Unknown speaker CAPCOM"),
    ],
)
def test_rejects_bad_rows(tmp_path: Path, rows: list[str], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        build_mission(APOLLO_11, write_csv(tmp_path, *rows))


@pytest.mark.parametrize(
    ("number", "contact", "landed_call"),
    [
        (11, ("LMP", "Contact light."), ("CDR", "The Eagle has landed.")),
        (12, ("LMP", "Contact light."), ("LMP", "Good landing, Pete!")),
        (14, ("LMP", "Contact, Al."), ("LMP", "We're on the surface.")),
        (15, ("LMP", "Contact."), ("CDR", "Okay, Houston. The Falcon is on the plain")),
        (16, ("LMP", "Contact. Stop."), ("LMP", "Old Orion is finally here, Houston.")),
        (17, ("LMP", "Contact."), ("CDR", "Okay, Houston. The Challenger has landed!")),
    ],
)
def test_the_famous_lines_are_at_the_right_moment(
    number: int, contact: tuple[str, str], landed_call: tuple[str, str]
) -> None:
    [landing] = [item for item in LANDINGS if item.site == f"apollo{number}"]
    mission = build_mission(landing)

    def is_said_at(time: int, words: tuple[str, str]) -> bool:
        speaker, text = words
        return any(
            line["time"] == time
            and line["speaker"] == speaker
            and line["text"].startswith(text)
            for line in mission["utterances"]
        )

    assert is_said_at(mission["landing"], contact)
    assert is_said_at(mission["landed_call"], landed_call)


@pytest.mark.parametrize("landing", LANDINGS, ids=lambda landing: landing.id)
def test_every_transcript_is_complete(landing: Landing) -> None:
    mission = build_mission(landing)
    lines = mission["utterances"]

    assert len(lines) > 150
    assert all(line["text"].strip() == line["text"] != "" for line in lines)
    assert {"CDR", "LMP", "CC"} <= {line["speaker"] for line in lines}
    # No long silence without a reason: the longest real one is under a minute and a half.
    times = [0, *(line["time"] for line in lines), mission["duration"]]
    assert max(after - before for before, after in pairwise(times)) < 90
    # Each page says "GO for landing" in its own way, but all crews hear it.
    assert any("for landing" in line["text"] for line in lines)


def test_writes_json(tmp_path: Path) -> None:
    write_mission({"id": "test", "text": "3½"}, tmp_path)

    text = (tmp_path / "missions" / "test.json").read_text(encoding="utf-8")
    assert json.loads(text) == {"id": "test", "text": "3½"}
