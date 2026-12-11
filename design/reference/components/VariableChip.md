A mono chip for a template variable like `{rank}`; tapping it inserts the variable at the cursor.

- **Port from:** shadcn `Badge` rendered as a `button`.
- **Props:** `name` (without braces), `onInsert`. Without `onInsert` it is a static chip for docs and help text.
- **The chips come from the selected game**, because the games report different things:
  - League of Legends: `{player}` `{rank}` `{lp}` `{wins}` `{losses}` `{winrate}` `{region}` `{game}`
  - Chess.com: `{player}` `{rating}` `{peak}` `{wins}` `{losses}` `{draws}` `{winrate}` `{mode}` `{game}`
- `volt-soft` ground, `volt-ink` text, `volt-dim` edge that goes `volt` on hover.
