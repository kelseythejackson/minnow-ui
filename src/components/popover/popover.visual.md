# `minnow-popover` visual specification

**Status:** Approved 2026-12-07 (Stage 2b done), before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Popover – spec mockup" (rows 00 local components, 01 content types, 02 states, 03 placement and
flipping, 04 theme and forced colors, 05 anatomy and right-to-left, then a Summary; the narrow layout is in row 03). Page node `365:2` in file `3k4cr3KEEKRXvJGkdKIYk5`.
**Inputs:** the approved API in `popover.spec.md` (decisions A–K and the tokens, approved
2026-12-07) and `src/tokens/tokens.css` (values resolved in headless Chromium through Playwright
on 2026-12-07, `[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees, and with
`prefers-reduced-motion: reduce` emulated; script: the session scratchpad, `popover-tokens.mjs`).
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve item 1" (open item 1, the recommended option; recorded in `popover.spec.md` as amendment V1). Open item 2 stays a follow-up.

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Why                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| 1   | Brand colors are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                                                                                                                                                                                                                           | `docs/decisions.md`                                |
| 2   | Font: the page's own (the content inherits it). The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                                                                                                                                                                                                                                                 | CLAUDE.md section 4                                |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. The panel has no layout of its own to switch; on narrow screens only its width changes (open item 1).                                                                                                                                                                                                                                                                                              | CLAUDE.md section 2                                |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (surface and surface-raised swapped, radius and type sizes; recorded in `file-upload.visual.md` and `tag.visual.md`). No layers on the mockup page are bound to Loft variables: every color is drawn from `tokens.css` values.                                                                                                                                                     | `docs/decisions.md`                                |
| 5   | The heading is the author's element and keeps its level and size; the `header` part removes only the browser's margins, as Dialog does (`[part='header'] ::slotted(*) { margin: 0 }`). The mockup draws an `<h2>` the page has styled at 1.125rem / 600 / 1.4, for illustration only.                                                                                                                                                                                    | Spec, Tokens ("Heading type"); Dialog styles       |
| 6   | Triggers in every example are `<minnow-button>` (default variant, size `m`, 40px) with no chevron. A chevron is the author's choice (an icon in the button's `end` slot); the popover draws nothing on its trigger.                                                                                                                                                                                                                                                      | Spec: the trigger is the author's element          |
| 7   | Content in the examples: a filter panel (three `minnow-checkbox` and a `minnow-button` Done), a share panel (`minnow-input` and `minnow-copy-button`), and a toggletip (a sentence and a link). Those components' own visuals are unchanged.                                                                                                                                                                                                                             | Spec use cases                                     |
| 8   | Reduced motion: the panel appears and leaves at once. `--minnow-motion-duration-short` resolves to `0s` under `prefers-reduced-motion: reduce` (measured), so the fade token (`--minnow-popover-motion-duration` → it) needs no extra rule. Matches the spec's "Theming, right-to-left, and motion" text.                                                                                                                                                                | `tokens.css`, measured                             |
| 9   | When the panel itself takes focus (decision E, nothing focusable inside), its ring is drawn **outside** the panel, 2px wide with a 2px offset, following the 12px radius, so it sits on the page (or whatever is under the panel), never on the content.                                                                                                                                                                                                                 | Spec, Focus rules; Dialog's close-button ring rule |
| 10  | When the body scrolls with nothing focusable in it, it becomes a Tab stop (`scroll-region.ts`); its ring is drawn **inside** the body (offset −2px), so it doesn't overlap the panel's edge or the header.                                                                                                                                                                                                                                                               | Spec, Flagged risks (scrolling regions)            |
| 11  | No visual for "flipped" beyond the panel being on the other side; the `:state(flipped)` hook stays **verify** in the spec and changes nothing by default.                                                                                                                                                                                                                                                                                                                | Spec, Custom states                                |
| 12  | The earlier "Popover – structure explorations" page (Figma) proposed `popover="auto"`, end alignment, a chevron drawn by the popover, a toggletip read through a status region, a hover card, a bottom sheet on phones, and 44×44 targets. The approved spec supersedes them: `manual` (decision D), centered placement (I), the trigger left as the author drew it (G), a named dialog for toggletips (C), no hover opening (non-goals), and Button's own target sizes. | `popover.spec.md`, decisions C, D, G, I            |

## 1. Component overview

|                |                                                                                                                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A non-modal panel of content and controls shown next to the button that opens it, above the page, closed by Escape, a press outside, or focus leaving, with focus returned to the button  |
| Primary users  | Pointer users (a click opens it, a press outside closes it), keyboard users (Enter / Space, Escape, Tab out), screen reader users (a named dialog; the button says expanded), touch users |
| Where it lives | Next to its trigger in the DOM; drawn in the top layer, beside the trigger on the chosen side                                                                                             |
| Not            | A modal panel (`minnow-dialog`), a hover description (`minnow-tooltip`), a list of actions or choices (`minnow-menu-button`, `minnow-select`), an edge panel (Drawer)                     |

## 2. Visual style guide

### 2.1 Color (semantic tokens, light / dark)

| Role                                     | Token                           | Light     | Dark      | Used for                                            |
| ---------------------------------------- | ------------------------------- | --------- | --------- | --------------------------------------------------- |
| Neutral surface                          | `--minnow-color-surface-raised` | `#f3f4f4` | `#1d2120` | Panel background (`base`)                           |
| Neutral text                             | `--minnow-color-text`           | `#18201c` | `#e9ebeb` | Content text (inherited by slotted content)         |
| Neutral edge                             | `--minnow-color-border`         | `#848b8e` | `#737b78` | Panel border                                        |
| Focus                                    | `--minnow-focus-ring-color`     | `#047857` | `#4cc79a` | Ring on the panel or the scrolling body             |
| Page (context only)                      | `--minnow-color-surface`        | `#ffffff` | `#141716` | What the panel sits over                            |
| Secondary text                           | `--minnow-color-text-subtle`    | `#535c58` | `#a3aca8` | Not used by the popover; checked for authors' hints |
| Primary, accent, success, warning, error | —                               | —         | —         | Not used (no tones; `variant` is left out)          |

### 2.2 Typography

| Role      | Used for                 | Token prefix    | Size                          | Weight | Line height                | Letter spacing |
| --------- | ------------------------ | --------------- | ----------------------------- | ------ | -------------------------- | -------------- |
| Inherited | Content (default slot)   | — (page font)   | 1rem (16px) in the mockup     | 400    | 1.5 (24px) in the mockup   | 0              |
| Author's  | Heading (`heading` slot) | — (page's `h2`) | 1.125rem (18px) in the mockup | 600    | 1.4 (25.2px) in the mockup | 0              |

