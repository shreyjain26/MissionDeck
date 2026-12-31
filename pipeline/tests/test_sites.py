import json
from pathlib import Path

from pipeline.sites import write_sites


def test_writes_the_six_landing_sites(tmp_path: Path) -> None:
    write_sites(tmp_path)
    sites = json.loads((tmp_path / "sites.json").read_text(encoding="utf-8"))

    assert [site["mission"] for site in sites] == [
        f"Apollo {number}" for number in (11, 12, 14, 15, 16, 17)
    ]
    assert len({site["id"] for site in sites}) == 6
    # Every crew landed on the near side, within reach of the equator.
    assert all(abs(site["lat"]) < 30 and abs(site["lon"]) < 35 for site in sites)
