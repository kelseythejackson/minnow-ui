---
'minnow': minor
---

Add `<minnow-window-splitter>`, following the WAI-ARIA APG Window Splitter pattern: two panes
(`primary` and `secondary` slots) with a focusable separator between them whose value is the
primary pane's size, in percent. The arrow keys move it on screen (Left / Right for side-by-side
panes, Up / Down for stacked ones), Home and End go to `min` and `max`, Enter collapses and
restores the primary pane, and it can be dragged; a click without a drag collapses and restores
it. `orientation`, `primary-position`, `collapsed`, `fixed` (collapse only), `step`,
`labelledby` or `label` to name it after the primary pane, and `valueFormatter` for words.
`minnow-resize` fires with `{ value, collapsed }` on every change the user makes. A pane that
scrolls with nothing focusable inside becomes a Tab stop so it can be scrolled from the keyboard.
Themed with `--minnow-window-splitter-*` tokens. Adds the `minnow/window-splitter` export.
