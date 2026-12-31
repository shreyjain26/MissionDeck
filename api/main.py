from fastapi import FastAPI

from api.routers import health

app = FastAPI(title="MissionDeck API")
app.include_router(health.router)
