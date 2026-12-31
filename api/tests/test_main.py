from fastapi.testclient import TestClient

from api.main import app


def test_unknown_address_returns_404() -> None:
    assert TestClient(app).get("/no-such-page").status_code == 404
