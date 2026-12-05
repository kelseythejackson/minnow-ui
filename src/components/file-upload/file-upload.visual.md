# `minnow-file-upload` visual specification

**Status:** Direction B ("panel") chosen 2026-12-05, before Stage 3 (no code yet). Mockup in
Figma: Minnow UI, page "File Upload – spec mockup". The first direction, A (a dashed drop area),
stays on "File Upload – spec mockup A (not chosen)" for the record.
**Inputs:** the approved API in `file-upload.spec.md` (decisions A–K), `src/tokens/tokens.css`
(values resolved in Chromium on 2026-12-05), and the house layout of "Video – spec mockup".
**Approval:** Kelsey Jackson, 2026-12-05, in chat: "Go with B" (decision K records the API
changes B brings).

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                             | Why                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css` (emerald action colour, green-tinted neutrals). No product brand overrides.                                                                                                                         | Decided 2026-12-02 (`docs/decisions.md`)                                                   |
| 2   | Font: the page's own (components inherit it; CLAUDE.md section 4). The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                            | `tokens.css` sets no body family                                                           |
| 3   | Target devices: desktop and tablet with a mouse or trackpad, phones with touch (iOS Safari, Android Chrome).                                                                                                                                                           | CLAUDE.md section 2 browser list                                                           |
| 4   | **`tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ**: surface and surface-raised (swapped), selected-bg, radius-box (6px in code, 14px in Figma), and type sizes. Layers are bound to Loft variables only where the values match. | `docs/decisions.md`; the drift is a follow-up (section 8)                                  |
| 5   | On touch (`pointer: coarse`) the empty status line reads "No files chosen" instead of "Drop files here". The drop area stays (decision C); only its text changes.                                                                                                      | Files can't be dragged into a phone browser in practice. Replaces A's "hide the drop text" |
| 6   | Narrow layout is chosen by the **component's width** (container query, under 30rem), not the viewport.                                                                                                                                                                 | A component doesn't know the page's breakpoints                                            |

## 1. Component overview

|                |                                                                                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | Choose one or more files for a form: one bordered panel with an icon, a status line, the hint, and "Choose files"; the chosen files listed inside it with a remove button each; limits checked as files arrive |
| Primary users  | People filling in forms (attachments, a profile photo, documents), including keyboard, screen reader, magnifier, and touch users; and authors who drop it into a form with no framework                        |
| Where it lives | Forms, among Inputs and Selects: support requests, applications, settings. Its solid border matches Input's field edge, so it reads as one more field                                                          |
| Not            | An uploader: no progress, retry, or server status of its own (decision H); pages that upload show their own `<minnow-progress>` (recipe, Figma row 04)                                                         |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

