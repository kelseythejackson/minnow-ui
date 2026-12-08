# `minnow-drawer` visual specification

**Status:** Approved 2026-12-07, before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Drawer – spec mockup" (rows 00 local components, 01 placement, 02 states and motion, 03 theme and
forced colors, 04 narrow and right-to-left, 05 anatomy, then a Summary). Page node `374:2` in file
`3k4cr3KEEKRXvJGkdKIYk5`. The earlier "Drawer – structure explorations" page is superseded by the
approved spec.
**Inputs:** the approved API in `drawer.spec.md` (decisions A–J, approved 2026-12-07; `placement`
is `start | end | top | bottom`, default `end`), Dialog's built styles (`dialog.styles.ts`, which
Drawer shares parts with), and `src/tokens/tokens.css` (values resolved in headless Chromium
through Playwright on 2026-12-07, `[data-minnow-theme='light']` and `[data-minnow-theme='dark']`
subtrees; script in the session scratchpad, not in the repository).
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve both" (open items 1 and 2 as
recommended; recorded in `drawer.spec.md` as amendments V1 and V2).

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                               | Why                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                          | `docs/decisions.md`                                  |
| 2   | Font: the page's own. The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                                                           | CLAUDE.md section 4                                  |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. The panel has one layout; only its size changes on narrow screens (decision E).                                                                                                    | CLAUDE.md section 2                                  |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (recorded in `file-upload.visual.md` and `tag.visual.md`). No layers on the mockup page are bound to Loft variables.                                               | `docs/decisions.md`                                  |
| 5   | Inside the panel, everything looks as in Dialog: the same header (heading, close button), body, and footer, with the same padding, gap, close button, and focus rings. Only the box differs: it is flush with an edge, full length, square on that edge. | Spec decision F; Dialog's styles                     |
| 6   | The heading is the author's `<h2>`; the mockup draws it at 1.125rem / 600 / 1.4 for illustration, as the Popover mockup does. The drawer sets no heading type.                                                                                           | Spec: author content keeps its own styles            |
| 7   | The footer sits at the far end of the panel (the body takes the remaining length), so Apply / Cancel stay at the bottom of a full-height drawer however short the body is.                                                                               | Follows from the full-height box; no API change      |
| 8   | The examples: a navigation drawer (`placement="start"`, links in a list, no footer), a filter drawer (`placement="end"`, default; checkboxes, footer with Apply and Cancel), and a short bottom drawer (`placement="bottom"`, share options).            | Spec use cases                                       |
| 9   | Reduced motion: `--minnow-motion-duration-medium` is `0s` under `prefers-reduced-motion: reduce` (tokens.css), so `--minnow-drawer-motion-duration` needs no extra rule; the panel and backdrop appear and leave at once.                                | `tokens.css`; spec "Theming, right-to-left, motion"  |
| 10  | **Approved 2026-12-07 (open item 1, spec amendment V1):** the inner edge carries a 1px `--minnow-color-border` line by default, in both themes. The Stage 2 spec had `--minnow-drawer-border-color` transparent by default.                              | Dark theme: the panel is 1.00:1 against the backdrop |

## 1. Component overview

|                |                                                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A modal panel that slides in from one edge of the viewport and runs its full length: navigation, filters, details, a short form                                                                                                 |
| Primary users  | Pointer users (a button opens it; the close button, Escape, or a backdrop click with `light-dismiss` closes it), keyboard users (focus moves in, Tab stays in, Escape), screen reader users (a named modal dialog), touch users |
| Where it lives | Anywhere in the DOM; drawn in the top layer over a dimmed page, flush with the chosen edge                                                                                                                                      |
| Not            | A centred modal (`minnow-dialog`), a panel beside its trigger (`minnow-popover`), a sidebar that is part of the layout (`mn-*` utilities and `<aside>` / `<nav>`)                                                               |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

