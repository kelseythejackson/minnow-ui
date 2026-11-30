---
'minnow': minor
---

Add `<minnow-alert-dialog>`, following the WAI-ARIA APG Alert Dialog pattern: a modal native
`<dialog role="alertdialog">` whose message (the default slot) is its description. It shares
`<minnow-dialog>`'s behavior and `--minnow-dialog-*` tokens, without light dismiss, and gives
initial focus to the first footer control (put Cancel first). Adds the `minnow/alert-dialog`
export.

Fix `<minnow-dialog>` opened in the same task it was inserted: its footer controls couldn't take
initial focus and it had no name until a later render; a footer `<minnow-button>` that hadn't
rendered yet couldn't take focus either.
