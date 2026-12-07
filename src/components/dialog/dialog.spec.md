# `minnow-dialog` specification

**Status:** Stage 6 done (box, backdrop, and close button on tokens; two new semantic tokens; forced colors, RTL, reduced motion, tall content checked); Stage 7 next
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all ten Reviewer
decisions, A–J, as recommended.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
  (fetched 2026-11-29).
- Example read: [Modal Dialog Example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog/)
  ("Page last updated: 4 March 2026", fetched 2026-11-29). It uses `div role="dialog"` with
  `aria-modal="true"` and `aria-labelledby` the title, not a native `<dialog>`. Its four dialogs
  show the initial-focus rules:
  - the first input (a form)
  - a paragraph with `tabindex="-1"` (long text whose only control is at the end)
  - the OK button (a confirmation)
  - the only control

  It warns not to make the `role="dialog"` element itself focusable.

- Native element: `<dialog>` with `showModal()` (MDN fetched 2026-11-29; Baseline since March
  2022). It already provides:
  - the dialog role, with an implicit `aria-modal="true"` when modal
  - the top layer, and `::backdrop`
  - an inert page behind it
  - Tab confined to the dialog, and focus moved inside on open
  - Escape, as a `cancel` event, then `close`
  - restoring focus on close (**verify** across a shadow root)
  - `closedby` (`any` adds light dismiss, `closerequest`, `none`), `requestClose()`, and
    `returnValue`
- **Measured 2026-11-29** (a temporary probe test in Playwright's Chromium, Firefox, and WebKit,
  since deleted): `closedBy` exists, `requestClose()` fires a cancelable `cancel` then `close`,
  `:modal` matches, and focus moves inside on `showModal()`, in all three engines.
- CLAUDE.md section 5, Dialog row: wrap native `<dialog>` and `showModal()`; name it with
  `label` or element reflection; test initial focus with slotted content.

### What the pattern says

| Topic           | APG                                                                                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roles           | `dialog`, containing everything needed to operate it; `aria-modal="true"`, but only when code blocks all interaction outside and styling obscures it                                                                      |
| Name            | `aria-labelledby` a visible title, or `aria-label`                                                                                                                                                                        |
| Description     | `aria-describedby` optional; only for simple content; omit when the content has lists, tables, or several paragraphs                                                                                                      |
| Tab / Shift+Tab | Moves through the focusable elements inside the dialog (slotted content and the close button); past either end, focus visits the browser's UI, never the page behind (measured in Stage 5; deviation approved 2026-11-29) |
| Escape          | Closes the dialog                                                                                                                                                                                                         |
| Initial focus   | Usually the first focusable element. A static element at the top (`tabindex="-1"`) when the content is structured or long. The least destructive action for an irreversible step. The most used action (OK) for a message |
| Focus on close  | The invoking element, unless it no longer exists or the workflow points somewhere more logical                                                                                                                            |
| Close button    | Strongly recommended: a visible button that closes the dialog                                                                                                                                                             |
| `alertdialog`   | A separate pattern for brief, urgent messages                                                                                                                                                                             |

### Open contract misfits (from `disclosure.spec.md`, open contract rules)

- **Rule 1:** `open = true` must mean `showModal()`, not the native `open` attribute, which
  shows a non-modal dialog with no top layer.
- **Rule 3:** code that wants "closed for any reason" must track its own calls, because
  events fire for user actions only.
- **Rule 4:** a close request from Escape or a back gesture is a native `cancel` event, which
  browsers may make non-cancelable without recent user activation, so `minnow-before-close`
  can't always be honoured for Escape. **verify** per engine with a real Escape (the probe
  covered only `requestClose()` from script, which was cancelable).
- **Rule 6:** `show()` opens modally, unlike native `dialog.show()`.

## Deviations

| Decision                                                                                          | Reason                                                                                                                                                                                                   | Source                |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Native `<dialog>` instead of `div role="dialog"` as in the APG example                            | CLAUDE.md 3.2 and section 5. The platform provides the top layer, inertness, Tab confinement, and Escape, which the example scripts by hand                                                              | CLAUDE.md             |
| Modal only; no non-modal mode                                                                     | Open contract rule 6. A non-modal dialog is a different pattern (no inertness, no Escape by default). It can be added later                                                                              | `disclosure.spec.md`  |
| Initial focus chosen by Minnow, not only the platform's "first focusable"                         | Decision F. The built-in close button sits in the shadow header, before the slotted content, so the platform would focus it first; the APG wants the content's first control (or a chosen element) first | APG note 1            |
| Tab doesn't wrap inside the dialog; past either end focus visits the browser's UI, never the page | Native modal behavior in all three engines (Stage 5). Not a keyboard trap (WCAG 2.1.2), and a scripted wrap would stop keyboard users reaching the browser's address bar. Approved 2026-11-29            | APG keyboard; Stage 5 |
| No `aria-describedby`                                                                             | The APG makes it optional and warns against it for structured content, which is most dialog content. Authors put any description in the body                                                             | APG                   |
| No `alertdialog`                                                                                  | A separate APG pattern; a later component or attribute                                                                                                                                                   | APG                   |
| No scroll lock built in                                                                           | Decision H. The page behind a modal is inert but can still scroll. The docs give a one-line CSS recipe (`:root:has(minnow-dialog[open])`)                                                                | Platform behavior     |

## Roles, states, and properties

| Item           | Value(s)                                                               | Set on                                                                                                     | Driven by                                        | Requirement |
| -------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------- |
| Role           | `dialog`, modal                                                        | Shadow `<dialog part="dialog">` (implicit role; `aria-modal` implicit with `showModal()`)                  | `open` → `showModal()` / `close()`               | APG; native |
| Name           | The slotted heading's text, or `label`                                 | Shadow `<dialog>`: `aria-labelledby` the shadow wrapper of the `heading` slot (same tree), or `aria-label` | Decision B; a once-per-page warning when neither | APG         |
| Close button   | `button`, named by `close-label` (default "Close"); the icon is hidden | Shadow `<button part="close-button">` in the header                                                        | Shown unless `no-close-button` (decision C)      | APG note 3  |
| Content        | Author markup, slotted                                                 | Light DOM in the `heading`, default, and `footer` slots                                                    | Author                                           | APG         |
| Modality       | The page outside is inert; Tab stays inside                            | Native                                                                                                     | `showModal()`                                    | APG         |
| Host semantics | No `role` / `aria-*` attributes on the host                            | Host                                                                                                       | CLAUDE.md 3.3                                    |             |

