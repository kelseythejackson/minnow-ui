# `minnow-toast` specification

**Status:** Approved 2026-12-07 (Stage 2), amended 2026-12-07 by Stage 2b (amendments V1–V2,
below); Stage 2b done (`toast.visual.md`); Stage 3 done (scaffold, below); Stage 4 done (semantics,
below); Stage 5 done (keyboard and focus, below); Stage 6 done (styling, below); Stage 7 done
(tests, below); Stage 8 done (documentation, below); Stage 9 in progress (test page and plan
ready, below; manual pass and screen readers to run); amendment S1 (2.4.11) approved and built,
below; Stage 10 pre-review done, below (Stage 10 not started)
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve as drafted" (decisions A–J, each the
recommended option).
**Requested:** 2026-12-07 (`/component-spec-audit toast`). Backlog row 38 (CLAUDE.md section 9):
"Notifications in one region, from Alert's live regions; timing people can extend or stop".
`docs/backlog.md`: depends on Alert's live regions and Button; nothing depends on it.

## Assumptions

- WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3 with
  shadow DOM (CLAUDE.md section 2).
- A toast is a **short, non-blocking message about something that just happened** ("Saved",
  "Message sent", "3 files uploaded"), shown in one place on the page, that goes away by itself
  unless it holds an action. It is never the only way to learn something the user must act on.
- Items marked **measured** were run on 2026-12-07 with Playwright 1.65 in Chromium, Firefox, and
  WebKit (scripts in the session scratchpad: `toast-probe.mjs`, `toast-probe2.mjs`,
  `toast-probe3.mjs`), with stand-in elements of the proposed structure, not Minnow code.
- Read: CLAUDE.md, `docs/backlog.md`, `docs/templates/component.spec.md`, `alert.spec.md` and
  `alert.ts` (the live-region reveal, decision D), `tag.spec.md` (focus after removal),
  `src/internal/rotation.ts` (pausing rules), `localize.ts`, `variant.ts`, `dialog.ts` and
  `dialog-base.ts` (slots), `card.ts` (the `actions` slot), `src/tokens/tokens.css`.
- Not read: the Figma file (Stage 2b comes after approval).

## Summary

|                 |                                                                                                                                                                                                                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Elements        | `minnow-toast-region` (the labelled region, stacking, placement, and queue) and `minnow-toast` (one message) (decision A)                                                                                                                                                                                  |
| Classes         | `MinnowToastRegion`, `MinnowToast`                                                                                                                                                                                                                                                                         |
| APG pattern     | None. Parts follow [Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) (each message is a live region), [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) (close and actions), and the [landmark regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) practice (the region) |
| Native element  | None. `<output>` and `role="status"` announce but don't stack, time out, or stay above a modal dialog; `popover` gives the top layer but not timing or announcement (the gap this fills)                                                                                                                   |
| Form-associated | No                                                                                                                                                                                                                                                                                                         |
| Open contract   | Yes, on `minnow-toast` (with the misfits listed under Deviations)                                                                                                                                                                                                                                          |

**Purpose.** A page has one toast region. Code adds a message to it; the message is announced
without moving focus, stacks with others in a fixed corner, and closes after a time the user can
stop by pointing at it, focusing it, or leaving the page. A toast with an action ("Undo") stays
until it is closed, so nobody has to race a timer to use it. Keyboard users reach the region with
one key and leave it with Escape.

**Use cases**

- Confirmation of a background save, send, or copy ("Draft saved").
- A reversible action with an Undo button ("Conversation archived. Undo").
- A finished background task ("Export ready. Download").
- A non-blocking failure the user can retry ("Couldn't sync. Retry").

**Non-goals**

- Errors in a form or a page section: use `minnow-alert` next to what failed, where it stays.
- Anything that must be answered before going on: use `minnow-alert-dialog`.
- A persistent banner at the top of the page: use `minnow-alert` in the page.
- A history of past notifications (a notification centre). Closed toasts are gone.
- Progress shown inside a toast. A toast may say a task finished; ongoing progress belongs in
  `minnow-progress` where the task started.

## APG pattern link

