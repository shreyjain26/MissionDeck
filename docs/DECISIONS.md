# Decisions

Why MissionDeck works the way it does, newest phase first. Each phase also says how we know it is done.

Add an entry when a choice was not obvious, or when we did something differently from `PLAN.md`.

## All planets, other star systems, and Phase 4: the API (finished 31 December 2026)

### All eight planets

**Every planet has its own look and its own arrival.** Asked for by Shrey. The arrivals are in `src/ship/styles.ts`, the air and storms in `src/scene/haloShader.ts`.

| | The trip | Around the planet |
| --- | --- | --- |
| Mercury | Quick, tight hook | A faint tail of sodium, blown away from the Sun (it is real) |
| Venus | Everything turns backwards, like Venus itself | Thick yellow air |
| Jupiter | Long, wide sweep | Lightning at night and northern lights |
| Saturn | Low glide over the rings | Rings, with the planet's shadow on them |
| Uranus | The ship lies on its side, like Uranus | Thin rings, standing upright |
| Neptune | A plunge through a blue spiral | Fast winds |

**Names on the screen.** A planet far away is smaller than a pixel, so you couldn't find it. Each one now has a dot and a name that you can click. A name is hidden when a larger planet's name would overlap it, or when something is in front of the planet.

**Maps load only when you come near (`WhenNear.tsx`).** Loading all planets at the start would be slow on a phone.

### Other star systems

**Ten real stars with 40 real planets,** plus eight famous stars to visit. Sizes, distances and orbit tilts come from NASA. **Where a planet is along its orbit, and how it looks, is our guess:** nobody has seen these planets up close. `DATA_SOURCES.md` says exactly what is real.

**The planets of a star are only drawn, and only watched by the safety system, near that star.** The trip planner looks at every planet close to the route.

**A "Fly to" menu instead of buttons.** There are 75 places now. Phase 5 replaces it with a real panel.

### Phase 4: the API

**The database is outside `data/out/`.** Everything in `data/out/` is published with the website. The database is only for the API, so it is in `data/api/`. The API opens it read-only.

**`Destination` is also the plan's `Route`.** A route is stored as the place where it ends (see Phase 3), so a second model would hold the same fields.

**Our own type generator instead of `openapi-typescript`.** *(Different from the plan.)* That package is deprecated and doesn't support our TypeScript version. `api/schema.py` writes `types.ts` from the same Pydantic models. A test fails if the file is out of date.

**The site works without the API.** If it can't be reached, the menu uses the list built into the site. Only the transcript search needs it. The API gets a host in Phase 7.6, so until then search doesn't work on the live site.

**Mission time is in one place,** `src/mission/missionClock.ts`. A search result sets it, and the transcript follows. In Phase 6 the audio will drive it.

**Left out:** 4.6, "Ask Mission Control". The plan marks it as optional.

### How we know it is done

- **Never too close:** the route tests now cover the new places as well.
- **Correct planets:** the poles of all eight planets were checked against their known tilt and orbit.
- **The tests notice mistakes:** 28 bugs were planted on purpose. 26 were caught. The other two needed new tests, and are now caught too.
- **Looked at in a real browser,** on a computer-sized and a phone-sized window. Comparing the pictures showed that the names of Mars and Neptune were visible through the Moon; that is fixed and has a test.
- **Speed:** about 700 frames per second at 1280 × 720 at eight places, the same as before

## Phase 3: Navigation (finished 31 December 2026)

### How flying works, in one paragraph

`Flight.tsx` calls `stepShip()` once per frame. That moves the ship in one of three modes: **free** (you fly), **autopilot** (it flies you) or **rebound** (it pushes you away from danger). Every mode passes a safety check. Then the camera is turned the way the ship points. The camera itself never moves (see `scale.md`).

| File in `web/src/ship/` | What it does |
| --- | --- |
| `shipStore.ts` | Holds everything about the ship |
| `stepShip.ts` | Runs one frame: picks the mode, checks safety |
| `input.ts` | Turns keys, buttons, mouse and touch into the same few actions |
| `flight.ts` | Free flight, and circling a body |
| `autopilot.ts`, `path.ts`, `timing.ts` | A trip: where it goes, and how fast |
| `safety.ts`, `hazards.ts` | What is dangerous, and keeping away from it |
| `pick.ts` | What did the visitor click on? |

### Decisions

**The ship's position is updated in place, not replaced.**
It changes on every frame. Replacing it would redraw the panels every time and leave garbage to clean up, which causes stutter. So the scene reads it with `getState()`, and the status panel looks 5 times a second. Values that rarely change (mode, warning, destination) are normal store values that panels can subscribe to.

