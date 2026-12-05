# `minnow-<name>` visual specification

<!--
Template for src/components/<name>/<name>.visual.md: the visual mockup step, after the API is
approved (Stage 2) and before any code (Stage 3). Copy this file, replace every <placeholder>,
and delete these comments. Worked example: src/components/file-upload/file-upload.visual.md.

Rules:
- Values come from src/tokens/tokens.css (resolve them in a browser; don't copy from Figma).
  tokens.css wins over the Figma "Default style / 3 Loft" variables where they differ
  (docs/decisions.md); say which differ in the assumptions.
- Use only tokens the approved spec names. A new token or a behaviour change found while drawing
  is listed under "Open items" as an amendment to the spec, never adopted silently.
- Logical directions (start / end), never left / right.
- Every contrast ratio is computed from the token values, light and dark, not estimated.
- The Figma page is "<Component> – spec mockup" in the Minnow UI file, laid out as the other
  mockup pages: one row per section (label column, device frames, annotation column), local
  components at the top, a Summary at the bottom.
-->

**Status:** Draft <YYYY-MM-DD>, before Stage 3 (no code yet). Mockup in Figma: Minnow UI, page
"<Component> – spec mockup".
**Inputs:** the approved API in `<name>.spec.md` (decisions <…>), `src/tokens/tokens.css` (values
resolved in <engine> on <YYYY-MM-DD>).
**Approval:** <reviewer, date> <!-- assumptions and open items accepted -->

## Assumptions (confirm)

<!-- Everything not given: brand colours, font, target devices, token drift, and any behaviour the
drawing proposes that the approved spec doesn't say. Mark new behaviour "New, needs approval". -->

| #   | Assumption                                                    | Why                                   |
| --- | ------------------------------------------------------------- | ------------------------------------- |
| 1   | Brand colours are the Loft palette as built in `tokens.css`.  | `docs/decisions.md`                   |
| 2   | Font: the page's own; the mockup uses SF Pro.                 | Components inherit it (CLAUDE.md 4)   |
| 3   | Target devices: <desktop / tablet with pointer, touch phones> | CLAUDE.md section 2 browser list      |
| 4   | `tokens.css` wins over Figma Loft where they differ: <list>   | `docs/decisions.md`                   |
| 5   | <proposal>                                                    | <reason; "New, needs approval" if so> |

## 1. Component overview

|                |                                                         |
| -------------- | ------------------------------------------------------- |
| Purpose        | <what it does, in one sentence>                         |
| Primary users  | <who uses it, including keyboard, screen reader, touch> |
| Where it lives | <contexts in a product>                                 |
| Not            | <what it deliberately doesn't do, and what to use>      |

## 2. Visual style guide

### 2.1 Colour (semantic tokens, light / dark)

<!-- Only the tokens this component uses, grouped by role: primary, secondary, accent, neutral,
success, warning, error. Mark roles the component doesn't use "Not used". -->

| Role | Token | Light | Dark | Used for |
| ---- | ----- | ----- | ---- | -------- |
|      |       |       |      |          |

### 2.2 Typography

<!-- Family inherited. Type roles from docs/text-field-type-variant.plan.md section 2. Field text
never below 1rem. -->

| Role | Used for | Token prefix | Size | Weight | Line height | Letter spacing |
| ---- | -------- | ------------ | ---- | ------ | ----------- | -------------- |
|      |          |              |      |        |             |                |

### 2.3 Spacing

<!-- Base unit 4px (--minnow-space-1). Padding inside, gaps between, no margins on parts. -->

| Token | Value | Where |
| ----- | ----- | ----- |
|       |       |       |

### 2.4 Radius, borders, shadows, elevation

| Item | Token | Value | Where |
| ---- | ----- | ----- | ----- |
|      |       |       |       |

Elevation: <level and why>.

### 2.5 Iconography

<!-- House style: outline, 16×16 viewBox, 1.5 stroke, round caps and joins, currentColor,
aria-hidden (src/internal/text-field.ts). -->

| Icon | Where | Size | Colour |
| ---- | ----- | ---- | ------ |
|      |       |      |        |

## 3. Component states

<!-- Every state: default, hover, focus-visible, active, disabled, loading, error, plus the
pattern's own (open, selected, drag-over, …). Say "none of its own" where a state doesn't apply,
and why. A state must not rely on colour alone. -->

| State                 | <part> | <part> | Notes |
| --------------------- | ------ | ------ | ----- |
| Default               |        |        |       |
| Hover                 |        |        |       |
| Focus (focus-visible) |        |        |       |
| Active (pressed)      |        |        |       |
| Disabled              |        |        |       |
| Loading               |        |        |       |
| Error                 |        |        |       |

Motion: <durations and tokens; what reduced motion changes>.

## 4. Layout and variants

### 4.1 Breakpoints

<!-- Prefer the component's own width (container query) over viewport breakpoints. Cover desktop,
tablet, mobile, and pointer: coarse where it changes anything. -->

| Context | Width | Layout |
| ------- | ----- | ------ |
| Desktop |       |        |
| Tablet  |       |        |
| Mobile  |       |        |

### 4.2 Variants

<!-- Light / dark, density (compact / comfortable through tokens), and any approved `variant`
values (CLAUDE.md 6, Variants). Also right-to-left, forced colors, 200% zoom. -->

| Variant | What changes | How (token, attribute, media query) |
| ------- | ------------ | ----------------------------------- |
|         |              |                                     |

## 5. Wireframe

<!-- ASCII, one block per layout (wide, narrow) and for the key states. Label parts by their
`part` name. -->

```text
<wireframe>
```

## 6. Accessibility

### 6.1 Contrast (computed from the token values, WCAG 2.2)

| Pair | Light | Dark | Needs |
| ---- | ----- | ---- | ----- |
|      |       |      |       |

### 6.2 Focus indicator

<!-- Ring width, offset, colour token, where it's drawn, forced-colors value. 3:1 against every
background it sits on. -->

### 6.3 Targets

<!-- 24×24 CSS px minimum (WCAG 2.5.8); note any spacing exception. -->

| Target | Size |
| ------ | ---- |
|        |      |

### 6.4 Also

<!-- Forced colors, reduced motion, right-to-left, reflow, text spacing. -->

## 7. Theming hooks

<!-- Every component token from the approved spec with its semantic fallback. Mark tokens the
drawing adds "(new)"; they are listed again under Open items. -->

| Custom property | Fallback | Controls |
| --------------- | -------- | -------- |
|                 |          |          |

Parts for `::part()`: <list>. States for `:state()`: <list>.

## 8. Open items for the reviewer

<!-- Each amendment to the approved spec (new tokens, behaviour from assumption rows marked new),
each with a recommendation. Follow-ups outside this component (e.g. Figma variable drift) go here
too, marked as follow-ups. -->

1. <item, recommendation>
