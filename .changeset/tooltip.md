---
'minnow': minor
---

Add `<minnow-tooltip>`: a description shown on hover and keyboard focus, following the WAI-ARIA
APG Tooltip pattern (work in progress) and WCAG 2.2 SC 1.4.13 (dismissible with Escape,
hoverable, persistent). The host has role `tooltip`, and the trigger's focusable element
references it as its description through element reflection, including the inner button of
`<minnow-button>` and the inner input of `<minnow-checkbox>`. Shown in the top layer with the
Popover API and placed with CSS anchor positioning (`placement`, flips when there is no room).
Follows the open contract. Adds the semantic tokens `--minnow-shadow-raised`,
`--minnow-popup-max-inline-size`, and `--minnow-popup-max-block-size`, and the `minnow/tooltip`
export. Button and Checkbox can now be described by a tooltip.
