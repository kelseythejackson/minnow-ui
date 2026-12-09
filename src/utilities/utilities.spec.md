# Minnow utility classes: specification

**Status:** built 2026-11-29 (tokens, `style.css`, `layout.css`, tests, docs); Stage 9 plan and test page ready (`demos/utilities-example.html`); results pending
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
`docs/guides/theming.md`, as CLAUDE.md requires.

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
stylesheet and listed in the docs and `docs/guides/theming.md` (decision D). Responsive variants exist only
for the utilities marked "@" below (decision E), which keeps the files small.

## Layout utilities (`layout.css`)

| Utility       | Classes                                                                                                        | Behavior                                                                                                                                                                         | @          |
| ------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Alignment     | `mn-align--{start,center,end,stretch,baseline}`; `mn-align-self--{start,center,end,stretch}`                   | `align-items` on a flex or grid container; `align-self` on a child                                                                                                               | ✓          |
| Cluster       | `mn-cluster`; with `mn-justify--*`, `mn-gap--*`                                                                | A wrapping row of items with a gap (`--minnow-space-2`), centered on the cross axis: tags, buttons, links                                                                        |            |
| Flank         | `mn-flank`, `mn-flank--end`; `--mn-flank-size`, `--mn-flank-min`                                               | Two children: one fixed (`--mn-flank-size`), one fluid; they stack when the fluid side would drop below `--mn-flank-min` (50%). `--end` puts the fixed side at the inline end    |            |
| Flex wrapping | `mn-flex`, `mn-inline-flex`; `mn-wrap`, `mn-nowrap`, `mn-wrap-reverse`; `mn-flex--column`, `--row`             | `display: flex` and `flex-wrap` / `flex-direction`                                                                                                                               | ✓          |
| Frame         | `mn-frame`, `mn-frame--{1x1,4x3,3x2,16x9,21x9}`; `--mn-frame-ratio`                                            | An aspect-ratio box; a single image, video, or iframe child fills it (`object-fit: cover`)                                                                                       |            |
| Gaps          | `mn-gap--{0,1,2,3,4,6,8}`, `mn-row-gap--*`, `mn-column-gap--*`                                                 | `gap`, `row-gap`, `column-gap` from the spacing tokens                                                                                                                           | ✓          |
| Grid          | `mn-grid`, `mn-grid--cols-{1..6,12}`, `mn-grid--rows-{1..6}`, `mn-grid--fit`, `mn-grid--fill`; `--mn-grid-min` | Explicit columns and rows; `--fit` / `--fill` make `repeat(auto-fit / auto-fill, minmax(min(var(--mn-grid-min), 100%), 1fr))`, default min 16rem                                 | cols, rows |
| Justify       | `mn-justify--{start,center,end,between,around,evenly}`                                                         | `justify-content`                                                                                                                                                                | ✓          |
| Split         | `mn-split`                                                                                                     | Two groups pushed to opposite ends of a row (`space-between`), wrapping when there isn't room                                                                                    |            |
| Stack         | `mn-stack`; with `mn-gap--*`; `mn-stack--split-after-{1,2,3}`                                                  | A column with a gap (`--minnow-space-4`); `--split-after-n` pushes the rest to the end (a footer at the bottom of a card)                                                        |            |
| Widths        | `mn-width--{xs,sm,md,lg,xl,full}`, `mn-max-width--{xs,sm,md,lg,xl,measure}`                                    | `inline-size: min(100%, size)` (a width that never overflows), `max-inline-size: size`; sizes from `--minnow-width-*` (16, 20, 24, 32, 36rem); `--measure` is `--minnow-measure` |            |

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
  Cause unverified; the test inserts into `<body>`. Safari is checked by hand in Stage 9 (Cross-browser results, `mn-defined`).

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, adapted to plain CSS (CLAUDE.md section 1,
"Utility classes"), to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status   | Evidence or gap                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | n/a      | No APG pattern: utilities aren't widgets. The spec's Accessibility rules section lists what they must not break (reading and focus order, focus rings, list semantics, contrast)                                                                                                                                                                                                             |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met      | No ARIA and no roles; resets keep the element's own semantics. Chromium's tree (CDP, 2026-11-29): the footer `navigation` with a 3-item `list` and a `button`; prose `heading` level 2, `list`, `blockquote`, `code`; the undefined element absent                                                                                                                                           |
| Every APG key is implemented and tested                                             | n/a      | No keys. Tab order checked instead: in all three engines (WebKit with Option-Tab), Tab follows the visual order across every example                                                                                                                                                                                                                                                         |
| Focus is visible, never lost, and restored where required                           | Met      | Every Tab stop on the examples has a visible outline in all three engines, including the reset button; the skip link is shown while focused and back to 1px after; tested in `utilities.test.ts`                                                                                                                                                                                             |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met      | axe tests for resets, prose (light and dark), and visually hidden in all three engines; axe on all 18 docs-site examples in light and dark: no violations                                                                                                                                                                                                                                    |
| Screen reader results recorded for the full matrix                                  | **Open** | Stage 9: the plan and `demos/utilities-example.html` are ready; every result cell is empty                                                                                                                                                                                                                                                                                                   |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met      | Tokens throughout, except structural values recorded as such: the visually-hidden 1px box, ratios, `1fr` / `minmax(0, 1fr)`, the flank's 999 grow and 50% default, `100%` caps. No parts (no shadow DOM). Forced colors (`mn-border` stays solid, prose links underlined; WebKit's emulation keeps author colors, as in the Card row), RTL, and `mn-loading` tested; utilities add no motion |
| Works in plain HTML with no framework; form behavior tested                         | Partly   | Plain CSS with no script; the plain-HTML test page is run in Stage 9. Not form controls; `mn-reset-input` and `mn-reset-fieldset` keep native behavior                                                                                                                                                                                                                                       |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met      | No JSDoc or manifest entry for CSS (the analyzer reads only the TypeScript sources). `utilities.docs.md` documents every class; the site page builds (`npm run docs:build`, 2026-11-29) with 18 live examples                                                                                                                                                                                |
| No breaking change without a changelog entry                                        | Met      | `.changeset/utilities.md` (minor) lists both files and every new token; `docs/guides/theming.md` lists the tokens. The site's example canvas rules now sit in `:where()` (docs site only, not public API)                                                                                                                                                                                    |
| Section 5 updated with any new difficulty                                           | Met      | Applied 2026-11-29 after the diff was approved: the Utilities (`mn-defined`) row                                                                                                                                                                                                                                                                                                             |

