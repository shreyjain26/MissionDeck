import hashlib
from pathlib import Path

import pytest

from pipeline.download import Source, fetch


def make_source(tmp_path: Path, sha256: str) -> Source:
    remote = tmp_path / "remote.csv"
    remote.write_bytes(b"real data")
    return Source("stars.csv", remote.as_uri(), sha256)


GOOD_SHA = hashlib.sha256(b"real data").hexdigest()


def test_downloads_once_then_reuses_the_file(tmp_path: Path) -> None:
    source = make_source(tmp_path, GOOD_SHA)
    path = fetch(source, tmp_path / "raw")
    assert path.read_bytes() == b"real data"

    (tmp_path / "remote.csv").unlink()  # a second download would now fail
    assert fetch(source, tmp_path / "raw") == path


def test_replaces_a_damaged_file(tmp_path: Path) -> None:
    (tmp_path / "stars.csv").write_bytes(b"half a downl")

    path = fetch(make_source(tmp_path, GOOD_SHA), tmp_path)

    assert path.read_bytes() == b"real data"


def test_rejects_unexpected_content(tmp_path: Path) -> None:
    with pytest.raises(ValueError, match="not the file we expected"):
        fetch(make_source(tmp_path, "wrong"), tmp_path / "raw")

    assert not (tmp_path / "raw" / "stars.csv").exists()
