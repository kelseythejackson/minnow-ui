---
'minnow': minor
---

Add `<minnow-meter>`, following the WAI-ARIA APG Meter pattern: a native `<meter>` (visually
hidden) carries the role, name, and value for screen readers, and a bar drawn from tokens looks
the same in every browser. Takes the native `value`, `min`, `max`, `low`, `high`, and `optimum`;
a `label` slot or `label` names it; `value-text` is read instead of a percentage and shown beside
the bar. The fill is colored good, fair, or poor by the native region rules (read it from
`region`). Themed with `--minnow-meter-*` tokens. Adds the `--minnow-size-meter` token (a bar's default
minimum width) and the `minnow/meter` export.
