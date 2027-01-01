# Decisions

Why MissionDeck works the way it does, newest phase first. Each phase also says how we know it is done.

Add an entry when a choice was not obvious, or when we did something differently from `PLAN.md`.

## Phase 7: Speed, phones, all six landings and going live (finished 31 December 2026)

### All six landings

**Every landing has its recording now.** The plan's first version had only Apollo 11, so Phase 6 stopped there. Apollo 12, 14, 15, 16 and 17 are now built the same way: NASA's recording, and the words from NASA's typed transcripts. `pipeline/landings.py` lists them. Apollo 13 never landed.

**The times come from listening.** The typed transcripts are rounded to seconds or worse. Speech recognition found when each line is spoken, and the words stayed NASA's. About 30 lines of Apollo 17 could not be found that way, so their times are estimates. The announcer on the Apollo 15 recording is not in NASA's transcript, so those words come from speech recognition.

**All recordings are equally loud.** Some tapes were twice as loud as others.

### Speed

Numbers are in `perf.md`.

**Maps are WebP, not KTX2.** *(Different from the plan.)* KTX2 saves memory on the graphics card, but needs an extra tool to build and an extra decoder to download. WebP halved the files (14 to 6.3 MB) with neither.

**The sharp 4K map is loaded only when you are close enough to see the difference,** and never on a phone.

**The cockpit comes first, then the 3D view.** They are separate downloads, so there is something on screen almost at once. "Systems starting" shows what is still loading, and blocks nothing.

**The picture gets simpler when the frame rate drops** (`Quality.tsx`): first less sharp, then without glow. After going up and down three times it stops trying, so the picture doesn't keep changing.

### Phones

**A round pad for the thumb** replaces the four arrow buttons. The buttons are still inside it, for a keyboard or a screen reader.

### Hosting

**The site stays on Cloudflare Pages.** It is only files: free, no server to look after, and every merge into `main` goes live by itself. The largest file is about 5 MB; the limit is 25 MB. Its one weakness, that it can't send part of a file, is already solved (see Phase 6).

**The API has no host.** *(Different from the plan.)* Everything it offers is also built into the site. Free hosts put a server to sleep, and the first visitor waits about a minute. To host it later: set the GitHub variable `API_URL`, and `ALLOWED_ORIGINS` on the API's host.

**Credits are read from `DATA_SOURCES.md`,** so there is one list, not two.

### How we know it is done

- **The timing:** 17 to 25 lines of each finished recording were compared with speech recognition. Half of them are within 0.2 seconds. The worst are 4.4 seconds off (Apollo 14) and 2.2 seconds (Apollo 15).
- **Looked at in a real browser:** the start, Apollo 17 playing, the credits, the thumb pad, and a phone-sized window upright and on its side.
- **A slow computer:** without a graphics card the picture went down through the steps by itself. That showed a bug, now fixed: without the glow, the stars disappeared.
- **An older bug, found on the way:** the rings around constellation stars were half as big as intended on sharp screens. They are the right size now.
- **The tests notice mistakes:** 16 bugs were planted on purpose. 15 were caught. The other one needed a new test, and is now caught too.

### Not checked yet

- On a real phone, including the frame rate.
- The new recordings by ear, from start to end.
- With a real screen reader.

## Phase 6: Mission audio and messages (finished 31 December 2026)

**One clock, and the sound drives it.** `player.ts` plays the recording and copies its time to `missionClock.ts`. The messages, scrub bar, countdown, captions and lights only read that clock. There is no timer anywhere, so text and sound can't drift apart.

**The whole recording is downloaded before it plays** (about 5 MB, on arrival). Our host, Cloudflare Pages, can't send just a part of a file, and without that a browser can't jump to a later moment. Playing directly from the address would have worked on a laptop and failed on the live site.

**The transcript is built into the site.** *(Different from the plan, which reads it from the API.)* It is small, and the API has no host. The messages now work everywhere. The API still serves the same lines.

**Search asks the API first, and searches by itself if that fails.** The API's search is better: "landing" also finds "landed". The built-in one only finds words that start the same.

**No `react-virtuoso`.** *(Different from the plan.)* It helps with thousands of messages; a recording has about 200. Add it when there is a much longer transcript.

**Nothing plays until you press Play.** Browsers block sound that starts by itself. Arriving gets the recording ready and shows the button in the window.

**Captions when the Comms panel is closed.** On a phone the panel covers the view, so the current line is also shown in the window.

**The picture of the sound is real.** The pipeline measures how loud each of 90 parts is (`waveform`). It also stores when the lander touched down (`landing`) and when "The Eagle has landed" is said (`landed_call`).