| Role                                     | Token                          | Light            | Dark             | Used for                                                                     |
| ---------------------------------------- | ------------------------------ | ---------------- | ---------------- | ---------------------------------------------------------------------------- |
| Neutral surface                          | `--minnow-color-surface`       | `#ffffff`        | `#141716`        | Panel background (`dialog`), as Dialog                                       |
| Neutral text                             | `--minnow-color-text`          | `#18201c`        | `#e9ebeb`        | Content text, close icon                                                     |
| Neutral hover                            | `--minnow-color-surface-hover` | `#e9ebeb`        | `#262b29`        | Close button hover                                                           |
| Neutral edge                             | `--minnow-color-border`        | `#848b8e`        | `#737b78`        | Inner-edge line (open item 1)                                                |
| Backdrop                                 | `--minnow-color-backdrop`      | `#141716` at 40% | `#141716` at 65% | `::backdrop`; over a `surface` page it reads `#a1a2a2` light, `#141716` dark |
| Focus                                    | `--minnow-focus-ring-color`    | `#047857`        | `#4cc79a`        | Close button ring, scrolling body ring                                       |
| Secondary text                           | `--minnow-color-text-subtle`   | `#535c58`        | `#a3aca8`        | Not used by the drawer; checked for authors' hints                           |
| Primary, accent, success, warning, error | —                              | —                | —                | Not used (no tones, no `variant`)                                            |

### 2.2 Typography

| Role      | Used for                 | Token prefix    | Size                          | Weight | Line height                | Letter spacing |
| --------- | ------------------------ | --------------- | ----------------------------- | ------ | -------------------------- | -------------- |
| Inherited | Content (default slot)   | — (page font)   | 1rem (16px) in the mockup     | 400    | 1.5 (24px) in the mockup   | 0              |
| Author's  | Heading (`heading` slot) | — (page's `h2`) | 1.125rem (18px) in the mockup | 600    | 1.4 (25.2px) in the mockup | 0              |

The drawer sets no type of its own (as Dialog).

### 2.3 Spacing

