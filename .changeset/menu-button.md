---
'minnow': minor
---

Add `<minnow-menu-button>`, `<minnow-menu-item>`, and `<minnow-menu-group>`, following the
WAI-ARIA APG Menu Button pattern. A native button (styled and themed like `<minnow-button>`)
opens a `role="menu"` popup; Enter, Space, and the arrow keys open it, the arrows move through
items and wrap, Home and End go to the ends, typing jumps to an item, and Escape or Tab closes it.
Items can be actions, checkbox items, or radio items grouped by `<minnow-menu-group label>`, with
`<hr>` separators, icons, and shortcut hints (`keyshortcuts` announces a real shortcut). Choosing
an item closes the menu and focuses the button before the item's `click` listeners run, then
fires `minnow-select` with `{ item, value, checked }`. Themed with `--minnow-button-*` and
`--minnow-menu-*` tokens. Adds the `minnow/menu-button` export.
