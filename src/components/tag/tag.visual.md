# `minnow-tag` visual specification

**Status:** Approved 2026-12-06 (Stage 2b done), before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Tag – spec mockup" (rows 00 local components, 01 layouts and tones, 02 states, 03 theme and
forced colors, 04 anatomy, right-to-left, and zoom, then a Summary).
**Inputs:** the approved API in `tag.spec.md` (decisions A–I, approved 2026-12-06) and
`src/tokens/tokens.css` (values resolved in headless Chromium through Playwright on 2026-12-06,
`[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees; script: the session
scratchpad, `tag-tokens.mjs`).
**Approval:** Kelsey Jackson, 2026-12-06, in chat: "Approve 1–3" (open items 1–3, each the
recommended option; recorded in `tag.spec.md` as amendments V1–V3). Open item 4 stays a
follow-up.

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                                                                                                                                                        | Why                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                                                                                                                                                                   | `docs/decisions.md`                                 |
| 2   | Font: the page's own (components inherit it). The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                                                                                                                                                                                            | CLAUDE.md section 4                                 |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. The tag has no layout of its own to change between them; the group wraps.                                                                                                                                                                                                                                                                   | CLAUDE.md section 2                                 |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (surface and surface-raised swapped, selected-bg, radius-box, type sizes; recorded in `file-upload.visual.md`). Layers are bound to Loft variables only where values match.                                                                                                                                                 | `docs/decisions.md`                                 |
| 5   | The spec's "**verify**" border-width token exists: `--minnow-border-width` (1px). No amendment needed.                                                                                                                                                                                                                                                                                                            | `tokens.css` line 336                               |
| 6   | **Remove button hover and active: the button fills with the tag's text colour and the × takes the tag's background** (an inverted circle), in every tone. The spec's `--minnow-color-surface-hover` is 1.06–1.13:1 against the tag backgrounds, so the hover is almost invisible. **New, needs approval** (open item 1).                                                                                          | Computed contrast, section 6.1                      |
| 7   | **The neutral tag's edge is `--minnow-color-border`, not `--minnow-color-border-subtle`.** The subtle border is 1.37:1 (light) / 1.40:1 (dark) on the page, so a neutral tag on a white page has almost no shape, while every tone's border is 5:1 or more. **New, needs approval** (open item 2).                                                                                                                | Computed contrast, section 6.1                      |
| 8   | The × is the house icon style: 16×16 viewBox, 1.5 stroke, round caps, `currentColor`, `aria-hidden`, drawn at `--minnow-size-icon-inline` (0.875em, 12.25px with 14px text) inside the 24×24 button.                                                                                                                                                                                                              | `src/internal/field.ts` icon style                  |
| 9   | Pressed (active) looks the same as hover; there is no separate pressed token.                                                                                                                                                                                                                                                                                                                                     | A 24px button needs no third state to be understood |
| 10  | The Figma page draws colours from `tokens.css`; layers are bound to Loft variables only where both modes match (surface-hover, border, border-subtle, focus-ring, danger-\*, info-bg/fg, success-bg, warning-bg/fg). Loft's tone borders, success-fg, disabled colours, dark text, and surfaces drift and are not bound. The right-to-left example uses Noto Sans Arabic (SF Arabic isn't available in the file). | `docs/decisions.md`; follow-up open item 4          |
| 11  | The earlier "Tag – structure explorations" page (Figma) proposed a 44×44 Remove target and focus going to an "Add skill" button after the last removal. The approved spec supersedes both: a 24×24 target (WCAG 2.5.8) and focus on the group (decision E).                                                                                                                                                       | `tag.spec.md`                                       |

## 1. Component overview

|                |                                                                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A short label for a value, optionally with a "Remove" button; tags sit in a named, wrapping list                                                            |
| Primary users  | Shoppers and editors reviewing applied filters or keywords, including keyboard users (one Tab stop per Remove button), screen reader users, and touch users |
| Where it lives | Above search results (applied filters), on records (keywords, categories), beside a field that chose recipients                                             |
| Not            | A way to add values (Combobox), a toggle or filter chip (Button `aria-pressed`, Checkbox), a link, or a count / status label (Badge)                        |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

| Role                | Token                                                 | Light                             | Dark                              | Used for                                            |
| ------------------- | ----------------------------------------------------- | --------------------------------- | --------------------------------- | --------------------------------------------------- |
| Neutral (default)   | `--minnow-color-surface-raised` / `-text` / `-border` | `#f3f4f4` / `#18201c` / `#848b8e` | `#1d2120` / `#e9ebeb` / `#737b78` | Background / text and × / edge (edge: assumption 7) |
| Info                | `--minnow-color-info-bg` / `-fg` / `-border`          | `#ecf2fa` / `#1f4a85` / `#2a5ea8` | `#18253a` / `#b5ccf0` / `#8fb2e8` | `variant="info"`                                    |
| Success             | `--minnow-color-success-bg` / `-fg` / `-border`       | `#e8f6ef` / `#055a41` / `#047857` | `#12291f` / `#9eddbf` / `#4cc79a` | `variant="success"`                                 |
| Warning             | `--minnow-color-warning-bg` / `-fg` / `-border`       | `#fdf4e3` / `#714700` / `#966000` | `#2e2411` / `#f0cb7a` / `#e5b550` | `variant="warning"`                                 |
| Error (danger)      | `--minnow-color-danger-bg` / `-fg` / `-border`        | `#fcefee` / `#a8281f` / `#c93a31` | `#3a1b19` / `#ff958d` / `#ee6b62` | `variant="danger"`                                  |
| Disabled            | `--minnow-color-disabled-bg` / `-fg`                  | `#e9ebeb` / `#5f6764`             | `#1d2120` / `#848b8e`             | `disabled`, any tone (the tone is dropped)          |
| Focus               | `--minnow-focus-ring-color`                           | `#047857`                         | `#4cc79a`                         | Ring around the remove button                       |
| Page (context only) | `--minnow-color-surface`                              | `#ffffff`                         | `#141716`                         | Behind the group                                    |
| Primary, accent     | —                                                     | —                                 | —                                 | Not used                                            |

### 2.2 Typography

| Role     | Used for | Token prefix               | Size            | Weight | Line height   | Letter spacing |
| -------- | -------- | -------------------------- | --------------- | ------ | ------------- | -------------- |
| Label sm | Tag text | `--minnow-type-label-sm-*` | 0.875rem (14px) | 500    | 1.25 (17.5px) | 0              |

The tag sets its own line height from the role, so a page's body line height (1.65 on the docs
site) doesn't make it taller than 24px (CLAUDE.md section 5, "Button (sizes)").

