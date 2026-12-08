---
'minnow': minor
---

Add `<minnow-command-palette>`, `<minnow-command-palette-item>`, and
`<minnow-command-palette-group>`: a searchable list of commands in a modal dialog, following the
WAI-ARIA APG Combobox pattern inside the Dialog (Modal) pattern. It is built on the same native
`<dialog>` as `<minnow-dialog>`, so the page behind is inert and Escape closes it; the search field
takes focus on open. Typing filters the items by their text and `keywords`, and Enter runs the
active one, firing `minnow-select`; `minnow-search` reports each change of text, for results from
a server, with `loading` while they arrive. Items take an icon (`start`), a `description`, and a
shortcut hint (`end`, with `keyshortcuts`); each is named by all of its visible parts. Groups have
a heading (`label`). Also `placeholder`, `query`, `keep-query`, `show-label`, and the `empty` and
`footer` slots, with `show()`, `hide()`, and `toggle()`. Adds the `minnow/command-palette` export.
