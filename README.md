# MissionDeck

A browser spaceship cockpit: fly through a correctly scaled universe of real stars and planets, visit the Apollo landing sites, and hear the real mission audio.

Early days: Phase 2 (the universe) is done and Phase 3 (flying) is next. So far: the real stars and constellations, the Sun, Earth, Moon and Mars, and the six Apollo landing sites. The full plan is in [docs/PLAN.md](docs/PLAN.md).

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

This downloads the source files (about 110 MB, first time only) and writes the app's data files to `data/out/`. Sources and licences are in [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

The web app needs these files, so do this before running it.

## Run

Use two terminals, both starting in the repo root:

```sh
cd api && uv run uvicorn api.main:app --reload --port 8000
```

```sh
cd web && pnpm dev
```

Then open http://localhost:5173.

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

The API isn't deployed yet; its host gets chosen in Phase 7. Until then the live site shows "API: offline".

## Folders

- `web/`: the browser app (React, TypeScript, Three.js)
- `api/`: the FastAPI server
- `pipeline/`: Python scripts that build the data files
- `data/`: downloaded and generated data, not committed
- `docs/`: the plan and notes
