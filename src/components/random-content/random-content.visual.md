# `minnow-random-content` visual specification

**Status:** Approved 2026-12-06 (Stage 2b done). Mockup in Figma: Minnow UI, page
"Random Content – spec mockup".
**Inputs:** the approved API in `random-content.spec.md` (decisions A–N; decision N removed the
built-in rotation button) and `src/tokens/tokens.css` (values resolved in headless Chromium
through Playwright on 2026-12-05, light and dark subtrees).
**Approval:** Kelsey Jackson, 2026-12-06: assumptions and open items accepted; examples put the page's pause button below the items (decision N, amended). Built styles (Stage 6, 2026-12-06) match it: nothing of the component's own is drawn, so forced colors, zoom, and contrast have nothing to differ on; the entrance directions are tested in both directions.

## Assumptions (confirm)

| #   | Assumption                                                                                                                                                                                                                                                        | Why                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1   | Brand colours are Minnow's "Loft" palette as built in `tokens.css`. No product brand overrides.                                                                                                                                                                   | `docs/decisions.md`                            |
| 2   | Font: the page's own (components inherit it). The mockup uses **SF Pro**, as every Minnow mockup does.                                                                                                                                                            | CLAUDE.md section 4                            |
| 3   | Target devices: desktop and tablet with a pointer, phones with touch. The component has no layout of its own to change between them.                                                                                                                              | CLAUDE.md section 2                            |
| 4   | `tokens.css` wins over the Figma "Default style / 3 Loft" variables where they differ (surface and surface-raised swapped, selected-bg, radius-box, type sizes; recorded in `file-upload.visual.md`). Layers are bound to Loft variables only where values match. | `docs/decisions.md`                            |
| 5   | **The component draws nothing but the entrance animation.** The items (quote cards, avatars, a word in a sentence) and the pause button in the autoplay example are **page content**, drawn with ordinary tokens and a `<minnow-button>` to show context.         | Spec, Tokens; decision N                       |
| 6   | The host and `base` are `display: contents` in every state, with or without `autoplay` (decision I unchanged): the page lays out the items and places its own pause control right after the element, below the items.                                             | Decision N leaves no shadow content to lay out |

## 1. Component overview

|                |                                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Purpose        | Shows one or more of its children chosen at random; with `autoplay`, moves to another set on a timer, paused and resumed by a control the page provides                 |
| Primary users  | Visitors reading supplementary content (tips, quotes, logos), including keyboard, screen reader, magnifier, and touch users; authors who drop it around existing markup |
| Where it lives | Hero areas, sidebars, footers, empty states, inline in a sentence (without `autoplay`)                                                                                  |
| Not            | A slide show with previous / next or a picker (Carousel); navigation or essential content                                                                               |

## 2. Visual style guide

### 2.1 Colour

The component draws no colour. The mockup's example content uses these page tokens:

| Role                   | Token                                                                                      | Light                                                     | Dark                                                      | Used for                                        |
| ---------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------- |
| Context only (page)    | `--minnow-color-surface` / `-surface-raised` / `-text` / `-text-subtle` / `-border-subtle` | `#ffffff` / `#f3f4f4` / `#18201c` / `#535c58` / `#daddde` | `#141716` / `#1d2120` / `#e9ebeb` / `#a3aca8` / `#2e3331` | The mockup's example items and page             |
| Context only (page)    | `<minnow-button>` default style, `--minnow-focus-ring-color`                               | Button's own                                              | Button's own                                              | The page's pause button in the autoplay example |
| Primary, accent, tones | —                                                                                          | —                                                         | —                                                         | Not used                                        |

### 2.2 Typography

None of its own: items keep the page's type. The mockup's example items use body-md
(16px / 1.5 / 400) and label-md (16px / 1.25 / 500).

### 2.3 Spacing, radius, borders, shadows

None of its own. The only length it reads is the entrance travel,
`--minnow-random-content-animation-distance` → `--minnow-space-2` (8px). Elevation 0.

### 2.4 Iconography

None.

## 3. Component states

| State                    | Items (`base`)                                                                                                       | Notes                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Default (no `autoplay`)  | The chosen items, as the page styles them                                                                            | Nothing else is drawn                                                                          |
| Rotating                 | The current set; the next set replaces it every `interval`                                                           | `:state(playing)`; the page's button reads "Pause"                                             |
| Paused by the page       | The current set stays                                                                                                | After `pause()` from the page's button, which now reads "Play"                                 |
| Paused by focus or hover | The current set stays; resumes when focus or the pointer leaves, unless the page called `pause()`                    | Hover only with `@media (hover: hover)`; nothing is drawn, and the page's label doesn't change |
| Paused, reduced motion   | The first set stays                                                                                                  | Starts paused; the page's button starts as "Play"                                              |
| Entering                 | New items fade in (and travel 8px with a direction) over 200ms                                                       | `:state(entering)`; none on the first choice or under reduced motion                           |
| Disabled                 | **None of its own**: there is no `disabled` attribute                                                                | Not a form control                                                                             |
| Loading                  | **None of its own.** Before definition, `mn-defined` keeps the space empty; or the no-JS recipe shows the first item | Decision D                                                                                     |
| Error                    | **None of its own**                                                                                                  | An out-of-range `selected-index` only warns in the console                                     |
| Empty                    | Nothing                                                                                                              | `:state(empty)`                                                                                |

