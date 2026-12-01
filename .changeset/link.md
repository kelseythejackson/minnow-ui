---
'minnow': minor
---

Add `<minnow-link>`, following the WAI-ARIA APG Link pattern with a native link. It wraps the
author's own `<a href>`, which stays in the light DOM (in `document.links`, and a working link
before or without JavaScript), and adds what a plain link lacks: a visible icon and hidden hint text
inside the link for links that open a new tab (from `target`), go to another site (`external`), or
download a file (`download`, with `file-info`), read as part of the link's name; and `current`,
which sets `aria-current` on the link (`current="auto"` matches the page's address, re-checked on
history changes and by `checkCurrent()`). Minnow writes only `aria-current` and the hint, and takes
both back when they stop applying. Hint text is overridable with `new-tab-label`, `external-label`,
and `download-label`. Always underlined, with visited, hover, current-page, focus, and forced-colors
styles from `--minnow-link-*` tokens; the page's own CSS wins. Adds the semantic tokens
`--minnow-size-icon-inline` and `--minnow-space-icon-inline`, and the `minnow/link` export.
