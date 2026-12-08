# `minnow-avatar` visual specification

**Status:** Approved 2026-12-07, before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"Avatar – spec mockup" (rows 00 local components, 01 style guide and sizes, 02 load states and
contexts, 03 badge placement, 04 theme and forced colors, 05 anatomy and zoom, then a Summary).
**Inputs:** the approved API in `avatar.spec.md` (decisions A–K, approved 2026-12-07) and
`src/tokens/tokens.css` (values resolved in headless Chromium through Playwright on 2026-12-07,
`[data-minnow-theme='light']` and `[data-minnow-theme='dark']` subtrees; script: the session
scratchpad, `avatar-tokens.mjs`).
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve 1–3" (open items 1–3, recorded as
`avatar.spec.md` amendments V1–V3; assumptions accepted).

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                            | Why                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                       | `docs/decisions.md`                      |
| 2   | Font: the page's own (components inherit it). The mockup uses **SF Pro**; the right-to-left sample uses Noto Sans Arabic.                                                                                                                                             | CLAUDE.md section 4                      |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. An avatar has a fixed size from a token; it has no layout to change.                                                                                                                            | CLAUDE.md section 2                      |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (as in `tag.visual.md` and `badge.visual.md`). The mockup's colours come from `tokens.css` and aren't bound to Loft variables.                                                  | `docs/decisions.md`                      |
| 5   | The photos in the mockup are neutral placeholder images (abstract fills), not real people.                                                                                                                                                                            | Mockup only                              |
| 6   | The built-in person icon follows the house style (outline, 16×16 viewBox, 1.5 stroke, round caps and joins, `currentColor`): a head circle and shoulders arc.                                                                                                         | `src/internal/text-field.ts` icon style  |
| 7   | A presence badge is a `minnow-badge dot` with `variant="success"` and `label="Online"`; a count is `minnow-badge` with `count` and `variant="danger" solid`. Both from the approved Badge spec, without `corner`.                                                     | `avatar.spec.md` decision I; Badge spec  |
| 8   | **The badge slot's wrapper draws a 2px outline in the page colour** around the badge, so a dot separates from a photo of any colour (a green dot on a green photo is otherwise invisible). Drawn with `outline`, not a shadow. **New, needs approval** (open item 1). | Row 03; Badge amendment V2 does the same |
| 9   | **Initials never go below the caption size (0.75rem, 12px)**: at 24px, 0.4 × size would be 9.6px. **New, needs approval** (open item 2).                                                                                                                              | Row 02; legibility at the smallest size  |
| 10  | The earlier "Avatar – structure explorations" page (Figma) wasn't used; the approved spec is the source.                                                                                                                                                              | `avatar.spec.md`                         |

## 1. Component overview

|                |                                                                                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | A small round or rounded-square picture of a person or account that always shows something (photo, else initials, else an icon) and is named once                     |
| Primary users  | Everyone scanning comments, lists, and headers; screen reader users hear its `label` once, or nothing when it's decorative; keyboard and touch users never land on it |
| Where it lives | Beside a name in comments, lists, and table rows; alone in an account button or link; with a presence dot or unread count                                             |
| Not            | Anything pressable (wrap it in a link or button), an avatar group (decision K), a colour picked from the name                                                         |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