**Automated pre-check of the Stage 9 rows** (2026-11-29, Playwright on the docs-site examples, not
a substitute for the manual pass):

- Breakpoints in all three engines: at 1100, 900, 700, and 500 px, "grid-responsive" has 4, 2,
  2, and 1 columns, "flex" switches to a column below 768 px, and the "text" heading is 32px from
  1024 px up and 24px below; the flank stacks at 400 px and 320 px; no sideways overflow at 320 px.
- Truncate and clamp: an ellipsis, and two lines; the frame and its image are 256 × 192 (4:3).
- `mn-defined` on a real page (not the test fixture): the undefined element goes from hidden to
  visible two frames after it's defined, in Chromium, Firefox, and **WebKit**. This supports the
  section 5 row's reading that the WebKit failure is specific to the test fixture; Safari is still
  checked by hand.
- The Astro dev toolbar adds Tab stops at the end of the docs-site pages; it isn't on the test page.

**Also open for the reviewer to accept:** the changes from the draft recorded under Build results
(`mn-loading` on `<body>`, `mn-bg--*` setting the text color, tone `fg` from the icon tokens), and
the two added tokens (`--minnow-font-family-code`, `--minnow-size-grid-min`).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7 and section 1 ("Utility classes"): screen reader checks only for
visually hidden and prose, plus the resets and the FOUCE rule, which change what is exposed. Steps
and expected results written 2026-11-29 by the build agent, which cannot run screen readers. Every
"Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the examples use `minnow-button`).
2. `demos/utilities-example.html` was generated on 2026-11-29 from all 18
   examples in `utilities.docs.md`, in order, with the token and both utility stylesheets. Each
   example has an `<h2>` label under the page's `<h1>`, and a "Start here" field at the top gives
   Tab a fixed starting point. Two examples have their own headings ("stack" an `<h3>`, "prose" an
   `<h2>`), so the heading list is a little uneven; that's expected. If the docs examples change,
   regenerate it the same way. The build agent couldn't serve this page (local servers are
   blocked for it), so open it once and check that the examples render; the same examples were
   checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/utilities-example.html`.
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. A row passes when that is conveyed
and nothing extra or wrong is. Extra or wrong includes:

- visually hidden text skipped, or read as a separate item from the link it belongs to
- a skip link that is read but never shown when focused
- the hidden custom element ("Never defined: hidden") read at all
- truncated or clamped text read only up to the cut
- reading order that differs from the order on screen

### Scenarios (same for every pairing)

| #   | Element (example)                                          | Must convey                                                                                                                             |
| --- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "visually-hidden": the "Download" link, reading cursor     | One link named "Download the 2026 report (PDF)"; the hidden words are part of the link, not a separate line                             |
| S2  | "visually-hidden": Tab from "stack-split"'s Upgrade button | Focus lands on "Skip to content, link", which appears on screen while focused and disappears when focus moves on                        |
| S3  | "prose": reading cursor and heading/list navigation        | Heading level 2 "Release notes"; a link "utility classes"; `code` text read as text; a list of 2 items; a block quote (where announced) |
| S4  | "resets": reading cursor                                   | A navigation landmark "Footer"; a list of 3 items; links "About" and "Help"; a button "Cookie settings"                                 |
| S5  | "defined": reading cursor                                  | The button "Defined: shown"; "Never defined: hidden" is not read (it stays hidden, as an undefined element would until registered)      |
| S6  | "truncate": reading cursor                                 | The whole file name, ending ".pdf", and the whole summary, though each is cut on screen                                                 |
| S7  | "flank", "split", and "flex": reading cursor               | Content read in the order shown on screen (sections before main content; "3 items selected" before Move and Delete)                     |
| S8  | Tab from "Start here" through the page                     | Focus follows the visual order; every focused control has a visible focus ring, including the reset button "Cookie settings"            |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Browse mode: `H` to each example's heading,
then `Down Arrow`. `L` moves to the next list, `D` to the next landmark.

| #   | Steps                                                                    | Actual announcement | Result |
| --- | ------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `H` to "Example: visually-hidden"; `Down Arrow` through it               |                     |        |
| S2  | Click "Upgrade" in "Example: stack-split"; `Tab` until the skip link     |                     |        |
| S3  | `H` to "Example: prose"; `Down Arrow` through it; `L` for the list       |                     |        |
| S4  | `H` to "Example: resets"; `Down Arrow` through it; `D` for the landmark  |                     |        |
| S5  | `H` to "Example: defined"; `Down Arrow` through it                       |                     |        |
| S6  | `H` to "Example: truncate"; `Down Arrow` through it                      |                     |        |
| S7  | `H` to "Example: flank", "Example: split", "Example: flex"; `Down Arrow` |                     |        |
| S8  | Click "Start here"; `Tab` repeatedly to the end                          |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`.
`VO+Command+H` moves to the next heading. For S2 and S8, turn on Safari's "Press Tab to highlight
each item on a webpage" (CLAUDE.md section 5, Button row).

