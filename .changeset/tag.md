---
'minnow': minor
---

Add `<minnow-tag>` and `<minnow-tag-group>`: short labels for values, such as an applied filter or a
chosen recipient. `removable` adds a "Remove" button (named with `remove-label`) that fires
`minnow-remove` with the tag's `value`; the page removes the tag, so it works with frameworks that
own their markup. A `<minnow-tag-group>` makes its tags a named list (`label`), moves focus to the next
remove button when one is removed (to the group when none is left), and says what was removed. `variant` sets the
tone (`info`, `success`, `warning`, `danger`, or neutral), and the `start` slot takes an icon or
avatar. Adds the `minnow/tag` export.