| Role                    | Token                                              | Light                 | Dark                  | Used for                                               |
| ----------------------- | -------------------------------------------------- | --------------------- | --------------------- | ------------------------------------------------------ |
| Neutral fill            | `--minnow-color-surface-hover`                     | `#e9ebeb`             | `#262b29`             | `base` behind initials and icon                        |
| Initials, icon          | `--minnow-color-text`                              | `#18201c`             | `#e9ebeb`             | `initials`, `icon`                                     |
| Badge outline           | `--minnow-color-surface`                           | `#ffffff`             | `#141716`             | `badge` wrapper outline (open item 1)                  |
| Presence dot            | `--minnow-color-success-solid-bg` (Badge's)        | `#047857`             | `#4cc79a`             | Slotted badge, drawn for context                       |
| Count                   | `--minnow-color-danger-solid-bg` / `-fg` (Badge's) | `#c93a31` / `#ffffff` | `#ee6b62` / `#141716` | Slotted badge, drawn for context                       |
| Page (context)          | `--minnow-color-surface` / `-surface-raised`       | `#ffffff` / `#f3f4f4` | `#141716` / `#1d2120` | Behind avatars                                         |
| Focus (context)         | `--minnow-focus-ring-color`                        | `#047857`             | `#4cc79a`             | The wrapping link's or button's ring, not the avatar's |
| Success, warning, error | —                                                  | —                     | —                     | Not used by the avatar itself                          |

### 2.2 Typography

| Role     | Used for | Token                                   | Size                                                     | Weight | Line height | Letter spacing |
| -------- | -------- | --------------------------------------- | -------------------------------------------------------- | ------ | ----------- | -------------- |
| Initials | Initials | `--minnow-avatar-font-size` / `-weight` | 0.4 × size, at least 0.75rem (open item 2): 16px at 40px | 500    | 1           | normal         |

Weight from `--minnow-type-label-md-font-weight` (500). Line height 1, centred in the shape. Two
letters at 16px in SF Pro are about 22px wide, inside the 40px circle's 28px inscribed square.

### 2.3 Spacing

| Token                                         | Value     | Where                                                      |
| --------------------------------------------- | --------- | ---------------------------------------------------------- |
| —                                             | 0         | No padding: initials and icon are centred in the shape     |
| 2 × `--minnow-border-width`                   | 2px       | Badge outline (open item 1)                                |
| `--minnow-space-2`, `--minnow-space-3` (page) | 8px, 12px | Between an avatar and a name beside it (page layout, docs) |

### 2.4 Radius, borders, shadows, elevation

| Item          | Token                                                                      | Value            | Where                                                                                                                           |
| ------------- | -------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Circle        | `--minnow-radius-full`                                                     | 9999px           | `base`, `shape="circle"` (default)                                                                                              |
| Square        | `--minnow-radius-box`                                                      | 6px              | `base`, `shape="square"`                                                                                                        |
| Edge          | `--minnow-border-width`                                                    | 1px, transparent | `base`; drawn only in forced colors. Built as an inset `outline` (Stage 6, 2026-12-08): no added size, and it rings a photo too |
| Badge outline | 2 × `--minnow-border-width`                                                | 2px              | `badge` wrapper (open item 1)                                                                                                   |
| Size          | `--minnow-size-avatar` (new semantic, approved) → `--minnow-scale-size-40` | 40 × 40px        | `base`                                                                                                                          |

Elevation: none. Flat, no shadow.

### 2.5 Iconography

| Icon                 | Where       | Size                                     | Colour                                               |
| -------------------- | ----------- | ---------------------------------------- | ---------------------------------------------------- |
| Person (built-in)    | `icon` part | 0.6 × size: 24px at 40px (stroke 2.25px) | `currentColor` (`--minnow-avatar-fg`); `aria-hidden` |
| Author (`icon` slot) | `icon` part | The same box; the author's icon          | The author's, `currentColor` advised                 |

## 3. Component states

An avatar isn't interactive: no hover, focus, active, or disabled of its own. When wrapped in a
link or button, that control's states apply (row 03 draws a focused account button).

| State                          | `base`             | `image`                        | `initials` / `icon` | Notes                                                                               |
| ------------------------------ | ------------------ | ------------------------------ | ------------------- | ----------------------------------------------------------------------------------- |
| Empty, initials                | Neutral fill       | —                              | Initials shown      | `:state(empty)`, `label` or `initials`                                              |
| Empty, icon                    | Neutral fill       | —                              | Person icon         | No `label`, no `initials`                                                           |
| Empty, author icon             | Neutral fill       | —                              | Author's icon       | A slotted `icon`, no `initials`; shown even with `label` (amendment J1, 2026-12-08) |
| Loading                        | Neutral fill       | Present, opacity 0             | Fallback shown      | `:state(loading)`                                                                   |
| Loaded                         | Clips the image    | Opacity 1, `object-fit: cover` | Covered             | `:state(loaded)`; fades in over 120ms                                               |
| Error (broken image)           | Neutral fill       | Removed                        | Fallback shown      | `:state(error)`; looks like Empty                                                   |
| Square                         | 6px corners        | Clipped to 6px corners         | Centred             | `shape="square"`                                                                    |
| With presence dot              | Unchanged          | —                              | —                   | Dot on the edge at block-end, inline-end, 2px page outline                          |
| With count                     | Unchanged          | —                              | —                   | Count pill centred on the same point                                                |
| Decorative                     | Identical to named | —                              | —                   | No visual difference; only the name goes                                            |
| Hover, focus, active, disabled | None of its own    | —                              | —                   | The wrapping control's                                                              |

A capped count ("99+") centred on the edge covers about half of a 40px avatar's initials (row
03). Not an amendment: the docs advise counts on avatars of 40px or more, and a dot otherwise.

Motion: the image fades from opacity 0 to 1 over `--minnow-avatar-motion-duration` →
`--minnow-motion-duration-short` (120ms) with `--minnow-motion-easing`; reduced motion makes it
instant (the duration token is zeroed). Nothing moves.

## 4. Layout and variants

### 4.1 Breakpoints

| Context | Width      | Layout                                                                                                  |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| Desktop | ≥ 1024px   | Fixed size from the token                                                                               |
| Tablet  | 768–1023px | As desktop                                                                                              |
| Mobile  | 320–767px  | As desktop; a list row's name wraps beside it, the avatar doesn't shrink (`flex-shrink: 0` on the host) |

No breakpoints or container queries.

### 4.2 Variants

| Variant         | What changes                                                                                      | How                                          |
| --------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Circle / square | Radius                                                                                            | `shape`                                      |
| Size            | 24 / 32 / 40 / 48 / 56px drawn; initials and icon scale                                           | `--minnow-avatar-size` (no `size` attribute) |
| Light / dark    | Token values                                                                                      | `data-minnow-theme`, `prefers-color-scheme`  |
| Right-to-left   | Badge at block-end, inline-start (bottom-left)                                                    | Logical insets                               |
| Forced colors   | `Canvas` fill, `CanvasText` initials, icon, and 1px edge; image unchanged; badge outline `Canvas` | `@media (forced-colors: active)`             |
| 200% zoom       | Everything doubles                                                                                | rem-based tokens                             |

## 5. Wireframe

```text
40 × 40, circle (default)          square (6px corners)         sizes (token)
   ╭────╮                          ┌────┐                       ○ 24  ◯ 32  ◯ 40  ◯ 48  ◯ 56
  │ KJ │  part="initials"         │ KJ │
   ╰────╯  16px / 500, centred     └────┘

Load states:  empty → loading (image at opacity 0 over the fallback) → loaded (fade 120ms)
                                                                    ↘ error (image removed, fallback stays)

Badge on the edge (part="badge"), centre at 85.4% / 85.4% of the box on a circle
   ╭────╮
  │ KJ │
   ╰──(●)   ← 8px dot, 2px page-colour outline (open item 1); in right-to-left: (●)╯ at inline-start

List row (page layout)
  ◯  Kelsey Jackson          ← avatar decorative (no label); name is text; 12px gap
     2 hours ago

Account button (page markup: <minnow-button label="Account"> or a link holding <minnow-avatar label="…">)
  ┏━━━━┓  focus ring is the button's
  ┃ ◯  ┃
  ┗━━━━┛
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair                                                 | Light        | Dark  | Needs                                                 |
| ---------------------------------------------------- | ------------ | ----- | ----------------------------------------------------- |
| Initials and icon (`text`) on fill (`surface-hover`) | 13.90        | 12.02 | 4.5:1 (initials), 3:1 (icon)                          |
| Fill on `surface`                                    | 1.20         | 1.25  | Not required: the shape isn't needed to understand it |
| Fill on `surface-raised`                             | 1.09         | 1.13  | Not required                                          |
| Presence dot (success solid) on `surface`            | 5.48         | 8.54  | 3:1 (1.4.11)                                          |
| Presence dot on the fill (`surface-hover`)           | 4.58         | 6.81  | 3:1                                                   |
| Presence dot against its outline (`surface`)         | 5.48         | 8.54  | Separates it from any photo (open item 1)             |
| Count text (danger solid)                            | 5.08 (Badge) | 5.94  | 4.5:1                                                 |
| Wrapping control's focus ring on `surface`           | 5.48         | 8.54  | 3:1                                                   |

### 6.2 Focus indicator

None of its own: the avatar is never focused. A wrapping link or button draws its ring
(`--minnow-focus-ring-width` 2px, offset 2px, `--minnow-focus-ring-color`) around itself; the
docs' account button example uses `minnow-button`.

### 6.3 Targets

| Target                     | Size                                                               |
| -------------------------- | ------------------------------------------------------------------ |
| The avatar                 | None of its own; not interactive                                   |
| A link or button around it | At least the avatar: 24px at the smallest drawn size (meets 2.5.8) |

### 6.4 Also

- Forced colors: row 04; the 1px edge appears so the fallback shape is visible on `Canvas`.
- Reduced motion: the fade-in is instant.
- Right-to-left: the badge mirrors to inline-start; initials aren't mirrored.
- Reflow and text spacing: fixed size, no text that wraps; names beside it are page content.
- 1.4.1: a presence dot's meaning is Badge's `label`, not its colour.

## 7. Theming hooks

| Custom property                             | Fallback                                                                                         | Controls                    |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------- |
| `--minnow-avatar-size`                      | `--minnow-size-avatar` → `--minnow-scale-size-40`                                                | Size                        |
| `--minnow-avatar-bg`                        | `--minnow-color-surface-hover`                                                                   | Fallback fill               |
| `--minnow-avatar-fg`                        | `--minnow-color-text`                                                                            | Initials, icon              |
| `--minnow-avatar-border-color`              | `transparent`                                                                                    | Edge                        |
| `--minnow-avatar-border-width`              | `--minnow-border-width`                                                                          | Edge                        |
| `--minnow-avatar-radius`                    | `--minnow-radius-full`; `square`: `--minnow-radius-box`                                          | Corners                     |
| `--minnow-avatar-font-size`                 | `max(calc(var(--minnow-avatar-size) * 0.4), var(--minnow-type-caption-font-size))` (open item 2) | Initials                    |
| `--minnow-avatar-font-weight`               | `--minnow-type-label-md-font-weight`                                                             | Initials                    |
| `--minnow-avatar-icon-size`                 | `calc(var(--minnow-avatar-size) * 0.6)`                                                          | Icon                        |
| `--minnow-avatar-motion-duration`           | `--minnow-motion-duration-short`                                                                 | Image fade-in               |
| `--minnow-avatar-badge-outline-color` (new) | `--minnow-color-surface`                                                                         | Badge outline (open item 1) |
| `--minnow-avatar-badge-outline-width` (new) | 2 × `--minnow-border-width`                                                                      | Badge outline (open item 1) |

Parts for `::part()`: `base`, `image`, `initials`, `icon`, `badge`. States for `:state()`:
`empty`, `loading`, `loaded`, `error`.

## 8. Open items for the reviewer

1. **Badge outline (new tokens).** The `badge` wrapper draws a 2px outline in the page colour
   (`--minnow-avatar-badge-outline-color` → `--minnow-color-surface`,
   `--minnow-avatar-badge-outline-width` → 2 × `--minnow-border-width`), with `outline` and a full
   radius, so the dot or count separates from a photo of any colour; forced colors keep it as
   `Canvas`. Recommendation: adopt (Badge's `corner` does the same, amendment V2). Alternative: no
   outline; the docs warn about dots on photos of a similar colour.
2. **Initials minimum size (amends the font-size fallback).** `--minnow-avatar-font-size` falls
   back to `max(0.4 × size, --minnow-type-caption-font-size)`, so 24px avatars show 12px initials,
   not 9.6px. Recommendation: adopt. Alternative: keep 0.4 × size at every size.
3. **Geometry confirmed as drawn, no amendment:** initials 0.4 × size, icon 0.6 × size, badge
   centred on the shape's edge at 45° (85.4% of the box on a circle; on a square, the corner arc's
   45° point). Recommendation: accept.
4. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in
   `tag.visual.md`, `badge.visual.md`, and `file-upload.visual.md`).
