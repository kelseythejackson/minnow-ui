---
'minnow': minor
---

Add `<minnow-progress>`, a progress bar or spinner with the ARIA `progressbar` role: a native
`<progress>` (visually hidden) carries the role, name, and value for screen readers, and a bar, or
a ring with `shape="ring"`, drawn from tokens looks the same in every browser. Takes the native
`value` and `max`; with no `value` it's indeterminate (`:state(indeterminate)`), sweeping a segment
or turning an arc, and fading in place under reduced motion. A `label` slot or `label` names it,
else the new `loading` locale term ("Loading"); `value-text` is read instead of a percentage and
shown beside it. Themed with `--minnow-progress-*` tokens. Adds the `--minnow-motion-duration-loop`
token (1.5s), the `loading` translation term, and the `minnow/progress` export.
