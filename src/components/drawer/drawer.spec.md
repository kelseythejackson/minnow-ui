# `minnow-drawer` specification

**Status:** Stage 8 done 2026-12-07 (docs); Stage 7 done 2026-12-07 (tests); Stage 6 done 2026-12-07 (styling); Stage 5 done 2026-12-07 (keyboard and focus); Stage 4 done 2026-12-07 (semantics); Stage 3 done 2026-12-07 (scaffold); Stage 2 and 2b approved (`drawer.visual.md`; amendments V1 and V2)
**Approval:** Kelsey Jackson, 2026-12-07, in chat: decision B as amended ("use start, end, top,
bottom. the default is end"), then "Approve all" for decisions A and C–J as recommended.

## Assumptions

- WCAG 2.2 AA; the last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3,
  shadow DOM (CLAUDE.md sections 2 and 3).
- Purpose from CLAUDE.md section 9, row 39 ("Dialog's base, anchored to an edge") and
  `docs/backlog.md` ("Edge-anchored panel, modal or not"). This spec recommends modal only
  (decision A) and puts "or not" to the reviewer.
- Drawer reuses `src/components/dialog/dialog-base.ts` as Alert Dialog does
  (alert-dialog.spec.md decision A). Everything not listed here behaves as Dialog's approved
  decisions B, C, E, F, H, and K say, and is not re-argued.
- **Measured 2026-12-07:** two temporary Playwright 1.65 probes in Chromium, Firefox, and WebKit
  (scratch scripts, not in the repository), results quoted where used. Items not measured are
  marked **verify**.
- Not run: the docs site, axe, or any screen reader. Stage 9 cells are left empty.

## Summary

|                 |                                                                                        |
| --------------- | -------------------------------------------------------------------------------------- |
| Element         | `minnow-drawer`                                                                        |
| Class           | `MinnowDrawer`                                                                         |
| APG pattern     | [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)               |
| Native element  | `<dialog>` with `showModal()`, wrapped in the shadow root (as Dialog)                  |
| Gap it fills    | Edge placement that follows the writing direction, slide-in motion, full-height layout |
| Form-associated | No                                                                                     |
| Open contract   | Yes (as Dialog: opened from code only)                                                 |

**Purpose.** A modal panel that slides in from one edge of the viewport and fills that edge:
navigation on narrow screens, filters, a detail or settings pane, a cart. It is a modal dialog
in every respect that matters to assistive technology (role, name, inert page, Escape, focus
return); only its position, size, and motion differ.

**Use cases**

- Site navigation behind a menu button on a narrow screen.
- Filters for a results list, applied from the drawer's footer.
- Details of a selected row, without leaving the list.
- A short form (edit a record, add an item) where the page context should stay visible.

**Non-goals**

- A persistent, non-modal side panel that is part of the page layout (a sidebar). That is
  layout (CLAUDE.md section 1 non-goals): use the `mn-*` layout utilities and a native `<aside>`
  or `<nav>`.
- A drawer contained in an element rather than the viewport. It can't be modal there (nothing
  outside it becomes inert, Escape has no native close request), so it would be a different
  pattern; see "Considered and left out".
- A bottom sheet with drag handles and snap points. `placement="bottom"` gives the panel; the
  gestures are left out (decision J).

## APG pattern link

