---
'minnow': minor
---

Input, Spinbutton, Slider, and Multi-Thumb Slider take a `hint` attribute: the hint as plain text,
shown under the control and read as its description. The `hint` slot is still there for markup and
wins when both are set: the attribute's text is the slot's fallback content, in the same element.
