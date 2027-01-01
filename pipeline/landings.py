"""The six Apollo landings: who spoke, when it happened and which recordings we join.

Times are mission time: hours, minutes and seconds since launch.
"""

from dataclasses import dataclass

from pipeline import download
from pipeline.download import Source


@dataclass(frozen=True)
class Recording:
    source: Source
    start: str
    # How many seconds of the mission it covers. Many of these tapes run slow or fast, so this
    # isn't the length of the file. Found by comparing what is said with NASA's typed times.
    lasts: float


@dataclass(frozen=True)
class Landing:
    site: str
    title: str
    start: str
    end: str
    contact: str  # the first probe touches the Moon
    landed_call: str  # the words everyone was waiting for
    commander: str
    lunar_module_pilot: str
    command_module_pilot: str
    capcom: str
    recordings: tuple[Recording, ...]  # where two overlap, the later one is used

    @property
    def id(self) -> str:
        return f"{self.site}-landing"


LANDINGS = [
    Landing(
        site="apollo11",
        title="Apollo 11 landing",
        start="102:27:50",
        end="102:47:40",
        contact="102:45:40",
        landed_call="102:46:04",  # "The Eagle has landed."
        commander="Neil Armstrong",
        lunar_module_pilot="Buzz Aldrin",
        command_module_pilot="Michael Collins",
        capcom="Charlie Duke",
        recordings=(
            Recording(download.APOLLO_11_AUDIO_1, "102:11:33", 1180),
            Recording(download.APOLLO_11_AUDIO_2, "102:31:14", 992),
        ),
    ),
    Landing(
        site="apollo12",
        title="Apollo 12 landing",
        start="110:18:50",
        end="110:34:55",
        contact="110:32:35",
        landed_call="110:32:58",  # "Good landing, Pete! Outstanding, man!"
        commander="Pete Conrad",
        lunar_module_pilot="Alan Bean",
        command_module_pilot="Dick Gordon",
        capcom="Jerry Carr",
        recordings=(Recording(download.APOLLO_12_AUDIO, "110:12:14.8", 1874.5),),
    ),
    Landing(
        site="apollo14",
        title="Apollo 14 landing",
        start="108:01:15",
        end="108:16:38",
        contact="108:15:12",
        landed_call="108:15:18",  # "We're on the surface."
        commander="Alan Shepard",
        lunar_module_pilot="Edgar Mitchell",
        command_module_pilot="Stuart Roosa",
        capcom="Fred Haise",
        recordings=(
            Recording(download.APOLLO_14_AUDIO_1, "107:58:35.3", 1010.8),
            Recording(download.APOLLO_14_AUDIO_2, "108:15:21.8", 3632.9),
        ),
    ),
    Landing(
        site="apollo15",
        title="Apollo 15 landing",
        start="104:28:10",
        end="104:44:15",
        contact="104:42:29",
        landed_call="104:42:36",  # "The Falcon is on the plain at Hadley."
        commander="David Scott",
        lunar_module_pilot="Jim Irwin",
        command_module_pilot="Al Worden",
        capcom="Edgar Mitchell",
        recordings=(Recording(download.APOLLO_15_AUDIO, "104:25:48.6", 1109.4),),
    ),
    Landing(
        site="apollo16",
        title="Apollo 16 landing",
        start="104:16:05",
        end="104:32:04",
        contact="104:29:36",
        landed_call="104:30:08",  # "Old Orion is finally here, Houston."
        commander="John Young",
        lunar_module_pilot="Charlie Duke",
        command_module_pilot="Ken Mattingly",
        capcom="Jim Irwin",
        recordings=(
            Recording(download.APOLLO_16_AUDIO_1, "104:13:09.7", 495.4),
            Recording(download.APOLLO_16_AUDIO_2, "104:21:26.2", 589.7),
            Recording(download.APOLLO_16_AUDIO_3, "104:31:16.3", 610.8),
        ),
    ),
    Landing(
        site="apollo17",
        title="Apollo 17 landing",
        start="110:08:54",
        end="110:24:20",
        contact="110:21:57",
        landed_call="110:22:12",  # "The Challenger has landed!"
        commander="Gene Cernan",
        lunar_module_pilot="Harrison Schmitt",
        command_module_pilot="Ron Evans",
        capcom="Gordon Fullerton",
        recordings=(
            Recording(download.APOLLO_17_AUDIO_1, "110:08:53.6", 903.2),
            # A clearer recording from the tracking station at Honeysuckle Creek, Australia.
            Recording(download.APOLLO_17_AUDIO_2, "110:11:17.3", 803.0),
        ),
    ),
]