- Pattern: [Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
  The APG has no drawer pattern; a drawer is a modal dialog placed at an edge.
- Examples read: the pattern's [Modal Dialog Example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog/),
  as recorded in `dialog.spec.md` (fetched 2026-11-29; not re-fetched for this draft).
- Native element: `<dialog>` with `showModal()`. What it already does is recorded in
  `dialog.spec.md` (top layer, `::backdrop`, inert page, Tab confined to the dialog and the
  browser UI, Escape as `cancel`, focus return, `closedby`, `requestClose()`, `returnValue`).
- **What a drawer adds, measured 2026-12-07 in all three engines:**
  - Logical insets on a shadow `<dialog>` in the top layer follow the dialog's own inherited
    direction. With `inset-inline-end: 0` in an 800px viewport, an LTR host put the box at
    600–800px and a `dir="rtl"` host inside an LTR document put it at 0–200px, in Chromium,
    Firefox, and WebKit. So `placement="end"` mirrors with the host's direction, with no
    script.
  - Opening motion: a `translate` transition from `@starting-style` ran in all three engines
    (the box was part-way in 150ms after `showModal()`, one running animation).
  - Closing motion: with `transition-behavior: allow-discrete` on `display` and `overlay`, only
    Chromium kept the box drawn and sliding after `close()`. Firefox and WebKit computed
    `display: none` at once (no animations), so the drawer vanishes on close there.
    `CSS.supports('overlay', 'auto')` was `true` in Chromium and `false` in Firefox and WebKit
    in this probe. (CLAUDE.md section 5's Toast row says `CSS.supports()` accepts `overlay`
    everywhere; the two observations disagree, **verify** which form of the call each used.)
  - Non-modal `show()` with `closedby="closerequest"`: Escape fired a cancelable `cancel`, then
    `close`, in all three engines. A non-modal mode is technically possible (decision A).
  - A modal dialog's Escape after a user activation fired a cancelable `cancel` in all three.

## Deviations

| Deviation                                                                       | Reason                                                                                                                                                                                             | Source / evidence            |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Native `<dialog>` instead of `div role="dialog"`                                | As Dialog: the platform provides the top layer, inertness, Tab confinement, and Escape                                                                                                             | `dialog.spec.md`, Deviations |
| Modal only                                                                      | Decision A. The APG has no non-modal dialog pattern; a non-modal side panel is layout                                                                                                              | APG; CLAUDE.md 1             |
| Tab doesn't wrap; past either end focus visits the browser's UI, never the page | Native modal behavior, approved for Dialog (2026-11-29)                                                                                                                                            | `dialog.spec.md`, Stage 5    |
| Closing has no motion in Firefox and WebKit                                     | Decision D. A top-layer element can't stay drawn after `close()` without `overlay`, which those engines don't support (measured). Motion only; behavior, focus, and events are the same everywhere | Measured 2026-12-07          |
| No `aria-describedby`, no scroll lock, no `alertdialog`                         | As Dialog's deviations and decision H                                                                                                                                                              | `dialog.spec.md`             |

## Roles, states, and properties

| Item           | Value(s)                                                            | Set on                                                                      | Driven by                                                    | APG requirement |
| -------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------- |
| Role           | `dialog`, modal                                                     | Shadow `<dialog part="dialog">` (implicit role; implicit `aria-modal`)      | `open` → `showModal()` / `close()` (base)                    | APG; native     |
| Name           | The slotted heading's text, or `label`                              | Shadow `<dialog>`: `aria-labelledby="heading"` (same tree), or `aria-label` | Base (Dialog decision B); once-per-page warning with neither | APG             |
| Close button   | `button`, named by `close-label` (locale term `close`); icon hidden | Shadow `<button part="close-button">`                                       | Shown unless `no-close-button` (Dialog decision C)           | APG note 3      |
| Modality       | The page outside is inert; Tab stays inside                         | Native                                                                      | `showModal()`                                                | APG             |
| Placement      | Visual only; no ARIA                                                | Host attribute `placement`, read by `:host([placement=…])`                  | Decision B                                                   | n/a             |
| Host semantics | No `role` / `aria-*` attributes on the host                         | Host                                                                        | CLAUDE.md 3.3                                                | n/a             |

## Keyboard

| Key             | Action                                                                                                                  | Provided natively?                  | Test                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------- |
| Tab / Shift+Tab | Moves through the drawer's focusable elements (close button, slotted content, a scrolling body); never reaches the page | Yes (native modal)                  | Real Tab and Shift+Tab from the last and first element, at each `placement`        |
| Escape          | Closes it: cancelable `minnow-before-close`, then `minnow-close`; focus returns to the invoker                          | Native `cancel`, mapped by the base | Real Escape; cancelling; a Select inside consumes its own Escape first (section 5) |

No extra keys. Arrow keys are not used to close a drawer (no APG basis).

## Focus rules

- **Focusable element:** none on the host (no `delegatesFocus`, as Dialog). Focus lives on the
  close button and the author's slotted controls.
- **On open:** Dialog decision F, unchanged: a slotted `autofocus` element, else the first
  tabbable content (default slot, then `footer`), else the close button, else the dialog.
  Focus moves at `showModal()`, before the slide finishes; nothing waits for `transitionend`
  (tokens.css: "No component waits for transitionend").
- **On close:** focus returns to the element focused before it opened (native restoration,
  measured for Dialog). Closing motion, where it runs, doesn't delay this: the dialog is closed
  and the page is interactive while the box slides out.
- **Removal while open:** the base closes the native dialog on disconnect; `open` stays `true`.
- **Indicator:** the close button and a scrolling body have the standard `:focus-visible` ring
  (Dialog's styles); slotted controls keep their own.

## Flagged risks

| Source (section 5 row or "new")        | Difficulty                                                                                                                 | Mitigation                                                                                                                                                                                       | Status                   |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ |
| All                                    | IDREFs can't cross shadow boundaries                                                                                       | None cross: the name reference and the slotted heading meet in the shadow root (as Dialog)                                                                                                       | Inherited                |
| All (slotted content)                  | `slotchange` fires after the first render                                                                                  | The base reads slot content in `willUpdate`                                                                                                                                                      | Inherited                |
| All (focusing slotted components)      | A slotted Lit component inserted in the same task hasn't rendered                                                          | The base's initial-focus retry                                                                                                                                                                   | Inherited                |
| All (reflected properties)             | A non-null default reflects onto the host                                                                                  | `placement` uses `useDefault: true` with the variant converter, so `end` isn't written and an unknown value isn't rewritten                                                                      | Design                   |
| All (scrolling regions)                | A scrolling body with nothing focusable                                                                                    | The base's body Tab stop (Dialog decision K)                                                                                                                                                     | Inherited                |
| All (testing)                          | A color that eases reads as the old value; axe during a fade measures blended text                                         | Tests set `--minnow-drawer-motion-duration: 0s` (and the motion tokens) before reading colors or running axe                                                                                     | Design                   |
| All (testing, shadow stylesheet media) | WebKit keeps an old media result for a shared sheet with no connected instance                                             | The reduced-motion test file keeps one drawer connected for the whole file                                                                                                                       | Design                   |
| All (testing, Linux)                   | Dark-theme filler buttons fail axe in Linux WebKit                                                                         | `FILLER_BUTTONS` styling, as Dialog's tests                                                                                                                                                      | Design                   |
| Dialog                                 | Naming, initial focus, inertness of slotted content, `method="dialog"` forms                                               | Inherited from the base; Drawer's tests repeat the core cases for `minnow-drawer`                                                                                                                | Inherited                |
| Open-state components (rule 4)         | Escape's `cancel` may be non-cancelable without user activation                                                            | `cancelable` follows the native event (base)                                                                                                                                                     | Inherited                |
| Select, Tooltip                        | Escape inside a modal dialog                                                                                               | They consume Escape only while open                                                                                                                                                              | Inherited                |
| Toast                                  | A toast region outside an open modal is inert                                                                              | The base's `toasts` slot and `modal-layer.ts` already cover any subclass                                                                                                                         | Inherited; test one case |
| Forced colors                          | Shadow and backdrop color are removed                                                                                      | A `CanvasText` border on the inner edge, `box-shadow: none` set directly                                                                                                                         | Design                   |
| new                                    | Closing motion: Firefox and WebKit hide a top-layer dialog at once after `close()` (measured)                              | Decision D: opening slides everywhere; closing slides where `overlay` is supported; no script fallback. A test asserts the engine difference so a fix is noticed. Add a section 5 row in Stage 6 | Measured                 |
| new                                    | `placement` must follow the writing direction in the top layer                                                             | Logical insets follow the dialog's inherited direction in all three engines (measured); tests cover `dir="rtl"` on the host inside an LTR page and the reverse                                   | Measured                 |
| new                                    | The slide offset: `translate` has no logical form, so the off-screen side depends on direction                             | `:host(:dir(rtl))` flips the sign for `start` and `end`; tested in both directions. **verify** `:host(:dir(rtl))` matches in all three engines (Stage 4)                                         | Design, **verify**       |
| new                                    | Narrow screens: a full-width drawer leaves no backdrop to tap with `light-dismiss`, and hides that the page is still there | Decision E: the size is capped at the viewport minus `--minnow-space-8` on the drawer's axis                                                                                                     | Design                   |
| new                                    | iOS Safari's dynamic toolbar: `100vh` overshoots the visible area                                                          | Full-height placements use `block-size: 100dvh` (as Dialog's cap); Stage 9 checks iOS                                                                                                            | **verify** in Stage 9    |
| new                                    | Content under the iOS home indicator or a notch at the `bottom` and `start` / `end` edges                                  | Padding adds `env(safe-area-inset-*)` on the edge the drawer touches (a platform value, not a raw value). **verify** that `viewport-fit=cover` pages need it; Stage 9 checks iOS                 | Design, **verify**       |

## Semantics placement decision

- **Branch A, a native element in the shadow root:** the base's `<dialog part="dialog">`,
  opened with `showModal()`. Drawer changes styles only; its render is the base's.
- **Why:** a drawer is a modal dialog. The native element gives every required behavior, and
  the base already solves naming, initial focus, forms, removal, and the toast layer.
- **Accessible name:** the `heading` slot's wrapper (`aria-labelledby="heading"`, same tree), or
  `label`. With neither, the base's once-per-page warning (it names `minnow-drawer`).
- **Cross-tree relationships:** none cross a boundary (as Dialog).

## API

### Properties and attributes

Inherited members behave exactly as in `minnow-dialog`; each is re-documented in Drawer's
JSDoc so the manifest lists it.

| Property        | Attribute         | Type                    | Default     | Reflects | Observed | Native equivalent    | Description                                                                                                                                                                                                        |
| --------------- | ----------------- | ----------------------- | ----------- | -------- | -------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `open`          | `open`            | `boolean`               | `false`     | Yes      | Yes      | `dialog.open`        | Inherited. `true` opens it modally; no events when set in code                                                                                                                                                     |
| `placement`     | `placement`       | `MinnowDrawerPlacement` | `'end'`     | Yes      | Yes      | none                 | **New.** The edge it slides from: `start`, `end`, `top`, `bottom`. `start` and `end` follow the writing direction; `top` and `bottom` are the block edges. Unknown values read as `end` and warn once (decision B) |
| `label`         | `label`           | `string \| undefined`   | `undefined` | No       | Yes      | none (`aria-label`)  | Inherited. The name when there is no visible heading                                                                                                                                                               |
| `closeLabel`    | `close-label`     | `string \| undefined`   | `undefined` | No       | Yes      | none                 | Inherited. The close button's name; default the locale's `close` term ("Close")                                                                                                                                    |
| `noCloseButton` | `no-close-button` | `boolean`               | `false`     | Yes      | Yes      | none                 | Inherited. Hides the built-in close button                                                                                                                                                                         |
| `lightDismiss`  | `light-dismiss`   | `boolean`               | `false`     | Yes      | Yes      | `closedby="any"`     | **Same as Dialog's** (decision C). A backdrop click closes it, as a user action                                                                                                                                    |
| `returnValue`   | —                 | `string`                | `''`        | n/a      | n/a      | `dialog.returnValue` | Inherited. The closing button's value from a `method="dialog"` form, or `''`                                                                                                                                       |

```ts
export const DRAWER_PLACEMENTS = ['start', 'end', 'top', 'bottom'] as const;
export type MinnowDrawerPlacement = (typeof DRAWER_PLACEMENTS)[number];
```

`lightDismiss` is declared on Drawer, not moved into the base, so Alert Dialog keeps not having
it (alert-dialog.spec.md). Dialog's and Drawer's declarations are two lines each; sharing them
through a mixin isn't worth a third file.

### Methods

| Method                       | Signature                | Returns | Fires events?                              | Description                                      |
| ---------------------------- | ------------------------ | ------- | ------------------------------------------ | ------------------------------------------------ |
| `show()`                     | `()`                     | `void`  | no                                         | Opens it modally (open contract rule 6)          |
| `hide()`                     | `()`                     | `void`  | no                                         | Closes it                                        |
| `toggle(force?)`             | `(force?: boolean)`      | `void`  | no                                         | Toggles, or sets to `force`                      |
| `requestClose(returnValue?)` | `(returnValue?: string)` | `void`  | `minnow-before-close`, then `minnow-close` | Closes as if the user asked, for a Cancel button |

### Events

Native events that pass through: `click`, `focusin` / `focusout`, `keydown`, `submit` (a
`method="dialog"` submit is cancelled by the base, as natively).

| Event                 | Type / detail                                                              | Bubbles | Composed | Cancelable                                               | Fired when                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------- | ------- | -------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `minnow-before-close` | `CustomEvent<MinnowDialogCloseEventDetail>` `{ open: false, returnValue }` | Yes     | Yes      | Yes, except an Escape the browser won't let be cancelled | The user is about to close it: Escape, the close button, a backdrop click with `light-dismiss`, a `method="dialog"` form, `requestClose()` |
| `minnow-close`        | `CustomEvent<MinnowDialogCloseEventDetail>` `{ open: false, returnValue }` | Yes     | Yes      | No                                                       | After it closed and focus was restored; doesn't wait for closing motion                                                                    |

No `minnow-before-open` / `minnow-open`: opened from code only (Dialog decision G). The event
names and detail type are Dialog's; Drawer re-exports `MinnowDialogCloseEventDetail` and declares
no `HTMLElementEventMap` entry (CLAUDE.md section 5, event typing).

### Slots

| Slot      | Expected content                   | Fallback | Empty behavior                                            |
| --------- | ---------------------------------- | -------- | --------------------------------------------------------- |
| `heading` | The visible title, usually an `h2` | none     | The header still holds the close button; `label` names it |
| (default) | The body                           | none     | Takes the remaining height; scrolls when tall             |
| `footer`  | Actions (Apply, Cancel)            | none     | Hidden; takes no space                                    |

`toasts` is the base's package-internal slot and stays undocumented.

### Parts

Same parts as Dialog, so a theme written for one carries to the other.

| Part           | Element              | Description                                                      |
| -------------- | -------------------- | ---------------------------------------------------------------- |
| `dialog`       | `<dialog>`           | The panel; flush with its edge, full length of that edge         |
| `header`       | `<div>`              | Holds the heading and the close button                           |
| `heading`      | `<div id="heading">` | Wraps the `heading` slot; the name                               |
| `close-button` | `<button>`           | The built-in close button                                        |
| `body`         | `<div>`              | Wraps the default slot; scrolls; a Tab stop while it overflows   |
| `footer`       | `<div>`              | Wraps the `footer` slot; hidden when empty; stays at the far end |

There is no `base` part, as in Dialog: the host is `display: contents` and the native
`<dialog>` is the root box (`dialog.spec.md`, Parts). **verify** the reviewer accepts that
precedent again rather than renaming `dialog` to `base`, which would differ from Dialog.

### Custom states and host selectors

| Selector                       | When it matches                      | Use                         |
| ------------------------------ | ------------------------------------ | --------------------------- |
| `:host([open])`                | Open                                 | Page recipes (scroll lock)  |
| `:host([placement='start'])` … | The chosen edge (absent means `end`) | Edge-specific author styles |
| `:host([no-close-button])`     | Close button hidden                  | Layout adjustments          |
| `:host([light-dismiss])`       | Backdrop click closes                |                             |

No custom states: every state is already a reflected attribute.

### Tokens

| Component token                    | Semantic fallback                                                         | Used for                                                                                                                                           | Forced-colors value |
| ---------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `--minnow-drawer-bg`               | `--minnow-color-surface`                                                  | Background                                                                                                                                         | (browser)           |
| `--minnow-drawer-fg`               | `--minnow-color-text`                                                     | Text                                                                                                                                               | (browser)           |
| `--minnow-drawer-size`             | new `--minnow-size-drawer` (`--minnow-scale-size-320`, 20rem; decision E) | Width for `start` / `end`; for `top` / `bottom`, the most height, sized to content (amendment V2); capped at the viewport minus `--minnow-space-8` | —                   |
| `--minnow-drawer-padding`          | `--minnow-space-6`                                                        | Inner spacing at the edges (plus the safe-area inset on the touching edge)                                                                         | —                   |
| `--minnow-drawer-gap`              | `--minnow-space-4`                                                        | Space between header, body, and footer                                                                                                             | —                   |
| `--minnow-drawer-radius`           | `--minnow-radius-popup`                                                   | The two corners away from the edge; the corners on the edge are square                                                                             | —                   |
| `--minnow-drawer-shadow`           | `--minnow-shadow-raised`                                                  | Elevation                                                                                                                                          | removed directly    |
| `--minnow-drawer-backdrop`         | `--minnow-color-backdrop`                                                 | `::backdrop` color                                                                                                                                 | (browser)           |
| `--minnow-drawer-border-color`     | `--minnow-color-border` (amendment V1)                                    | The inner edge's border                                                                                                                            | `CanvasText`        |
| `--minnow-drawer-focus-ring-color` | `--minnow-focus-ring-color`                                               | Close button and scrolling body rings                                                                                                              | (browser)           |
| `--minnow-drawer-motion-duration`  | `--minnow-motion-duration-medium` (200ms; 0 under reduced motion)         | The slide, and the backdrop fade                                                                                                                   | —                   |

Drawer-prefixed tokens, not Dialog's: CLAUDE.md section 4 names component tokens by component,
and a page may well want a narrow dialog and a wide drawer at once.

### Form behavior

- Form-associated: **no** (nothing to submit; as Dialog).
- A slotted `<form method="dialog">` closes it, with the submitter's `value` as `returnValue`
  (Dialog decision E, inherited).
- `formDisabledCallback`, `formResetCallback`, `formStateRestoreCallback`: n/a.
- Implicit submission: as native for the author's own form inside.

## Lifecycle and reactivity

- Shadow root: open; no `delegatesFocus` (initial focus is chosen by the base).
- Constructor: none of Drawer's own; the base attaches nothing to the document.
- `connectedCallback` / `disconnectedCallback`: the base's (submit listener, re-sync after a
  move, close on removal, leave the modal layer, disconnect the body observer).
