# Rank Command (client)

The website that builds a Twitch chatbot `!rank` command. The streamer picks a game (League of Legends or Chess.com), enters their player, picks their chatbot (Nightbot, StreamElements or Fossabot) and writes the message. The site gives back one line to paste into chat: the streamer's message, with a URL fetch where each live number goes. Each URL returns one value, so there are no accounts and nothing is stored.

Vite + React + TypeScript, Tailwind CSS v4 and shadcn/ui. See `CLAUDE.md` for scope and rules, `design/README.md` for the design system and `docs/api-contract.md` for the API.

## Setup

Requires Node 22.12 or later (Vitest needs `^22.12 || ^24 || >=26`).

```sh
npm install
cp .env.example .env.development.local   # API settings for `npm run dev`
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
| `VITE_API_BASE` | `https://api.rankcmd.com/v1` | API base URL, no trailing slash. Used for the URLs inside the generated command (`{base}/lol/{region}/{gameName}/{tagLine}/{queue}`, the queue `solo` or `flex`, `{base}/chesscom/{username}/{scope}`, plus `?peak=true` for the Chess.com peak) and for "Check player", which asks those same URLs, plus `{base}/riot/{gameName}/{tagLine}/exists` for Riot's spelling of the Riot ID. |

`.env*` files are git-ignored except `.env.example`.

Which file to use: Vite loads `.env` and `.env.local` in every mode, but `.env.development.local` only for `npm run dev`.

## Running against the API

```sh
# .env.development.local (dev) or .env.production.local / CI env (build)
VITE_API_BASE=https://api.rankcmd.com/v1
```

Point `VITE_API_BASE` at a local backend (e.g. `http://localhost:5000/v1`) to develop against it. The API has to implement the endpoints in `docs/api-contract.md`. The lookup is called from the browser, so every response, errors included, needs `Access-Control-Allow-Origin` for the site's origin and `Access-Control-Expose-Headers: Retry-After`. Without them, the builder can only say the lookup couldn't be reached.

## Production build

```sh
VITE_API_BASE=https://api.rankcmd.com/v1 npm run build
```

`dist/` is a static site: serve it from any static host.

- **Fonts are self-hosted.** Chakra Petch, Barlow and JetBrains Mono come from `@fontsource/*` and are emitted into `dist/assets/`. The site makes no requests to Google Fonts. Browsers download only the `woff2` subsets a page needs.
- **Size.** About 449 kB of JS (142 kB gzipped) and 102 kB of CSS (42 kB gzipped). Most of the JS is `react-dom` (~65 kB gzipped), then `zod` (~23 kB) and `react-hook-form` (~18 kB).

## Not affiliated

Not affiliated with Riot Games, Chess.com or Twitch.