| Role                | Token                                     | Light                 | Dark                  | Used for                                                                |
| ------------------- | ----------------------------------------- | --------------------- | --------------------- | ----------------------------------------------------------------------- |
| Primary (action)    | `--minnow-color-action-bg`                | `#047857`             | `#4cc79a`             | "Choose files" (Button primary); hover and drag-over border; focus ring |
| Primary hover       | `--minnow-color-action-bg-hover`          | `#05684c`             | `#66d3ab`             | Button hover                                                            |
| Primary pressed     | `--minnow-color-action-bg-pressed`        | `#055a41`             | `#7fddb9`             | Button pressed                                                          |
| On primary          | `--minnow-color-action-fg`                | `#ffffff`             | `#141716`             | Button text                                                             |
| Accent (selected)   | `--minnow-color-selected-bg`              | `#e3f3ec`             | `#173328`             | Icon tile; panel while dragging over                                    |
| Accent text         | `--minnow-color-selected-fg`              | `#055a41`             | `#9eddbf`             | Upload icon; status line while dragging over                            |
| Neutral surface     | `--minnow-color-surface`                  | `#ffffff`             | `#141716`             | Panel; icon tile while dragging over; focus ring gap                    |
| Neutral raised      | `--minnow-color-surface-raised`           | `#f3f4f4`             | `#1d2120`             | Extension tile                                                          |
| Neutral hover       | `--minnow-color-surface-hover`            | `#e9ebeb`             | `#262b29`             | Remove button hover                                                     |
| Text                | `--minnow-color-text`                     | `#18201c`             | `#e9ebeb`             | Label, status line, file names                                          |
| Text subtle         | `--minnow-color-text-subtle`              | `#535c58`             | `#a3aca8`             | Hint, file sizes, extension text, ×                                     |
| Border              | `--minnow-color-border`                   | `#848b8e`             | `#737b78`             | Panel border                                                            |
| Border subtle       | `--minnow-color-border-subtle`            | `#daddde`             | `#2e3331`             | Row dividers; disabled panel border                                     |
| Disabled bg / fg    | `--minnow-color-disabled-bg` / `-fg`      | `#e9ebeb` / `#5f6764` | `#1d2120` / `#848b8e` | Disabled field                                                          |
| Success / warning   | `--minnow-color-success-*` / `-warning-*` | —                     | —                     | Not used by the component                                               |
| Error               | `--minnow-color-danger-fg`                | `#a8281f`             | `#ff958d`             | Error and rejection text                                                |
| Error border / icon | `--minnow-color-danger-border`            | `#c93a31`             | `#ee6b62`             | Panel border when user-invalid; error icons                             |
| Error background    | `--minnow-color-danger-bg`                | `#fcefee`             | `#3a1b19`             | Rejection rows                                                          |

### 2.2 Typography

Family inherited (assumption 2). Sizes at the 16px root.

| Role             | Used for                              | Token prefix               | Size            | Weight    | Line height | Letter spacing |
| ---------------- | ------------------------------------- | -------------------------- | --------------- | --------- | ----------- | -------------- |
| Label (label-md) | Field label, status line, button text | `--minnow-type-label-md-*` | 1rem (16px)     | 500       | 1.25        | 0              |
| Body (body-md)   | File names                            | `--minnow-type-body-md-*`  | 1rem (16px)     | 400       | 1.5         | 0              |
| Body small       | Hint, error, rejections               | `--minnow-type-body-sm-*`  | 0.875rem (14px) | 400       | 1.5         | 0              |
| Caption          | File sizes; extension text (600)      | `--minnow-type-caption-*`  | 0.75rem (12px)  | 400 / 600 | 1.4         | 0.04em         |

The mockup draws the extension text at 10px to fit a 32px tile; build it at the caption size and
let the tile grow if needed (section 8). Names never shrink below 1rem.

### 2.3 Spacing

| Token              | Value | Where                                                                                |
| ------------------ | ----- | ------------------------------------------------------------------------------------ |
| `--minnow-space-1` | 4px   | Row padding, block (compact)                                                         |
| `--minnow-space-2` | 8px   | Field gap (label, panel, error); row padding, block; header padding, block (compact) |
| `--minnow-space-3` | 12px  | Gaps inside the header and rows; header and row padding, inline (compact)            |
| `--minnow-space-4` | 16px  | Header padding; row padding, inline                                                  |

Padding inside, gaps between, no margins on parts; all logical.

### 2.4 Radius, borders, shadows, elevation

| Item           | Token                          | Value                      | Where                                           |
| -------------- | ------------------------------ | -------------------------- | ----------------------------------------------- |
| Panel          | `--minnow-radius-box`          | 6px                        | Panel corners (the list is clipped inside)      |
| Icon tile      | `--minnow-radius-box`          | 6px                        | 40px tile (32px compact)                        |
| Extension tile | `--minnow-radius-md`           | 4px                        | 32px tile (28px compact)                        |
| Button         | `--minnow-radius-button`       | 6px                        | Button's own                                    |
| Remove         | `--minnow-radius-md`           | 4px                        | 24×24                                           |
| Border         | `--minnow-border-width`        | 1px                        | Panel (solid); row dividers                     |
| Border strong  | `--minnow-border-width-strong` | 2px                        | Panel while dragging over and when user-invalid |
| Shadow         | `--minnow-shadow-control`      | Button's raised-key shadow | "Choose files" only                             |

