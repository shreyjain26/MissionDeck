"""Step 1.6: joins NASA's landing recordings into one Opus file.

The output runs exactly in step with mission time, so the app needs one clock.
"""

from dataclasses import dataclass
from pathlib import Path

import av
import numpy as np

SAMPLE_RATE = 48_000
BIT_RATE = 32_000  # plenty for 1969 radio
FRAME_SIZE = 960  # 20 ms, the usual Opus frame
EFFORT = "3"  # of 10; higher is much slower and no better for this recording


@dataclass(frozen=True)
class Clip:
    path: Path
    start: float  # mission time of the first sample, in seconds
    # How much mission time the clip covers. Old tapes don't always run at the
    # right speed, so this can differ from the length of the file.
    lasts: float


def read_audio(path: Path) -> np.ndarray:
    """Decode a file to one channel of 16-bit samples."""
    resampler = av.AudioResampler(format="s16", layout="mono", rate=SAMPLE_RATE)
    with av.open(str(path)) as container:
        chunks = [
            chunk.to_ndarray()[0]
            for frame in [*container.decode(audio=0), None]
            for chunk in resampler.resample(frame)
        ]
    return np.concatenate(chunks)


def join_clips(clips: list[Clip], start: float, end: float) -> np.ndarray:
    """Lay the clips along mission time, with silence in any gap."""
    times = start + np.arange(round((end - start) * SAMPLE_RATE)) / SAMPLE_RATE
    joined = np.zeros(len(times), dtype=np.int16)
    for clip in clips:
        samples = read_audio(clip.path)
        inside = (times >= clip.start) & (times < clip.start + clip.lasts)
        wanted = (times[inside] - clip.start) / clip.lasts * len(samples)
        joined[inside] = np.interp(wanted, np.arange(len(samples)), samples)
    return joined


def write_opus(samples: np.ndarray, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with av.open(str(path), "w", format="ogg") as container:
        stream = container.add_stream(
            "libopus",
            rate=SAMPLE_RATE,
            layout="mono",
            options={"compression_level": EFFORT},
        )
        stream.codec_context.bit_rate = BIT_RATE
        for position in range(0, len(samples), FRAME_SIZE):
            chunk = samples[position : position + FRAME_SIZE].reshape(1, -1)
            frame = av.AudioFrame.from_ndarray(chunk, format="s16", layout="mono")
            frame.sample_rate = SAMPLE_RATE
            frame.pts = position
            container.mux(stream.encode(frame))
        container.mux(stream.encode(None))