- Pattern: none. The APG has no toast or snackbar pattern (checked 2026-12-07,
  https://www.w3.org/WAI/ARIA/apg/patterns/). The parts follow:
  - [Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/): a live region that is announced
    without taking focus; the pattern warns that alerts that disappear by themselves can fail
    [WCAG 2.2.3 No Timing](https://www.w3.org/WAI/WCAG22/Understanding/no-timing) (AAA) and must
    satisfy [2.2.1 Timing Adjustable](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable)
    (AA), and that interactive content in an alert is hard to use.
  - [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/): the close button and actions.
  - [Landmark regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/): a `region`
    must have a name.
- Native element: none provides the whole behavior. `<section aria-label>` gives the region;
  `role="status"` / `role="alert"` give the announcement; `popover="manual"` gives the top layer.
- What they already do: a named `<section>` is a `region` landmark; a popover sits above page
  content, including a modal `<dialog>` shown before it.
- Where browsers diverge or fail (**measured**): a popover outside an open modal `<dialog>` is
  **inert** in Chromium, Firefox, and WebKit, whether it was shown before or after the dialog:
  its buttons can't be focused or clicked, and Chromium drops it from the accessibility tree, so
  its messages wouldn't be announced. Moved inside the modal dialog (as a light-DOM child of a
  native `<dialog>`, or slotted into a `<dialog>` in a shadow root), it is focusable, clickable,
  and in the tree in all three engines. Moving a popover closes it (all three engines,
  **measured**); it must be shown again. `Element.prototype.moveBefore` exists in Chromium and
  Firefox but not WebKit (**measured**).

## Deviations

| Deviation                                                                                                     | Reason                                                                                                                                                                                                                                | Source / evidence                     |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Messages close by themselves (Alert's pattern discourages this)                                               | The point of a toast. Satisfies 2.2.1 instead: timers pause on hover, focus, and a hidden page; a toast with an action never times out; `duration="0"` keeps any toast; `duration` is at least 5 seconds (decision D)                 | WCAG 2.2.1; Alert pattern             |
| Interactive content (close button, actions) beside the live region                                            | Undo and Retry are the most common toast uses. The buttons sit outside the live region, so they aren't read as part of the message (decision C); toasts with actions don't time out (decision D)                                      | Alert pattern; product                |
| A key that isn't in any APG pattern: F8 moves focus to the region (an extra key)                              | A toast's buttons are at the end of the Tab order (the region is last in the page) or above a modal dialog; without a jump key, keyboard users can't reach Undo in time to matter. F8 isn't a character key (WCAG 2.1.4) (decision F) | WCAG 2.1.1; decision F                |
| Escape inside a toast closes it                                                                               | Matches dismissing any transient layer; consumed only when a toast closes, so a modal dialog behind it stays open                                                                                                                     | CLAUDE.md section 5 (Select, Tooltip) |
| Open contract misfit: nothing the user does opens a toast, so `minnow-before-open` / `minnow-open` never fire | Toasts are shown by code (section 6: code changes fire nothing). The close events fire for the close button, Escape, and the timer (`cause` in the detail, as Carousel's rotation, section 6)                                         | CLAUDE.md section 6                   |

## Roles, states, and properties

| Item                  | Value(s)                                                                                               | Set on                                                                                              | Driven by                                                           | Requirement                      |
| --------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------- |
| Region role           | `region`                                                                                               | Shadow `<section part="base">` in `minnow-toast-region`                                             | Always; the section exists only while a toast is shown (decision B) | Landmark practice                |
| Region name           | `label`, else the `notifications` term: "Notifications (F8)" (decision F)                              | Shadow `<section aria-label>`                                                                       | `label`, `hotkey`                                                   | Landmark practice: must be named |
| Message live region   | `role="status"` (polite), or `role="alert"` with `assertive`                                           | Shadow `<div part="message">` around the `heading` and default slots in `minnow-toast` (decision C) | `assertive`                                                         | Alert pattern; MDN               |
| Message reveal        | Content hidden one frame after connecting or `show()`, then shown                                      | Same wrapper                                                                                        | Alert decision D, shared code (decision C)                          | Live region must exist first     |
| Close button          | Native `<button>` named by the `close` term ("Close") plus the toast's heading or message (decision G) | Shadow `<button part="close">`                                                                      | Always rendered                                                     | Button pattern                   |
| Action buttons        | Author's own buttons                                                                                   | Light DOM, `actions` slot, outside the live region                                                  | Author                                                              | Button pattern                   |
| Icon                  | Decorative, per tone                                                                                   | Shadow `<span part="icon" aria-hidden="true">`                                                      | `variant`                                                           | Not color alone (1.4.1)          |
| Hidden (closed) toast | `display: none`                                                                                        | `minnow-toast` host (`:host(:not([open]))`)                                                         | `open`                                                              | —                                |

## Keyboard

No APG table applies. Native button keys (Tab, Enter, Space) work on the close and action
buttons. Minnow adds:

| Key             | Where focus is           | Action                                                                                                                         | Provided natively? | Test                                                           |
| --------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------ | -------------------------------------------------------------- |
| F8 (`hotkey`)   | Anywhere in the document | Focuses the newest shown toast's first focusable control; remembers where focus was. Nothing when no toast is shown            | No (decision F)    | `hotkey focuses newest toast`                                  |
| Escape          | Inside a toast           | Closes that toast (`cause: 'escape'`; cancelable); focus per the focus rules. Consumed (`stopPropagation`) only when it closes | No                 | `escape closes toast`, `escape inside modal keeps dialog open` |
| Tab / Shift+Tab | Inside the region        | Moves through the toasts' buttons in DOM order, then out of the region (no trap)                                               | Yes                | `tab order matches visual order`                               |

## Focus rules

- Focusable elements: each toast's action buttons (author's) and close button (shadow,
  `delegatesFocus` off: `focus()` on a toast focuses its first action, else its close button).
- Showing a toast never moves focus (Alert pattern).
- Tab order: the region's position in the DOM (the docs put it last in `<body>`); while a modal
  dialog is open, the region is inside the dialog, after the dialog's own content (decision E).
- F8 remembers the previously focused element (the deep active element).
- On close with focus inside the toast: the next shown toast's first control, else the previous
  one's, else the element remembered by F8 if it is still connected and focusable, else the
  element focused before the toast's control was first focused (from `focusin`'s
  `relatedTarget`), else `document.body` with the docs telling authors this (Tag's rule, decision
  E there, adapted: a toast has no group to fall back to once it's empty). Detected in
  `willUpdate`, moved in `updated`.
- Escape from a focused toast that the page cancels (`minnow-before-close` prevented): focus
  stays.
- Indicator: the shared `:focus-visible` ring at 3:1 on the close button; the author's buttons
  bring their own (Minnow Button's ring when they are `minnow-button`).

## Flagged risks

| Source (section 5 row or "new")           | Difficulty                                                                                                                     | Mitigation                                                                                                                                                                                                                                                | Status                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| new                                       | A top-layer region outside an open modal dialog is inert: no focus, no clicks, not in the accessibility tree, so not announced | Decision E: while a modal dialog is open, the region moves into it and is shown again; moves back when it closes. Minnow dialogs through a package-internal hook and a hidden `toasts` slot; native `<dialog>`s in the light DOM by `:modal` at show time | **measured** (problem and fix)                            |
| new                                       | Moving the region closes its popover; focus inside a moved toast would be lost                                                 | Show the popover again after each move; move only while no toast holds focus, else after focus leaves (`moveBefore()` keeps focus where it exists, as Table does)                                                                                         | **measured** and tested in all three engines (Stages 4–5) |
| Alert                                     | A live region inserted with its content isn't announced; one present at load isn't announced                                   | Alert's reveal (hide one frame, show), moved to `src/internal/live-reveal.ts` and shared; runs on every `show()`                                                                                                                                          | Alert: measured                                           |
| new                                       | A live region in a shadow root whose content is slotted light DOM (Alert puts the role on the host instead)                    | Stage 4 checks Chromium's tree for `live` on the wrapper with the slotted text as its content; Stage 9 records announcements. Fallback: role on the host and actions moved out into the region (decision C's alternative)                                 | Chromium **measured** (Stage 4); announcements Stage 9    |
| Copy Button                               | The same message twice may be announced once                                                                                   | Each `show()` re-runs the reveal; `region.toast()` creates a new element each time                                                                                                                                                                        | **verify** in Stage 9                                     |
| Carousel / Random Content (`rotation.ts`) | Hover detected by `pointerenter` pauses with nobody pointing; touch has no hover                                               | Reuse the pause rules: `pointermove` starts hover, `pointerleave` ends it, page hidden pauses, focus inside pauses. Extract the pause tracking from `RotationController` into a shared `PauseController` (decision D)                                     | Done (Stage 5): `src/internal/pause.ts`                   |
| All (slotted content)                     | `slotchange` fires after the first render: whether the `actions` slot has content decides whether the toast times out          | Read the light-DOM children in `willUpdate`; `slotchange` only requests an update                                                                                                                                                                         | known                                                     |
| All (child upgrade order)                 | The region reads its toasts in `connectedCallback`                                                                             | `customElements.upgrade(this)` first                                                                                                                                                                                                                      | known                                                     |
| Open-state components                     | `minnow-close` must follow the render; focus inside a closing toast                                                            | `requestOpen()` from `open-contract.ts`; detect focus in `willUpdate`                                                                                                                                                                                     | known                                                     |
| Anchored popups                           | Firefox mirrors a popover that is right-to-left in a left-to-right document                                                    | The region isn't anchored: it uses `position: fixed` insets on logical sides inside the popover; Stage 6 checks right-to-left in Firefox                                                                                                                  | **measured** 2026-12-07: not mirrored in any engine       |
| Forced colors                             | WebKit keeps a token-supplied `box-shadow`                                                                                     | `box-shadow: none` set directly; border `CanvasText`                                                                                                                                                                                                      | known                                                     |
| new                                       | Reduced motion: toasts slide in                                                                                                | Movement only from motion tokens; under `prefers-reduced-motion` both motion tokens are `0ms`, so toasts appear and leave at once (amendment V2)                                                                                                          | known pattern                                             |
| new                                       | A toast that appears over content the user is working on (2.4.11 Focus Not Obscured, AA)                                       | The region is small and in a corner, but at 320px it spans the width and can cover the focused element. Docs: keep toasts short; `placement` lets the page choose the edge; Stage 9 checks focus next to a shown toast at 320px                           | **measured** 2026-12-07: covered; fixed by amendment S1   |
| Button                                    | Safari leaves buttons out of the Tab order by default                                                                          | F8 focuses the toast's control by script, which works with Safari's defaults; docs note it                                                                                                                                                                | from code                                                 |

## Semantics placement decision

- Branch: native element in the shadow root for the region (`<section aria-label>`) and the
  close button; the composite branch for the live region (a shadow `<div role="status">` around
  the message slots), because the host also holds the action buttons, which must not be inside
  the live region (decision C).
- Why: a native section gives the landmark without `ElementInternals`; putting the live role on
  the toast host (Alert's choice) would make Undo part of every announcement.
- Accessible name sources: region from `label` or the `notifications` term; close button from the
  `close` term plus the toast's text (decision G); actions from their own content.
- Cross-tree relationships: none by IDREF. The close button's name is computed text, not
  `aria-labelledby` across the slot.

## API

### `minnow-toast-region` properties and attributes

| Property    | Attribute   | Type                                                                                            | Default        | Reflects | Native equivalent | Description                                                                                                                                                                                        |
| ----------- | ----------- | ----------------------------------------------------------------------------------------------- | -------------- | -------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`     | `label`     | `string \| undefined`                                                                           | `undefined`    | No       | `aria-label`      | The region's name. Unset: the `notifications` term ("Notifications (F8)")                                                                                                                          |
| `placement` | `placement` | `'top-start' \| 'top-center' \| 'top-end' \| 'bottom-start' \| 'bottom-center' \| 'bottom-end'` | `'bottom-end'` | Yes      | —                 | The corner or edge. Logical, so `end` follows the direction. Below the narrow breakpoint the region spans the width at the top or bottom. Unknown → default + one warning (`variant.ts` converter) |
| `max`       | `max`       | `number`                                                                                        | `3`            | No       | —                 | How many toasts show at once; later ones wait, with their timers not started, until one closes. At least 1                                                                                         |
| `hotkey`    | `hotkey`    | `string`                                                                                        | `'F8'`         | No       | —                 | A `KeyboardEvent.key` value that focuses the newest toast; `""` turns it off. Character keys are refused with a warning (WCAG 2.1.4)                                                               |

### `minnow-toast` properties and attributes

| Property    | Attribute   | Type                                                        | Default     | Reflects | Native equivalent       | Description                                                                                                                                                                                |
| ----------- | ----------- | ----------------------------------------------------------- | ----------- | -------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `open`      | `open`      | `boolean`                                                   | `false`     | Yes      | `open`                  | Shown. Open contract                                                                                                                                                                       |
| `variant`   | `variant`   | `'info' \| 'success' \| 'warning' \| 'danger' \| undefined` | `undefined` | Yes      | —                       | Tone: color and icon. Unset is neutral. Visual only (Alert decision F)                                                                                                                     |
| `assertive` | `assertive` | `boolean`                                                   | `false`     | Yes      | `aria-live="assertive"` | Announces with `role="alert"`, interrupting, instead of `status`. For failures only                                                                                                        |
| `duration`  | `duration`  | `number`                                                    | `6000`      | No       | —                       | Milliseconds shown before closing, counted while not paused. Values from 1 to 4999 become 5000. `0`: stays until closed. Ignored (stays) while the `actions` slot has content (decision D) |

### Methods

| Element               | Method     | Signature                                                                                           | Returns       | Fires events? | Description                                                                                                                                                  |
| --------------------- | ---------- | --------------------------------------------------------------------------------------------------- | ------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `minnow-toast-region` | `toast()`  | `(message: string, options?: { variant?, assertive?, duration?, heading?: string }) => MinnowToast` | `MinnowToast` | No            | Creates a text toast, appends it, and shows it; it is removed from the page when it closes. For markup or actions, append a `minnow-toast` and call `show()` |
| `minnow-toast`        | `show()`   | `() => void`                                                                                        | `void`        | No            | Opens, appended last in its region's order; re-announces if already open                                                                                     |
| `minnow-toast`        | `hide()`   | `() => void`                                                                                        | `void`        | No            | Closes                                                                                                                                                       |
| `minnow-toast`        | `toggle()` | `(force?: boolean) => boolean`                                                                      | `boolean`     | No            | Open contract                                                                                                                                                |
| `minnow-toast`        | `focus()`  | `(options?: FocusOptions) => void`                                                                  | `void`        | No            | Focuses the first action, else the close button                                                                                                              |

### Events

Native events that pass through: `click` on the close and action buttons, `focus`, `keydown`.

| Event                 | On             | Type / detail                              | Bubbles | Composed | Cancelable | Fired when                                                                                                                            |
| --------------------- | -------------- | ------------------------------------------ | ------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-before-close` | `minnow-toast` | `CustomEvent<MinnowToastCloseEventDetail>` | Yes     | Yes      | Yes        | Before the close button, Escape, or the timer closes it. Cancelling keeps it open (a timed toast then waits a whole `duration` again) |
| `minnow-close`        | `minnow-toast` | `CustomEvent<MinnowToastCloseEventDetail>` | Yes     | Yes      | No         | After it has closed and rendered (and before `region.toast()`'s toasts are removed)                                                   |

```ts
export type MinnowToastCloseCause = 'close-button' | 'escape' | 'timeout';
export interface MinnowToastCloseEventDetail {
  open: false;
  cause: MinnowToastCloseCause;
}
// minnow-before-close and minnow-close are declared in HTMLElementEventMap by Disclosure:
// export the detail type only (CLAUDE.md section 5, "All (event typing)").
```

### Slots

| Element               | Slot      | Expected content                                             | Fallback                           | Empty behavior                                                 |
| --------------------- | --------- | ------------------------------------------------------------ | ---------------------------------- | -------------------------------------------------------------- |
| `minnow-toast-region` | (default) | `minnow-toast` elements                                      | —                                  | No toast shown: the popover is hidden, so there is no landmark |
| `minnow-toast`        | (default) | The message. Text and inline markup, no controls             | —                                  | —                                                              |
| `minnow-toast`        | `heading` | A short title, read before the message                       | —                                  | Part hidden                                                    |
| `minnow-toast`        | `actions` | One or two buttons (`minnow-button` or native), such as Undo | —                                  | Part hidden; the toast times out                               |
| `minnow-toast`        | `icon`    | Replaces the tone's icon; give it `aria-hidden="true"`       | The tone's icon; none when neutral | —                                                              |

### Parts

| Element               | Part      | Element               | Description                                 |
| --------------------- | --------- | --------------------- | ------------------------------------------- |
| `minnow-toast-region` | `base`    | `<section popover>`   | The region and stack                        |
| `minnow-toast`        | `base`    | `<div>`               | The box                                     |
| `minnow-toast`        | `icon`    | `<span aria-hidden>`  | The icon                                    |
| `minnow-toast`        | `message` | `<div role="status">` | The live region: heading and message        |
| `minnow-toast`        | `heading` | `<div>`               | Wraps the `heading` slot; hidden when empty |
| `minnow-toast`        | `content` | `<div>`               | Wraps the default slot                      |
| `minnow-toast`        | `actions` | `<div>`               | Wraps the `actions` slot; hidden when empty |
| `minnow-toast`        | `close`   | `<button>`            | The close button                            |

### Custom states and host selectors

| Selector                               | When it matches                                 | Use                       |
| -------------------------------------- | ----------------------------------------------- | ------------------------- |
| `minnow-toast:not([open])`             | Closed                                          | Hidden (`display: none`)  |
| `minnow-toast:state(paused)`           | Its timer is paused (hover, focus, page hidden) | Optional pause indication |
| `minnow-toast:state(queued)`           | Open but waiting behind `max`                   | Hidden until its turn     |
| `minnow-toast-region:state(in-dialog)` | Moved into a modal dialog                       | —                         |
| `minnow-toast-region:state(flipped)`   | Drawn at the other block edge (amendment S1)    | —                         |

### Tokens

| Component token                         | Semantic fallback                                                 | Used for                         | Forced-colors value   |
| --------------------------------------- | ----------------------------------------------------------------- | -------------------------------- | --------------------- |
| `--minnow-toast-bg`                     | `--minnow-color-surface-raised`; tone: `--minnow-color-<tone>-bg` | Background                       | `Canvas`              |
| `--minnow-toast-fg`                     | `--minnow-color-text`; tone: `--minnow-color-<tone>-fg`           | Text                             | `CanvasText`          |
| `--minnow-toast-border-color`           | `--minnow-color-border`; tone: `--minnow-color-<tone>-border`     | Edge                             | `CanvasText`          |
| `--minnow-toast-icon-color`             | `--minnow-color-<tone>-icon`                                      | Icon                             | `CanvasText`          |
| `--minnow-toast-radius`                 | `--minnow-radius-panel`                                           | Corners                          | —                     |
| `--minnow-toast-shadow`                 | `--minnow-shadow-raised`                                          | Elevation                        | `none` (set directly) |
| `--minnow-toast-padding`                | `--minnow-space-4`                                                | Inner spacing                    | —                     |
| `--minnow-toast-gap`                    | `--minnow-space-3`                                                | Between icon, text, buttons      | —                     |
| `--minnow-toast-inline-size`            | new `--minnow-size-toast` (24rem)                                 | Width above the narrow layout    | —                     |
| `--minnow-toast-region-gap`             | `--minnow-space-2`                                                | Between toasts                   | —                     |
| `--minnow-toast-region-inset`           | `--minnow-space-4`                                                | Distance from the viewport edges | —                     |
| `--minnow-toast-motion-duration`        | `--minnow-motion-duration-medium`                                 | Enter and leave                  | —                     |
| `--minnow-toast-heading-font-*`         | `--minnow-type-label-md-*` (size, line height, weight, spacing)   | Heading                          | —                     |
| `--minnow-toast-close-color` (V1)       | `--minnow-toast-fg`                                               | ×                                | `ButtonText`          |
| `--minnow-toast-close-bg-hover` (V1)    | `--minnow-toast-fg`                                               | Close hover and active fill      | `Highlight`           |
| `--minnow-toast-close-color-hover` (V1) | `--minnow-toast-bg`                                               | × on hover and active            | `HighlightText`       |
| `--minnow-toast-close-size` (V1)        | `--minnow-target-size-min`                                        | Close target (24×24)             | —                     |
| `--minnow-toast-focus-ring-color` (V1)  | `--minnow-focus-ring-color`                                       | Close focus ring                 | —                     |

### Form behavior

- Form-associated: no. A toast has no value.

## Built-in text

| Term            | English                                                                              | Override                               |
| --------------- | ------------------------------------------------------------------------------------ | -------------------------------------- |
| `notifications` | `(hotkey: string) => hotkey ? \`Notifications (${hotkey})\` : 'Notifications'` (new) | `label` on the region                  |
| `closeToast`    | `(text: string) => \`Close: ${text}\`` (new; decision G)                             | `closeFormatter` property on the toast |

## Lifecycle and reactivity

- Shadow roots: open; `delegatesFocus` off on both (the toast overrides `focus()`, Radio Group's
  rule, because the target depends on whether actions exist).
- Constructors: `attachInternals()` and host listeners only.
- `minnow-toast-region` `connectedCallback`: `customElements.upgrade(this)`; the document
  `keydown` listener for `hotkey`; registration with the package-internal modal-layer hook
  (decision E). `disconnectedCallback`: both released.
- `minnow-toast` connected inside a region while `open`: revealed and its timer started when it
  is among the first `max` open toasts.
- Timer: one per shown toast, owned by the toast, paused by the region-wide pause state (hover
  over the region, focus inside it, page hidden). Resuming continues the remaining time, never
  less than 1 second. Released on close and disconnect.
- Slot changes: whether `actions` has content is read from light-DOM children in `willUpdate`.
- Children added or removed: the region recomputes which toasts show (`slotchange` requests an
  update; the order is DOM order).

## Theming, right-to-left, and motion

- Theming: the tokens above; parts for everything structural.
- Variants: tone vocabulary `info | success | warning | danger`; unset is neutral (Tag's choice).
- Right-to-left: `placement` uses `start` / `end`; insets are logical; the close button sits at
  the inline end.
- Order: newest last in the DOM and last visually, at every placement (no `column-reverse`, so
  reading and Tab order match the screen, WCAG 1.3.2 and 2.4.3). At bottom placements the newest
  is nearest the edge; at top placements it is furthest from it.
- Reduced motion: no movement and no fade; toasts appear and leave at once (amendment V2).
- Forced colors: system colors through the tokens; `box-shadow: none` directly; the icon shape
  carries the tone.
- Narrow layout: below the narrow breakpoint the region spans the viewport width minus the inset.

## Browser support and progressive enhancement

- Features: `popover` (all three engines), `ElementInternals` custom states, `:modal`,
  `moveBefore()` where it exists (Chromium and Firefox, **measured**).
- Before definition: toasts in the initial markup without `open` are hidden by the author's
  `[hidden]` or `mn-defined`; with `open`, they would show unstyled in the flow. Docs: don't put
  open toasts in the initial markup (a toast is for something that just happened).
- Without JavaScript: nothing is shown. Toasts only report script actions.

## Considered and left out

| Feature                             | Why not                                                                                                                                              |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| A countdown bar                     | Adds motion and pressure; pausing already makes the time adjustable. Authors can draw one from `:state(paused)` and `duration`                       |
| Swipe to dismiss                    | Pointer gesture with no single-pointer alternative needed (the close button is one); can be added later without an API change                        |
| Promise helpers (loading → success) | A toast that changes from "Saving…" to "Saved" is progress, a non-goal; the page can show a new toast                                                |
| Several regions per page            | One region is one landmark and one F8 target; placement covers the layout need                                                                       |
| Positions per toast                 | Toasts in different corners can't share an order or a pause state                                                                                    |
| Pausing only the hovered toast      | A pointer moving towards one toast passes others; pausing them all avoids one vanishing under the pointer                                            |
| `role="log"` on the region          | A log announces every addition with the same politeness and reads the buttons; per-toast regions keep `assertive` for failures and leave buttons out |

## Decisions (approved 2026-12-07, the recommended option in each)

1. **Decision A: two elements.** Recommendation: `minnow-toast-region` (landmark, placement,
   stacking, F8, modal handling) and `minnow-toast` (message, timer, close). Alternative: one
   `minnow-toast` with a static `MinnowToast.show()` that creates a hidden region itself, which
   hides the landmark's name and placement from the markup. Also: the name. `minnow-toast-region`
   follows `minnow-<parent>-<child>` loosely (the region holds the toasts); `minnow-toaster` is
   shorter but isn't a word the docs could explain.
2. **Decision B: the region is a popover.** Recommendation: a shadow `<section popover="manual">`
   shown while at least one toast is shown, so it is above page content and has no landmark when
   empty. Alternative: `position: fixed` in the page, which a modal dialog or any popover covers.
3. **Decision C: where the live region is.** Recommendation: a shadow `<div role="status">`
   (`alert` with `assertive`) around the heading and message slots only, revealed with Alert's
   frame trick (moved to `src/internal/live-reveal.ts`, Alert switched to it, no behavior change);
   actions and the close button outside it. Alternative 1: the role on the host as Alert does,
   simpler and already measured, but every announcement then ends "Undo, Close". Alternative 2:
   no live role on the visible toast; the region keeps one visually hidden status (or alert)
   node, clears it, and sets the toast's text a frame later (Copy Button's rule). This avoids the
   slotted-content risk, but the text is copied, so markup in the message is read as plain text
   and a toast changed later isn't re-announced.
4. **Decision D: timing.** Recommendation: `duration` default 6000 ms, values under 5000 raised
   to 5000, `0` never closes; any toast with an `actions` slot never closes by itself; every timer
   pauses while the pointer is over the region (`pointermove`), focus is inside it, or the page is
   hidden, and resumes with what was left (at least 1 second). Pause tracking extracted from
   `rotation.ts` into a shared `PauseController` that Carousel and Random Content then use.
   Alternative: a separate `persistent` boolean instead of `duration="0"` (clearer in markup, one
   more attribute); or let toasts with actions time out at a longer default (20 s), which fails
   2.2.1 for anyone who needs longer.
5. **Decision E: modal dialogs.** Recommendation: while a modal dialog is open, the region moves
   into the topmost one and is shown again (inert otherwise, **measured**): Minnow dialogs through
   a package-internal `modalLayer` hook and a new hidden `toasts` slot in `dialog-base.ts`
   (no public Dialog API change, but its shadow structure changes); native `<dialog>`s in the light
   DOM found with `:modal` when a toast is shown; moved back when the dialog closes. Alternative:
   hold toasts while a modal dialog is open and show them after it closes, simpler but late.
6. **Decision F: F8.** Recommendation: on by default, named in the region's label, `hotkey`
   changes it and `""` turns it off; character keys refused. Alternative: no hotkey, relying on
   landmark navigation, which only screen reader users have.
7. **Decision G: the close button's name.** Recommendation: "Close: <heading or message text>"
   (new `closeToast` term), so a screen reader's button list tells several toasts apart.
   Alternative: the existing `close` term ("Close") for every toast.
8. **Decision H: urgency.** Recommendation: polite by default, `assertive` boolean for failures.
   Alternative: Alert's shape (`role="alert"` by default, `polite` to soften), consistent with
   Alert but wrong for most toasts, and a boolean that would default to `true` in practice.
9. **Decision I: actions don't close the toast.** Recommendation: the page calls `hide()` in its
   action's click handler (shown in the docs), so a "View" action that navigates and an "Undo"
   that confirms are both possible. Alternative: any `click` in `actions` closes the toast with
   `cause: 'action'` unless cancelled.
10. **Decision J: tokens.** Recommendation: add `--minnow-size-toast` (24rem) to `tokens.css`;
    everything else reuses Alert's tone tokens and existing surface tokens.

## Stage 2b amendments (approved 2026-12-07)

Found while drawing the visual spec (`toast.visual.md`, open items 1–2). Approval: Kelsey Jackson,
2026-12-07, in chat: "Approve both".

- **V1. Close button tokens and hover.** Five new tokens (table above). On hover and active the
  button fills with the toast's text colour and the × takes the toast's background (≥ 6.26:1
  light, ≥ 7.36:1 dark), as Tag's remove button; Dialog's `--minnow-color-surface-hover` is
  1.06–1.13:1 against every toast. Forced colors: `Highlight` / `HighlightText`.
- **V2. Reduced motion.** Toasts appear and leave at once: `tokens.css` sets both motion
  durations to `0ms` under `prefers-reduced-motion`, so there is no fade (was "an opacity fade").

## Stage 9 amendment S1 (approved 2026-12-07)

Approved by Kelsey Jackson in chat, 2026-12-07: "Move the region".

- **Problem** (measured in Stage 9): at 320 × 568 with `bottom-center`, a toast with an action
  entirely covered a focused field at the bottom of the screen in Chromium, Firefox, and WebKit.
  A toast with actions never times out, so this failed WCAG 2.4.11 (Focus Not Obscured, AA)
  until the toast was closed.
- **Change:**
  - While toasts are shown, the region checks where the element with focus is. It checks when
    focus moves, the page scrolls, the window resizes, or the stack changes size, at most once
    a frame.
  - Where the region, at its own block edge, would entirely cover the visible part of that
    element, and at the other edge wouldn't, it is drawn at the other edge: `bottom-*`
    placements at the top, `top-*` at the bottom. The inline position is unchanged.
  - It goes back as soon as it would no longer cover the element, including when the last
    toast closes.
  - The insets are the same at both edges, so the other position is the mirror image of the
    drawn one. The check never depends on where the region is drawn now, so it can't flip back
    and forth.
- **What doesn't move it:**
  - Focus inside the region: a focused toast never jumps.
  - An element the toast covers only in part. AA asks only that it isn't entirely hidden; the
    page's `placement` remains the way to avoid partial cover.
  - An element covered at both edges.
- **API:** no new attribute. New custom state `minnow-toast-region:state(flipped)`; the
  `placement` description says it may be drawn at the other edge.
- **Tests** (`toast.test.ts`, six, in all three engines):
  - Moves to the top while a toast would entirely cover the focused field (the field is then
    what is drawn at its centre), and back when focus leaves it.
  - A top placement moves to the bottom.
  - It stays for an element covered only in part.
  - It stays while focus is inside the region (after F8).
  - It follows a window narrowed until the region spans across the field.
  - Closing the last toast puts it back.
- **Not covered:** the scroll trigger is exercised only by hand (Stage 9, S16).

## Stage 3 results (2026-12-07)

- **Files:** `toast.ts` (`MinnowToast`, `TOAST_VARIANTS`, `MinnowToastVariant`,
  `MinnowToastCloseCause`, `MinnowToastCloseEventDetail`, `MinnowToastCloseFormatter`),
  `toast-region.ts` (`MinnowToastRegion`, `TOAST_PLACEMENTS`, `MinnowToastPlacement`,
  `MinnowToastOptions`), `toast.styles.ts` (`styles`, `regionStyles`: display and `[hidden]`
  only; a closed toast is `display: none`), `toast.test.ts`. Exported from `minnow` and as
  `minnow/toast`; the new terms `notifications` and `closeToast` are in `MinnowTranslationTerms`,
  the built-in English, and `docs/localization.spec.md`.
- **Renders:** the toast's seven parts in the approved order (`base`, `icon`, `message`,
  `heading`, `content`, `actions`, `close`), with `heading` and `actions` hidden while their
  slots are empty (read from the light DOM in `willUpdate`), and the close button named from
  `closeToast` or `closeFormatter`. The region's `base` is a plain `<section aria-label>` around
  its slot, named from `label` or `notifications`. Not yet: the popover, the live role on
  `message`, the icons, timers, queueing, Escape, the hotkey, the modal-layer hook, and styles
  (Stages 4–6). `show()`, `hide()`, and `toggle()` set `open` only; `toast()` builds, appends,
  and shows a text toast (removal on close comes with the timers).
- **Refinements to the approved text** (no API change), for the reviewer:
  - `variant` has its own converter on `warnUnknownVariant()`, as Tag's: neutral is `undefined`,
    which `variantConverter()` can't name. `placement` uses `variantConverter()` with
    `useDefault: true`, so `bottom-end` writes no attribute.
  - `closeFormatter` is property-only, a function returning the whole name or `undefined` for the
    term (Tag group's `statusFormatter` shape); its type is exported as
    `MinnowToastCloseFormatter`. The toast's text for the name is the heading, then the message.
  - `toast()`'s options are exported as `MinnowToastOptions`.
  - Importing `minnow/toast` registers both elements: `toast.ts` imports `toast-region.ts`, which
    imports the toast's type only (no import cycle).
- **Checks:** `npm run typecheck` and `npm run build` pass; `toast.test.ts` passes 6 tests in
  Chromium, Firefox, and WebKit (registration, parts, defaults, no host attributes, attributes and
  reflection, the open methods, the close name and formatter, the region's name, attributes, and
  `toast()`). The full suite passes (49 files; 2547 tests in Chromium and WebKit, 2543 and 4
  skipped in Firefox). `npm run lint`: ESLint passes; the Prettier check flags only
  `.impeccable/hook.cache.json`, a file from another tool, not part of this change.

## Stage 4 results (2026-12-07)

- **Region:** the shadow `<section part="base" popover="manual" aria-label>` is open only while a
  toast is shown, so an empty region has no landmark (decision B). It shows the first `max` open
  toasts in DOM order and marks the rest `:state(queued)` (`display: none`, out of the tree); a
  `max` below 1 counts as 1. The region and its toasts talk through the package-internal
  `toast-item.ts` (`toastQueued`, `toastChanged`), so neither imports the other's class.
- **Toast:** `part="message"` has `role="status"`, or `role="alert"` while `assertive`, around
  the `heading` and default slots only; `actions` and the close button are outside it
  (decision C). The close button is a native `<button type="button">` with an `aria-hidden` ×
  and the name "Close: <heading, else message>" (decision G), kept current by a
  `MutationObserver`. The `icon` part is `aria-hidden`, hidden when neutral with no slotted icon,
  and draws the tone's icon otherwise. No `role` or `aria-*` is written on either host.
- **Reveal:** Alert's one-frame reveal is now `LiveRevealController`
  (`src/internal/live-reveal.ts`), used by Alert (no behavior change; its 29 tests pass) and
  Toast. A toast is revealed when it opens, when it stops being queued, when `show()` is called
  while it is shown, and when it is put back on the page while open; not while the page is
  loading (Alert's rule), and not when its region only moves into or out of a dialog. Alert's
  icons moved to `src/internal/tone-icons.ts`, shared with Toast.
- **Modal dialogs (decision E):** `src/internal/modal-layer.ts` records open Minnow dialogs
  (`dialog-base.ts` enters while its `<dialog>` is open, leaves on close and disconnect, and
  renders `<slot name="toasts">` after the footer, inside the `<dialog>`) and finds native
  `dialog:modal` elements when asked, ordered by when each was first seen. When a toast is
  shown, or a Minnow dialog opens or closes, or a native dialog the region is in fires `close`,
  the region moves into the topmost modal dialog (`slot="toasts"` in a Minnow dialog, a plain
  child of a native one), leaving a comment marker, and goes back before the marker when no modal
  dialog is left, restoring any `slot` attribute of its own. It moves with `moveBefore()` where it
  exists (both elements define `connectedMoveCallback()`, so nothing resets), else with
  `insertBefore()`; the popover is shown again after each move. `:state(in-dialog)` matches while
  it is in one.
- **Chromium's tree (CDP `Accessibility.getFullAXTree`, Playwright's Chromium; generic and
  ignored nodes omitted)** resolves the shadow live region **verify** item for Chromium:

  ```text
  (no toast shown)
  main
    button "Page button"
  (two toasts shown; the second assertive, with a heading and an action)
  region "Notifications (F8)"
    status live=polite atomic=true relevant=additions text
      StaticText "Draft saved"
    button "Close: Draft saved" focusable=true
    alert live=assertive atomic=true relevant=additions text
      StaticText "Sync failed"
      StaticText "Couldn’t reach the server."
    button "Retry" focusable=true
    button "Close: Sync failed" focusable=true
  (a minnow-dialog opened over them)
  dialog "Settings" focusable=true modal=true
    button "Close" focusable=true
    paragraph "Dialog body"
    region "Notifications (F8)"
      … the same toasts …
  ```

  After the dialog closes, the region is back in `<body>` with the same subtree; with every
  toast hidden, the region is gone from the tree.

- **Refinements to the approved text** (no API change), for the reviewer:
  - Decision G's "heading or message" is read as the heading alone when there is one (a shorter
    name that still tells toasts apart), else the message.
  - A native modal dialog opened while a toast is already shown isn't noticed until the next
    toast is shown (native dialogs can't announce themselves; the spec said "when a toast is
    shown"). A Minnow dialog is noticed at once.
  - In WebKit (no `moveBefore()`), a move during a toast's reveal disconnects the toast, which
    ends the reveal with the message shown. The toast was already announced or wasn't yet; Stage
    9 checks whether a toast shown just as a dialog opens is announced in Safari.
- **Not yet:** timers and `region.toast()`'s removal on close, Escape, the hotkey, focus on
  close (Stage 5); styles and placement (Stage 6).
- **Checks:** `toast.test.ts` passes 24 tests in Chromium, Firefox, and WebKit: the region's
  popover, name, and queue; the live role and its contents; the reveal; icons; the close button
  name; the moves into and out of Minnow and native dialogs, two stacked dialogs, removal while
  in a dialog, and that a control outside a modal dialog is inert (the reason for the move); axe
  with every tone, a heading, actions, and an assertive toast, and inside a modal dialog. Alert,
  Dialog, and Alert Dialog tests pass. Full suite: 2565 tests in Chromium and WebKit, 2560 and 5
  skipped in Firefox (Slider's conditional drag skips). `npm run typecheck`, `npm run build`,
  ESLint pass; Prettier flags only `.impeccable/hook.cache.json`. The manifest is regenerated.
  Lit's "change-in-update" warning from `minnow-dialog` in `dialog.test.ts` is there at HEAD
  too.

## Stage 5 results (2026-12-07)

- **Keys:**
  - The hotkey is a `document` `keydown` listener on the region. It ignores a key with Control,
    Meta, Alt, or Shift held, and a key already cancelled. When a toast is shown, it focuses the
    newest one (the last shown in DOM order, through `focus()`) and remembers where focus was.
  - A one-character `hotkey` is refused: it logs one warning per page, the hotkey is off, and
    "(t)" is dropped from the region's name.
  - Escape on a shown toast asks to close it. Only when it closes is Escape consumed
    (`preventDefault()` and `stopPropagation()`), so a cancelled close lets it reach a dialog.
  - The close button acts through `actAfterClick()`, so a cancelled `click` closes nothing.
- **Events:**
  - `minnow-before-close` (cancelable), then the close, rendered at once, then `minnow-close`.
    Each carries `{ open: false, cause }` with `close-button`, `escape`, or `timeout`.
  - `show()`, `hide()`, and `toggle()` fire nothing.
  - A toast made by `region.toast()` removes itself in the microtask after it closes, so
    `minnow-close` listeners still find it on the page. A toast the page appended stays.
- **Timing (decision D):**
  - Each shown toast owns a countdown of `duration`: 6000 by default; 1–4999 become 5000; `0`
    has no countdown; a negative or non-numeric value is taken as 6000.
  - A toast with actions, or one that is queued, has no countdown. A queued toast starts its
    whole time when it is shown.
  - The countdown pauses while the mouse moves over the region (until it leaves), while focus
    is inside the region, or while the page is hidden. Pausing one toast pauses every toast in
    the region.
  - A toast outside a region pauses on its own hover and focus.
  - It resumes with what was left, at least one second. `:state(paused)` matches while paused.
  - `show()` on a shown toast, and a cancelled close, start the whole time over.
  - The pause tracking is now `PauseController` (`src/internal/pause.ts`), shared with
    `rotation.ts`. Carousel's and Random Content's behavior is unchanged, and their 125 tests
    pass.
- **Focus:**
  - `focus()` reaches the first tabbable element in the `actions` slot, else the close button;
    nothing while the toast isn't shown.
  - When a toast with focus inside closes, focus goes to the next shown toast, else the previous
    one, else where the hotkey came from, else where focus came from when it first entered the
    toast (`focusin`'s `relatedTarget`), else the body.
- **Moves (decision E, the open focus risk):**
  - A move with `moveBefore()` keeps focus.
  - A move without it (WebKit) puts focus back after the popover is shown again; an element in
    a closed popover can't take focus.
  - When a dialog opened from a toast's action closes, the dialog hands focus back to the
    action while it is still inside the closed dialog. WebKit then leaves focus on the body,
    with no `focusout` (the Tag row's finding). The region remembers the element last focused
    inside it, forgotten when focus lands elsewhere on the page, and refocuses it after moving
    back.
- **Refinements to the approved text** (no API change), for the reviewer:
  - `toggle()` returns the new state (`boolean`), as the open contract's `toggle()` does; the
    spec's table said `void`.
  - The hotkey ignores Shift as well as Control, Meta, and Alt.
  - A negative or non-numeric `duration` is taken as the default.
- **Checks:** `toast.test.ts` passes 48 tests in Chromium, Firefox, and WebKit.
  - Each keyboard row has its named test: `hotkey focuses newest toast`, `escape closes toast`,
    `escape inside modal keeps dialog open`, and `tab order matches visual order`.
  - Plus: the hotkey's no-ops and a changed key, the character-key refusal, a cancelled Escape,
    `focus()`, every focus-on-close step, the close events and their cancellation,
    `region.toast()` removal, every timing rule (the `toastTimer` / `toastTimeout` test hooks
    stand in for waiting), and focus kept through a move.
  - Tab order: in Chromium and Firefox, Tab goes Undo, the close buttons, then out of the
    region. Playwright's WebKit, with Safari's defaults, tabs to no native button, so there the
    test checks that Tab leaves the region, as it would past native buttons (CLAUDE.md section
    5, Button row). F8 is the route there.
  - Full suite: 2589 tests in Chromium and WebKit, 2584 and 5 skipped in Firefox. Typecheck,
    build, and ESLint pass; Prettier flags only `.impeccable/hook.cache.json`. The manifest is
    regenerated.

## Stage 6 results (2026-12-07)

- **Styles** (`toast.styles.ts`):
  - Every value is a component token with a semantic fallback. System colours appear only as
    token values in the forced-colors block, where `box-shadow: none` is set directly.
  - Logical properties only.
  - Tones set private `--_minnow-toast-tone-*` properties (Alert's rule), so the component
    tokens win over them. Neutral uses the raised surface and has no icon.
- **Layout:**
  - A grid of icon, message, and close button, with the actions under the message.
  - The icon's box and the close button take the first line's line height (the heading's when
    there is one), so `1lh` centres both on the first line (assumptions 5 and 6).
  - The close button is `max(--minnow-toast-close-size, --minnow-target-size-min)`, so a
    smaller token can't take it below 24×24.
- **States:**
  - Close button: hover (only under `@media (hover: hover)`) and pressed fill it with the text
    colour and draw the × in the background (amendment V1).
  - `:focus-visible` draws the 2px ring from `--minnow-toast-focus-ring-color`.
  - A queued, closed, or `hidden` toast takes no space.
- **Region:**
  - The shadow `<section popover>` is fixed `--minnow-toast-region-inset` (16px) from the
    placement's edges and is as wide as a toast. The browser's popover look is reset.
  - `data-block` and `data-inline` (from the resolved placement) pick the insets.
  - Below 40em (640px, so 200% zoom on a 1280px window too) it spans the viewport minus the
    insets.
- **Motion (amendment V2):**
  - A shown toast fades in and slides 16px from the region's edge (`@starting-style`); a closing
    one fades out, then `display: none` (`transition-behavior: allow-discrete`).
  - The durations come from the motion tokens, which reduced motion sets to 0. Nothing waits for
    `transitionend`.
- **Differences from `toast.visual.md`**, for the reviewer:
  - A toast made by `region.toast()` removes itself in the microtask after it closes (Stage 5),
    so it doesn't fade out; a toast the page wrote fades.
  - When the last shown toast closes, the region's popover hides. It stays in the top layer for
    the fade only where the engine transitions `overlay` (Chromium); elsewhere the last toast
    goes at once (**verify** in Stage 9).
  - A closing toast stays in the accessibility tree for the 200ms fade.
- **Checked by eye** (Chromium screenshots, every tone with a heading, actions, and an
  assertive toast): light, dark, right-to-left `top-start`, the 360px layout, forced colors, and
  the close button's hover and keyboard focus. They match the Figma mockup.
- **Checks:** `toast.test.ts` passes 61 tests in Chromium, Firefox, and WebKit; the 13 new
  ones are under `minnow-toast styling`:
  - Each tone's tokens, and the neutral surface.
  - Contrast, light and dark, every tone: text and × 4.5:1, icon and focus ring 3:1.
  - Component tokens win.
  - The close button is 24×24 or more, even with a smaller token; the icon and close button are
    centred on the first line, with and without a heading.
  - Hover fill, and the keyboard focus ring.
  - All six placements: 16px insets, centring, and 384px width (Firefox lays the region out at
    fractional positions, so the insets are compared within half a pixel).
  - Right-to-left: `start` is the right edge; the icon is at the inline start.
  - At 320px (WCAG 1.4.10, the width of 400% zoom): full width minus the insets, and nothing
    overflows, even with a long unbroken word.
  - Motion follows the token, and reduced motion makes it 0s.
  - Forced colors: Canvas, CanvasText, ButtonText, and no shadow. This runs where the engine
    can emulate forced colors.
  - axe in the dark theme. Axe run during a fade-in measured the danger toast's text blended
    with the page (3.85:1), so it runs with motion at 0s (added to CLAUDE.md section 5).
  - Full suite: 2602 tests in Chromium and WebKit, 2597 and 5 skipped in Firefox, passing in
    two consecutive runs. Typecheck, build, and ESLint pass; Prettier flags only
    `.impeccable/hook.cache.json`. The manifest is regenerated.

## Stage 7 results (2026-12-07)

`toast.test.ts` has 77 tests, passing in Chromium, Firefox, and WebKit. The full suite passed
three times in a row.

**Roles, states, and properties → tests**

| Row                   | Test                                                                                                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Region role           | `is a named section in a manual popover, open only while a toast is shown`; `passes with no toast shown (no landmark)`                                                                                                     |
| Region name           | `names itself from label, and reads its attributes`; `drops the hotkey from its name when the hotkey is off`; `placement and label changes apply while a toast is shown`                                                   |
| Message live region   | `puts a status live region around the heading and message only`; `uses role="alert" while assertive`; `region.toast() takes assertive and duration 0`                                                                      |
| Message reveal        | `hides its message for a frame when shown, then reveals it; show() again repeats it`; `closing during the reveal leaves nothing hidden for the next show`; `is shown at once when open in the markup while the page loads` |
| Close button          | `keeps the close button name in step with the text`; `uses closeFormatter for the close button name`; `a heading and actions added later show; …`                                                                          |
| Action buttons        | `tab order matches visual order and leaves the region (no trap)`; `focus() takes the first action, else the close button, …`                                                                                               |
| Icon                  | `has no icon when neutral, the tone icon otherwise, and a slotted icon over either`                                                                                                                                        |
| Hidden (closed) toast | `reads its attributes, reflects open, variant, and assertive, and opens from code`; `shows the first max open toasts and queues the rest, in DOM order`                                                                    |

**Keyboard → tests**

| Key                                  | Test                                                                                                                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8 (`hotkey`)                        | `hotkey focuses newest toast, …`; `the hotkey does nothing with no toast shown, with a modifier, or when off`; `refuses a character hotkey …`; `a removed region no longer listens for its hotkey` |
| Escape                               | `escape closes toast, …`; `escape inside modal keeps dialog open …`; `a cancelled Escape keeps the toast open …`; `a toast outside a region … closes on Escape`                                    |
| Tab / Shift+Tab                      | `tab order matches visual order and leaves the region (no trap)`; `Shift+Tab goes back through the buttons in reverse order, then out of the region`                                               |
| Enter / Space (native, close button) | `Enter on the close button closes the toast with cause close-button`; `Space on the close button …`                                                                                                |

**New in Stage 7** (16 tests):

- **Events:** both close events bubble out of the shadow root and are composed; only
  `minnow-before-close` is cancelable.
- **Native keys:** Enter and Space on the close button close the toast with cause
  `close-button`. Shift+Tab goes back through the buttons in reverse order and then out of the
  region (WebKit, with Safari's defaults, skips the buttons as it does on Tab).
- **Unknown values:** an unknown `placement` reads as `bottom-end` and an unknown `variant` as
  neutral, each warning once per page.
- **Changes while shown:**
  - `placement` and `label` apply at once, and removing `label` restores the term.
  - Raising `max` shows queued toasts; lowering it queues the newest again.
  - A heading or actions added later show (the close button's name follows the heading).
    Actions stop the countdown, and removing them starts it again.
  - `duration` set to `0` stops the countdown; setting a duration again starts it.
- **`region.toast()`:** takes `assertive` and `duration: 0`.
- **Removal:** a toast removed from the page stops its countdown and starts a whole one when it
  is put back. A removed region no longer answers its hotkey.
- **A toast outside a region** shows, pauses on its own focus, and closes on Escape.
- **Axe:** with a queued toast and a paused one, with no toast shown, for a toast outside a
  region, and in right-to-left.
  - With Stages 4 and 6, axe now covers every tone, a heading, actions, an assertive toast, a
    modal dialog, and the dark theme.
- **Flakes fixed:** the styling tests measured toasts before the region was shown and the live
  region revealed. In a full run that can take more than three frames, so the helper waits for
  both, up to 30 frames.

**Not toast's:** Firefox's treeview and treegrid "lazy children" tests failed once each, in
separate full runs, and passed in the others.

**Checks:** full suite 2618 tests in Chromium and WebKit, 2613 and 5 skipped in Firefox, three
runs in a row. Typecheck, build, and ESLint pass; Prettier flags only
`.impeccable/hook.cache.json`. The manifest is regenerated.

## Stage 8 results (2026-12-07)

- **JSDoc:**
  - Added `@cssprop` for every token: 18 on the toast, plus the region's width, gap, and inset.
  - Added `@cssstate` for `paused`, `queued`, and `in-dialog`.
  - Properties, methods, events, slots, and parts were already documented. The manifest,
    framework typings (`build:types`), and editor data are regenerated, and `check:types`
    passes.
- **`toast.docs.md`:**
  - Usage: `region.toast()`, written toasts, and frameworks.
  - "Toast or something else?" (Alert, Alert Dialog, Copy Button).
  - Twelve runnable examples: a text toast, tones and headings, Undo, assertive, placement,
    timing and `max`, inside a dialog, close events, your own words (label, hotkey,
    `closeFormatter`), right-to-left, and theming tokens.
  - Keyboard, API for both elements, accessibility notes, known limits, and do and don't.
  - The generated API tables have no rows for methods or custom states, so `toggle()` and the
    three states are also named in the examples' text.
- **Docs site:**
  - Toast is in `site/src/data/components.mjs` under Feedback, after Alert Dialog, with its
    contract (keys and semantics), and is no longer in the planned list.
  - `npm run docs:build` builds 54 pages. The generated page names every attribute, property,
    method, event, slot, part, token, and state of both elements (checked against
    `custom-elements.json`).
- **Checked in the browser** (`docs:dev`, Chromium):
  - Every example's buttons show their toasts, with no console errors.
  - F8 then Enter closes a toast and focus moves to the next one; Escape on the last one puts
    focus back where F8 was pressed.
  - Inside a dialog, the region moves into the dialog and the toast shows above the backdrop.
    Closing the dialog moves it back and returns focus to "Open settings".
  - Two tones are queued behind `max="2"`.
- **For the reviewer:**
  - The docs page has a region per example, so each can be copied alone. With several showing
    toasts, F8 goes to the first region whose toasts are shown (later regions skip a key
    already handled), and their stacks overlap in the corner.
  - The docs say to use one region per page, and the page says why it has several.

## Pre-review: Stage 10 checklist (2026-12-07)

Requested in chat on 2026-12-07 ("Do the pre-review") while Stage 9 is unrun. **This is not Stage
10:** that starts once Stage 9's results are recorded, and this checklist is run again then.
Reviewed: commit `71ff206` ("toast"); Toast's files are unchanged since.

| Item (CLAUDE.md section 8)                                                          | Status                  | Evidence                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations are listed with reasons                      | Pass                    | No APG pattern exists (checked 2026-12-07); the parts link Alert, Button, and Landmark regions; Deviations table                                                                                                                                                                                                                                                                               |
| Visual spec approved; the built styles match it, or differences are recorded in it  | Pass                    | Stage 2b approved; differences in Stage 6 results; amendment S1 noted in `toast.visual.md` 6.4                                                                                                                                                                                                                                                                                                 |
| Semantics follow the placement rule; no unnecessary ARIA                            | Pass, with one question | The region is a native `<section>` and the close button a native `<button>` in the shadow root; nothing on the hosts (tested). The live role sits on a shadow wrapper around slotted content, so the actions stay out of the announcement (decision C). None of CLAUDE.md 3.3's branches names that case, as Table and Link are named. **For the reviewer:** add it to 3.3 as an approved case |
| Every APG key is implemented and tested                                             | Pass                    | No APG keyboard table; every key in the spec's table (F8, Escape, Tab and Shift+Tab, Enter and Space) has named tests (Stage 7 mapping)                                                                                                                                                                                                                                                        |
| Focus is visible, never lost, and restored where required                           | Pass                    | Focus ring tested; focus after a close (next, previous, hotkey origin, entry origin), through moves into and out of dialogs (WebKit included), and the focused-toast rule of amendment S1, all tested in three engines                                                                                                                                                                         |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Pass                    | Every tone, heading, actions, assertive, queued, paused, no toast, outside a region, right-to-left, modal dialog, dark theme                                                                                                                                                                                                                                                                   |
| Screen reader results recorded for the full matrix                                  | **Open**                | Stage 9: 0 of 54 rows recorded. S1 (is the message spoken at all) can change decision C                                                                                                                                                                                                                                                                                                        |
| Only tokens in styles; parts documented; forced-colors, RTL, reduced motion checked | Pass; manual part open  | Every value is a token, except `100%` in a `calc()` and the `40em` breakpoint, which a media query can't read from a token (the utilities' `sm`). Parts and 21 tokens are documented. Forced colors, right-to-left, and reduced motion are tested. A real Windows contrast theme is a Stage 9 check                                                                                            |
| Works in plain HTML with no framework; form behavior tested if applicable           | Pass                    | The docs examples and `toast-example.html` are plain HTML, run in three engines with no console errors; not form-associated                                                                                                                                                                                                                                                                    |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Pass                    | Every public item is in the manifest and on the site page (checked). `queued`, `in-dialog`, and the tones have live examples; `paused` and `flipped` are described, not shown (flipped needs a 320px window; the test page's "phone" section shows it)                                                                                                                                         |
| No breaking change to public API, parts, or tokens without a changelog entry        | Pass                    | New elements; the shared changes only add things: Alert's internals moved to `live-reveal.ts` and `tone-icons.ts` (its tests pass), Dialog's `toasts` slot is package-internal (not in the manifest), a new `--minnow-size-toast` token, and two locale terms. The repository has no changelog file                                                                                            |
| Section 5 updated with any new difficulty                                           | Pass                    | The Toast row covers the modal-dialog moves, focus through moves, Chromium's late `close`, the closing motion, and the 2.4.11 move; the Random Content row names `pause.ts`; the All (testing) row adds axe during a fade                                                                                                                                                                      |

**Re-checked on the current tree** (with the separate Popover and Drawer work in progress in the
same checkout, which renames the shared `descriptionTarget` hook to `ariaTarget`): typecheck
passes. Toast, Alert, Dialog, Carousel, and Random Content pass 294 tests in each engine.

**Left before Stage 10 can pass:**

1. Stage 9: the screen reader matrix and the cross-browser checklist, including the Windows
   contrast theme and S16's scroll check for amendment S1.
2. The reviewer's answer on CLAUDE.md 3.3 (above).
3. Re-run this checklist, then the reviewer's approval.

## Spec readiness: 7/10

The API, placement, timing, and the modal-dialog problem are settled, the last measured in all
three engines; two **verify** items (announcements from a shadow live region around slotted
content, and focus kept while the region moves) are Stage 4 and Stage 9 checks that could change
decision C or E.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-07 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `toast-example.html` in the repository root was generated on 2026-12-07 from the eleven
   examples in `toast.docs.md`, in order (script: `gen-toast-page.py` in the session scratchpad),
   plus five sections:
   - "Extra: the same message twice" (the Copy Button risk).
   - "Extra: a native modal dialog".
   - "Extra: a field at the bottom of a phone screen" (2.4.11).
   - "Extra: a toast in the markup at page load".
   - "Baseline: a native status region", a plain `role="status"` written the same way.
     Each section has an `<h2>` ("Example: default"). "Start here" and "End here" fields give Tab
     fixed ends; a Theme menu switches light and dark, and "Close every toast" clears the page.
3. Automated pre-pass on that page, 2026-12-07, with every example's toasts shown (17 at once):
   no console errors in Chromium, Firefox, or WebKit. Axe's only finding, in light and dark, is
   `landmark-unique`: the page has a region per example, all named "Notifications (F8)", which is
   why the docs say one region per page.
4. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/toast-example.html` (on iOS, the computer's LAN address).
5. **Close every toast (or reload) before each scenario.** With toasts showing in two regions, F8
   goes to the first of them on the page.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate; record exactly what is spoken,
and in what order. A row passes when the message is spoken once, and the name, role, and state
of what has focus are conveyed. Extra or wrong includes:

- **the message not spoken at all** (decision C's open risk: a live region in a shadow root
  around slotted text; if so, decision C's alternative puts the role on the host)
- the message spoken twice, or the close button's name or "Undo" read as part of it
- the × read as "times" or "multiplication", or a tone's icon or color read
- the message cut off by the button press's own speech (record it; compare with the baseline,
  S17)
- after a close, focus not read, or landing on the page instead of the documented target

### Scenarios (same for every pairing)

| #   | Element (example)                                                             | Must convey                                                                                                                                                                                                                |
| --- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": press "Save draft"                                                 | "Draft saved." spoken once, politely; focus stays on "Save draft"                                                                                                                                                          |
| S2  | "default": then F8; then Escape                                               | F8: focus on "Close: Draft saved.", button (the region, "Notifications (F8)", may be read on the way in). Escape: the toast goes; focus back on "Save draft", which is read                                                |
| S3  | "tones": press Success, then Danger                                           | "Export finished, Your report is ready to download."; then "Upload failed, The file couldn't be uploaded. Try again." No color or icon words                                                                               |
| S4  | "actions": press "Archive message"; F8; Enter on Undo                         | "Message archived." (without "Undo"); F8 puts focus on "Undo", button; Enter: "Message restored." spoken, focus back on "Archive message"                                                                                  |
| S5  | "assertive": press "Sync now"                                                 | "Couldn't sync. Check your connection." spoken at once, interrupting (as an alert, if the reader says so)                                                                                                                  |
| S6  | "timing": press "Show five toasts"                                            | "Upload 1 of 5 finished." and "Upload 2 of 5 finished." at once; 3, 4, and 5 each spoken as an earlier one times out (two shown at a time). Record which were spoken                                                       |
| S7  | "default": press "Save draft"; F8; wait 15 seconds; Tab out                   | The toast stays while focus is in it (paused); after Tab leaves the region it closes about a second or more later, and nothing is announced when it does                                                                   |
| S8  | "dialog": open settings; "Save a setting"; F8; Escape; Escape                 | "Setting saved." spoken while in the dialog; F8: "Close: Setting saved.", button, still in the dialog; first Escape closes the toast (focus back on "Save a setting"); second closes the dialog (focus on "Open settings") |
| S9  | "words": press the button; F9                                                 | "Order 1042 has shipped."; F9 (not F8) puts focus on "Dismiss: Order 1042 has shipped.", button; the region named "Order updates (F9)"                                                                                     |
| S10 | "rtl": press the button                                                       | "تم حفظ المسودة." (Arabic voice if installed); F8: the close button "Close: تم حفظ المسودة." (English "Close": no Arabic translation registered)                                                                           |
| S11 | Landmarks, with the "default" toast showing, then after it closes             | Showing: a region landmark "Notifications (F8)" in the landmarks list. Closed: no such landmark                                                                                                                            |
| S12 | Browse to a shown toast ("actions") in reading order                          | After "Archive message": "Message archived.", then "Undo", button, then "Close: Message archived.", button. The × isn't read                                                                                               |
| S13 | "twice": press "Copy link" twice, a second apart; then again after both close | "Link copied." spoken for each press (record how many times)                                                                                                                                                               |
| S14 | "native-dialog": open it; "Save profile"; F8; Escape; Escape                  | As S8: "Profile saved." spoken in the dialog, F8 reaches its close button, Escapes close the toast then the dialog                                                                                                         |
| S15 | "at-load": reload the page; listen; within 6 seconds press F8                 | Not announced on load (expected: present at load, as Alert); F8 puts focus on "Close: Welcome back. …"                                                                                                                     |
| S16 | "phone" (phone or 320px): field at the bottom of the screen; press the button | The toast is announced and shown at the top (amendment S1); the focused "Message" field stays visible. Record what is said, and whether the move is noticeable                                                             |
| S17 | Baseline: press "Save draft (native)"                                         | Record exactly what is said. S1 should convey the same                                                                                                                                                                     |
| S18 | Tab from "Start here" to "End here" with the "actions" toast showing          | The toast's "Undo" and close button come right after "Archive message", then the page goes on (no trap). Safari: only with "Press Tab to highlight each item" on                                                           |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. In browse mode, `H` moves to each example's
heading, `D` to the next landmark, `B` to the next button; `Tab` moves between controls; `Enter`
or `Space` activates. `Insert` is the NVDA key. F8 and Escape are passed to the page; if NVDA
keeps F8, record it and use `Insert+F2` (pass next key) then F8.

| #   | Steps                                                                        | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `H` to "Example: default"; `Tab` to "Save draft"; `Enter`                    |                     |        |
| S2  | `F8`; then `Escape`                                                          |                     |        |
| S3  | `H` to "Example: tones"; `Tab` to "Success", `Enter`; to "Danger", `Enter`   |                     |        |
| S4  | `Tab` to "Archive message"; `Enter`; `F8`; `Enter`                           |                     |        |
| S5  | `Tab` to "Sync now"; `Enter`                                                 |                     |        |
| S6  | `Tab` to "Show five toasts"; `Enter`; wait 20 seconds                        |                     |        |
| S7  | "Save draft"; `Enter`; `F8`; wait 15 seconds; `Tab`                          |                     |        |
| S8  | "Open settings"; `Enter`; "Save a setting"; `Enter`; `F8`; `Escape` twice    |                     |        |
| S9  | `Tab` to "Show a toast" ("words"); `Enter`; `F9`                             |                     |        |
| S10 | `Tab` to the Arabic button; `Enter`; `F8`                                    |                     |        |
| S11 | "Save draft"; `Enter`; `Insert+F7`, Landmarks; again after it closes         |                     |        |
| S12 | "Archive message"; `Enter`; `Down Arrow` on from the button                  |                     |        |
| S13 | `Tab` to "Copy link"; `Enter`, wait a second, `Enter`; again later           |                     |        |
| S14 | "Open native dialog"; `Enter`; "Save profile"; `Enter`; `F8`; `Escape` twice |                     |        |
| S15 | Reload (`F5`); listen; `F8` within 6 seconds                                 |                     |        |
| S16 | n/a on desktop (record "n/a"), or with the window 320px wide                 |                     |        |
| S17 | `Tab` to "Save draft (native)"; `Enter`                                      |                     |        |
| S18 | "Archive message"; `Enter`; click "Start here"; `Tab` to "End here"          |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (Settings, Advanced), as the toasts' buttons are native buttons
(CLAUDE.md section 5, Button row); record S18 with it off as well. `VO` = `Control+Option`;
`VO+Space` activates; `VO+Command+H` moves to the next heading; `VO+U` opens the rotor. On a Mac
keyboard F8 may be a media key: press `Fn+F8`.

| #   | Steps                                                                             | Actual announcement | Result |
| --- | --------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Command+H` to "Example: default"; `Tab` to "Save draft"; `Return`             |                     |        |
| S2  | `Fn+F8`; then `Escape`                                                            |                     |        |
| S3  | "Example: tones"; `Tab` to "Success", `Return`; to "Danger", `Return`             |                     |        |
| S4  | `Tab` to "Archive message"; `Return`; `Fn+F8`; `Return`                           |                     |        |
| S5  | `Tab` to "Sync now"; `Return`                                                     |                     |        |
| S6  | `Tab` to "Show five toasts"; `Return`; wait 20 seconds                            |                     |        |
| S7  | "Save draft"; `Return`; `Fn+F8`; wait 15 seconds; `Tab`                           |                     |        |
| S8  | "Open settings"; `Return`; "Save a setting"; `Return`; `Fn+F8`; `Escape` twice    |                     |        |
| S9  | `Tab` to "Show a toast" ("words"); `Return`; `Fn+F9`                              |                     |        |
| S10 | `Tab` to the Arabic button; `Return`; `Fn+F8`                                     |                     |        |
| S11 | "Save draft"; `Return`; `VO+U`, Landmarks; again after it closes                  |                     |        |
| S12 | "Archive message"; `Return`; `VO+Right Arrow` on from the button                  |                     |        |
| S13 | `Tab` to "Copy link"; `Return`, wait a second, `Return`; again later              |                     |        |
| S14 | "Open native dialog"; `Return`; "Save profile"; `Return`; `Fn+F8`; `Escape` twice |                     |        |
| S15 | Reload (`Cmd+R`); listen; `Fn+F8` within 6 seconds                                |                     |        |
| S16 | n/a on desktop (record "n/a"), or with the window 320px wide                      |                     |        |
| S17 | `Tab` to "Save draft (native)"; `Return`                                          |                     |        |
| S18 | "Archive message"; `Return`; click "Start here"; `Tab` to "End here"              |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari.
Swipe right / left moves between items; double-tap activates; the rotor (two-finger twist)
offers Headings and Landmarks. There are no F keys or Tab: a toast is reached by swiping on from
the button that showed it, and closed with its × (a two-finger scrub is Escape; record whether it
closes the toast). S2, S7, S9, and S18 use the swipe instead of the key.

| #   | Steps                                                                          | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Rotor to Headings, "Example: default"; swipe to "Save draft"; double-tap       |                     |        |
| S2  | Swipe right to the toast; double-tap its ×; or two-finger scrub                |                     |        |
| S3  | Swipe to "Success", double-tap; to "Danger", double-tap                        |                     |        |
| S4  | Double-tap "Archive message"; swipe to "Undo"; double-tap                      |                     |        |
| S5  | Double-tap "Sync now"                                                          |                     |        |
| S6  | Double-tap "Show five toasts"; wait 20 seconds                                 |                     |        |
| S7  | Double-tap "Save draft"; swipe onto the toast; wait 15 seconds; swipe away     |                     |        |
| S8  | "Open settings"; "Save a setting"; swipe to the toast; its ×; close the dialog |                     |        |
| S9  | Double-tap "Show a toast" ("words"); swipe to its ×                            |                     |        |
| S10 | Double-tap the Arabic button; swipe to the toast                               |                     |        |
| S11 | Double-tap "Save draft"; rotor to Landmarks; again after it closes             |                     |        |
| S12 | Double-tap "Archive message"; swipe right through the toast                    |                     |        |
| S13 | Double-tap "Copy link" twice, a second apart; again later                      |                     |        |
| S14 | "Open native dialog"; "Save profile"; swipe to the toast; its ×; "Close"       |                     |        |
| S15 | Reload; listen; swipe to the welcome toast within 6 seconds                    |                     |        |
| S16 | Scroll the "phone" field to the bottom; double-tap the button                  |                     |        |
| S17 | Double-tap "Save draft (native)"                                               |                     |        |
| S18 | n/a on touch (record "n/a")                                                    |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. Record
each browser's version under the table. -->

Measured by the build agent on 2026-12-07 in Playwright's Chromium, Firefox, and WebKit (a script
in the session scratchpad, `stage9.mjs`):

- **Right-to-left region on a left-to-right page** (the Anchored popups risk): `bottom-start`
  sits 16px from the right edge, with the close button on the left, in all three engines.
  Firefox doesn't mirror it (the region isn't anchored). **Closed.**
- **Closing motion:**
  - Chromium fades every closing toast, the last one included: the region leaves the top layer
    at the end of the fade.
  - WebKit fades a closing toast while others remain. The last one goes at once: the popover
    leaves the top layer straight away.
  - Firefox fades none: a closing toast takes no space at once (no `display` transition).
  - `CSS.supports('transition-property', 'overlay')` is true in all three, since any name
    parses, so it can't be used to detect support.
  - Nothing is lost but motion; the opening slide and fade work in all three.
- **Focus not obscured (2.4.11), 320 × 568, `bottom-center`:** a toast with an action entirely
  covered a focused field at the bottom of the screen in all three engines. The point at the
  field's centre hits the toast. With an action it never times out, so the field stayed covered
  until the toast was closed. **Fixed by amendment S1** (the region moves to the top while it
  would cover the field), tested in all three engines.

| Check                | How to check                                                                                                                                                                                                             | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---- | ------- | -------------- | ------------ |
| Rendering            | Every example: toasts 384px wide in the corner, 16px from the edges, stacked 8px apart; tone, icon, heading, actions, and × as in the Figma mockup; the same in light and dark (Theme menu)                              |        |      |         |                |              |
| Entering and leaving | A toast slides 16px in from the edge and fades in. On close, it fades where the engine can (above); nothing jumps                                                                                                        |        |      |         |                |              |
| Placement            | "placement": each of the six values puts the region where named; below 40em (narrow the window) every value spans the width at its edge                                                                                  |        |      |         |                |              |
| Timing and pausing   | "default": the toast closes after about 6 seconds. Pointing at it (moving the mouse over it), or F8 into it, stops it; it closes about a second or more after the pointer or focus leaves. Switching tabs stops it too   |        |      |         |                |              |
| Queue                | "timing": two shown; each of the other three appears as one closes; "Show one that stays" stays until closed                                                                                                             |        |      |         |                |              |
| Hotkey and Escape    | S2, S4: F8 (Fn+F8 on a Mac) focuses the newest toast's first button, with the focus ring; Escape closes it and puts focus back. Nothing happens with Ctrl, Alt, Shift, or Cmd held                                       |        |      |         |                |              |
| Hover and focus ring | Pointing at a × fills it with the text color and turns the × the toast's color; no fill left after a tap on iOS. Tab or F8 to a ×: a ring around it, on every tone, light and dark                                       |        |      |         |                |              |
| In a dialog          | "dialog" and "native-dialog": the toast is drawn above the dialog and its backdrop, can be pressed and closed there, and stays put when the dialog closes; focus returns to the opener                                   |        |      |         |                |              |
| Touch target         | iOS: each × is easy to hit (24×24) without hitting an action. Others: "n/a"                                                                                                                                              |        |      |         |                |              |
| Right-to-left        | "rtl": the toast at the right edge (`bottom-start` inside a right-to-left block), its icon at its right, the × at its left; icons not mirrored                                                                           |        |      |         |                |              |
| Reduced motion       | With "Reduce motion" on (OS setting), toasts appear and go at once, and the × fill changes at once                                                                                                                       |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. Toast edge, text, and icon in system colors, no shadow; × in the button color, hover in Highlight; focus ring shown. Others: "n/a"                          |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px: toasts span the width, long text wraps, nothing overflows sideways                                                                                         |        |      |         |                |              |
| Focus not obscured   | "phone" (320px or a phone): the toast appears at the top while the focused field is at the bottom (amendment S1); scroll the field up and down: the region returns to the bottom once it would no longer cover the field |        |      |         |                |              |

Versions tested: Chrome \_\_\_, Edge \_\_\_, Firefox \_\_\_, Safari (macOS) \_\_\_, Safari (iOS)
\_\_\_

Defects and workarounds:

- Focus not obscured at 320px (measured above): fixed by amendment S1.
