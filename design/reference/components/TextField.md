A labeled text input with an uppercase label above and a hint or error below.

- **Port from:** shadcn `Input` + `Label`, wired to `react-hook-form` with a `zod` schema per game.
- **Props:** `label`, `value`, `onChange`, `placeholder`, `hint`, `error`, `mono`.
- The label names the real thing for the selected game: "Riot ID" for League of Legends, "Chess.com username" for Chess.com. The placeholder is a realistic example (`nightowl#NA1`, `nightowl`), never "Enter username".
- Riot IDs need a `#tag`. Chess.com usernames have no spaces and aren't case-sensitive; strip a leading `@` if someone types one.
- An `error` replaces the hint, turns the border `danger` and adds an icon. Say what's wrong and how to fix it: "Add your tag after the #, like nightowl#NA1."
- Inputs are square (`radius-xs`), `surface-raised` on a `line-strong` edge; focus turns the edge `volt` and adds the 2px `focus` ring.
