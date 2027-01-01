from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from api.database import database_path
from api.main import app
from pipeline.database import write_database
from pipeline.landings import LANDINGS
from pipeline.sites import SITES
from pipeline.transcript import build_mission

ROUTES = [
    {
        "id": id_,
        "kind": "body",
        "group": "Solar system",
        "name": id_.title(),
        "fact": "A fact.",
        "arrival_km": [1.5, 2.0, 3.0],
        "look_at_km": [0.1, 0.0, 0.0],
        "radius_km": 1000.0,
        "constellation": None,
    }
    for id_ in ("moon", "earth")
]


@pytest.fixture(scope="session")
def database_file(tmp_path_factory: pytest.TempPathFactory) -> Path:
    """A small database with the real transcripts, so no downloads are needed."""
    path = tmp_path_factory.mktemp("database") / "test.db"
    missions = [build_mission(landing) for landing in LANDINGS]
    write_database(path, ROUTES, SITES, missions)
    return path


@pytest.fixture
def client(database_file: Path):
    app.dependency_overrides[database_path] = lambda: database_file
    yield TestClient(app)
    app.dependency_overrides.clear()