- `placement` changes restyle only; changing it while open moves the panel at once (no motion
  between edges, since `@starting-style` applies only on show). Documented, tested.
- Slot changes: the base's `willUpdate` reading.

## Theming, right-to-left, and motion

- **Theming surface:** the tokens above and Dialog's parts.
- **Variants:** none. Placement is position, not appearance, so it is its own attribute (CLAUDE.md
  section 6, Variants).
- **Right-to-left:** `start` / `end` follow the host's direction (measured): `end` is the right edge in left-to-right and the left edge in right-to-left. The
  slide's `translate` sign flips under `:host(:dir(rtl))`. The close button sits at the inline end
  of the header in every placement.
- **Vertical writing modes:** the styles use logical properties only (CLAUDE.md section 4), so
  `top` / `bottom` are drawn with `inset-block-start` / `inset-block-end`: the top and bottom
  in every horizontal writing mode. In a vertical writing mode they would be the block edges
  (the sides), which the names don't describe; not supported in this version, documented.
- **Motion (decision D):** opening slides from the edge and fades the backdrop over
  `--minnow-drawer-motion-duration`, through `@starting-style`. Closing slides out where the
  engine supports `overlay` (Chromium, measured); elsewhere it disappears at once.
- **Reduced motion:** the motion tokens are zeroed (tokens.css), so the drawer appears and
  disappears at once. No fade replacement: the backdrop and panel appearing is not motion.