| #   | Steps                                                                     | Actual announcement | Result |
| --- | ------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Command+H` to "Example: visually-hidden"; `VO+Right Arrow` through it |                     |        |
| S2  | Click "Upgrade" in "Example: stack-split"; `Tab` until the skip link      |                     |        |
| S3  | Heading "Example: prose"; `VO+Right Arrow` through it                     |                     |        |
| S4  | Heading "Example: resets"; `VO+Right Arrow` through it (list count read?) |                     |        |
| S5  | Heading "Example: defined"; `VO+Right Arrow` through it                   |                     |        |
| S6  | Heading "Example: truncate"; `VO+Right Arrow` through it                  |                     |        |
| S7  | Headings "flank", "split", "flex"; `VO+Right Arrow` through each          |                     |        |
| S8  | Click "Start here"; `Tab` repeatedly to the end                           |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right through each example. There is no
Tab: S2 and S8 are "n/a".

| #   | Steps                                      | Actual announcement | Result |
| --- | ------------------------------------------ | ------------------- | ------ |
| S1  | Swipe through "Example: visually-hidden"   |                     |        |
| S2  | n/a on touch (record "n/a")                |                     |        |
| S3  | Swipe through "Example: prose"             |                     |        |
| S4  | Swipe through "Example: resets"            |                     |        |
| S5  | Swipe through "Example: defined"           |                     |        |
| S6  | Swipe through "Example: truncate"          |                     |        |
| S7  | Swipe through "flank", "split", and "flex" |                     |        |
| S8  | n/a on touch (record "n/a")                |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                                                                    | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Every example looks like its docs-site version: stacks in a column, clusters in a wrapping row, the split at both ends, the 4:3 frame filled by its image, colored boxes with borders; light and dark                                           |        |      |         |                |              |
| Breakpoints        | Narrow the window past 1024, 768, and 640 px: "grid-responsive" goes 4, 2, 1 columns; "flex" turns from a row to a column below 768; the "text" heading gets smaller below 1024                                                                 |        |      |         |                |              |
| Flank and grid fit | Narrow the window: in "flank" the sections move above the main content; "grid-fit" drops to fewer columns, never overflowing sideways                                                                                                           |        |      |         |                |              |
| `mn-defined`       | "Defined: shown" is visible; the gap where "Never defined: hidden" sits is blank. In the console, `customElements.define('minnow-not-yet-defined', class extends HTMLElement {})`: the text appears (the WebKit finding in CLAUDE.md section 5) |        |      |         |                |              |
| Skip link          | Tab to "Skip to content": it appears while focused, disappears on the next Tab                                                                                                                                                                  |        |      |         |                |              |
| Truncate and clamp | One line with an ellipsis; two lines with an ellipsis at the end of the second                                                                                                                                                                  |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. "color" boxes keep visible borders; prose link is underlined; focus rings show. Others: record "n/a"                                                                               |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: layouts switch to their narrow form (em breakpoints), nothing overflows sideways, prose lines stay readable                                                                       |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Delivery

- `src/utilities/layout.css`, `src/utilities/style.css`, `src/utilities/utilities.docs.md`,
  `src/utilities/utilities.test.ts`.
- `package.json` exports `minnow/utilities/layout.css` and `minnow/utilities/style.css` (served from `src/utilities/`, like `tokens.css`; listed in `files`).
- A docs site guide, "Utilities", generated from `utilities.docs.md`, with live examples (decision
  K), and a changeset.

## Later changes (2026-11-30): width utilities

Requested 2026-11-30 ("add width utilities"); the design was chosen in chat ("Two families,
xs–xl"):

- **Tokens:** semantic `--minnow-width-{xs,sm,md,lg,xl}` (16, 20, 24, 32, 36rem), on new global
  `--minnow-scale-size-384` and `-576` and the existing 256, 320, and 512; listed in
  `docs/guides/theming.md`.
- **Classes** (`layout.css`): `mn-width--{xs..xl}` sets `inline-size: min(100%, size)`, so it never
  overflows a narrow container; `mn-width--full` is `100%`; `mn-max-width--{xs..xl}` sets
  `max-inline-size`; `mn-max-width--measure` uses `--minnow-measure`. No breakpoint variants
  (`min(100%, …)` already adapts). One class each, logical properties only.
- **Tests:** three in `utilities.test.ts` (each width, a narrow container, `full` in a flex row;
  each maximum, and the measure on long text; a theme changing a width token); 47 tests in three
  engines.
- **Docs:** a Widths example in `utilities.docs.md`. The component docs examples switched 76 width
  styles to these classes (one-off widths such as 12rem or 40rem stay inline), checked on the docs
  site: every converted element has the expected width or maximum. The Stage 9 test pages match
  and load the utility stylesheets.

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

## Later changes (2026-12-01): type roles

From `docs/text-field-type-variant.plan.md` (approved 2026-12-01), phase 1: `mn-type--<role>`
for 13 roles, each setting `font-size`, `line-height`, `font-weight`, and `letter-spacing` from
`--minnow-type-<role>-*`, with `@sm`, `@md`, `@lg`, and `@xl` variants. Tests: every role's four
values, fluid sizes at 320, 640, 960, 1280, and 1920px, a breakpoint variant, and theme overrides
(found: role tokens follow semantic steps overridden on `:root` only, since `var()` resolves where
the role is declared; a nested override must set the role token itself). `mn-prose` headings
move to roles in phase 4.
