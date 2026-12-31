import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from api.database import database_path, open_database
from api.main import app


def test_cannot_be_written_to(database_file: Path) -> None:
    connections = open_database(database_file)  # kept, or Python closes it early
    database = next(connections)
    with pytest.raises(sqlite3.OperationalError, match="readonly"):
        database.execute("DELETE FROM sites")


def test_says_so_when_it_has_not_been_built(tmp_path: Path) -> None:
    app.dependency_overrides[database_path] = lambda: tmp_path / "missing.db"
    try:
        response = TestClient(app).get("/destinations")
    finally:
        app.dependency_overrides.clear()
    assert response.status_code == 503
    assert not (tmp_path / "missing.db").exists()


def test_the_path_can_be_changed(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MISSIONDECK_DB", "/somewhere/else.db")
    assert database_path() == Path("/somewhere/else.db")