- **Forced colors:** a `CanvasText` border on the inner edge and `box-shadow: none`, set
  directly on the panel (CLAUDE.md section 5, Forced colors row).

## Browser support and progressive enhancement

- Platform features: `<dialog>` and `showModal()`, `closedby`, logical insets in the top layer,
  `@starting-style`, `transition-behavior: allow-discrete` (all measured in three engines);
  `overlay` (Chromium only, measured); `:host(:dir())` (**verify**); `dvh` units (Baseline).
- Before definition: the author's light DOM (heading, body, footer) shows inline in the page.
  The docs recommend the no-JS recipe `minnow-drawer:not(:defined) { display: none; }`, as for
  Dialog.
- Without JavaScript: nothing opens it, so content placed only in a drawer is unreachable. The
  docs say to keep essential navigation reachable without it (a link to a page listing it).
- Engine differences: closing motion only (above).

## Considered and left out

| Feature                                             | Why not                                                                                                                                                                 |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Non-modal mode (`modal="false"`)                    | Decision A. Feasible (measured), but the APG has no non-modal dialog pattern and Dialog declined it (decision A there). Add to both together later if asked             |
| Contained drawer (inside an element)                | Not a modal dialog: no inert page, no native Escape. It is page layout or a Disclosure                                                                                  |
| A `source` / reason in the close event detail       | Useful for "warn before discarding only on backdrop click", but it changes Dialog's and Alert Dialog's events too. Decision G                                           |
| Swipe or drag to close                              | Decision J. No APG basis; the close button and Escape already close it, and a gesture needs its own pointer handling and tests. Can be added later without breaking API |
| Resizing by drag                                    | A Window Splitter inside the page is the pattern for that                                                                                                               |
| `size` attribute (small / large)                    | CLAUDE.md section 6: no `size` attribute; the size token covers it                                                                                                      |
| Push / reveal layouts (moving the page)             | Layout, and a modal dialog leaves the page in place                                                                                                                     |
| Declarative opening (`commandfor`, data attributes) | Dialog decision G: invoker commands can come later for both; `commandfor` doesn't reach a shadow `<dialog>` today                                                       |
| Built-in scroll lock                                | Dialog decision H: the docs give `:root:has(minnow-drawer[open]) { overflow: hidden; }`                                                                                 |

