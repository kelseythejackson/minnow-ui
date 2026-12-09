# `minnow-toolbar` visual specification

**Status:** Draft 2026-12-08, for the proposed amendment in `toolbar.spec.md` (decisions L–S). The
toolbar itself is built; this covers only what the amendment changes. Mockup in Figma: Minnow UI,
page "Toolbar – spec mockup" (iteration A, chosen 2026-12-08; B–D kept, marked not chosen).
**Inputs:** the amendment in `toolbar.spec.md`; `src/tokens/tokens.css` (values read from the file
on 2026-12-08); the reference screenshot supplied in chat.
**Approval:** Kelsey Jackson, 2026-12-08, in chat: "Approve L–S" (open items 1–4 as recommended).

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                                                           | Why                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 1   | Brand colors are the Loft palette as built in `tokens.css`.                                                                                                                                                                                                                                                          | `docs/decisions.md`                    |
| 2   | Font: the page's own; the mockup uses SF Pro.                                                                                                                                                                                                                                                                        | Components inherit it (CLAUDE.md 4)    |
| 3   | Target devices: desktop and tablet with a pointer, and touch phones (where the overflow matters most).                                                                                                                                                                                                               | CLAUDE.md section 2 browser list       |
| 4   | `tokens.css` wins over Figma Loft where they differ. Here: Figma's `color/surface` (#f3f4f4) is `tokens.css`'s `--minnow-color-surface-raised`; Figma's `color/selected-bg` is solid green, `tokens.css`'s is the pale tint; Figma draws corners from `radius/tab` (8px), the spec uses `--minnow-radius-box` (6px). | `docs/decisions.md`                    |
| 5   | Toolbar buttons put their icon in Button's `end` slot (label, then icon), as the reference. Minnow's icon set has no editor icons; authors bring their own SVG or `<minnow-icon src>`.                                                                                                                               | The reference; `src/internal/icons.ts` |
| 6   | The quiet look, pressed color, separators, and overflow are new, needing approval (spec decisions L–S).                                                                                                                                                                                                              | New, needs approval                    |

## 1. Component overview

|                |                                                                                                                                                |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | Groups related controls (formatting, insert, view) into one Tab stop with arrow keys between them                                              |
| Primary users  | Editor users with a mouse, keyboard users (one stop, arrows), screen reader users (a named `toolbar`), touch users on narrow screens           |
| Where it lives | Above a rich-text editor, a table, a canvas; at the top of a panel                                                                             |
| Not            | A menu bar (use Menubar), a set of tabs (use Tabs), a page header or navigation (a `nav` with links). Not a popup: the overflow pushes content |

## 2. Visual style guide

### 2.1 Color (semantic tokens, light / dark)

| Role                                       | Token                           | Light     | Dark      | Used for                                                         |
| ------------------------------------------ | ------------------------------- | --------- | --------- | ---------------------------------------------------------------- |
| Neutral                                    | `--minnow-color-surface-raised` | `#f3f4f4` | `#1d2120` | The band                                                         |
| Neutral                                    | `--minnow-color-surface-hover`  | `#e9ebeb` | `#262b29` | A quiet button on hover                                          |
| Neutral                                    | `--minnow-color-border-subtle`  | `#daddde` | `#2e3331` | Separators; the toggle while open                                |
| Neutral                                    | `--minnow-color-text`           | `#18201c` | `#e9ebeb` | Labels                                                           |
| Neutral                                    | `--minnow-color-text-subtle`    | `#535c58` | `#a3aca8` | Icons                                                            |
| Primary                                    | `--minnow-color-action-bg`      | `#047857` | `#4cc79a` | A pressed toggle (Bold on)                                       |
| Primary                                    | `--minnow-color-action-fg`      | `#ffffff` | `#141716` | A pressed toggle's label and icon                                |
| Primary                                    | `--minnow-focus-ring-color`     | `#047857` | `#4cc79a` | Keyboard focus (each control's own ring)                         |
| Neutral                                    | `--minnow-color-disabled-fg`    | `#5f6764` | `#848b8e` | A disabled button's label and icon (Paste with nothing to paste) |
| Secondary, accent, success, warning, error | —                               | —         | —         | Not used                                                         |

### 2.2 Typography

| Role  | Used for      | Token prefix                       | Size                                                  | Weight       | Line height                                 | Letter spacing |
| ----- | ------------- | ---------------------------------- | ----------------------------------------------------- | ------------ | ------------------------------------------- | -------------- |
| Label | Button labels | Button's own (`--minnow-button-*`) | The page's (Button `size="m"`; the mockup draws 14px) | Button's own | 1.25 (`--minnow-type-label-md-line-height`) | 0              |
| Field | Field values  | The field's own                    | 16px (1rem)                                           | Regular      | Field's                                     | 0              |

The toolbar has no text of its own except the toggle's name, which isn't shown.

### 2.3 Spacing

| Token              | Value | Where                                                    |
| ------------------ | ----- | -------------------------------------------------------- |
| `--minnow-space-1` | 4px   | Band block padding; gap between controls; between rows   |
| `--minnow-space-2` | 8px   | Band inline padding; separator inset from the band edges |
| `--minnow-space-3` | 12px  | A quiet button's inline padding (Button's own)           |

