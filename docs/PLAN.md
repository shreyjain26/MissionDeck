# MissionDeck — 3D space cockpit plan

Dec 29, 2026 · Shrey

## What we’re building

MissionDeck is a browser-based spaceship cockpit. You fly through a correctly scaled universe of real stars and planets, travel to places like the Apollo landing sites, and hear the real mission audio with the transcript appearing as chat messages. It’s static-first: a Python pipeline prepares the data, FastAPI serves search and mission data, and the 3D app runs in the browser.

**Build order:** universe → navigation → cockpit.

1. **Universe (Phases 1–2):** real star positions, constellations, Sun, Earth, Moon, Mars, landing sites, at correct relative scale. Explored first with a simple debug camera.
2. **Navigation (Phase 3):** free flight, autopilot along set paths with a warp effect, and a proximity warning that pushes the ship back if it gets too close to a star or planet.
3. **Cockpit (Phases 4–6):** the UI around the view (destinations list, star map, controls, cabin lights, speaker, message feed) plus synced mission audio.
4. **Ship it (Phase 7):** performance, mobile layout, deployment.

**MVP scope:** 5 destinations (Earth, Moon with the Apollo 11 and 17 landing sites, Mars, Orion, Polaris) and one fully synced mission segment: about 20 minutes around the Apollo 11 landing.

**Rough schedule (part-time):** about 6–7 weeks. Phase 0, week 1 · Phase 1, week 2 · Phase 2, week 3 · Phase 3, week 4 · Phases 4–5, week 5 · Phase 6, week 6 · Phase 7, week 7.

**Working with Claude Code:** you’ll use it for all the code. Each phase therefore starts with a short “understand it” step, so you learn the concepts instead of only accepting code.

## Architecture

Python does the heavy data work once; the browser loads the results and does all the flying. FastAPI only serves mission data and search, so the 3D experience never waits on the server.

```
Python pipeline                    Build outputs                      Browser (React + Three.js)
  Star data (HYG, constellations)    Static files (CDN): stars, ...  →  1 Universe: scale layers, stars, bodies
  Ephemeris (Skyfield, DE421)     →  SQLite + FTS5: missions, search    2 Navigation: ship store, autopilot, safety
  Mission data (transcripts, audio)    ↓ FastAPI: typed JSON API     →  3 Cockpit UI: panels, controls, chat, audio
```

Each browser layer only reads from the one below it: the cockpit shows the ship’s state, and the ship moves through the universe. That’s why the universe can be built and tested on its own first.

| Part | Choice | Why |
| --- | --- | --- |
| App framework | React + Vite + TypeScript | Most examples and help online; fast dev server |
| 3D | Three.js via react-three-fiber + drei | Three.js written as React components, with ready-made helpers |
| Effects | `@react-three/postprocessing` | Bloom for the Sun and stars |
| State | Zustand | One small store for ship, mission clock and UI |
| Animation | GSAP (UI) + your own curves (flight) | Smooth panel and camera moves |
| Debugging | `leva`, drei `<Stats>` | Live sliders and an FPS counter |
| Tests | Vitest (logic), Playwright (screenshots) | Claude Code can check visuals itself |
| Backend | FastAPI + Pydantic + uvicorn | Light, typed, generates TypeScript types |
| Database | SQLite with FTS5 | Full-text search with no server to run |
| Pipeline | pandas, astropy, Skyfield | Star tables, units and planet positions |
| Hosting | Cloudflare Pages + a small Python host | Static files on a CDN; API on a free/cheap tier |

## Phase 0 — Setup and frontend crash course (week 1)

**Done when:** a spinning 3D cube runs in your browser from your own repo, you can explain what each file does, and Claude Code can take screenshots of the page to check its own work.

- [x] **0.1 Create the monorepo.**
  - Uses: GitHub, `pnpm` (frontend), `uv` (Python).
  - How: folders `web/` (browser app), `api/` (FastAPI), `pipeline/` (Python data scripts), `data/` (generated JSON, mostly git-ignored), `docs/`.
