import importlib

import pytest
from fastapi.testclient import TestClient

import api.main


@pytest.fixture
def reload_with(monkeypatch: pytest.MonkeyPatch):
    def reload(origins: str) -> TestClient:
        monkeypatch.setenv("ALLOWED_ORIGINS", origins)
        return TestClient(importlib.reload(api.main).app)

    yield reload
    monkeypatch.undo()
    importlib.reload(api.main)


def test_only_listed_websites_may_read_the_api(reload_with) -> None:
    client = reload_with("https://deck.example,https://other.example")

    def allowed(origin: str) -> str | None:
        answer = client.get("/health", headers={"Origin": origin})
        return answer.headers.get("access-control-allow-origin")

    assert allowed("https://deck.example") == "https://deck.example"
    assert allowed("https://stranger.example") is None


def test_nobody_is_allowed_by_default(reload_with) -> None:
    answer = reload_with("").get("/health", headers={"Origin": "https://a.example"})
    assert "access-control-allow-origin" not in answer.headers
