# MissionDeck

A browser spaceship cockpit: fly through a correctly scaled universe of real stars and planets, visit the Apollo landing sites, and hear the real mission audio.

You can fly through the real stars and constellations, visit all eight planets and 40 planets of other stars, look down on the six Apollo landing sites, and search what was said during the first landing. The mission audio comes next. The full plan is in [docs/PLAN.md](docs/PLAN.md), and the reasons behind it in [docs/DECISIONS.md](docs/DECISIONS.md).

## Setup

You need Node, [pnpm](https://pnpm.io) and [uv](https://docs.astral.sh/uv/). On a Mac: `brew install node pnpm uv`.

```sh
uv sync
cd web
pnpm install
pnpm exec playwright install --only-shell chromium   # for pnpm shot
```

## Build the data

```sh
uv run python -m pipeline.build
```

This downloads the source files (about 130 MB, first time only) and writes the app's data files to `data/out/` and the API's database to `data/api/`. Sources and licences are in [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

The web app needs these files, so do this before running it.

## Run

Use two terminals, both starting in the repo root:

```sh
cd api && uv run uvicorn api.main:app --reload --port 8000
```

```sh
cd web && pnpm dev
```

Then open http://localhost:5173. Only the transcript search needs the API; everything else works without it.

## Fly

| Do this | To |
| --- | --- |
| Pick a place in the Navigation panel, or click a planet, a star or a name | Fly there (Skip arrives at once). Other stars are reached through a wormhole |
| Scroll, pinch, or W and S | Move forwards and backwards |
| Drag | Look around, or circle the planet you're at |
| A and D, or the arrow keys | Turn |
| Q and E | Roll |
| Hold Shift | Boost |
| Click the star map | Turn to that constellation |
| Orbit, Approach, Fly-by, Rendezvous | Circle the planet, go closer, pass it, or hold still |
| L | Switch the cabin lights on or off |

The arrow in the bottom bar shows buttons that do the same as the keys. Click a panel's title to open or close it.

## Check

Run each line from the repo root:

```sh
cd web && pnpm typecheck && pnpm test && pnpm lint
uv run pytest -q && uv run ruff check . && uv run ruff format --check .
cd web && pnpm shot   # saves web/shots/latest.png
cd web && pnpm shot:compare   # compares three views with web/shots/reference/
```

## CI/CD

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs the checks above on every pull request and every push to `main`. The screenshot is attached to each run under "Artifacts".

When the checks pass on `main`, the web app deploys to Cloudflare Pages. That step is skipped until you set it up:

1. In Cloudflare, create a Pages project named `missiondeck` (Direct Upload, production branch `main`).
   If the project is connected to Git instead, turn off its automatic deployments for production and previews. Otherwise Cloudflare also publishes every push itself, without waiting for these checks.
2. Create an API token with the "Cloudflare Pages: Edit" permission.
3. In the GitHub repo, under Settings → Secrets and variables → Actions, add the secret `CLOUDFLARE_API_TOKEN` and the variable `CLOUDFLARE_ACCOUNT_ID`.

The API isn't deployed yet; its host gets chosen in Phase 7. Until then the live site shows "API: offline", and its transcript search says it can't be reached.

## Folders

- `web/`: the browser app (React, TypeScript, Three.js)
- `api/`: the FastAPI server
- `pipeline/`: Python scripts that build the data files
- `data/`: downloaded and generated data, not committed
- `docs/`: the plan and notes