## Keyboard

| Key             | Action                                                                                                                              | Provided by                                                               | Test                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Tab / Shift+Tab | Moves through the focusable elements inside the dialog (slotted content and the close button), wrapping; never leaves it            | Native modal dialog (**verify** wrapping with slotted content per engine) | Real Tab and Shift+Tab, from the last and first element                                       |
| Escape          | Closes the dialog (a cancelable `minnow-before-close` where the platform allows). Not when `closedby="none"` is chosen (decision D) | Native `cancel`, mapped by Minnow                                         | Real Escape; cancelling; a Select or Tooltip inside consumes its own Escape first (section 5) |

## Focus rules

- **On open** (decision F), Minnow focuses, in order:
  1. a slotted element with `autofocus`
  2. the first focusable element in the default slot, then in the `footer` slot
  3. the close button
  4. the dialog itself, as a last resort, with no visible ring

  The APG's "static element at the top" and "least destructive action" cases are covered by
  `autofocus` (on a heading with `tabindex="-1"`, or on Cancel), which the docs explain.

- **On close:** focus returns to the element that had focus before the dialog opened (the
  invoker), as native `<dialog>` does; **verify** when the invoker is inside a shadow root. If
  that element is gone or no longer focusable, focus goes to the body. The docs tell authors to
  move it from `minnow-close`.
