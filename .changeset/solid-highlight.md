---
'minnow': minor
---

**Breaking:** highlighted and selected list items are now a solid fill in the action color with
matching text, instead of a pale tint with a bar at the leading edge, and the bar's tokens are
removed. The background and text tokens now fall back to `--minnow-color-action-bg` / `-fg`; if
you set them to a pale tint, pick a background with at least 3:1 contrast against the list.

- `<minnow-select>`: the active option. Removes `--minnow-select-option-indicator-color` and
  `-width`.
- `<minnow-combobox>`: the active option. Removes `--minnow-combobox-option-indicator-color` and
  `-width`.
- `<minnow-command-palette>`: the active item, its description and shortcut hint included; an
  active disabled item shows a ring instead. Removes
  `--minnow-command-palette-item-indicator-color` and `-width`.
- `<minnow-menu-button>`: the focused item; a focused disabled item shows a ring instead. Removes
  `--minnow-menu-item-indicator-color` and `-width`.
- `<minnow-menubar>`: focused items in the bar and its menus, as Menu Button's.
- `<minnow-tree>`: the selected row; its focus ring is drawn in the row's text color. Removes
  `--minnow-tree-indicator-color` and `-width`.
- `<minnow-treegrid>`: the selected row; its focus rings are drawn in the row's text color.
  Removes `--minnow-treegrid-indicator-color` and `-width`.
