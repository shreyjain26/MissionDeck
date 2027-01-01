import pytest
from fastapi.testclient import TestClient

LANDING = "/missions/apollo11-landing"


def test_mission(client: TestClient) -> None:
    mission = client.get(LANDING).json()

    assert mission["title"] == "Apollo 11 landing"
    assert mission["site"]["name"] == "Sea of Tranquility"
    assert mission["speakers"]["CC"]["name"] == "Charlie Duke"
    assert mission["landing"] == 1070


def test_all_utterances(client: TestClient) -> None:
    lines = client.get(f"{LANDING}/utterances").json()

    assert len(lines) == 191
    assert [line["time"] for line in lines] == sorted(line["time"] for line in lines)


def test_utterances_between_two_moments(client: TestClient) -> None:
    everything = client.get(f"{LANDING}/utterances").json()
    first, last = everything[10]["time"], everything[20]["time"]
    lines = client.get(f"{LANDING}/utterances?from={first}&to={last}").json()

    # Both ends are included.
    assert lines == [line for line in everything if first <= line["time"] <= last]
    assert len(lines) >= 11


@pytest.mark.parametrize("path", ["", "/utterances"])
def test_unknown_mission_returns_404(client: TestClient, path: str) -> None:
    assert client.get(f"/missions/apollo99{path}").status_code == 404


def test_a_time_that_is_not_a_number_is_refused(client: TestClient) -> None:
    assert client.get(f"{LANDING}/utterances?from=noon").status_code == 422