## Reviewer decisions

Approved 2026-12-07: B as the reviewer amended it, every other decision as recommended.

1. **A. One element on Dialog's base, modal only.** Recommendation: `<minnow-drawer>` extends
   `MinnowDialogBase` as Alert Dialog does, with no non-modal mode. Alternative: a `modal`
   attribute now (measured to work with `show()` and `closedby`), which would make Drawer differ
   from Dialog; or a `placement` attribute on `minnow-dialog` instead of a new element, which
   mixes edge layout and motion into Dialog's centred box.
2. **B. `placement`.** **Decided by the reviewer (Kelsey Jackson, 2026-12-07, in chat):**
   `start | end | top | bottom`, default `end`, reflecting, through `variantConverter` with
   `useDefault: true`. `start` / `end` are the inline edges and follow the writing direction;
   `top` / `bottom` are the block edges (`inset-block-start` / `-end` in the styles). The
   word set was then applied to Tooltip and Popover (their amendment P1, 2026-12-07), so all three use the same words (`MinnowPlacement` in `src/internal/anchored-popup.ts`). The proposed
   `inline-start | inline-end | block-start | block-end` was not taken.
3. **C. Dismissal.** Recommendation: as Dialog: Escape always closes; a backdrop click closes
   only with `light-dismiss`. Alternative: light dismiss on by default for Drawer, which many
   navigation drawers expect, at the cost of an inconsistent default and lost form input on a
   stray tap.
