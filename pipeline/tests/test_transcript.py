import json
from pathlib import Path

import pytest

from pipeline.transcript import build_mission, to_seconds, write_mission


def write_csv(tmp_path: Path, *rows: str) -> Path:
    path = tmp_path / "transcript.csv"
    path.write_text("\n".join(["time,speaker,text,note", *rows]) + "\n")
    return path


def test_to_seconds() -> None:
    assert to_seconds("102:45:40") == 369_940


def test_times_count_from_the_start_of_the_audio(tmp_path: Path) -> None:
    path = write_csv(tmp_path, '102:28:00,CC,"Eagle, Houston.",a note')

    mission = build_mission(path)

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
        build_mission(write_csv(tmp_path, *rows))


def test_the_real_transcript_has_the_famous_lines() -> None:
    mission = build_mission()

    def said_at(mission_time: str) -> list[tuple[str, str]]:
        time = to_seconds(mission_time) - mission["start"]
        return [
            (line["speaker"], line["text"])
            for line in mission["utterances"]
            if line["time"] == time
        ]

    assert said_at("102:38:30") == [("CDR", "It's a 1202.")]
    assert said_at("102:45:40") == [("LMP", "Contact light.")]
    assert said_at("102:46:04") == [("CDR", "The Eagle has landed.")]
    assert {line["speaker"] for line in mission["utterances"]} == set(
        mission["speakers"]
    )
    assert all(line["text"].strip() for line in mission["utterances"])


def test_writes_json(tmp_path: Path) -> None:
    write_mission({"id": "test", "text": "3½"}, tmp_path)

    text = (tmp_path / "missions" / "test.json").read_text(encoding="utf-8")
    assert json.loads(text) == {"id": "test", "text": "3½"}
