A square `surface` panel with corner brackets that holds one builder step: a big two-digit number, an overline kicker and an uppercase title.

- **Port from:** shadcn `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`), radius set to `radius-none`, with the brackets as `::before`/`::after`.
- **Props:** `step`, `title`, `kicker`, `description`, `status`, `children`.
- **Status:** `active` (brackets and number go `volt`, "Current" tag) for the first incomplete step; `done` (Done tag in `volt-soft`); `idle` for the rest. All steps stay open and editable: status only guides the eye.
- Panels have no shadow and no rounded corners. Don't put a primary button inside a step; the only primary action is in the output panel.
- Titles are short and imperative: "Pick your game", "Enter your player", "Choose your chatbot", "Write the message".
