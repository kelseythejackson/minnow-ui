# `minnow-command-palette` visual specification

**Status:** Draft 2026-12-08, before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Command Palette – spec mockup" (rows 00 local components, 01 states, 02 item states, 03 theme and
forced colors, 04 narrow and right-to-left, 05 anatomy, then a Summary). Page node `401:2` in file
`3k4cr3KEEKRXvJGkdKIYk5`. The forced-colors and right-to-left drawings are detached, recolored or
mirrored copies (illustrative system colors; Arabic strings in Noto Sans Arabic). The earlier
"Command Palette – structure explorations" page is superseded by the approved spec.
**Inputs:** the approved API in `command-palette.spec.md` (decisions A–N, approved 2026-12-08),
Combobox's and Dialog's built styles (`combobox.styles.ts`, `dialog.styles.ts`, which the palette
reuses), and `src/tokens/tokens.css` (values resolved in headless Chromium through Playwright on
2026-12-08, `[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees; script in the
session scratchpad, `palette-tokens.mjs`, not in the repository).
**Approval:** Kelsey Jackson, 2026-12-08, in chat: "Approve 1–3" (open items 1–3 as recommended;
recorded in `command-palette.spec.md` as amendments V1–V3). Item 5 applied; items 4 and 6 are follow-ups.

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                            | Why                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | Brand colors are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                                        | `docs/decisions.md`                                           |
| 2   | Font: the page's own. The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                                                                                        | CLAUDE.md section 4                                           |
| 3   | Target devices: desktop and tablet with a keyboard (the main use), phones with touch (opened from a visible button). One layout; only the width changes.                                                                                                                              | Spec use cases; CLAUDE.md section 2                           |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (recorded in `file-upload.visual.md`, `tag.visual.md`, `drawer.visual.md`). No layers on the mockup page are bound to Loft variables.                                                           | `docs/decisions.md`                                           |
| 5   | The field is Combobox's field (the shared text field: 1px `border` edge, `radius-control`, 40px tall, 16px text) without the Open button; the list items are Combobox's options (padding, active background and bar, hover outline, group headings) with the item slots added.        | Spec decisions B, C; "Tokens" (fallbacks to Input / Combobox) |
| 6   | The field always has focus while the palette is open, so its focus ring is always drawn. It isn't hidden: the caret alone isn't a reliable focus indicator (WCAG 2.4.7).                                                                                                              | CLAUDE.md 3.5                                                 |
| 7   | Inside the box: 12px (`--minnow-space-3`) padding around the field, the list, and the footer; the list is separated from the field by the padding only, and the footer by a 1px `border-subtle` line. **New, needs approval** as a token: see open item 2.                            | Keeps the field's ring clear of the box edge                  |
| 8   | Items: the `start` icon (16px), then the name with its description under it, then the `end` shortcut at the inline end, vertically centered. The mockup draws `<kbd>` hints as authors would style them (a `border-subtle` box, 14px subtle text); the palette doesn't style `<kbd>`. | Spec item slots; authors own slotted markup                   |
| 9   | Loading line: 3px (`--minnow-indicator-width`), `action-bg`, the width of the list, sliding over `--minnow-motion-duration-loop` (1.5s); under reduced motion it pulses in opacity instead (Progress's rule).                                                                         | Spec decision H; `progress.visual.md` rule                    |
| 10  | The examples: an app's "Commands" palette (groups Files and View, icons, descriptions, shortcuts, one disabled item), a "go to page" palette with server results (loading), and no matches.                                                                                           | Spec use cases                                                |

## 1. Component overview

|                |                                                                                                                                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A modal search field over a filtered list of commands; Enter or a click runs the highlighted one                                                                                                                                   |
| Primary users  | Keyboard users (opened by the page's shortcut, typing, arrows, Enter, Escape), screen reader users (a named modal dialog with a combobox and a results status), pointer and touch users (a visible button opens it; click an item) |
| Where it lives | Anywhere in the DOM; drawn in the top layer over a dimmed page, centered on the inline axis, a fixed distance from the top                                                                                                         |
| Not            | A form field (`minnow-combobox`, `minnow-select`), a menu from a button (`minnow-menu-button`), a site search that submits (`minnow-input type="search"`)                                                                          |

## 2. Visual style guide

### 2.1 Color (semantic tokens, light / dark)

| Role                            | Token                                | Light                 | Dark                  | Used for                                                                       |
| ------------------------------- | ------------------------------------ | --------------------- | --------------------- | ------------------------------------------------------------------------------ |
| Neutral surface                 | `--minnow-color-surface`             | `#ffffff`             | `#141716`             | Box (`dialog`), field background                                               |
| Neutral text                    | `--minnow-color-text`                | `#18201c`             | `#e9ebeb`             | Typed text, item names, icons                                                  |
| Secondary text                  | `--minnow-color-text-subtle`         | `#535c58`             | `#a3aca8`             | Placeholder, descriptions, shortcut hints, group headings, empty state, footer |
| Neutral edge                    | `--minnow-color-border`              | `#848b8e`             | `#737b78`             | Field edge, box edge (amendment V1), hover outline on items                    |
| Subtle edge                     | `--minnow-color-border-subtle`       | `#daddde`             | `#2e3331`             | Footer divider; `<kbd>` boxes in the mockup                                    |
| Selected (active item)          | `--minnow-color-selected-bg` / `-fg` | `#e3f3ec` / `#055a41` | `#173328` / `#9eddbf` | Active item background and name                                                |
| Primary (action)                | `--minnow-color-action-bg`           | `#047857`             | `#4cc79a`             | Active item's bar; loading line                                                |
| Focus                           | `--minnow-focus-ring-color`          | `#047857`             | `#4cc79a`             | Field ring                                                                     |
| Disabled                        | `--minnow-color-disabled-fg`         | `#5f6764`             | `#848b8e`             | Disabled items (with `cursor: default`, never active)                          |
| Backdrop                        | `--minnow-color-backdrop`            | `#141716` at 40%      | `#141716` at 65%      | `::backdrop`; over a `surface` page it reads `#a1a2a2` light, `#141716` dark   |
| Accent, success, warning, error | —                                    | —                     | —                     | Not used (no tones, no `variant`)                                              |

### 2.2 Typography

| Role       | Used for                          | Token prefix                                                              | Size            | Weight | Line height   | Letter spacing |
| ---------- | --------------------------------- | ------------------------------------------------------------------------- | --------------- | ------ | ------------- | -------------- |
| Field      | Typed text, placeholder           | Input's field (`--minnow-font-size-md`)                                   | 1rem (16px)     | 400    | inherited     | inherited      |
| Inherited  | Item names                        | — (page font)                                                             | 1rem in mockup  | 400    | 1.5 in mockup | 0              |
| Body small | Descriptions, empty state, footer | `--minnow-command-palette-item-description-*` → `--minnow-type-body-sm-*` | 0.875rem (14px) | 400    | 1.5 (21px)    | 0              |
| Label      | Group headings                    | Combobox's (`--minnow-font-size-sm`, `--minnow-font-weight-strong`)       | 0.875rem (14px) | 600    | inherited     | 0              |

Field text never goes below 1rem (iOS zoom; CLAUDE.md 4).

### 2.3 Spacing

| Token              | Value | Where                                                                                        |
| ------------------ | ----- | -------------------------------------------------------------------------------------------- |
| `--minnow-space-1` | 4px   | Field block padding (as Combobox); gap between a name and its description is 0 (line height) |
| `--minnow-space-2` | 8px   | Item block padding; footer block padding                                                     |
| `--minnow-space-3` | 12px  | Box padding (assumption 7); item inline padding; gap between `start`, text, and `end`        |
| `--minnow-space-6` | 24px  | Empty state's block padding                                                                  |
| `--minnow-space-8` | 32px  | Box offset from the viewport's block start (`--minnow-command-palette-offset-block-start`)   |
| `--minnow-space-4` | 16px  | Minimum margin to the viewport's inline edges (Dialog's rule)                                |

