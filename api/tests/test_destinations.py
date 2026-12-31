from fastapi.testclient import TestClient


def test_lists_destinations_in_the_pipelines_order(client: TestClient) -> None:
    response = client.get("/destinations")

    assert response.status_code == 200
    moon, earth = response.json()
    assert [moon["id"], earth["id"]] == ["moon", "earth"]
    assert moon["arrival_km"] == [1.5, 2.0, 3.0]
    assert moon["constellation"] is None
