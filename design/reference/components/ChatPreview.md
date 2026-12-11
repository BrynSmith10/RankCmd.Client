A readout well showing how the command will look in chat: a viewer types `!rank`, the bot replies with the message filled with sample data.

- **Port from:** a plain component inside a shadcn `Card` styled as a well (`surface-sunken`, `line` border, no radius).
- **Props:** `botName`, `reply`, `trigger`, `viewer`, `loading`.
- Updates on every keystroke. The bot reply fades in over 200ms when it changes (off under `prefers-reduced-motion`); `loading` shows a skeleton bar.
- Use sample data, and say so in the header ("Sample data"). Once the player is checked, fill `{player}` with their real name.
- Keep it generic chat, not a copy of Twitch's UI: no Twitch badges, logos or layout.
