# `minnow-pagination` visual specification

**Status:** Approved 2026-12-08, before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Pagination – spec mockup" (rows 00 local components, 01 style guide, 02 full row and states, 03
layout and narrow screens, 04 theme, right-to-left, and forced colors, 05 anatomy, then a Summary).
**Inputs:** the approved API in `pagination.spec.md` (decisions A–J, approved 2026-12-08) and
`src/tokens/tokens.css` (values resolved in headless Chromium through Playwright on 2026-12-08,
`[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees; script: the session
scratchpad, `pagination-tokens.mjs`; label widths measured with canvas `measureText()` in the
system font, `measure.mjs`).
**Approval:** Kelsey Jackson, 2026-12-08, in chat: "Approve 1–4" (open items 1–4, recorded as
`pagination.spec.md` amendments V1–V4; assumptions accepted). Stage 6 build differences: "Approve
S1–S3" (`pagination.spec.md` amendments S1–S3, section "Build differences" below).

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                                                                                                                             | Why                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                                                                                                                                        | `docs/decisions.md`                                |
| 2   | Font: the page's own (components inherit it). The mockup uses **SF Pro**; the right-to-left sample uses Noto Sans Arabic.                                                                                                                                                                                                                                                              | CLAUDE.md section 4                                |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. The layout follows the component's own width (a container query), not the viewport.                                                                                                                                                                                                                              | CLAUDE.md section 2; decision I                    |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (recorded in `tag.visual.md`, assumption 4). The mockup's colours are drawn from `tokens.css` and not bound to Loft variables.                                                                                                                                                                   | `docs/decisions.md`                                |
| 5   | Link mode and button mode look the same. Page links aren't underlined: they sit in a labelled navigation row whose layout, not colour, marks them as controls (WCAG 1.4.1 concerns links in running text). They differ only in forced colors (`LinkText` / `ButtonText`).                                                                                                              | Decision B; WCAG 1.4.1                             |
| 6   | Items have no fill or border at rest; hover adds the hover surface; the current page is filled in the action colour with strong weight (decision F, open question 7).                                                                                                                                                                                                                  | `pagination.spec.md`                               |
| 7   | Page numbers use tabular digits (`font-variant-numeric: tabular-nums`), so the row doesn't shift width as the current page moves through numbers of the same length.                                                                                                                                                                                                                   | Decision C (fixed item count, controls don't jump) |
| 8   | **The compact breakpoint is 32rem, not 30rem.** The full row is 480px wide by default (7 pages, Previous, Next; section 4.1), exactly 30rem, so a three-digit page or a wider font overflows into the wrap fallback at 30rem. **New, needs approval** (open item 1).                                                                                                                   | Measured label widths, section 4.1                 |
| 9   | **Item text takes the label role's line height (1.25) and weight (500)**, through two new tokens, as Button does: inheriting the docs site's 1.65 line height would make 40px items 46px tall. **New, needs approval** (open item 2).                                                                                                                                                  | CLAUDE.md section 5, "Button (sizes)"              |
| 10  | The focus ring sits 2px outside the item, so against the current page's fill it has a page-coloured gap; the ring itself is 1:1 against that fill (same colour), and 5.48:1 / 8.54:1 against the gap. The spec's Focus rules say "3:1 … against the current page's fill"; that needs rewording (open item 3).                                                                          | Computed contrast, 6.1                             |
| 11  | The earlier "Pagination – structure explorations" page (Figma) drew `current`, `total`, `href-template`, and `siblings`, 44px arrow links, "5 of 20", and an end that becomes plain text. The approved spec supersedes them: `page`, `total-pages`, `href`, `sibling-count`; 40px items (`--minnow-size-control-min`); "Page 3 of 20"; ends hidden with their space kept (decision G). | `pagination.spec.md`, decisions B, G, I            |

## 1. Component overview

|                |                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A row of page controls: Previous, the first, last, and nearby pages with ellipses between, and Next; the current page is clearly marked                 |
| Primary users  | Everyone moving through results; keyboard users Tab through each control; screen reader users hear "Page 3, current page"; touch users tap 40px targets |
| Where it lives | Below (and sometimes above) search results, archives, tables, and lists; in a card or panel footer on a raised surface                                  |
| Not            | A page-size picker (Select), a results count (page text), infinite loading (Feed), a slide picker (Carousel), a step indicator                          |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

| Role                    | Token                                        | Light                 | Dark                  | Used for                                     |
| ----------------------- | -------------------------------------------- | --------------------- | --------------------- | -------------------------------------------- |
| Primary (current)       | `--minnow-color-action-bg` / `-action-fg`    | `#047857` / `#ffffff` | `#4cc79a` / `#141716` | The current page's fill and text             |
| Primary hover           | `--minnow-color-action-bg-hover`             | `#05684c`             | `#66d3ab`             | Hovered current page                         |
| Primary pressed         | `--minnow-color-action-bg-pressed`           | `#055a41`             | `#7fddb9`             | Pressed current page                         |
| Neutral text            | `--minnow-color-text`                        | `#18201c`             | `#e9ebeb`             | Page numbers, Previous, Next, chevrons       |
| Neutral subtle          | `--minnow-color-text-subtle`                 | `#535c58`             | `#a3aca8`             | Ellipsis; compact summary "Page 3 of 20"     |
| Neutral hover           | `--minnow-color-surface-hover`               | `#e9ebeb`             | `#262b29`             | Hovered and pressed items                    |
| Page (context)          | `--minnow-color-surface` / `-surface-raised` | `#ffffff` / `#f3f4f4` | `#141716` / `#1d2120` | Behind the row                               |
| Focus                   | `--minnow-focus-ring-color`                  | `#047857`             | `#4cc79a`             | Keyboard focus ring                          |
| Secondary, accent       | —                                            | —                     | —                     | Not used                                     |
| Success, warning, error | —                                            | —                     | —                     | Not used: pagination has no validity or tone |

### 2.2 Typography

| Role     | Used for                                   | Token prefix                             | Size                   | Weight                                                | Line height | Letter spacing |
| -------- | ------------------------------------------ | ---------------------------------------- | ---------------------- | ----------------------------------------------------- | ----------- | -------------- |
| Label md | Page numbers, Previous, Next               | `--minnow-type-label-md-*` (open item 2) | 1rem (16px), inherited | 500; current page 600 (`--minnow-font-weight-strong`) | 1.25 (20px) | 0              |
| Label md | Compact summary "Page 3 of 20" (`summary`) | `--minnow-type-label-md-*`               | 1rem (16px)            | 500                                                   | 1.25 (20px) | 0              |

Family and size are inherited (CLAUDE.md section 4); the size row is the label role's fallback.
Numbers use tabular digits (assumption 7).

### 2.3 Spacing

| Token              | Value | Where                                                                        |
| ------------------ | ----- | ---------------------------------------------------------------------------- |
| `--minnow-space-1` | 4px   | Gap between items (`--minnow-pagination-gap`); gap between chevron and label |
| `--minnow-space-2` | 8px   | Item inline padding (`--minnow-pagination-item-padding-inline`)              |
| —                  | 0     | Item block padding: the 40px minimum size centres the 20px line              |

### 2.4 Radius, borders, shadows, elevation

| Item         | Token                                   | Value             | Where                                                                                |
| ------------ | --------------------------------------- | ----------------- | ------------------------------------------------------------------------------------ |
| Item radius  | `--minnow-radius-control`               | 10px (0.625rem)   | `page`, `previous`, `next`; the hover fill and the current fill                      |
| Item size    | `--minnow-size-control-min`             | 40 × 40px minimum | Every item; long numbers and Previous / Next grow inline                             |
| Current edge | `--minnow-border-width`                 | 1px, fill colour  | `current`: invisible against its own fill; drawn as `HighlightText` in forced colors |
| Focus ring   | `--minnow-focus-ring-width` / `-offset` | 2px / 2px outside | Every item                                                                           |

Elevation: none. The row is flat; no shadow (also avoids the forced-colors shadow defect,
CLAUDE.md section 5).

### 2.5 Iconography

| Icon            | Where                         | Size                         | Colour                                                   |
| --------------- | ----------------------------- | ---------------------------- | -------------------------------------------------------- |
| `chevron-start` | `previous`, before "Previous" | 16 × 16 (1em), `part="icon"` | `currentColor`; `aria-hidden`; mirrored in right-to-left |
| `chevron-end`   | `next`, after "Next"          | 16 × 16 (1em), `part="icon"` | `currentColor`; `aria-hidden`; mirrored in right-to-left |

From the shared set (`src/internal/icons.ts`): outline, 16×16 viewBox, 1.5 stroke, round caps.
The ellipsis is the text character "…", not an icon.

## 3. Component states

| State                 | `page`                              | `current`                                                 | `previous` / `next`                             | `ellipsis`         | Notes                                                      |
| --------------------- | ----------------------------------- | --------------------------------------------------------- | ----------------------------------------------- | ------------------ | ---------------------------------------------------------- |
| Default               | Text colour, weight 500, no fill    | Action fill, action-fg text, weight 600                   | Text colour, chevron and label, no fill         | Subtle "…", no box | Current differs by fill shape and weight, not colour alone |
| Hover                 | Hover surface fill                  | Action hover fill                                         | Hover surface fill                              | —                  | `@media (hover: hover)` only; colour eases 120ms           |
| Focus (focus-visible) | 2px ring, 2px outside, focus colour | Same ring, with a page-coloured gap between ring and fill | Same ring                                       | Never focused      | Ring only on `:focus-visible`                              |
| Active (pressed)      | Hover surface fill                  | Action pressed fill                                       | Hover surface fill                              | —                  | No movement                                                |
| At the ends           | —                                   | —                                                         | `visibility: hidden`: space kept, nothing drawn | —                  | Decision G: Previous on page 1, Next on the last page      |
| Compact               | Hidden (list `display: none`)       | Hidden                                                    | Shown either side of the summary                | Hidden             | Below the breakpoint, or `compact` (decision I)            |
| Single page           | Nothing rendered                    | —                                                         | —                                               | —                  | `total-pages` under 2                                      |
| Disabled              | None of its own                     | —                                                         | —                                               | —                  | No `disabled` in the approved API                          |
| Loading, error        | None of its own                     | —                                                         | —                                               | —                  | The page owns the results' loading and errors              |
| Visited (link mode)   | No visited style                    | —                                                         | —                                               | —                  | Every page link would soon look visited                    |

Motion: background colour eases over `--minnow-pagination-motion-duration` (→
`--minnow-motion-duration-short`, 120ms) with `--minnow-motion-easing`; 0s under
`prefers-reduced-motion`. Nothing moves.

## 4. Layout and variants

### 4.1 Breakpoints

Widths from measured labels at 16px in the system font (assumption 8):

| Piece                                        | Width                                 |
| -------------------------------------------- | ------------------------------------- |
| Previous (8 + 16 chevron + 4 + 62.3 + 8)     | 98.3px                                |
| Next (8 + 33.7 + 4 + 16 + 8)                 | 69.7px                                |
| 7 page items at 40px, 6 gaps of 4px          | 304px                                 |
| 2 gaps between Previous, list, Next          | 8px                                   |
| **Full row**                                 | **480px (30rem)**                     |
| Three-digit pages ("100", 28.3px at 600)     | each item 44.3px: up to +22px         |
| Four-digit pages ("1,500", 42.4px at 600)    | each item 58.4px: up to +92px (wraps) |
| Compact row (Previous, "Page 3 of 20", Next) | 98.3 + 4 + 95.3 + 4 + 69.7 = 271px    |

| Context                     | Width        | Layout                                                                                    |
| --------------------------- | ------------ | ----------------------------------------------------------------------------------------- |
| Desktop                     | ≥ 1024px     | Full row, at its own width, aligned to the inline start (the page centres it if it wants) |
| Tablet                      | 768–1023px   | Full row                                                                                  |
| Mobile, container ≥ 33rem   | 528px and up | Full row                                                                                  |
| Mobile, container < 33rem   | 320–527px    | Compact row: Previous, "Page 3 of 20", Next (open item 1)                                 |
| Any width, four-digit pages | —            | The list wraps onto a second line as a last resort; nothing overflows                     |

`pointer: coarse` changes nothing: items are already 40 × 40.

### 4.2 Variants

| Variant        | What changes                                                                                                         | How                                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Light / dark   | Colours (section 2.1)                                                                                                | `data-minnow-theme`, `prefers-color-scheme`                                                           |
| Raised surface | Nothing; contrast still passes (6.1)                                                                                 | —                                                                                                     |
| Link / button  | Nothing visible (assumption 5)                                                                                       | `href` / `hrefFormatter`                                                                              |
| Compact        | List hidden, summary shown                                                                                           | Container query, or `:host([compact])`                                                                |
| Density        | Item size and gap                                                                                                    | `--minnow-pagination-item-size`, `-gap`                                                               |
| Right-to-left  | Previous at the inline start (right), chevrons mirrored, pages run right to left; numbers keep their own digit order | Logical properties; `MIRRORED_ICONS`                                                                  |
| Forced colors  | Items `LinkText` / `ButtonText`; current `Highlight` fill, `HighlightText` text and 1px edge; ring `CanvasText`      | Component tokens in `@media (forced-colors: active)`; `forced-color-adjust: none` on the current item |
| 200% zoom      | At 1280px, the container is 640 CSS px: full row; at 320px viewports, compact                                        | Container query                                                                                       |

No `variant` values (decision J).

## 5. Wireframe

Full row (20 pages, page 10), light:

```text
nav[part=base] "Pagination"
┌──────────────┐ ┌──┐ ┌──┐ ┌──┐ ┏━━┓ ┌──┐ ┌──┐ ┌──┐ ┌──────────┐
│ ‹ Previous   │ │ 1│ │ …│ │ 9│ ┃10┃ │11│ │ …│ │20│ │   Next › │
└──────────────┘ └──┘ └──┘ └──┘ ┗━━┛ └──┘ └──┘ └──┘ └──────────┘
 part=previous   └─────── ul[part=list] / li[part=item] ───────┘   part=next
                  page   ellipsis   page  page current  page  ellipsis  page
(boxes drawn for layout only; at rest only the current page has a fill)
```

Page 1 (Previous hidden, its space kept):

```text
                 ┏━━┓ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──────────┐
  (98px empty)   ┃ 1┃ │ 2│ │ 3│ │ 4│ │ 5│ │ …│ │20│ │   Next › │
                 ┗━━┛ └──┘ └──┘ └──┘ └──┘ └──┘ └──┘ └──────────┘
```

Compact (container under 33rem, or `compact`; amendment S1):

```text
┌──────────────┐                    ┌──────────┐
│ ‹ Previous   │   Page 3 of 20     │   Next › │
└──────────────┘  span[part=summary]└──────────┘
```

Focus on the current page:

```text
 ╔══════╗   2px ring, 2px gap of page colour
 ║┏━━━━┓║
 ║┃ 10 ┃║
 ║┗━━━━┛║
 ╚══════╝
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                      | Light   | Dark    | Needs                                      |
| --------------------------------------------------------- | ------- | ------- | ------------------------------------------ |
| Page number on page (`text` / `surface`)                  | 16.64:1 | 15.08:1 | 4.5:1                                      |
| Page number on raised surface                             | 15.10:1 | 13.60:1 | 4.5:1                                      |
| Page number on hover fill                                 | 13.90:1 | 12.02:1 | 4.5:1                                      |
| Current page text on its fill (`action-fg` / `action-bg`) | 5.48:1  | 8.54:1  | 4.5:1                                      |
| Current fill against the page (shape)                     | 5.48:1  | 8.54:1  | 3:1 (1.4.11)                               |
| Current fill against a raised surface                     | 4.98:1  | 7.70:1  | 3:1                                        |
| Ellipsis / summary on page (`text-subtle` / `surface`)    | 6.91:1  | 7.75:1  | 4.5:1                                      |
| Ellipsis / summary on raised surface                      | 6.27:1  | 6.99:1  | 4.5:1                                      |
| Focus ring against the page                               | 5.48:1  | 8.54:1  | 3:1                                        |
| Focus ring against a raised surface                       | 4.98:1  | 7.70:1  | 3:1                                        |
| Focus ring against the current fill                       | 1.00:1  | 1.00:1  | Separated by the 2px gap (assumption 10)   |
| Hover fill against the page                               | 1.20:1  | 1.25:1  | None: hover isn't the only cue of anything |

The current page is shown by fill shape and weight as well as colour (WCAG 1.4.1), and by
`aria-current` for screen readers.

### 6.2 Focus indicator

A 2px outline (`--minnow-pagination-focus-ring-width` → `--minnow-focus-ring-width`) in
`--minnow-pagination-focus-ring-color` → `--minnow-focus-ring-color`, 2px outside the item
(`-offset`), following its 10px radius, on `:focus-visible` only. On the current page, the 2px gap
in the page colour separates ring and fill. Forced colors: `CanvasText`.

### 6.3 Targets

| Target                  | Size                                                   |
| ----------------------- | ------------------------------------------------------ |
| Page item               | 40 × 40px minimum (≥ 24 × 24, WCAG 2.5.8)              |
| Previous                | 98 × 40px                                              |
| Next                    | 70 × 40px                                              |
| Spacing between targets | 4px gap; every target already meets 24 × 24 without it |

### 6.4 Also

- **Forced colors:** every state stays distinct: current page by `Highlight` fill and
  `HighlightText` edge; focus by the `CanvasText` ring; hover isn't needed.
- **Reduced motion:** the hover ease becomes 0s; nothing else animates.
- **Right-to-left:** drawn in row 04 of the Figma page with Arabic labels and digits.
- **Reflow:** compact below 33rem (amendment S1); four-digit pages wrap; no horizontal scrolling at 320px.
- **Text spacing (1.4.12):** items grow with their text (minimum sizes, no fixed widths).

## 7. Theming hooks

| Custom property                                               | Fallback                                                     | Controls                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------- |
| `--minnow-pagination-gap`                                     | `--minnow-space-1`                                           | Space between items                       |
| `--minnow-pagination-item-size`                               | `--minnow-size-control-min`                                  | Items' minimum block and inline size      |
| `--minnow-pagination-item-padding-inline`                     | `--minnow-space-2`                                           | Item padding                              |
| `--minnow-pagination-item-radius`                             | `--minnow-radius-control`                                    | Item corners                              |
| `--minnow-pagination-item-color`                              | `--minnow-color-text`                                        | Item text and chevrons                    |
| `--minnow-pagination-item-bg`                                 | `transparent`                                                | Item fill at rest                         |
| `--minnow-pagination-item-bg-hover`                           | `--minnow-color-surface-hover`                               | Hovered and pressed items                 |
| `--minnow-pagination-current-bg`                              | `--minnow-color-action-bg`                                   | Current page fill                         |
| `--minnow-pagination-current-color`                           | `--minnow-color-action-fg`                                   | Current page text                         |
| `--minnow-pagination-current-border-color`                    | `--minnow-color-action-bg`                                   | Current page edge                         |
| `--minnow-pagination-current-font-weight`                     | `--minnow-font-weight-strong`                                | Current page weight                       |
| `--minnow-pagination-ellipsis-color`                          | `--minnow-color-text-subtle`                                 | Ellipsis                                  |
| `--minnow-pagination-summary-color` (amendment S3)            | `--minnow-color-text-subtle`                                 | Compact summary text                      |
| `--minnow-pagination-summary-font-size`                       | `--minnow-type-label-md-font-size`                           | Compact summary (with line height)        |
| `--minnow-pagination-min-inline-size`                         | `--minnow-size-pagination` (new global, 20rem; amendment S2) | Narrowest width in a shrink-to-fit parent |
| `--minnow-pagination-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`                                      | Keyboard focus                            |
| `--minnow-pagination-motion-duration`                         | `--minnow-motion-duration-short`                             | Hover ease                                |
| `--minnow-pagination-line-height` (new)                       | `--minnow-type-label-md-line-height`                         | Item text line height (open item 2)       |
| `--minnow-pagination-font-weight` (new)                       | `--minnow-type-label-md-font-weight`                         | Item text weight (open item 2)            |

The current page's hover and pressed fills read `--minnow-color-action-bg-hover` / `-pressed`
directly in the approved spec; open item 4 proposes component tokens for them.

Parts for `::part()`: `base`, `list`, `item`, `page`, `current`, `ellipsis`, `previous`, `next`,
`icon`, `summary`, `status`. States for `:state()`: `link`, `first`, `last`.

## Build differences (Stage 6, 2026-12-08)

Measured in Chromium, Firefox, and WebKit (`pagination.spec.md`, Stage 6 results):

| Item             | Drawn / estimated | Built                                             | Why                                                                               |
| ---------------- | ----------------- | ------------------------------------------------- | --------------------------------------------------------------------------------- |
| Previous         | 98.3px            | 100px                                             | Canvas width estimate at regular weight; built at the label weight                |
| Next             | 69.7px            | 70.5px                                            | Same                                                                              |
| Default full row | 480px             | 483.5px                                           | Sum of the above                                                                  |
| Three-digit page | 44.3px            | 46px                                              | Same; a row of all three-digit pages needs 516px (amendment S1: breakpoint 33rem) |
| Compact row      | 271px             | 264px                                             | Was wider than the 16rem size token (amendment S2: 20rem)                         |
| Summary colour   | `text-subtle`     | Same, through `--minnow-pagination-summary-color` | Amendment S3                                                                      |

Everything else matches sections 2–6: colours in both themes, 40px items, the current page's fill,
edge, and weight, the focus ring and its gap, forced colors, right-to-left, and reduced motion.

## 8. Open items for the reviewer (approved 2026-12-08 as amendments V1–V4)

1. **Compact breakpoint 32rem (amends decision I and open question 5's 30rem).** The default full
   row measures 480px, exactly 30rem, so at 30rem any three-digit page or a wider font would wrap
   instead of switching to compact. 32rem leaves room for three-digit pages. Recommendation:
   32rem. Alternative: keep 30rem and accept wrapping for three-digit pages just above it.
2. **Item line height and weight (two new tokens).** `--minnow-pagination-line-height` →
   `--minnow-type-label-md-line-height` (1.25) and `--minnow-pagination-font-weight` →
   `--minnow-type-label-md-font-weight` (500), as Button's rule, so a page's tall body line height
   doesn't make items taller than 40px. Recommendation: add both.
3. **Focus wording (spec fix, no API change).** The spec's Focus rules say the ring is 3:1
   "against the current page's fill"; it is the same colour (1:1), kept apart by the 2px offset.
   Recommendation: reword to "3:1 against the page, and separated from the current page's fill by
   its offset", and keep the offset at least 1px.
4. **Current-page hover and pressed tokens.** `--minnow-pagination-current-bg-hover` and
   `-current-bg-pressed` (→ `--minnow-color-action-bg-hover` / `-pressed`), so a theme that
   changes the current fill can change its hover too. Recommendation: add both (two new tokens).