**The cockpit goes dim at "The Eagle has landed",** for five seconds, but the words and any warning stay lit.

**Radio words.** `glossary.ts` explains the terms. Pointing at one shows its meaning. The list under "Radio words" has them all, because a phone has no mouse pointer.

### How we know it is done

- **Heard by a real browser:** after 9 seconds of playing, the clock had moved 8 to 9 seconds. Scrubbing, search and clicking a message land on the right moment.
- **Looked at:** the arrival, the messages, the search and the landing moment, on a computer-sized window and on a phone-sized one, upright and on its side.
- **The tests notice mistakes:** 20 bugs were planted on purpose, and all 20 were caught.
- **Speed:** about 650 frames per second while playing, at 1280 × 720 on Shrey's Mac.

### Not checked yet

- On a real phone. Safari plays this kind of file (Opus in Ogg) only since version 18.4; older iPhones will show that the recording didn't load.
- By ear, that every line appears exactly when it is spoken. The times come from NASA's transcript, which is rounded to seconds.

## Phase 5: The cockpit (finished 31 December 2026)

The first version put the view in a box with four panels around it. Shrey found that it looked like a TV panel, so it was replaced by a cockpit modelled on a picture Shrey chose.

### The cockpit

**The view fills the whole window, and the cockpit is drawn over it.** *(Different from the plan, which had the view in a middle column.)* `Canopy.tsx` draws the window frame and the desk. The panels are tilted holograms, each projected by a lamp on the desk.

**The target sits a little above the middle.** The instruments cover the bottom of the window, so `view.ts` shifts the picture up by 7% of its height. The aiming cross and the brackets around a planet use the same number.

**Two panels: Navigation and Comms.** Each opens and closes with its title. On a phone they start closed, only one opens at a time, and it closes again when you choose where to go.

**Cabin lights are light, not a theme with other colours.** With the lights on, the lamps glow, light falls on the metal of the frame and desk, and the glass of the panels turns warm. With the lights off, only the instruments and the holograms shine. Space stays dark in both. The switch is in `shipStore`; `cabinLights.ts` copies it to `data-theme` and remembers it in `localStorage`.

**Four manoeuvres around a body** (`manoeuvres.ts`): Orbit, Approach (closer), Fly-by (past it, to the far side) and Rendezvous (hold still). They are planned as normal trips, so the same safety checks apply.

**The star map shows the sky from the ship, not from Earth.** Near another star the constellations look different. The map is a tilted disc with the north pole in the middle, drawn as an SVG picture because it rarely changes.

**Clicking the map is an extra for the mouse.** Its shapes are too small to be good buttons. With a keyboard, the list of destinations and the constellation menu do the same.

**The red edge flashes once per second.** Quick flashes (more than three per second) can cause seizures. With `prefers-reduced-motion` it doesn't flash at all.

### Trips

**The ship has a top speed: 1,000 times the speed of light,** by hand and on autopilot (`timing.ts`). Twice the cruise takes twice as long. Real spacecraft are far slower, but at the true speed of light Neptune would take four hours.

**Long trips have turns.** The ship cruises in wide curves, leans into each one and slows down for it. Short trips are nearly straight. If a curve would enter a warning zone, it is left out.

**Between the stars there are wormholes.** Even at top speed the nearest star is more than a day away. Trips longer than 8 billion km go through a wormhole; further away means longer inside. By hand you can't reach another star any more: pick it as a destination instead.

| From Earth to | Seconds |
| --- | --- |
| Moon | 6.5 |
| Mars | 14 |
| Jupiter | 16 |
| Saturn | 20 |
| Uranus | 28 |
| Neptune | 38 |
| Proxima Centauri (wormhole) | 18 |
| Betelgeuse (wormhole) | 25 |
| Kepler-90 (wormhole) | 36 |

**No more circling and barrel rolls on arrival.** Asked for by Shrey. Each body keeps its own gentle curve, and anything round is a wormhole.

**With `prefers-reduced-motion` the wormhole is a still picture** that fades in and out.

### How we know it is done

- **Never too fast:** 670 real routes were measured. None goes above 93% of the top speed.
- **Looked at in a real browser:** lights on and off, a long trip, a wormhole from start to end, the manoeuvres, the warning, a search with the API, less motion, and a phone-sized window upright and on its side.
- **Keyboard only:** the ship can be flown into the warning zone of Betelgeuse using only the buttons and the space bar.
- **The tests notice mistakes:** 22 bugs were planted on purpose. 16 were caught at first. The other six needed new tests, and are now caught too.
- **Speed at 1280 × 720 on Shrey's Mac:** about 690 frames per second at Earth, 640 with the lights on, 540 at top speed and 620 in a wormhole (target: 60).

