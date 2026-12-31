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
- **Known limits:** about 200 stars have no measured distance. HYG places them 100,000 parsecs away, so their direction is right but their distance isn't.

## Constellation lines

- **Used for:** which stars to join up (`constellations.json`)
- **Source:** [github.com/MarcvdSluys/ConstellationLines](https://github.com/MarcvdSluys/ConstellationLines), commit `158ea7c`, [doi:10.5281/zenodo.10397192](https://doi.org/10.5281/zenodo.10397192)
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Credit:** "Constellation lines: Marc van der Sluys, hemel.waarnemen.com, CC BY 4.0, modified"
- **What we changed:** swapped Yale Bright Star IDs for our own star indices, removed repeated lines, and used the ID of the other half for seven double stars that HYG lists under one ID.
