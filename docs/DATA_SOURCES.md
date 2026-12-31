# Data sources

Every data, texture and audio source used by MissionDeck, with its licence and required credit. Add an entry here before using a new source.

## HYG star database, version 4.1

- **Used for:** star positions, brightness, colours and names (`stars.bin`, `stars_meta.json`), and star positions behind `constellations.json`
- **Source:** [github.com/astronexus/HYG-Database](https://github.com/astronexus/HYG-Database), commit `c7f7f88`. This copy is archived; newer versions live on [Codeberg](https://codeberg.org/astronexus/hyg).
- **Licence:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Files made from it must be shared under the same licence, so the three output files above are CC BY-SA 4.0, not MIT like the code.
- **Credit:** "Star data: HYG database by David Nash (astronexus), CC BY-SA 4.0, modified"
- **What we changed:**
  - Kept stars of magnitude 6.5 or brighter, named fainter stars with a known distance, and stars needed for constellation lines. Removed the Sun.
  - Gave stars with no colour index a plain white (0.3).
  - Added an estimated radius for each star, worked out from its brightness and colour. HYG has no star sizes; ours are good to about a factor of 2.
- **Known limits:** about 200 stars have no measured distance. HYG places them 100,000 parsecs away, so their direction is right but their distance isn't.

## Constellation lines

- **Used for:** which stars to join up (`constellations.json`)
- **Source:** [github.com/MarcvdSluys/ConstellationLines](https://github.com/MarcvdSluys/ConstellationLines), commit `158ea7c`, [doi:10.5281/zenodo.10397192](https://doi.org/10.5281/zenodo.10397192)
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit:** "Constellation lines: Marc van der Sluys, hemel.waarnemen.com, CC BY 4.0, modified"
- **What we changed:** swapped Yale Bright Star IDs for our own star indices, removed repeated lines, and used the ID of the other half for seven double stars that HYG lists under one ID.

## Planet and Moon positions: JPL DE421

- **Used for:** where the Sun, Earth, Moon and Mars were (`bodies.json`)
- **Source:** [ssd.jpl.nasa.gov](https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de421.bsp), NASA Jet Propulsion Laboratory
- **Licence:** US government work, free to use
- **Credit:** "Planet positions: NASA/JPL DE421"
- **Also used:** pole and rotation formulas from the IAU Working Group on Cartographic Coordinates and Rotational Elements, 2009 report

## Apollo landing sites

- **Used for:** latitude and longitude of each lunar module (`sites.json`). The descriptions are our own.
- **Source:** [NASA Space Science Data Coordinated Archive](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html), from Wagner et al., *Icarus* 283 (2017). We use this instead of the Apollo Lunar Surface Journal because it is measured from Lunar Reconnaissance Orbiter photos, on the same DE421 grid as our Moon.
- **Licence:** US government work, free to use
- **Credit:** "Landing sites: NASA NSSDCA, from Wagner et al. (2017)"

## Earth map: Blue Marble Next Generation, July 2004

- **Used for:** `textures/earth_2k.jpg` and `textures/earth_4k.jpg`
- **Source:** NASA Earth Observatory, `world.topo.bathy.200407.3x5400x2700.jpg`
- **Licence:** NASA media, generally not copyrighted ([guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/))
- **Credit:** "Earth: NASA Earth Observatory, Blue Marble Next Generation"
- **What we changed:** resized

## Moon map: CGI Moon Kit

- **Used for:** `textures/moon_2k.jpg` and `textures/moon_4k.jpg`
- **Source:** [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720), `lroc_color_poles_4k.tif`
- **Licence:** NASA media, generally not copyrighted
- **Credit:** "Moon: NASA's Scientific Visualization Studio (Ernie Wright), LRO"
- **What we changed:** resized

## Mars map: Solar System Scope

- **Used for:** `textures/mars_2k.jpg` and `textures/mars_4k.jpg`
- **Source:** [solarsystemscope.com/textures](https://www.solarsystemscope.com/textures/), 8K Mars
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit:** "Mars: Solar System Scope, CC BY 4.0, resized"
- **What we changed:** resized

## Apollo 11 landing audio

- **Used for:** `missions/apollo11-landing.opus`, mission time 102:27:50 to 102:47:40
- **Source:** two recordings of NASA's Public Affairs loop, hosted by the [Apollo Lunar Surface Journal](https://apollojournals.org/alsj/a11/a11.landing.html) and credited there to John Stoll of NASA Johnson Space Center
- **Licence:** NASA audio, generally not copyrighted. The Journal's own corrected transcript and commentary **are** copyrighted (Eric M. Jones), so we don't use them.
- **Credit:** "Audio: NASA, courtesy of John Stoll and the Apollo Lunar Surface Journal"
- **What we changed:** joined the two recordings, converted them to mono Opus, and slowed the second by 0.3% because the tape runs fast. There is a one-second silence at 102:31:13, between the recordings.

## Apollo 11 landing transcript

- **Used for:** `pipeline/missions/apollo11-landing.csv` and `missions/apollo11-landing.json`
- **Source:** NASA's typed 1969 transcripts, from [NASA's transcript collection](https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/): the Technical Air-to-Ground Voice Transcription (pages 308 to 318) for the crew and CapCom, and the Mission Commentary (tapes 304 to 307) for the announcer
- **Licence:** US government work, free to use
- **Credit:** "Transcript: NASA"
- **What we changed:**
  - Read the words from the page scans, because the PDF's own text is full of errors. Left out lines that are only "...", and changed capitals and punctuation for easier reading.
  - Corrected a few lines using the commentary transcript and speech recognition of the recording. Each one is explained in the CSV's `note` column.
  - Timed the announcer's lines from the recording, because his transcript has no times.

## Not used: Apollo in Real Time

We don't use any files from [Apollo in Real Time](https://apolloinrealtime.org/11/). Its maintainers haven't been asked. Ask them, and record the answer here, before using their audio or transcripts.
