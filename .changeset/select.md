---
'minnow': minor
---

Add `<minnow-select>` and `<minnow-option>`: a select-only combobox following the WAI-ARIA APG
Combobox pattern and its Select-Only example. The combobox, its label, the listbox, and the
options render in the shadow root, linked by same-tree IDs, with `aria-activedescendant` for the
active option. Every key in the example's keyboard tables, type-ahead, and the example's commit
rules (focus leaving commits). Form-associated with native selection rules (`selected` as the
default, last one wins, first enabled option otherwise), `required` with a placeholder option,
the native validation message anchored to the combobox, reset, and restore; native-shaped
`input` and `change`. Follows the open contract. The list is shown in the top layer with the
Popover API and CSS anchor positioning, start-aligned, at least as wide as the combobox, and
scrolling within `--minnow-select-listbox-max-block-size`. A `<minnow-tooltip>` can describe it.
Adds the `minnow/select` export.
