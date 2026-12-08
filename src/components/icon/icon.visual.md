# `minnow-icon` visual specification

**Status:** Approved 2026-12-08, before Stage 3; built in Stage 6 (2026-12-08, Build results below). Mockup in Figma: Minnow UI, page
"Icon – spec mockup" (rows 00 local components, 01 style guide and the built-in set, 02 sizes and
alignment in text, 03 contexts and states, 04 theme, right-to-left, and forced colors, 05 anatomy
and grid, then a Summary).
**Inputs:** the approved API in `icon.spec.md` (decisions A–K, approved 2026-12-08) and
`src/tokens/tokens.css` (values resolved in headless Chromium through Playwright on 2026-12-08,
`[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees; scripts: the session
scratchpad, `icon-tokens.mjs`, `icon/sheet.mjs`, `icon/align.mjs`).
**Approval:** Kelsey Jackson, 2026-12-08, in chat: "Approve 1–4" (open items 1–4, recorded as
`icon.spec.md` amendments V1–V4; assumptions accepted).

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                  | Why                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                             | `docs/decisions.md`                                |
| 2   | Font: the page's own. The mockup uses **SF Pro**; the right-to-left sample uses Noto Sans Arabic.                                                                                                                                                           | CLAUDE.md section 4                                |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. An icon has no layout of its own; it takes its size from the text.                                                                                                                    | CLAUDE.md section 2                                |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (as in the Avatar and Badge visual specs). The mockup's colours come from `tokens.css` and aren't bound to Loft variables.                                            | `docs/decisions.md`                                |
| 5   | The built-in drawings start from the ones components draw today (`icon.spec.md`, inventory), redrawn where needed to the house style: 16×16 viewBox, 1.5 stroke, round caps and joins, no fill, `currentColor`.                                             | Spec decision E                                    |
| 6   | Small marks that must read as dots (the `i` and `!` dots, `more`) and `play` are filled shapes with no stroke, so they don't vanish at 16px.                                                                                                                | Drawn at 16px (row 01)                             |
| 7   | **`play` and `pause` join the set** (Carousel's rotation button draws them; Random Content's examples need a pause control). 29 names, not 27. approved as amendment V1 (open item 1).                                                                      | Carousel inventory missed in the spec              |
| 8   | **The field error and Copy Button's error icon use `danger`** (the octagon ×) when they move to the shared set, instead of their own circle with `!`. approved as amendment V2 (open item 2).                                                               | One error shape across Alert, Toast, and fields    |
| 9   | **One stroke weight, 1.5.** Dialog's and Toast's close and Carousel's chevrons (1.75 today) move to 1.5; Checkbox's and the menu item's check keep 2 (drawn small inside a filled box). approved as amendment V3 (open item 3).                             | House style; heavier checks are a box mark         |
| 10  | **An icon in text sits at `vertical-align: -0.125em`**, through a new token. Measured: it centres the icon on the capitals at 16px and 32px; `baseline` sits high, `middle` and `text-bottom` sit low. approved as amendment V4 (open item 4).              | Measured, `icon/align.mjs`; the spec left it to 2b |
| 11  | The forced-colors sample uses the Windows "High contrast black" palette (Canvas `#000000`, CanvasText and ButtonText `#ffffff`, LinkText `#ffff00`). The earlier "Icon – structure explorations" page (Figma) wasn't used; the approved spec is the source. | Mockup only; `avatar.visual.md` assumption 10      |

## 1. Component overview

|                |                                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A small picture in the text's size and colour: decorative unless it has a `label`, mirrored in right-to-left when it points along the line                     |
| Primary users  | Everyone scanning controls and messages; screen reader users hear a named icon once and never a decorative one; keyboard and touch users never land on it      |
| Where it lives | In buttons beside text (`start` / `end` slots), alone in an icon-only button (named by the button), before a status line, in links, list rows, and table cells |
| Not            | A control (wrap it in `minnow-button` or a link), animated (Progress, Badge), a coloured status chip (Badge, Tag)                                              |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

The icon has no colour of its own: it draws in `currentColor`, through `--minnow-icon-color`
(default `currentColor`). The rows are the colours it takes from where it sits.

| Role            | Token                                      | Light                  | Dark                   | Used for                               |
| --------------- | ------------------------------------------ | ---------------------- | ---------------------- | -------------------------------------- |
| Primary (text)  | `--minnow-color-text`                      | `#18201c`              | `#e9ebeb`              | Icons in body text and default buttons |
| Secondary       | `--minnow-color-text-subtle`               | `#535c58`              | `#a3aca8`              | Icons beside hints and captions        |
| Accent (action) | `--minnow-color-action-fg` on `-action-bg` | `#ffffff` on `#047857` | `#141716` on `#4cc79a` | Icons in primary buttons               |
| Link            | `--minnow-color-link`                      | `#047857`              | `#4cc79a`              | Icons inside links                     |
| Selected        | `--minnow-color-selected-fg`               | `#055a41`              | `#9eddbf`              | Icons in selected rows                 |
| Info            | `--minnow-color-info-icon` on `-info-bg`   | `#2a5ea8` on `#ecf2fa` | `#8fb2e8` on `#18253a` | `info` in an info alert                |
| Success         | `--minnow-color-success-icon`              | `#047857` on `#e8f6ef` | `#4cc79a` on `#12291f` | `success`                              |
| Warning         | `--minnow-color-warning-icon`              | `#966000` on `#fdf4e3` | `#e5b550` on `#2e2411` | `warning`                              |
| Error           | `--minnow-color-danger-icon`               | `#c93a31` on `#fcefee` | `#ee6b62` on `#3a1b19` | `danger`                               |
| Disabled        | `--minnow-color-disabled-fg`               | `#5f6764` on `#e9ebeb` | `#848b8e` on `#1d2120` | Icons in disabled controls             |
| Page (context)  | `--minnow-color-surface` / `-raised`       | `#ffffff` / `#f3f4f4`  | `#141716` / `#1d2120`  | Behind icons                           |

### 2.2 Typography

None. The icon has no text; its size follows the font size of the text around it (`1em`).

| Context (drawn)       | Font size                                     | Icon size |
| --------------------- | --------------------------------------------- | --------- |
| Caption               | `--minnow-type-caption-font-size` 0.75rem     | 12px      |
| Body, label, controls | `--minnow-type-body-md-font-size` 1rem        | 16px      |
| Title                 | `--minnow-type-title-md-font-size` (lg)       | 18px      |
| Headline              | `--minnow-type-headline-md-font-size` 22–24px | 22–24px   |

### 2.3 Spacing

| Token                                        | Value    | Where                                                                               |
| -------------------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| —                                            | 0        | No padding: the drawing fills the box; the 16×16 grid keeps 1.5–2px inside its edge |
| `--minnow-space-icon-baseline` (new)         | -0.125em | `vertical-align` of the host (open item 4)                                          |
| `--minnow-space-2` (context)                 | 8px      | Between an icon and its text in Button (Button's gap, not the icon's)               |
| `--minnow-space-icon-inline` (Link, context) | 0.25em   | Link's hint icons; unchanged                                                        |

### 2.4 Radius, borders, shadows, elevation

| Item                   | Token                                        | Value            | Where                                            |
| ---------------------- | -------------------------------------------- | ---------------- | ------------------------------------------------ |
| Size                   | `--minnow-size-icon` (new, approved)         | 1em              | `base`, both axes                                |
| Stroke                 | `--minnow-stroke-width-icon` (new, approved) | 1.5 (user units) | Built-in drawings; 1.5px at 16px, 2.25px at 24px |
| Radius, border, shadow | —                                            | none             | —                                                |

Elevation: none.

### 2.5 Iconography: the built-in set

16×16 viewBox, stroke `--minnow-stroke-width-icon` (1.5), round caps and joins, no fill,
`currentColor`, `aria-hidden="true"`, `focusable="false"`. ↔ marks the ones that mirror in
right-to-left (decision G). Drawn in Figma row 01 at 16, 24, and 48px.

| Name                           | Drawing                          | From (today)                      | ↔   |
| ------------------------------ | -------------------------------- | --------------------------------- | --- |
| `check`                        | Tick                             | Listbox                           |     |
| `close`                        | ×, 7px arms                      | Input, Tag, File Upload           |     |
| `plus`, `minus`                | 9px bars                         | Spinbutton                        |     |
| `chevron-up`, `chevron-down`   | 8 × 4px chevron                  | Select, Combobox, Menu Button     |     |
| `chevron-start`, `chevron-end` | The same, turned                 | Treeview, Treegrid, Carousel      | ↔   |
| `arrow-up`, `arrow-down`       | 10px shaft, 4px head             | Table sort                        |     |
| `arrow-start`, `arrow-end`     | The same, turned                 | New                               | ↔   |
| `sort`                         | Two chevrons apart               | Table (unsorted)                  |     |
| `info`                         | Circle r 6.25, bar, filled dot   | `tone-icons.ts`                   |     |
| `success`                      | Circle r 6.25, tick              | `tone-icons.ts`                   |     |
| `warning`                      | Triangle, bar, filled dot        | `tone-icons.ts`                   |     |
| `danger`                       | Octagon, ×                       | `tone-icons.ts`                   |     |
| `copy`                         | Two offset squares               | Copy Button                       |     |
| `download`, `upload`           | Arrow to or from a line          | Link; File Upload (redrawn at 16) |     |
| `external`                     | Diagonal arrow                   | Link                              | ↔   |
| `new-tab`                      | Box with arrow out of its corner | Link                              | ↔   |
| `eye`, `eye-off`               | Eye; eye with a slash            | Input (eye-off new)               |     |
| `person`                       | Head and shoulders               | Avatar                            |     |
| `more`                         | Three filled dots                | Treeview, Treegrid (busy)         |     |
| `grip`                         | Two chevrons pointing apart      | Comparison (redrawn at 16)        |     |
| `play`                         | Filled triangle (open item 1)    | Carousel                          |     |
| `pause`                        | Two bars (open item 1)           | Carousel                          |     |

`play` isn't mirrored: media controls keep their direction in right-to-left. `download`,
`upload`, `sort`, and the vertical chevrons and arrows aren't directional along the line.

## 3. Component states

An icon isn't interactive: no hover, focus, active, or disabled of its own. Inside a control it
takes that control's colour in each state (row 03).

| State                                  | `base`                     | `svg`                                         | Notes                                                              |
| -------------------------------------- | -------------------------- | --------------------------------------------- | ------------------------------------------------------------------ |
| Decorative (default)                   | 1em box, no role           | Drawn, `aria-hidden`                          | No `label`                                                         |
| Named                                  | Same box, host role `img`  | Same                                          | `:state(labelled)`; looks identical                                |
| Mirrored                               | Same box                   | Flipped with `scale: -1 1`                    | `:state(mirrored)`: right-to-left and directional or `mirror`      |
| Loading (`src`, library)               | Empty 1em box (space kept) | Absent                                        | `:state(loading)`; no spinner, no placeholder shape                |
| Error                                  | Empty 1em box              | Absent                                        | `:state(error)`; nothing drawn (a broken-icon glyph would mislead) |
| Slotted `<svg>`                        | Same box                   | No `svg` part; the author's SVG fills the box | Light DOM, sized by `::slotted(svg)`                               |
| In a control: hover, pressed, disabled | —                          | The control's text colour                     | Button's tokens; disabled `#5f6764` / `#848b8e`                    |
| Hover, focus, active, disabled         | None of its own            | —                                             | The wrapping control's                                             |

Motion: none. Reduced motion changes nothing.

## 4. Layout and variants

### 4.1 Breakpoints

| Context | Width      | Layout                                                  |
| ------- | ---------- | ------------------------------------------------------- |
| Desktop | ≥ 1024px   | 1em of the text it sits in                              |
| Tablet  | 768–1023px | As desktop                                              |
| Mobile  | 320–767px  | As desktop; `flex-shrink: 0` so a row never squeezes it |

No breakpoints or container queries.

### 4.2 Variants

| Variant       | What changes                                               | How                                         |
| ------------- | ---------------------------------------------------------- | ------------------------------------------- |
| Size          | 12 / 16 / 18 / 24 / 48px drawn; stroke scales with the box | Font size, or `--minnow-icon-size`          |
| Colour        | Any text colour                                            | `color`, or `--minnow-icon-color`           |
| Stroke        | Built-ins only                                             | `--minnow-icon-stroke-width`                |
| Light / dark  | The surrounding text colour                                | `data-minnow-theme`, `prefers-color-scheme` |
| Right-to-left | Directional built-ins and `mirror` flip                    | `:host(:dir(rtl))`                          |
| Forced colors | `CanvasText` (or the control's forced colour)              | `currentColor`; no rules                    |
| 200% zoom     | Doubles with the text                                      | `em`                                        |

## 5. Wireframe

```text
In text (base = 1em × 1em, vertical-align -0.125em)
  ⚠ Disk almost full            ← name="warning" label="Warning": role img, read "Warning"
  ↑ icon box top ≈ cap height; bottom ≈ 0.125em below the baseline

In a button (decorative; the button's text names it)
  ┌──────────────────┐
  │ ⤓  Download      │   <minnow-icon slot="start" name="download">
  └──────────────────┘

Icon-only button (the button's label names it; the icon stays decorative)
  ┌────┐
  │ ⋯  │   <minnow-button label="More actions"><minnow-icon name="more">
  └────┘

Right-to-left
  LTR:  Next  ›        RTL:  ‹  التالي       ← chevron-end mirrors; play ▶ does not

Anatomy
  :host (inline-block, 1em)  [internals: role img, name from label, when labelled; spec S1]
   └─ span part="base"
       ├─ svg part="svg" (built-in, src, library)   aria-hidden, focusable=false
       └─ slot (author <svg>, light DOM)
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

A named icon's parts need 3:1 (1.4.11); a decorative icon needs none, but every default pairing
meets 3:1 anyway.

| Pair                                       | Light       | Dark        | Needs             |
| ------------------------------------------ | ----------- | ----------- | ----------------- |
| `text` on `surface`                        | 16.64       | 15.08       | 3:1               |
| `text` on `surface-raised`                 | 15.10       | 13.60       | 3:1               |
| `text-subtle` on `surface`                 | 6.91        | 7.75        | 3:1               |
| `action-fg` on `action-bg`                 | 5.48        | 8.54        | 3:1               |
| `link` on `surface`                        | 5.48        | 8.54        | 3:1               |
| `selected-fg` on `selected-bg`             | 7.19        | 8.79        | 3:1               |
| `info-icon` on `info-bg` / on `surface`    | 5.71 / 6.43 | 7.11 / 8.34 | 3:1               |
| `success-icon` on `success-bg` / `surface` | 4.93 / 5.48 | 7.30 / 8.54 | 3:1               |
| `warning-icon` on `warning-bg` / `surface` | 4.84 / 5.29 | 8.03 / 9.50 | 3:1               |
| `danger-icon` on `danger-bg` / `surface`   | 4.53 / 5.08 | 5.12 / 5.94 | 3:1               |
| `disabled-fg` on `disabled-bg`             | 4.86        | 4.70        | Exempt (disabled) |

A 1.5 stroke at 12px is 1.125px wide; the docs advise 16px or more for a named icon, the caption
size only for decorative ones.

### 6.2 Focus indicator

None of its own: the icon is never focused. A wrapping control draws its ring
(`--minnow-focus-ring-width` 2px, `--minnow-focus-ring-color` `#047857` / `#4cc79a`).

### 6.3 Targets

| Target                        | Size                                                          |
| ----------------------------- | ------------------------------------------------------------- |
| The icon                      | None; not interactive                                         |
| An icon-only button around it | The button's: 40px default, 24px at `size="xs"` (meets 2.5.8) |

### 6.4 Also

- Forced colors: row 04 (`CanvasText`; inside a button, `ButtonText`); measured in Chromium and
  Firefox emulation; WebKit on a real Windows theme in Stage 9.
- Reduced motion: nothing moves.
- Right-to-left: row 04; mirrored and unmirrored names side by side.
- Reflow, zoom, text spacing: sized in `em`, so it follows the text.
- 1.4.1: the four tone shapes differ (circle i, circle tick, triangle, octagon), so tones aren't
  told apart by colour alone.

## 7. Theming hooks

| Custom property                      | Fallback                                           | Controls                        |
| ------------------------------------ | -------------------------------------------------- | ------------------------------- |
| `--minnow-icon-size`                 | `--minnow-size-icon` (new, approved) → 1em         | Inline and block size           |
| `--minnow-icon-color`                | `currentColor`                                     | Colour                          |
| `--minnow-icon-stroke-width`         | `--minnow-stroke-width-icon` (new, approved) → 1.5 | Built-in stroke                 |
| `--minnow-icon-vertical-align` (new) | `--minnow-space-icon-baseline` (new) → -0.125em    | Alignment in text (open item 4) |

Parts for `::part()`: `base`, `svg`. States for `:state()`: `mirrored`, `loading`, `error`,
`labelled`.

## 8. Open items for the reviewer (approved 2026-12-08 as amendments V1–V4)

1. **Add `play` and `pause`** to the built-in set (29 names). Recommendation: add them; Carousel
   draws them today and Random Content's pause-control examples need them. Alternative: Carousel
   keeps its own drawings.
2. **Field and Copy Button errors use `danger`.** Recommendation: when they move to the shared
   set, the circle-with-`!` becomes the `danger` octagon, so an error looks the same in an alert, a
   toast, and a field. Alternative: add a 30th icon, `error`, keeping today's look.
3. **One stroke weight.** Recommendation: 1.5 everywhere, so Dialog's and Toast's close and
   Carousel's chevrons thin from 1.75 to 1.5 when they migrate; Checkbox's and the menu item's
   check keep 2. Alternative: keep each component's current weight.
4. **Alignment in text.** Recommendation: `vertical-align: var(--minnow-icon-vertical-align,
var(--minnow-space-icon-baseline))`, a new semantic token `--minnow-space-icon-baseline:
-0.125em` beside `--minnow-space-icon-inline`, and a new component token (measured: centred on
   the capitals at 16px and 32px). Alternative: `vertical-align: middle` (a keyword, no token;
   measured 1.8px low at 16px).
5. **Follow-up, not an amendment:** File Upload's drop-zone icon becomes `upload` at 24px; to
   keep its 1.75px stroke it sets `--minnow-icon-stroke-width` (about 1.17) on its own, in its
   migration change.

## Build results (Stage 6, 2026-12-08)

The built styles match this spec; no visual differences. Checked by rendering the component in
Chromium (16, 24, and 48px rows, right-to-left, in text, in `minnow-button`) against Figma row 01:
the drawings match. Tests (`icon.test.ts`, "styling (Stage 6)"), in Chromium, Firefox, and WebKit:

| Check                                                                                                                               | Result                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Size 1em (12, 16, 24px); drawing fills the box; `--minnow-icon-size` and `--minnow-size-icon`                                       | Pass                                                                                                     |
| Not squeezed in a narrow flex row                                                                                                   | Pass                                                                                                     |
| `vertical-align` -0.125em (-2px at 16px); `--minnow-icon-vertical-align` overrides                                                  | Pass                                                                                                     |
| Loading, failed, and empty icons keep the 1em box                                                                                   | Pass                                                                                                     |
| Slotted `<svg>` fills the box, whatever its `width` / `height`                                                                      | Pass                                                                                                     |
| Colour `currentColor`; `--minnow-icon-color` overrides                                                                              | Pass                                                                                                     |
| Stroke 1.5 for built-ins, `--minnow-icon-stroke-width` overrides; a file keeps its own (3)                                          | Pass                                                                                                     |
| Right-to-left: the six directional built-ins and `mirror` flip (`scale: -1 1`), `play` and others don't; `:state(mirrored)` follows | Pass                                                                                                     |
| `[hidden]`                                                                                                                          | Pass                                                                                                     |
| Forced colors: CanvasText, ButtonText in a button                                                                                   | Pass in Chromium and Firefox; skipped in WebKit (its emulation keeps author colours; Stage 9 on Windows) |
| No transitions or animations                                                                                                        | Pass                                                                                                     |

Implementation notes (no visual change):

- `base` carries the classes `builtin` (the stroke token applies only there, decision K) and
  `directional` (the six mirrored built-ins). Classes, not parts: not public API.
- `:state(mirrored)` is read from the computed direction at each update and on connect. The flip
  itself is CSS (`:host(:dir(rtl))`) and follows a direction change at once; the state catches up
  at the icon's next update. Pages that style from `:state(mirrored)` and change `dir` after the
  icon renders see the old value until then.
