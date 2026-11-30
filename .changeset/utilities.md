---
'minnow': minor
---

Add utility classes: plain CSS exported as `minnow/utilities/layout.css` (stack, cluster, split,
flank, frame, grid, flex and wrapping, gaps, alignment, justify) and `minnow/utilities/style.css`
(text and background colors, borders, native resets, prose, `mn-defined` and `mn-loading` for
FOUC and FOUCE, rounding, text, visually hidden). Classes are `mn-<utility>[--<modifier>][@<bp>]`,
take every value from tokens, and stay at one class of specificity; responsive variants use em
breakpoints (`sm` 40em, `md` 48em, `lg` 64em, `xl` 80em). Adds type tokens
(`--minnow-font-size-*`, `--minnow-line-height-*`, `--minnow-letter-spacing-*`,
`--minnow-measure`, `--minnow-font-family-code`), link colors (`--minnow-color-link`,
`--minnow-color-link-visited`), and `--minnow-size-grid-min`.