The popover sets no type of its own (spec, Tokens). The mockup draws the body-md values
(`--minnow-type-body-md-*`: 1rem, 1.5) for content.

### 2.3 Spacing

| Token                                           | Value | Where                                                        |
| ----------------------------------------------- | ----- | ------------------------------------------------------------ |
| `--minnow-space-4` (`--minnow-popover-padding`) | 16px  | Padding on all sides of the header and the body              |
| `--minnow-space-2` (`--minnow-popover-gap`)     | 8px   | Between the header and the body (header bottom padding is 0) |
| `--minnow-space-1` (`--minnow-popover-offset`)  | 4px   | Between the trigger and the panel, on the anchor side        |

### 2.4 Radius, borders, shadows, elevation

| Item         | Token                            | Value                                                                                | Where                             |
| ------------ | -------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------- |
| Panel radius | `--minnow-radius-popup`          | 12px (0.75rem)                                                                       | `base`; the focus ring follows it |
| Border       | `--minnow-border-width`          | 1px                                                                                  | `base`                            |
| Shadow       | `--minnow-shadow-raised`         | light `0 1px 2px / 8%, 0 10px 28px / 16%`; dark `0 1px 2px / 40%, 0 10px 28px / 60%` | `base`                            |
| Max width    | `--minnow-popup-max-inline-size` | 20rem (320px); narrow screens: open item 1                                           | `base`                            |
| Max height   | `--minnow-popup-max-block-size`  | 20rem (320px), never more than the space on its side (`data-scroll`)                 | `base`; the `body` scrolls        |
| Min width    | none                             | Shrinks to content (a toggletip can be one line)                                     | `base`                            |

