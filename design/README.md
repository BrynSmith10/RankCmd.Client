Rank Command builds a `!rank` chat command in under a minute: pick a game, enter a player, pick a chatbot, shape the message, copy one line into chat. The UI looks like an esports HUD: a near-black grid, square panels with corner brackets, chamfered controls, condensed caps and one hot accent (`volt`). The chrome is loud and precise; the words stay plain and helpful.

## Stack

- React 18 + TypeScript on Vite (or Next.js if you want server-rendered landing pages per game).
- **shadcn/ui on Tailwind CSS** for primitives: Button, Input, Label, Textarea, RadioGroup, ToggleGroup, Select, Card, Alert, Tooltip, Popover, Command. You own the component code, so the chamfers and brackets are a few classes, with no theme overrides to fight.
- Radix (inside shadcn) for keyboard and screen-reader behavior. Game tiles, bot rows and segments are all radio groups.
- `lucide-react` icons: 16px in controls, 20px in the header, stroke 1.75, square caps.
- `react-hook-form` + `zod`, one schema per game, so the player field validates before any API call.
- `cmdk` (shadcn `Command`) for game search once there are more than about eight games.

The components here (`window.RankCommand`) are reference implementations. Port each one to a shadcn-based component with the same props; each README names the primitive to start from.

### Wiring the tokens into shadcn

Map the tokens onto shadcn's CSS variables once, in `globals.css`, then use only the shadcn names in components:

| shadcn variable | Rank Command token |
| --- | --- |
| `--background` | `bg` |
| `--foreground` | `ink` |
| `--card` / `--card-foreground` | `surface` / `ink` |
| `--popover` / `--popover-foreground` | `surface-raised` / `ink` |
| `--primary` / `--primary-foreground` | `volt` / `on-volt` |
| `--secondary` / `--secondary-foreground` | `surface-raised` / `ink` |
| `--muted` / `--muted-foreground` | `surface-hover` / `ink-faint` |
| `--accent` / `--accent-foreground` | `surface-hover` / `ink` |
| `--destructive` / `--destructive-foreground` | `danger` / `on-danger` |
| `--border` | `line` |
| `--input` | `line-strong` |
| `--ring` | `focus` |
| `--radius` | `radius-xs` (2px) |

Add what shadcn has no name for as Tailwind theme keys: colors `surface-sunken`, `line-strong`, `grid-line`, `ink-muted`, `volt-hover`, `volt-ink`, `volt-soft`, `volt-dim`, `chat-name`, `chat-viewer`, the `success`/`warning`/`danger` `-soft` pairs; spacing `cut-sm`/`cut-md`/`cut-lg`; fonts `display`, `sans`, `mono`. Write the chamfer as one Tailwind plugin utility (`cut-sm`, `cut-md`) that sets the two clipped background layers described under Shape.

There is one theme, dark. Set its values on `:root` and add `class="dark"` to `<html>` so shadcn's dark-only code paths match.

## Content fundamentals

- **Voice:** a sharp caster, not a hype man. Short, plain, confident. Second person ("your rank"); "we" only when something is our fault ("We couldn't reach Riot. Try again in a minute.").
- **The chrome shouts, the sentences don't.** Titles, buttons, labels and tags are uppercase via CSS, but every string is typed in sentence case ("Copy command", "Pick your game") so screen readers and the code read normally.
- **Buttons start with a verb:** "Copy command", "Check player", "Reset message".
- **Kickers use `//`:** step kickers read "// Player" (the big numeral already gives the step), the hero kicker "Twitch chat commands // Free". Nowhere else.
- **Name the real thing:** "Riot ID" for League of Legends, "Chess.com username" for Chess.com; "Region" for League of Legends and "Time control" for Chess.com, never "server" or "mode". A Chess.com number is a "rating", never a "rank".
- **Game and bot names exactly as their owners write them:** League of Legends, Chess.com (capital C, ".com" included), Nightbot, StreamElements, Fossabot.
- **Errors say what happened and what to do:** "No player called nightowl#NA2 in NA. Check the tag after the #."
- **No emoji and no exclamation marks in the UI.** Users' message templates can have as many of both as they like; the preview renders them.
- **No gamer clichés in UI copy:** no "GG", "let's go", "pog". Those belong in the presets, as the user's voice.

## Visual foundations

### Color

- The page is `bg` with a 32px grid of `grid-line` (`.rc-gridbg`) behind the hero and builder. The header and every panel are solid `surface`, so the grid never sits under text.
- Steps are `surface` panels with a 1px `line` border and two 16px corner brackets (top-left, bottom-right) in `line-strong`. The active step's brackets turn `volt`.
- Controls (inputs, tiles, bot rows, secondary buttons) are `surface-raised`; hover goes to `surface-hover`. Control edges are `line-strong`; decorative edges are `line`.
- Output is `surface-sunken`: the chat preview, the command block, the template textarea, game monograms. Sunken means "this is what you'll get."
- `volt` is the only accent, used as a **fill**: the primary button, the selected tile edge and monogram, the selected segment, the wordmark bang, status dots. **One primary button per view**: "Copy command".
- When the accent is text (active step number, variable chips, the command keyword, links), use `volt-ink`. Text on a `volt` fill is always `on-volt`.
- Status colors come with an icon **and** a word, never color alone. Success is teal (`success`), not green, so it can't be read as `volt` or confused with `danger` by color-blind users.
- **No game brand colors anywhere in the UI.** A game is its name and its logo slot.
- Shadows only on floating layers (popovers, toasts): `shadow-pop`. Panels are flat.

### Type

