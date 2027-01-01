import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routers import destinations, health, missions, search

app = FastAPI(title="MissionDeck API")
# A browser only lets a website read from another address if that address allows it. List the
# websites in ALLOWED_ORIGINS, with commas between them. Nothing is needed in development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o],
    allow_methods=["GET"],
)
app.include_router(health.router)
app.include_router(destinations.router)
app.include_router(missions.router)
app.include_router(search.router)