### 2.3 Spacing

| Token              | Value | Where                                                                                      |
| ------------------ | ----- | ------------------------------------------------------------------------------------------ |
| `--minnow-space-2` | 8px   | Tag inline padding (start, and end when not removable); gap between tags, both axes        |
| `--minnow-space-1` | 4px   | Gap between `start` icon, text, and remove button                                          |
| —                  | 0     | Inline-end padding when removable: the 24px button's own circle is the end of the tag      |
| —                  | 0     | Block padding: `min-block-size` 24px centres one line (17.5px); wrapped lines grow the tag |

### 2.4 Radius, borders, shadows, elevation

| Item          | Token                      | Value  | Where                      |
| ------------- | -------------------------- | ------ | -------------------------- |
| Tag radius    | `--minnow-radius-full`     | 9999px | Tag (`base`)               |
| Button radius | `--minnow-radius-full`     | 9999px | Remove button (a circle)   |
| Border        | `--minnow-border-width`    | 1px    | Tag edge                   |
| Height        | `--minnow-size-control-xs` | 24px   | Tag minimum, remove button |

Elevation: none. A tag is flat content, not a raised control; no shadow (also avoids the
forced-colors shadow defect, CLAUDE.md section 5).

### 2.5 Iconography

| Icon   | Where                     | Size                        | Colour                                                        |
| ------ | ------------------------- | --------------------------- | ------------------------------------------------------------- |
| ×      | `remove-icon` in `remove` | 0.875em (12.25px) in 24×24  | `--minnow-tag-remove-color` → tag text; hover: tag background |
| Author | `start` slot              | Author's (docs use 0.875em) | `currentColor` (tag text)                                     |

The × is two 1.5-stroke diagonals from (4.5, 4.5) to (11.5, 11.5) in a 16×16 viewBox. It doesn't
mirror in right-to-left.

## 3. Component states

