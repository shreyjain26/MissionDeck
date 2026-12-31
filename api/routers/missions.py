import json
import sqlite3
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from api.database import Database
from api.models import Mission, Site, Utterance

router = APIRouter(prefix="/missions/{mission_id}")


@router.get("")
def get_mission(mission_id: str, database: Database) -> Mission:
    row = _find_mission(database, mission_id)
    site = database.execute("SELECT * FROM sites WHERE id = ?", [row["site"]])
    return Mission(
        **dict(row)
        | {
            "site": Site(**dict(site.fetchone())),
            "speakers": json.loads(row["speakers"]),
        }
    )


@router.get("/utterances")
def get_utterances(
    mission_id: str,
    database: Database,
    from_: Annotated[int, Query(alias="from", ge=0, le=1_000_000)] = 0,
    to: Annotated[int, Query(ge=0, le=1_000_000)] = 1_000_000,
) -> list[Utterance]:
    """What was said between two moments, in seconds into the recording."""
    _find_mission(database, mission_id)
    rows = database.execute(
        "SELECT time, speaker, text FROM utterances"
        " WHERE mission = ? AND time BETWEEN ? AND ? ORDER BY time, id",
        [mission_id, from_, to],
    )
    return [Utterance(**dict(row)) for row in rows]


def _find_mission(database: sqlite3.Connection, mission_id: str) -> sqlite3.Row:
    query = "SELECT * FROM missions WHERE id = ?"
    row = database.execute(query, [mission_id]).fetchone()
    if row is None:
        raise HTTPException(404, "There is no mission with that id")
    return row
