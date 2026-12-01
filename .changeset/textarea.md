---
'minnow': minor
---

Add `<minnow-textarea>`, a multi-line text field on Input's shared field: the same `label`, `hint`,
and `error` (wired to a native `<textarea>` in the shadow root), user-invalid timing, form
association, and `variant` looks. It grows with its text from `rows` lines (default 3) to
`max-rows` (`resize="auto"`, the default), or has a vertical handle (`resize="vertical"`) or a fixed
height (`resize="none"`). With `maxlength` it shows a count ("120 / 500"; `hide-count` hides it),
read with the field as "120 of 500 characters" and announced politely near the limit ("20
characters left") a second after typing pauses; `countFormatter` overrides the text. Enter adds a
line and never submits. Adds the locale terms `characterCount` and `charactersLeft`, the
`--minnow-textarea-*` tokens (with the count's body-sm type tokens), and the `minnow/textarea`
export. A form with one Input and a Textarea now submits on Enter in the Input, as natively: a
textarea doesn't count as a field that blocks implicit submission.