- **Chakra Petch** (display: headings, numerals, buttons, overlines, tags), **Barlow** (UI and body text), **JetBrains Mono** (anything that is or becomes a command, plus counters, timestamps and tile metadata). All three are on Google Fonts; load them with `display=swap`.
- Display styles are uppercase via CSS: `display-xl` (hero, once), `heading-1` (sections), `heading-2` (step and panel titles), `button`, `overline`.
- Step numbers are `numeral`, always two digits ("02"), tabular figures.
- Body copy is `body`; field labels are `label` (uppercase, `ink-muted`); helper text is `caption`.
- Everything the user pastes into a bot is `code`; variables like `{rank}` are `code-sm` chips.

### Spacing and layout

- 4px grid. Panels pad `space-6` on desktop and `space-4` under 640px; steps stack `space-6` apart.
- **Desktop (≥1024px):** a 1200px container in two columns, `space-8` apart. Left (7/12): the four step panels. Right (5/12): a **sticky** output column with the chat preview on top, any limit warning, then the command block. Every edit shows up instantly.
- **Tablet (640–1023px):** one column; the output column follows step 4.
- **Mobile (<640px):** one column; once the command is valid, a sticky bottom bar holds the Copy button.
- **Game grid:** two tiles across at every width while there are two games; three across on desktop from five games up.
- **Header:** 64px (`space-16`), `surface` with a bottom `line`; wordmark left, "How it works" and "API" links right in `overline`-style caps.
- **Hero:** `overline` kicker, `display-xl` headline with the full stop in `volt-ink`, a `body-lg` subline in `ink-muted`, max 560px wide.

### Shape, borders, depth

- **Rank Command is square.** `radius-none` for panels, wells and tiles; `radius-xs` (2px) for inputs, segments, bot rows, chips, tags and notices. `radius-full` only for status dots.
- **Chamfers carry the shape.** Buttons, game tiles, the wordmark bang and game monograms have their top-left and bottom-right corners cut at 45°: `cut-sm` (6px) on buttons and small squares, `cut-md` (10px) on tiles and `lg` buttons, `cut-lg` (16px) on hero-scale blocks only.
- Build a chamfered control as an unclipped element with two clipped layers behind its content: an edge layer (`::before`, inset 0) and a fill layer (`::after`, inset 1px). The focus ring lives on the unclipped element, so it is never cut off.
- **Corner brackets carry the panels.** Steps get brackets, not chamfers, so the eye reads panels and controls as different things.
- Borders are 1px. Selection on tiles is a 2px `volt` edge (the fill layer insets 2px), so nothing moves.

### States and motion

- **Focus:** every interactive element shows a 2px solid `focus` outline at 2px offset. Never remove it.
- **Hover:** fills move one step (`surface-raised` → `surface-hover`, `volt` → `volt-hover`); edges go `line` → `line-strong`. No scaling, lifting or glow.
- **Selected:** `volt` edge or fill plus a word ("Selected", "Done", "Current").
- **Disabled:** 50% opacity, `cursor: not-allowed`, and a caption saying what's missing.
- **Loading:** the button keeps its place, swaps in a spinner and reads "Checking"; the chat reply becomes a `surface-hover` skeleton bar.
- **Motion:** 120–160ms ease-out on color and edge changes; the new bot reply fades in once (200ms). No scanlines, glitch effects or looping animation. Under `prefers-reduced-motion`, turn all of it off.

## The builder flow

1. **Game:** `GameTile`s for League of Legends and Chess.com in a radio grid. Changing game rewrites the player label and placeholder, the scope control (Region or Time control) and the variable chips and presets, and clears the player because the ID formats differ. A preset message becomes the same preset for the new game; a custom message is kept, and variables the new game lacks get a warning notice.
2. **Player:** a mono `TextField` (Riot IDs need a `#` tag; Chess.com usernames have no spaces), "Check player" (secondary) for an optional lookup, and a `SegmentedControl` for Region (NA, EUW, EUNE, KR, BR, OCE) or Time control (Rapid, Blitz, Bullet, Daily). The result shows as a `Notice` inside the step.
3. **Chatbot:** `BotOption`s for Nightbot (400 characters), StreamElements and Fossabot (500 each), each showing its fetch syntax and limit.
4. **Message:** the `TemplateEditor`: the selected game's variable chips and presets, a mono textarea, and a counter against the bot's limit (Nightbot 400, others 500) based on the filled message.
5. **Output (sticky):** `ChatPreview` with sample data, then `CommandOutput` with the full command and the one primary button.

The template travels to the API in the URL (`?msg=…`), so the command the user pastes is the whole configuration: no accounts, nothing saved server-side. Say so in the footer.

## Iconography

- Lucide (`lucide-react`): `Copy`, `Check`, `Plus`, `Search`, `CircleAlert`, `TriangleAlert`, `CircleCheck`, `Info`, `RotateCcw`, `Sparkles` (presets), `LoaderCircle` (spinner). 16px in controls, 20px in the header, stroke 1.75, `stroke-linecap="square"` to match the square shapes, `currentColor`.
- The reference components here draw simple stand-ins inline; swap in the matching Lucide icon when porting.
- **No game logos in this system.** Each `GameTile` has a monogram slot (LoL, CC) on `surface-sunken`. Swap in a single-ink logo only once you have permission under each publisher's fan-content or trademark rules, and keep a "Not affiliated with…" line in the footer either way.

## Wordmark

No logo file yet. The wordmark is typographic: a 30px `volt` square chamfered at `cut-sm` holding a bold `!` in `on-volt` (Chakra Petch 700), then "Rank Command" in Chakra Petch 700, 18px, uppercase, 0.12em tracking, in `ink`. The bang square alone is the favicon and the compact header mark. Place it on `bg` or `surface` only.
