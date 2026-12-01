---
'minnow': minor
---

Add `<minnow-tree>` and `<minnow-tree-item>`, following the WAI-ARIA APG Tree View pattern. Items
nest the way the tree does; an item's own text is its label and its child items go into a shadow
`group`, so names stay the item's own and levels are right. Level, position, and set size are
declared on every item. One Tab stop (roving tabindex); Up / Down, Right (open, then into), Left
(close, then to the parent), Home / End, type-ahead, and `*`. Branches use the open contract
(`open`, cancelable `minnow-before-open` / `minnow-before-close`, `minnow-open` / `minnow-close`
bubbling from the item); focus inside a closing branch moves to it. `selection="single"` (Enter,
Space, or a click selects; selection doesn't follow focus) or `"multiple"` (Listbox's keys and
clicks); `minnow-select` and `minnow-activate` (`{ item }`). `branch` and `busy` for children that
load on open; `disabled` items are reachable but not selectable. Themed with `--minnow-tree-*`
tokens. Adds the `minnow/treeview` export.