- [x] **0.2 Scaffold the web app.**
  - Uses: Vite + React + TypeScript template.
  - How: `pnpm create vite web --template react-ts`; add `three`, `@react-three/fiber`, `@react-three/drei`, `zustand`.
- [ ] **0.3 Learn the five frontend ideas you’ll need** (about 4–6 hours). *Postponed: to do later.*
  - Uses: the React “Quick Start” tutorial, the react-three-fiber “Your first scene” guide, Three.js Journey’s free intro chapters.
  - How: learn components and props, state and hooks (`useState`, `useEffect`), the render loop (`useFrame`), scene / camera / mesh / material, and global state (Zustand). Ask Claude Code to explain each one on your own code before moving on.
- [x] **0.4 First scene.**
  - Uses: react-three-fiber `<Canvas>`, drei `<OrbitControls>`, `<Stats>`.
  - How: one cube and a light; drag to orbit; FPS counter in the corner. Change values yourself to see what each does.
- [x] **0.5 Let Claude Code see the page.**
  - Uses: Playwright.
  - How: a script `pnpm shot` that opens the dev server and saves a screenshot to `shots/`. Claude Code runs it after visual changes to check the result.
- [x] **0.6 API skeleton.**
  - Uses: FastAPI, `uvicorn`, `pytest`, `ruff`.
  - How: `GET /health` returns `ok`; the web app calls it through Vite’s dev proxy (`/api` → `localhost:8000`) to show both halves talk.
- [x] **0.7 Add CLAUDE.md and this plan** to the repo root (`docs/PLAN.md`).

## Phase 1 — Data pipeline in Python (week 2)

**Done when:** one command (`uv run python -m pipeline.build`) writes every data file the app needs into `data/out/`, with a licence note for each source.

Python is the right tool here: it has the best astronomy libraries, and all the heavy work happens once, not in the browser.

- [x] **1.1 Stars.**
  - Uses: HYG database (CSV, CC BY-SA), `pandas`.
  - How: keep stars with magnitude ≤ 6.5 (what the eye can see; roughly 9,000) plus named bright stars. Keep x, y, z in parsecs, magnitude, colour index, name and the Yale Bright Star ID. Write a compact binary file (`stars.bin`, Float32 arrays) plus a small `stars_meta.json` for names.
- [x] **1.2 Constellations.**
  - Uses: the constellation-lines dataset keyed by Yale Bright Star IDs.
  - How: map each line to star indices in `stars.bin`; write `constellations.json` (name, lines, centre direction). Check that Orion and the Big Dipper look right.
- [x] **1.3 Solar system positions.**
  - Uses: `skyfield` with JPL’s DE421 ephemeris; `astropy` for units and frames.
  - How: compute Sun, Earth, Moon and Mars positions (km) at one chosen moment, the Apollo 11 landing date, so the sky looks as it did then. Include radii and axial tilts. Write `bodies.json`.
- [x] **1.4 Landing sites.**
  - Uses: NASA’s Apollo Lunar Surface Journal for latitude and longitude.
  - How: `sites.json` with each site’s lunar lat/long, mission, date and a one-line description. Converted to 3D in the app.
- [x] **1.5 Textures.**
  - Uses: NASA’s public-domain Moon and Earth maps (e.g. the CGI Moon Kit); a CC BY texture set for Mars (check licence).
  - How: resize to 2K and 4K versions; convert to compressed formats in Phase 7.
- [x] **1.6 Mission transcript and audio.**
  - Uses: Apollo in Real Time’s downloadable transcripts; NASA’s mission audio; NASA’s scanned transcripts to cross-check.
  - How: email the Apollo in Real Time maintainers before re-hosting their processed files. Cut about 20 minutes around the Apollo 11 landing; output `missions/apollo11-landing.json` (time in seconds, speaker, text) and an Opus audio file.
- [x] **1.7 Clean the transcript.**
  - Uses: Claude API (optional) + your own review.
  - How: the machine-made transcripts contain errors. Fix speaker labels and obvious mistakes for your 20-minute segment only, compared against NASA’s official transcript.