Elevation 0: the panel sits in the page like an Input.

### 2.5 Iconography

House style: outline, 16×16 viewBox, 1.5 stroke, round caps and joins, `currentColor`,
`aria-hidden`.

| Icon             | Where                           | Size                    | Colour                     |
| ---------------- | ------------------------------- | ----------------------- | -------------------------- |
| Upload           | `[part=icon]`, on the icon tile | 24px (20px compact)     | selected-fg                |
| Remove (×)       | Remove button                   | 16px glyph, 24px target | text-subtle; text on hover |
| Error (circle !) | Error and rejection rows        | 16px                    | danger-border              |

No per-type icons: the extension tile shows the extension as text ("PDF"), which needs no icon
set and is hidden from screen readers (the name already ends with it).

## 3. Component states

| State                 | Panel (`drop-zone`)                                                                  | Header (icon, status line, button)                              | Rows                                                  | Notes                                                       |
| --------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| Default, empty        | surface, 1px solid border                                                            | Tile selected-bg; "Drop files here"; hint; button primary       | —                                                     | Touch: "No files chosen" (assumption 5)                     |
| Default, files chosen | Same                                                                                 | "3 files chosen"                                                | Divider above each; extension tile, name, size, ×     | `:state(has-files)`                                         |
| Hover                 | Border turns action-bg, as Input's field edge; fill unchanged; pointer cursor        | Button hover: action-bg-hover                                   | Remove hover: surface-hover square                    | A click on the panel opens the picker                       |
| Focus-visible         | Nothing (not focusable)                                                              | 2px surface gap, then a 2px action-bg ring around the button    | Same ring on the focused remove button                | The gap keeps the ring visible on the emerald button        |
| Active (pressed)      | —                                                                                    | Shadow flattens; action-bg-pressed                              | Remove pressed                                        |                                                             |
| Drag-over             | selected-bg fill, **2px** action-bg border                                           | Tile turns surface; status "Drop to add 3 files" in selected-fg | Unchanged                                             | Width and text change, not colour alone; `:state(dragover)` |
| Disabled              | disabled-bg, border-subtle                                                           | Text disabled-fg; Button disabled                               | Text disabled-fg; remove disabled                     | Drops swallowed                                             |
| Loading               | **None of its own** (decision H). Before definition, `mn-defined` reserves the space | —                                                               | —                                                     | Upload progress is the page's (recipe)                      |
| Error (user-invalid)  | **2px** danger-border                                                                | Unchanged                                                       | —                                                     | Error row under the panel; `aria-invalid` on the button     |
| Rejected files        | Unchanged                                                                            | Unchanged                                                       | danger-bg rows after the files, error icon and reason | Cleared on the next change; announced                       |
| Single file chosen    | Same                                                                                 | "1 file chosen"; button "Replace file"                          | One row                                               | Without `multiple`                                          |

Motion: border and fill changes ease over `--minnow-motion-duration-short`, zeroed by reduced
motion. Nothing moves or scales.

## 4. Layout and variants

### 4.1 Breakpoints

| Mockup frame      | Field width | Layout           | Header                                                    | Row                              |
| ----------------- | ----------- | ---------------- | --------------------------------------------------------- | -------------------------------- |
| Desktop 1280      | 656px       | Wide (≥ 30rem)   | Tile · status and hint (fill) · button at the inline end  | Tile · name over size (fill) · × |
| Tablet 768        | 608px       | Wide             | Same                                                      | Same                             |
| Mobile 375, touch | 303px       | Narrow (< 30rem) | Tile · status and hint; button under them, full width     | Same                             |
| Desktop sidebar   | 360px       | Narrow           | As mobile; a mouse, so the status reads "Drop files here" | Same                             |

Long names wrap (`overflow-wrap: anywhere`), never truncate: the end of a name (`_v3`, `.pdf`) is
what tells files apart. Reflow holds at 320px and 400% zoom.