| State                 | Tag (`base`)                                                                  | Remove button (`remove`)                                               | Notes                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Default               | Tone background, text, 1px edge                                               | Transparent circle, × in tag text colour                               | Fixed tags (no `removable`) have no button and 8px end padding                                                 |
| Hover                 | Unchanged                                                                     | Circle filled with tag text colour; × in tag background (assumption 6) | Pointer only; the tag itself has no hover (it does nothing)                                                    |
| Focus (focus-visible) | Unchanged                                                                     | 2px ring, 2px offset, `--minnow-focus-ring-color`, round               | The ring reaches 4px past the tag's edge, onto the page                                                        |
| Active (pressed)      | Unchanged                                                                     | As hover (assumption 9)                                                |                                                                                                                |
| Disabled              | Disabled background and text; tone dropped; edge `--minnow-color-disabled-fg` | × in disabled text colour; no hover; out of the Tab order (native)     | Not shown by colour alone: the button is gone from Tab and has no hover; text stays 4.7:1                      |
| Loading               | None of its own                                                               | —                                                                      | A page confirming removal with a server leaves the tag as is                                                   |
| Error                 | None of its own                                                               | —                                                                      | `variant="danger"` is a tone, not a validity state                                                             |
| In a group            | No visual change (`:state(in-group)` is a hook for authors)                   | —                                                                      |                                                                                                                |
| After removal         | Gone (the page removed it); the next tag's button shows the focus ring        | —                                                                      | The group's status region is visually hidden                                                                   |
| Last tag removed      | —                                                                             | —                                                                      | The group takes focus: its own ring around the whole row (Focus rules, spec decision E); drawn in Figma row 05 |

Motion: the remove button's background and × colour ease over `--minnow-motion-duration-short`
(120ms) with `--minnow-motion-easing`; reduced motion zeroes the duration. Nothing else moves.

The group's ring when it takes focus (last tag removed) uses the same focus ring tokens on the
group's `base`, with `--minnow-radius-box`. **New, needs approval** (open item 3): the spec gives
the group a temporary `tabindex` but draws no ring for it.

## 4. Layout and variants

### 4.1 Breakpoints

| Context | Width      | Layout                                                                                              |
| ------- | ---------- | --------------------------------------------------------------------------------------------------- |
| Desktop | ≥ 1024px   | One or two rows of tags; 8px gaps                                                                   |
| Tablet  | 768–1023px | As desktop; more wrapping                                                                           |
| Mobile  | 320–767px  | Tags wrap; a tag longer than the row wraps its own text, growing taller, button at the block centre |

No breakpoints or container queries: the group is `display: flex; flex-wrap: wrap`, and the tag's
`max-inline-size: 100%` lets its text wrap.

### 4.2 Variants

| Variant                           | What changes                                                                                                                   | How                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Neutral                           | Default colours                                                                                                                | No `variant`                                              |
| Info / Success / Warning / Danger | Background, text, edge                                                                                                         | `variant`; token-only `:host([variant='…'])` blocks       |
| Fixed                             | No remove button; 8px inline-end padding                                                                                       | No `removable`                                            |
| With icon                         | `start` area before the text                                                                                                   | `start` slot                                              |
| Light / dark                      | Token values                                                                                                                   | `data-minnow-theme`, `prefers-color-scheme`               |
| Density                           | Padding, gap, height (never below 24px)                                                                                        | Component tokens; no `size` attribute                     |
| Right-to-left                     | Remove button at the inline end (left); × not mirrored                                                                         | Logical properties                                        |
| Forced colors                     | `Canvas` / `CanvasText` tag with a `CanvasText` edge; × `ButtonText`; hover `Highlight` / `HighlightText`; disabled `GrayText` | `@media (forced-colors: active)` after the variant blocks |
| 200% zoom                         | Everything doubles; the group wraps                                                                                            | rem-based tokens                                          |

## 5. Wireframe