4. **D. Motion.** Recommendation: slide in from the edge and fade the backdrop over
   `--minnow-drawer-motion-duration` (200ms), CSS only; closing slides only where `overlay` is
   supported, and the difference is documented and asserted. Alternative: script the close
   (keep the dialog open until a `transitionend`), which would leave the page inert during the
   slide and break tokens.css's "no component waits for transitionend" rule; or no motion, as
   Dialog.
5. **E. Size and the new token.** Recommendation: add `--minnow-size-drawer: var(--minnow-scale-size-320)`
   (20rem) to tokens.css; the panel is `min(100% − --minnow-space-8, --minnow-drawer-size)` on its
   axis, so a strip of page stays visible and tappable. Alternative: full width below a
   breakpoint, which hides that the page is still there.
6. **F. Inherited behavior.** Recommendation: naming, close button, forms, initial focus, scroll
   recipe, and the scrolling body exactly as Dialog decisions B, C, E, F, H, K, with the same
   slots and parts. Alternative: re-decide any of them for Drawer.
7. **G. Close event reason (open question).** Recommendation: not in this version; if wanted,
   add `detail.source` (`'escape' | 'close-button' | 'backdrop' | 'form' | 'request'`) to the base
   in its own amendment, so Dialog, Alert Dialog, and Drawer gain it together (additive, minor).
   Alternative: add it now, Drawer only, which splits one event's shape across components.
8. **H. Safe areas.** Recommendation: add `env(safe-area-inset-*)` to the padding on the edges
   the drawer touches. Alternative: leave it to authors.
9. **I. CLAUDE.md.** Recommendation: add a section 5 "Drawer" row in Stage 6 for the closing
   motion and the logical-inset measurement, and move Drawer from `planned` to built in the docs
   site data at Stage 8. Show CLAUDE.md edits as a diff first.
10. **J. Gestures.** Recommendation: no swipe to close in this version. Alternative: a swipe on
    touch, with tests in Stage 5 and a Stage 9 check.

## Amendments

Approved by Kelsey Jackson, 2026-12-07, in chat ("Approve both"), from `drawer.visual.md` open
items 1 and 2.

- **V1 (2026-12-07): inner-edge line by default.** `--minnow-drawer-border-color` falls back to
  `--minnow-color-border` (was transparent): a 1px line on the edge facing the page, in both
  themes. In the dark theme the backdrop is the page's own colour, so the panel is 1.00:1 against
  it and had no visible edge; the line is 4.15:1 there. No new token; forced colors still use
  `CanvasText`.
- **V2 (2026-12-07): `top` / `bottom` height (clarifies decision E).** A `top` or `bottom` drawer
  sizes to its content, capped at `--minnow-drawer-size` and at the viewport minus
  `--minnow-space-8`; its body scrolls past the cap. `start` / `end` drawers always run the full
  height, at exactly the size token (capped the same way).

## Stage 3 results (2026-12-07)

- **Files:** `drawer.ts` (`MinnowDrawer` extends the internal `MinnowDialogBase`, decision A;
  adds `placement` through `variantConverter` with `useDefault: true`, and `light-dismiss`
  through `closedByValue()`, decision C), `drawer.styles.ts` (layered after Dialog's styles;
  placement, size, edge, and motion are Stage 6), `drawer.test.ts` (two smoke tests). Exported
  from `src/index.ts` with `DRAWER_PLACEMENTS` and `MinnowDrawerPlacement`, and as
  `minnow/drawer` in `package.json`; `MinnowDialogCloseEventDetail` re-exported, no event map
  entry.
- **Token:** `--minnow-size-drawer: var(--minnow-scale-size-320)` added to `tokens.css`
  (decision E).
- **One change in the base:** `MinnowDialogBase.styles` is typed `CSSResultGroup`, so a subclass
  can add its own sheet after Dialog's. No behavior change.
- **Checks:** typecheck, ESLint, and Prettier pass; the smoke tests and Dialog's and Alert
  Dialog's suites pass in Chromium, Firefox, and WebKit (94 tests each); the manifest lists six
  attributes, both events, three slots, six parts, and eleven custom properties; `build`,
  `build:types`, and `check:types` pass.

## Stage 4 results (2026-12-07)

**Built:** nothing new in Drawer's code. Role, name, modality, and the close button's name all
come from the base unchanged (decision A): the shadow `<dialog part="dialog">` keeps its implicit
`dialog` role, is opened with `showModal()`, and is named by `aria-labelledby="heading"` (the
heading slot's wrapper, same tree) or by `aria-label` from `label`. `placement` adds no ARIA.
The host carries no `role` or `aria-*` attribute, open or closed.

**Chromium's accessibility tree, via CDP** (generic and text nodes omitted; page built with
`build:cdn`, opened after a real click on the opener). The page behind is absent while open:

