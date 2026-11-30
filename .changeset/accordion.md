---
'minnow': minor
---

Add `<minnow-accordion>` and `<minnow-accordion-item>`: sections that show and hide their content
under header buttons, following the WAI-ARIA APG Accordion pattern. Each header is a native
button alone inside a native heading (`heading-level`, default 3), so sections appear in the page
outline. `exclusive` keeps one section open at a time, `regions` makes panels landmarks named by
their headers, and items are disclosures with Disclosure's whole API, parts, and tokens. Adds the
`minnow/accordion` export.

`<minnow-disclosure>` gains `heading-level` (the button inside a native `h1`–`h6`), `region`, the
`heading` part, and the `--minnow-disclosure-button-inline-size` token. All are optional; existing
disclosures are unchanged.
