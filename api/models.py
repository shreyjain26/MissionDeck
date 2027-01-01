"""Pydantic models for everything the API returns.

The field names are the same as in the pipeline's output files.
"""

from typing import Literal

from pydantic import BaseModel

Position = tuple[float, float, float]


class Health(BaseModel):
    status: Literal["ok"]


class Site(BaseModel):
    id: str
    name: str
    mission: str
    date: str
    lat: float
    lon: float
    description: str


class Destination(BaseModel):
    """Somewhere the autopilot can go, and where the trip ends."""

    id: str
    kind: Literal["body", "site", "star", "exoplanet", "viewpoint"]
    group: str
    name: str
    fact: str
    arrival_km: Position
    look_at_km: Position
    radius_km: float | None
    constellation: str | None


class Speaker(BaseModel):
    name: str
    role: str
    side: Literal["crew", "ground"]


class Mission(BaseModel):
    id: str
    title: str
    site: Site
    start: int  # mission time when the recording starts, in seconds since launch
    duration: int
    landing: int  # seconds into the recording
    landed_call: int  # when "The Eagle has landed" is said, in the same seconds
    audio: str
    speakers: dict[str, Speaker]


class Utterance(BaseModel):
    time: int  # seconds into the recording
    speaker: str
    text: str


class SearchResult(BaseModel):
    mission: str
    mission_title: str
    site: str
    time: int  # seconds into the recording
    mission_time: int  # seconds since launch
    speaker_name: str
    snippet: str
