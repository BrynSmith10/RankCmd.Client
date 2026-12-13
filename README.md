# Rank Command (client)

The website that builds a Twitch chatbot `!rank` command. The streamer picks a game (League of Legends or Chess.com), enters their player, picks their chatbot (Nightbot, StreamElements or Fossabot) and writes the message. The site gives back one line to paste into chat: the streamer's message, with a URL fetch where each live number goes. Each URL returns one value, so there are no accounts and nothing is stored.

Vite + React + TypeScript, Tailwind CSS v4 and shadcn/ui. See `CLAUDE.md` for scope and rules, `design/README.md` for the design system and `docs/api-contract.md` for the API.

## Setup

Requires Node 22.12 or later (Vitest needs `^22.12 || ^24 || >=26`).

```sh
npm install
cp .env.example .env.development.local   # mock API on for `npm run dev` only
npm run dev                              # http://localhost:5173
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (Vitest), once |
| `npm run test:watch` | Unit tests in watch mode |
| `npm run lint` | oxlint |
| `npm run build` | Type-check (`tsc -b`), then production build to `dist/` |
| `npm run preview` | Serve `dist/` locally |

Before pushing, run `npm test && npm run lint && npm run build`.

## Environment variables

Vite reads these from `.env` files at **build time** and writes their values into the bundle. Changing one means rebuilding. Only `VITE_`-prefixed variables reach the browser, so never put secrets in them.

| Variable | Default | What it does |
| --- | --- | --- |
| `VITE_API_BASE` | `https://api.rankcmd.com/v1` | API base URL, no trailing slash. Used for the URLs inside the generated command (`{base}/{game}/{player}/{scope}`, plus `?peak=true` for the Chess.com peak) and for "Check player" (`{base}/lookup/lol/{player}/{scope}` for League of Legends, `{base}/chesscom/{username}/{scope}` and the same with `?peak=true` for Chess.com). |
| `VITE_USE_MOCK_API` | unset (off) | `true` answers the League of Legends "Check player" in the browser with `src/lib/api.mock.ts`. Any other value, or unset, calls the real API. Chess.com always calls the real API. |

`.env*` files are git-ignored except `.env.example`.

Which file to use: Vite loads `.env` and `.env.local` in every mode, but `.env.development.local` only for `npm run dev`. Put the mock flag in `.env.development.local` so it can't reach a production build by accident.

## Running against the mock API

Use this until the backend exists.

```sh
# .env.development.local
VITE_USE_MOCK_API=true
```

The mock covers League of Legends only: the Chess.com check always goes to `{VITE_API_BASE}/chesscom/{username}/{scope}` (and `?peak=true`). It follows `docs/api-contract.md`, with fixed answers so every state can be tested:

- A player ending in `2` (e.g. `nightowl#NA2`) returns 404, not found.
- A player ending in `9` returns 429, rate limited, with `Retry-After: 30`.
- Anyone else gets the game's sample numbers after about 0.7 s, so the loading state shows.

The mock only answers "Check player". The generated command still points at `VITE_API_BASE`, because the chatbot fetches those URLs, not the site.

## Running against a real API

```sh
# .env.development.local (dev) or .env.production.local / CI env (build)
VITE_API_BASE=https://api.rankcmd.com/v1
# VITE_USE_MOCK_API unset
```

The API has to implement both endpoints in `docs/api-contract.md`. The lookup is called from the browser, so every response, errors included, needs `Access-Control-Allow-Origin` for the site's origin and `Access-Control-Expose-Headers: Retry-After`. Without them, the builder can only say the lookup couldn't be reached.

## Production build

```sh
VITE_API_BASE=https://api.rankcmd.com/v1 npm run build
```

`dist/` is a static site: serve it from any static host.

- **The mock is left out.** With `VITE_USE_MOCK_API` not `true`, the `import("./api.mock")` branch is dropped at build time, and no mock chunk is emitted. To check: `grep -l mock.invalid dist/assets/*.js` prints nothing.
- **Fonts are self-hosted.** Chakra Petch, Barlow and JetBrains Mono come from `@fontsource/*` and are emitted into `dist/assets/`. The site makes no requests to Google Fonts. Browsers download only the `woff2` subsets a page needs.
- **Size.** About 449 kB of JS (142 kB gzipped) and 102 kB of CSS (42 kB gzipped). Most of the JS is `react-dom` (~65 kB gzipped), then `zod` (~23 kB) and `react-hook-form` (~18 kB).

## Not affiliated

Not affiliated with Riot Games, Chess.com or Twitch.
