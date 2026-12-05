# `minnow-file-upload` visual specification

**Status:** Draft 2026-12-05, before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"File Upload – spec mockup".
**Inputs:** the approved API in `file-upload.spec.md` (decisions A–J), `src/tokens/tokens.css`
(values resolved in Chromium on 2026-12-05), and the house layout of "Video – spec mockup".

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                                                                                                                  | Why                                                                                                                               |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css` (emerald action colour, green-tinted neutrals). No product brand overrides.                                                                                                                                                                                                                              | Decided 2026-12-02 (`docs/decisions.md`)                                                                                          |
| 2   | Font: the page's own (components inherit it; CLAUDE.md section 4). The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                                                                                                                                 | `tokens.css` sets no body family                                                                                                  |
| 3   | Target devices: desktop and tablet with a mouse or trackpad, phones with touch (iOS Safari, Android Chrome).                                                                                                                                                                                                                                                                | CLAUDE.md section 2 browser list                                                                                                  |
| 4   | **`tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ.** They differ for: surface and surface-raised (swapped), selected-bg, radius-box (6px in code, 14px in Figma), and the type sizes (16 / 14px in code, 15 / 14 / 13px in Figma). Mockup layers bound to Loft variables use those that match; the rest carry the code value unbound. | `docs/decisions.md`: `tokens.css` is the source of truth for the global and semantic tiers. The drift itself is worth a follow-up |
| 5   | On a phone (`pointer: coarse`), the drop text is hidden and "Choose files" fills the width. **New, needs approval**: decision C keeps the text everywhere.                                                                                                                                                                                                                  | You can't drag files into a phone browser in practice; the text promises something that won't work                                |
| 6   | Narrow layout is chosen by the **component's width** (container query, under 30rem), not the viewport, so a field in a sidebar on desktop gets the narrow layout too.                                                                                                                                                                                                       | A component doesn't know the page's breakpoints                                                                                   |

## 1. Component overview

|                |                                                                                                                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | Choose one or more files for a form: a labelled "Choose files" button inside a drop area, the chosen files listed with a remove button each, and limits checked as files arrive         |
| Primary users  | People filling in forms (attachments, a profile photo, documents), including keyboard, screen reader, magnifier, and touch users; and authors who drop it into a form with no framework |
| Where it lives | Forms: support requests, applications, settings, checkout extras; occasionally a dashboard panel ("Import CSV"). Not a page hero or a whole-page drop target                            |
| Not            | An uploader: no progress, retry, or server status of its own (decision H); pages that upload show their own `<minnow-progress>` (recipe in section 5)                                   |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

Values resolved from `tokens.css`. Only the tokens this component uses, grouped by role.