- [x] **1.8 Tests and licences.**
  - Uses: `pytest`; `docs/DATA_SOURCES.md`.
  - How: test known values (Sirius is the brightest star; the Moon is about 384,000 km from Earth). List every source with its licence and required credit.

## Phase 2 — The universe (week 3)

**Done when:** with a simple debug camera you can see the real night sky from Earth, zoom to the Moon and see the Apollo 11 marker in the right spot, and fly 50 parsecs out to watch Orion’s shape break apart. All of it runs at 60 FPS on your laptop.

**The core problem is scale.** The Moon is about 384,000 km away; the nearest star is about 40 trillion km away. A graphics card uses 32-bit floats, which lose precision with numbers that large, so objects jitter and flicker. The fix is two standard techniques, below.

- [x] **2.1 Understand scale first.**
  - Uses: Claude Code as a tutor; a one-page note `docs/scale.md`.
  - How: learn “floating origin” (the camera stays at 0,0,0 and the universe moves around it) and “scale layers” (near objects in thousands of km, stars in parsecs). Write the note in your own words before any code.
- [x] **2.2 Build the scale system.**
  - Uses: plain TypeScript, a `world/coords.ts` module; JavaScript numbers are 64-bit, so true positions stay exact on the CPU.
  - How: the ship’s true position is stored in kilometres. Every frame, each object’s position is computed relative to the ship and only then handed to Three.js. Unit-test the conversions with Vitest.
- [x] **2.3 Two render layers.**
  - Uses: react-three-fiber, two scenes drawn in order (stars first, then solar system), `logarithmicDepthBuffer`.
  - How: the star layer uses parsecs relative to the ship, so stars move when you travel far; the solar-system layer uses 1 unit = 1,000 km.
- [x] **2.4 Stars that look like stars.**
  - Uses: `THREE.Points` with a custom shader; `stars.bin`.
  - How: brightness and size from magnitude, colour from colour index, additive blending, a soft glow. Stars stay a few pixels wide however far away they are. Optionally compare with the `three-starmap` package before writing your own.
  - Added: draw the Sun as a star too. It is missing from `stars.bin`, so from 50 parsecs away nothing would show where it is.
  - Added: a gentle twinkle for distant stars, off when `prefers-reduced-motion` is set.
- [x] **2.5 Constellation lines.**
  - Uses: `LineSegments` built from `constellations.json`.
  - How: a toggle to show or hide them; labels from drei `<Html>` or `<Text>`.
  - Added: lines that draw themselves and vanish again, a ring around each star that belongs, and a menu to show all, none or just one constellation. With all of them on, the one you face is brighter. Names are drawn in the star layer, so planets cover them.
- [x] **2.6 Sun, Earth, Moon, Mars.**
  - Uses: sphere meshes with textures, `MeshStandardMaterial`, a point light at the Sun, a bloom effect (`@react-three/postprocessing`).
  - How: real radii and positions from `bodies.json`; Earth’s tilt and a slow rotation; the Sun as a bright glowing sphere.
  - Added: when the Sun gets too small to see as a sphere, hand over smoothly to its star point from 2.4. Skip drawing any body smaller than a pixel.
  - Added: a star the ship flies close to becomes a glowing sphere like the Sun. Its size has to be estimated from its brightness and colour in the pipeline, because the catalogue has no star sizes.
- [x] **2.7 Landing-site markers.**
  - Uses: a `latLonToVector3` helper.
  - How: a small beacon on the Moon’s surface for each Apollo site, clickable, with a label.
- [x] **2.8 Debug controls.**
  - Uses: `leva` (a debug panel), drei `<OrbitControls>` and `<Stats>`.
  - How: buttons to jump the camera to each body; sliders for star brightness and bloom. This panel is hidden in production.
  - Changed: no `<OrbitControls>`, because it moves the camera away from (0, 0, 0). The ship moves instead (see Phase 3).
- [x] **2.9 Visual check.**
  - Uses: the Playwright screenshot script.
  - How: save reference screenshots (sky from Earth, Moon close-up, view from 50 pc) and compare against them after changes: `pnpm shot:compare`.

## Phase 3 — Navigation (week 4)

