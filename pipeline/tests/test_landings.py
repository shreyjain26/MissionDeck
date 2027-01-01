import pytest

from pipeline.landings import LANDINGS, Landing
from pipeline.sites import SITES
from pipeline.transcript import to_seconds


def test_every_landing_site_has_a_recording() -> None:
    assert [landing.site for landing in LANDINGS] == [site["id"] for site in SITES]


@pytest.mark.parametrize("landing", LANDINGS, ids=lambda landing: landing.id)
def test_the_recordings_cover_the_whole_landing(landing: Landing) -> None:
    covered = to_seconds(landing.start)
    for recording in landing.recordings:
        start = to_seconds(recording.start)
        assert start < covered + 2, "a gap of two seconds or more"
        covered = start + recording.lasts
    assert covered >= to_seconds(landing.end) - 2


@pytest.mark.parametrize("landing", LANDINGS, ids=lambda landing: landing.id)
def test_moments_are_in_order(landing: Landing) -> None:
    moments = [landing.start, landing.contact, landing.landed_call, landing.end]
    assert [to_seconds(m) for m in moments] == sorted(to_seconds(m) for m in moments)