| Role                      | Token                                 | Light                 | Dark                  | Used for                                            |
| ------------------------- | ------------------------------------- | --------------------- | --------------------- | --------------------------------------------------- |
| Primary (action)          | `--minnow-color-action-bg`            | `#047857`             | `#4cc79a`             | Drag-over border, focus ring                        |
| Primary hover             | `--minnow-color-action-bg-hover`      | `#05684c`             | `#66d3ab`             | —                                                   |
| Secondary (neutral solid) | `--minnow-color-neutral-solid-bg`     | `#1d2120`             | `#e9ebeb`             | "Choose files" (Button's default variant)           |
| On neutral solid          | `--minnow-color-neutral-solid-fg`     | `#ffffff`             | `#141716`             | Button text                                         |
| Accent (selected)         | `--minnow-color-selected-bg`          | `#e3f3ec`             | `#173328`             | Drop area while dragging over                       |
| Accent text               | `--minnow-color-selected-fg`          | `#055a41`             | `#9eddbf`             | "Drop to add files" while dragging                  |
| Neutral surface           | `--minnow-color-surface`              | `#ffffff`             | `#141716`             | Drop area                                           |
| Neutral raised            | `--minnow-color-surface-raised`       | `#f3f4f4`             | `#1d2120`             | File rows                                           |
| Neutral hover             | `--minnow-color-surface-hover`        | `#e9ebeb`             | `#262b29`             | Remove button hover, drop area hover                |
| Text                      | `--minnow-color-text`                 | `#18201c`             | `#e9ebeb`             | Label, file names                                   |
| Text subtle               | `--minnow-color-text-subtle`          | `#535c58`             | `#a3aca8`             | Hint, drop text, file sizes                         |
| Border                    | `--minnow-color-border`               | `#848b8e`             | `#737b78`             | Dashed drop area border                             |
| Border subtle             | `--minnow-color-border-subtle`        | `#daddde`             | `#2e3331`             | File row border                                     |
| Disabled bg / fg          | `--minnow-color-disabled-bg` / `-fg`  | `#e9ebeb` / `#5f6764` | `#1d2120` / `#848b8e` | Disabled field                                      |
| Success                   | `--minnow-color-success-fg` / `-icon` | `#055a41` / `#047857` | `#9eddbf` / `#4cc79a` | Not used by the component (page recipe: "Uploaded") |
| Warning                   | `--minnow-color-warning-fg` / `-icon` | `#714700` / `#966000` | `#f0cb7a` / `#e5b550` | Not used                                            |
| Error                     | `--minnow-color-danger-fg`            | `#a8281f`             | `#ff958d`             | Error text, rejection text                          |
| Error border / icon       | `--minnow-color-danger-border`        | `#c93a31`             | `#ee6b62`             | Drop area border when user-invalid; icons           |
| Error background          | `--minnow-color-danger-bg`            | `#fcefee`             | `#3a1b19`             | Rejection rows                                      |

### 2.2 Typography

The family is inherited from the page (assumption 2). Sizes at the 16px root.

| Role               | Used for                                                  | Token prefix               | Size            | Weight | Line height | Letter spacing |
| ------------------ | --------------------------------------------------------- | -------------------------- | --------------- | ------ | ----------- | -------------- |
| Heading (title-sm) | Not in the component; form section headings in the mockup | `--minnow-type-title-sm-*` | 1rem (16px)     | 600    | 1.4         | 0              |
| Label (label-md)   | Field label, button text                                  | `--minnow-type-label-md-*` | 1rem (16px)     | 500    | 1.25        | 0              |
| Body (body-md)     | File names                                                | `--minnow-type-body-md-*`  | 1rem (16px)     | 400    | 1.5         | 0              |
| Body small         | Hint, drop text, error, rejections                        | `--minnow-type-body-sm-*`  | 0.875rem (14px) | 400    | 1.5         | 0              |
| Caption            | File sizes                                                | `--minnow-type-caption-*`  | 0.75rem (12px)  | 400    | 1.4         | 0.04em         |

File sizes are the one caption: they are secondary, short, and tabular (`font-variant-numeric:
tabular-nums`). Names never shrink below 1rem.

### 2.3 Spacing

Base unit 4px (`--minnow-space-1`). The component uses five steps.

| Token              | Value | Where                                                                 |
| ------------------ | ----- | --------------------------------------------------------------------- |
| `--minnow-space-1` | 4px   | Label to hint; icon to text inside a row                              |
| `--minnow-space-2` | 8px   | Between rows (field gap); between file rows; file row padding (block) |
| `--minnow-space-3` | 12px  | File row padding (inline); button to drop text (wide layout)          |
| `--minnow-space-5` | 20px  | Drop area padding (wide)                                              |
| `--minnow-space-4` | 16px  | Drop area padding (narrow)                                            |

Conventions: padding inside, gaps between, never margins on parts (authors' `margin` on the host
still works). All logical (`padding-inline`, `padding-block`).

### 2.4 Radius, borders, shadows, elevation

| Item          | Token                          | Value                      | Where                                                |
| ------------- | ------------------------------ | -------------------------- | ---------------------------------------------------- |
| Drop area     | `--minnow-radius-box`          | 6px                        | Drop area corners                                    |
| File row      | `--minnow-radius-md`           | 4px                        | Rows nest inside the area's 6px                      |
| Button        | `--minnow-radius-button`       | 6px                        | Button's own                                         |
| Remove button | `--minnow-radius-md`           | 4px                        | 24×24 square                                         |
| Border        | `--minnow-border-width`        | 1px                        | Drop area (dashed), rows (solid)                     |
| Border strong | `--minnow-border-width-strong` | 2px                        | Drop area while dragging over, and when user-invalid |
| Shadow        | `--minnow-shadow-control`      | Button's raised-key shadow | "Choose files" only                                  |

Elevation: level 0 throughout. The field sits in the page; nothing floats (no popup, no toast).
The only shadow is Button's own control shadow, which flattens when pressed.

### 2.5 Iconography

House style, as the icons already in `src/internal/text-field.ts` and Input: **outline**,
16×16 viewBox, 1.5 stroke, round caps and joins, `currentColor`, `aria-hidden`.

| Icon                     | Where                                              | Size                                    | Colour                                       |
| ------------------------ | -------------------------------------------------- | --------------------------------------- | -------------------------------------------- |
| Upload (arrow into tray) | Drop area, before the drop text (wide layout only) | 24px (`--minnow-file-upload-icon-size`) | text-subtle; selected-fg while dragging over |
| File                     | Each file row, before the name                     | 16px                                    | text-subtle                                  |
| Remove (×)               | Remove button                                      | 16px glyph in a 24px target             | text-subtle; text on hover                   |
| Error (circle !)         | Error and rejection rows (shared `errorIcon`)      | 16px                                    | danger-icon                                  |

No filled icons. No per-type file icons (PDF, image) in this version: they need an icon set
(backlog row 43, Icon) and add little for screen reader users.

## 3. Component states

The field as a whole (drop area) and its controls (buttons) have separate states.

| State                  | Drop area                                                                                                                                                                                                                                  | "Choose files" button                                         | File row / remove                                                                                                  | Notes                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Default (empty)        | surface bg, 1px dashed `border`, upload icon, drop text in text-subtle                                                                                                                                                                     | Button default: neutral-solid bg, white text, control shadow  | —                                                                                                                  | Hint under the label; nothing below the area                                           |
| Default (files chosen) | Same; the list sits under the area, outside it                                                                                                                                                                                             | Same                                                          | raised bg, 1px solid border-subtle, file icon, name, size, ×                                                       | `:state(has-files)`                                                                    |
| Hover                  | Pointer over the area's empty space: bg surface-hover, border `field-border-hover` darker grey; cursor pointer (a click opens the picker)                                                                                                  | Button hover                                                  | Remove: surface-hover square behind ×, × in text                                                                   | Hover never changes size or layout                                                     |
| Focus (focus-visible)  | Nothing on the area itself (it isn't focusable)                                                                                                                                                                                            | 2px `focus-ring-color` outline, 2px offset, around the button | Same ring on the focused remove button                                                                             | 5.48:1 against surface, 4.98:1 against a raised row                                    |
| Active (pressed)       | —                                                                                                                                                                                                                                          | Button pressed: shadow flattens, bg pressed                   | Remove pressed: surface-hover darker                                                                               | —                                                                                      |
| Drag-over              | bg selected-bg, **2px solid** action-bg border, drop text replaced by "Drop to add files" in selected-fg, upload icon in selected-fg                                                                                                       | Unchanged                                                     | Unchanged                                                                                                          | Border width and style change, so not colour alone; `:state(dragover)`                 |
| Disabled               | bg disabled-bg, dashed border in border-subtle, text in disabled-fg; no hover, no drag-over                                                                                                                                                | Button disabled                                               | Rows keep their text in disabled-fg; remove buttons disabled                                                       | Drops are swallowed (never opened by the browser)                                      |
| Loading                | **No loading state of its own** (it doesn't upload). Before the element is defined, `mn-defined` hides it with its space reserved (no skeleton). A page that uploads shows `<minnow-progress>` per file in its own list (section 5 recipe) | —                                                             | —                                                                                                                  | Decision H                                                                             |
| Error (user-invalid)   | 2px solid danger-border; area bg unchanged                                                                                                                                                                                                 | Unchanged                                                     | —                                                                                                                  | Error row under the area: error icon + text in danger-fg; `aria-invalid` on the button |
| Rejected files         | Area unchanged                                                                                                                                                                                                                             | Unchanged                                                     | A rejections list under the files: danger-bg rows, error icon, "notes.txt wasn't added: not an accepted file type" | Cleared on the next change; announced politely                                         |

Motion: hover, drag-over, and error colour changes ease over `--minnow-motion-duration-short`
(120ms), which reduced motion sets to 0. Nothing moves or scales.

## 4. Layout and variants

### 4.1 Breakpoints

The component lays itself out by its **own width** (container query on `[part=base]`,
assumption 6). Viewport columns below are where the mockup places it.

| Mockup frame       | Field width               | Layout           | Drop area                                                                                     | List row                                                 |
| ------------------ | ------------------------- | ---------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Desktop 1440       | 560px (a form column)     | Wide (≥ 30rem)   | One line: upload icon, "Choose files", "or drop them here", centred                           | Icon · name (fills, wraps) · size · ×                    |
| Tablet 768         | 640px (full form width)   | Wide             | Same as desktop                                                                               | Same                                                     |
| Mobile 390 (touch) | 358px (16px page margins) | Narrow (< 30rem) | No icon; "Choose files" fills the width; drop text hidden on `pointer: coarse` (assumption 5) | Icon · name (wraps) · ×; size on the line under the name |
| Desktop sidebar    | 280px                     | Narrow           | Stacked: icon, button, drop text centred (mouse: drop text shown)                             | As mobile                                                |

Long names wrap anywhere (`overflow-wrap: anywhere`), never truncate: a truncated name hides the
part people use to tell files apart (the end: `_v2`, `.pdf`). Reflow holds at 320px and 400% zoom.

### 4.2 Variants

| Variant               | How                                                                                                                      | Notes                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Light / dark          | Tokens (`data-minnow-theme` or `prefers-color-scheme`)                                                                   | Mockup row 05 shows dark                                          |
| Compact / comfortable | **No attribute** (CLAUDE.md: no `size` attribute). Tokens: set `--minnow-file-upload-zone-padding` to `--minnow-space-2` | Mockup shows the comfortable default and a compact token override |
| Button only           | Parts recipe: `::part(drop-zone)` with no border or padding, `::part(drop-text) { display: none }` (decision C)          | Drop still works on the area                                      |
| Single vs multiple    | `multiple` changes text only ("Choose file" / "Choose files", "or drop it here" / "or drop them here")                   | Same layout                                                       |

## 5. Wireframe

```
minnow-file-upload  [part=base]  (vertical stack, gap space-2)
│
├─ [part=label]   Attachments *                         ← label-md, text
├─ [part=hint]    PDF or PNG, up to 10 MB each.         ← body-sm, text-subtle
│
├─ [part=drop-zone]  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   ← dashed border, radius-box,
│                    │   ⇪   [ Choose files ]  or drop them here   │      padding space-5, centred
│                    └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
│        icon (24, aria-hidden) · [part=button] · [part=drop-text]
│
├─ [part=list]  "Chosen files"                          ← absent while empty
│   ├─ [part=item]  ┌──────────────────────────────────────────────┐
│   │               │ ▢ [file-name] INV-2042.pdf      [file-size] 1.2 MB  (×) │
│   │               └──────────────────────────────────────────────┘
│   └─ [part=item]  │ ▢ scan-of-the-signed-agreement_final_v3.pdf     │
│                   │   (wraps)                       4.8 MB  (×) │
│                                                       └ [part=remove] 24×24
│
├─ [part=rejections]   ⚠ notes.txt wasn't added: not an accepted file type   ← danger-bg rows
├─ [part=error]        ⚠ Choose at least one file.                            ← danger-fg
└─ [part=status]  (visually hidden, role=status)  "2 files added"
   [part=input]   (hidden native <input type="file">)

Narrow (< 30rem):
├─ drop-zone  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
│             │ [     Choose files     ] │  ← button fills; drop text hidden on touch
│             └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
└─ item       │ ▢ INV-2042.pdf          (×) │
              │   1.2 MB                     │

Page recipe (not component UI): a page that uploads on `change` renders its own list with
<minnow-progress value max label="INV-2042.pdf"> per file and sets ::part(list){display:none}.
```

Reading and focus order follow the tree: label, hint, button, each remove button, rejections,
error. Icons are hidden from screen readers. Each remove button is named "Remove INV-2042.pdf"; the
row's own text reads "INV-2042.pdf, 1.2 MB" in browse mode.

## 6. Accessibility

### 6.1 Contrast (measured from the token values, WCAG 2.2)

| Pair                                                  | Light       | Dark        | Needs        |
| ----------------------------------------------------- | ----------- | ----------- | ------------ |
| Label / names (text on surface)                       | 16.64       | 15.08       | 4.5          |
| Hint, drop text (text-subtle on surface)              | 6.91        | 7.75        | 4.5          |
| Drop text while dragging (text-subtle on selected-bg) | 6.02        | 5.86        | 4.5          |
| File sizes (text-subtle on raised)                    | 6.27        | 6.99        | 4.5          |
| Names on rows (text on raised)                        | 15.10       | 13.60       | 4.5          |
| Dashed drop border (border on surface)                | 3.46        | 4.15        | 3 (non-text) |
| Drag-over border (action-bg on selected-bg)           | 4.78        | 6.45        | 3            |
| Focus ring on surface / on a row                      | 5.48 / 4.98 | 8.54 / 7.70 | 3            |
| Button text (neutral-solid fg on bg)                  | 16.27       | 15.08       | 4.5          |
| Error text (danger-fg on surface)                     | 7.03        | 8.54        | 4.5          |
| Rejection text (danger-fg on danger-bg)               | 6.26        | 7.36        | 4.5          |
| Error border (danger-border on surface)               | 5.08        | 5.94        | 3            |
| Disabled text (exempt)                                | 4.86        | 4.70        | —            |

Row borders (border-subtle, 1.4:1) are decorative: the row's background and text carry it, so
they don't need 3:1.

### 6.2 Focus indicator

Button's: `outline: 2px solid var(--minnow-focus-ring-color)` with a 2px offset, on
`:focus-visible` only, on "Choose files" and every remove button. Never removed; forced colors
uses `Highlight`. The drop area isn't focusable and shows no ring.

### 6.3 Targets

| Target          | Size                                                                      | Rule                |
| --------------- | ------------------------------------------------------------------------- | ------------------- |
| "Choose files"  | 40px tall (`--minnow-size-control-min`), full width when narrow           | ≥ 24×24             |
| Remove (×)      | 24×24 (`--minnow-size-control-xs`), 8px from the row edge, rows 8px apart | ≥ 24×24 and spacing |
| Drop area click | The whole area opens the picker                                           | Bonus target        |

### 6.4 Also

- State never by colour alone: drag-over changes border width and style and the text; errors add
  an icon and text.
- Forced colors: `CanvasText` dashed border, `Highlight` 2px border while dragging over, rows in
  `Canvas` / `CanvasText`, `box-shadow: none` set directly.
- Right-to-left: mirrored by logical properties; the × and upload icon don't mirror.
- Announcements (spec): "2 files added", "INV-2042.pdf removed", refusals, through the status
  region.

## 7. Theming hooks

Every token falls back to a semantic token (no raw values). The new ones beyond
`file-upload.spec.md`'s list are marked **new** and need a Stage 2 amendment.

| Custom property                                                                                  | Fallback                                             | Controls                                  |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ----------------------------------------- |
| `--minnow-file-upload-gap`                                                                       | `--minnow-space-2`                                   | Space between label, area, list, error    |
| `--minnow-file-upload-zone-bg`                                                                   | `--minnow-color-surface`                             | Drop area background                      |
| `--minnow-file-upload-zone-bg-hover` (**new**)                                                   | `--minnow-color-surface-hover`                       | Hover background                          |
| `--minnow-file-upload-zone-bg-dragover`                                                          | `--minnow-color-selected-bg`                         | Drag-over background                      |
| `--minnow-file-upload-zone-border-color`                                                         | `--minnow-color-border`                              | Dashed border                             |
| `--minnow-file-upload-zone-border-color-dragover`                                                | `--minnow-color-action-bg`                           | Drag-over border                          |
| `--minnow-file-upload-zone-border-width`                                                         | `--minnow-border-width`                              | Border (strong width while dragging over) |
| `--minnow-file-upload-zone-border-style`                                                         | `dashed`                                             | Border style                              |
| `--minnow-file-upload-zone-radius`                                                               | `--minnow-radius-box`                                | Area corners                              |
| `--minnow-file-upload-zone-padding`                                                              | `--minnow-space-5`                                   | Area padding (density)                    |
| `--minnow-file-upload-drop-text-color`                                                           | `--minnow-color-text-subtle`                         | Drop text                                 |
| `--minnow-file-upload-drop-text-color-dragover` (**new**)                                        | `--minnow-color-selected-fg`                         | Drop text while dragging over             |
| `--minnow-file-upload-icon-size` (**new**)                                                       | `--minnow-size-control-xs` (24px)                    | Upload icon                               |
| `--minnow-file-upload-item-bg`                                                                   | `--minnow-color-surface-raised`                      | File row background                       |
| `--minnow-file-upload-item-border-color`                                                         | `--minnow-color-border-subtle`                       | File row border                           |
| `--minnow-file-upload-item-radius` (**new**)                                                     | `--minnow-radius-md`                                 | File row corners                          |
| `--minnow-file-upload-item-padding`                                                              | `--minnow-space-2`                                   | File row padding                          |
| `--minnow-file-upload-file-size-color`                                                           | `--minnow-color-text-subtle`                         | Size text                                 |
| `--minnow-file-upload-file-size-font-size` / `-line-height` / `-font-weight` / `-letter-spacing` | `--minnow-type-caption-*` (**changed** from body-sm) | Size text                                 |

The narrow layout starts below a fixed 30rem container width. It isn't a token: a custom
property can't feed a container query, so the width is documented instead.

Inherited: Button's tokens for "Choose files" (`--minnow-button-*`), the shared field tokens for
label, hint, and error, `--minnow-focus-ring-*`, `--minnow-motion-duration-short`.
Parts: every part in the spec's table, for anything tokens don't cover.

## 8. Open items for the reviewer

1. Assumption 5 (hide drop text on touch) amends decision C. Recommendation: approve.
2. Four new tokens and the caption role for sizes amend the spec's token table. Recommendation:
   approve.
3. Figma Loft variables drift from `tokens.css` (assumption 4). Recommendation: a separate task to
   re-sync the Figma collection from `tokens.css`.
