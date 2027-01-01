"""Downloads the raw source files into data/raw/, once."""

import hashlib
import ssl
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import certifi


@dataclass(frozen=True)
class Source:
    filename: str
    url: str
    sha256: str


# The checksum makes sure the same data arrives every time.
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

EPHEMERIS = Source(
    filename="de421.bsp",
    url="https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de421.bsp",
    sha256="a20a7139da04cbc462454634918e9a9ca69127044e2cc9d4f9c16e238d2deedc",
)
EARTH_MAP = Source(
    filename="earth.jpg",
    url=(
        "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/"
        "bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg"
    ),
    sha256="4f4240673a3a1b173d61b92ca4b07bac5fd17059ea5f725ba6da5a9c5386b7ba",
)
MOON_MAP = Source(
    filename="moon.tif",
    url=(
        "https://assets.science.nasa.gov/content/dam/science/cds/svs/"
        "a000000/a004700/a004720/lroc_color_poles_4k.tif"
    ),
    sha256="918649a7f8ed2f1329b2cd95bb0d25483befdcb60ae1a66db681a637cc21344f",
)
MARS_MAP = Source(
    filename="mars.jpg",
    url="https://www.solarsystemscope.com/textures/download/8k_mars.jpg",
    sha256="4cc52149924abc6ae507d63032f994e1d42a55cb82c09e002d1a567ff66c23ee",
)
SOLAR_SYSTEM_SCOPE = "https://www.solarsystemscope.com/textures/download/"
MERCURY_MAP = Source(
    filename="mercury.jpg",
    url=SOLAR_SYSTEM_SCOPE + "8k_mercury.jpg",
    sha256="5c8bd885ae3571c6ba2cd34b3446b9c6d767e314bf0ee8c1d5c147cadd388fc3",
)
VENUS_MAP = Source(
    filename="venus.jpg",
    url=SOLAR_SYSTEM_SCOPE + "4k_venus_atmosphere.jpg",
    sha256="a14aeba3c6ad7a56f989bb32008dec548077aeded420495b34df98f2dc14ba91",
)
JUPITER_MAP = Source(
    filename="jupiter.jpg",
    url=SOLAR_SYSTEM_SCOPE + "8k_jupiter.jpg",
    sha256="0bd844bf20822c4e3e80882b077859833c0dac44c7e4e1e0cd63d1b1b6d43085",
)
SATURN_MAP = Source(
    filename="saturn.jpg",
    url=SOLAR_SYSTEM_SCOPE + "8k_saturn.jpg",
    sha256="0d39a4a490c87c3edabe00a3881a29bb3418364178c79c534fe0986e97e09853",
)
SATURN_RINGS = Source(
    filename="saturn_rings.png",
    url=SOLAR_SYSTEM_SCOPE + "8k_saturn_ring_alpha.png",
    sha256="f1f826933c9ff87d64ecf0518d6256b8ed990b003722794f67e96e3d2b876ae4",
)
URANUS_MAP = Source(
    filename="uranus.jpg",
    url=SOLAR_SYSTEM_SCOPE + "2k_uranus.jpg",
    sha256="d15239d46f82d3ea13d2b260b5b29b2a382f42f2916dae0694d0387b1204a09d",
)
NEPTUNE_MAP = Source(
    filename="neptune.jpg",
    url=SOLAR_SYSTEM_SCOPE + "2k_neptune.jpg",
    sha256="cb42ea82709741d28b0af44d8b283cbc6dbd0c521a7f0e1e1e010ade00977df6",
)
APOLLO_11_AUDIO_1 = Source(
    filename="a11a1021133-3114.mp3",
    url="https://apollojournals.org/alsj/a11/a11a1021133-3114.mp3",
    sha256="cb2accc8fb90303435f0681510b2c1e49b4aab65187954e0b2858997433a13bd",
)
APOLLO_11_AUDIO_2 = Source(
    filename="a11a1023114-4746.mp3",
    url="https://apollojournals.org/alsj/a11/a11a1023114-4746.mp3",
    sha256="f08a8f45ffe6effcde4954924de5414a63111e1fa33322646dccfbcc8f17ac83",
)
JOURNAL = "https://apollojournals.org/alsj/"
APOLLO_12_AUDIO = Source(
    filename="a12a.1101331.mp3",
    url=JOURNAL + "a12/a12a.1101331.mp3",
    sha256="39e3bf1bb29feda7de75d27e222cf0d395f3f36dfebd214225612561ecb011a5",
)
APOLLO_14_AUDIO_1 = Source(
    filename="a14a_1075837.mp3",
    url=JOURNAL + "a14/a14a_1075837.mp3",
    sha256="5b5203c3dddda24b59a0cc39fe168c7c56ad1fb779bc92fdb0d126b20179a42e",
)
APOLLO_14_AUDIO_2 = Source(
    filename="a14a_1081524.mp3",
    url=JOURNAL + "a14/a14a_1081524.mp3",
    sha256="ea0f0715011111acd1d203a1130f805874556f8bd6c7614004af1187509e114b",
)
APOLLO_15_AUDIO = Source(
    filename="a15a1042610.mp3",
    url=JOURNAL + "a15/a15a1042610.mp3",
    sha256="1777f12797ac184302ceb304057b5be3ea6ed1df7e0b512504e513ee69631678",
)
APOLLO_16_AUDIO_1 = Source(
    filename="a16a1041309.mp3",
    url=JOURNAL + "a16/a16a1041309.mp3",
    sha256="e3ec77e8a8d6e1a219a8cc15c8ccd2ffc2b4b9904b5585d68cb482444b5b7c9e",
)
APOLLO_16_AUDIO_2 = Source(
    filename="a16a1042126.mp3",
    url=JOURNAL + "a16/a16a1042126.mp3",
    sha256="87224ed5662e79e8e87981ab481598de1c29603f2d72736fedb9722d5a3e216e",
)
APOLLO_16_AUDIO_3 = Source(
    filename="a16a1043116.mp3",
    url=JOURNAL + "a16/a16a1043116.mp3",
    sha256="6db5d5afb701092acd32ab226e88e25a9a88aab3126db29adb8d9fdc8c2daae2",
)
APOLLO_17_AUDIO_1 = Source(
    filename="a17a_1124856_to_1130348.mp3",
    url=JOURNAL + "a17/a17a_1124856_to_1130348.mp3",
    sha256="31f0d9116eb7e1874f99a18e773dfaec6dc9eb810041962a913dcc486595cde3",
)
APOLLO_17_AUDIO_2 = Source(
    filename="A17_landing_rec_from_Net_1_at_HSK.mp3",
    url=JOURNAL + "a17/A17_landing_rec_from_Net_1_at_HSK.mp3",
    sha256="8177fed940f773342c9e0468ac235216f751f449689aefa0e719bf86d3b0bb6d",
)


def fetch(source: Source, raw_dir: Path) -> Path:
    """Return the path of the source file, downloading it if needed."""
    path = raw_dir / source.filename
    if path.exists() and _sha256(path.read_bytes()) == source.sha256:
        return path

    print(f"Downloading {source.filename}")
    # certifi's certificate list is needed for NASA JPL's server.
    context = ssl.create_default_context(cafile=certifi.where())
    with urllib.request.urlopen(source.url, timeout=60, context=context) as response:
        content = response.read()
    if _sha256(content) != source.sha256:
        raise ValueError(f"{source.filename} is not the file we expected")

    raw_dir.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    return path


def _sha256(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()