### 2.4 Radius, borders, shadows, elevation

| Item          | Token                                                                                  | Value                                                                                | Where                       |
| ------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------- |
| Box corners   | `--minnow-command-palette-radius` → `--minnow-dialog-radius` → `--minnow-radius-popup` | 12px                                                                                 | `dialog`                    |
| Box edge      | `--minnow-command-palette-border-color` (amendment V1)                                 | 1px, `border`                                                                        | `dialog`                    |
| Field corners | Input's → `--minnow-radius-control`                                                    | 10px                                                                                 | `field`                     |
| Field edge    | Input's → `--minnow-border-width`, `--minnow-color-border`                             | 1px                                                                                  | `field`                     |
| Item corners  | Combobox's (`--_radius`, the field's)                                                  | 10px                                                                                 | Active and hovered items    |
| Footer line   | `--minnow-border-width`, `--minnow-color-border-subtle`                                | 1px                                                                                  | `footer`'s block-start edge |
| Shadow        | `--minnow-command-palette-shadow` → Dialog's → `--minnow-shadow-raised`                | light `0 1px 2px / 8%, 0 10px 28px / 16%`; dark `0 1px 2px / 40%, 0 10px 28px / 60%` | `dialog`                    |
| Width         | `--minnow-command-palette-inline-size` → `--minnow-size-dialog`                        | 512px; never more than the viewport minus 32px                                       | `dialog`                    |
| List height   | `--minnow-command-palette-listbox-max-block-size` → `--minnow-popup-max-block-size`    | 320px, then it scrolls                                                               | `listbox`                   |