**The speed limit depends on the nearest surface.**
Close to a planet, top speed is 1.5 times the height above the surface, per second. It rises to 6 times in open space, and boost triples it. That gives about 40,000 km/s at the starting point above Earth. Holding S reaches the distance of the nearest stars in under 10 seconds. (The first version used 0.7 everywhere, which felt very slow.) One frame never covers more than half the distance to the nearest surface, so a slow computer can't skip past a planet. Scrolling follows the same rule, so it works everywhere, with or without a selected planet.

**Trips are planned live, not stored as fixed curves.** *(Different from the plan.)*
The plan had fixed waypoints and `CatmullRomCurve3`. But you can now set off from anywhere, so a fixed curve would rarely fit. `pipeline/routes.py` stores where each trip *ends*. `path.ts` works out the way there: a straight line, or, if a planet is in the way, a path like a string pulled tight around a ball. Its closest distance to a planet can be calculated exactly, so we can prove it is safe.

**Every trip takes 2 to 10 seconds.**
The speed grows many times over until halfway, then shrinks the same way. So a 5,000,000,000,000,000 km trip still leaves and arrives gently. Near the end we measure the distance *still to go*, because it is a small number and so more precise.

**Each body has its own arrival.** Asked for by Shrey. The settings are in `src/ship/styles.ts`.

| | The trip | Around the body |
| --- | --- | --- |
| Earth | Wide, calm turn; blue streaks | Blue air; northern lights at night |
| Moon | Low pass, then up again | Nothing: the Moon has no air |
| Mars | Barrel roll through a red spiral | Dusty air and drifting storms |
| Sun | Heavy curve; golden streaks | Flickering rays |
| Other stars | Swing and spiral in the star's own colour | Rays in the star's own colour |

These swoops bend the planned path, so the bent path is checked as well. If it would enter a warning zone, the ship flies the plain path instead.

**Safety distances.**

| | Warning and slowing | Never closer than |
| --- | --- | --- |
| Planets and the Moon | 1.4 radii | 1.15 radii |
| The Sun and stars | 4 radii | 2.5 radii |

The check looks at the whole line the ship moved along, not only where it ended. Otherwise a fast ship could jump right through a planet between two frames.

**The ship turns towards a constellation, but does not travel to it.**
A constellation is not a place: its stars are at very different distances. The exception is when a planet blocks the view. Then the ship first moves around the planet.

**Click any star to fly there.** Asked for by Shrey. Star sizes are estimates (see `DATA_SOURCES.md`).

**One constellation at a time, and lines that vanish and reappear.** Asked for by Shrey. The rings around the stars stay, so the shape can still be followed while its lines are gone. Visitors who ask for less motion get steady lines.

**Less motion.** With `prefers-reduced-motion` there are no streaks, no wider view, no shake, no leaning, no moving air or rays, no drifting orbit and no vanishing lines. Trips still fly, and Skip ends them at once.

### How we know it is done

The plan says: fly freely with the keyboard, ride a smooth path with a warp effect, and get pushed back from the Sun.

- **Never too close:** 20,000 random moves and 1,000 random trips never enter a safety radius. All 132 routes between our destinations are checked too.
- **Smooth arrival:** each destination is flown in a test that fails if the ship jumps at the end or triggers a warning on the way.
- **The Sun:** a test flies at it at full thrust and sees free → warning → rebound → free.
- **The tests notice mistakes:** 24 bugs were planted on purpose (12 of them in the speed and arrival styles), and all 24 were caught.
- **On a real phone:** Shrey checked the controls and the sound of the alarm.
- **Looked at in a real browser:** warp, warning, rebound, single constellations, and the arrivals at Earth, the Moon, Mars, the Sun and Betelgeuse.
- **Speed:** about 700 frames per second at 1280 × 720 on Shrey's Mac (target: 60).

## Phase 2: The universe (finished 30 December 2026)

**The camera stays at (0, 0, 0)** and the universe moves around it. `scale.md` explains why.

**No `<OrbitControls>`.** *(Different from the plan.)* It moves the camera, which breaks the rule above.

**One camera draws both layers.** The star shader ignores depth, so stars can't be cut off for being too far away.

**Each star's real brightness is stored, not how bright it looks from Earth.** So stars get brighter as the ship comes closer.

**Constellation lines are thin rectangles.** Ordinary lines can only be 1 pixel wide on most graphics cards.

**Three.js stays at 0.187 for now.** The glow library doesn't support 0.188 yet.

**How we know it is done:** the Sun stands 10.8° above the horizon at the Apollo 11 site at the moment of landing, as it really did. `pnpm shot:compare` compares three views with saved pictures.

## Phase 1: Data (finished 30 December 2026)

**NASA's own recordings, not Apollo in Real Time's files.** So no permission is needed.

**The second landing tape is slowed by 0.3%.** It runs slightly fast, and the messages would have been 3 seconds late by touchdown.

**Landing sites come from orbiter photos,** which are more accurate than the 1969 estimates.

**How we know it is done:** `pipeline/tests/test_build.py` compares the finished files with known facts. Still open: Shrey's own check of the 24 transcript lines that have a note.
