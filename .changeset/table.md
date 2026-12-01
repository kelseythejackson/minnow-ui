---
'minnow': minor
---

Add `<minnow-table>`, following the WAI-ARIA APG Table pattern and its Sortable Table example. It
wraps your own native `<table>`, which keeps all its semantics. Mark a column sortable with
`data-sort` (or `data-sort="number"`) on its header: Minnow adds a sort button with a direction
icon, keeps `aria-sort` on the sorted column only, reorders each `<tbody>` with locale-aware,
number-aware, stable comparison (`data-sort-value` overrides a cell's text), and announces "Sorted
by Age, ascending" in a polite status (`sortFormatter`). `minnow-before-sort` is cancelable so a
framework can sort its own data and call `sort()`; `minnow-sort` follows. A table wider than its
container scrolls inside it, and the container is a named Tab stop only while it scrolls with
nothing focusable inside (Safari doesn't make scrollers focusable). `striped`, `compact`, and
`sticky-header`; themed with `--minnow-table-*` tokens and the new `--minnow-size-table`, through a
zero-specificity stylesheet adopted once into the table's root. Window Splitter's scroll-region
rule moves to a shared internal module, with no change in behavior. Adds the `minnow/table`
export.
