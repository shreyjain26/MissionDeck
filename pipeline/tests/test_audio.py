from pathlib import Path

import numpy as np
import pytest

from pipeline.audio import SAMPLE_RATE, Clip, join_clips, read_audio, write_opus


def tone(seconds: float, start: float = 0) -> np.ndarray:
    """A 440 Hz tone that is silent until `start`."""
    times = np.arange(round(seconds * SAMPLE_RATE)) / SAMPLE_RATE
    wave = 12_000 * np.sin(2 * np.pi * 440 * times) * (times >= start)
    return wave.astype(np.int16)


def loudness(samples: np.ndarray, start: float, end: float) -> float:
    part = samples[int(start * SAMPLE_RATE) : int(end * SAMPLE_RATE)]
    return float(np.abs(part.astype(float)).mean())


def test_opus_round_trip(tmp_path: Path) -> None:
    path = tmp_path / "missions" / "tone.opus"
    write_opus(tone(2.01, start=1), path)

    samples = read_audio(path)

    assert path.read_bytes()[:4] == b"OggS"
    assert len(samples) / SAMPLE_RATE == pytest.approx(2.01, abs=0.03)
    assert loudness(samples, 0.1, 0.9) < 100
    assert loudness(samples, 1.1, 1.9) > 5_000


def test_clips_land_at_the_right_mission_time(tmp_path: Path) -> None:
    path = tmp_path / "tone.opus"
    write_opus(tone(1), path)

    joined = join_clips([Clip(path, 100, 1), Clip(path, 102, 1)], start=100, end=103)

    assert len(joined) == 3 * SAMPLE_RATE
    assert loudness(joined, 0.1, 0.9) > 5_000
    assert loudness(joined, 1.1, 1.9) == 0  # the gap between the clips
    assert loudness(joined, 2.1, 2.9) > 5_000


def test_a_fast_tape_is_slowed_down(tmp_path: Path) -> None:
    path = tmp_path / "tone.opus"
    write_opus(tone(2, start=1), path)  # the tone starts halfway through

    joined = join_clips([Clip(path, start=0, lasts=4)], start=0, end=4)

    assert loudness(joined, 0.2, 1.8) < 100
    assert loudness(joined, 2.2, 3.8) > 5_000
