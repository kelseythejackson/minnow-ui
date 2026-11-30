---
'minnow': minor
---

Add `<minnow-tabs>`, `<minnow-tab>`, and `<minnow-tab-panel>`, following the WAI-ARIA APG Tabs
pattern. The tabs form one tablist with a single Tab stop; the arrow keys move between tabs
(Up and Down when `orientation="vertical"`, mirrored in right-to-left), Home and End go to the
ends, and by default the arrows also select (`activation="manual"` makes Enter or Space select
instead). Tabs and panels pair by order and are linked through element reflection, so no IDs are
needed. Name the set with `label` or `labelledby`. Selection is shown by a bar and stronger text,
themed with `--minnow-tabs-*`, `--minnow-tab-*`, and `--minnow-tab-panel-*` tokens. User
selections fire a cancelable `minnow-before-select`, then `minnow-select`. Adds the `minnow/tabs`
export.
