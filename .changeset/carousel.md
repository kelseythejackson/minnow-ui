---
'minnow': minor
---

Add `<minnow-carousel>` and `<minnow-carousel-slide>`, following the WAI-ARIA APG Carousel
pattern: a named `region` (or `group`) described as "carousel", slides described as "slide",
previous and next buttons, an optional dot picker (`picker="tabs"`, one Tab stop with the Tabs
keys), and optional automatic rotation (`autoplay`, `interval`) with a stop / start button first.
Rotation stops when keyboard focus enters (until the button starts it again), pauses while the
mouse is over the carousel or the page is hidden, and starts stopped under reduced motion. Only the
shown slide is rendered; a newly shown slide is announced while the carousel isn't rotating.
`minnow-select` (`{ slide, index, cause }`) and `minnow-toggle`; `next()`, `previous()`, `goTo()`,
`play()`, `pause()`. Every word it adds is localizable. Themed with `--minnow-carousel-*` tokens
and Button's `--minnow-button-*`. Adds the `minnow/carousel` export.
