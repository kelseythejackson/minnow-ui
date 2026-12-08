---
'minnow': minor
---

Add `<minnow-toast>` and `<minnow-toast-region>`: short notifications in a corner of the screen,
announced without moving focus (`role="status"`, or `alert` with `assertive`). One region per page
stacks them, shows up to `max` at a time at its `placement`, and gives keyboard users a way in with
F8 (`hotkey`). A toast stays at least 5 seconds (`duration`, 6 by default; `0` stays until closed),
waits while the pointer or focus is on the toasts or the page is in the background, and never times
out when it has buttons in its `actions` slot. `variant` sets the tone; the `heading` and `icon`
slots are optional. Shown with the region's `toast()` for text,
or by adding a `<minnow-toast>` and calling `show()`; fires
`minnow-before-close` and `minnow-close`. The region moves into an open modal dialog so its toasts
stay usable. Adds the `minnow/toast` export.