Entrance motion: `--minnow-random-content-animation-duration` → `--minnow-motion-duration-medium`
(200ms), `--minnow-random-content-animation-easing` → `--minnow-motion-easing`
(`cubic-bezier(0.2, 0.9, 0.1, 1)`), distance `--minnow-random-content-animation-distance` →
`--minnow-space-2` (8px). Reduced motion: the duration is 0s, so nothing enters, and rotation
starts paused.

## 4. Layout and variants

### 4.1 Breakpoints

None of its own: the items lay themselves out. The mockup shows the same examples at three widths.

| Mockup frame      | Example                                                                                         | Layout                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Desktop 1280      | Quote card with `autoplay` and the page's pause button; three avatars (`count="3"`); a sentence | The page's button below the card, 8px apart (page layout); avatars in the page's flex row |
| Tablet 768        | Same                                                                                            | Same                                                                                      |
| Mobile 375, touch | Same, narrower card                                                                             | Same; no hover pause on touch                                                             |

### 4.2 Variants

| Variant                   | What changes                                                                   | How                  |
| ------------------------- | ------------------------------------------------------------------------------ | -------------------- |
| Light / dark              | Nothing of its own                                                             | —                    |
| With / without `autoplay` | Timer runs or not; nothing drawn differs (the page adds its pause control)     | `autoplay`           |
| `count`                   | How many items show; their layout is the author's                              | `count`              |
| `animation`               | Entrance: fade, or fade plus 8px travel up, down, from the inline start or end | `animation`          |
| Right-to-left             | `fade-start` travels from the right                                            | Computed `direction` |
| Forced colors             | Nothing of its own                                                             | —                    |
| 200% zoom / reflow        | Nothing of its own                                                             | —                    |

## 5. Wireframe

```text
With autoplay (page markup; host and base: display: contents):

<div class="stack">                       ← the page's layout (gap 8px)
├─ minnow-random-content[autoplay]
│  └─ [part=base]   ┌──────────────────────────────────────────┐
│                   │ "The best way to predict the future is   │  ← the chosen item (author's
│                   │  to invent it."               — A. Kay   │    own markup and styles)
│                   └──────────────────────────────────────────┘
└─ <minnow-button>  ┌─────────┐
                    │  Pause  │            ← the page's control, after the element (DOM and
                    └─────────┘              screen); pause() / play(), label from its own choice

count="3", no autoplay (author's flex row around it):

┌ author's .row (display: flex; gap) ───────────────┐
│  (AB)  (CD)  (EF)                                  │  3 of 8 avatars; the rest unrendered
└────────────────────────────────────────────────────┘

Inline, no autoplay:

  Minnow makes forms feel [ wonderful ].   ← one <span> of four, in the sentence's line box

Entering (fade-up), over 200ms:
  t=0     opacity 0, translateY(8px)
  t=200   opacity 1, translateY(0)
```

Reading and Tab order: the chosen items' content, then the page's pause control.

## 6. Accessibility

### 6.1 Contrast

Nothing drawn by the component. The page's pause button is a `<minnow-button>`, so its contrast
is Button's.

### 6.2 Focus indicator

None of its own: the component has no focusable element. Items and the page's button show their
own focus styles.

### 6.3 Targets

None of its own. The page's button meets 24×24 through Button's minimum size.

### 6.4 Also

- The page's pause control comes right after the element, in the same order in the DOM as on
  screen (WCAG 2.2.2; CLAUDE.md section 3.6 exception; decision N, amended 2026-12-06). Focus
  inside the items pauses rotation, so the control doesn't need to come first.
- Reflow and right-to-left: nothing of its own beyond the `fade-start` / `fade-end` direction.

## 7. Theming hooks

| Custom property                              | Fallback                                              | Controls           |
| -------------------------------------------- | ----------------------------------------------------- | ------------------ |
| `--minnow-random-content-animation-duration` | `--minnow-motion-duration-medium` (200ms; 0s reduced) | Entrance length    |
| `--minnow-random-content-animation-easing`   | `--minnow-motion-easing`                              | Entrance easing    |
| `--minnow-random-content-animation-distance` | `--minnow-space-2` (8px)                              | Directional travel |

Parts for `::part()`: `base`. States for `:state()`: `empty`, `playing`, `entering`. No new
global or semantic tokens.

## 8. Open items for the reviewer

1. Resolved by decision N (2026-12-05): no built-in rotation button, so nothing of Carousel's
   button is drawn, and the host keeps `display: contents` with `autoplay` (decision I
   unchanged).
2. Follow-up: re-sync the Figma Loft variables from `tokens.css` (assumption 4; also open in
   `file-upload.visual.md`).
