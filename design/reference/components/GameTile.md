A chamfered, selectable tile for one game: monogram, game name in caps and a mono line naming the player field and what the command reports.

- **Port from:** Radix `RadioGroup.Item` (via shadcn `RadioGroup`) rendered as a tile; the grid is the `RadioGroup` root, so arrow keys move between games.
- **Props:** `game`, `selected`, `onSelect`, optional `meta` (defaults to `game.meta`).
- **Games at launch:** League of Legends ("Riot ID · Rank · LP") and Chess.com ("Username · Rating").
- **Layout:** two across at every width while there are only two games. Go to three across on desktop once there are five or more, and add a shadcn `Command` search above the grid past about eight.
- **Selected:** a 2px `volt` edge, the monogram fills `volt`, and a "Selected" flag top right. Hover lifts the fill one step; nothing scales or moves.
- **No brand colors and no logos** until you have permission under Riot's and Chess.com's brand rules. The monogram slot (LoL, CC) takes a cleared single-ink logo later.