**Done when:** you can fly freely with the keyboard, pick a destination and ride a smooth set path there with a warp effect, and flying at the Sun triggers a warning, then pushes the ship back to a safe distance.

- [x] **3.1 Ship state.**
  - Uses: a Zustand store `shipStore`.
  - How: true position (km, 64-bit), velocity, orientation (quaternion), mode (`free` | `autopilot` | `rebound`), cabin lights on/off. Everything else reads from here, so the cockpit UI later just displays this state.
- [x] **3.2 Input layer.**
  - Uses: your own `input.ts`.
  - How: keyboard (W/S thrust, A/D yaw, arrows pitch, Q/E roll, Shift boost), on-screen buttons and touch all map to the same actions, so Phase 5’s control panel needs no new logic.
- [x] **3.3 Free flight with distance-based speed.**
  - Uses: `useFrame` update loop, time step `delta`.
  - How: the maximum speed scales with the distance to the nearest body (slow near the Moon, very fast between stars). This one rule makes a huge universe flyable. Add gentle damping so the ship doesn’t drift forever.
- [x] **3.4 Set paths for autopilot.**
  - Uses: `CatmullRomCurve3` (or Bezier) curves; route definitions in `data/routes.json` from the pipeline.
  - How: each route is a list of waypoints (e.g. Earth orbit → an arc → lunar orbit → the landing site). The ship moves along it with ease-in/ease-out and looks slightly ahead along the curve. Selecting a constellation only rotates the ship to face it.
  - Changed: paths are planned live, because a trip can start anywhere. See `docs/DECISIONS.md`.
  - Added: click any planet or star to fly there.
- [x] **3.5 Fast-forward and warp.**
  - Uses: a time-compression curve; a star-streak shader; a field-of-view change.
  - How: long legs of a route are compressed into 5–8 seconds; stars stretch into streaks while warping. A “skip” button jumps to arrival.
- [x] **3.6 Proximity warning and rebound.**
  - Uses: your `safety.ts`, checked every frame against every body.
  - How: each body has a warning radius and a safety radius (the Sun’s is much larger). In the warning zone: an on-screen warning, an alarm and forced slowing. At the safety radius: the ship switches to `rebound` mode, gets pushed outward with a short camera shake, then hands control back once it’s safe. Autopilot paths are checked so they never cross a safety radius.
- [x] **3.7 Arrival behaviour.**
  - Uses: the ship store and a slow orbit animation.
  - How: on arrival the ship eases into a slow orbit or hover around the target, and the store emits an `arrived` event that Phase 6 uses to start the mission audio.
- [x] **3.8 Tests.**
  - Uses: Vitest.
  - How: test the safety maths (never ends inside a safety radius), the speed scaling and path sampling, without the browser.

## Phase 4 — FastAPI backend and search (week 5, first half)

**Done when:** the app loads destinations and mission data from the API, and you can search the transcript (“Tranquility”) and jump to that moment.

FastAPI is the right choice: it’s light, typed with Pydantic, and generates an API schema the frontend can turn into TypeScript types. Big files (stars, textures, audio) are served as static files, not through the API.

- [x] **4.1 Data models.**
  - Uses: Pydantic.
  - How: `Destination`, `Site`, `Mission`, `Utterance` (time, speaker, text), `Route`. Same field names as the pipeline output.
- [x] **4.2 Database.**
  - Uses: SQLite with its built-in full-text search (FTS5), created by the pipeline.
  - How: one file `missiondeck.db`, read-only at runtime; no database server to run.
- [x] **4.3 Endpoints.**
  - Uses: FastAPI routers.
  - How: `GET /destinations`, `GET /missions/{id}`, `GET /missions/{id}/utterances?from=&to=`, `GET /search?q=` (returns mission, time and a snippet), `GET /health`.
- [x] **4.4 Typed client.**
  - Uses: `api/schema.py`, our own small generator. (The plan said `openapi-typescript`, but it is deprecated; see `DECISIONS.md`.)
  - How: generate `web/src/api/types.ts` from FastAPI’s schema, so frontend and backend can’t drift apart.
