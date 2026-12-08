---
'minnow': minor
---

Add `<minnow-file-upload>`: a form field for choosing files, with a labeled "Choose files" button in
a panel that also takes dropped files, and a list of the chosen files, each with its own remove
button. It is form-associated, so the files are sent with the form as from a native
`<input type="file">`; it uploads nothing itself. It adds what the native input can't: removing one
file, adding more to a selection, dropping files, and checking `accept`, `max-file-size`, and
`max-files` as files arrive, saying why a file wasn't added and firing `minnow-reject`. Also
`multiple`, `capture`, `required`, `name`, `label`, `hint`, and `error`, with `input`, `change`, and
`cancel` as natively. Adds the `minnow/file-upload` export.
