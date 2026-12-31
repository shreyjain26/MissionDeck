from fastapi import APIRouter

from api.models import Health

router = APIRouter()


@router.get("/health")
def get_health() -> Health:
    return Health(status="ok")
