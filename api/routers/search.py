import re
from typing import Annotated

from fastapi import APIRouter, Query

from api.database import Database
from api.models import SearchResult

MOST_RESULTS = 20

router = APIRouter()


@router.get("/search")
def search(
    database: Database, q: Annotated[str, Query(max_length=100)] = ""
) -> list[SearchResult]:
    """Lines that contain every word, best match first."""
    words = to_fts_query(q)
    if not words:
        return []
    rows = database.execute(
        """
        SELECT missions.id AS mission, missions.title AS mission_title, missions.site,
               utterances.time, missions.start + utterances.time AS mission_time,
               json_extract(missions.speakers, '$.' || utterances.speaker || '.name')
                   AS speaker_name,
               snippet(utterances_search, 0, '', '', '…', 16) AS snippet
        FROM utterances_search
        JOIN utterances ON utterances.id = utterances_search.rowid
        JOIN missions ON missions.id = utterances.mission
        WHERE utterances_search MATCH ?
        ORDER BY rank, utterances.id
        LIMIT ?
        """,
        [words, MOST_RESULTS],
    )
    return [SearchResult(**dict(row)) for row in rows]


def to_fts_query(text: str) -> str:
    """Turn what someone typed into a safe search for SQLite.

    SQLite's search has its own language (AND, NEAR, *, quotes). Keeping only the words,
    each in quotes, means no typed text can be an error or a command. The star lets the
    last word be half typed: "tranq" finds "Tranquility".
    """
    words = re.findall(r"\w+", text)
    if not words:
        return ""
    return " ".join(f'"{word}"' for word in words) + "*"
