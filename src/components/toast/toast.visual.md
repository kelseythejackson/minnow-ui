# `minnow-toast` visual specification

**Status:** Approved 2026-12-07 (Stage 2b done), before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Toast – spec mockup" (rows 00 local components, 01 layouts and tones, 02 states, 03 stacking
and placement, 04 theme and forced colors, 05 anatomy, right-to-left, and over a modal dialog,
then a Summary).
**Inputs:** the approved API in `toast.spec.md` (decisions A–J, approved 2026-12-07) and
`src/tokens/tokens.css` (values resolved in headless Chromium through Playwright on 2026-12-07,
`[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees; script: the session
scratchpad, `toast-tokens.mjs`).
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve both" (open items 1 and 2, each the
recommended option; recorded in `toast.spec.md` as amendments V1–V2). Open item 3 stays a
follow-up. Icon and close alignment on the first line (assumption 5) changed at the reviewer's
request the same day.

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Why                                              |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                                                                                                                                                                                                                                                | `docs/decisions.md`                              |
| 2   | Font: the page's own (the message inherits it). The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                                                                                                                                                                                                                                                                       | CLAUDE.md section 4                              |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. The narrow layout starts below `40em` (640px), the utilities' `sm` breakpoint, measured on the viewport (the region is fixed to the viewport, so a container query has nothing to measure).                                                                                                                                                                                                                              | `src/utilities/layout.css`; spec "Narrow layout" |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (recorded in `file-upload.visual.md` and `tag.visual.md`). Layers are bound to Loft variables only where values match.                                                                                                                                                                                                                                                                                   | `docs/decisions.md`                              |
| 5   | The toast's layout follows Alert's: icon at the inline start, then the heading and message; the close button at the inline end. **The icon and the close button are centred on the first line of text**: the icon's box is one line tall (`1lh` of that line: 24px for a message line, 20px when the heading comes first), and the close button's 24px box is centred on the same line; actions in a row under the message, aligned with the text's start.                                     | Consistency with `minnow-alert`                  |
| 6   | The close button follows Dialog's close button (24×24 minimum, 16px × icon, `--minnow-radius-button`, pulled 4px into the inline-end padding; not pulled at the block start, so it stays centred on the first line) except its hover: **the button fills with the toast's text colour and the × takes the toast's background**, as Tag's remove button (Tag V1). Dialog's `--minnow-color-surface-hover` is 1.06–1.13:1 against every toast background. **New, needs approval** (open item 1). | Computed contrast, section 6.1                   |
| 7   | **Reduced motion: toasts appear and leave at once, with no fade.** The spec says the slide becomes an opacity fade, but `tokens.css` sets both motion durations to `0ms` under `prefers-reduced-motion` ("no transitions at all"), and Progress's fade uses the loop duration, which a toast doesn't have. **New, needs approval** (open item 2, amends the spec's text).                                                                                                                      | `tokens.css` reduced-motion block                |
| 8   | Action buttons in every example are `<minnow-button size="s">` (32px, the default dark variant). The docs recommend that; the toast doesn't style its `actions` slot beyond the gap.                                                                                                                                                                                                                                                                                                           | Author content; spec "Slots"                     |
| 9   | Neutral toasts have no icon (spec: "none when neutral"). Tones use Alert's four icon shapes at 16px.                                                                                                                                                                                                                                                                                                                                                                                           | `alert.ts` icons                                 |
| 10  | `:state(paused)` changes nothing visible by default; it is a hook for authors (the spec left the countdown bar out).                                                                                                                                                                                                                                                                                                                                                                           | `toast.spec.md`, "Considered and left out"       |
| 11  | The earlier "Toast – structure explorations" page (Figma) proposed a 44×44 Dismiss, a time-left line, a "Show 2 more" control for the queue, a progress toast, and a notification history. The approved spec supersedes them: a 24×24 close target (WCAG 2.5.8), no countdown, queued toasts hidden until their turn, and no progress or history (non-goals).                                                                                                                                  | `toast.spec.md`                                  |

## 1. Component overview

|                |                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A short message about something that just happened, shown in one corner of the screen, announced without moving focus, and closed by itself unless it holds an action           |
| Primary users  | Anyone who just did something on the page; screen reader users (announced, landmark), keyboard users (F8, Escape), touch users (24×24 close target, full-width on phones)       |
| Where it lives | One `minnow-toast-region` per page, fixed to a corner above page content (and inside an open modal dialog)                                                                      |
| Not            | Form or section errors (`minnow-alert` in place), decisions (`minnow-alert-dialog`), banners (`minnow-alert` in the page), progress (`minnow-progress`), a notification history |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

| Role                | Token                                                        | Light                                         | Dark                                          | Used for                                        |
| ------------------- | ------------------------------------------------------------ | --------------------------------------------- | --------------------------------------------- | ----------------------------------------------- |
| Neutral (default)   | `--minnow-color-surface-raised` / `-text` / `-border`        | `#f3f4f4` / `#18201c` / `#848b8e`             | `#1d2120` / `#e9ebeb` / `#737b78`             | Background / text and × / edge                  |
| Info                | `--minnow-color-info-bg` / `-fg` / `-border` / `-icon`       | `#ecf2fa` / `#1f4a85` / `#2a5ea8` / `#2a5ea8` | `#18253a` / `#b5ccf0` / `#8fb2e8` / `#8fb2e8` | `variant="info"`                                |
| Success             | `--minnow-color-success-bg` / `-fg` / `-border` / `-icon`    | `#e8f6ef` / `#055a41` / `#047857` / `#047857` | `#12291f` / `#9eddbf` / `#4cc79a` / `#4cc79a` | `variant="success"`                             |
| Warning             | `--minnow-color-warning-bg` / `-fg` / `-border` / `-icon`    | `#fdf4e3` / `#714700` / `#966000` / `#966000` | `#2e2411` / `#f0cb7a` / `#e5b550` / `#e5b550` | `variant="warning"`                             |
| Error (danger)      | `--minnow-color-danger-bg` / `-fg` / `-border` / `-icon`     | `#fcefee` / `#a8281f` / `#c93a31` / `#c93a31` | `#3a1b19` / `#ff958d` / `#ee6b62` / `#ee6b62` | `variant="danger"`                              |
| Focus               | `--minnow-focus-ring-color`                                  | `#047857`                                     | `#4cc79a`                                     | Ring on the close button (and author's buttons) |
| Action (author's)   | `--minnow-color-neutral-solid-bg` / `-fg` (Button's default) | `#1d2120` / `#ffffff`                         | `#e9ebeb` / `#141716`                         | `minnow-button` in `actions` (assumption 8)     |
| Page (context only) | `--minnow-color-surface`                                     | `#ffffff`                                     | `#141716`                                     | Behind the region                               |
| Primary, accent     | —                                                            | —                                             | —                                             | Not used                                        |

### 2.2 Typography

| Role      | Used for            | Token prefix               | Size                      | Weight | Line height              | Letter spacing |
| --------- | ------------------- | -------------------------- | ------------------------- | ------ | ------------------------ | -------------- |
| Label md  | `heading` part      | `--minnow-type-label-md-*` | 1rem (16px)               | 500    | 1.25 (20px)              | 0              |
| Inherited | Message (`content`) | — (page font)              | 1rem (16px) in the mockup | 400    | 1.5 (24px) in the mockup | 0              |

The message inherits the page's font, size, and line height, as Alert's does; the mockup draws
the body-md values (`--minnow-type-body-md-*`: 1rem, 400, 1.5).

### 2.3 Spacing

| Token              | Value | Where                                                                                    |
| ------------------ | ----- | ---------------------------------------------------------------------------------------- |
| `--minnow-space-4` | 16px  | Toast padding (all sides); region inset from the viewport edges                          |
| `--minnow-space-3` | 12px  | Gap between icon, text, and close button; between the message and the actions row        |
| `--minnow-space-2` | 8px   | Between toasts in the region; between action buttons                                     |
| `--minnow-space-1` | 4px   | Between the heading and the message; the close button's negative margin into the padding |

### 2.4 Radius, borders, shadows, elevation

| Item         | Token                    | Value                                                                                | Where          |
| ------------ | ------------------------ | ------------------------------------------------------------------------------------ | -------------- |
| Toast radius | `--minnow-radius-panel`  | 14px                                                                                 | Toast (`base`) |
| Close radius | `--minnow-radius-button` | 6px                                                                                  | Close button   |
| Border       | `--minnow-border-width`  | 1px                                                                                  | Toast edge     |
| Shadow       | `--minnow-shadow-raised` | light `0 1px 2px / 8%, 0 10px 28px / 16%`; dark `0 1px 2px / 40%, 0 10px 28px / 60%` | Toast          |
| Width        | `--minnow-size-toast`    | 24rem (384px), never more than the viewport minus the insets                         | Each toast     |

Elevation: raised (the highest Minnow level). A toast floats over the page and must separate from
whatever is under it; the neutral background is only 1.10:1 against a white page, so its shape
comes from the edge (3.46:1) and the shadow. Forced colors: no shadow (set directly).

### 2.5 Iconography

| Icon      | Where                   | Size                                                                                               | Colour                                                                   |
| --------- | ----------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Tone icon | `icon` part, first line | 16×16 (`--minnow-control-size`), centred in a box one first-line tall (24px message, 20px heading) | `--minnow-toast-icon-color` → tone icon                                  |
| ×         | `close` part            | 16×16 in the 24×24 button                                                                          | `--minnow-toast-close-color` (new) → toast text; hover: toast background |

House style: outline, 16×16 viewBox, 1.5 stroke, round caps, `currentColor`, `aria-hidden`. The
four tone icons are Alert's shapes (circle-i, circle-check, triangle, octagon-×), so the tone is
never colour alone. The × is Dialog's. Neither mirrors in right-to-left.

## 3. Component states

| State                 | Toast (`base`)                                                               | Close button (`close`)                                                        | Notes                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Default               | Tone background, text, 1px edge, raised shadow                               | Transparent, × in toast text colour                                           | Timed (6s) unless `actions` has content                                                                                                    |
| Hover (toast)         | Unchanged                                                                    | —                                                                             | Pauses every timer (`:state(paused)`, no visible change, assumption 10)                                                                    |
| Hover (close)         | Unchanged                                                                    | Filled with the toast's text colour; × in the toast background (assumption 6) | Pointer only (`@media (hover: hover)`)                                                                                                     |
| Focus (focus-visible) | Unchanged                                                                    | 2px ring, 2px offset, `--minnow-focus-ring-color`, 6px radius                 | The ring stays inside the toast's padding (4px past a button pulled 4px in at the inline end; 1px clear of the padding at the block start) |
| Active (pressed)      | Unchanged                                                                    | As hover                                                                      |                                                                                                                                            |
| Disabled              | None of its own                                                              | —                                                                             | A toast has nothing to disable; close it instead                                                                                           |
| Loading               | None of its own                                                              | —                                                                             | Progress is a non-goal                                                                                                                     |
| Error                 | `variant="danger"`, usually with `assertive`                                 | —                                                                             | A tone, not a validity state                                                                                                               |
| With heading          | Heading (label md) above the message, 4px apart                              | —                                                                             | The close button's name uses the heading (decision G)                                                                                      |
| With actions          | Actions row under the message, 12px below                                    | —                                                                             | Never times out                                                                                                                            |
| Queued                | Not drawn (`display: none` until its turn)                                   | —                                                                             | `:state(queued)`                                                                                                                           |
| Entering / leaving    | Slides 16px from the region's edge and fades in, 200ms; leaves fading, 200ms | —                                                                             | Reduced motion: at once (assumption 7)                                                                                                     |
| Focus moved by F8     | Unchanged                                                                    | Ring on the first action, else the close button                               | Drawn in row 02                                                                                                                            |

Motion: enter is `translate` on the block axis (from below at bottom placements, from above at
top) plus `opacity`, over `--minnow-toast-motion-duration` → `--minnow-motion-duration-medium`
(200ms) with `--minnow-motion-easing` (`cubic-bezier(0.2, 0.9, 0.1, 1)`); leave is `opacity`
only, same duration, then `display: none`. The close button's colours ease over
`--minnow-motion-duration-short` (120ms). Under `prefers-reduced-motion` both durations are 0
(assumption 7).

## 4. Layout and variants

### 4.1 Breakpoints

| Context | Width      | Layout                                                                                                                             |
| ------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Desktop | ≥ 1024px   | Toasts 384px wide in the chosen corner, 16px from the edges; stack grows away from the edge                                        |
| Tablet  | 640–1023px | As desktop                                                                                                                         |
| Mobile  | < 640px    | Region spans the viewport minus 16px each side, at the top or bottom edge (`*-start`, `*-center`, `*-end` all span); messages wrap |

### 4.2 Variants

| Variant                           | What changes                                                                                                                                    | How                                                       |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Neutral                           | Default colours, no icon                                                                                                                        | No `variant`                                              |
| Info / Success / Warning / Danger | Background, text, edge, icon                                                                                                                    | `variant`; token-only `:host([variant='…'])` blocks       |
| Placement                         | Corner or edge centre; newest last in the DOM and visually (nearest the edge at bottom placements)                                              | `placement` on the region                                 |
| Light / dark                      | Token values                                                                                                                                    | `data-minnow-theme`, `prefers-color-scheme`               |
| Density                           | Padding, gaps, width (close target never below 24px)                                                                                            | Component tokens                                          |
| Right-to-left                     | Icon at the inline start (right), close at the inline end (left); `*-end` placements on the left                                                | Logical properties and insets                             |
| Forced colors                     | `Canvas` / `CanvasText` toast with a `CanvasText` edge; icon `CanvasText`; × `ButtonText`; close hover `Highlight` / `HighlightText`; no shadow | `@media (forced-colors: active)` after the variant blocks |
| 200% zoom                         | Toast doubles (768px) and the narrow layout takes over at 640 CSS px viewport                                                                   | rem-based tokens; `em` breakpoint                         |
| Inside a modal dialog             | No visual change: same corner, drawn above the dialog and its backdrop                                                                          | Decision E (the region moves and is shown again)          |

## 5. Wireframe

```text
Toast with icon, heading, message, and actions (384px, inline start → end)
╭──────────────────────────────────────────────────╮
│ 16                                            16 │
│  (i) 12 Heading text                    12 [×]   │  [×] = part="close", 24×24, centred on the first line, pulled 4px in at the end
│         4                                        │
│         Message text wraps here and stays        │
│         aligned with the heading.                │
│         12                                       │
│         [ Undo ] 8 [ View ]                      │  part="actions": minnow-button size="s"
│ 16                                               │
╰──────────────────────────────────────────────────╯
 part="base"   (i) = part="icon", 16px centred on the first line
               part="message" (role=status) wraps heading + content

Neutral, message only (no icon)
╭──────────────────────────────────────────────────╮
│ Draft saved.                               [×]   │
╰──────────────────────────────────────────────────╯

Region, placement="bottom-end" (desktop), max=3, newest last
                                   ╭──────────────────────╮
                                   │ Order #10419 shipped │
                                   ╰──────────────────────╯
                                    8
                                   ╭──────────────────────╮
                                   │ Order #10420 paid    │
                                   ╰──────────────────────╯
                                    8
                                   ╭──────────────────────╮
                                   │ Order #10421 placed  │  ← newest, nearest the edge
                                   ╰──────────────────────╯
                                    16 to the viewport edge, 16 to the inline end

Narrow (< 640px), bottom: full width minus 16px each side
│16╭──────────────────────────────────╮16│
│  │ (✓) Changes saved. Receipts will  │  │
│  │     go to you from your next…  [×]│  │
│  ╰──────────────────────────────────╯  │
│16                                      │

Focus on the close button (ring 2px, offset 2px; stays inside the 16px padding)
│ … message                       ┌╌╌╌┐  │
│                                 ╎[×]╎  │
│                                 └╌╌╌┘  │
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                                     | Light                            | Dark                             | Needs                                   |
| ------------------------------------------------------------------------ | -------------------------------- | -------------------------------- | --------------------------------------- |
| Text on toast — neutral                                                  | 15.10                            | 13.60                            | 4.5:1                                   |
| Text on toast — info / success / warning / danger                        | 7.85 / 7.41 / 7.38 / 6.26        | 9.42 / 9.94 / 9.83 / 7.36        | 4.5:1                                   |
| Icon on toast — info / success / warning / danger                        | 5.71 / 4.93 / 4.84 / 4.53        | 7.11 / 7.30 / 8.03 / 5.12        | 3:1 (graphic)                           |
| × on toast (toast text colour)                                           | as text: ≥ 6.26                  | as text: ≥ 7.36                  | 3:1                                     |
| Close hover fill against toast (text colour on background, assumption 6) | ≥ 6.26                           | ≥ 7.36                           | perceptible                             |
| × on the hover fill (background on text colour)                          | ≥ 6.26                           | ≥ 7.36                           | 3:1                                     |
| Close hover with `surface-hover` (Dialog's, not used)                    | 1.06–1.10                        | 1.06–1.13                        | perceptible: fails, hence assumption 6  |
| Focus ring on toast — neutral / info / success / warning / danger        | 4.98 / 4.87 / 4.93 / 5.02 / 4.89 | 7.70 / 7.29 / 7.30 / 7.22 / 7.36 | 3:1                                     |
| Toast edge on page — neutral / info / success / warning / danger         | 3.46 / 6.43 / 5.48 / 5.29 / 5.08 | 4.15 / 8.34 / 8.54 / 9.50 / 5.94 | not required; gives the toast its shape |
| Toast background on page — all                                           | 1.09–1.13                        | 1.11–1.18                        | — (edge and shadow give the shape)      |
| Action button (Button default) on toast — all                            | 14.45–14.90                      | 12.75–13.60                      | 3:1 (component)                         |
| Action label on button                                                   | 16.27                            | 15.08                            | 4.5:1                                   |

### 6.2 Focus indicator

- Close button: `outline: 2px solid` through `--minnow-toast-focus-ring-color` (new, open item 1)
  → `--minnow-focus-ring-color`, `outline-offset: 2px`, following its 6px radius (Dialog's rule).
- 3:1 or more against every toast background, light and dark (6.1); the ring sits on the toast,
  never on the page.
- Action buttons draw their own ring (Button's), on the same toast backgrounds.
- Forced colors: the browser forces the outline colour; the ring still shows.

### 6.3 Targets

| Target                              | Size                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Close button                        | 24×24 (`--minnow-toast-close-size`, new → `--minnow-target-size-min`)                                                  |
| Action buttons (author's, size `s`) | 32px tall, width from the label                                                                                        |
| Spacing between close and actions   | The actions row starts 12px below the message, so the close button (top row) and the actions never share a 24px circle |
| Between toasts                      | 8px; each toast's close button is ≥ 16px from the next toast's                                                         |

### 6.4 Also

- Forced colors: section 4.2. Tones collapse to `CanvasText`; the icon shape carries the tone and
  the docs say the meaning must be in the words (Alert decision F).
- Reduced motion: no movement and no fade (assumption 7).
- Right-to-left: logical properties and insets; icons not mirrored.
- Reflow (1.4.10): full width below 640px; long messages wrap, never truncate.
- Text spacing (1.4.12): no fixed heights; the toast grows.
- Focus not obscured (2.4.11): on phones the region covers the bottom (or top) of the screen;
  drawn at 320px in row 03 next to a focused field, which it leaves visible when `placement`
  puts it on the other edge. Stage 9 found the region could hide a focused field entirely;
  amendment S1 (spec) draws the region at the other edge while it would, with no other visual
  change (not drawn in Figma: the same toast at the top edge).

## 7. Theming hooks

| Custom property                                                                        | Fallback                                            | Controls                       |
| -------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------ |
| `--minnow-toast-bg`                                                                    | `--minnow-color-surface-raised`; tones `-<tone>-bg` | Background                     |
| `--minnow-toast-fg`                                                                    | `--minnow-color-text`; tones `-<tone>-fg`           | Text                           |
| `--minnow-toast-border-color`                                                          | `--minnow-color-border`; tones `-<tone>-border`     | Edge                           |
| `--minnow-toast-icon-color`                                                            | `--minnow-color-<tone>-icon`                        | Icon                           |
| `--minnow-toast-radius`                                                                | `--minnow-radius-panel`                             | Corners                        |
| `--minnow-toast-shadow`                                                                | `--minnow-shadow-raised`                            | Elevation                      |
| `--minnow-toast-padding`                                                               | `--minnow-space-4`                                  | Inner spacing                  |
| `--minnow-toast-gap`                                                                   | `--minnow-space-3`                                  | Icon, text, close; actions row |
| `--minnow-toast-inline-size`                                                           | `--minnow-size-toast` (24rem, decision J)           | Width                          |
| `--minnow-toast-region-gap`                                                            | `--minnow-space-2`                                  | Between toasts                 |
| `--minnow-toast-region-inset`                                                          | `--minnow-space-4`                                  | Distance from the viewport     |
| `--minnow-toast-motion-duration`                                                       | `--minnow-motion-duration-medium`                   | Enter and leave                |
| `--minnow-toast-heading-font-size` (`-line-height`, `-font-weight`, `-letter-spacing`) | `--minnow-type-label-md-*`                          | Heading                        |
| `--minnow-toast-close-color` (new)                                                     | `--minnow-toast-fg`                                 | ×                              |
| `--minnow-toast-close-bg-hover` (new)                                                  | `--minnow-toast-fg`                                 | Close hover / active fill      |
| `--minnow-toast-close-color-hover` (new)                                               | `--minnow-toast-bg`                                 | × on hover / active            |
| `--minnow-toast-close-size` (new)                                                      | `--minnow-target-size-min`                          | Close target                   |
| `--minnow-toast-focus-ring-color` (new)                                                | `--minnow-focus-ring-color`                         | Close focus ring               |

Parts for `::part()`: region `base`; toast `base`, `icon`, `message`, `heading`, `content`,
`actions`, `close`. States for `:state()`: toast `paused`, `queued`; region `in-dialog`, `flipped`.

## 8. Open items for the reviewer

1. **Close button tokens and hover (amends the spec's tokens).** The approved token table has no
   close-button tokens. Add `--minnow-toast-close-color` → `--minnow-toast-fg`,
   `--minnow-toast-close-bg-hover` → `--minnow-toast-fg`, `--minnow-toast-close-color-hover` →
   `--minnow-toast-bg`, `--minnow-toast-close-size` → `--minnow-target-size-min`, and
   `--minnow-toast-focus-ring-color` → `--minnow-focus-ring-color`: the hover fills the button
   with the text colour and draws the × in the background (≥ 6.26:1), as Tag's remove button.
   Dialog's `surface-hover` is 1.06–1.13:1 on every toast. Forced colors: `Highlight` /
   `HighlightText`. Recommendation: adopt. Alternative: Dialog's `surface-hover` with no new
   colour tokens, leaving a hover nobody can see on a tone.
2. **Reduced motion (amends the spec's text).** Toasts appear and leave at once under
   `prefers-reduced-motion`, because `tokens.css` zeroes both motion durations there. The spec
   says "an opacity fade" (Progress's rule), which would need its own non-zero duration token.
   Recommendation: adopt (no motion; nothing waits for `transitionend`). Alternative: a new
   `--minnow-motion-duration-fade` that reduced motion keeps, used for the toast's fade.
3. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in
   `file-upload.visual.md`, `random-content.visual.md`, and `tag.visual.md`).
