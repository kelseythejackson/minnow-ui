---
'minnow': minor
---

Add `<minnow-disclosure>`: shows and hides content with a native button, following the WAI-ARIA
APG Disclosure pattern (`aria-expanded`, `aria-controls`). Closed content uses
`hidden="until-found"`, so find-in-page can reveal it. Establishes Minnow's open contract for
components with an open state: a reflected `open` property, `show()` / `hide()` / `toggle()`,
cancelable `minnow-before-open` / `minnow-before-close` and `minnow-open` / `minnow-close`
events for user actions only, and focus moving to the button when content closes with focus
inside. `summary` and default slots, parts, and `--minnow-disclosure-*` tokens. Adds the
`minnow/disclosure` export and the `MinnowOpenEventDetail` type.
