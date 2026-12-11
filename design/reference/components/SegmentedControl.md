A row of square options where exactly one is on, painted `volt`; used for the game's region or time control.

- **Port from:** shadcn `ToggleGroup` with `type="single"` (or Radix `RadioGroup` styled as segments). It must behave as a radio group: arrow keys move and select, Tab enters and leaves.
- **Props:** `label`, `options` (strings or `{value, label}`), `value`, `onChange`.
- League of Legends shows **Region** (NA, EUW, EUNE, KR, BR, OCE); Chess.com shows **Time control** (Rapid, Blitz, Bullet, Daily).
- Use for 2–6 short options. Over six (a full region list), use a shadcn `Select` styled like `TextField`.
