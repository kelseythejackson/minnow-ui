---
'minnow': minor
---

Add `<minnow-popover>`: a non-modal panel of content and controls that opens next to the button
that shows it, above the page. `for` attaches it to its trigger, so a `<minnow-button>` or a plain
`<button>` works, and the popover keeps the trigger's `aria-expanded` up to date. The rest of the
page stays usable; the panel closes on Escape, a press outside it, or focus moving away. Focus moves
into the panel when it opens and back to the trigger when it closes. Named by its `heading` slot or
`label`; `placement` sets the side, and it flips when there's no room. Follows Minnow's open contract (`open`, `show()`, `hide()`,
`toggle()`, `minnow-before-open`, `minnow-open`, `minnow-before-close`, `minnow-close`). Adds the
`minnow/popover` export.
