"""Step 1.5: resizes the planet maps to 2K and 4K.

Every map is a flat rectangle twice as wide as it is tall, with longitude 0 in
the middle and north at the top.
"""

from pathlib import Path

from PIL import Image

WIDTHS = {"2k": 2048, "4k": 4096}
JPEG_QUALITY = 88


def write_textures(body: str, source: Path, out_dir: Path) -> None:
    folder = out_dir / "textures"
    folder.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        colour = image.convert("RGB")
    for label, width in WIDTHS.items():
        resized = colour.resize((width, width // 2), Image.Resampling.LANCZOS)
        resized.save(folder / f"{body}_{label}.jpg", quality=JPEG_QUALITY)
