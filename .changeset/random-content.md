---
'minnow': minor
---

Add `<minnow-random-content>`: shows one of its children chosen at random (or `count` of them),
leaving the others in the markup, untouched and unrendered, so they're out of the accessibility
tree, the Tab order, and find-in-page. `mode` (`unique`, `random`, `sequence`) decides the next
set; `selected-index` picks one; `next()` shows another. `autoplay` rotates every `interval`
milliseconds on Carousel's timing rules (pauses for focus, the mouse, and a hidden page; starts
paused under reduced motion), with `play()` and `pause()` for the page's own pause button, which
the docs require. `animation` fades newly shown items in (`fade`, `fade-up`, `fade-down`,
`fade-start`, `fade-end`), themed with the `--minnow-random-content-animation-*` tokens.
`minnow-select` fires for the first choice (`cause: 'initial'`) and each rotation step
(`cause: 'rotation'`). Carousel's rotation timer moves to shared internal code, unchanged in
behavior. Adds the `minnow/random-content` export.
