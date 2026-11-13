---
'minnow': minor
---

Add `<minnow-switch>`: an on/off control following the WAI-ARIA APG Switch pattern, with
`role="switch"` and its states set on the element through `ElementInternals`. Space and Enter
toggle it; an external `<label for>` and `aria-label` / `aria-labelledby` / `aria-describedby`
on the element apply to the switch itself. Form-associated (`name`, `value`, `required`, the
`checked` attribute as the default state, reset and restore) with the native validation API;
native-shaped `input` and `change` events; `label` for switches without visible text; parts and
`--minnow-switch-*` tokens. Adds the `minnow/switch` export.
