# MissionDeck

A browser spaceship cockpit: fly through a correctly scaled universe of real stars and planets, visit the Apollo landing sites, and hear the real mission audio.

**Try it: https://missiondeck.pages.dev**

![Flying from Earth to the Apollo 11 landing site](docs/images/fly-to-apollo-11.gif)

You can fly through the real stars and constellations, visit all eight planets and 40 planets of other stars, and hear all six Apollo landings where they happened, while the words appear as messages. The full plan is in [docs/PLAN.md](docs/PLAN.md), and the reasons behind it in [docs/DECISIONS.md](docs/DECISIONS.md).

## How it works

**The scale is real.** Betelgeuse is more than ten billion times further away than the Moon, and a graphics card can't handle numbers that far apart: planets would shake. So the exact positions stay on the processor, and the ship never moves. On every frame the universe is moved around it instead, and the stars and the solar system are drawn as two separate layers. More in [docs/scale.md](docs/scale.md).

**You can't crash.** Every body has a warning zone. Fly in, and the ship slows down, sounds an alarm and turns you back. The check looks at the whole line the ship moved along, so even at top speed it can't jump through a planet. Tests try 20,000 random moves and 1,000 random trips.

**The sound is the clock.** The messages, the captions, the countdown and the cabin lights have no timer of their own. They all read the time of the recording, so the words can't drift away from the voices, even when you jump to another moment.

**It loads quickly.** The first view takes 1.3 seconds on a 10 Mbit/s connection and downloads 1.1 MB. It draws about 750 frames per second on a fast laptop, and makes the picture simpler by itself on a slow device. More in [docs/perf.md](docs/perf.md).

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

This downloads the source files (about 155 MB, first time only) and writes the app's data files to `data/out/` and the API's database to `data/api/`. Sources and licences are in [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md).

The web app needs these files, so do this before running it.

## Run

Use two terminals, both starting in the repo root:

```sh
cd api && uv run uvicorn api.main:app --reload --port 8000
```

```sh
cd web && pnpm dev
```

Then open http://localhost:5173. Everything works without the API too; with it, the transcript search finds more ("landing" also finds "landed").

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
| Fly to Apollo 11, 12, 14, 15, 16 or 17 and press Play | Hear the landing. Click a message, drag the bar or search to jump to a moment |

The arrow in the bottom bar shows buttons that do the same as the keys. Click a panel's title to open or close it.

## Check

Run each line from the repo root:

```sh
cd web && pnpm typecheck && pnpm test && pnpm lint
uv run pytest -q && uv run ruff check . && uv run ruff format --check .
cd web && pnpm shot   # saves web/shots/latest.png
cd web && pnpm shot:compare   # compares three views with web/shots/reference/
cd web && pnpm measure   # loading times and frame rate
```

## CI/CD

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs the checks above on every pull request and every push to `main`. The screenshot is attached to each run under "Artifacts".

When the checks pass on `main`, the web app deploys to Cloudflare Pages. That step is skipped until you set it up:

1. In Cloudflare, create a Pages project named `missiondeck` (Direct Upload, production branch `main`).
   If the project is connected to Git instead, turn off its automatic deployments for production and previews. Otherwise Cloudflare also publishes every push itself, without waiting for these checks.
2. Create an API token with the "Cloudflare Pages: Edit" permission.
3. In the GitHub repo, under Settings → Secrets and variables → Actions, add the secret `CLOUDFLARE_API_TOKEN` and the variable `CLOUDFLARE_ACCOUNT_ID`.

The API isn't hosted, and the live site doesn't need it: the transcripts and a simpler search are built in. To host it somewhere, for example on Render:

1. On that host, set `ALLOWED_ORIGINS` to the address of the site, such as `https://missiondeck.pages.dev`.
2. In the GitHub repo, add the variable `API_URL` with the address of the API. The next deploy uses it.

## Folders

- `web/`: the browser app (React, TypeScript, Three.js)
- `api/`: the FastAPI server
- `pipeline/`: Python scripts that build the data files
- `data/`: downloaded and generated data, not committed
- `docs/`: the plan and notes

## What I learnt

I came to this project knowing Python and FastAPI, and new to the frontend: React, TypeScript, CSS and 3D graphics.

- **A graphics card runs out of digits.** It keeps about 7 digits of a number, so far from the Sun a planet can only move in jumps of several kilometres. The fix was not a different unit, but a different origin: keep the ship at zero, move the universe around it, and subtract *before* rounding. I knew floating-point numbers from Python, but had never seen the error shake on a screen.
- **A 3D scene is a loop, not a request.** In FastAPI, code runs when somebody asks for something. Here it runs on every frame, so movement has to depend on the time that has passed, or the ship would fly faster on a faster computer.
- **One source of truth matters in a frontend too.** I would not store the same fact in two database tables. In the same way, the messages, captions and countdown have no timers of their own: they all read the time of the recording.
- **Do the heavy work early.** A Python pipeline prepares the stars, maps and transcripts once. The browser only loads the results, and the finished site turned out not to need a server at all.
- **Real data is messy.** One NASA tape runs 0.3% too fast, which would have put the words 3 seconds out at touchdown. Recordings differ in loudness, and the typed transcripts are rounded to whole seconds. Every source also has a licence and a credit to respect.
- **Tests need testing.** We planted bugs on purpose to see whether the tests would notice. Some were missed, and those showed which tests were still needed.
- **Looking is a test as well.** With every test passing, the stars still disappeared on slow computers. Only a picture of the running site showed it.
- **How a website gets online.** A change goes to a branch, a pull request runs the checks, and merging into `main` publishes the site. Passwords for that belong in GitHub's secrets, never in the code.

Next I want to go deeper into React and shaders, the small programs that run on the graphics card.

## Credits

Everything here is built on the work of others: NASA, the HYG star database and more. The list is in [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md), and under "Credits" in the Comms panel.
