---
'minnow': minor
---

Add `icon-placement` (`end` | `start`) to `<minnow-accordion>` and `<minnow-disclosure>` (so also
`<minnow-accordion-item>`). **Accordion headers now draw their icon at the end by default**; set
`icon-placement="start"` on the accordion to keep the icon before the title, as before (it suits
sidebars and tree-style navigation). An item's own `icon-placement` wins over its accordion's. A
standalone disclosure is unchanged: its icon stays at the start unless you set
`icon-placement="end"`. Unknown values read as the default and log one warning per page. Exports
the `MinnowIconPlacement` type.
