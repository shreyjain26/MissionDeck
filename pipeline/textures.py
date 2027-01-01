"""Step 1.5: resizes the planet maps to 2K and 4K, and makes the ring pictures.

Every map is a flat rectangle twice as wide as it is tall, with longitude 0 in
the middle and north at the top.
"""

from pathlib import Path

from PIL import Image, ImageDraw

WIDTHS = {"2k": 2048, "4k": 4096}
QUALITY = 82  # WebP looks the same as the JPEGs we had, at about half the size

# A ring picture is one thin strip, from the inner edge (left) to the outer edge (right).
RING_SIZE = (2048, 4)

# Uranus's main rings: distance from its centre in km, and how solid they look. The real
# ones are only 2 to 100 km wide, so ours are drawn wider, or nobody could see them.
URANUS_RINGS_KM = (41_000, 52_000)
URANUS_RINGS = [
    (41_837, 90),
    (42_234, 90),
    (42_571, 90),
    (44_718, 130),
    (45_661, 130),
    (47_176, 90),
    (47_627, 120),
    (48_300, 130),
    (51_149, 230),
]
URANUS_RING_WIDTH_KM = 90


def write_textures(body: str, source: Path, out_dir: Path) -> None:
    folder = out_dir / "textures"
    folder.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        colour = image.convert("RGB")
    for label, width in WIDTHS.items():
        resized = colour.resize((width, width // 2), Image.Resampling.LANCZOS)
        resized.save(folder / f"{body}_{label}.webp", quality=QUALITY)


def write_saturn_rings(source: Path, out_dir: Path) -> None:
    with Image.open(source) as image:
        strip = image.convert("RGBA").resize(RING_SIZE, Image.Resampling.LANCZOS)
    strip.save(out_dir / "textures" / "saturn_rings.png")


def write_uranus_rings(out_dir: Path) -> None:
    strip = Image.new("RGBA", RING_SIZE, (150, 160, 170, 0))
    draw = ImageDraw.Draw(strip)
    inner, outer = URANUS_RINGS_KM
    scale = RING_SIZE[0] / (outer - inner)
    for distance, solid in URANUS_RINGS:
        left = (distance - URANUS_RING_WIDTH_KM / 2 - inner) * scale
        right = (distance + URANUS_RING_WIDTH_KM / 2 - inner) * scale
        draw.rectangle((left, 0, right, RING_SIZE[1]), fill=(150, 160, 170, solid))
    strip.save(out_dir / "textures" / "uranus_rings.png")
