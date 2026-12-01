---
'minnow': minor
---

**Breaking:** in Input, Spinbutton, Select, Slider, Multi-Thumb Slider, Meter, Checkbox, and
Switch, the `label` attribute is now the visible label, as plain text. Before, it was an
invisible name (`aria-label`). The label slot (`label`; the default slot in Checkbox and Switch)
is still there for markup and wins when both are set: the attribute's text is the slot's
fallback content, in the same label element. To keep a label invisible, add the new `hide-label`
attribute: the label is visually hidden and stays the accessible name. Button's icon-only
`label`, Dialog's, and Feed's are unchanged (invisible names). Migrate by adding `hide-label`
wherever `label` was meant to be invisible (for example a checkbox in a table row).
