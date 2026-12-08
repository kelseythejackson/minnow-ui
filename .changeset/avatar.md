---
'minnow': minor
---

Add `<minnow-avatar>`: a small round or rounded-square picture of a person, a team, or an account.
It shows the photo from `src` (and `srcset`) once loaded, the initials from `label` (or
`initials`) while it loads or when there is none, and a person icon (the `icon` slot) when there
are no initials. `label` names it the same way in every state; without one it is decorative.
`shape` is `circle` (default) or `square`. A `<minnow-badge>` in the `badge` slot shows a presence
dot or a count. Re-dispatches the image's `load` and `error` on the host, as a native `<img>` does.
Adds the `minnow/avatar` export.
