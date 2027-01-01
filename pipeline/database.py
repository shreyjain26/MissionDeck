"""Step 4.2: puts what the API serves into one SQLite file.

The API only reads this file. To change what is in it, change the pipeline and rebuild.
"""

import json
import sqlite3
from pathlib import Path

TABLES = """
CREATE TABLE sites (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, mission TEXT NOT NULL, date TEXT NOT NULL,
    lat REAL NOT NULL, lon REAL NOT NULL, description TEXT NOT NULL
);
-- Positions are JSON lists: nothing ever searches inside them.
CREATE TABLE destinations (
    position INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, kind TEXT NOT NULL,
    "group" TEXT NOT NULL, name TEXT NOT NULL, fact TEXT NOT NULL,
    arrival_km TEXT NOT NULL, look_at_km TEXT NOT NULL, radius_km REAL, constellation TEXT
);
CREATE TABLE missions (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, site TEXT NOT NULL REFERENCES sites (id),
    start INTEGER NOT NULL, duration INTEGER NOT NULL,
    landing INTEGER NOT NULL, landed_call INTEGER NOT NULL, audio TEXT NOT NULL,
    speakers TEXT NOT NULL
);
CREATE TABLE utterances (
    id INTEGER PRIMARY KEY, mission TEXT NOT NULL REFERENCES missions (id),
    time INTEGER NOT NULL, speaker TEXT NOT NULL, text TEXT NOT NULL
);
CREATE INDEX utterances_by_time ON utterances (mission, time);
-- The word index that makes searching fast. "porter" also matches other forms of a word:
-- "landing" finds "landed".
CREATE VIRTUAL TABLE utterances_search USING fts5 (
    text, content = 'utterances', content_rowid = 'id', tokenize = 'porter unicode61'
);
"""


def write_database(
    path: Path, routes: list[dict], sites: list[dict], missions: list[dict]
) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.unlink(missing_ok=True)
    database = sqlite3.connect(path)
    try:
        database.executescript(TABLES)
        _insert(database, "sites", sites)
        _insert(
            database,
            "destinations",
            [{"position": number, **route} for number, route in enumerate(routes)],
        )
        for mission in missions:
            row = dict(mission)
            utterances = row.pop("utterances")
            _insert(database, "missions", [row])
            _insert(
                database,
                "utterances",
                [{"mission": mission["id"], **utterance} for utterance in utterances],
            )
        database.execute(
            "INSERT INTO utterances_search (utterances_search) VALUES ('rebuild')"
        )
        database.commit()
    finally:
        database.close()


def _insert(database: sqlite3.Connection, table: str, rows: list[dict]) -> None:
    """Insert dictionaries whose keys are the column names. Lists become JSON."""
    columns = ", ".join(f'"{column}"' for column in rows[0])
    values = ", ".join(f":{column}" for column in rows[0])
    database.executemany(
        f"INSERT INTO {table} ({columns}) VALUES ({values})",
        [
            {
                key: json.dumps(value, ensure_ascii=False)
                if isinstance(value, list | dict)
                else value
                for key, value in row.items()
            }
            for row in rows
        ],
    )
