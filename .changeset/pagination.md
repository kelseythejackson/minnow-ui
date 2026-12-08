---
'minnow': minor
---

Add `<minnow-pagination>`: Previous, the first and last pages, the pages near the current one with
"…" for the gaps, and Next, in a `<nav>` landmark named "Pagination" (or `label`). There is no
WAI-ARIA APG pagination pattern; its parts follow the Link and Button patterns. With `href` (a URL
template with `{page}`) the pages are native links; without it they are buttons that set `page`,
with the new page announced unless `quiet`. Choosing a page fires cancelable
`minnow-before-select` (canceling a link's stops its navigation, so a router can take over), then
`minnow-select`. The current page has `aria-current="page"`, and each page is named "Page 3" while showing
"3". `total-pages`, `sibling-count`, and `boundary-count` shape the list, and a compact layout
(always with `compact`) fits narrow spaces. `previous-label` and `next-label` override the built-in
text. Adds the `minnow/pagination` export.
