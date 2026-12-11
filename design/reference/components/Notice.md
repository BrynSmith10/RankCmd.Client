An inline status message: icon, an uppercase one- or two-word title in the tone's color, and a plain sentence.

- **Port from:** shadcn `Alert` (`AlertTitle`, `AlertDescription`) with `success`, `warning`, `danger` and `info` variants.
- **Props:** `tone`, `title`, `children`.
- Always icon + word + color, never color alone. `danger` uses `role="alert"`; the rest `role="status"`.
- Titles: "Player found", "Over the limit", "Not found", "Heads up". Bodies say what happened and what to do next.
- Notices sit inside the step they're about (player lookups in step 2), not in a toast.
