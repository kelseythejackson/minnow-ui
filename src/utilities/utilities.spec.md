# Minnow utility classes: specification

**Status:** built 2026-11-29 (tokens, `style.css`, `layout.css`, tests, docs); screen reader checks for visually hidden and prose pending
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): the class list and all twelve
Reviewer decisions, A–L, as recommended.

CLAUDE.md section 1 ("Utility classes", added 2026-11-29) sets the ground rules: plain CSS in
`src/utilities/`, `mn-` class names with BEM-style modifiers and `@<breakpoint>` responsive
suffixes, token values only, one-class specificity, `!important` only in `mn-visually-hidden`, and
a docs example plus a test for each utility.

## Scope

Two stylesheets, usable on their own or together, in plain HTML or any framework:

- **`layout.css`:** alignment, clusters, flanks, flex wrapping, frames, gaps, grids, justify
  content, splits, stacks.
- **`style.css`:** color, native resets, prose, FOUC and FOUCE, rounding, text, visually hidden.

They style the light DOM. Minnow components keep their own shadow styles; utilities never reach
into a shadow root (no `::part` in utilities), and they style a component host only as a box (a
`mn-stack` of `minnow-card`s, a `mn-gap--4` on a `minnow-breadcrumb`'s parent).

Not included: spacing utilities for margin and padding (decision C), a CSS reset for the whole page
(decision G), dark-mode utilities (the tokens already switch with `data-minnow-theme`), and any
JavaScript beyond a documented four-line snippet for FOUC (decision J).

## Naming

`mn-<utility>[--<modifier>][@<breakpoint>]`, all lowercase, hyphenated.

| Part        | Meaning                         | Example              |
| ----------- | ------------------------------- | -------------------- |
| `mn-`       | Minnow utility (decision A)     | `mn-stack`           |
| `<utility>` | The block: what it does         | `mn-grid`            |
| `--<mod>`   | A modifier: a value or variant  | `mn-grid--cols-3`    |
| `@<bp>`     | Applies from that breakpoint up | `mn-grid--cols-3@md` |

- A modifier works alone when it only sets a value (`mn-gap--4` on any flex or grid container).
  A layout block (`mn-stack`, `mn-cluster`, …) sets its own default gap; a `mn-gap--*` on the
  same element overrides it.
- In CSS the `@` is escaped: `.mn-grid--cols-3\@md`. In HTML it's written as is.
- Per-instance values that don't fit a scale go through a documented custom property on the
  element, not an arbitrary-value class: `style="--mn-frame-ratio: 5 / 4"`. Private properties use
  `--mn-` (they're the utility's API, documented); design tokens keep `--minnow-`.

## Tokens

Utilities read semantic tokens with the same fallback rule as components, and never global tokens.

**Existing tokens used:** spacing `--minnow-space-{0,1,2,3,4,6,8}`; radius
`--minnow-radius-{none,sm,md,lg,full}` and `-{box,control,popup}`; colors (surfaces, text, borders,
action, selected, disabled, the four status tones); `--minnow-font-weight-{normal,strong}`;
`--minnow-border-width`; focus ring tokens; motion tokens.

**New tokens needed (decision B)**, semantic, in every theme block where they differ:

| Token                                         | Proposed value                                                           | Used by             |
| --------------------------------------------- | ------------------------------------------------------------------------ | ------------------- |
| `--minnow-font-size-{xs,sm,md,lg,xl,2xl,3xl}` | 0.75, 0.875, 1, 1.125, 1.25, 1.5, 2 rem (global `--minnow-scale-font-*`) | Text, Prose         |
| `--minnow-line-height-{tight,normal,loose}`   | 1.2, 1.5, 1.75                                                           | Text, Prose         |
| `--minnow-letter-spacing-{tight,normal,wide}` | -0.01em, 0, 0.04em                                                       | Text                |
| `--minnow-measure`                            | 65ch                                                                     | Prose (line length) |
| `--minnow-color-link`, `-link-visited`        | from the action and text colors, 4.5:1 in each theme                     | Prose links         |

Global tier first (`--minnow-scale-font-*`, `--minnow-scale-leading-*`), semantic names pointing at
them, contrast for the link colors added to the `tokens.css` header and rows to
`docs/theming.md`, as CLAUDE.md requires.

## Breakpoints

Mobile first: a class without `@` applies everywhere; `@<bp>` applies from that width up, with
`min-width` media queries in `em` (so they follow the user's text zoom).

| Name | Min width | Typical use             |
| ---- | --------- | ----------------------- |
| `sm` | 40em      | Large phones, landscape |
| `md` | 48em      | Tablets                 |
| `lg` | 64em      | Laptops                 |
| `xl` | 80em      | Wide screens            |

CSS can't read custom properties in a media query, so these are fixed numbers, written once in each
stylesheet and listed in the docs and `docs/theming.md` (decision D). Responsive variants exist only
for the utilities marked "@" below (decision E), which keeps the files small.

## Layout utilities (`layout.css`)

| Utility       | Classes                                                                                                        | Behavior                                                                                                                                                                      | @          |
| ------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Alignment     | `mn-align--{start,center,end,stretch,baseline}`; `mn-align-self--{start,center,end,stretch}`                   | `align-items` on a flex or grid container; `align-self` on a child                                                                                                            | ✓          |
| Cluster       | `mn-cluster`; with `mn-justify--*`, `mn-gap--*`                                                                | A wrapping row of items with a gap (`--minnow-space-2`), centered on the cross axis: tags, buttons, links                                                                     |            |
| Flank         | `mn-flank`, `mn-flank--end`; `--mn-flank-size`, `--mn-flank-min`                                               | Two children: one fixed (`--mn-flank-size`), one fluid; they stack when the fluid side would drop below `--mn-flank-min` (50%). `--end` puts the fixed side at the inline end |            |
| Flex wrapping | `mn-flex`, `mn-inline-flex`; `mn-wrap`, `mn-nowrap`, `mn-wrap-reverse`; `mn-flex--column`, `--row`             | `display: flex` and `flex-wrap` / `flex-direction`                                                                                                                            | ✓          |
| Frame         | `mn-frame`, `mn-frame--{1x1,4x3,3x2,16x9,21x9}`; `--mn-frame-ratio`                                            | An aspect-ratio box; a single image, video, or iframe child fills it (`object-fit: cover`)                                                                                    |            |
| Gaps          | `mn-gap--{0,1,2,3,4,6,8}`, `mn-row-gap--*`, `mn-column-gap--*`                                                 | `gap`, `row-gap`, `column-gap` from the spacing tokens                                                                                                                        | ✓          |
| Grid          | `mn-grid`, `mn-grid--cols-{1..6,12}`, `mn-grid--rows-{1..6}`, `mn-grid--fit`, `mn-grid--fill`; `--mn-grid-min` | Explicit columns and rows; `--fit` / `--fill` make `repeat(auto-fit / auto-fill, minmax(min(var(--mn-grid-min), 100%), 1fr))`, default min 16rem                              | cols, rows |
| Justify       | `mn-justify--{start,center,end,between,around,evenly}`                                                         | `justify-content`                                                                                                                                                             | ✓          |
| Split         | `mn-split`                                                                                                     | Two groups pushed to opposite ends of a row (`space-between`), wrapping when there isn't room                                                                                 |            |
| Stack         | `mn-stack`; with `mn-gap--*`; `mn-stack--split-after-{1,2,3}`                                                  | A column with a gap (`--minnow-space-4`); `--split-after-n` pushes the rest to the end (a footer at the bottom of a card)                                                     |            |

Every layout utility uses logical properties and `gap`, never margins on children, so they work in
RTL and with any child, including Minnow components.

## Style utilities (`style.css`)

| Utility         | Classes                                                                                                                                                                                                            | Behavior                                                                                                                                                                                                                                                                                        | @           |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Color           | `mn-fg--{default,subtle,inverse,link,info,success,warning,danger}`; `mn-bg--{surface,raised,inverse,selected,info,…}`; `mn-border` (+ `--subtle`, `--strong`, tones)                                               | Text color, background, and a token border (width, style, color). Tone backgrounds pair with their tone text, 4.5:1 (decision F)                                                                                                                                                                |             |
| Native resets   | `mn-reset-button`, `mn-reset-list`, `mn-reset-input`, `mn-reset-fieldset`                                                                                                                                          | Remove browser default chrome (background, border, padding, list markers, margins) without removing semantics or focus: a reset button keeps its `:focus-visible` ring; a reset list keeps `role="list"` meaning (decision G)                                                                   |             |
| Prose           | `mn-prose`                                                                                                                                                                                                         | Long-form defaults for descendants through `:where()`: heading sizes and spacing, paragraph rhythm, lists, links (underlined, visited color), `code`, `pre`, `blockquote`, tables, images; line length capped at `--minnow-measure` (decision H)                                                |             |
| FOUC and FOUCE  | `mn-defined`, `mn-loading` (on `<html>`)                                                                                                                                                                           | `mn-defined`: undefined custom elements inside it are hidden until registered (`:not(:defined)`, `visibility: hidden`, reserving space). `mn-loading`: motion tokens set to 0s while the page loads, removed by a short script on `load` (decision J). Docs cover `font-display` and preloading |             |
| Rounding        | `mn-rounded--{none,sm,md,lg,full,box,control,popup}`                                                                                                                                                               | `border-radius` from the radius tokens                                                                                                                                                                                                                                                          |             |
| Text            | `mn-text--{xs,sm,md,lg,xl,2xl,3xl}`; `mn-weight--{normal,strong}`; `mn-leading--{tight,normal,loose}`; `mn-tracking--{tight,normal,wide}`; `mn-truncate`; `mn-clamp--{2,3,4}`; `mn-text-align--{start,center,end}` | Size, weight, line height, letter spacing, one-line truncation with an ellipsis, multi-line clamping, logical alignment                                                                                                                                                                         | size, align |
| Visually hidden | `mn-visually-hidden`, `mn-visually-hidden--focusable`                                                                                                                                                              | Hidden from sight, kept for screen readers (Minnow's existing technique, with `!important`, decision I); `--focusable` becomes visible on focus (skip links)                                                                                                                                    | ✓           |

## Accessibility rules

- **Visually hidden** content stays in the accessibility tree and reading order; tested with axe
  and the tree (CDP). `--focusable` is visible whenever it or a descendant has focus.
- **Resets never remove focus indicators**; a reset button or input still shows Minnow's focus ring
  on `:focus-visible`, and a reset list gets `role="list"` guidance in the docs (Safari drops list
  semantics when `list-style: none`).
- **Truncation and clamping hide text visually only;** the docs say to make the full text
  available (a title attribute isn't enough; a tooltip or the full text elsewhere).
- **Color utilities** document their contrast pairs; tone backgrounds are meant with their tone text.
- **Prose links** are underlined (not color alone) and keep a visible focus ring.
- **Layout utilities don't change reading or focus order**; the docs warn against
  `flex-direction: *-reverse` or grid placement that separates visual and DOM order (WCAG 1.3.2,
  2.4.3), which is why `mn-flex--row-reverse` isn't offered.
- **Forced colors:** borders from `mn-border` stay visible; backgrounds are dropped as the system
  intends.
- **Reduced motion:** utilities add no motion; `mn-loading` removes component motion while loading.

## Testing

`src/utilities/utilities.test.ts` in the existing runner (Chromium, Firefox, WebKit): computed
styles for each class and each responsive variant (viewport resized), RTL for the logical ones,
axe for visually hidden, resets, and prose, the tree via CDP for visually hidden, and the FOUCE
rule with an element defined after a delay. No screen reader matrix except visually hidden and prose
(CLAUDE.md, "Utility classes"), recorded here in a short Stage 9 table.

## Build results

Recorded 2026-11-29.

- **Tests:** `utilities.test.ts`, 44 tests, passing in Chromium, Firefox, and WebKit (full suite
  986 per engine). They cover computed styles for each utility, every responsive variant at its
  breakpoint (viewport resized), RTL for split, flank, and text alignment, selector specificity
  (one class at most, read from the loaded sheets), `!important` only in `mn-visually-hidden`, no
  physical properties, color contrast of every `fg` and `bg` pair in light and dark, axe for
  resets, prose, and visually hidden, forced colors for `mn-border`, and FOUCE.
- **Docs site:** the Utilities page (`/utilities/`) renders all 18 live examples; axe on every
  example reports no violations in light and dark.
- **Additions during the build** (within decision B): `--minnow-font-family-code` (prose code, so
  the font isn't a raw value) and `--minnow-size-grid-min` (16rem, `mn-grid--fit` / `--fill`).
- **Changes from the draft, for reviewer sign-off:**
  - `mn-loading` sets the motion durations on `<body>` (`:where(.mn-loading) body`), not on
    `:root`, so it works at zero specificity whatever the stylesheet order.
  - `mn-bg--*` also sets the matching text color, so each background is always a 4.5:1 pair.
  - `mn-fg--{info,success,warning,danger}` use the tone icon tokens (4.5:1 or more on the
    surface, tested).
- **Found:** in WebKit (Playwright), a custom element inside `mn-defined` that was inserted
  through the test fixture's wrapper stayed `visibility: hidden` after it was defined. The same
  markup in `<body>`, a template clone, a Lit render, and an `innerHTML` insertion all updated.
  Cause unverified; the test inserts into `<body>`. Check Safari by hand in Stage 9.

### Stage 9 (pending, run by a person)

| Check                                                     | NVDA + Firefox | VoiceOver + Safari | VoiceOver iOS |
| --------------------------------------------------------- | -------------- | ------------------ | ------------- |
| Visually hidden text read in a link and an icon button    | pending        | pending            | pending       |
| Skip link shown on focus and read                         | pending        | pending            | pending       |
| Prose: headings, lists, quote, and links read as such     | pending        | pending            | pending       |
| Reset list with `role="list"` read as a list with a count | pending        | pending            | pending       |
| `mn-defined` content appears once registered (Safari)     | n/a            | pending            | pending       |

## Delivery

- `src/utilities/layout.css`, `src/utilities/style.css`, `src/utilities/utilities.docs.md`,
  `src/utilities/utilities.test.ts`.
- `package.json` exports `minnow/utilities/layout.css` and `minnow/utilities/style.css` (served from `src/utilities/`, like `tokens.css`; listed in `files`).
- A docs site guide, "Utilities", generated from `utilities.docs.md`, with live examples (decision
  K), and a changeset.

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Prefix.**
  - **Recommended:** `mn-`: short, tied to Minnow, unlikely to clash.
  - Alternative: `u-` (common, likely to clash); `minnow-` (long, and the same prefix as elements).
- **B. New type tokens.**
  - **Recommended:** add the font size, line height, letter spacing, measure, and link color tokens
    above (global and semantic tiers), since Text and Prose can't be token-driven without them.
  - Alternative: Text and Prose use only the existing weights; no size scale.
- **C. Spacing utilities.**
  - **Recommended:** none for margin and padding. Layout utilities space children with `gap`;
    padding belongs to the component or the page's own CSS.
  - Alternative: `mn-p--*` / `mn-m--*` logical spacing utilities.
- **D. Breakpoints.**
  - **Recommended:** `sm` 40em, `md` 48em, `lg` 64em, `xl` 80em, mobile first, in `em`.
  - Alternative: px values; or container queries instead of media queries.
- **E. Responsive variants.**
  - **Recommended:** only where a layout commonly changes by width (alignment, flex direction and
    wrapping, gaps, grid columns and rows, justify, text size and alignment, visually hidden).
  - Alternative: every utility at every breakpoint (a much larger file).
- **F. Color class names.**
  - **Recommended:** `mn-fg--*`, `mn-bg--*`, `mn-border--*`, leaving `mn-text--*` for type size.
  - Alternative: `mn-color--*` for text color.
- **G. Native resets.**
  - **Recommended:** opt-in classes per element; no global reset, so pages and frameworks keep
    their own base styles.
  - Alternative: a `minnow/utilities/reset.css` that resets elements globally.
- **H. Prose.**
  - **Recommended:** one `mn-prose` wrapper styling its descendants through `:where()` (zero
    specificity, so any class wins), with a `--minnow-measure` line length.
  - Alternative: per-element classes (`mn-h1`, `mn-p`).
- **I. `!important`.**
  - **Recommended:** only in `mn-visually-hidden`, which must win over any display or size rule,
    as CLAUDE.md allows.
- **J. FOUC and FOUCE.**
  - **Recommended:** `mn-defined` (the `:not(:defined)` rule, scoped to a container the author
    chooses) and `mn-loading` (motion off during load, through the motion tokens, no
    `!important`), plus docs for `font-display: swap` and preloading the Minnow bundle.
  - Alternative: hide every undefined element on the page by default.
- **K. Docs.**
  - **Recommended:** a "Utilities" guide on the docs site from `utilities.docs.md`, with a live
    example per utility.
  - Alternative: the markdown file only.
- **L. Build order.**
  - **Recommended:** tokens first (decision B), then `style.css` (visually hidden, text, color,
    rounding, resets, prose, FOUC), then `layout.css`, then docs, each with its tests.
