---
'minnow': minor
---

Add `<minnow-slider>`, following the WAI-ARIA APG Slider pattern with a native
`<input type="range">` in its shadow root, drawn from tokens the same in every browser. Takes
`min`, `max`, `step`, and `value` as numbers; Page Up and Page Down move a tenth of the range or
`page-step`; arrow keys follow the track in right-to-left and vertical sliders in every browser.
`value-text` and a `valueFormatter` function give words for the value, read and shown; the value
is shown beside the label unless `hide-value` is set. `orientation="vertical"`, `label`, `hint`,
`start`, and `end` slots. Form-associated: submits, resets, and restores like a native range.
Themed with `--minnow-slider-*` tokens. Adds the shared range value model
(`src/internal/range.ts`) and the `minnow/slider` export.