```text
Removable tag (24px tall), inline start → end
╭──────────────────────────────╮
│ 8 [start] 4  Size: M  4 ( × )│   ( × ) = part="remove", 24×24 circle, × 12.25px
╰──────────────────────────────╯
  part="base"   part="label"

Fixed tag
╭────────────────╮
│ 8  Keyword  8  │
╰────────────────╯

Group (part="base" of minnow-tag-group), wrapping, 8px gaps
╭─────────────╮ ╭──────────────────╮ ╭──────────────╮
│ Red     (×) │ │ Size: M      (×) │ │ In stock (×) │
╰─────────────╯ ╰──────────────────╯ ╰──────────────╯
╭───────────────────────╮ ╭──────────╮
│ Under $50         (×) │ │ Sale     │   ← fixed tag
╰───────────────────────╯ ╰──────────╯

Focus on a remove button (ring 2px, offset 2px)
╭────────────────╮
│ Size: M   ◜(×)◝│
╰────────────────╯
             ring extends 4px past the tag edge

Narrow (320px): a long tag wraps its text
╭──────────────────────────╮
│ Category: Garden tools   │
│ and outdoor equipment (×)│
╰──────────────────────────╯
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                            | Light                            | Dark                             | Needs                                     |
| --------------------------------------------------------------- | -------------------------------- | -------------------------------- | ----------------------------------------- |
| Text on tag — neutral                                           | 15.10:1                          | 13.60:1                          | 4.5:1                                     |
| Text on tag — info / success / warning / danger                 | 7.85 / 7.41 / 7.38 / 6.26        | 9.42 / 9.94 / 9.83 / 7.36        | 4.5:1                                     |
| × on tag (same colours as the text)                             | as above                         | as above                         | 3:1 (graphic)                             |
| × on hover circle (tag background on tag text, assumption 6)    | as text: ≥ 6.26                  | as text: ≥ 7.36                  | 3:1                                       |
| Hover circle against tag (tag text on tag background)           | ≥ 6.26                           | ≥ 7.36                           | perceptible                               |
| Hover circle `surface-hover` against tag (spec as drafted)      | 1.06–1.10                        | 1.06–1.13                        | perceptible: fails, hence assumption 6    |
| Focus ring on tag — neutral / info / success / warning / danger | 4.98 / 4.87 / 4.93 / 5.02 / 4.89 | 7.70 / 7.29 / 7.30 / 7.22 / 7.36 | 3:1                                       |
| Focus ring on page `surface`                                    | 5.48                             | 8.54                             | 3:1                                       |
| Neutral edge `border` on page (assumption 7)                    | 3.46                             | 4.15                             | not required (no control boundary); shape |
| Neutral edge `border-subtle` on page (spec as drafted)          | 1.37                             | 1.40                             | —                                         |
| Tone edges on page — info / success / warning / danger          | 6.43 / 5.48 / 5.29 / 5.08        | 8.34 / 8.54 / 9.50 / 5.94        | not required                              |
| Disabled text on disabled background                            | 4.86                             | 4.70                             | exempt (inactive)                         |

The tag's edge isn't a control boundary (the tag does nothing); the remove button is identified by
its × (≥ 6.26:1), so WCAG 1.4.11 is met with either neutral edge. Assumption 7 is about the tag
having a visible shape, not about a requirement.

### 6.2 Focus indicator

- `outline: 2px solid var(--minnow-focus-ring-color)`, `outline-offset: 2px`, on the remove
  button, through `--minnow-tag-focus-ring-*` falling back to `--minnow-focus-ring-*` (Button's
  rule). Round, following the button's radius.
- 3:1 or more against every tag background and the page, light and dark (6.1).
- Forced colors: the outline colour is forced to the system colour by the browser; the ring
  still shows.
- The group's ring when it takes focus: the same tokens on its `base` (open item 3).

### 6.3 Targets

| Target                         | Size                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------ |
| Remove button                  | 24×24 (`--minnow-tag-remove-size`, never below `--minnow-size-control-xs`)     |
| Spacing between remove buttons | ≥ 8px (tag gap) inline and block; adjacent buttons never overlap a 24px circle |

### 6.4 Also

- Forced colors: section 4.2; no shadows; disabled `GrayText`; tones collapse to `CanvasText`,
  so the docs say a tone's meaning must be in the text or a `start` icon (WCAG 1.4.1).
- Reduced motion: only the 120ms hover ease, zeroed.
- Right-to-left: logical properties; × not mirrored.
- Reflow: wraps at 320px; long text wraps inside the tag.
- Text spacing (WCAG 1.4.12): `min-block-size`, not a fixed height, so extra line height grows
  the tag instead of clipping it.

## 7. Theming hooks

| Custom property                                                              | Fallback                                                       | Controls                             |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------ |
| `--minnow-tag-bg`                                                            | `--minnow-color-surface-raised`; tones `-<tone>-bg`            | Background                           |
| `--minnow-tag-fg`                                                            | `--minnow-color-text`; tones `-<tone>-fg`                      | Text, ×                              |
| `--minnow-tag-border-color`                                                  | `--minnow-color-border` (assumption 7); tones `-<tone>-border` | Edge                                 |
| `--minnow-tag-border-width`                                                  | `--minnow-border-width`                                        | Edge                                 |
| `--minnow-tag-radius`                                                        | `--minnow-radius-full`                                         | Shape                                |
| `--minnow-tag-min-block-size`                                                | `--minnow-size-control-xs`                                     | Height                               |
| `--minnow-tag-padding-inline`                                                | `--minnow-space-2`                                             | Inline padding                       |
| `--minnow-tag-gap`                                                           | `--minnow-space-1`                                             | Inner gap                            |
| `--minnow-tag-font-size` (`-line-height`, `-font-weight`, `-letter-spacing`) | `--minnow-type-label-sm-*`                                     | Text                                 |
| `--minnow-tag-remove-color`                                                  | `--minnow-tag-fg`                                              | ×                                    |
| `--minnow-tag-remove-bg-hover`                                               | `--minnow-tag-fg` (assumption 6; was `surface-hover`)          | Hover / active circle                |
| `--minnow-tag-remove-color-hover` (new)                                      | `--minnow-tag-bg`                                              | × on hover / active                  |
| `--minnow-tag-remove-radius`                                                 | `--minnow-radius-full`                                         | Button shape                         |
| `--minnow-tag-remove-size`                                                   | `--minnow-size-control-xs`                                     | Button target                        |
| `--minnow-tag-disabled-bg` / `-fg`                                           | `--minnow-color-disabled-bg` / `-fg`                           | Disabled                             |
| `--minnow-tag-group-gap`                                                     | `--minnow-space-2`                                             | Between tags                         |
| `--minnow-tag-group-radius` (new)                                            | `--minnow-radius-box`                                          | Group focus ring shape (open item 3) |

Parts for `::part()`: tag `base`, `start`, `label`, `remove`, `remove-icon`; group `base`.
States for `:state()`: tag `in-group`.

## 8. Open items for the reviewer

1. **Remove button hover (amends the spec's tokens).** Fill the circle with the tag's text colour
   and draw the × in the tag's background: `--minnow-tag-remove-bg-hover` falls back to
   `--minnow-tag-fg` instead of `--minnow-color-surface-hover`, and a new
   `--minnow-tag-remove-color-hover` falls back to `--minnow-tag-bg`. The drafted hover was
   1.06–1.13:1 against the tag. Recommendation: adopt. Alternative: keep `surface-hover` and add a
   heavier × stroke on hover (still hard to see on tones).
2. **Neutral edge (amends a fallback).** `--minnow-tag-border-color` falls back to
   `--minnow-color-border` (3.46:1 / 4.15:1) instead of `-border-subtle` (1.37:1 / 1.40:1), so a
   neutral tag has a shape on the page and matches the tones' visible edges. Recommendation: adopt.
   Alternative: keep the subtle edge, for quieter neutral tags that read as text more than shapes.
3. **The group's focus ring (amends the spec).** When the last tag is removed and the group takes
   focus (decision E), draw the focus ring around the group's `base` with `--minnow-radius-box`,
   through a new `--minnow-tag-group-radius`. An empty group's `base` keeps
   `--minnow-tag-min-block-size` (24px) so the ring has a shape, not a line. Recommendation: adopt, as a focus target must show
   focus (WCAG 2.4.7). Alternative: no ring (the group is empty and focused only for a moment),
   which leaves sighted keyboard users with no indicator.
4. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in
   `file-upload.visual.md` and `random-content.visual.md`).

## 9. Built styles: differences (Stage 6, 2026-12-06)

The built styles match this spec, except (details in `tag.spec.md`, Stage 6 results):

1. Tag corners are half the minimum height (12px) instead of `--minnow-radius-full`: the same pill
   on one line, a rounded box when the text wraps, so wrapped text doesn't run into round ends.
2. The label has 2px of block padding (`calc(var(--minnow-space-1) / 2)`), so wrapped lines don't
   touch the edge; one line still fits in 24px.
3. The remove circle is pulled over the tag's 1px edge, so a removable tag stays 24px tall.

The Figma mockup draws single-line tags only, so it needn't change.