```text
dialog "Filters" modal=true
  heading "Filters"
  button "Close"
  checkbox "In stock" focused=true checked=false
  button "Apply"

dialog "Site navigation" modal=true          (label, placement="start", close-label)
  button "Close menu"
  link "Home" focused=true
```

After `hide()` the tree is the page again, with focus back on the opener. Firefox's and WebKit's
trees are Stage 9 (CLAUDE.md section 5, "All (testing)").

**Tests added** (`drawer.test.ts`, "semantics" and "axe"; 12 tests, passing in Chromium,
Firefox, and WebKit):

| Roles table row | Test                                                                                  |
| --------------- | ------------------------------------------------------------------------------------- |
| Role            | "is a native dialog with the implicit dialog role, shown modally" (`:modal`)          |
| Name            | "is named by its slotted heading…", "uses label…", "warns once per page…"             |
| Close button    | "names the close button from the locale term, or close-label" (and `no-close-button`) |
| Modality        | "keeps the page behind inert"                                                         |
| Placement       | "placement adds no ARIA: the dialog is the same at every edge"                        |
| Host semantics  | "puts nothing on the host (CLAUDE.md 3.3), open or closed"                            |

axe reports no violations at each placement, with `label`, with `no-close-button`, with
`light-dismiss`, right to left, and closed. The dark theme, forced colors, and long content are
Stage 6 and 7, once Drawer has its own styles.

## Stage 5 results (2026-12-07)

**Built:** nothing new in Drawer's code. Tab containment, Escape, initial focus, focus return,
`light-dismiss`, `method="dialog"` forms, removal, and the scrolling body's Tab stop all come from
the base unchanged (decision A, decision F). No gaps were found.

**Tests added** (`drawer.test.ts`; 27 tests in all, passing in Chromium, Firefox, and WebKit, two
runs in a row, with Dialog's and Alert Dialog's suites unchanged: 119 per engine):

| Keyboard table / focus rule  | Test                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Tab / Shift+Tab              | "Tab and Shift+Tab never reach the page behind, at every placement" (real keys)                                                 |
| Escape                       | "Escape closes as a user action, and focus returns to the opener, at every placement"; "after a click inside, cancelling…"      |
| Escape with a Select inside  | "a Select inside consumes the first Escape; the second closes the drawer"                                                       |
| On open                      | "initial focus": body before footer, `autofocus` wins, footer, close button; each at every placement                            |
| On close                     | close button, Escape, backdrop (`light-dismiss`), `method="dialog"` form: focus back on the opener; a Minnow button invoker too |
| Light dismiss                | "a backdrop click closes it only with light-dismiss, at every placement" (the click point is found outside the panel)           |
| Removal while open           | "closes without events when removed, and opens modally again when added back"                                                   |
| Placement changed while open | "changing placement while open keeps it open, modal, and focus where it was"                                                    |
| Scrolling body               | "a body taller than the panel is a Tab stop, but not the initial focus" (WebKit skips the close button, Button row)             |

