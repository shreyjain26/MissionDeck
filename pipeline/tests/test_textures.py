from pathlib import Path

from PIL import Image

from pipeline.textures import write_textures


def test_writes_both_sizes_the_right_way_up(tmp_path: Path) -> None:
    source = Image.new("RGB", (400, 200), "red")
    source.paste("blue", (0, 100, 400, 200))  # blue southern half
    source.save(tmp_path / "map.png")

    write_textures("mars", tmp_path / "map.png", tmp_path)

    for label, size in {"2k": (2048, 1024), "4k": (4096, 2048)}.items():
        with Image.open(tmp_path / "textures" / f"mars_{label}.jpg") as image:
            assert image.size == size
            red, _, blue = image.getpixel((10, 10))
            assert red > 200 and blue < 50
            red, _, blue = image.getpixel((10, size[1] - 10))
            assert blue > 200 and red < 50
