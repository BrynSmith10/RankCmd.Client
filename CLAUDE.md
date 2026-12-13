# Rank Command

A website (and API) that builds a Twitch chatbot `!rank` command. The streamer picks a game, enters their player, picks their chatbot and writes the message. The site gives back one line to paste into chat. The API returns one value per URL (`/v1/chesscom/{player}/blitz` returns `1482`), and the site builds the whole message around it: fixed variables are written into the command, and each live variable becomes the bot's URL fetch of its value. There are no accounts and nothing is stored server-side.

## Launch scope

Build only these. Don't add other games or bots, and don't leave stubs for them.

- **Games:** League of Legends and Chess.com.
- **Chatbots:** Nightbot, StreamElements, Fossabot.

The two games report different things, so **each game has its own variables, presets and scope control**:

| | League of Legends | Chess.com |
| --- | --- | --- |
| Player field | Riot ID (`name#tag`) | Chess.com username |
| Scope control | Region: NA, EUW, EUNE, KR, and Queue: Solo/Duo, Flex | Time control: Rapid, Blitz, Bullet, Daily |
| Variables | `{player}` `{rank}` `{region}` `{game}` | `{player}` `{rating}` `{peak}` `{mode}` `{game}` |
| Live (one URL each) | `{rank}` (`Platinum II 63 LP`) | `{rating}`, `{peak}` (`…?peak=true`) |
| Presets | Straight, Hype, Humble | Straight, Hype, Humble |

When the user switches games, a preset message becomes the same preset for the new game (`carryTemplate`). A custom message is kept as written, and any variable the new game doesn't have gets a warning (`unknownVariables`).

## Design system: read before any UI work

Everything is in `design/`. It is the source of truth for how the site looks and reads.

- `design/README.md`: the brand book. Voice and copy rules, color, type, layout, states, motion, the builder flow, icons, wordmark. Follow it.
- `design/theme.css`: the tokens wired into Tailwind v4 and shadcn/ui, plus the `type-*`, `chamfer`, `brackets` and `grid-bg` utilities. Generated from `design/tokens.json`.
- `design/screenshots/`: how each component and the full builder page must look (`builder-page.png` with League of Legends, `builder-page-chesscom.png` with Chess.com). Check your work against these.
- `design/reference/`: the reference implementation, to port, not to import:
  - `bundle.js`: plain React (`React.createElement`, no JSX) for all 12 components, plus the data and logic: `GAMES`, `BOTS`, `renderTemplate`, `buildUrl`, `buildCommand`, `unknownVariables`, `carryTemplate`.
  - `bundle.css`: the reference styles. Every value there is a token; translate it to Tailwind classes using `theme.css`.
  - `index.d.ts`: the `Game`, `Bot` and component prop types. Keep these props when porting.
  - `components/*.md`: per-component guidelines, including which shadcn primitive to start from.
  - `prototype.html`: the whole builder page working in a browser. Open it to see the intended behavior.

## Stack

- Vite + React + TypeScript
- Tailwind CSS v4 (`@tailwindcss/vite`) + shadcn/ui (Radix underneath)
- `lucide-react` icons, `react-hook-form` + `zod`
- Fonts self-hosted via Fontsource: `@fontsource/chakra-petch` (500, 600, 700), `@fontsource/barlow` (400, 500, 600, 700), `@fontsource/jetbrains-mono` (400, 500, 600)

## Wiring the theme (first session)

1. Scaffold Vite (react-ts), add Tailwind v4 with the Vite plugin, then run `npx shadcn@latest init`.
2. shadcn writes its own `:root`, `.dark` and `@theme inline` blocks into `src/index.css`. Delete those three blocks and import ours instead, so the file starts:
   ```css
   @import "tailwindcss";
   @import "tw-animate-css";
   @import "../design/theme.css";
   ```
   Keep shadcn's `@custom-variant dark` line if it added one.
3. Import the font weights listed above in `src/main.tsx`.
4. Put `class="dark"` on `<html>` in `index.html`. Dark is the only theme.
5. Add shadcn primitives as needed: `button input label textarea radio-group toggle-group card alert tooltip`.

## Rules

- **Tokens only.** Use shadcn names (`bg-background`, `bg-card`, `bg-primary`, `text-muted-foreground`, `border-input`) or Rank Command names (`bg-surface-sunken`, `text-volt-ink`, `text-ink-muted`, `border-line-strong`). No hex values and no arbitrary values for anything that has a token.
- **Type through `type-*` utilities** (`type-heading-2`, `type-overline`, `type-button`, `type-code-sm`, …). Display styles uppercase themselves; always type strings in sentence case.
- **Shape:** square everywhere. Panels, wells and tiles get `rounded-none`; shadcn's `rounded-*` all resolve to 2px. Buttons and game tiles use `chamfer cut-sm` / `chamfer cut-md` with `cut-fill-*` and `cut-edge-*`. Never put `clip-path` on a focusable element: the focus ring would be cut off.
- **Panels** (step cards): `brackets bg-card border rounded-none`, with `bracket-volt` on the current step. No shadows on panels; `shadow-pop` only on popovers and toasts.
- **One primary (volt) button per view:** "Copy command". Everything else is secondary or ghost.
- **Radio groups** for game tiles, bot rows and segmented controls (Radix `RadioGroup` / `ToggleGroup type="single"`), with arrow-key navigation.
- **Focus ring always visible** (2px `focus`, 2px offset). Respect `prefers-reduced-motion`.
- **No brand colors or logos** for Riot, League of Legends or Chess.com. Tiles show monograms (LoL, CC) until logos are cleared. Keep "Not affiliated with Riot Games, Chess.com or Twitch." in the footer.
- **Copy:** no emoji or exclamation marks in UI text, buttons start with a verb, errors say what happened and what to do. A Chess.com number is a "rating", never a "rank". Full rules are in `design/README.md`.

## Suggested structure

```
src/
  lib/games.ts        GAMES: League of Legends and Chess.com (labels, scopes, variables, sample data, presets)
  lib/bots.ts         BOTS: Nightbot, StreamElements, Fossabot (limit, syntax, build(url))
  lib/command.ts      renderTemplate, buildUrl, buildCommand, unknownVariables, carryTemplate
  components/rc/      Wordmark, StepCard, GameTile, BotOption, SegmentedControl, TextField,
                      VariableChip, TemplateEditor, Notice, ChatPreview, CommandOutput
  pages/Builder.tsx   the builder page (layout per design/README.md and the builder screenshots)
```

Port the data and logic in `design/reference/bundle.js` into `src/lib/` first and give them types, then build components bottom-up, then the page.

## Open items (don't treat as settled)

- A message with `{rating}` and `{peak}` puts two URL fetches in one command. No bot's docs say whether that works: test it on Nightbot, StreamElements and Fossabot before shipping.
- The limit is Twitch's 500-character chat line, counted on the whole add-command line, URLs included.
- The API base URL is `https://api.rankcmd.com/v1`. It is read from `VITE_API_BASE`, which defaults to it.
- The "Check player" lookup in the prototype is faked. Wire it to the real API.
- Data sources for the API (backend work, not this front end): League of Legends needs a Riot developer API key, and a production key for a public site. It has no official "peak rank", which is why there is no `{peak}` for League of Legends. `{rank}` includes the LP, so there is no `{lp}`. Chess.com's public API (`/pub/player/{username}/stats`) needs no key, but asks for a User-Agent with contact details, and its numbers can lag behind the site.
