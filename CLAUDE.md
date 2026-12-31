# MissionDeck

A browser spaceship cockpit: fly through a correctly scaled universe of real stars and planets, travel to the Apollo landing sites, and hear the real mission audio with the transcript as synced chat messages.

The full plan with checklists is in `docs/PLAN.md`. Work one phase at a time, in order: universe → navigation → cockpit.

## About the developer

- Comfortable with Python and FastAPI; **new to frontend (React, TypeScript, CSS, Three.js)**.
- Before writing code that uses a frontend concept for the first time in this repo (components, hooks, the render loop, shaders, CSS Grid, Zustand), explain it in 3–6 plain sentences using this project's code as the example.
- After each change, say in 2–3 sentences what changed and which file to look at to understand it.
- Prefer simple, readable code over clever code. No abstraction until something is repeated three times.

## Layout

- `web/` — Vite + React + TypeScript app
  - `src/world/` — scale system and coordinates (`coords.ts`), star and body loading, `systems.ts` (planets of other stars), `labels.ts` (which names to show), `skyMap.ts` (the star map, a tilted disc)
  - `src/scene/` — react-three-fiber components: `Layers` (draws stars, then the solar system), `Stars`, `Constellations`, `Sun`, `SolarSystem`, `Planet`, `Rings`, `SodiumTail`, `Exoplanets`, `WhenNear` (loads big maps only when needed), `WorldLabels`, `NearStar`, `LandingSite`, `Flight` (moves the ship, turns the camera), `PointerControls`, `Warp` (streaks), `Wormhole`, `view.ts` (field of view, and how far the picture is shifted up), `Halo` (air, northern lights, dust and star rays)
  - `src/ship/` — `shipStore.ts` (Zustand), `stepShip.ts` (runs one frame), `input.ts`, `flight.ts`, `autopilot.ts` with `path.ts`, `timing.ts` (top speed, turns, wormholes) and `styles.ts` (how each arrival looks), `manoeuvres.ts`, `safety.ts`, `pick.ts`
  - `src/cockpit/` — the UI: `Cockpit` (the layout), `Canopy` (window frame, desk, lamps), `Panel`, `Navigation` (`Destinations`, `StarMap`), `Comms` (`Archive`, `TranscriptSearch`, `Transcript`), `Dashboard` (`Readouts`, `Controls`, manoeuvres, lights), `HeadingTape`, `TargetFrame`, `FlightStatus`, `Warning`; `cabinLights.ts` (theme), `panelStore.ts` (which panels are open)
  - `src/mission/` — `missionClock.ts`, audio player, transcript sync
  - `src/api/` — generated types (`types.ts`, never edit by hand) and fetch helpers
  - `tests/` — all unit tests, one test file per source file (`src/scene/cubeStore.ts` → `tests/cubeStore.test.ts`)
- `api/` — FastAPI app (`api/main.py`, `api/routers/`, `api/models.py`, `api/database.py`, `api/schema.py`); tests in `api/tests/`, one file per module
- `pipeline/` — Python scripts that build everything in `data/out/`; tests in `pipeline/tests/`, one file per module. Transcripts are corrected by hand in `pipeline/missions/*.csv`
- `data/raw/` (git-ignored downloads), `data/out/` (generated app data; the web app needs it, and `web/public/data` links to it), `data/api/missiondeck.db` (the API's read-only database, built by the pipeline)
- `docs/` — `PLAN.md`, `DECISIONS.md` (why things are the way they are; add to it when a choice isn't obvious), `scale.md`, `DATA_SOURCES.md`, `perf.md`

## Commands

- Web dev server: `cd web && pnpm dev` (proxies `/api` to `localhost:8000`)
- Web tests: `cd web && pnpm test` (Vitest) · type check: `pnpm typecheck` · lint: `pnpm lint`
- Screenshots: `cd web && pnpm shot` (Playwright; saves to `web/shots/`; `pnpm shot moon Moon` flies to the Moon first) · compare with the reference pictures: `pnpm shot:compare`, and after an intended change `pnpm shot:compare --update`
- API: `cd api && uv run uvicorn api.main:app --reload --port 8000`
- API tests: `cd api && uv run pytest -q` · lint: `uv run ruff check . && uv run ruff format .`
- Build data: `uv run python -m pipeline.build` · pipeline tests: `uv run pytest -q pipeline`
- Regenerate API types: `cd web && pnpm gen:api` (the API doesn't need to be running; a test fails if you forget)

## Hard rules

1. **Scale and precision.** True positions live on the CPU as 64-bit numbers (kilometres for the solar system, parsecs for stars). Nothing large is handed to Three.js directly: every frame, positions are made relative to the ship in `src/world/coords.ts`. Never re-derive this conversion elsewhere. Read `docs/scale.md` before touching it.
2. **One source of truth per thing.**
   - Ship state only in `shipStore`. UI components read from it and call its actions; they never move the camera themselves.
   - Mission time only in `missionClock`, driven by the audio element. Never add a second timer for transcript or captions.
3. **Safety system is always on.** Every flight mode (free, autopilot, rebound) goes through `safety.ts`. Autopilot routes must be validated so they never cross a body's safety radius; there is a test for this, keep it passing.
4. **Performance budget:** 60 FPS on the dev laptop, 30+ FPS on a mid-range phone. No per-frame object allocation inside `useFrame` (reuse vectors). Stars are one `Points` object, not one mesh per star. Check with `<Stats>` after any scene change.
5. **Data comes from the pipeline.** The web app never parses raw catalogues. If the app needs a new field, add it in `pipeline/` and rebuild.
6. **API stays small and typed.** Pydantic models in `api/models.py`; after changing them, regenerate `web/src/api/types.ts`. Large files (stars, textures, audio) are static files, never served through FastAPI.
7. **Licences and credits.** Every data, texture or audio source gets an entry in `docs/DATA_SOURCES.md` with its licence and required credit before it's used. Do not re-host Apollo in Real Time files until permission is recorded there.
8. **Accessibility:** controls are real `<button>` elements with visible focus; respect `prefers-reduced-motion` (no warp streaks or camera shake).
9. **Secrets** (API keys) only in `.env` files, never committed or logged.

## Visual work

- After any change that affects what's on screen, run `pnpm shot` and look at the screenshot before saying it's done. Compare with the reference shots in `web/shots/reference/` when they exist.
- Keep the debug panel (`leva`) and `<Stats>` behind `import.meta.env.DEV`.

## Workflow

- Start each task by reading the current phase in `docs/PLAN.md`; tick its checkbox when finished.
- Small steps: one component, module or endpoint per change, with a test where logic is involved (coords, safety, autopilot, clock sync, API).
- Before calling something done: `pnpm typecheck && pnpm test && pnpm lint` (web) and `uv run pytest` (api/pipeline) for whatever changed.
- Ask before: adding a dependency, changing the scale system or units, changing the data file formats, or anything that drops FPS.

## Style

- TypeScript strict mode; function components and hooks only; one component per file, named like the file.
- Styling with CSS modules and CSS variables (`--bg`, `--fg`, `--accent`, `--glass`); themes switch via `data-theme` on `<html>`.
- Python: ruff defaults, type hints, `pathlib`, Pydantic models for anything crossing the API.
