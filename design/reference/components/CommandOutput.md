The readout well with the generated command in mono (bot keyword in `volt-ink`) and the page's single primary action, "Copy command".

- **Port from:** a shadcn `Card` styled as a well, a `pre` for the command, the `lg` primary `Button` full width.
- **Props:** `command`, `botName`, `disabled`, `missing`, `onCopy`.
- **Copy:** writes to the clipboard, and the button shows "Copied" with a check for 2s. No toast.
- **Disabled** until the game, player and bot are set; the caption says what's missing ("Add your Riot ID to get your command.").
- The caption under the button says where to paste: "Paste it in your Twitch chat as the streamer or a mod."
- The command is the whole configuration (the message travels in the URL), so it wraps and scrolls inside the well and is never cut off.
