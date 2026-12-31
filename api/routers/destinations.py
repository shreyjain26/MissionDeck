import json

from fastapi import APIRouter

from api.database import Database
from api.models import Destination

router = APIRouter()


@router.get("/destinations")
def get_destinations(database: Database) -> list[Destination]:
    rows = database.execute("SELECT * FROM destinations ORDER BY position")
    return [
        Destination(
            **dict(row)
            | {
                "arrival_km": json.loads(row["arrival_km"]),
                "look_at_km": json.loads(row["look_at_km"]),
            }
        )
        for row in rows
    ]