| Token                                          | Value  | Where                                                                                    |
| ---------------------------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| `--minnow-space-6` (`--minnow-drawer-padding`) | 24px   | Padding at the panel's edges (header top and sides, body sides, footer bottom and sides) |
| `--minnow-space-4` (`--minnow-drawer-gap`)     | 16px   | Between header, body, and footer (the body's block padding)                              |
| `--minnow-space-2`                             | 8px    | Between footer buttons (as Dialog)                                                       |
| `--minnow-space-8`                             | 32px   | Strip of page always left visible beside the panel on narrow screens (decision E)        |
| `env(safe-area-inset-*)`                       | 0–34px | Added to the padding on the edge the drawer touches (decision H); 0 on desktop           |

### 2.4 Radius, borders, shadows, elevation

| Item          | Token                                                        | Value                                                                                | Where                                                          |
| ------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Inner corners | `--minnow-drawer-radius` → `--minnow-radius-popup`           | 12px                                                                                 | The two corners away from the edge; corners on the edge square |
| Inner edge    | `--minnow-border-width`, `--minnow-drawer-border-color`      | 1px; colour per open item 1                                                          | The one side facing the page                                   |
| Shadow        | `--minnow-drawer-shadow` → `--minnow-shadow-raised`          | light `0 1px 2px / 8%, 0 10px 28px / 16%`; dark `0 1px 2px / 40%, 0 10px 28px / 60%` | The panel                                                      |
| Size          | `--minnow-drawer-size` → `--minnow-size-drawer` (new, 20rem) | 320px; never more than the viewport minus 32px on the drawer's axis                  | Width for `start` / `end`, height for `top` / `bottom`         |
| Length        | —                                                            | 100% of the edge (`100dvh` for `start` / `end`, `100%` width for `top` / `bottom`)   | The panel                                                      |

Elevation: raised, Minnow's highest (as Dialog). The backdrop separates it from the page in light
(the panel is 2.56:1 against the dimmed page). In dark, the backdrop is the page's own colour, so
the panel's shape comes only from the inner-edge line (open item 1).

### 2.5 Iconography

| Icon      | Where          | Size                                         | Colour                                       |
| --------- | -------------- | -------------------------------------------- | -------------------------------------------- |
| Close (×) | `close-button` | 16×16 (`--minnow-control-size`), 1.75 stroke | `currentColor` (`--minnow-drawer-fg` → text) |

Dialog's icon, unchanged (16×16 viewBox, round caps, `aria-hidden`).

## 3. Component states

| State                       | Panel (`dialog`)                                                             | Close button                             | Backdrop             | Notes                                                              |
| --------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------- | -------------------- | ------------------------------------------------------------------ |
| Closed (default)            | Not drawn                                                                    | —                                        | None                 | `open` absent                                                      |
| Open                        | Surface, flush with its edge, full length, inner-edge line, raised shadow    | Transparent, 24×24, × in text colour     | Page dimmed          | `:host([open])`                                                    |
| Hover                       | None of its own                                                              | `surface-hover` fill                     | None                 | `@media (hover: hover)` only                                       |
| Focus (focus-visible)       | None of its own                                                              | 2px ring, 2px offset, `focus-ring-color` | —                    | Content's controls draw their own rings on the surface             |
| Focus on the scrolling body | Ring inside the body, offset −2px                                            | —                                        | —                    | Only while it overflows with nothing focusable (Dialog decision K) |
| Active (pressed)            | None of its own                                                              | Hover fill                               | —                    |                                                                    |
| Disabled                    | None of its own                                                              | —                                        | —                    | A drawer has nothing to disable                                    |
| Loading / Error             | None of its own                                                              | —                                        | —                    | Content's own (`minnow-progress`, field errors)                    |
| With / without heading      | Header holds heading and close button / close button alone at the inline end | —                                        | —                    | Named by the heading, or `label`                                   |
| No close button             | Header hidden when there's no heading either                                 | Absent                                   | —                    | `no-close-button`                                                  |
| With / without footer       | Footer at the far end / hidden, body padding takes its place                 | —                                        | —                    |                                                                    |
| Scrolling                   | Header and footer stay; body scrolls                                         | —                                        | —                    |                                                                    |
| Opening                     | Slides in from its edge                                                      | —                                        | Fades in             | 200ms; all three engines                                           |
| Closing                     | Slides out (Chromium); disappears at once (Firefox, WebKit)                  | —                                        | Fades out (Chromium) | Spec decision D, measured                                          |

Motion: `translate` from 100% beyond the edge to 0, and the backdrop's opacity 0 → 1, over
`--minnow-drawer-motion-duration` → `--minnow-motion-duration-medium` (200ms) with
`--minnow-motion-easing` (`cubic-bezier(0.2, 0.9, 0.1, 1)`), started from `@starting-style`.
Closing reverses it where `overlay` can be transitioned. The sign of the inline offset flips in
right-to-left. Under `prefers-reduced-motion: reduce` the duration is `0s`.

Built (Stage 6, 2026-12-07): the slide starts from `100% + --minnow-space-8` beyond the edge,
not `100%`, so the shadow doesn't show at the edge before the slide starts. Everything else
matches.

## 4. Layout and variants

### 4.1 Breakpoints

The drawer has no breakpoints of its own; its size is `min(100% − 32px, 20rem)` on its axis.

| Context | Width      | Layout                                                                                                |
| ------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| Desktop | ≥ 1024px   | 320px panel at the edge; page dimmed beside it                                                        |
| Tablet  | 640–1023px | As desktop                                                                                            |
| Mobile  | < 640px    | As desktop down to a 352px viewport; below that the panel is the viewport minus 32px (288px at 320px) |

### 4.2 Variants

| Variant       | What changes                                                                                                                                       | How                                                              |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Placement     | `end` (default; right in LTR), `start` (left in LTR), `top`, `bottom`; the square corners, inner edge, rounded corners, and slide direction follow | `placement`; logical insets, `:host([placement=…])`              |
| Light / dark  | Token values                                                                                                                                       | `data-minnow-theme`, `prefers-color-scheme`                      |
| Density       | Padding, gap                                                                                                                                       | Component tokens                                                 |
| Right-to-left | `end` is on the left, `start` on the right; content mirrors; close button at the inline end                                                        | Inherited direction (measured); `:host(:dir(rtl))` for the slide |
| Forced colors | `Canvas` panel, `CanvasText` text and inner-edge border; no shadow; backdrop removed by the browser                                                | `@media (forced-colors: active)`                                 |
| 200% zoom     | Panel doubles to 640px, then the 32px rule applies                                                                                                 | rem-based tokens                                                 |
| `variant`     | None                                                                                                                                               | —                                                                |

## 5. Wireframe

```text
placement="end" (default), LTR, desktop 1280×800, filter drawer
┌───────────────────────────────────────────────┬──────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░╭ 24                        24 │
│░░░░░░░░░░ page, dimmed (::backdrop) ░░░░░░░░░░│  Filters                  [×]│ header: heading slot + close-button
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│  16                          │
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│  [✓] In stock                │ body (default slot), scrolls
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│  [ ] On sale                 │
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│  [ ] Free delivery           │
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│                              │
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│  16                          │
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│        [ Cancel ] [ Apply ]  │ footer, at the far end
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░╰ 24                           │
└───────────────────────────────────────────────┴──────────────────────────────┘
                     inner edge: 1px line, 12px corners ↑          ↑ square on the viewport edge
                                                       part="dialog", 320px, 100dvh

placement="start", LTR, navigation drawer (no footer)
┌──────────────────────────────┬───────────────────────────────────────────────┐
│  Menu                     [×]╮░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│  Home                        │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│  Products                    │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│  Support                     ╯░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└──────────────────────────────┴───────────────────────────────────────────────┘

placement="bottom", short content (height to content, up to 320px)
┌──────────────────────────────────────────────────────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ page, dimmed ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
╭──────────────────────────────────────────────────────────────────────────────╮
│  Share                                                                    [×]│
│  [ Copy link ]  [ Email ]  [ Message ]                                       │
│  24 + safe-area-inset-bottom                                                 │
└──────────────────────────────────────────────────────────────────────────────┘

Narrow, 320×640, placement="end": 288px panel, 32px of page left visible
│░░32░░╭────────────────────────╮│
│░░░░░░│ Filters             [×]││
│░░░░░░│ …                      ││
│░░░░░░│     [ Cancel ] [Apply] ││
│░░░░░░╰────────────────────────╯│

Right-to-left page, placement="end": on the left; close button at the inline end (left)
┌──────────────────────────────┬──────────────────────────────────────────────┐
│[×]                   عوامل التصفية ╮░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└──────────────────────────────┴──────────────────────────────────────────────┘
```

Open item 2 (approved 2026-12-07, spec amendment V2): `top` / `bottom` drawers size to their
content up to the size token (the bottom example), where `start` / `end` drawers always run the
full height. Drawn so.

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                        | Light | Dark  | Needs                                        |
| ----------------------------------------------------------- | ----- | ----- | -------------------------------------------- |
| Text on panel (`text` on `surface`)                         | 16.64 | 15.08 | 4.5:1                                        |
| Subtle text on panel (authors' hints)                       | 6.91  | 7.75  | 4.5:1                                        |
| Close icon on hover fill (`text` on `surface-hover`)        | 13.90 | 12.02 | 3:1 (graphic)                                |
| Focus ring on panel                                         | 5.48  | 8.54  | 3:1                                          |
| Focus ring on hover fill                                    | 4.58  | 6.81  | 3:1                                          |
| Panel on dimmed page (`surface` on backdrop over `surface`) | 2.56  | 1.00  | — (no requirement; shows the panel's shape)  |
| Inner-edge line on dimmed page (`border`, open item 1)      | 1.35  | 4.15  | — (light: the panel itself carries the edge) |
| Inner-edge line on panel                                    | 3.46  | 4.15  | —                                            |
| Button (default, `neutral-solid-bg`) on panel               | 16.27 | 15.08 | 3:1 (component)                              |
| Button label on button                                      | 16.27 | 15.08 | 4.5:1                                        |

The boundary of a modal panel isn't a WCAG 1.4.11 requirement (it isn't a control), but without
it the dark drawer has no visible edge: open item 1.

### 6.2 Focus indicator

- Close button: `outline: 2px solid` through `--minnow-drawer-focus-ring-color` →
  `--minnow-focus-ring-color`, offset 2px, `:focus-visible` only (Dialog's rule).
- Scrolling body: the same ring, offset −2px, inside the body.
- Content's controls draw their own rings on the panel surface (5.48:1 light, 8.54:1 dark).
- Forced colors: `Highlight` (the browser forces outline colours anyway).

### 6.3 Targets

| Target          | Size                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------ |
| Close button    | 24×24 minimum (`--minnow-target-size-min`), 16px icon                                      |
| Backdrop        | At least 32px wide beside the panel, full height (decision E), when `light-dismiss` is set |
| Controls inside | Their own (Button, Checkbox, Link meet 24×24)                                              |

### 6.4 Also

- Forced colors: a `CanvasText` inner-edge border and `box-shadow: none`, set directly.
- Reduced motion: no slide, no fade (assumption 9).
- Right-to-left: section 4.2; drawn in the RTL row.
- Reflow (1.4.10): at 320px the panel is 288px wide; content wraps; only the body scrolls, vertically.
- Text spacing (1.4.12): no fixed heights inside; the body scrolls.
- Focus not obscured (2.4.11): the drawer is modal, so everything it covers is inert; nothing
  focusable is hidden behind it.

## 7. Theming hooks

| Custom property                    | Fallback                                                      | Controls                                             |
| ---------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------- |
| `--minnow-drawer-bg`               | `--minnow-color-surface`                                      | Background                                           |
| `--minnow-drawer-fg`               | `--minnow-color-text`                                         | Text, close icon                                     |
| `--minnow-drawer-size`             | `--minnow-size-drawer` (new semantic, 20rem; approved E)      | Width (`start` / `end`) or height (`top` / `bottom`) |
| `--minnow-drawer-padding`          | `--minnow-space-6`                                            | Edge padding                                         |
| `--minnow-drawer-gap`              | `--minnow-space-4`                                            | Header, body, footer spacing                         |
| `--minnow-drawer-radius`           | `--minnow-radius-popup`                                       | The two inner corners                                |
| `--minnow-drawer-shadow`           | `--minnow-shadow-raised`                                      | Elevation                                            |
| `--minnow-drawer-backdrop`         | `--minnow-color-backdrop`                                     | `::backdrop`                                         |
| `--minnow-drawer-border-color`     | `--minnow-color-border` (open item 1, approved; amendment V1) | Inner-edge line                                      |
| `--minnow-drawer-focus-ring-color` | `--minnow-focus-ring-color`                                   | Close button and body rings                          |
| `--minnow-drawer-motion-duration`  | `--minnow-motion-duration-medium`                             | Slide and backdrop fade                              |

Parts for `::part()`: `dialog`, `header`, `heading`, `close-button`, `body`, `footer`. Host
selectors: `:host([open])`, `:host([placement='…'])`, `:host([no-close-button])`,
`:host([light-dismiss])`. No custom states.

## 8. Open items for the reviewer

1. **Inner-edge line by default (approved 2026-12-07; spec amendment V1).** In the
   dark theme the backdrop is the page's own colour (`#141716` at 65% over `#141716`), so the
   panel is 1.00:1 against it and the black shadow barely shows: the drawer has no visible edge.
   Recommendation: `--minnow-drawer-border-color` falls back to `--minnow-color-border`, a 1px line
   on the inner edge in both themes (4.15:1 against the dimmed page in dark; in light it is
   1.35:1 there but the panel itself is 2.56:1, and the line reads as a crisp edge). No new token.
   Alternative: keep it transparent and set it only in the dark theme, which needs a theme-aware
   semantic token; or leave the edge to the shadow.
2. **`top` / `bottom` height (approved 2026-12-07; spec amendment V2).** Recommendation: they
   size to their content, capped at `--minnow-drawer-size` and the viewport minus 32px, where
   `start` / `end` always run the full height (a short share sheet shouldn't fill a third of the
   screen with empty space). The body scrolls past the cap. Alternative: always exactly the size
   token.
3. Follow-up, outside Drawer: Dialog has the same dark-theme edge (its panel is also `surface` on
   a backdrop of the same colour; only its shadow and radius show). If item 1 is approved, offer
   the same fallback to `--minnow-dialog-border-color` in a Dialog amendment (item 1 approved;
   still to offer).
4. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in the
   other visual specs).