### 4.2 Variants

| Variant               | What changes                                                                                                                 | How                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Light / dark          | Every colour, from the semantic tokens                                                                                       | `data-minnow-theme` or `prefers-color-scheme`        |
| Comfortable / compact | Header 16 → 8 / 12px, tiles 40 → 32px and 32 → 28px, rows 8 → 4px, size beside the name. Button and remove targets unchanged | Component tokens (no attribute; CLAUDE.md section 6) |
| Single / multiple     | Text only: "Choose file" / "Replace file", "Drop a file here"                                                                | `multiple`                                           |
| Button only           | No border, padding, icon, or status                                                                                          | Parts recipe (decision C)                            |
| Right-to-left         | Tile at the inline start, button and × at the inline end; icons not mirrored                                                 | Logical properties                                   |
| Forced colors         | Border `ButtonText`, hover and drag-over `Highlight`, tiles lose their fill, `box-shadow: none`                              | `@media (forced-colors: active)`                     |

## 5. Wireframe

```text
minnow-file-upload  [part=base]  (vertical, gap space-2)
│
├─ [part=label]  Attachments *
│
├─ [part=drop-zone]  ┌────────────────────────────────────────────────────────────┐ 1px solid, radius-box
│                    │ ┌──┐  [drop-text] 3 files chosen          [ Choose files ] │ header, padding space-4
│                    │ │⇪ │  [hint] PDF or PNG, up to 10 MB each.  [part=button]  │
│                    │ └──┘ [part=icon] (aria-hidden)                            │
│  [part=list]       ├────────────────────────────────────────────────────────────┤ divider (border-subtle)
│   [part=item]      │ [PDF] quarterly-report-2026.pdf                        (×) │ [part=file-type] · name
│                    │       2.4 MB                               [part=remove]   │ [part=file-size] caption
│                    ├────────────────────────────────────────────────────────────┤
│                    │ [PNG] site-photo.png                                   (×) │
│                    │       1.1 MB                                               │
│  [part=rejections] ├────────────────────────────────────────────────────────────┤
│                    │ ⚠ notes.txt wasn't added: not an accepted file type.       │ danger-bg
│                    └────────────────────────────────────────────────────────────┘
├─ [part=error]  ⚠ Remove the refused file or choose another.
└─ [part=status] (visually hidden, role=status)   [part=input] (hidden native input)

Narrow (< 30rem):
┌──────────────────────────────┐
│ ┌──┐ 2 files chosen          │
│ │⇪ │ PNG or JPG, up to 10 MB │
│ └──┘                         │
│ [        Choose files      ] │  button fills the width
├──────────────────────────────┤
│ [JPG] IMG_0129.jpg       (×) │
│       3.8 MB                 │
└──────────────────────────────┘
```

Reading and focus order: label, status line, hint, button, each remove button, rejections, error.
Tiles are hidden from screen readers. Each remove button is named "Remove site-photo.png".

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                       | Light | Dark  | Needs      |
| ------------------------------------------ | ----- | ----- | ---------- |
| Label, status line, names · surface        | 16.64 | 15.08 | 4.5        |
| Hint, sizes · surface                      | 6.91  | 7.75  | 4.5        |
| Button text · action-bg                    | 5.48  | 8.54  | 4.5        |
| Button text · action-bg-hover              | 6.79  | 9.86  | 4.5        |
| Extension text · raised tile               | 6.27  | 6.99  | 4.5        |
| Upload icon · icon tile (selected-bg)      | 7.19  | 8.79  | 3          |
| Drag-over status · selected-bg             | 7.19  | 8.79  | 4.5        |
| Panel border · surface                     | 3.46  | 4.15  | 3          |
| Hover border (action-bg) · surface         | 5.48  | 8.54  | 3          |
| Drag-over border (action-bg) · selected-bg | 4.78  | 6.45  | 3          |
| Error border · surface                     | 5.08  | 5.94  | 3          |
| Error text · surface                       | 7.03  | 8.54  | 4.5        |
| Rejection text · danger-bg                 | 6.26  | 7.36  | 4.5        |
| Focus ring · surface gap                   | 5.48  | 8.54  | 3          |
| Row dividers · surface                     | 1.37  | 1.40  | decorative |

