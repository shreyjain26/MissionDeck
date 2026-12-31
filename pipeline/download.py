"""Downloads the raw catalogues into data/raw/, once."""

import hashlib
import urllib.request
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Source:
    filename: str
    url: str
    sha256: str


# Each URL points at one exact commit, so the same data arrives every time.
# Licences and credits are in docs/DATA_SOURCES.md.
HYG = Source(
    filename="hygdata_v41.csv",
    url=(
        "https://raw.githubusercontent.com/astronexus/HYG-Database/"
        "c7f7f883fe678cc7680169a50ccd7dcc49b060ce/hyg/CURRENT/hygdata_v41.csv"
    ),
    sha256="d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd",
)
CONSTELLATION_LINES = Source(
    filename="ConstellationLines.csv",
    url=(
        "https://raw.githubusercontent.com/MarcvdSluys/ConstellationLines/"
        "158ea7c588dd78a295dc977326e72ad29004d8eb/ConstellationLines.csv"
    ),
    sha256="4a723a979c2fe9ea2984a7515b4caab85ff2160adebfe25ac9694e2a928a301d",
)


def fetch(source: Source, raw_dir: Path) -> Path:
    """Return the path of the source file, downloading it if needed."""
    path = raw_dir / source.filename
    if path.exists() and _sha256(path.read_bytes()) == source.sha256:
        return path

    print(f"Downloading {source.filename}")
    with urllib.request.urlopen(source.url, timeout=60) as response:
        content = response.read()
    if _sha256(content) != source.sha256:
        raise ValueError(f"{source.filename} is not the file we expected")

    raw_dir.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    return path


def _sha256(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()
