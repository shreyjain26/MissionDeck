import pytest
from fastapi.testclient import TestClient

from api.routers.search import to_fts_query


def test_finds_the_famous_line(client: TestClient) -> None:
    results = client.get("/search", params={"q": "Tranquility"}).json()

    [line] = [result for result in results if "Base here" in result["snippet"]]
    assert line["speaker_name"] == "Neil Armstrong"
    assert line["mission"] == "apollo11-landing"
    assert line["site"] == "apollo11"
    # "Houston, Tranquility Base here" came 102 hours and 45 minutes after launch.
    assert 102 * 60 + 45 <= line["mission_time"] / 60 < 102 * 60 + 47


@pytest.mark.parametrize("q", ["tranq", "TRANQUILITY", "tranquility base"])
def test_half_typed_words_and_capitals_work(client: TestClient, q: str) -> None:
    assert client.get("/search", params={"q": q}).json()


def test_every_word_must_be_in_the_line(client: TestClient) -> None:
    assert client.get("/search", params={"q": "tranquility xylophone"}).json() == []


@pytest.mark.parametrize("q", ["", "   ", "?!", '"', "*"])
def test_an_empty_search_finds_nothing(client: TestClient, q: str) -> None:
    response = client.get("/search", params={"q": q})
    assert (response.status_code, response.json()) == (200, [])


@pytest.mark.parametrize("q", ['go"', "NOT", "go OR", "text:go", "go NEAR(", "'; DROP"])
def test_search_commands_are_treated_as_words(client: TestClient, q: str) -> None:
    assert client.get("/search", params={"q": q}).status_code == 200


def test_there_is_a_limit(client: TestClient) -> None:
    assert len(client.get("/search", params={"q": "the"}).json()) == 20
    assert client.get("/search", params={"q": "a" * 101}).status_code == 422


def test_query_text() -> None:
    assert to_fts_query("Eagle has") == '"Eagle" "has"*'
