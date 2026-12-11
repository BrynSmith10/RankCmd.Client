The message editor: the selected game's variable chips, a mono textarea on `surface-sunken`, the game's presets and a live character counter against the bot's limit.

- **Port from:** shadcn `Textarea` + `Label`, the chips from `VariableChip`, presets as ghost `Button`s.
- **Props:** `value`, `onChange`, `limit`, `renderedLength`, `label`, `variables`, `presets`, `onReset`. Pass the selected game's `variables` and `presets`.
- **Counting:** count the message as the bot will post it (variables filled with sample data), not the template. Pass that as `renderedLength`.
- **Counter states:** `ink-muted` normally, `warning` above 90% of the limit, `danger` with an icon and "over limit" past it. Over the limit never blocks the user; the output panel shows a warning notice.
- **Switching games:** a preset becomes the same preset for the new game (`carryTemplate`). A custom message is kept as written, and any variable the new game doesn't have (`unknownVariables`) gets a warning notice under the editor: "{lp} isn't available for Chess.com. Remove it or pick a preset."
- Chips insert at the cursor and keep focus in the textarea. Presets (Straight, Hype, Humble) replace the whole message. Emoji are fine inside templates.
