---
'minnow': minor
---

Add `<minnow-comparison>`: two versions of a picture in one frame (`before` and `after` slots),
with a divider people move to show more of one and less of the other. The divider is a native
`<input type="range">` over the whole frame, following the WAI-ARIA APG Slider pattern: a press
anywhere moves it there, it can be dragged, the arrows move it the way they point (in right-to-left
text and when stacked), Home and End go to the edges, and Page Up / Page Down move 10. `position`
(0–100, the share of the before version), `orientation` (`horizontal` or `vertical`),
`before-label` / `after-label` captions (or slots, for markup), `label` for the divider's name,
`valueFormatter` for the words screen readers hear, and a `handle` slot for the grip. `input` and
`change` fire as on a native range. Adds the `comparisonDivider`, `comparisonBefore`,
`comparisonAfter`, and `comparisonValue` terms to the locale registry. Themed with
`--minnow-comparison-*` tokens. Adds the `minnow/comparison` export.