- [x] **4.5 Tests.**
  - Uses: `pytest` + FastAPI’s `TestClient`.
  - How: one test per endpoint, including an empty search and an unknown mission.
- [ ] **4.6 Later, optional: “Ask Mission Control”.**
  - Uses: Claude API with search results as context; rate limits.
  - How: answers questions about the mission using only the transcript, quoting the time of each source line.

## Phase 5 — The cockpit UI (week 5, second half)

**Done when:** the 3D view sits in the middle with the cockpit panels around it, every control works with both mouse and keyboard, and the cabin-lights switch changes the whole UI between dark and light.

**Changed since:** the view now fills the window with the cockpit drawn over it, and the cabin lights light up the cockpit instead of only changing colours. See `DECISIONS.md`.

- [x] **5.1 Layout.**
  - Uses: CSS Grid, a `Cockpit` component that wraps the 3D canvas.
  - How: left column (destinations on top, star map below), centre (3D view), right column (speaker on top, messages below), bottom strip (flight controls). Side columns collapse to icons; the view always gets the most space.
- [x] **5.2 Cockpit look.**
  - Uses: CSS variables for colours, a semi-transparent “glass” style, one monospace font for readouts.
  - How: a thin frame drawn around the view so it feels like a windshield; readouts for speed, distance to target and mode.
- [x] **5.3 Destinations panel.**
  - Uses: the `/destinations` API; ship store actions.
  - How: grouped list (Planets & Moon, Landing sites, Constellations). Clicking starts autopilot or turns the ship; the current target is highlighted.
- [x] **5.4 Star map panel.**
  - Uses: a second small canvas, or a 2D SVG projection of the stars.
  - How: a flat map of the sky with constellation lines and a marker for where the ship is pointing. Clicking a constellation turns the ship towards it.
- [x] **5.5 Control strip.**
  - Uses: the Phase 3 input layer.
  - How: buttons for left, right, up, down, accelerate, decelerate and cabin lights; holding a button acts like holding the key. Show the key shortcut on each.
- [x] **5.6 Cabin lights = theme.**
  - Uses: a `data-theme` attribute on the page root and CSS variables.
  - How: lights on gives the light theme and brightens the cockpit frame; lights off gives the dark theme. Remember the choice in `localStorage`.
- [x] **5.7 Warning overlay.**
  - Uses: the ship store’s safety state.
  - How: a flashing red border and a “PROXIMITY” banner in the warning zone; an alarm you can mute.
- [x] **5.8 Accessibility basics.**
  - Uses: real `<button>` elements, focus outlines, `prefers-reduced-motion`.
  - How: every control reachable by keyboard; reduced motion turns off the warp streaks and camera shake.

## Phase 6 — Mission audio and synced messages (week 6)

**Done when:** arriving at the Apollo 11 site starts the landing audio, each line appears as a chat bubble at the moment it’s spoken, and scrubbing or searching jumps both audio and chat to the same moment.

- [x] **6.1 Audio player.**
  - Uses: the HTML `<audio>` element (simplest) or Web Audio API; Opus files served as static files.
  - How: the speaker panel has play/pause, a scrub bar showing mission time (e.g. “102:45:40” elapsed), volume and mute.
- [x] **6.2 One clock for everything.**
  - Uses: a `missionClock` in the Zustand store, driven by the audio’s current time.
  - How: the chat, the scrub bar and any on-screen captions all read this clock. Never keep separate timers; that’s how audio and text drift apart.
- [x] **6.3 Message feed.**
  - Uses: the utterances from the API; a virtualised list (`react-virtuoso`) so long transcripts stay fast.
  - How: each line appears as a bubble when the clock passes its time; Mission Control on one side, the crew on the other, speaker name and timestamp on each. Clicking a bubble seeks the audio to that line.
- [x] **6.4 Arrival triggers.**
  - Uses: the `arrived` event from Phase 3.
  - How: arriving at a site with a mission loads it and shows a “Play mission audio” button. Browsers block audio that starts without a click, so the user presses it once.
- [x] **6.5 Search.**
  - Uses: the `/search` endpoint.
  - How: a search box in the message panel; picking a result seeks to that moment and, if needed, flies the ship to the site first.
