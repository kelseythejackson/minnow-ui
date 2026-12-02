---
'minnow': minor
---

`<minnow-disclosure>` (and so `<minnow-accordion>`) now animates opening and closing: the content
fades, and slides its height in browsers that can animate to `auto` (Chromium). New tokens
`--minnow-disclosure-motion-duration` (falls back to `--minnow-motion-duration-medium`; `0s` turns
it off) and `--minnow-disclosure-motion-easing` (falls back to `--minnow-motion-easing`). No motion
under `prefers-reduced-motion: reduce` or in forced colors. Events, focus, and find-in-page are
unchanged; `minnow-open` / `minnow-close` fire as the animation starts.