- **Found in the stage:** the scrolling-body test failed in all three engines until the file
  loaded `tokens.css`: the base's height cap, `100dvh - 2 * var(--minnow-space-6)`, is invalid
  without the token, so nothing overflowed. Already a known rule (CLAUDE.md section 5, "All
  (testing)": load `tokens.css` for the whole file when sizes come from tokens); the file now
  does.
- **Re-run after Stage 6:** until then the panel is still drawn where Dialog draws it, so the
  placement loops prove the behavior is the same at every placement, not yet at every edge. The
  backdrop click picks a viewport corner outside the panel, so it holds once the panel moves.

## Stage 6 results (2026-12-07)

**Built:** `drawer.styles.ts`, layered after Dialog's sheet.

- **Tokens:** every value is a `--minnow-drawer-*` token with its semantic fallback, or a space
  token; system colors only in the forced-colors block. The panel styles its own box from
  Drawer's tokens and sets Dialog's `--minnow-dialog-padding`, `-gap`, and `-focus-ring-color`
  from Drawer's, for the parts whose rules are Dialog's; so a page's `--minnow-dialog-*` values
  don't reach a drawer (tested).
- **Geometry (B, E, V2):** flush with its edge, full length; `start` / `end` the size token wide,
  `top` / `bottom` full width and sized to content up to the token; never more than the viewport
  minus `--minnow-space-8`. `end` is the base rule, so an unknown `placement` attribute draws at
  the end, as the property reads (tested). Measured identical in Chromium, Firefox, and WebKit
  at every placement, right to left, dark, 320px, and forced colors (Playwright, `build:cdn`).
- **Edge (V1):** a border only on the side facing the page, the corners away from the edge
  rounded.
- **Safe areas (H):** `env(safe-area-inset-*)` padding on each edge the panel touches, sides
  swapped in right-to-left. Not testable in headless engines (the insets are 0); Stage 9 on a
  notched device.
- **Motion (D):** opening slides in and fades the backdrop over the medium duration in all three
  engines; closing slides out only in Chromium. Measured: `CSS.supports('overlay', 'auto')` is
  true only in Chromium and matches exactly where the closing slide runs; the test asserts that
  correlation. Reduced motion zeroes the duration (tested).
- **Forced colors:** a `CanvasText` inner edge and no shadow, set directly (tested where the
  emulation works).
- **200% text size:** the panel doubles to 40rem, then the viewport cap applies (tested with a
  200% root font size).

**Tests added** (`drawer.test.ts`, "styling" and "motion"; 44 tests in all, passing in Chromium,
Firefox, and WebKit, with Dialog's and Alert Dialog's suites unchanged: 136 per engine). The file
sets `--minnow-drawer-motion-duration: 0s` except in the motion tests, so boxes and colors are
read at rest (CLAUDE.md section 5, "All (testing)"). The Stage 5 tests now run against the real
geometry and pass at every edge.

**Differences from `drawer.visual.md`:** the slide starts from `100% + --minnow-space-8` beyond
the edge, not `100%`, so the shadow doesn't show at the edge before the slide starts.

**Found:** `CSS.supports('transition-property', 'overlay')` is true in every engine (any name
parses), while `CSS.supports('overlay', 'auto')` is true only in Chromium. CLAUDE.md's Toast row
says `CSS.supports()` "accepts `overlay` everywhere"; that holds only for the first form. The
proposed section 5 change (decision I) adds a Drawer row and clarifies the Toast row; approved by Kelsey Jackson, 2026-12-07, in chat ("Apply it"), and applied.

## Stage 7 results (2026-12-07)

**Tests added** ("properties, events, and edge cases"; 57 tests in `drawer.test.ts`, passing in
Chromium, Firefox, and WebKit twice in a row): every attribute read and reflected (`label` and
`close-label` don't reflect, as Dialog), `open` in markup, `show()` / `hide()` / `toggle()` /
`toggle(force)` silent, `requestClose()` while closed, a cancelled then completed
`requestClose(value)`, no open events even from a user click, the close events' bubbling,
composition, and cancelability, `light-dismiss` set while open, empty footer and header, a
heading and footer added while open, placement changed while open (no slide), the invoker
removed, and a drawer over a dialog.

**Coverage map.** Every row of the API and the two tables has at least one test:

| Spec item                                 | Tests                                                                                          |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `open`                                    | "reads and reflects…", "opens modally when open is set in markup", "show(), hide(), toggle()…" |
| `placement`                               | scaffold tests, "reads and reflects…", the Stage 6 geometry tests, "changing placement…"       |
| `label`, `close-label`, `no-close-button` | "reads and reflects…", "uses label…", "names the close button…", "hides an empty footer…"      |
| `light-dismiss`                           | "a backdrop click closes it only with light-dismiss…", "light-dismiss set while open…"         |
| `returnValue`, `requestClose()`           | "a slotted form method=dialog…", "requestClose(value)…", "requestClose() on a closed drawer…"  |
| `minnow-before-close`, `minnow-close`     | Escape, close button, backdrop, form, "close events bubble and are composed…"                  |
| No open events                            | "show(), hide(), toggle()…", "fires no open events, even when opened from a user click…"       |
| Slots (`heading`, default, `footer`)      | "is named by its slotted heading…", "hides an empty footer…", "a heading or footer added…"     |
| Parts, tokens                             | Stage 6 styling tests                                                                          |
| Roles table (all rows)                    | Stage 4 table                                                                                  |
| Keyboard table and focus rules (all rows) | Stage 5 table, plus "over a dialog…" and "with the invoker removed…"                           |

Full suite (`npm test`, 52 files): Chromium 2790 passed, Firefox 2785 passed and 5 skipped (the
known foreground-drag skips, CLAUDE.md section 5), WebKit 2790 passed; none failed.

axe: every placement, `label`, `no-close-button`, `light-dismiss`, right to left, closed (Stage
4); dark theme, right to left at the bottom, a form, tall scrolling content (Stage 6).

- **Dropped:** a test that Escape closes even when `minnow-before-close` is cancelled, with no
  prior interaction. Whether the browser lets that Escape be cancelled depends on the page's
  user-activation history, so the result changed with the tests before it. It tests a browser
  rule, not Drawer; the cancel path after an interaction is tested.

## Stage 8 results (2026-12-07)

- **JSDoc:** complete since Stage 3; the manifest lists six attributes, both events, three
  slots, six parts, and eleven custom properties, and is regenerated.
- **`drawer.docs.md`:** usage, "Drawer or something else?", examples for each placement (end
  with a `method="dialog"` form, start with `light-dismiss` and `label`, top and bottom sized to
  content), a details panel with `autofocus` on the heading, right to left with `close-label`,
  keeping it open, the scroll-lock and not-defined recipes, and theming with tokens and parts;
  then the API, accessibility notes, known limits (closing motion only in Chromium, no swipe,
  horizontal writing modes only), and do / don't.
- **Docs site (decision I):** Drawer moved from `planned` to the components list in
  `site/src/data/components.mjs` (Overlays, after Dialog). `docs:build` passes with a
  `/components/drawer/` page; its warnings are the site's existing ones. The built page was
  checked in the browser pane: the end and bottom examples open and close, no console errors.

## Spec readiness: 8/10

The API is Dialog's plus one attribute and one token, with the edge, direction, and motion
behavior measured in three engines; `:host(:dir())`, safe areas, and iOS height remain to verify
and don't change the API.

## Screen reader results

(Stage 9: filled in by a person running the matrix.)

## Cross-browser results

(Stage 9.)