- **Indicator:** the close button has the standard ring; slotted controls keep their own.
- **Overlays inside** (Select, Tooltip) keep their own Escape handling (section 5).

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                                        | Mitigation                                                                                                                                                                                                       | Status     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Dialog                          | Initial focus with slotted content; the platform would pick the shadow close button first                                                         | Minnow chooses the target after `showModal()` (decision F); tests with slotted controls, `autofocus`, and no controls                                                                                            | Designed   |
| Dialog                          | Naming from a slotted heading                                                                                                                     | `aria-labelledby` points at the shadow wrapper of the `heading` slot (same tree); Chromium names from slotted text through a shadow reference (measured for Select's label). Stage 4 reads the tree              | **verify** |
| new                             | Inertness and Tab confinement for slotted (light-DOM) content inside a shadow `<dialog>`: the platform must treat flat-tree descendants as inside | Stage 4 tests that slotted controls are focusable and clickable, and that the page outside is inert, in all three engines                                                                                        | **verify** |
| new                             | `<form method="dialog">` in slotted content doesn't close the shadow dialog: its nearest ancestor dialog in its own tree doesn't exist            | Decision E: the host handles `submit` from its forms with `method="dialog"` (or a submitter's `formmethod="dialog"`): cancels the navigation, sets `returnValue` from the submitter, and closes as a user action | Designed   |
| Open-state components (rule 4)  | Escape's `cancel` may be non-cancelable without recent user activation                                                                            | Fire `minnow-before-close` with `cancelable` matching the native `cancel` event; document it (disclosure.spec.md misfit)                                                                                         | Designed   |
| Open-state components           | Lit renders asynchronously; events after render                                                                                                   | `requestOpen()` from the open contract                                                                                                                                                                           | Inherited  |
| new                             | Focus restoration when the invoker is in another shadow root, or gone                                                                             | Native restoration first; Stage 5 tests a Minnow button invoker (shadow inner button); the docs cover a removed invoker                                                                                          | **verify** |
| Select, Tooltip                 | Escape inside a modal dialog                                                                                                                      | They consume Escape only while open (existing tests); Stage 5 adds a test with a Select inside a dialog                                                                                                          | Inherited  |
| new                             | `open` set in markup before the element is connected, or the element is moved while open                                                          | `showModal()` on connect when `open`; `close()` on disconnect                                                                                                                                                    | Designed   |
| new                             | Stacked dialogs                                                                                                                                   | Native: Escape closes the topmost; focus returns to the dialog below. Tested in Stage 5                                                                                                                          | Designed   |
| Forced colors                   | The backdrop and the dialog's shadow disappear                                                                                                    | The dialog gets a `CanvasText` border in forced colors, set directly, as Card's shadow fix                                                                                                                       | Designed   |

## Semantics placement decision

- **Branch A, a native element in the shadow root:** `<dialog part="dialog">`, opened with
  `showModal()`.
- **Name:** `aria-labelledby="heading"` on the dialog, pointing at `<div part="header-title"
id="heading">` around the `heading` slot, in the same shadow root. With `label`, `aria-label`
  is set instead. With neither, a console warning, once per page.
- **The close button** is a shadow `<button>` with `aria-label` from `close-label` and an
  `aria-hidden` icon.
- **Cross-tree relationships:** none cross a boundary. The label reference stays in the shadow
  root, and the slotted heading's text names it through the flat tree (**verify**, Stage 4).

## API

### Properties and attributes

| Property        | Attribute         | Type                  | Default     | Reflects | Native equivalent    | Description                                                                                 |
| --------------- | ----------------- | --------------------- | ----------- | -------- | -------------------- | ------------------------------------------------------------------------------------------- |
| `open`          | `open`            | `boolean`             | `false`     | Yes      | `dialog.open`        | Open contract rule 1: `true` opens it modally (`showModal()`); no events when set in code   |
| `label`         | `label`           | `string \| undefined` | `undefined` | No       | none (`aria-label`)  | The dialog's name when it has no visible heading                                            |
| `closeLabel`    | `close-label`     | `string`              | `'Close'`   | No       | none                 | Name of the built-in close button. For translation                                          |
| `noCloseButton` | `no-close-button` | `boolean`             | `false`     | Yes      | none                 | Hides the built-in close button, for dialogs whose own Cancel button is enough (decision C) |
| `lightDismiss`  | `light-dismiss`   | `boolean`             | `false`     | Yes      | `closedby="any"`     | A click on the backdrop closes it, as a user action (decision D)                            |
| `returnValue`   | none              | `string`              | `''`        | n/a      | `dialog.returnValue` | The value of the button that closed it (from a `method="dialog"` form), or `''`             |

Methods (open contract rule 6):

- `show()` opens it modally.
- `hide()` closes it without events.
- `toggle(force?)`.
- `requestClose(returnValue?)` closes it as if the user asked: `minnow-before-close`
  (cancelable), then `minnow-close`. It mirrors native `requestClose()`, for an author's own
  Cancel button.

Not included: non-modal mode, `alertdialog`, scroll lock, open and close animation, `closedby="none"`
(decision D).

### Events

| Event                                | Detail                                 | Cancelable                                                             | Fired when                                                                                                                                    |
| ------------------------------------ | -------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-before-close`                | `{ open: false, returnValue: string }` | Yes, except for an Escape the platform won't let be cancelled (rule 4) | The user is about to close it: Escape, the close button, a backdrop click with `light-dismiss`, a `method="dialog"` form, or `requestClose()` |
| `minnow-close`                       | `{ open: false, returnValue: string }` | No                                                                     | After it closed and focus was restored                                                                                                        |
| `minnow-before-open` / `minnow-open` | `{ open: true }`                       | Yes / No                                                               | Not fired in this version: nothing inside the dialog opens it. Authors open it in code from their own button (decision G)                     |

### Slots

| Slot      | Purpose                            | Notes                                                                                 |
| --------- | ---------------------------------- | ------------------------------------------------------------------------------------- |
| `heading` | The visible title, usually an `h2` | Names the dialog                                                                      |
| (default) | The body                           | Scrolls when tall; the header and footer stay in place                                |
| `footer`  | Actions, such as Cancel and Save   | A `<form method="dialog">` can wrap the body and footer; its submit closes the dialog |

### Parts

| Part           | Element              | Description                                 |
| -------------- | -------------------- | ------------------------------------------- |
| `dialog`       | `<dialog>`           | The native dialog box                       |
| `header`       | `<header>`           | Holds the heading and the close button      |
| `heading`      | `<div id="heading">` | Wraps the `heading` slot; the dialog's name |
| `close-button` | `<button>`           | The built-in close button                   |
| `body`         | `<div>`              | Wraps the default slot; scrolls             |
| `footer`       | `<footer>`           | Wraps the `footer` slot; hidden when empty  |

### Tokens

| Component token                    | Semantic fallback                                     | Used for                                                                             |
| ---------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `--minnow-dialog-bg`               | `--minnow-color-surface`                              | Background                                                                           |
| `--minnow-dialog-fg`               | `--minnow-color-text`                                 | Text                                                                                 |
| `--minnow-dialog-radius`           | `--minnow-radius-popup`                               | Corners                                                                              |
| `--minnow-dialog-padding`          | `--minnow-space-6`                                    | Inner spacing                                                                        |
| `--minnow-dialog-gap`              | `--minnow-space-4`                                    | Space between header, body, and footer                                               |
| `--minnow-dialog-inline-size`      | a new semantic `--minnow-size-dialog` (decision I)    | Preferred width; never wider than the viewport minus `--minnow-space-4` on each side |
| `--minnow-dialog-max-block-size`   | `--minnow-popup-max-block-size`                       | Tallest it gets before the body scrolls                                              |
| `--minnow-dialog-shadow`           | `--minnow-shadow-raised`                              | Elevation; removed in forced colors                                                  |
| `--minnow-dialog-backdrop`         | a new semantic `--minnow-color-backdrop` (decision I) | The `::backdrop` color                                                               |
| `--minnow-dialog-border-color`     | none (transparent); `CanvasText` in forced colors     | Edge                                                                                 |
| `--minnow-dialog-focus-ring-color` | `--minnow-focus-ring-color`                           | The close button's ring                                                              |

- **Motion:** none in this version. Opening and closing are instant.
- **Forced colors:** a `CanvasText` border set directly, because shadows and the backdrop color
  are removed.
- **RTL:** logical properties; the close button sits at the inline end.

### Form behavior

- Form-associated: **no**.
- A slotted `<form method="dialog">` closes the dialog (decision E). Its submitter's `value`
  becomes `returnValue`, and the form isn't submitted to the server, as with a native dialog.
- Other forms inside behave normally.

## Stage 3 results (2026-11-29)

- **`dialog.ts`:**
  - `MinnowDialog` extends `OpenContractMixin(LitElement)`, so `open` (reflects), `show()`,
    `hide()`, and `toggle()` come from the open contract.
  - Its own properties: `label`, `closeLabel` (`close-label`, `'Close'`), `noCloseButton`
    (`no-close-button`, reflects), `lightDismiss` (`light-dismiss`, reflects), and `returnValue`
    (property only, `''`).
  - A `requestClose(returnValue?)` stub.
  - The `MinnowDialogCloseEventDetail` type (`open` plus `returnValue`). It isn't added to
    `HTMLElementEventMap`, because Disclosure already declares `minnow-close` there with the base
    detail, and TypeScript doesn't allow two types for one event name. Listeners read
    `returnValue` with that type.
  - JSDoc for both close events, the three slots, and the six parts. The empty render, and the
    behavior, arrive in Stage 4.
- **`dialog.styles.ts`:**
  - The host is `display: contents`, because the visible box is the native `<dialog>` in the top
    layer.
  - `[hidden]` is honored.
- **Package:** the `minnow/dialog` export; `MinnowDialog` and the detail type are exported from
  `src/index.ts`. The manifest lists exactly the approved attributes, events, slots, parts, and
  public members.
- **Smoke tests (2):** registration, the approved defaults, the four methods, attribute parsing
  and reflection, and nothing on the host. They pass in Chromium, Firefox, and WebKit; the full
  suite is 682 in each engine. Typecheck, build, and lint pass.

## Stage 4 results (2026-11-29)

**Built** (`dialog.ts`):

- **Structure:** a shadow `<dialog part="dialog">` containing a `header` (the `heading` slot's
  `id="heading"` wrapper and the close button), the `body` (default slot), and the `footer`
  (footer slot, `hidden` when empty).
- **Opening and closing:** `open` drives `showModal()` / `close()` in `updated()`, so `open`,
  `show()`, `hide()`, and `toggle()` from code fire nothing (rules 1, 3, 6). An `open` attribute
  in markup opens modally on connect.
- **Name:**
  - `aria-labelledby="heading"` when the heading slot has content and there is no `label`.
  - `aria-label` from `label` otherwise.
  - A console warning, once per page, with neither.
- **The close button:** `aria-label` from `close-label` and an `aria-hidden` icon; removed with
  `no-close-button`.
- **`closedby`:** `closerequest`, or `any` with `light-dismiss`.
- **One path for every user close** (`userClose()`):
  1. A cancelable `minnow-before-close` with `{ open: false, returnValue }`.
  2. `open = false` and an immediate render, so the native `close()` restores focus in the same
     turn.
  3. `minnow-close`.

  It's used by the close button, `requestClose(value)`, a slotted `method="dialog"` form or
  `formmethod="dialog"` submitter (the submitter's value becomes `returnValue`; decision E), and
  the native `cancel` (Escape, and backdrop clicks with `light-dismiss`), which Minnow takes over
  with `preventDefault()` when it is cancelable.

- **The native `close` event** keeps `open` in step if the browser closes the dialog by itself.

**Measured (the spec's verify items):**

- **Escape's `cancel` (rule 4 misfit), in all three engines:**
  - Without a user interaction since the dialog opened (the Escape key doesn't count), `cancel`
    isn't cancelable. Escape always closes, and `minnow-before-close` says `cancelable: false`.
  - After a click inside the dialog, it is cancelable, and cancelling `minnow-before-close`
    keeps the dialog open.
  - Both cases are tested.
- **Slotted content inside a shadow `<dialog>`:** usable (a slotted button takes focus), and the
  page outside is inert (its button can't), in all three engines. Tested.
- **Naming from the slotted heading:** works in Chromium (CDP below). Firefox and WebKit are
  Stage 9.

**Chromium's accessibility tree, via CDP** (generic, ignored, and text nodes omitted):

```text
dialog "Delete file?" modal=true
  heading "Delete file?" level=2
  button "Close" focused=true          (the platform's initial focus)
  paragraph
  button "Cancel"
  button "Delete"

dialog "Settings" focused=true modal=true   (label; no close button; nothing focusable)
  paragraph
```

The page behind the open dialog is absent from the tree, so it is inert.

**Fixed during Stage 4:**

- **Landmarks:** the first tree showed the dialog's `<header>` and `<footer>` as `banner` and
  `contentinfo` landmarks (and an empty `banner` in a dialog with no heading). A dialog isn't
  sectioning content, so those elements act as page-level landmarks, which would clutter
  landmark lists. They are `div`s now, with the same part names; a test guards it.
- **Removal:** a removed open dialog leaves the top layer, but the native `close` event that
  follows was taken for a user close. It set `open` to false and fired `minnow-close`, so putting
  the element back didn't reopen it. That close is now ignored. `open` stays true, the dialog
  reopens modally when added back, and no event fires (tested).

**Not yet:** initial focus is still the platform's, which focuses the close button first (as the
spec predicted). Decision F's rule is Stage 5.

**For CLAUDE.md section 5** (decision J: proposed as a diff before editing): the Escape
cancelability rule; `method="dialog"` not reaching a shadow `<dialog>`; `<header>` / `<footer>`
inside a dialog being landmarks; and the native `close` event that follows a removal.

**Tests (19 new, 21 in the file):**

- **Semantics:** structure and the `div` header and footer; modal opening from `open`, `show()`,
  and markup, closing from `hide()`, all silent; naming by heading or `label`; the close
  button's name, icon, and removal; the empty footer; slotted content usable and the page inert;
  nothing on the host; one warning when nameless.
- **Closing:** the close button with its events; cancelling; `requestClose(value)`; Escape with
  and without prior interaction; backdrop clicks with and without `light-dismiss`; a
  `method="dialog"` form; `formmethod="dialog"` beside a normal submit; removal and re-adding.
- **axe:** with a heading, with `label`, and without a close button with `light-dismiss`.

All pass in Chromium, Firefox, and WebKit; the full suite is 701 in each engine.

## Stage 5 results (2026-11-29)

**Built:** decision F's initial focus (`focusInitial()`, run right after `showModal()`). It tries,
in order:

1. a slotted `[autofocus]` element
2. the tabbable elements of the default slot's content, then the footer's
3. the close button

Tabbable means native tabbables (not disabled, not `tabindex="-1"`) plus hosts whose shadow root
delegates focus, such as `<minnow-button>`. Each candidate is focused and the first that takes
focus wins, so hidden or inert elements are skipped. With none, the platform's choice stands:
the dialog itself.

**Measured: Tab at the ends doesn't wrap inside the dialog** (a temporary probe, since deleted):

| Engine   | Tab from the last control                                                    | Shift+Tab from the first control      |
| -------- | ---------------------------------------------------------------------------- | ------------------------------------- |
| Chromium | Out to the browser UI (focus reads as `body`), then back to the close button | The close button, then the browser UI |
| Firefox  | Out to the browser UI (`activeElement` stays on the last control), then back | The close button, then the dialog     |
| WebKit   | Out to the browser UI and the dialog (buttons skipped by Safari's defaults)  | The same, in reverse                  |

In every engine, focus never reaches the inert page behind. The approved Keyboard table said Tab
"wraps"; native modal dialogs instead pass through the browser's own UI on the way round. That
is not a keyboard trap (WCAG 2.1.2), and the page stays unreachable.

**Deviation, approved by Kelsey Jackson on 2026-11-29 ("Keep native"):** keep the native
behavior and document it, rather than script a wrap. A scripted wrap would also stop keyboard users reaching the browser's
address bar from inside a dialog. The tests assert the essential property: Tab and Shift+Tab
never reach the page behind.

**Tests (14 new, 35 in the file):**

| Keyboard row / focus rule  | Test                                                                                                                                                                                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial focus (decision F) | Eight cases: `autofocus` wins; first tabbable content; disabled and `tabindex="-1"` skipped; a Minnow button counts; the footer; the close button; the dialog itself; the APG's long-content case (a heading with `tabindex="-1"` and `autofocus`) |
| Tab / Shift+Tab            | Six presses each way never focus the page behind; the content's first control is in the cycle                                                                                                                                                      |
| Escape                     | Stage 4 (with and without prior interaction); stacked dialogs close top-first; a Select inside consumes the first Escape                                                                                                                           |
| Focus on close             | Returns to the invoker; into a Minnow button's shadow root (its inner `<button>`); to the body when the invoker is gone (documented)                                                                                                               |
| Stacked dialogs            | Escape closes only the top one; focus returns to the button inside the dialog below that opened it                                                                                                                                                 |

All pass in Chromium, Firefox, and WebKit, twice in a row; the full suite is 715 in each engine.

## Stage 6 results (2026-11-29)

**New semantic tokens (decision I)** in `src/tokens/tokens.css`:

- **`--minnow-scale-size-512`** (`32rem`, global tier), and
  **`--minnow-size-dialog: var(--minnow-scale-size-512)`** (semantic).
- **`--minnow-color-backdrop`**, in all three theme blocks (light, dark, and system-dark), mixed
  from Ink greys with `color-mix()`, so no raw color sits outside the global tier:
  - `color-mix(in srgb, var(--minnow-color-gray-950) 45%, transparent)` in light
  - `75%` in dark, where the page is already dark and needs more dimming to set the dialog apart

**Styles** (`dialog.styles.ts`):

- **The box:** while open, the native `<dialog>` is a flex column of header, body, and footer.
  The UA keeps it `display: none` while closed, so `display` is set only on `[open]`.
- **Width:** `min(100% − 2 × --minnow-space-4, --minnow-dialog-inline-size)`, defaulting to
  `--minnow-size-dialog`.
- **Height:** capped at the viewport height minus `--minnow-space-6` top and bottom. The body
  scrolls while the header and footer stay (checked with 30 paragraphs in RTL: 1208px in a
  1256px viewport).
- **Backdrop:** `::backdrop` reads `--minnow-dialog-backdrop` / `--minnow-color-backdrop`. It
  inherits custom properties from the dialog in all three engines (tested, including a component
  token override).
- **Close button:** at the inline end, at least 24×24, a hover color, and a `:focus-visible` ring
  at 3:1 or more (asserted unconditionally after checking all three engines reach it).
- **Edges:** the slotted heading's margins are removed. An empty header (no heading, no close
  button) and an empty footer are hidden, and the body then takes the full padding on that edge.
- **Forced colors:** a `CanvasText` border and `box-shadow: none`, set directly on the box.

**Two departures from the approved token table (for the reviewer):**

- `--minnow-dialog-max-block-size` falls back to the viewport height minus the margin, not to
  `--minnow-popup-max-block-size`. That token is 20rem (320px), which suits a listbox but would
  make most dialogs scroll after a few lines.
- The only values that aren't tokens are `100%` and `100dvh`, the viewport bounds (layout, not
  theme values), each reduced by a token-based margin.

**Checked in the browser pane:**

- The dark theme (the system scheme): the page is dimmed, and the dialog sets itself apart with
  its shadow.
- Light, with RTL and tall content: the close button on the left, the footer on the left, and
  the body scrolling.
- Initial focus went to the first footer button in a dialog whose body has no controls
  (decision F).
- The footer slot spaces its children, so each action needs its own `slot="footer"`. A `div`
  wrapping both buttons got no gap. The docs will show one slot per button.

**Tests (11 new, 46 in the file):**

- the surface and text colors, and tokens winning
- 4.5:1 in light and dark
- the default width, and the viewport cap
- the height cap, with a scrolling body and a fixed footer
- the backdrop token and its override through `::backdrop`
- the close button's target size and ring at 3:1 or more
- RTL placement
- the hidden empty header, with full body padding
- heading margins, and reduced motion
- forced colors (border and no shadow)

All pass in Chromium, Firefox, and WebKit; the full suite is 726 in each engine.

## Stage 7 results (2026-11-29)

**Gaps found by mapping the spec to the tests, now covered (10 tests, 57 in the file):**

- `toggle()` / `toggle(force)` open and close silently and return the new state;
  `requestClose()` on a closed dialog does nothing.
- No `minnow-before-open` / `minnow-open`, even when a page click opens it (decision G).
- Close events bubble and are composed; only `minnow-before-close` is cancelable.
- `light-dismiss` set while open takes effect; a click inside never closes.
- A heading or footer added while open names the dialog and shows.
- An `<input type="submit">` in a `method="dialog"` form closes with its value.
- A dialog inside another component's shadow root opens modally, focuses its content, and
  returns focus to an invoker in that root.
- axe in the dark theme, RTL, with a form, and with tall scrolling content.

**One defect found and fixed (decision K, approved 2026-11-29):** axe reported
`scrollable-region-focusable` for tall content with nothing focusable in the body, in all three
engines. A keyboard user couldn't scroll the body (WCAG 2.1.1). The body now gets
`tabindex="0"` only while its content overflows, measured with a `ResizeObserver` on the body
and its slotted elements, and draws an inset `:focus-visible` ring with the dialog's focus ring
token. It's never an initial-focus candidate (decision F is unchanged), and its Tab position is
between the close button and the footer. Two tests: the Tab stop and order, and the stop coming
and going as content changes while open.

**Test map:**

| Spec row                                           | Tests                                                                                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Role (modal `dialog`)                              | renders a native dialog…; opens modally from open or show()…; opens modally when open is set in markup                             |
| Name                                               | is named by its slotted heading, or by label; a heading … added while open names the dialog; warns once per page                   |
| Close button                                       | names the close button by close-label…; the close button closes…; 24px target and ring                                             |
| Content                                            | keeps slotted content usable…; hides an empty footer; drops an empty header; a … footer added while open shows                     |
| Modality                                           | keeps … the page outside inert; Tab and Shift+Tab never reach the page behind the dialog                                           |
| Host semantics                                     | puts nothing on the host (CLAUDE.md 3.3)                                                                                           |
| Tab / Shift+Tab                                    | Tab and Shift+Tab never reach the page behind (approved native deviation); scrolling body Tab order                                |
| Escape                                             | Escape closes as a user action…; after a click inside, cancelling Escape keeps it open; stacked dialogs; a Select inside consumes… |
| Focus on open (decision F)                         | the 8 initial-focus cases; the scrolling body is not the initial focus                                                             |
| Focus on close                                     | closing returns focus to the invoker; a Minnow button invoker; an invoker in another shadow root; the invoker removed              |
| Properties (`label`, `close-label`, …)             | registers … approved defaults; reads and reflects its attributes; light-dismiss set while open                                     |
| Methods (`show`, `hide`, `toggle`, `requestClose`) | opens … from show(), closes from hide(); toggle() and toggle(force); requestClose(value); requestClose() on a closed dialog        |
| Events                                             | the close button closes…; cancelling minnow-before-close; close event flags; fires no open events                                  |
| Forms (decision E)                                 | `<form method="dialog">`; `formmethod="dialog"`; `<input type="submit">`                                                           |
| Dismissal (decision D)                             | a backdrop click closes only with light-dismiss; a click inside never closes                                                       |
| Removal                                            | closes when removed, and opens modally again when added back                                                                       |
| Styling (Stage 6)                                  | the 11 styling tests                                                                                                               |
| axe                                                | open, heading, label, no close button; dark, RTL, form, tall scrolling content                                                     |

Each test passed twice in Chromium, Firefox, and WebKit. In WebKit, the Tab-order test skips the
close-button step, since Safari's defaults leave buttons out of the Tab order (CLAUDE.md section
5, Button row). The full suite is 737 in each engine.

## Stage 8 results (2026-11-29)

- **JSDoc:** `@attr open`, the body part's Tab stop, the focus ring token covering the body,
  and `requestClose()`'s parameter. The manifest is regenerated; every property, method, event,
  slot, part, and token appears.
- **`dialog.docs.md`:** usage; when to use a dialog; nine runnable examples (confirm, `autofocus`
  on the safe action, a `method="dialog"` form with footer buttons joined by `form`, long
  content, `light-dismiss`, `label` with `no-close-button`, RTL with `close-label`, tokens,
  parts); keeping it open with `minnow-before-close`; the scroll-lock recipe (decision H); the
  API tables; accessibility notes (including native Tab not wrapping, Escape's cancelability,
  and Safari's button Tab order); known limits; do and don't.
- **Docs found one limit, now documented:** a `<minnow-button type="submit">` gives a
  `method="dialog"` form no submitter (CLAUDE.md section 5, Button row), so `returnValue` is
  empty. The docs use native buttons in forms and `requestClose(value)` for Minnow buttons.
- **Site:** Dialog moved from the planned list to Overlays, with an illustration; the home page
  says "Eleven built, two planned". `npm run docs:build` passes.
- **Checked in the browser pane:** each example opens modally and closes with the documented
  `returnValue`; the form blocks an empty required field; `autofocus` lands on the safe action;
  RTL puts the close button on the left; the long example's body becomes a Tab stop with its
  ring; no console errors.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `dialog-example.html` in the repository root was generated on 2026-11-29 from every example
   in `dialog.docs.md`, in order. Each example has an `<h2>` label under the page's `<h1>`. A
   "Start here" field at the top gives Tab a fixed starting point. A link after the examples,
   "Page link after the examples", is there to prove the page behind is unreachable. If the docs
   examples change, regenerate it the same way. The build agent couldn't serve this page (local
   servers are blocked for it), so open it once and check that each dialog opens before testing;
   the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/dialog-example.html`.
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Exact wording differs between
screen readers and versions, so record what is actually spoken. A row passes when every item in
"Must convey" is announced and nothing extra or wrong is. Extra or wrong includes:

- the dialog announced without its name, or with the whole body as its name
- the page behind (example labels, other buttons, "Page link after the examples") read or
  reached while a dialog is open
- the close button's icon read, or the button named anything but "Close" (or "إغلاق" in RTL)
- the header or footer announced as a landmark ("banner", "content info")
- focus or the reading cursor left at the top of the page after closing

### Scenarios (same for every pairing)

| #   | Element (example)                                                     | Must convey                                                                                                                                                                                                                        |
| --- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "Delete file" (default): activate it                                  | Dialog, "Delete file?"; modal if the screen reader reports it; then the focused control: button "Cancel". The body text may be read too                                                                                            |
| S2  | Tab through the dialog                                                | Cancel, Delete, then the browser's own controls, then back to "Close" (button), Cancel. Never "Start here", an example label, or the page link                                                                                     |
| S3  | Reading cursor (browse mode / VO keys) through the dialog             | Heading level 2 "Delete file?"; button "Close"; the body text; Cancel; Delete. Reading stops at the dialog's edges; nothing from the page behind                                                                                   |
| S4  | Escape                                                                | The dialog closes; focus is back on "Delete file", announced as a button. The status line below says "Closed: dismissed" (read it if it isn't announced)                                                                           |
| S5  | Open again; activate "Delete"                                         | Closes; focus on "Delete file"; status "Closed: delete" (announced as a status if the screen reader speaks status changes; record whether it did)                                                                                  |
| S6  | "Discard draft" (autofocus)                                           | Dialog "Discard draft?"; focus on "Keep editing", not "Discard"                                                                                                                                                                    |
| S7  | "Rename" (form): open, then Save with the field empty                 | Dialog "Rename project"; focus on the edit field "New name", required if reported. Save with it empty: stays open, the browser's required message, focus on the field                                                              |
| S8  | Type a name; Save                                                     | Closes; focus on "Rename"; status "Renamed to …" (Enter in the field saves: Save is first, so it is the form's default button). Cancel (another time) closes with no message and no required error                                 |
| S9  | "Read the terms" (long)                                               | Dialog "Terms of service"; focus on the heading "Terms of service" (heading, level 2). Tab: "Close", then the scrolling body (read as a group or nothing; record it), then "I agree". With the body focused, Down Arrow scrolls it |
| S10 | "Keyboard shortcuts" (light-dismiss)                                  | Dialog "Keyboard shortcuts"; focus on "Close" (nothing else is focusable). The list reads as a description list. A click outside closes it                                                                                         |
| S11 | "Sign out" (label, no close button)                                   | Dialog named "Sign out" (no heading); focus on "Cancel"; no "Close" button anywhere in the dialog                                                                                                                                  |
| S12 | Arabic example                                                        | Dialog "حذف الملف؟"; close button "إغلاق" (in Arabic, if an Arabic voice is installed); focus on "إلغاء"                                                                                                                           |
| S13 | Any dialog open: try to leave with the screen reader's own navigation | Heading, landmark, and link lists (NVDA `Insert+F7`, VO rotor) show only what is inside the dialog                                                                                                                                 |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Click "Start here", then Tab to the example's
button and press `Enter`.

| #   | Steps                                                                                                      | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `Tab` to "Delete file"; `Enter`                                                                            |                     |        |
| S2  | `Tab` repeatedly until focus is back on Cancel                                                             |                     |        |
| S3  | `NVDA+Space` to browse mode; `Ctrl+Home`; `Down Arrow` through to the end                                  |                     |        |
| S4  | `NVDA+Space` back to focus mode; `Escape`                                                                  |                     |        |
| S5  | `Enter` to reopen; `Tab` to Delete; `Enter`                                                                |                     |        |
| S6  | `Tab` to "Discard draft"; `Enter`; then `Escape`                                                           |                     |        |
| S7  | `Tab` to "Rename"; `Enter`; `Tab` to Save; `Enter`                                                         |                     |        |
| S8  | Type "Atlas"; `Enter` (saves: Save is the default button). Then reopen; `Tab` past Save to Cancel; `Enter` |                     |        |
| S9  | `Tab` to "Read the terms"; `Enter`; `Tab`; `Tab`; `Down Arrow`; `Tab`                                      |                     |        |
| S10 | `Tab` to "Keyboard shortcuts"; `Enter`; browse the list; click outside the box                             |                     |        |
| S11 | `Tab` to "Sign out"; `Enter`; `Tab` through; `Escape`                                                      |                     |        |
| S12 | `Tab` to "حذف الملف"; `Enter`; `Tab` through; `Escape`                                                     |                     |        |
| S13 | With "Delete file?" open: `Insert+F7`, each list type                                                      |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings, Advanced,
turn on "Press Tab to highlight each item on a webpage", or Tab skips every button (CLAUDE.md
section 5, Button row). `VO` = `Control+Option`.

| #   | Steps                                                                                                        | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `Tab` to "Delete file"; `Return`                                                                             |                     |        |
| S2  | `Tab` repeatedly until focus is back on Cancel                                                               |                     |        |
| S3  | `VO+A` (read all) from the dialog, or `VO+Right Arrow` through it                                            |                     |        |
| S4  | `Escape`                                                                                                     |                     |        |
| S5  | `Return` to reopen; `Tab` to Delete; `Return`                                                                |                     |        |
| S6  | `Tab` to "Discard draft"; `Return`; then `Escape`                                                            |                     |        |
| S7  | `Tab` to "Rename"; `Return`; `Tab` to Save; `Return`                                                         |                     |        |
| S8  | Type "Atlas"; `Return` (saves: Save is the default button). Then reopen; `Tab` past Save to Cancel; `Return` |                     |        |
| S9  | `Tab` to "Read the terms"; `Return`; `Tab`; `Tab`; `Down Arrow`; `Tab`                                       |                     |        |
| S10 | `Tab` to "Keyboard shortcuts"; `Return`; `VO+Right Arrow` through; click outside                             |                     |        |
| S11 | `Tab` to "Sign out"; `Return`; `Tab` through; `Escape`                                                       |                     |        |
| S12 | `Tab` to "حذف الملف"; `Return`; `Tab` through; `Escape`                                                      |                     |        |
| S13 | With "Delete file?" open: `VO+U` (rotor), each list                                                          |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right to move; double-tap to activate.
There is no Tab or Escape: S2 becomes swiping, and S4 becomes the two-finger scrub ("Z" shape),
VoiceOver's escape gesture.

| #   | Steps                                                                                 | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Delete file"; double-tap                                                    |                     |        |
| S2  | Swipe right through the dialog, past its last item                                    |                     |        |
| S3  | Swipe left back to the first item, then right through it all                          |                     |        |
| S4  | Two-finger scrub                                                                      |                     |        |
| S5  | Reopen; swipe to Delete; double-tap                                                   |                     |        |
| S6  | Swipe to "Discard draft"; double-tap                                                  |                     |        |
| S7  | Swipe to "Rename"; double-tap; swipe to Save; double-tap                              |                     |        |
| S8  | Double-tap the field; type a name; swipe to Save; double-tap                          |                     |        |
| S9  | Swipe to "Read the terms"; double-tap; swipe through; three-finger swipe up to scroll |                     |        |
| S10 | Swipe to "Keyboard shortcuts"; double-tap; swipe through; tap outside the box         |                     |        |
| S11 | Swipe to "Sign out"; double-tap; swipe through                                        |                     |        |
| S12 | Swipe to "حذف الملف"; double-tap; swipe through                                       |                     |        |
| S13 | With "Delete file?" open: rotor (two-finger twist), Headings and Links                |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                                      | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Every example opens centered over a dimmed page, with a shadow; heading and close button on one row; actions at the inline end; the theming examples are wider and squarer, and have a ruled footer, respectively |        |      |         |                |              |
| Modality           | While open, clicking the page behind does nothing (except with `light-dismiss`, which closes); text behind can't be selected                                                                                      |        |      |         |                |              |
| Keyboard           | Escape closes every dialog; Tab cycles through the dialog and the browser's own controls, never the page; Enter on a focused button activates it                                                                  |        |      |         |                |              |
| Focus              | Opening focuses the documented element (S1, S6, S7, S9, S10, S11); closing returns focus to the opener with a visible ring after keyboard use                                                                     |        |      |         |                |              |
| Focus visible      | Keyboard focus shows a ring on the close button and on the long example's scrolling body; mouse clicks don't                                                                                                      |        |      |         |                |              |
| Form               | "Rename": Save with an empty field shows the browser's required message and stays open; Cancel closes without it                                                                                                  |        |      |         |                |              |
| Scrolling          | "Read the terms": the body scrolls, the heading and "I agree" stay put; Down Arrow scrolls it once focused; mouse wheel and touch scrolling work                                                                  |        |      |         |                |              |
| Target size        | The close button is at least 24×24 CSS px (DevTools box model)                                                                                                                                                    |        |      |         |                |              |
| Find in page       | With a dialog open, Ctrl+F / Cmd+F for "Start here" finds nothing behind it, or doesn't scroll the page (record which)                                                                                            |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The dialog has a visible border; the close button's icon and ring are visible. Others: record "n/a"                                                  |        |      |         |                |              |
| RTL                | The Arabic example: close button on the left; Cancel on the left                                                                                                                                                  |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the dialog keeps a margin on each side, the body scrolls rather than the dialog growing past the screen, and nothing is clipped                     |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: no change (the dialog never animates); the close button's hover color changes instantly                                                                                   |        |      |         |                |              |
| Touch              | Tapping a button opens its dialog; tapping outside closes only the light-dismiss example; the on-screen keyboard doesn't push the "Rename" dialog off screen                                                      |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Found later (2026-11-29, Alert Dialog Stage 6)

Dialog's code now lives in `dialog-base.ts`, shared with `minnow-alert-dialog`
(alert-dialog.spec.md decision A); Dialog's API, tests, and manifest entry are unchanged. Two
initial-focus bugs, present in Dialog since Stage 5, were found and fixed there:

- A dialog inserted and opened in the same task rendered its footer `hidden` and had no name
  yet, because slot content was read from `slotchange`, which fires after the first render. Slot
  content is now read before every render.
- A footer `minnow-button` that hadn't rendered yet couldn't take focus. Initial focus now waits
  for unrendered Lit candidates and tries once more.

Both are tested in `alert-dialog.test.ts` for `minnow-dialog` as well.

## Found later (2026-12-07, Toast Stage 4)

`dialog-base.ts` renders a package-internal `<slot name="toasts">` after the footer, inside the
`<dialog>`, and records itself in `src/internal/modal-layer.ts` while its `<dialog>` is open. A
page's `<minnow-toast-region>` moves into the topmost open dialog through that slot, because a
popover outside an open modal dialog is inert (toast.spec.md decision E, measured). The slot is
undocumented (private): no public API, part, or token changes, and Dialog's and Alert Dialog's
tests pass unchanged.

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Native modal only.**
  - **Recommended:** wrap `<dialog>` with `showModal()`, with no non-modal mode. `show()` and
    `open` both open modally, as the open contract's misfit notes say.
  - Alternative: add `modal="false"` for non-modal dialogs now.
- **B. Naming.**
  - **Recommended:** a `heading` slot whose wrapper names the dialog (`aria-labelledby`, same
    tree), or `label` when there's no visible heading. A console warning, once per page, with
    neither.
  - Alternative: `label` only.
- **C. Built-in close button.**
  - **Recommended:** a visible close button in the header, by default, as the APG strongly
    recommends. It's named "Close" (`close-label` for translation), and `no-close-button` hides
    it.
  - Alternative: no built-in button; authors add their own.
- **D. Dismissal.**
  - **Recommended:** Escape always closes, through the native close request. Clicking the
    backdrop closes only with `light-dismiss` (native `closedby="any"`), because an accidental
    click shouldn't discard a half-filled form.
  - Alternative: light dismiss on by default; or a `closedby` attribute exposing all three
    native values, including `none`, which would disable Escape. The APG requires Escape, so it
    isn't offered.
- **E. Forms.**
  - **Recommended:** support a slotted `<form method="dialog">` by handling its submit in the
    host. It closes as a user action, with `returnValue` from the submitter, mirroring native.
  - Alternative: no special handling; document that `method="dialog"` doesn't work, and authors
    call `requestClose()`.
- **F. Initial focus.**
  - **Recommended:** `autofocus` in the content, else the first focusable content (body, then
    footer), else the close button, else the dialog. The docs show `autofocus` for the APG's
    special cases (a heading with `tabindex="-1"` for long content; Cancel for destructive
    confirmations).
  - Alternative: the platform's choice, which focuses the close button first.
- **G. Opening and its events.**
  - **Recommended:** open from code only (`show()` or `open`), so `minnow-before-open` and
    `minnow-open` don't fire in this version. Invoker commands (`commandfor`) can come later.
  - Alternative: fire `minnow-open` for every open, which breaks rule 3 (events for user
    actions only).
- **H. Scroll lock.**
  - **Recommended:** not built in. The page behind is inert but can scroll; the docs give
    `:root:has(minnow-dialog[open]) { overflow: hidden; }`, which works because `open` reflects
    on the host.
  - Alternative: lock it from the component, which would need a document-level stylesheet.
- **I. New semantic tokens.**
  - **Recommended:** add two semantic tokens to `tokens.css`:
    - `--minnow-color-backdrop`: a translucent Ink grey per theme, the first backdrop color.
    - `--minnow-size-dialog`: `32rem`, the default width.
  - The component uses `min(100% - 2 × --minnow-space-4, --minnow-dialog-inline-size)`, so it
    keeps a margin on narrow screens without a raw value.
  - Alternative: no new semantic tokens; use existing surface colors with opacity.
- **J. Order and CLAUDE.md.**
  - **Recommended:** keep Dialog at backlog row 9.
  - Add section 5 rows only for what Stage 4 measures: naming from a slotted heading, inertness
    of slotted content, and `method="dialog"` across a shadow boundary.
  - Show CLAUDE.md edits as a diff first.

**Found in Stage 7, approved as implemented on 2026-11-29:**

- **K. A scrolling body with no focusable content.**
  - **Approved:** the body is a Tab stop (`tabindex="0"`, with a focus ring) only while it
    overflows. It's never the initial focus.
  - Alternative: always focusable, which adds a Tab stop to every dialog.
  - Alternative: leave it to authors, which leaves the axe failure in place.
