from pathlib import Path

import pytest
from PIL import Image

from pipeline.textures import (
    write_saturn_rings,
    write_textures,
    write_uranus_rings,
)


def test_writes_both_sizes_the_right_way_up(tmp_path: Path) -> None:
    source = Image.new("RGB", (400, 200), "red")
    source.paste("blue", (0, 100, 400, 200))  # blue southern half
    source.save(tmp_path / "map.png")

    write_textures("mars", tmp_path / "map.png", tmp_path)

    for label, size in {"2k": (2048, 1024), "4k": (4096, 2048)}.items():
        with Image.open(tmp_path / "textures" / f"mars_{label}.webp") as image:
            assert image.size == size
            red, _, blue = image.getpixel((10, 10))
            assert red > 200 and blue < 50
            red, _, blue = image.getpixel((10, size[1] - 10))
            assert blue > 200 and red < 50


def test_rings_are_see_through_strips(tmp_path: Path) -> None:
    (tmp_path / "textures").mkdir()
    source = Image.new("RGBA", (800, 50), (200, 180, 150, 128))
    source.save(tmp_path / "rings.png")
    write_saturn_rings(tmp_path / "rings.png", tmp_path)
    write_uranus_rings(tmp_path)

    with Image.open(tmp_path / "textures" / "saturn_rings.png") as image:
        assert image.size == (2048, 4)
        assert image.getpixel((1000, 2)) == pytest.approx((200, 180, 150, 128), abs=2)
    with Image.open(tmp_path / "textures" / "uranus_rings.png") as image:
        solid = [image.getpixel((x, 2))[3] for x in range(image.width)]
    # The widest gap-free ring, epsilon, is near the outer edge; most of the strip is empty.
    assert max(solid) == solid[int((51_149 - 41_000) / 11_000 * 2048)] == 230
    assert solid.count(0) > 1500
