---
'minnow': minor
---

Add `<minnow-input>`, a single-line text field (`text`, `email`, `url`, `tel`, `password`,
`search`) with a native `<input>` in its shadow root. The `label` slot or `label` attribute names
it; the `hint` slot and the error message describe it. Errors appear once the user has left a
changed field or tried to submit, and an `error` attribute shows your own message and blocks
submission. Password fields have a show-password button (`no-reveal` to remove it); search
fields have a clear button, and Escape clears them in every browser. Enter submits the form as
a native field does. `start` and `end` slots hold adornments. Form-associated: submits, resets,
restores, and validates like a native input. Themed with `--minnow-input-*` tokens. Adds the
`minnow/input` export.
