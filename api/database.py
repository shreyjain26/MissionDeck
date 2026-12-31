"""Opens the SQLite file that the pipeline builds. The API never writes to it."""

import os
import sqlite3
from collections.abc import Iterator
from pathlib import Path
from typing import Annotated

from fastapi import Depends, HTTPException

DEFAULT_PATH = Path(__file__).parents[1] / "data" / "api" / "missiondeck.db"


def database_path() -> Path:
    return Path(os.environ.get("MISSIONDECK_DB", DEFAULT_PATH))


def open_database(
    path: Annotated[Path, Depends(database_path)],
) -> Iterator[sqlite3.Connection]:
    """One connection per request, closed again afterwards."""
    if not path.exists():
        raise HTTPException(503, "The database is missing. Build it with the pipeline.")
    # FastAPI may use two threads for one request, but never both at the same time.
    database = sqlite3.connect(
        f"{path.resolve().as_uri()}?mode=ro", uri=True, check_same_thread=False
    )
    database.row_factory = sqlite3.Row
    try:
        yield database
    finally:
        database.close()


Database = Annotated[sqlite3.Connection, Depends(open_database)]
