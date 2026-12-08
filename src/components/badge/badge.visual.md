# `minnow-badge` visual specification

**Status:** Approved 2026-12-07, before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Badge – spec mockup" (rows 00 local components, 01 tones, fills, and where badges sit, 02 corner
placement, counts, and slots, 03 attention motion, 04 theme and forced colors, 05 anatomy,
right-to-left, and zoom, then a Summary).
**Inputs:** the approved API in `badge.spec.md` (decisions I–N, with B–E, G, H carried over;
approved 2026-12-07) and `src/tokens/tokens.css` (values resolved in headless Chromium through
Playwright on 2026-12-07, `[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees;
script: the session scratchpad, `badge-tokens.mjs`).
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve 1–3" (open items 1–3, recorded as `badge.spec.md` amendments V1–V3; assumptions accepted).

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                                                        | Why                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                                                                   | `docs/decisions.md`                                                             |
| 2   | Font: the page's own (components inherit it). The mockup uses **SF Pro**; the right-to-left sample uses Noto Sans Arabic (SF Arabic isn't in the file).                                                                                                                                                           | CLAUDE.md section 4                                                             |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. A badge has no layout of its own to change; it follows its container.                                                                                                                                                                       | CLAUDE.md section 2                                                             |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (recorded in `tag.visual.md`, assumption 4). The mockup's colours are drawn from `tokens.css` and not bound to Loft variables.                                                                                              | `docs/decisions.md`                                                             |
| 5   | Info has no solid tone in `tokens.css`, so `solid` and `dot` with `variant="info"` use `--minnow-color-info-border` with `--minnow-color-text-inverse` text (6.43:1 light, 8.34:1 dark), as the spec's token table says.                                                                                          | `badge.spec.md`, Tokens                                                         |
| 6   | Soft badges have no visible edge (the border stays transparent): their tint is only 1.09–1.25:1 against the page, but the text carries the meaning (6.26:1 or more), and a visible edge is what makes a Tag. A badge reads as a label, a tag as an object.                                                        | Computed contrast, 6.1; `tag.spec.md` amendment V2                              |
| 7   | **Long text wraps** instead of running out of its container, and the corners are half the one-line height (9.75px) instead of `--minnow-radius-full`, so wrapped text doesn't run into round ends (Tag's built rule). One line still looks like a pill; counts never wrap. **New, needs approval** (open item 1). | WCAG 1.4.10 at 320px; the earlier "Badge – structure explorations" page, row 01 |
| 8   | **A corner badge draws a 2px outline in the page colour** (`--minnow-color-surface`), so it separates from what it overlaps: danger on a primary button is 1.08:1 (light) and 1.44:1 (dark) without it. **New, needs approval** (open item 2).                                                                    | Computed contrast, 6.1                                                          |
| 9   | **The attention ring sits 2px outside the badge** (`--minnow-focus-ring-offset`), not on its edge. On its edge it overlaps a solid badge of the same colour and the reduced-motion fade, which doesn't scale, can't be seen. **New, needs approval** (open item 3).                                               | Drawn in row 03                                                                 |
| 10  | The earlier "Badge – structure explorations" page (Figma) used 44px buttons and a hollow ring for "offline". The approved spec supersedes both: Minnow buttons are 40px (`size="m"`), and a dot has one shape, its meaning carried by text.                                                                       | `badge.spec.md`                                                                 |

## 1. Component overview

|                |                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Purpose        | A small, rounded label for a count or a short status, in the shared tones, that reads well inside whatever holds it                                                      |
| Primary users  | Everyone scanning lists, tables, and navigation; screen reader users hear it as part of the heading, cell, or control it's in; keyboard and touch users never land on it |
| Where it lives | After a heading ("Beta"), in table cells (statuses), inside buttons and nav items (counts), on the corner of an icon button or avatar (dots, counts)                     |
| Not            | A removable or fixed keyword (Tag), anything pressable (Button, Checkbox, Listbox), an announcement (Alert)                                                              |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

| Role           | Token                                                        | Light                                                    | Dark                                                     | Used for                           |
| -------------- | ------------------------------------------------------------ | -------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------- |
| Neutral soft   | `--minnow-color-surface-hover` / `-text`                     | `#e9ebeb` / `#18201c`                                    | `#262b29` / `#e9ebeb`                                    | No `variant`                       |
| Info soft      | `--minnow-color-info-bg` / `-fg`                             | `#ecf2fa` / `#1f4a85`                                    | `#18253a` / `#b5ccf0`                                    | `variant="info"`                   |
| Success soft   | `--minnow-color-success-bg` / `-fg`                          | `#e8f6ef` / `#055a41`                                    | `#12291f` / `#9eddbf`                                    | `variant="success"`                |
| Warning soft   | `--minnow-color-warning-bg` / `-fg`                          | `#fdf4e3` / `#714700`                                    | `#2e2411` / `#f0cb7a`                                    | `variant="warning"`                |
| Danger soft    | `--minnow-color-danger-bg` / `-fg`                           | `#fcefee` / `#a8281f`                                    | `#3a1b19` / `#ff958d`                                    | `variant="danger"`                 |
| Neutral solid  | `--minnow-color-neutral-solid-bg` / `-fg`                    | `#1d2120` / `#ffffff`                                    | `#e9ebeb` / `#141716`                                    | `solid`, `dot`                     |
| Info solid     | `--minnow-color-info-border` / `--minnow-color-text-inverse` | `#2a5ea8` / `#ffffff`                                    | `#8fb2e8` / `#141716`                                    | `solid`, `dot` (assumption 5)      |
| Success solid  | `--minnow-color-success-solid-bg` / `-fg`                    | `#047857` / `#ffffff`                                    | `#4cc79a` / `#141716`                                    | `solid`, `dot`                     |
| Warning solid  | `--minnow-color-warning-solid-bg` / `-fg`                    | `#966000` / `#ffffff`                                    | `#e5b550` / `#141716`                                    | `solid`, `dot`                     |
| Danger solid   | `--minnow-color-danger-solid-bg` / `-fg`                     | `#c93a31` / `#ffffff`                                    | `#ee6b62` / `#141716`                                    | `solid`, `dot`                     |
| Ring           | `--minnow-color-border`; tone `-<tone>-border`               | `#848b8e`; tones `#2a5ea8` `#047857` `#966000` `#c93a31` | `#737b78`; tones `#8fb2e8` `#4cc79a` `#e5b550` `#ee6b62` | `attention`                        |
| Corner outline | `--minnow-color-surface`                                     | `#ffffff`                                                | `#141716`                                                | `corner` (open item 2)             |
| Page (context) | `--minnow-color-surface` / `-surface-raised`                 | `#ffffff` / `#f3f4f4`                                    | `#141716` / `#1d2120`                                    | Behind badges                      |
| Focus          | —                                                            | —                                                        | —                                                        | Not used: a badge is never focused |

### 2.2 Typography

| Role     | Used for           | Token prefix               | Size            | Weight | Line height   | Letter spacing |
| -------- | ------------------ | -------------------------- | --------------- | ------ | ------------- | -------------- |
| Label sm | Badge text, counts | `--minnow-type-label-sm-*` | 0.875rem (14px) | 500    | 1.25 (17.5px) | normal         |

Counts use tabular digits (`font-variant-numeric: tabular-nums`), so "11" and "99" are the same
width. The badge sets its own line height from the role, so a page's body line height doesn't
make it, or the button it sits in, taller (CLAUDE.md section 5, "Button (sizes)").

### 2.3 Spacing

| Token                        | Value | Where                                                                                          |
| ---------------------------- | ----- | ---------------------------------------------------------------------------------------------- |
| `--minnow-space-1`           | 4px   | Inline padding (inside the 1px edge); gap between a slotted icon and the text; bounce distance |
| `--minnow-space-2`           | 8px   | Dot diameter                                                                                   |
| `--minnow-focus-ring-offset` | 2px   | Ring offset outside the badge (open item 3)                                                    |
| —                            | 0     | Block padding: one line (17.5px) plus the 1px edge each side is 19.5px                         |

### 2.4 Radius, borders, shadows, elevation

| Item           | Token                                  | Value            | Where                                                       |
| -------------- | -------------------------------------- | ---------------- | ----------------------------------------------------------- |
| Badge radius   | half the one-line height (open item 1) | 9.75px           | `base`: a pill on one line, rounded corners when text wraps |
| Dot radius     | `--minnow-radius-full`                 | 9999px           | `base` with `dot`                                           |
| Edge           | `--minnow-border-width`                | 1px, transparent | `base`; drawn only in forced colors                         |
| Ring           | 2 × `--minnow-border-width`            | 2px              | `ring`                                                      |
| Corner outline | 2 × `--minnow-border-width`            | 2px              | `base` with `corner` (open item 2)                          |
| Minimum size   | the one-line height plus the edges     | 19.5 × 19.5px    | One character is a circle                                   |

Elevation: none. A badge is flat text; no shadow (also avoids the forced-colors shadow defect,
CLAUDE.md section 5).

### 2.5 Iconography

| Icon   | Where                 | Size                      | Colour                                     |
| ------ | --------------------- | ------------------------- | ------------------------------------------ |
| Author | `start` / `end` slots | 0.875em (12.25px) in docs | `currentColor` (badge text); `aria-hidden` |

The component draws no icons of its own.

## 3. Component states

A badge isn't interactive, so it has no hover, focus, active, or disabled state.

| State                          | `base`                                                                         | `ring`                                                            | Notes                                           |
| ------------------------------ | ------------------------------------------------------------------------------ | ----------------------------------------------------------------- | ----------------------------------------------- |
| Default (soft)                 | Tone tint, tone text, transparent edge                                         | —                                                                 | Neutral when no `variant`                       |
| Solid                          | Solid tone fill, solid text                                                    | —                                                                 | `solid`                                         |
| Dot                            | 8px circle, solid tone; text visually hidden                                   | —                                                                 | `dot`; the read text is `label` or slotted text |
| Count                          | Formatted number                                                               | —                                                                 | `count`; tabular digits                         |
| Capped                         | Overflow text ("99+"), `aria-hidden`; full count or `label` read               | —                                                                 | `:state(capped)`                                |
| Empty                          | Not rendered (`display: none`)                                                 | —                                                                 | `count` 0 without `show-zero`: `:state(empty)`  |
| Corner                         | Placed on its containing block's corner, 2px page-colour outline (open item 2) | follows                                                           | `corner`; `pointer-events: none`                |
| Attention: pulse               | Unchanged                                                                      | 2px outside the badge, scale 1 → 1.6, opacity 0.6 → 0, three runs | `attention="pulse"`                             |
| Attention: bounce              | Up 4px and back, three runs                                                    | —                                                                 | `attention="bounce"`                            |
| Reduced motion                 | Doesn't move                                                                   | Fades 0 → 0.8 → 0 at scale 1, three runs                          | Both values                                     |
| Wrapped (long text)            | Grows taller; corners 9.75px (open item 1)                                     | —                                                                 | Never a count                                   |
| Hover, focus, active, disabled | None of its own                                                                | —                                                                 | Not interactive                                 |
| Loading, error                 | None of its own                                                                | —                                                                 | A tone is not a validity state                  |

Motion: `--minnow-motion-duration-loop` (1.5s) × 3 with `--minnow-motion-easing`; bounce comes down
with `ease-in` and rests for the last third of each run. Reduced motion swaps both for the ring
fade (`docs/theming.md` section 5, second exception).

## 4. Layout and variants

### 4.1 Breakpoints

| Context | Width      | Layout                                                                            |
| ------- | ---------- | --------------------------------------------------------------------------------- |
| Desktop | ≥ 1024px   | Inline with its container's text                                                  |
| Tablet  | 768–1023px | As desktop                                                                        |
| Mobile  | 320–767px  | A long status wraps inside the badge (open item 1); counts and dots are unchanged |

No breakpoints or container queries: a badge is inline content with `max-inline-size: 100%`.

### 4.2 Variants

| Variant                           | What changes                                                                    | How                                                               |
| --------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Neutral                           | Default colours                                                                 | No `variant`                                                      |
| Info / Success / Warning / Danger | Fill and text                                                                   | `variant`; token-only `:host([variant='…'])` blocks               |
| Solid                             | The tone's solid pair                                                           | `solid`                                                           |
| Dot                               | 8px solid circle, text hidden                                                   | `dot`                                                             |
| Corner                            | Absolute on the containing block's corner, outline                              | `corner`                                                          |
| Light / dark                      | Token values                                                                    | `data-minnow-theme`, `prefers-color-scheme`                       |
| Density                           | Padding, gap, type (never below the label-sm role in docs)                      | Component tokens; no `size` attribute                             |
| Right-to-left                     | The badge follows text at the inline end; the corner mirrors to the top-left    | Logical properties; `:host(:dir(rtl))` for the corner `translate` |
| Forced colors                     | `Canvas` badge, `CanvasText` text and edge; dot `CanvasText`; ring `CanvasText` | `@media (forced-colors: active)` after the variant blocks         |
| 200% zoom                         | Everything doubles                                                              | rem-based tokens                                                  |

## 5. Wireframe

```text
Soft badge, one line (19.5px tall), inline start → end
╭─────────────────╮
│ 4 [start] 4 Beta 4 │   part="base" (1px transparent edge outside the 4px padding)
╰─────────────────╯

Count, one character: a circle (19.5 × 19.5)      Capped: shown "99+" aria-hidden,
  ╭───╮                                            read "125 unread" (label) visually hidden
  │ 3 │                                            ╭─────╮
  ╰───╯                                            │ 99+ │
                                                   ╰─────╯
Dot: ● 8px, text visually hidden

Corner (target has position: relative)
        ╭──╮   ← centred on the block-start, inline-end corner,
  ┌─────│3 │       2px page-colour outline (open item 2)
  │  🔔 ╰──╯
  │        │
  └────────┘

Pulse (part="ring", 2px outside the badge)       Bounce (base moves up 4px)
   ◜‾‾‾‾◝                                          ╭───╮ ↑4px
  (  ╭───╮ )  scale 1 → 1.6, fades                 │ 3 │
   ◟ ╰───╯◞                                        ╰───╯

Narrow (320px): a long status wraps; corners 9.75px
╭────────────────────────────────╮
│ Partially refunded, awaiting   │
│ bank confirmation              │
╰────────────────────────────────╯
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                              | Light                             | Dark                              | Needs                             |
| ----------------------------------------------------------------- | --------------------------------- | --------------------------------- | --------------------------------- |
| Soft text — neutral / info / success / warning / danger           | 13.90 / 7.85 / 7.41 / 7.38 / 6.26 | 12.02 / 9.42 / 9.94 / 9.83 / 7.36 | 4.5:1                             |
| Solid text — neutral / info / success / warning / danger          | 16.27 / 6.43 / 5.48 / 5.29 / 5.08 | 15.08 / 8.34 / 8.54 / 9.50 / 5.94 | 4.5:1                             |
| Dot on `surface` — neutral / info / success / warning / danger    | 16.27 / 6.43 / 5.48 / 5.29 / 5.08 | 15.08 / 8.34 / 8.54 / 9.50 / 5.94 | 3:1 (1.4.11)                      |
| Dot on `surface-raised`                                           | 14.77 / 5.84 / 4.98 / 4.80 / 4.61 | 13.60 / 7.52 / 7.70 / 8.57 / 5.36 | 3:1                               |
| Ring on `surface` — neutral / info / success / warning / danger   | 3.46 / 6.43 / 5.48 / 5.29 / 5.08  | 4.15 / 8.34 / 8.54 / 9.50 / 5.94  | decorative (motion), shown anyway |
| Soft tint against the page — neutral / tones                      | 1.20 / 1.09–1.13                  | 1.25 / 1.16–1.18                  | not required (assumption 6)       |
| Danger solid on a primary button (`action-bg`), no outline        | 1.08                              | 1.44                              | — (open item 2)                   |
| Danger solid on a default button (`neutral-solid-bg`), no outline | 3.20                              | 2.54                              | —                                 |
| Corner outline (`surface`) against danger solid                   | 5.08                              | 5.94                              | separates the badge (open item 2) |

### 6.2 Focus indicator

None: a badge is never focused. A badge inside a control doesn't change the control's focus ring.

### 6.3 Targets

| Target                    | Size                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| The badge                 | None of its own; not interactive                                                                           |
| A control holding a badge | Unchanged: the badge doesn't grow a 40px button (Stage 7 test), and a corner badge takes no pointer events |

### 6.4 Also

- Forced colors: row 04; tones collapse to `CanvasText`, so the docs say a tone's meaning must be
  in the words (WCAG 1.4.1).
- Reduced motion: no movement or scaling; the ring fades in place.
- Right-to-left: logical properties; the corner mirrors.
- Reflow: wraps at 320px (open item 1).
- Text spacing (1.4.12): no fixed heights.

## 7. Theming hooks

| Custom property                                                                | Fallback                                                                           | Controls                     |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ---------------------------- |
| `--minnow-badge-bg`                                                            | `--minnow-color-surface-hover`; tones `-<tone>-bg`; `solid` / `dot` the solid pair | Fill                         |
| `--minnow-badge-fg`                                                            | `--minnow-color-text`; tones `-<tone>-fg`; `solid` the solid pair                  | Text                         |
| `--minnow-badge-border-color`                                                  | `transparent`                                                                      | Edge                         |
| `--minnow-badge-border-width`                                                  | `--minnow-border-width`                                                            | Edge                         |
| `--minnow-badge-radius`                                                        | half the one-line height (open item 1; was `--minnow-radius-full`)                 | Corners                      |
| `--minnow-badge-padding-inline`                                                | `--minnow-space-1`                                                                 | Inline padding               |
| `--minnow-badge-gap`                                                           | `--minnow-space-1`                                                                 | Icon to text                 |
| `--minnow-badge-font-size` (`-line-height`, `-font-weight`, `-letter-spacing`) | `--minnow-type-label-sm-*`                                                         | Text                         |
| `--minnow-badge-dot-size`                                                      | `--minnow-space-2`                                                                 | Dot                          |
| `--minnow-badge-pulse-color`                                                   | `--minnow-color-border`; tones `-<tone>-border`                                    | Ring                         |
| `--minnow-badge-bounce-distance`                                               | `--minnow-space-1`                                                                 | Hop                          |
| `--minnow-badge-ring-offset` (new)                                             | `--minnow-focus-ring-offset`                                                       | Ring gap (open item 3)       |
| `--minnow-badge-corner-outline-color` (new)                                    | `--minnow-color-surface`                                                           | Corner outline (open item 2) |
| `--minnow-badge-corner-outline-width` (new)                                    | 2 × `--minnow-border-width`                                                        | Corner outline (open item 2) |

Parts for `::part()`: `base`, `ring`. States for `:state()`: `empty`, `capped`.

## 8. Open items for the reviewer

1. **Long text wraps (amends the spec's radius fallback).** A status longer than its container
   wraps inside the badge (`max-inline-size: 100%`), and `--minnow-badge-radius` falls back to half
   the one-line height (9.75px) instead of `--minnow-radius-full`, so one line is still a pill and
   wrapped text has rounded corners. Counts don't wrap. Recommendation: adopt (WCAG 1.4.10 at
   320px). Alternative: never wrap and let long statuses overflow or truncate, which hides text.
2. **Corner outline (new tokens).** A `corner` badge draws a 2px outline in the page colour
   (`--minnow-badge-corner-outline-color` → `--minnow-color-surface`,
   `--minnow-badge-corner-outline-width` → 2 × `--minnow-border-width`), drawn with `outline`, not
   a shadow, so forced colors keep it. Without it, danger on a primary button is 1.08:1 / 1.44:1.
   Recommendation: adopt. Alternative: no outline, and the docs warn against corner badges on
   filled controls of a similar colour.
3. **Ring offset (new token).** The attention ring sits `--minnow-badge-ring-offset` (→
   `--minnow-focus-ring-offset`, 2px) outside the badge, as a focus ring does, instead of on its
   edge. Recommendation: adopt; on the edge, the reduced-motion fade is invisible on solid badges.
   Alternative: keep the ring on the edge and scale it under reduced motion too, which breaks
   "nothing scales".
4. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in
   `tag.visual.md` and `file-upload.visual.md`).
