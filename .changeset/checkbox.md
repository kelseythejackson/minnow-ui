---
'minnow': minor
---

Add `<minnow-checkbox>`: native `<input type="checkbox">` in shadow DOM following the WAI-ARIA
APG Checkbox pattern. Checked, unchecked, and mixed (`indeterminate`) states; form-associated
(`name`, `value`, `required`, `checked` attribute as the default state, reset and restore) with
the native validation API; `change` event; `label` for checkboxes without visible text; parts
and `--minnow-checkbox-*` tokens. Adds the semantic token `--minnow-control-size` and the
`minnow/checkbox` export.
