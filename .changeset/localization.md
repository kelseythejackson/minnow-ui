---
'minnow': minor
---

Add a locale registry for the text components show and announce on their own.
`registerTranslation({ $code, $name, ...terms })`, exported from `minnow` and `minnow/localize`
(and `dist/cdn/localize.js`), translates the 25 built-in terms (Dialog's "Close", Link's hints,
Combobox's "5 suggestions", Carousel's button names, and the rest) for every component at once.
Each element uses its own `lang`, the nearest ancestor's (across shadow roots), or `<html lang>`,
falling back from a region to its language to English, and updates when `<html lang>` changes or a
translation is registered. One registry is shared on `globalThis` by every copy of Minnow on a
page. Only English ships. The per-element attributes and formatters (`close-label`,
`resultsFormatter`, …) still win; **their properties now read `undefined` until set**, meaning
"use the locale", where they used to hold the English text. Types: `MinnowTranslation` and
`MinnowTranslationTerms`.
