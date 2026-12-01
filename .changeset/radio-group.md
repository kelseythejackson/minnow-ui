---
'minnow': minor
---

Add `<minnow-radio-group>` and `<minnow-radio>`, following the WAI-ARIA APG Radio Group pattern:
native radios rendered in the group's shadow fieldset (role `radiogroup`), one for each
`<minnow-radio>`, whose content is its label. The group's `value` is the live choice; `checked` on
a radio marks the default. The arrow keys move and check, wrap at the ends, and skip disabled
radios in every browser, following the writing direction; Space and Tab are native; Enter clicks
the form's submit button, as native radios do. `label` / `label` slot, `hide-label`, `hint` /
`hint` slot, and `error` on the group, `label` and `hint` on each radio, `orientation`
(`vertical` or a wrapping `horizontal` row), `required`, `disabled`, and form participation
(`name=value`, reset, restore, validity). Native-shaped `input` and `change` on the group. Themed
with `--minnow-radio-group-*` tokens that fall back to Checkbox's. Adds the `minnow/radio-group`
export. `whenKeyUnhandled()` and `clickDefaultButton()` move out of the text field mixin into
shared helpers (internal; no change for Input or Spinbutton).