Elevation: raised (Minnow's highest level, as Toast, Tooltip, Select's list). The panel's
background is only 1.10:1 against a white page, so its shape comes from the border (3.46:1) and the
shadow. Forced colors: no shadow (set directly).

### 2.5 Iconography

None. The popover draws no icon (no arrow, decision I's "left out"; no close button, decision K).
A chevron on the trigger is the author's (assumption 6).

## 3. Component states

| State                       | Panel (`base`)                                                                              | Trigger (author's)                            | Notes                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------- |
| Closed (default)            | Not drawn (`popover` hidden)                                                                | Button's own default                          | `aria-expanded="false"`                                                                 |
| Open                        | Surface, 1px border, raised shadow, 4px from the trigger on the chosen side, centered on it | Button's own default; no pressed look         | `aria-expanded="true"`; `:host([open])`                                                 |
| Hover                       | None of its own                                                                             | Button's own                                  | Hover inside the panel changes nothing; the content's controls draw their own           |
| Focus inside (on a control) | Unchanged                                                                                   | Unchanged                                     | The control draws its own ring on the surface (6.1)                                     |
| Focus on the panel          | 2px ring, 2px outside, `--minnow-popover-focus-ring-color`, 12px radius                     | —                                             | Only when nothing inside can take focus (decision E; assumption 9)                      |
| Focus on the scrolling body | Ring inside the body, offset −2px                                                           | —                                             | Only while it overflows and holds nothing focusable (assumption 10)                     |
| Active (pressed)            | None of its own                                                                             | Button's own                                  |                                                                                         |
| Disabled                    | None of its own                                                                             | Button's own (disabled trigger can't open it) | A popover has nothing to disable                                                        |
| Loading                     | None of its own                                                                             | —                                             | Content may hold a `minnow-progress`                                                    |
| Error                       | None of its own                                                                             | —                                             | Content's controls show their own errors                                                |
| With heading                | `header` above `body`, 8px apart                                                            | —                                             | Named by the heading                                                                    |
| Without heading             | `header` hidden; the body alone, 16px padding                                               | —                                             | Named by `label`                                                                        |
| Scrolling                   | Height capped at 20rem or the space available; `body` scrolls, `header` stays               | —                                             |                                                                                         |
| Flipped                     | Drawn on the opposite side, same 4px offset                                                 | —                                             | No other change (assumption 11)                                                         |
| Opening / closing           | Fades in and out (opacity), 120ms                                                           | —                                             | Reduced motion: at once (assumption 8). Firefox: no fade on close (spec, Flagged risks) |

Motion: `opacity` 0 → 1 over `--minnow-popover-motion-duration` → `--minnow-motion-duration-short`
(120ms) with `--minnow-motion-easing` (`cubic-bezier(0.2, 0.9, 0.1, 1)`), and the reverse on close
with `overlay` and `display` transitioned so the fade shows (Chromium, WebKit; Firefox closes at
once). No movement. Under `prefers-reduced-motion` the duration is `0s`.

## 4. Layout and variants

### 4.1 Breakpoints

| Context | Width      | Layout                                                                                                                 |
| ------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| Desktop | ≥ 1024px   | Up to 320px wide, centered on the trigger on the chosen side; flips when there's no room                               |
| Tablet  | 640–1023px | As desktop                                                                                                             |
| Mobile  | < 640px    | As desktop down to 352px; below that, never wider than the viewport minus 16px each side, kept on screen (open item 1) |

### 4.2 Variants

| Variant       | What changes                                                                                      | How                                                            |
| ------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Placement     | Side of the trigger: below (default), above, inline start, inline end; flips to the opposite side | `placement`; `position-try-fallbacks: flip-block, flip-inline` |
| Light / dark  | Token values                                                                                      | `data-minnow-theme`, `prefers-color-scheme`                    |
| Density       | Padding, gap, offset                                                                              | Component tokens                                               |
| Right-to-left | `inline-start` is on the right; content mirrors (logical padding)                                 | `self-*` keywords; logical properties                          |
| Forced colors | `Canvas` surface, `CanvasText` text and border; no shadow; panel ring `Highlight`                 | `@media (forced-colors: active)`                               |
| 200% zoom     | Panel doubles (up to 640px), then the narrow rule applies at 352 CSS px                           | rem-based tokens                                               |
| `variant`     | None                                                                                              | —                                                              |

## 5. Wireframe

```text
Filter panel, placement="bottom" (default), with heading
            [ Filter ]                    ← trigger (author's minnow-button), aria-expanded="true"
                 4
  ╭─────────────────────────────╮
  │ 16                       16 │
  │  Filter results             │  part="header" (heading slot: author's <h2>)
  │  8                          │
  │  [✓] In stock               │  part="body" (default slot)
  │  [ ] On sale                │
  │  [ ] Free delivery          │
  │                    [ Done ] │
  │ 16                          │
  ╰─────────────────────────────╯
   part="base": <div role="dialog" popover> (amendment C1), 1px border, 12px radius, raised shadow; centered on the trigger

Toggletip, no heading (label="About delivery"), placement="top"
  ╭───────────────────────────────────────╮
  │ Delivery takes 2–4 working days.      │
  │ Read the delivery policy              │  ← link
  ╰───────────────────────────────────────╯
                 4
                (i)                         ← trigger: icon-only minnow-button, label="About delivery"

Panel focused (nothing focusable inside): ring 2px, 2px outside
  ┌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┐
  ╎╭───────────────────────────────────────╮╎
  ╎│ Delivery takes 2–4 working days.      │╎
  ╎╰───────────────────────────────────────╯╎
  └╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┘

Flipped: placement="bottom" near the bottom of the viewport
  ╭─────────────────────────────╮
  │ …                           │
  ╰─────────────────────────────╯
                 4
            [ Filter ]
  ─────────────────────────────────── viewport bottom

Narrow (320px viewport), open item 1
│16╭────────────────────────────╮16│   width: min(20rem, 100vw − 32px) = 288px
│  │ Share link                 │  │   kept inside the viewport, not centered off-screen
│  │ [https://…        ] [Copy] │  │
│  ╰────────────────────────────╯  │
│              [ Share ]           │
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                  | Light | Dark  | Needs                                  |
| ----------------------------------------------------- | ----- | ----- | -------------------------------------- |
| Text on panel (`text` on `surface-raised`)            | 15.10 | 13.60 | 4.5:1                                  |
| Subtle text on panel (authors' hints)                 | 6.27  | 6.99  | 4.5:1                                  |
| Panel border on page (`border` on `surface`)          | 3.46  | 4.15  | 3:1 (the panel's edge is its boundary) |
| Panel border on panel (inner edge, for reference)     | 3.14  | 3.74  | —                                      |
| Panel background on page                              | 1.10  | 1.11  | — (border and shadow give the shape)   |
| Focus ring on panel (a control's ring, or the body's) | 4.98  | 7.70  | 3:1                                    |
| Focus ring on page (the panel's own ring, outside)    | 5.48  | 8.54  | 3:1                                    |
| Button (default, `neutral-solid-bg`) on panel         | 14.77 | 13.60 | 3:1 (component)                        |
| Button label on button                                | 16.27 | 15.08 | 4.5:1                                  |

The spec left border contrast to this stage (item 12): it passes in both themes, so no amendment.

### 6.2 Focus indicator

- The content's controls draw their own rings on the panel surface (4.98:1 light, 7.70:1 dark).
- The panel itself (decision E's last fallback): `outline: 2px solid` through
  `--minnow-popover-focus-ring-color` → `--minnow-focus-ring-color`, `outline-offset: 2px`,
  following the 12px radius; it sits on the page (5.48:1 / 8.54:1). `:focus-visible` only.
- The scrolling body: the same ring, `outline-offset: -2px`, inside the body (assumption 10).
- Forced colors: `Highlight`; the browser forces outline colors anyway.

### 6.3 Targets

| Target             | Size                                                                              |
| ------------------ | --------------------------------------------------------------------------------- |
| Trigger (author's) | Button's own: 40px at size `m`; never below 24×24 at any size (Button's sizes)    |
| Controls inside    | Their own (Checkbox, Button, Input meet 24×24)                                    |
| Trigger to panel   | 4px apart; the panel isn't a target itself, so 2.5.8's spacing rule doesn't apply |

### 6.4 Also

- Forced colors: section 4.2. The border carries the edge; nothing depends on the shadow.
- Reduced motion: no fade (assumption 8).
- Right-to-left: placement and padding are logical; Firefox's mirroring of an RTL popover in an
  LTR page is a known defect (CLAUDE.md section 5), drawn in row 05 as expected behavior, not the
  defect.
- Reflow (1.4.10): at 320px the panel fits (open item 1); content wraps; the body scrolls
  vertically only.
- Text spacing (1.4.12): no fixed heights; the panel grows up to its cap, then the body scrolls.
- Focus not obscured (2.4.11): the panel closes when focus leaves it (decision F), so it never
  covers the newly focused element. While focus is inside, the trigger may be covered by a flipped
  panel only if the trigger isn't focused, which it isn't then.

## 7. Theming hooks

| Custom property                     | Fallback                         | Controls                  |
| ----------------------------------- | -------------------------------- | ------------------------- |
| `--minnow-popover-bg`               | `--minnow-color-surface-raised`  | Background                |
| `--minnow-popover-fg`               | `--minnow-color-text`            | Text                      |
| `--minnow-popover-border-width`     | `--minnow-border-width`          | Border                    |
| `--minnow-popover-border-color`     | `--minnow-color-border`          | Border                    |
| `--minnow-popover-radius`           | `--minnow-radius-popup`          | Corners                   |
| `--minnow-popover-padding`          | `--minnow-space-4`               | Header and body padding   |
| `--minnow-popover-gap`              | `--minnow-space-2`               | Header to body            |
| `--minnow-popover-offset`           | `--minnow-space-1`               | Trigger to panel          |
| `--minnow-popover-max-inline-size`  | `--minnow-popup-max-inline-size` | Width cap                 |
| `--minnow-popover-max-block-size`   | `--minnow-popup-max-block-size`  | Height cap                |
| `--minnow-popover-shadow`           | `--minnow-shadow-raised`         | Elevation                 |
| `--minnow-popover-motion-duration`  | `--minnow-motion-duration-short` | Fade                      |
| `--minnow-popover-focus-ring-color` | `--minnow-focus-ring-color`      | Ring on the panel or body |

No tokens added by the drawing. Parts for `::part()`: `base`, `header`, `body`. States:
`:host([open])` and `:host([placement='…'])`; `:state(flipped)` was dropped in Stage 6.

## 8. Open items for the reviewer

1. **Narrow screens (approved 2026-12-07 as amendment V1; amends the spec's sizing text).** A 320px panel centered
   on a trigger near the screen's edge can run off it: centering (`justify-self: anchor-center`)
   isn't guaranteed to stay inside the viewport (**verify** per engine in Stage 6), and at a 320px
   viewport the 20rem cap is the whole screen. Recommendation: cap the width at
   `min(var(--minnow-popover-max-inline-size), 100vw − 2 × var(--minnow-space-4))`, no new token,
   and add a position-try fallback that aligns the panel to the trigger's start, then its end,
   when centering would overflow; Stage 6 tests a trigger at each edge of a 320px viewport in all
   three engines. Alternative: centering only, and the docs tell authors to keep popovers away from
   screen edges.
2. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in
   `file-upload.visual.md`, `random-content.visual.md`, `tag.visual.md`, and `toast.visual.md`).

## Build results (Stage 6, 2026-12-07)

The built styles match this spec: colors, border, radius, shadow, padding, gap, offset, width
and height caps, both focus rings, the fade, reduced motion, and forced colors (tested in
Chromium, Firefox, and WebKit; screenshots in light, dark, and at 320px compared with the Figma
page). Differences:

- **Amendment V1** is built without the position-try fallback in open item 1: the engines shift a
  centered panel back inside the viewport themselves, and an inset of `--minnow-space-4` on the
  position area's cross axis keeps it 16px from the edge, as drawn (measured in all three engines).
- **`:state(flipped)`** (assumption 11) is dropped; nothing drew it.
- **Panel element:** a `<div role="dialog">` (spec amendment C1), which looks the same.
