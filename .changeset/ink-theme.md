---
'minnow': minor
---

Give the components a finished default look and make them easier to theme.

- **Ink palette:** the default token values are now black, white, and true greys (contrast for
  every pair is in the `src/tokens/tokens.css` header). Token names are unchanged. The
  `--minnow-color-blue-*` scale is kept but no longer used by any semantic token.
- **Dark theme:** set `data-minnow-theme="dark"`, `"light"`, or `"system"` on any element to
  choose the color roles for that subtree. Light stays the default.
- **New semantic tokens:** `--minnow-color-surface-hover`, `-surface-inverse`, `-text-inverse`,
  `-border-subtle`, `-selected-bg`, `-selected-fg`; `--minnow-radius-box`, `-control`,
  `-popup`; `--minnow-font-weight-normal`, `-strong`; `--minnow-indicator-width`;
  `--minnow-motion-duration-short`, `-medium`, and `--minnow-motion-easing` (0s under
  `prefers-reduced-motion: reduce`).
- **Motion that answers the user:** colors ease on hover and state changes, the switch thumb
  slides, and the checkbox checkmark draws in while you interact with it.
- **Select:** the active option is a tinted background with a bar at its inline-start edge,
  instead of a solid fill. The list has its own corners, border, and padding. New tokens:
  `--minnow-select-listbox-border-color`, `-listbox-radius`, `-listbox-padding`,
  `-option-indicator-color`, `-option-indicator-width`, `-option-radius`.
  `--minnow-select-radius` now sets only the trigger's corners.
- **Tooltip:** inverted colors (dark on a light page, light on a dark one).
- **Button, Disclosure:** labels use `--minnow-font-weight-strong` (new
  `--minnow-button-font-weight`, `--minnow-disclosure-font-weight`). Disclosure's hover uses
  `--minnow-color-surface-hover`.
- **Corners by role:** Button, Disclosure, and the Select trigger use `--minnow-radius-control`
  (6px); Checkbox and Tooltip use `--minnow-radius-box` (4px).
