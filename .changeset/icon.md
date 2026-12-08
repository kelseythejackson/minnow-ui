---
'minnow': minor
---

Add `<minnow-icon>`: one small picture in the size and color of the text around it. `name` picks
one of Minnow's built-in icons, `src` loads an SVG file, `library` draws from a set registered with
`registerIconLibrary()`, and the default slot takes your own inline `<svg>`. It is decorative and
hidden from screen readers unless `label` names it. Icons that point along the line (chevrons,
arrows, "external") turn round in right-to-left; `mirror` does the same for any icon.
Re-dispatches `load` and `error` for an icon loaded from `src` or a library. Exports
`registerIconLibrary()`, `unregisterIconLibrary()`, `ICON_NAMES`, and the `minnow/icon` entry.
