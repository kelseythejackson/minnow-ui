---
'minnow': minor
---

`<minnow-toolbar>` has a new default look and an optional one-row layout.

- **New look:** a flat band in `--minnow-color-surface-raised` with no border, 4px / 8px padding,
  and a 4px gap; separators are lighter (`--minnow-color-border-subtle`) and stop 8px short of the
  row's edges. The token names are unchanged; their defaults changed (`--minnow-toolbar-bg`,
  `-gap`, `-padding`, `-border-width`, `-separator-color`). Separators now use
  `--minnow-border-width` rather than `--minnow-toolbar-border-width`. To keep the old look, set
  `--minnow-toolbar-bg: var(--minnow-color-surface)`, `--minnow-toolbar-border-width: 1px`,
  `--minnow-toolbar-gap: var(--minnow-space-2)`, `--minnow-toolbar-padding: var(--minnow-space-1)`,
  and `--minnow-toolbar-separator-color: var(--minnow-color-border)`.
- **Quiet buttons:** a `<minnow-button>` or `<minnow-menu-button>` with no `variant` inside a
  toolbar has no fill until hovered, its icons in the subtle text color, and a pressed toggle in
  the solid action color. A button with a `variant` keeps its look. A `<minnow-copy-button>` in a
  toolbar is quiet too: no fill or edge, 40px tall, and its icon after the label.
- **`overflow="expand"`:** one row, with the controls that don't fit behind a "More controls"
  button (`more-label`, the new `moreControls` locale term) that shows them as more rows. Adds
  `open`, `show()`, `hide()`, `toggle()`, the read-only `overflowing`, the open-contract events,
  the `row`, `toggle`, and `overflow` parts, `:state(overflowing)`, and
  `--minnow-toolbar-toggle-bg-open`.
- `<minnow-button>`: new `--minnow-button-fg-pressed`, a pressed toggle's text color.