### 2.4 Radius, borders, shadows, elevation

| Item      | Token                           | Value       | Where                                         |
| --------- | ------------------------------- | ----------- | --------------------------------------------- |
| Band      | `--minnow-radius-box`           | 6px         | The band's corners                            |
| Buttons   | `--minnow-radius-control`       | 10px        | Hover, pressed, and open fills (Button's own) |
| Border    | `--minnow-toolbar-border-width` | 0 (was 1px) | The band has no border                        |
| Separator | `--minnow-border-width`         | 1px         | The line                                      |

Elevation: none. The band sits in the page's flow; it isn't raised.

### 2.5 Iconography

| Icon                          | Where                      | Size    | Color                                                      |
| ----------------------------- | -------------------------- | ------- | ---------------------------------------------------------- |
| `chevron-down` / `chevron-up` | The toggle (closed / open) | 16px    | `--minnow-color-text-subtle`                               |
| Author's icons                | Buttons' `end` slot        | 16–18px | `currentColor`, which the quiet look sets to `text-subtle` |

House style: outline, 16×16 viewBox, 1.5 stroke, round caps and joins, `aria-hidden`.

## 3. Component states

| State                 | Band                       | Quiet button                                 | Toggle                           | Notes                                                          |
| --------------------- | -------------------------- | -------------------------------------------- | -------------------------------- | -------------------------------------------------------------- |
| Default               | `surface-raised`           | No fill; label `text`, icon `text-subtle`    | Chevron down, no fill            | The toggle shows only while something overflows                |
| Hover                 | —                          | `surface-hover` fill                         | `surface-hover` fill             | Devices that hover                                             |
| Focus (focus-visible) | —                          | Button's own ring, 2px, outside              | The same ring                    | Each control draws its own; the band has none                  |
| Active (pressed)      | —                          | Button's own active fill                     | —                                |                                                                |
| Pressed toggle (on)   | —                          | `action-bg` fill, `action-fg` label and icon | —                                | `aria-pressed="true"`; shape as well as color (a filled box)   |
| Open                  | Grows by the overflow rows | —                                            | Chevron up, `border-subtle` fill | `aria-expanded="true"`; the chevron's direction carries it too |
| Disabled              | —                          | `disabled-fg` label and icon, no fill        | —                                | Button's own                                                   |
| Loading, error        | None of its own            |                                              |                                  | The toolbar holds controls; each control shows its own         |

Motion: none. Rows appear and disappear at once; the content below moves without animation, so
reduced motion changes nothing.

## 4. Layout and variants

### 4.1 Breakpoints

The overflow follows the toolbar's own width, not the viewport.

| Context             | Width                | Layout                                                                                                                                                             |
| ------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Desktop             | ~1100px              | Row 1: Cut, Copy, Paste · Bold, Italic, Underline · Bullets, Numbering · Undo, Redo · toggle                                                                       |
| Tablet / side panel | ~700px               | Fewer groups in row 1; the rest in the overflow                                                                                                                    |
| Mobile              | 343px (375 viewport) | Labels hidden by the author (icon-only buttons with tooltips); two groups in row 1; the overflow wraps onto as many rows as it needs, fields on a row of their own |

### 4.2 Variants

| Variant       | What changes                                                                                              | How                                         |
| ------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Light / dark  | Colors                                                                                                    | Semantic tokens                             |
| `overflow`    | `wrap` (every control, many rows) or `expand` (one row and a toggle)                                      | Attribute (decision P)                      |
| Vertical      | A column; `expand` doesn't apply                                                                          | `orientation="vertical"` (decision S)       |
| Right-to-left | The row starts at the right; the toggle at the left end                                                   | Logical properties                          |
| Forced colors | Band Canvas with a CanvasText border (the edge returns); separators CanvasText; pressed toggles Highlight | Button's and Toolbar's forced-colors blocks |
| 200% zoom     | Fewer controls per row; more move to the overflow                                                         | The same measurement                        |

## 5. Wireframe

```text
Closed, desktop
┌ base ───────────────────────────────────────────────────────────────────────────────┐
│ Cut ✂  Copy ⧉  Paste ▢ │ Bold B  Italic I  Underline U │ Bullets ☰  Numbering ☷ │ Undo ↶  Redo ↷        │ ⌄ │ ← toggle
└──────────────────────────────────────────────────────────────────────────────────────┘
  row ──────────────────────────────────────────────────────────────────────────────── toggle

Open
┌ base ───────────────────────────────────────────────────────────────────────────────┐
│ Cut ✂  Copy ⧉  Paste ▢ │ [Bold B] Italic I  Underline U │ Bullets ☰  Numbering ☷ │ Undo ↶  Redo ↷   │ ⌃ │
│ Left ≡  Right ≡  Center ≡  Justify ≡ │ Table ▦  Picture ▣ │ [ Font size      ] [ Arial      ⌄ ]           │ ← overflow
└──────────────────────────────────────────────────────────────────────────────────────┘
[Bold B] = pressed (solid action color)
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                        | Light   | Dark    | Needs                                                                |
| ------------------------------------------- | ------- | ------- | -------------------------------------------------------------------- |
| Label (`text`) on the band                  | 15.10:1 | 13.60:1 | 4.5:1                                                                |
| Icon (`text-subtle`) on the band            | 6.27:1  | 6.99:1  | 3:1                                                                  |
| Label on hover (`surface-hover`)            | 13.90:1 | 12.02:1 | 4.5:1                                                                |
| Icon on hover                               | 5.77:1  | 6.18:1  | 3:1                                                                  |
| Icon on the open toggle (`border-subtle`)   | 5.06:1  | 5.52:1  | 3:1                                                                  |
| Pressed fill (`action-bg`) against the band | 4.98:1  | 7.70:1  | 3:1 (the state's indicator)                                          |
| Pressed label (`action-fg` on `action-bg`)  | 5.48:1  | 8.54:1  | 4.5:1                                                                |
| Focus ring against the band                 | 4.98:1  | 7.70:1  | 3:1                                                                  |
| Focus ring against hover                    | 4.58:1  | 6.81:1  | 3:1                                                                  |
| Disabled label on the band                  | 5.28:1  | 4.70:1  | None (WCAG exempts disabled)                                         |
| Band against the page (`surface`)           | 1.10:1  | 1.11:1  | None: a grouping cue, not a boundary; each control is its own target |
| Hover against the band                      | 1.09:1  | 1.13:1  | None: hover is extra, not the only cue                               |
| Separator against the band                  | 1.24:1  | 1.27:1  | None: decorative (decision O)                                        |

### 6.2 Focus indicator

Each control draws its own ring: Button's 2px `--minnow-focus-ring-color` at a 2px offset, outside
the button, so it sits on the band or a hover fill (4.58:1 at worst). The toggle draws the same
ring. Forced colors: Highlight. The band has no focus style (decision K).

### 6.3 Targets

| Target       | Size                          |
| ------------ | ----------------------------- |
| Quiet button | 40px tall, at least 40px wide |
| Toggle       | 40 × 40px                     |
| Fields       | 40px tall                     |

### 6.4 Also

- **Forced colors:** the band gets a CanvasText border so its edge returns; the toggle's open fill
  is forced away, so its open state is shown by the chevron's direction and `aria-expanded`.
- **Reduced motion:** nothing moves.
- **Right-to-left:** the toggle sits at the left end; the chevron doesn't mirror.
- **Reflow:** at 320px the toolbar keeps one row and the overflow wraps; nothing scrolls sideways.
- **Text spacing:** labels grow; controls move to the overflow sooner.

## 7. Theming hooks

| Custom property                            | Fallback                                         | Controls                  |
| ------------------------------------------ | ------------------------------------------------ | ------------------------- |
| `--minnow-toolbar-gap`                     | `--minnow-space-1` (was `-2`)                    | Between controls and rows |
| `--minnow-toolbar-padding`                 | `--minnow-space-1` `--minnow-space-2` (was `-1`) | Inside the band           |
| `--minnow-toolbar-bg`                      | `--minnow-color-surface-raised` (was `surface`)  | The band                  |
| `--minnow-toolbar-border-color`            | `--minnow-color-border`                          | The band's edge, when set |
| `--minnow-toolbar-border-width`            | `0` (was `--minnow-border-width`)                | The band's edge           |
| `--minnow-toolbar-radius`                  | `--minnow-radius-box`                            | The band's corners        |
| `--minnow-toolbar-separator-color`         | `--minnow-color-border-subtle` (was `border`)    | Separators                |
| `--minnow-toolbar-toggle-bg-open` (new)    | `--minnow-color-border-subtle`                   | The toggle while open     |
| `--minnow-button-fg-pressed` (new, Button) | The tone's text color                            | A pressed toggle's text   |

Parts for `::part()`: `base`, `row` (new), `toggle` (new), `overflow` (new). States for `:state()`:
`overflowing` (new; something is in the overflow).

## 8. Open items for the reviewer

1. **The look as the default (decision L).** Recommend yes: the reference is a better default than
   today's bordered row. It changes the default look of every existing toolbar, recorded in the
   changelog.
2. **Quiet buttons through the `toolbarItem` hook (decision M).** Recommend the hook: the default
   toolbar then matches the reference with no extra markup, and an explicit `variant` still wins.
3. **`--minnow-button-fg-pressed` (decision N).** Recommend adding it: without it a pressed quiet
   button can't take the action color's text.
4. **Overflow opt-in (decision P).** Recommend `overflow="expand"` opt-in.
5. **Follow-up: Figma Loft drift.** Figma's `color/selected-bg` is solid green and `color/surface`
   is `tokens.css`'s `surface-raised`; the mockup's pressed state uses the Figma solid, which matches
   the action color this spec proposes.
