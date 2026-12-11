Chamfered buttons with uppercase Chakra Petch labels; `primary` is the one `volt` action per view.

- **Port from:** shadcn `Button`. Keep its variants and replace the classes with the chamfer layers (two clipped pseudo-elements behind the label, so the focus ring stays rectangular and visible).
- **Variants:** `primary` (Copy command only), `secondary` (Check player and other actions), `ghost` (presets, reset, toolbars), `danger` (clearing everything).
- **Sizes:** `lg` 48px for the Copy button, `md` 40px default, `sm` 32px in toolbars.
- **States:** `loading` swaps the icon for a spinner and disables the button; keep the label as the in-progress verb ("Checking"). `disabled` is 50% opacity; always pair it with a caption saying what's missing.
- Label text is typed in sentence case and starts with a verb. Icons are 16px Lucide, before the label.
- Don't put two primary buttons in one view, and don't use `volt` for anything destructive.
