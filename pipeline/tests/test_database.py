import json
import sqlite3
from pathlib import Path

from pipeline.database import write_database

SITE = {"id": "s", "name": "Plain", "mission": "Test 1", "date": "1969-01-01"}
SITE |= {"lat": 1.0, "lon": 2.0, "description": "Flat."}
ROUTE = {"id": "r", "kind": "body", "group": "Here", "name": "R", "fact": "Round."}
ROUTE |= {"arrival_km": [1, 2, 3], "look_at_km": [0, 0, 0], "radius_km": None}
ROUTE |= {"constellation": None}
MISSION = {"id": "m", "title": "Test", "site": "s", "start": 5, "duration": 9}
MISSION |= {"landing": 6, "landed_call": 7}
MISSION |= {"audio": "m.opus", "speakers": {"A": {"name": "Ann"}}}
MISSION |= {"utterances": [{"time": 1, "speaker": "A", "text": "We landed"}]}


def test_holds_everything_and_can_be_rebuilt(tmp_path: Path) -> None:
    path = tmp_path / "new-folder" / "test.db"
    for _ in range(2):  # the second time replaces the first
        write_database(path, [ROUTE], [SITE], [MISSION])

    database = sqlite3.connect(path)
    query = "SELECT id, arrival_km, radius_km FROM destinations"
    [(id_, arrival, radius)] = database.execute(query)
    assert (id_, json.loads(arrival), radius) == ("r", [1, 2, 3], None)
    # Other forms of a word are found too.
    search = "SELECT rowid FROM utterances_search WHERE utterances_search MATCH ?"
    assert database.execute(search, ["landing"]).fetchall() == [(1,)]
    assert database.execute(search, ["orbit"]).fetchall() == []
    database.close()