- [x] **6.6 Small extras that make it feel alive.**
  - Uses: the mission clock.
  - How: show the countdown to landing; dim the cockpit lights briefly at “The Eagle has landed”; a short glossary for terms like “GET” or “1202 alarm” shown on hover.

## Phase 7 — Performance, mobile and deploy (week 7)

**Done when:** the site is live at a public URL, loads its first view in under 5 seconds on a normal connection, runs at 60 FPS on your laptop and at least 30 FPS on a mid-range phone.

*Finished, with three differences: the maps are WebP instead of KTX2, the API is ready but has no host because the site doesn't need it, and the phone was only imitated. See `DECISIONS.md` and `perf.md`. Still open: the frame rate on a real mid-range phone.*

- [x] **7.1 Measure first.**
  - Uses: drei `<Stats>`, Chrome DevTools Performance tab, Lighthouse.
  - How: record FPS, load time and download size before changing anything; keep the numbers in `docs/perf.md`.
- [x] **7.2 Smaller textures.**
  - Uses: KTX2 compressed textures (`gltf-transform` or `toktx`), drei `useKTX2`.
  - How: 2K textures by default, 4K only on desktop when close to a body.
- [x] **7.3 Load in stages.**
  - Uses: React `Suspense`, dynamic imports.
  - How: show the star field first, then planets, then mission audio only when needed. A simple loading screen styled as “systems starting”.
- [x] **7.4 Adapt to the device.**
  - Uses: drei `<PerformanceMonitor>` and `<AdaptiveDpr>`.
  - How: lower resolution and turn off bloom automatically when FPS drops.
- [x] **7.5 Mobile layout.**
  - Uses: CSS media queries; touch input from Phase 3.
  - How: the view fills the screen; destinations, star map, speaker and messages become slide-up drawers; flight controls become a touch pad.
- [x] **7.6 Deploy.**
  - Uses: Cloudflare Pages for the web app and static data; a small Python host for FastAPI (check current free tiers, e.g. Fly.io or Render); GitHub Actions for builds.
  - How: `main` deploys automatically; the API URL comes from an environment variable.
- [x] **7.7 Credits and README.**
  - Uses: `docs/DATA_SOURCES.md`.
  - How: an in-app “Credits” page (NASA, Apollo in Real Time, HYG and constellation data, texture sources), plus a README with a GIF, the tech story (scale system, safety rebound, audio sync) and your performance numbers.

## Risks

| Risk | Sign | Fallback |
| --- | --- | --- |
| Scale bugs | Jittering planets, flickering surfaces, stars vanishing | Re-read `docs/scale.md`; make sure nothing large reaches the GPU without being made ship-relative first |
| Audio re-hosting not allowed | No reply or a “no” from the maintainers | Use NASA-hosted audio directly where possible, or link out and show only the transcript |
| Transcript errors | Wrong speakers or garbled lines | Keep the MVP to one carefully checked 20-minute segment |
| Too much at once | Phase 2 takes more than two weeks | Drop Mars and constellation labels from the MVP; keep Earth, Moon, one site |
| Slow on phones | Under 30 FPS | Fewer stars (magnitude ≤ 5), no bloom, 1K textures on mobile |
| Over-relying on generated code | Can’t explain a file you merged | Each phase’s “understand it” step; ask Claude Code to walk you through any file before you accept it |

## Sources

- [Apollo 11 in Real Time](https://apolloinrealtime.org/11/) and its [Mission Control transcripts page](https://apolloinrealtime.org/11/MOCRviz/MOCRviz.html)
- [NASA Mission Transcripts: Mercury, Gemini and Apollo](https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/)
- [HYG star database](https://github.com/astronexus/HYG-Database) (CC BY-SA) and [three-starmap](https://github.com/mathiasbno/three-starmap) (HYG + constellation lines for Three.js)
- [react-three-fiber](https://r3f.docs.pmnd.rs/) and [drei](https://drei.docs.pmnd.rs/)
- [Skyfield](https://rhodesmill.org/skyfield/) for planet and Moon positions
