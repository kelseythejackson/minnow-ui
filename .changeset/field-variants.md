---
'minnow': minor
---

Input takes a `variant` attribute: `outlined` (the default, unchanged), `filled` (a raised
background with a bottom edge), or `underlined` (a bottom edge only). It changes appearance
only; every state, the focus ring, and the error look the same in each, and the bottom edge keeps
3:1 against the page. New tokens: `--minnow-input-filled-bg`, `--minnow-input-underline-width`,
and the semantic `--minnow-border-width-strong` (2px). New exported type: `MinnowFieldVariant`.

An unknown `variant` on Input or Alert now logs one console warning per page, naming the
accepted values; it still reads and looks like the default, as before. Input hosts now carry a
reflected `variant="outlined"` attribute by default, as Alert's `variant="info"` already did.

Editor data (`dist/vscode.html-custom-data.json`, `dist/web-types.json`) now lists the values of
attributes typed with a named union, such as Alert's `variant` and Input's `type` and `variant`,
instead of only the type's name.