Dividers are decorative: each row's text and remove button identify it.

### 6.2 Focus indicator

On `:focus-visible` only, on "Choose files" and each remove button: a 2px gap in the surface
colour, then a 2px `--minnow-focus-ring-color` ring (an outline with a 2px offset). Forced colors:
`Highlight`. The panel isn't focusable.

### 6.3 Targets

| Target         | Size                                                            |
| -------------- | --------------------------------------------------------------- |
| "Choose files" | 40px tall (`--minnow-size-control-min`); full width when narrow |
| Remove (×)     | 24×24 (`--minnow-size-control-xs`); rows at least 40px tall     |
| Panel click    | The whole panel opens the picker (an extra target)              |

### 6.4 Also

- State never by colour alone: drag-over and error change the border width; drag-over changes the
  text; errors add an icon.
- Announcements (spec): "2 files added", "site-photo.png removed", refusals, through the status
  region. The status line is visible text, not a live region, so nothing is announced twice.

## 7. Theming hooks

The full token table, with fallbacks and forced-colors values, is in `file-upload.spec.md`
(Tokens; decision K). By group:

| Group  | Custom properties (`--minnow-file-upload-*`)                                                                                                                                                                      |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Field  | `gap`                                                                                                                                                                                                             |
| Panel  | `zone-bg`, `zone-bg-dragover`, `zone-border-color`, `zone-border-color-hover`, `zone-border-color-dragover`, `zone-border-width`, `zone-border-style`, `zone-radius`, `zone-padding-block`, `zone-padding-inline` |
| Header | `icon-bg`, `icon-color`, `icon-tile-size`, `icon-size`, `drop-text-color`, `drop-text-color-dragover`                                                                                                             |
| Rows   | `item-divider-color`, `item-padding-block`, `item-padding-inline`, `type-bg`, `type-color`, `file-size-color`, `file-size-font-size` (and line height, weight, letter spacing), `rejection-bg`                    |

Inherited: Button's tokens (primary variant) for "Choose files", the shared field tokens for the
label, hint, and error, `--minnow-focus-ring-*`, and `--minnow-motion-duration-short`. Parts:
`base`, `label`, `hint`, `drop-zone`, `icon`, `drop-text`, `button`, `list`, `item`, `file-type`,
`file-name`, `file-size`, `remove`, `rejections`, `error`, `status`, `input`. The 30rem narrow
breakpoint isn't a token (a custom property can't feed a container query).

## 7b. Built differences (Stage 6, 2026-12-05)

- "Choose files" has no raised-key shadow: Button became flat, with `--minnow-button-shadow` as a
  theme hook, and the trigger follows Button.
- The 2px edge in drag-over and user-invalid is the 1px border plus a 1px outline just inside it,
  so the content doesn't move when it thickens.
- The hint and error type come through `--minnow-file-upload-hint-*` and
  `--minnow-file-upload-error-*` (CLAUDE.md section 4), falling back to body-sm as drawn.
- A minimum width, `--minnow-file-upload-min-inline-size` → `--minnow-size-file-upload` (20rem),
  capped at the container's width (added 2026-12-05, after the docs site). The host's width
  container gives it no width of its own, so in a shrink-to-fit parent (a centred flex column)
  it was 0px wide and the error wrapped one letter per line.

## 8. Open items

1. The compact upload icon (20px) has no size token. **Resolved in Stage 6:** it stays 24px in
   compact (`--minnow-file-upload-icon-size` can set it).
2. Extension text at the caption size may need a tile larger than 32px (section 2.2). **Resolved
   in Stage 6:** the tile is 32px at least, with inline padding, so it grows only for a long
   extension ("JPEG", "DOCX" fit).
3. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4).