Elevation: raised, Minnow's highest (as Dialog). Only the box's bottom edge moves as results
change (the top is fixed, spec "dialog height jumping").

### 2.5 Iconography

| Icon                  | Where              | Size                            | Color                                          |
| --------------------- | ------------------ | ------------------------------- | ---------------------------------------------- |
| Search (author's)     | Field `start` slot | 16×16 (`--minnow-control-size`) | `currentColor` (subtle in the mockup)          |
| Item icons (author's) | Item `start` slot  | 16×16                           | `currentColor` (text; selected-fg when active) |

The palette draws no icon of its own (no Open button, no close button: decision E). Minnow's icon
set has no search icon; see open item 4.

## 3. Component states

| State                 | Box (`dialog`)                     | Field                                    | Items                                                                                                | Notes                                           |
| --------------------- | ---------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Closed (default)      | Not drawn                          | —                                        | —                                                                                                    | `open` absent                                   |
| Open, empty field     | Surface, edge, raised, page dimmed | Placeholder "Search commands…", ring     | Every item, groups with headings; first enabled item active                                          | Decision I: the query is cleared on open        |
| Typing (filtered)     | Shrinks or grows from the bottom   | Typed text, ring                         | Matches only; groups with no match hidden; first match active                                        |                                                 |
| Active item           | —                                  | —                                        | `selected-bg`, `selected-fg` name, 3px `action-bg` bar at the inline start; description stays subtle | Not color alone: the bar                        |
| Hover (item)          | —                                  | —                                        | 1px `border` outline, inset; active item doesn't move                                                | `@media (hover: hover)`                         |
| Focus (focus-visible) | —                                  | 2px ring, 2px offset, `focus-ring-color` | Items never take focus                                                                               | Always drawn while open (assumption 6)          |
| Active (pressed)      | —                                  | —                                        | As hover; the palette closes on release (click)                                                      |                                                 |
| Disabled item         | —                                  | —                                        | `disabled-fg` name, icon, and hint; skipped by arrows                                                | Also through a disabled group                   |
| Loading               | —                                  | —                                        | Loading line under the field; current items stay as they are                                         | `loading`; `aria-busy` on the list              |
| No results            | —                                  | —                                        | `empty` slot: "No results", centered, subtle, 24px block padding                                     | Not while `loading`                             |
| Error                 | None of its own                    | —                                        | —                                                                                                    | A page shows a failed fetch in the `empty` slot |
| Scrolling list        | Field and footer stay              | —                                        | List scrolls; the active item is scrolled into view                                                  | List isn't a Tab stop (spec risk)               |
| With / without footer | Footer under the list / none       | —                                        | —                                                                                                    | `footer` slot                                   |
| With label shown      | —                                  | `show-label`: the label above the field  | —                                                                                                    | Hidden by default                               |

Motion: opening and closing are instant (Dialog). The loading line slides across over
`--minnow-command-palette-motion-duration` → `--minnow-motion-duration-loop` (1.5s, linear,
looping); under `prefers-reduced-motion: reduce` it stays still and fades in opacity instead.
Items don't animate when filtered. The field's edge eases over `--minnow-motion-duration-short`
(120ms), 0s under reduced motion (the shared text field).

## 4. Layout and variants

### 4.1 Breakpoints

No breakpoints of its own: width `min(100% − 32px, 32rem)`, as Dialog.

| Context | Width      | Layout                                                                                                                                                                                     |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Desktop | ≥ 1024px   | 512px box, 32px from the top, centered on the inline axis                                                                                                                                  |
| Tablet  | 640–1023px | As desktop                                                                                                                                                                                 |
| Mobile  | < 640px    | As desktop down to a 544px viewport; below that the box is the viewport minus 32px (288px at 320px). Long names and descriptions wrap; the `end` hint stays vertically centered on the row |

On a phone the on-screen keyboard takes the lower half; the list's cap (320px) and the box's
`100dvh − 48px` cap keep the field in view, and the list scrolls.

### 4.2 Variants

| Variant       | What changes                                                                                                                                                        | How                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Light / dark  | Token values                                                                                                                                                        | `data-minnow-theme`, `prefers-color-scheme`            |
| Density       | Item padding, box padding                                                                                                                                           | `--minnow-command-palette-item-padding-*`, open item 2 |
| Right-to-left | Icons at the inline start (right), hints at the inline end (left), the active bar on the right; author's `<kbd>` keeps its own direction                            | Logical properties                                     |
| Forced colors | `Canvas` box with a `CanvasText` edge; active item `Highlight` / `HighlightText` (bar `HighlightText`, `forced-color-adjust: none`); no shadow; disabled `GrayText` | `@media (forced-colors: active)`                       |
| 200% zoom     | 1024px box at 200%, then the 32px rule; list cap doubles                                                                                                            | rem-based tokens                                       |
| `variant`     | None                                                                                                                                                                | —                                                      |

## 5. Wireframe

```text
Desktop 1280×800, light, open with "Commands" palette, empty field (decision I)
┌──────────────────────────────────────────────────────────────────────────────────┐
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ 32 ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░╭──────────────────────────────────────────────╮░░░░░░░░░░░░░░░░░│ part="dialog", 512px
│░░░░░░░░░░░░░░░░│ 12 ┌─────────────────────────────────────┐ 12 │░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░│    │ ⌕  Search commands…|                │    │░░░░░░░░░░░░░░░░░│ field (start, input), ring
│░░░░░░░░░░░░░░░░│    └─────────────────────────────────────┘    │░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░│ 12                                            │░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░│    Files                                      │░░░░░░░░░░░░░░░░░│ group label
│░░░░░░░░░░░░░░░░│   ▌▣  Open file                   [Ctrl][O]   │░░░░░░░░░░░░░░░░░│ active item: bar + tint
│░░░░░░░░░░░░░░░░│   ▌   Choose a file from your computer        │░░░░░░░░░░░░░░░░░│   description (subtle)
│░░░░░░░░░░░░░░░░│    ▣  Save                        [Ctrl][S]   │░░░░░░░░░░░░░░░░░│ item
│░░░░░░░░░░░░░░░░│    ▣  Save as…                                │░░░░░░░░░░░░░░░░░│ disabled item (dim)
│░░░░░░░░░░░░░░░░│    View                                       │░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░│    ▣  Switch theme                            │░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░│    ▣  Zoom in                     [Ctrl][+]   │░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░├───────────────────────────────────────────────┤░░░░░░░░░░░░░░░░░│ footer line (border-subtle)
│░░░░░░░░░░░░░░░░│    ↑↓ to move   Enter to run   Esc to close   │░░░░░░░░░░░░░░░░░│ footer slot (body-sm, subtle)
│░░░░░░░░░░░░░░░░╰───────────────────────────────────────────────╯░░░░░░░░░░░░░░░░░│
│░░░░░░░░░░░░░░░░░░░░░░ page, dimmed (::backdrop) ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│
└──────────────────────────────────────────────────────────────────────────────────┘

Typing "sa": groups without matches hidden; box shrinks from the bottom
╭───────────────────────────────────────────────╮
│ ┌──────────────────────────────────────────┐  │
│ │ ⌕  sa|                                    │  │
│ └──────────────────────────────────────────┘  │
│    Files                                      │
│   ▌▣  Save                        [Ctrl][S]   │
│    ▣  Save as…                                │  (disabled: matches, shown, never active)
╰───────────────────────────────────────────────╯

Loading (server results), and no results
╭───────────────────────────────────────────────╮   ╭───────────────────────────────────────────────╮
│ │ ⌕  invo|                                │   │   │ │ ⌕  xyz|                                 │   │
│ ━━━━━━━━━━━━━━━━──────────────────────────────│   │                                               │
│   ▌▣  Invoices                                │   │                 No results                    │ empty slot, 24px block padding
╰───────────────────────────────────────────────╯   ╰───────────────────────────────────────────────╯
  loading line: 3px, action-bg, slides

Narrow 320×640: 288px box, 16px margins; names and descriptions wrap
│16╭────────────────────────────╮16│
│  │ ┌────────────────────────┐ │  │
│  │ │ ⌕  Search commands…    │ │  │
│  │ └────────────────────────┘ │  │
│  │ ▌▣ Open file    [Ctrl][O]  │  │
│  │ ▌  Choose a file from your │  │
│  │ ▌  computer                │  │
│  ╰────────────────────────────╯  │

Right-to-left: icon and bar at the inline start (right), hints at the inline end (left)
╭───────────────────────────────────────────────╮
│   [Ctrl][O]                   فتح ملف  ▣▐     │
╰───────────────────────────────────────────────╯
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                                                      | Light | Dark  | Needs                                      |
| ----------------------------------------------------------------------------------------- | ----- | ----- | ------------------------------------------ |
| Item name, typed text (`text` on `surface`)                                               | 16.64 | 15.08 | 4.5:1                                      |
| Description, hint, placeholder, group heading, empty, footer (`text-subtle` on `surface`) | 6.91  | 7.75  | 4.5:1                                      |
| Active item name (`selected-fg` on `selected-bg`)                                         | 7.19  | 8.79  | 4.5:1                                      |
| Active item description (`text-subtle` on `selected-bg`)                                  | 6.02  | 5.86  | 4.5:1                                      |
| Active bar (`action-bg` on `selected-bg`)                                                 | 4.78  | 6.45  | 3:1 (marks the state; not color alone)     |
| Disabled item (`disabled-fg` on `surface`)                                                | 5.82  | 5.21  | — (exempt; still readable)                 |
| Field edge (`border` on `surface`)                                                        | 3.46  | 4.15  | 3:1 (component)                            |
| Hover outline (`border` on `surface`)                                                     | 3.46  | 4.15  | — (hover isn't required to meet it)        |
| Focus ring on `surface`                                                                   | 5.48  | 8.54  | 3:1                                        |
| Loading line (`action-bg` on `surface`)                                                   | 5.48  | 8.54  | 3:1 (graphic)                              |
| Box on dimmed page (`surface` on backdrop over `surface`)                                 | 2.56  | 1.00  | — (no requirement; shows the box's shape)  |
| Box edge on dimmed page (`border`, amendment V1)                                          | 1.36  | 4.15  | — (light: the box itself carries the edge) |
| Footer line (`border-subtle` on `surface`)                                                | 1.37  | 1.40  | — (decorative divider)                     |

### 6.2 Focus indicator

- Field: the shared text field's ring, `outline: 2px solid` from `--minnow-focus-ring-color`
  (through Input's and Combobox's ring tokens), 2px offset, on the `field` while the input has
  focus: always while open (assumption 6). 5.48:1 light, 8.54:1 dark on the box.
- The active item is not focus (DOM focus stays in the field); it's shown by the tint and bar.
- Slotted footer controls draw their own rings.
- Forced colors: `Highlight` ring (the browser's forced outline color).

### 6.3 Targets

| Target                   | Size                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| Item                     | Full list width × at least 40px (8 + 24 + 8) for one line; minimum 24px (`--minnow-target-size-min`) |
| Field                    | Full width × 40px (`--minnow-size-control-min`)                                                      |
| Backdrop (light dismiss) | At least 16px beside the box on each inline side; everything below it                                |

### 6.4 Also

- Forced colors: section 4.2. `box-shadow: none` set directly.
- Reduced motion: the loading line fades in place (section 3).
- Right-to-left: section 4.2 and the RTL wireframe.
- Reflow (1.4.10): at 320px the box is 288px; text wraps; only the list scrolls, vertically.
- Text spacing (1.4.12): items have no fixed height; the list scrolls.
- Focus not obscured (2.4.11): modal; the field is at the top of the box and always in view.

## 7. Theming hooks

| Custom property                                                        | Fallback                                                                    | Controls                        |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------- |
| `--minnow-command-palette-bg`, `-fg`                                   | `--minnow-dialog-bg` / `-fg` → `surface` / `text`                           | Box                             |
| `--minnow-command-palette-radius`                                      | `--minnow-dialog-radius` → `--minnow-radius-popup`                          | Box corners                     |
| `--minnow-command-palette-shadow`                                      | `--minnow-dialog-shadow` → `--minnow-shadow-raised`                         | Elevation                       |
| `--minnow-command-palette-border-color`                                | `--minnow-dialog-border-color` → **`--minnow-color-border`** (amendment V1) | Box edge                        |
| `--minnow-command-palette-backdrop`                                    | `--minnow-dialog-backdrop` → `--minnow-color-backdrop`                      | `::backdrop`                    |
| `--minnow-command-palette-inline-size`                                 | `--minnow-size-dialog`                                                      | Width                           |
| `--minnow-command-palette-offset-block-start`                          | `--minnow-space-8`                                                          | Distance from the top           |
| `--minnow-command-palette-padding` **(new, amendment V2)**             | `--minnow-space-3`                                                          | Box padding                     |
| `--minnow-command-palette-listbox-max-block-size`                      | `--minnow-popup-max-block-size`                                             | List cap                        |
| `--minnow-command-palette-field-*`                                     | `--minnow-input-*` → semantic                                               | Field                           |
| `--minnow-command-palette-item-padding-block`, `-inline`               | `--minnow-space-2` / `--minnow-space-3`                                     | Item spacing                    |
| `--minnow-command-palette-item-bg-active`, `-fg-active`                | `--minnow-color-selected-bg` / `-fg`                                        | Active item                     |
| `--minnow-command-palette-item-indicator-color`, `-width`              | `--minnow-color-action-bg` / `--minnow-indicator-width`                     | Active bar                      |
| `--minnow-command-palette-item-description-font-size`, `-line-height`  | `--minnow-type-body-sm-*`                                                   | Descriptions                    |
| `--minnow-command-palette-item-description-fg` **(new, amendment V3)** | `--minnow-color-text-subtle`                                                | Descriptions and the `end` hint |
| `--minnow-command-palette-group-label-fg`                              | `--minnow-color-text-subtle`                                                | Group headings                  |
| `--minnow-command-palette-empty-fg`                                    | `--minnow-color-text-subtle`                                                | Empty state                     |
| `--minnow-command-palette-motion-duration`                             | `--minnow-motion-duration-loop`                                             | Loading line                    |

Parts for `::part()`: `dialog`, `base`, `label`, `field`, `start`, `input`, `listbox`, `empty`,
`progress`, `footer`, `status`; item `base`, `start`, `label`, `description`, `end`; group `base`,
`label`. States: item `:state(active)`. Host selectors: `:host([open])`, `:host([loading])`,
`:host([show-label])`, item and group `:host([disabled])`.

## 8. Open items for the reviewer

1. **Box edge by default (approved 2026-12-08; spec amendment V1).** In dark, the box is 1.00:1 against the
   dimmed page, the same finding as Drawer's (amendment V1 there). Recommendation:
   `--minnow-command-palette-border-color` falls back to Dialog's, then to `--minnow-color-border`
   (not Dialog's `transparent`): 4.15:1 in dark. No new semantic token. Alternative: leave the
   edge transparent, as Dialog today.
2. **Box padding token (approved 2026-12-08; spec amendment V2).** The spec names no padding for the box; the mockup
   uses 12px (`--minnow-space-3`) around the field, list, and footer (Dialog's 24px wastes width
   around a list). Recommendation: add `--minnow-command-palette-padding` → `--minnow-space-3`.
3. **Description and hint color token (approved 2026-12-08; spec amendment V3).** The spec gives descriptions a size
   token but no color; the `end` hint shares it. Recommendation: add
   `--minnow-command-palette-item-description-fg` → `--minnow-color-text-subtle`, used by the
   `description` and `end` parts; on the active item they stay subtle (6.02:1 / 5.86:1).
4. **Search icon (follow-up, outside this component).** The palette draws no icon, but every
   example puts a search glass in the `start` slot, and Minnow's icon set has none. Recommendation:
   add `search` to `ICON_NAMES` as a separate Icon amendment; until then the docs use an inline
   SVG in the house style.
5. **Spec example fix (applied 2026-12-08).** The spec's API example used
   `<minnow-icon name="folder">`, which isn't a built-in name; it now uses `upload`, as the mockup's
   "Open file" does.
6. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in the
   other visual specs).

## Amendment (2026-12-08): solid highlight, no bar

The active item is a solid highlight in the action colors (`action-bg` with `action-fg` text,
description and hint included) instead of `selected-bg` with a 3px `action-bg` bar; the
`--minnow-command-palette-item-indicator-*` tokens are removed. See the spec's amendment.