### Not checked yet

- The cockpit on a real phone.
- With a real screen reader.

## All planets, other star systems, and Phase 4: the API (finished 31 December 2026)

### All eight planets

**Every planet has its own look and its own arrival.** Asked for by Shrey. The arrivals are in `src/ship/styles.ts`, the air and storms in `src/scene/haloShader.ts`.

| | The trip | Around the planet |
| --- | --- | --- |
| Mercury | Quick, tight hook | A faint tail of sodium, blown away from the Sun (it is real) |
| Venus | A curve from the other side, because Venus spins backwards | Thick yellow air |
| Jupiter | Long, wide sweep | Lightning at night and northern lights |
| Saturn | Low glide over the rings | Rings, with the planet's shadow on them |
| Uranus | The ship leans far over, like Uranus | Thin rings, standing upright |
| Neptune | A deep plunge | Fast winds |

**Names on the screen.** A planet far away is smaller than a pixel, so you couldn't find it. Each one now has a dot and a name that you can click. A name is hidden when a larger planet's name would overlap it, or when something is in front of the planet.

**Maps load only when you come near (`WhenNear.tsx`).** Loading all planets at the start would be slow on a phone.

### Other star systems

**Ten real stars with 40 real planets,** plus eight famous stars to visit. Sizes, distances and orbit tilts come from NASA. **Where a planet is along its orbit, and how it looks, is our guess:** nobody has seen these planets up close. `DATA_SOURCES.md` says exactly what is real.

**The planets of a star are only drawn, and only watched by the safety system, near that star.** The trip planner looks at every planet close to the route.

**A "Fly to" menu instead of buttons.** There are 75 places now. (Phase 5 replaced it with the Navigation panel.)

### Phase 4: the API

**The database is outside `data/out/`.** Everything in `data/out/` is published with the website. The database is only for the API, so it is in `data/api/`. The API opens it read-only.

**`Destination` is also the plan's `Route`.** A route is stored as the place where it ends (see Phase 3), so a second model would hold the same fields.

**Our own type generator instead of `openapi-typescript`.** *(Different from the plan.)* That package is deprecated and doesn't support our TypeScript version. `api/schema.py` writes `types.ts` from the same Pydantic models. A test fails if the file is out of date.

**The site works without the API.** If it can't be reached, the menu uses the list built into the site. (Since Phase 6 the transcript search works without it too.) Phase 7 decided not to host the API.

**Mission time is in one place,** `src/mission/missionClock.ts`. Since Phase 6 the audio drives it.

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
Close to a planet, top speed is 1.5 times the height above the surface, per second. It rises to 6 times in open space, and boost triples it. That gives about 40,000 km/s at the starting point above Earth. (The first version used 0.7 everywhere, which felt very slow. Since Phase 5 there is also a top speed for the whole ship.) One frame never covers more than half the distance to the nearest surface, so a slow computer can't skip past a planet. Scrolling follows the same rule, so it works everywhere, with or without a selected planet.

**Trips are planned live, not stored as fixed curves.** *(Different from the plan.)*
The plan had fixed waypoints and `CatmullRomCurve3`. But you can now set off from anywhere, so a fixed curve would rarely fit. `pipeline/routes.py` stores where each trip *ends*. `path.ts` works out the way there: a straight line, or, if a planet is in the way, a path like a string pulled tight around a ball. Its closest distance to a planet can be calculated exactly, so we can prove it is safe.

**Trips leave and arrive gently.**
Close to a planet the speed grows and shrinks in step with the distance. At first every trip took 2 to 10 seconds, however far it was. That didn't feel real, so Phase 5 added a top speed, turns and wormholes. Near the end we measure the distance *still to go*, because it is a small number and so more precise.

**Each body has its own arrival.** Asked for by Shrey. The settings are in `src/ship/styles.ts`.

| | The trip | Around the body |
| --- | --- | --- |
| Earth | Calm turn; blue streaks | Blue air; northern lights at night |
| Moon | Low pass, then up again | Nothing: the Moon has no air |
| Mars | Steep turn, low over the dust; red streaks | Dusty air and drifting storms |
| Sun | Heavy curve; golden streaks | Flickering rays |
| Other stars | A wormhole in the star's own colour | Rays in the star's own colour |

These swoops and the turns of a long trip bend the planned path, so the bent path is checked as well. If it would enter a warning zone, the ship flies the plain path instead.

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
