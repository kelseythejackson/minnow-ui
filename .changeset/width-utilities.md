---
'minnow': minor
---

Add width utilities to `minnow/utilities/layout.css`: `mn-width--{xs,sm,md,lg,xl}` (a width that
never overflows its container), `mn-width--full`, `mn-max-width--{xs,sm,md,lg,xl}`, and
`mn-max-width--measure` (the prose line length). The sizes come from new
`--minnow-width-{xs,sm,md,lg,xl}` tokens (16, 20, 24, 32, 36rem), so a theme can change them.
