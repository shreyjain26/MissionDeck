from fastapi import FastAPI

from api.routers import destinations, health, missions, search

app = FastAPI(title="MissionDeck API")
app.include_router(health.router)
app.include_router(destinations.router)
app.include_router(missions.router)
app.include_router(search.router)
