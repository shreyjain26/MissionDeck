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
  - For the ten stars whose planets we show, used the measured size from the NASA Exoplanet Archive (below), and added the ones HYG doesn't have.
- **Known limits:** about 200 stars have no measured distance. HYG places them 100,000 parsecs away, so their direction is right but their distance isn't.

## Constellation lines

- **Used for:** which stars to join up (`constellations.json`)
- **Source:** [github.com/MarcvdSluys/ConstellationLines](https://github.com/MarcvdSluys/ConstellationLines), commit `158ea7c`, [doi:10.5281/zenodo.10397192](https://doi.org/10.5281/zenodo.10397192)
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit:** "Constellation lines: Marc van der Sluys, hemel.waarnemen.com, CC BY 4.0, modified"
- **What we changed:** swapped Yale Bright Star IDs for our own star indices, removed repeated lines, and used the ID of the other half for seven double stars that HYG lists under one ID.

## Planet and Moon positions: JPL DE421

- **Used for:** where the Sun, the Moon and all eight planets were (`bodies.json`)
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

- **Used for:** `textures/earth_2k.webp` and `textures/earth_4k.webp`
- **Source:** NASA Earth Observatory, `world.topo.bathy.200407.3x5400x2700.jpg`
- **Licence:** NASA media, generally not copyrighted ([guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/))
- **Credit:** "Earth: NASA Earth Observatory, Blue Marble Next Generation"
- **What we changed:** resized

## Moon map: CGI Moon Kit

- **Used for:** `textures/moon_2k.webp` and `textures/moon_4k.webp`
- **Source:** [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720), `lroc_color_poles_4k.tif`
- **Licence:** NASA media, generally not copyrighted
- **Credit:** "Moon: NASA's Scientific Visualization Studio (Ernie Wright), LRO"
- **What we changed:** resized

## Maps of the other planets: Solar System Scope

- **Used for:** the 2K and 4K maps of Mercury, Venus (its clouds), Mars, Jupiter, Saturn, Uranus and Neptune, and `textures/saturn_rings.png`
- **Source:** [solarsystemscope.com/textures](https://www.solarsystemscope.com/textures/). The exact files are listed in `pipeline/download.py`.
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit:** "Mercury, Venus, Mars, Jupiter, Saturn, Uranus and Neptune: Solar System Scope, CC BY 4.0, resized"
- **What we changed:** resized

## Planets of other stars: NASA Exoplanet Archive

- **Used for:** `pipeline/exoplanets.csv`, `systems.json`, and the size and temperature of the stars those planets circle
- **Source:** [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/), Planetary Systems Composite Parameters table ([doi:10.26133/NEA13](https://doi.org/10.26133/NEA13)), downloaded 31 December 2026. The rows we use are saved in the repo, because the archive changes every week.
- **Licence:** public data, free to use. The archive asks for the acknowledgement below.
- **Credit:** "This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program."
- **What we changed:** kept 10 stars and their 40 planets. Sizes, distances and orbit tilts are the archive's (measured, or its best estimate).
- **Made up by us:** where each planet is along its orbit, and how its surface looks. Nobody has seen these planets up close. The one exception is the blue of HD 189733 b, which Hubble measured.

## Uranus's rings

- **Used for:** `textures/uranus_rings.png`
- **Source:** drawn by `pipeline/textures.py` from the rings' known distances. The real rings are 2 to 100 km wide; ours are drawn wider so they can be seen.
- **Licence:** our own work

## Apollo 11 landing audio

- **Used for:** `missions/apollo11-landing.opus`, mission time 102:27:50 to 102:47:40
- **Source:** two recordings of NASA's Public Affairs loop, hosted by the [Apollo Lunar Surface Journal](https://apollojournals.org/alsj/a11/a11.landing.html) and credited there to John Stoll of NASA Johnson Space Center
- **Licence:** NASA audio, generally not copyrighted. The Journal's own corrected transcript and commentary **are** copyrighted (Eric M. Jones), so we don't use them.
- **Credit:** "Audio: NASA, courtesy of John Stoll and the Apollo Lunar Surface Journal"
- **What we changed:** joined the two recordings, converted them to mono Opus, and slowed the second by 0.3% because the tape runs fast. There is a one-second silence at 102:31:13, between the recordings. The app's picture of the sound is measured from the result.

## Apollo 11 landing transcript

- **Used for:** `pipeline/missions/apollo11-landing.csv` and `missions/apollo11-landing.json`
- **Source:** NASA's typed 1969 transcripts, from [NASA's transcript collection](https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/): the Technical Air-to-Ground Voice Transcription (pages 308 to 318) for the crew and CapCom, and the Mission Commentary (tapes 304 to 307) for the announcer
- **Licence:** US government work, free to use
- **Credit:** "Transcript: NASA"
- **What we changed:**
  - Read the words from the page scans, because the PDF's own text is full of errors. Left out lines that are only "...", and changed capitals and punctuation for easier reading.
  - Corrected a few lines using the commentary transcript and speech recognition of the recording. Each one is explained in the CSV's `note` column.
  - Timed the announcer's lines from the recording, because his transcript has no times.

## Apollo 12, 14, 15, 16 and 17 landing audio

- **Used for:** `missions/apollo12-landing.opus` to `missions/apollo17-landing.opus`. The exact files and times are in `pipeline/landings.py`.
- **Source:** NASA recordings, hosted by the [Apollo Lunar Surface Journal](https://apollojournals.org/alsj/). Clips by Ken Glover (Apollo 12), Thomas Schwagmeier (14), Dave Shaffer (15, and the first 2½ minutes of 17) and Roland Speth (16). The rest of Apollo 17 was recorded at the Honeysuckle Creek tracking station in Australia by Alan Foster, and prepared by Colin Mackellar.
- **Licence:** NASA audio, generally not copyrighted. As with Apollo 11, we don't use the Journal's own transcript or commentary, which **are** copyrighted.
- **Credit:** "Audio: NASA, courtesy of the Apollo Lunar Surface Journal, Ken Glover, Thomas Schwagmeier, Dave Shaffer, Roland Speth, and Alan Foster and Colin Mackellar of Honeysuckle Creek"
- **What we changed:** joined the parts, made speech equally loud in all recordings, converted them to mono Opus, and corrected the speed of the tapes, which ran between 4% slow and 2% fast. The correction was found by comparing when about 20 to 65 lines are spoken with NASA's typed times.

## Apollo 12, 14, 15, 16 and 17 landing transcripts

- **Used for:** `pipeline/missions/apollo12-landing.csv` to `apollo17-landing.csv`, and the JSON files made from them
- **Source:** NASA's typed Technical Air-to-Ground Voice Transcriptions from 1969 to 1972, from [NASA's transcript collection](https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/)
- **Licence:** US government work, free to use
- **Credit:** "Transcript: NASA"
- **What we changed:**
  - Left out lines that are only "...", and changed capitals and punctuation for easier reading. Other corrections are explained in the CSV's `note` column.
  - Moved lines by a few seconds where the recording clearly differs from the typed time. Most Apollo 17 lines have no typed time, so they are timed from the recording. About 30 of those could not be heard by the speech recognition; their times are estimates between the lines around them.
  - The announcer during Apollo 15 is not on those pages. His lines were written down from the recording with speech recognition, so they can contain mistakes.

## Not used: Apollo in Real Time

We don't use any files from [Apollo in Real Time](https://apolloinrealtime.org/11/). Its maintainers haven't been asked. Ask them, and record the answer here, before using their audio or transcripts.
