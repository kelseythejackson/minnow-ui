---
'minnow': minor
---

Add `<minnow-alert>`, following the WAI-ARIA APG Alert pattern: a live region (`role="alert"`,
or `role="status"` with `polite`) set through `ElementInternals`, so screen readers announce its
message without moving focus. An alert added after the page loads is announced (its content is
revealed a frame after it connects); `announce()` repeats the current message. Variants `info`,
`success`, `warning`, and `danger` set the color and a differently shaped icon; an optional
`heading` slot titles it. Adds red, amber, and green global scales and the semantic
`--minnow-color-{info,success,warning,danger}-{bg,fg,border,icon}` tokens in every theme, the
`--minnow-alert-*` component tokens, and the `minnow/alert` export.
