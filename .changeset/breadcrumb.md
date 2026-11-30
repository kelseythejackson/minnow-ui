---
'minnow': minor
---

Add `<minnow-breadcrumb>` and `<minnow-breadcrumb-item>`, following the WAI-ARIA APG Breadcrumb
pattern with native elements: a `<nav>` landmark named "Breadcrumb" (`label` to translate it)
around an ordered list, one list item per `<minnow-breadcrumb-item>`. Each item renders a link to
its `href`, or text without one; the item marked `current`, or else the last item, gets
`aria-current="page"`. Separators are drawn chevrons, never read, and mirror in right-to-left
text. Themed with `--minnow-breadcrumb-*` tokens. Adds the `minnow/breadcrumb` export.

Fix `<minnow-tabs>` and `<minnow-accordion>` inserted as markup in one go: right after the
insertion, Tabs' `selectedIndex` was -1, and Accordion hadn't applied `exclusive` or
`heading-level` to its items.
