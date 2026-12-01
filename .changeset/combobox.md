---
'minnow': minor
---

Add `<minnow-combobox>`, following the WAI-ARIA APG Combobox pattern (editable, with a listbox): a
text field whose list of `<minnow-option>` suggestions (optionally in `<minnow-option-group>`s)
narrows as people type, matching the start of the text or of any word, ignoring case and accents.
`completion` chooses `list` (the default), `both` (also completes inline, never while an IME
composes), or `none` (unfiltered suggestions); `auto-select` highlights the first match. Focus
stays in the field (`aria-activedescendant`); Down / Up open and move, wrapping; Enter chooses;
Escape closes, then clears; an Open button serves pointer and touch; a polite status says how
many suggestions there are once typing pauses. Form-associated through Input's text field
(label, hint, error, `required`, implicit submission): the form gets the text, or a chosen
option's `value`; `restrict` accepts only listed values. `filter` replaces the matching rule, and
`filter = null` lets a page supply options from a server. Events: `input`, `change`,
`minnow-select` (`{ option }`), and the open contract's events. Themed with `--minnow-combobox-*`
tokens, which fall back to Input's. Adds the `minnow/combobox` export.
