---
'minnow': minor
---

Add `<minnow-multi-thumb-slider>`, following the WAI-ARIA APG Slider (Multi-Thumb) pattern with two
native `<input type="range">` in a shadow `<fieldset>`. The thumbs never pass each other, and each
thumb's limits follow the other's value (its native `min` / `max`). `lowerValue` / `upperValue`
(defaults from `lower-value` / `upper-value`, the whole range unless set), `setValues()`,
`min-gap`, `page-step`, and `stepUp(thumb)` / `stepDown(thumb)`. Each thumb is named by the label
plus `lower-label` / `upper-label` ("Minimum" / "Maximum"); `valueFormatter(value, thumb)` gives
words, read and shown at the end of the label row. Pressing the track moves the nearer thumb;
when the thumbs meet, the drag direction picks one. Form-associated: both values under `name`,
or under `lower-name` / `upper-name`; reset and restore. Themed with
`--minnow-multi-thumb-slider-*` tokens, each falling back to the matching Slider token. Adds the
`minnow/multi-thumb-slider` export.

Slider: Firefox no longer fires an extra `change` from a key that changes nothing after a Page key
or a right-to-left arrow. Its key rules now come from the shared range module. A
`<minnow-tooltip>` can now describe more than one element of a component (both thumbs here).
