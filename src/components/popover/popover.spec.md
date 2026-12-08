# `minnow-popover` specification

**Status:** Approved 2026-12-07 (Stage 2), amended 2026-12-07 by Stage 2b (amendment V1, `popover.visual.md`); Stage 3 (scaffold) done 2026-12-07; Stage 4 (semantics) done 2026-12-07; Stage 5 (keyboard and focus) done 2026-12-07, with amendment C1 (`<div role="dialog">`) approved 2026-12-07; Stage 6 (styling) done 2026-12-07; Stage 7 (tests) done 2026-12-07; Stage 8 (docs) done 2026-12-07; Stage 9 (cross-browser and screen readers) in progress: automated pre-pass done 2026-12-07, screen reader matrix and manual browser pass waiting for a tester ("Screen reader results", "Cross-browser results")
**Approval:** Kelsey Jackson, 2026-12-07: decisions A–K and the new tokens (item 12) approved as proposed, one at a time. Recorded on each item under "Open questions for the reviewer".

## Assumptions

- WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3, shadow
  DOM (CLAUDE.md sections 1–3).
- Nothing in this spec was measured in a browser. Engine behavior taken from the HTML Standard,
  MDN, and Minnow's own measured findings (CLAUDE.md section 5, `tooltip.spec.md`,
  `toast.spec.md`, `dialog.spec.md`); everything else is marked **verify** with the stage that
  checks it.
- Builds on Disclosure's open contract (`src/internal/open-contract.ts`) and Tooltip's anchored
  popup (`src/internal/anchored-popup.ts`), as backlog row 33 says.
- Written 2026-12-07.

## Summary

|                 |                                                                                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Element         | `minnow-popover` (no sub-elements)                                                                                                                                                              |
| Class           | `MinnowPopover`                                                                                                                                                                                 |
| APG pattern     | None. Parts follow [Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) (the trigger) and [Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) (the panel, non-modal) |
| Native element  | `[popover]` with `<button popovertarget>`; the gap this fills is below                                                                                                                          |
| Form-associated | No                                                                                                                                                                                              |
| Open contract   | Yes                                                                                                                                                                                             |

**Purpose.** A non-modal panel shown next to the button that opens it, above the page, holding
interactive content (a short form, filters, a colour choice, a set of actions with explanation).
It closes on Escape, a press outside, or focus leaving it, and gives focus back to its trigger.

**Use cases**

- A "Filter" button that opens a few checkboxes and a Done button.
- A "Share" button that opens a link field and a Copy Button.
- A toggletip: an "i" button that opens a short explanation with a link (content a tooltip may
  not hold, since a tooltip can't contain controls).
- Later: Date Picker's calendar (soft dependency, backlog), Command Palette (soft).

**Non-goals**

- A modal panel: use `minnow-dialog` (the page behind it is inert there; not here).
- A description on hover or focus: use `minnow-tooltip`.
- A list of actions or choices: use `minnow-menu-button` or `minnow-select` (they have their own
  roles and arrow keys).
- An edge-anchored panel: Drawer (backlog).
- Opening on hover. Hover is Tooltip's job; a hover-opened panel with controls can't meet 1.4.13
  and 2.1.1 together without the click path anyway.

## Scope gate (CLAUDE.md section 1)

Popover isn't one of the native-element exceptions named in section 1, so this spec must show the
native element doesn't already do the job (decision A).

What a native `<div popover>` with `<button popovertarget>` already does: top layer; light dismiss
and Escape for `popover="auto"`; one `auto` popover at a time (nested ones stay); focus returns to
the invoker when it closes with focus inside; `aria-expanded` and an implicit `aria-details` on the
invoker (Chromium; **verify** Firefox and WebKit in Stage 4); the invoker as the implicit anchor
for CSS anchor positioning; Tab from the invoker moves into the popover (**verify** per engine,
Stage 5); cancelable `beforetoggle` on open only, and an asynchronous `toggle`.

The gap:

1. **Minnow triggers can't invoke it.** `popovertarget` and `commandfor` do nothing on a shadow
   `<button>` (CLAUDE.md section 5, Button row; recorded limit). A page using `minnow-button` has
   no declarative way to open a native popover, and no `aria-expanded` on it.
2. **No placement by default.** A native popover is centred in the viewport by the UA style.
   Anchoring needs author CSS, and `anchor-name` is tree-scoped, so it fails across shadow roots
   (CLAUDE.md section 5, Anchored popups). Minnow's anchored popup solves this with
   `showPopover({ source })`, flipping, and the `self-*` keywords (right-to-left).
3. **The open contract.** Native `beforetoggle` can't cancel a close (light dismiss, Escape), and
   `toggle` is asynchronous. Every other Minnow open-state component fires cancelable before-events
   for both directions and the after-events once rendered (CLAUDE.md section 6).
4. **Naming and role.** A native popover is a generic element; a panel of controls needs a group
   or dialog role and a name for screen reader users to know where they are, which authors
   routinely leave out.
5. **Theming.** Minnow's tokens, parts, forced colors, reduced motion.

If the reviewer rejects this, the alternative is a guide (as Landmarks became) showing a native
popover anchored to a native `<button>`, with no Minnow trigger support.

## APG pattern link

- Pattern: none. APG has no popover or non-modal dialog pattern.
- Parts follow:
  - [Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/): a button with
    `aria-expanded` shows and hides content; Enter and Space toggle.
  - [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): role `dialog`, a
    name, Escape closes, initial focus and focus return. Only the parts that apply to a non-modal
    dialog: no Tab confinement, no inert background.
- Native element: `[popover]` (HTML Standard, Popover API); `<dialog>` for the role.
- Where browsers diverge (from section 5 and the sources above; unmeasured items **verify**):
  - Firefox mirrors a popover that is right-to-left in a left-to-right document (section 5,
    measured for Menubar's submenus).
  - Firefox and Safari ignore `position-visibility: anchors-visible` for an anchor clipped by a
    scroll container; WebKit ignores `position-try-order` (section 5, measured).
  - A popover outside an open modal `<dialog>` is inert in all three engines (section 5, Toast,
    measured).
  - Closing motion: Chromium fades, WebKit fades all but the last popover, Firefox has no
    `display` transition (section 5, Toast, measured).
  - Whether a `<dialog>` element shown with `showPopover()` (not `show()`) is exposed as a dialog
    in every engine: **verify**, Stage 4.

## Deviations

| Deviation                                                              | Reason                                                                                                                                           | Source / evidence                                                  |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| No APG pattern; Disclosure's trigger and Dialog's panel rules combined | APG has no non-modal dialog or popover pattern                                                                                                   | APG patterns index                                                 |
| Non-modal: Tab isn't confined; the page isn't inert                    | That is what makes it a popover and not a Dialog; Dialog's own spec leaves non-modal out for this component                                      | `dialog.spec.md`, Deviations                                       |
| Closes when focus leaves the panel and the trigger (decision F)        | Neither APG pattern has the rule. An open panel left behind after focus moves on would cover what the user is now on (2.4.11 Focus Not Obscured) | WCAG 2.2 SC 2.4.11; Menu Button and Select close on focus loss too |
| Only one popover is open at a time, except nested ones (decision H)    | Two independent panels would overlap; matches native `popover="auto"`                                                                            | HTML Standard, auto popover stack                                  |

## Roles, states, and properties

| Item            | Value(s)                 | Set on                                                                                              | Driven by                                                                                                                                      | APG requirement                     |
| --------------- | ------------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `dialog` role   | —                        | Shadow `<div part="base" role="dialog">` (amendment C1)                                             | Always                                                                                                                                         | Dialog: role `dialog`               |
| Accessible name | Heading text, or `label` | Shadow panel: `aria-labelledby` to the heading slot's wrapper (same shadow root), else `aria-label` | `heading` slot has content; else `label`                                                                                                       | Dialog: named                       |
| `aria-modal`    | not set                  | —                                                                                                   | Non-modal: a `<div role="dialog">` popover is exposed as non-modal (Stage 5, amendment C1; Stage 4 wrote `aria-modal="false"` on a `<dialog>`) | Dialog: `aria-modal` only for modal |
| `aria-expanded` | `true` / `false`         | The trigger's focusable element (decision G)                                                        | `open`                                                                                                                                         | Disclosure: on the button           |
| `aria-controls` | The popover host         | The trigger's focusable element, by element reflection (`ariaControlsElements`), pointing outward   | Trigger resolved                                                                                                                               | Disclosure: optional                |
| Top layer       | shown / hidden           | Shadow `<div role="dialog" popover="manual">`                                                       | `open`                                                                                                                                         | —                                   |

The trigger's states are written only while it is this popover's trigger, and removed only if
Minnow wrote them (Link's `aria-current` rule).

## Keyboard

| Key                                 | Action                                                                                                                                                                                                                     | Provided natively?                     | Test                                                                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Enter / Space (on trigger)          | Activates the trigger: toggles the popover; on open, focus moves in (decision E)                                                                                                                                           | Activation yes (it's a button's click) | Real Enter and Space on a native `<button>` and a `minnow-button` trigger                                                        |
| Escape (focus inside or on trigger) | Closes; focus inside moves to the trigger. Consumed only while open, so a modal dialog around it stays open                                                                                                                | No (manual popover, decision D)        | Real Escape; a popover inside `minnow-dialog` closes alone; a Select inside closes first                                         |
| Tab / Shift + Tab                   | Moves through the panel's controls in DOM order; moving past the last leaves the panel and closes it; Shift + Tab from the first reaches the trigger, which keeps it open (decision F), and moving on from there closes it | Tab order yes; closing no              | Tab out of the last field; Shift + Tab to the trigger; Tab order compared with a plain shadow popover shown with the same source |

No other keys. A Select, Tooltip, or Combobox inside keeps its own Escape (section 5): the first
Escape closes it, the next closes the popover.

## Focus rules

- Focusable element: none of its own; the trigger and the author's content. The panel itself
  takes focus (`tabindex="-1"`) only when nothing inside can (decision E).
- Tab order: Chromium and Firefox put the open panel right after its trigger in the Tab order,
  wherever it is in the DOM (`showPopover({ source })`); WebKit does so for a light-DOM popover but
  keeps DOM order for slotted content (measured 2026-12-07). So the docs still say to place the
  popover right after its trigger; then Tab from the trigger enters the open panel everywhere.
- On user open: the descendant with `autofocus`, else the first focusable descendant, else the
  panel (decision E). Waits for unrendered slotted Minnow components' `updateComplete`
  (section 5, focusing slotted components; the dialog base does the same).
- On `show()` or `open = true` from code: focus doesn't move (decision J).
- On close with focus inside (Escape, the trigger, a press on nothing focusable outside, `hide()`
  from code): focus moves to the trigger. A press on a focusable element outside: that element
  gets focus, as a click would give it. Focus that has already left (decision F): it stays.
- Trigger removed while open: the popover closes; focus inside moves to the body only if no
  trigger exists (documented).
- Indicator: the content's own controls draw their rings; the panel, when it takes focus,
  has a `:focus-visible` ring at 3:1 from the focus ring tokens.

## Flagged risks

| Source (section 5 row or "new")               | Difficulty                                                                                                                                              | Mitigation                                                                                                                                                                              | Status                                                                                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| All                                           | IDREFs can't cross shadow roots                                                                                                                         | `for` is an ID in the popover's own tree (Tooltip's rule); `aria-controls` by element reflection, pointing outward; the name is in the popover's own shadow root                        | Designed                                                                                                                                       |
| All (testing)                                 | Accessibility tree only via Chromium CDP                                                                                                                | CDP for role, name, `expanded`; Firefox and WebKit in Stage 9                                                                                                                           | Known                                                                                                                                          |
| All (slotted content)                         | `slotchange` after first render: a popover inserted and opened at once has no name                                                                      | Read the `heading` slot from light-DOM children in `willUpdate` (dialog base)                                                                                                           | Known pattern                                                                                                                                  |
| All (focusing slotted components)             | A slotted Minnow control not yet rendered can't take focus                                                                                              | Wait for `updateComplete`, try once more unless focus moved (dialog base)                                                                                                               | Known pattern                                                                                                                                  |
| All (scrolling regions)                       | A panel capped in height that scrolls with nothing focusable can't be scrolled by keyboard in Safari                                                    | `src/internal/scroll-region.ts` on the body part                                                                                                                                        | Known pattern                                                                                                                                  |
| Open-state components                         | After-events must follow the render; focus inside on close                                                                                              | `requestOpen()`; detect focus inside in `willUpdate`, focus the trigger in `updated`                                                                                                    | Known pattern                                                                                                                                  |
| Anchored popups                               | Tree-scoped `anchor-name`; Firefox's RTL mirroring; Firefox/Safari `position-visibility`; WebKit `position-try-order`                                   | `showAnchored(popover, source)` with the trigger's focusable element; `self-*` keywords; engine defects asserted in tests so a fix is noticed                                           | Known                                                                                                                                          |
| Button                                        | `popovertarget` does nothing on a shadow `<button>`                                                                                                     | The popover attaches itself to the trigger (`for`), so no invoker attribute is needed                                                                                                   | This component's reason                                                                                                                        |
| Button, Copy Button, Menu Button (activation) | An action run before page listeners can't be cancelled by `preventDefault()` on `click`                                                                 | Toggle through `actAfterClick()` (`src/internal/activation.ts`), from a `click` listener on the trigger                                                                                 | Known pattern                                                                                                                                  |
| Button (WebKit)                               | Safari doesn't focus buttons on click, so "focus inside / focus left" reads differently                                                                 | Decide focus-leave from `focusout` with a `relatedTarget` check, ignoring a press inside the panel or on the trigger; compare with a native button in the same engine                   | **verify**, Stage 5                                                                                                                            |
| Toast                                         | A popover outside an open modal dialog is inert                                                                                                         | Docs: place the popover next to its trigger, inside the same dialog; warn once when the trigger is in a modal dialog the popover isn't in                                               | Designed; **verify** Stage 5                                                                                                                   |
| Select, Tooltip                               | Escape inside a modal dialog; nested Escape consumers                                                                                                   | Document capture `keydown` only while open; stop Escape only if no inner component consumed it (`defaultPrevented`)                                                                     | **verify**, Stage 5                                                                                                                            |
| Description controller                        | The trigger's focusable element is inside Minnow components                                                                                             | Reuse the `[ariaTarget]()` hook to find it (Button, Checkbox, Select already implement it); a native element is its own target                                                          | Designed (decision G)                                                                                                                          |
| Forced colors                                 | WebKit keeps a token-supplied `box-shadow`                                                                                                              | `box-shadow: none` set directly; `CanvasText` border                                                                                                                                    | Known                                                                                                                                          |
| Toast (motion)                                | Closing motion differs per engine                                                                                                                       | Opacity only, from motion tokens; documented as a limit                                                                                                                                 | Known                                                                                                                                          |
| All (inline-size containers)                  | n/a: the panel is in the top layer and sized by tokens                                                                                                  | —                                                                                                                                                                                       | n/a                                                                                                                                            |
| new                                           | A `<dialog>` element shown with `showPopover()` (no `open` attribute from `show()`) may not expose `dialog` (it does, but Chromium reports it as modal) | Measured in Stage 4: Chromium exposes `dialog` with its name, and `modal=true` though nothing is inert (as for `popover="auto"`); `aria-modal="false"` corrects it. Fallback not needed | Superseded in Stage 5 by amendment C1: a `<div role="dialog">`, measured `dialog` and `modal=false` in Chromium; Firefox and WebKit in Stage 9 |
| new                                           | A press outside: Minnow's own popups (Select's list, a Tooltip) are in other shadow roots                                                               | "Inside" is the event's `composedPath()` containing the host or the trigger; nested Minnow popups in the content are light-DOM descendants of the host, so they count                   | Designed; tested Stage 5                                                                                                                       |

## Semantics placement decision

- Branch: **role on a shadow element** (amendment C1, Stage 5; decision C had the native
  `<dialog>`, CLAUDE.md 3.3's first branch). A `<div part="base" role="dialog"
popover="manual">` takes the top layer from `popover`. A shadow `<dialog>` shown with
  `showPopover()` took focus on `show()` from code in all three engines (the dialog focusing
  steps; decision J forbids it) and was exposed as modal in Chromium; the `<div>` does neither
  (measured 2026-12-07). Like the composite branch, the ARIA is on a shadow element, never the
  host.
- Why not the host with `internals.role = 'dialog'`: the name can come from a heading in the
  shadow root's own tree (Dialog's way), and nothing needs to reference the panel by role from
  outside. `aria-controls` points at the host, which contains the dialog.
- Accessible name: the `heading` slot's wrapper (`aria-labelledby`, same shadow root), else the
  `label` attribute (`aria-label`). With neither, warn once per page (Dialog and Card's rule).
- Cross-tree relationships:
  - Popover → trigger: `for` (ID in the popover's tree) or the `trigger` property; resolved on
    connect and when `for` changes.
  - Trigger focusable element → popover host: `aria-expanded` and `ariaControlsElements`, written
    on the element the `[ariaTarget]()` hook returns (inner `<button>` of
    `minnow-button`), or on the author's native element (decision G). Pointing outward, so allowed.
  - Panel → trigger: implicit anchor via `showPopover({ source })`.

## API

### Properties and attributes

| Property    | Attribute   | Type                                                                     | Default     | Reflects           | Observed | Native equivalent                         | Description                                                                                       |
| ----------- | ----------- | ------------------------------------------------------------------------ | ----------- | ------------------ | -------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `open`      | `open`      | `boolean`                                                                | `false`     | Yes                | Yes      | `:popover-open`                           | Whether the panel is shown (open contract)                                                        |
| `htmlFor`   | `for`       | `string`                                                                 | `''`        | No                 | Yes      | `<label for>`, `popovertarget` (reversed) | ID of the trigger, in the popover's tree                                                          |
| `trigger`   | —           | `HTMLElement \| null`                                                    | `null`      | —                  | —        | —                                         | The trigger element; wins over `for`                                                              |
| `label`     | `label`     | `string \| undefined`                                                    | `undefined` | No                 | Yes      | —                                         | The panel's name when it has no heading                                                           |
| `placement` | `placement` | `MinnowPopoverPlacement` (`top \| bottom \| start \| end`, amendment P1) | `bottom`    | Yes (`useDefault`) | Yes      | —                                         | Side of the trigger; flips when there's no room. Unknown values read as the default and warn once |

Same names as Tooltip for `for`, `trigger`, and `placement`. `label` as Dialog.

### Methods

| Method           | Signature                  | Returns   | Fires events? | Description                                                                      |
| ---------------- | -------------------------- | --------- | ------------- | -------------------------------------------------------------------------------- |
| `show()`         | `()`                       | `void`    | No            | Opens anchored to the current trigger; nothing without one                       |
| `hide()`         | `()`                       | `void`    | No            | Closes; focus inside moves to the trigger                                        |
| `toggle(force?)` | `(force?: boolean)`        | `boolean` | No            | Open contract                                                                    |
| `focus()`        | `(options?: FocusOptions)` | `void`    | No            | Focuses the panel's initial target (decision E) while open; nothing while closed |

### Events

Native events from the content (`click`, `input`, `focusin`, …) pass through unchanged.

| Event                 | Type / detail                               | Bubbles | Composed | Cancelable | Fired when                                                    |
| --------------------- | ------------------------------------------- | ------- | -------- | ---------- | ------------------------------------------------------------- |
| `minnow-before-open`  | `CustomEvent<MinnowPopoverOpenEventDetail>` | Yes     | Yes      | Yes        | The user activates the trigger while closed                   |
| `minnow-open`         | same                                        | Yes     | Yes      | No         | After it is shown, anchored, and focus has moved              |
| `minnow-before-close` | same                                        | Yes     | Yes      | Yes        | Trigger, Escape, press outside, or focus leaving (decision F) |
| `minnow-close`        | same                                        | Yes     | Yes      | No         | After it is hidden and focus has moved                        |

```ts
export const POPOVER_CLOSE_CAUSES = ['trigger', 'escape', 'outside', 'focus'] as const;
export type MinnowPopoverCloseCause = (typeof POPOVER_CLOSE_CAUSES)[number];

/** Open-contract detail plus what caused it (decision F). `cause` is `'trigger'` for opening. */
export interface MinnowPopoverOpenEventDetail extends MinnowOpenEventDetail {
  cause: MinnowPopoverCloseCause;
}
```

The event names are already in `HTMLElementEventMap` (Disclosure); export the detail type only.

### Slots

| Slot      | Expected content                           | Fallback | Empty behavior                                                |
| --------- | ------------------------------------------ | -------- | ------------------------------------------------------------- |
| (default) | The panel's content: text, links, controls | —        | An empty panel; warns with the naming warning if also unnamed |
| `heading` | A heading element that names the panel     | —        | `header` part hidden; the name comes from `label`             |

### Parts

| Part     | Element                                | Description                                 |
| -------- | -------------------------------------- | ------------------------------------------- |
| `base`   | `<div role="dialog" popover="manual">` | The panel: surface, border, shadow, sizing  |
| `header` | `<div>`                                | Wraps the heading slot                      |
| `body`   | `<div>`                                | Wraps the default slot; scrolls when capped |

No close button part: a close control is the author's, inside the content (decision K).

### Custom states and host selectors

| Selector                 | When it matches | Use                         |
| ------------------------ | --------------- | --------------------------- |
| `:host([open])`          | Shown           | State styling               |
| `:host([placement='…'])` | Chosen side     | Placement-dependent styling |

`:state(flipped)` was dropped in Stage 6, as this table allowed: no engine-neutral way to
tell that a position-try fallback applied (anchored container queries are Chromium-only), and
nothing needs it, since the panel doesn't move as it fades.

### Tokens

All new component tokens; semantic fallbacks exist in `tokens.css` except where noted.

| Component token                     | Semantic fallback                | Used for                                                           | Forced-colors value |
| ----------------------------------- | -------------------------------- | ------------------------------------------------------------------ | ------------------- |
| `--minnow-popover-bg`               | `--minnow-color-surface-raised`  | Background                                                         | `Canvas`            |
| `--minnow-popover-fg`               | `--minnow-color-text`            | Text                                                               | `CanvasText`        |
| `--minnow-popover-border-width`     | `--minnow-border-width`          | Border                                                             | —                   |
| `--minnow-popover-border-color`     | `--minnow-color-border`          | Border (3:1 against the page)                                      | `CanvasText`        |
| `--minnow-popover-radius`           | `--minnow-radius-popup`          | Corners                                                            | —                   |
| `--minnow-popover-padding`          | `--minnow-space-4`               | Padding of header and body                                         | —                   |
| `--minnow-popover-gap`              | `--minnow-space-2`               | Between header and body                                            | —                   |
| `--minnow-popover-offset`           | `--minnow-space-1`               | Gap from the trigger                                               | —                   |
| `--minnow-popover-max-inline-size`  | `--minnow-popup-max-inline-size` | Width cap (never wider than the viewport minus 16px each side, V1) | —                   |
| `--minnow-popover-max-block-size`   | `--minnow-popup-max-block-size`  | Height cap (body scrolls)                                          | —                   |
| `--minnow-popover-shadow`           | `--minnow-shadow-raised`         | Elevation                                                          | none (set directly) |
| `--minnow-popover-motion-duration`  | `--minnow-motion-duration-short` | Fade in and out                                                    | —                   |
| `--minnow-popover-focus-ring-color` | `--minnow-focus-ring-color`      | Ring on the panel itself                                           | `Highlight`         |

Heading type: the slotted heading is the author's element and keeps the page's styles.

### Form behavior

- Form-associated: no. Controls inside belong to their own form (the popover host is in the light
  DOM, so slotted controls keep their form owner).
- A `<fieldset disabled>` around the trigger disables the trigger, not the popover; nothing to do.

## Lifecycle and reactivity

- Shadow root: open; `delegatesFocus`: no (the target depends on state; `focus()` is overridden,
  as Radio Group).
- Constructor: listeners on the host only (`focusout`).
- `connectedCallback`: resolve the trigger, attach its `click` listener, write its
  `aria-expanded="false"` and `aria-controls`.
- `disconnectedCallback`: close without events; remove the trigger listener and the trigger states
  Minnow wrote; remove the document `keydown` / `pointerdown` listeners (present only while open).
- Reconnection: the connect steps run again (Link's rule: Lit doesn't re-render a reconnected
  element).
- `for` / `trigger` change: release the old trigger (states, listener), attach the new one; if
  open, re-anchor.
- `open` change: in `willUpdate`, note whether focus is inside; in `updated`, show or hide the
  popover, update `aria-expanded`, and move focus.
- Slot changes: heading presence read from light-DOM children in `willUpdate`; `slotchange` only
  requests an update.
- One-at-a-time (decision H): a module-level set of open popovers; opening one closes others that
  don't contain it, firing their close events with `cause: 'outside'` only when the user opened it.

## Theming, right-to-left, and motion

- Theming surface: the tokens above; `::part(base | header | body)`.
- Variants: none.
- Right-to-left: placement uses the `self-*` keywords, so `inline-start` follows the host's
  direction; Firefox's mirroring of an RTL popover in an LTR page asserted in a test (section 5).
- Reduced motion: an opacity fade from `--minnow-popover-motion-duration`; the motion token is
  `0ms` under `prefers-reduced-motion`, so it appears at once.
- Forced colors: `Canvas` / `CanvasText` surface and border, `box-shadow: none` set directly.
- Narrow screens (amendment V1, approved 2026-12-07 by Kelsey Jackson in Stage 2b): the panel's
  width is `min(var(--minnow-popover-max-inline-size), 100vw − 2 × var(--minnow-space-4))`, no new
  token; when centring would put it past the viewport, a `position-try` fallback aligns it to the
  trigger's start, then its end, so it stays 16px inside the screen. Stage 6 tests a trigger at
  each edge of a 320px viewport in Chromium, Firefox, and WebKit. Built (Stage 6) without the
  fallback: all three engines already shift a centred (`anchor-center`) panel back inside the
  viewport, flush with its edge, and insetting the position area's cross axis by
  `--minnow-space-4` keeps it 16px inside (measured; same result as the planned fallback).

## Browser support and progressive enhancement

- Features: Popover API, `showPopover({ source })`, `position-anchor: auto`, `position-area` with
  `self-*`, `position-try-fallbacks`, `position-visibility` (all already in use by Tooltip and
  Select, in the last two versions of every target; `tooltip.spec.md`), element reflection
  (`ariaControlsElements`, measured in all three engines in Tabs).
- Before definition: the content shows inline where the element sits. Docs give the
  `minnow-popover:not(:defined) { display: none }` recipe (Random Content's).
- Without JavaScript: the content is hidden by that recipe and the trigger does nothing. Docs
  point to a native `<div popover>` with `<button popovertarget>` for pages that must work
  without scripts.

## Considered and left out

| Feature                                      | Why not                                                                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Hover or context-menu triggering             | Tooltip owns hover; controls in a hover panel conflict with 1.4.13 and 2.1.1. A context menu is Menu Button's later work                       |
| An arrow pointing at the trigger             | Its position can't follow a flip without JavaScript positioning; the offset and border make the link clear. Could be added later as a part     |
| Start / end alignment (twelve placements)    | The foundation centres on the trigger; Select's `data-align="start"` exists for `block-end` only. Add `align` later if asked                   |
| Pixel `distance` / `skidding` attributes     | Raw values in attributes; the offset is a token                                                                                                |
| A built-in close button                      | Escape, the trigger, and a press outside close it; a close control is content (decision K)                                                     |
| A modal mode                                 | That's Dialog                                                                                                                                  |
| A "manual" mode that ignores outside presses | `minnow-before-close` with `cause` can cancel what an author wants to keep open                                                                |
| Wrapping the trigger in a `trigger` slot     | Puts the trigger inside the panel's host, so its text joins the panel's content and the host can't be moved independently (Tooltip decision B) |

## Open questions for the reviewer

1. **A. Keep as a component.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Recommendation: yes, for the five gaps in "Scope gate", chiefly
   that Minnow triggers can't use `popovertarget`. Alternative: drop it for a guide on native
   popovers with native buttons.
2. **B. Attachment.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Recommendation: the popover names its trigger with `for` / `trigger`
   (Tooltip's approved decision B). Alternative: a `trigger` slot wrapping the button.
3. **C. Panel role.** _Approved: default (Kelsey Jackson, 2026-12-07). **Amendment C1 (Stage 5): *Approved (Kelsey Jackson, 2026-12-07).*** the panel is a `<div role="dialog" popover="manual">`, the fallback this spec listed under Flagged risks, because a `<dialog>` shown with `showPopover()` takes focus on `show()` (breaking decision J) and is exposed as modal in Chromium (Stage 5 results)._ Recommendation: a shadow `<dialog popover="manual">` (non-modal dialog role,
   named by heading or `label`). Alternative: no role (Disclosure's content), which suits a short
   toggletip but leaves a panel of controls without a boundary for screen readers.
4. **D. Popover mode.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Recommendation: `manual`, with Minnow's Escape, outside press, focus-out,
   and one-at-a-time, so every close is cancelable and fires the contract's events (as Tooltip and
   Select). Alternative: native `auto`, which gives light dismiss for free but can't cancel a
   close and fires `toggle` late.
5. **E. Initial focus on user open.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Recommendation: `autofocus` descendant, else the first
   focusable, else the panel. Alternative: focus stays on the trigger and Tab enters the panel next
   (Disclosure's rule), which is lighter for toggletips but makes the dialog role pointless.
6. **F. Closing on focus leaving, and `cause`.** _Approved: default (Kelsey Jackson, 2026-12-07); Escape and focus closes are cancelable (unlike Tooltip decision G and Select decision O), and the docs say an author who cancels a focus close owns 2.4.11._ Recommendation: close when focus leaves the panel
   and trigger; every close cancelable; detail adds `cause` (`trigger | escape | outside | focus`)
   so authors can keep a panel open for one cause only. Alternative: no focus-out close (native
   behavior), and the plain `{ open }` detail.
7. **G. Trigger ARIA.** _Approved: default (Kelsey Jackson, 2026-12-07), as an exception to leaving the author's markup untouched; an `aria-expanded` the author already wrote is left alone and warned about once; `aria-haspopup` revisited after Stage 9._ Recommendation: `aria-expanded` and `aria-controls` on the trigger's
   focusable element: through the `[ariaTarget]()` hook for Minnow triggers (renamed to a
   neutral internal name, since it now serves two uses), and written onto an author's native
   button, which is an approved exception to leaving the author's markup alone (as Link decision
   B and Table decision C), removed only if Minnow wrote it. No `aria-haspopup`. Alternative: add
   `aria-haspopup="dialog"`, which some screen readers read as "pop-up button" and others as a menu
   (**verify** in Stage 9 before adopting).
8. **H. One at a time.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Recommendation: opening a popover closes other open popovers that don't
   contain it (nested ones stay), as native `auto`. Alternative: independent popovers.
9. **I. Placement.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Recommendation: `placement`, four logical sides, default `block-end` (renamed `top | bottom | start | end`, default `bottom`, by amendment P1), centred,
   flipping. Alternative: add `align="start | end"` now.
10. **J. `show()` and focus.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Recommendation: opening from code doesn't move focus (code may open
    it while the user is elsewhere); `focus()` moves it on request. Alternative: `show()` moves
    focus as a user open does.
11. **K. Close control.** _Approved: default (Kelsey Jackson, 2026-12-07)._ Docs note: `hide()` fires no events (a change from code), so a page reacts to its Done button's own `click`. Recommendation: none built in; docs show a `minnow-button` that calls
    `hide()` inside the content. Alternative: a `close-button` attribute adding a localized
    "Close" button (the `close` term exists).
12. **New tokens.** _Approved: default (Kelsey Jackson, 2026-12-07); border contrast is computed in Stage 2b._ Thirteen component tokens above, all falling back to existing semantic tokens;
    no new semantic or global tokens.

## Spec readiness: 8/10 (approved)

API complete and grounded in existing Minnow decisions, but nothing is measured yet: whether a
`<dialog>` shown as a popover exposes the dialog role, and the per-engine Tab, focus-out, and
Escape behavior, are Stage 4–5 checks that could change decisions C and F.

## Stage 4 results (2026-12-07)

Semantics in place (the panel became a `<div role="dialog">` in Stage 5, amendment C1, which
made `aria-modal="false"` unnecessary): the shadow `<dialog>`'s role and name (the `heading` slot's wrapper, else
`label`, read from the light-DOM children before each render), `aria-modal="false"`, the panel
shown in the top layer while `open` (anchored to the trigger's focusable element), and the
trigger's `aria-expanded` and `aria-controls` (decision G). Toggling from the trigger, focus,
Escape, the press outside, and one-at-a-time come in Stage 5.

- **Hook rename (decision G):** `descriptionTarget` is now `ariaTarget`
  (`src/internal/describedby-controller.ts`), in every component and spec that used it; the full
  suite passes in all three engines (2,641 tests each, 5 skipped in Firefox).
- **Chromium's accessibility tree, via CDP** (`Accessibility.getFullAXTree`; `popover.ts` and
  `button.ts` bundled with esbuild into a Playwright page; generic, ignored, and text nodes
  omitted; script: the session scratchpad, `popover-ax.mjs`):

```text
main                                       (closed)
  button "Filters" [expanded=false controls=1]
  button "Share" [expanded=false controls=1]        (minnow-button: on its inner <button>)
  button "Author-owned" [expanded=true controls=1]  (author's aria-expanded left alone; warned)
main                                       (open, show())
  button "Filters" [expanded=true controls=1]
  dialog "Filter results" [modal=false]             (heading slot)
    heading "Filter results" [level=2]
    link "Reset"
  button "Share" [expanded=true controls=1]
  dialog "Share options" [modal=false]              (label)
    paragraph
  button "Author-owned" [expanded=true controls=1]
  dialog "Third" [modal=false]
    paragraph
```

- **Finding:** without `aria-modal="false"` Chromium reported every shown panel as
  `modal=true`. A native baseline (**measured**): a light-DOM `<dialog popover="manual">` or
  `popover="auto"` is `modal=true` once shown; with `aria-modal="false"`, a `<div role="dialog"
popover>`, or a `<dialog>` opened with `show()`, it is `modal=false`. The page stayed in the
  tree in every case. Added to CLAUDE.md section 5 (Popover row). Whether Firefox and WebKit
  expose it as modal is a Stage 9 check.
- **axe:** no violations in Chromium, Firefox, or WebKit, closed and open, named by a heading and
  by `label`, with a native and a `minnow-button` trigger (**tested**, "passes axe closed and
  open").
- **Tests:** 17, all passing in the three engines: naming (heading, `label`, both, inserted and
  opened in one task, heading added later), the one-per-page name warning, `aria-modal`, the
  trigger's states on a native button and on `minnow-button` (rendered or not yet), an existing
  `aria-expanded` left alone with one warning, other `aria-controls` entries kept, states moved
  when the trigger changes, removed on disconnect (closing without events) and written again on
  reconnect, and staying closed without a trigger.
- **Noticed, not Popover's:** Chromium logs that `position-visibility: anchors-visible` is
  deprecated in favour of `anchor-visible` (shared `anchored-popup.ts`).

## Stage 5 results (2026-12-07)

Keyboard and focus in place: the trigger toggles it through `actAfterClick()` (so
`preventDefault()` on its `click` cancels); Escape inside or on the trigger; focus leaving the
panel and the trigger; a press outside; initial focus (decision E) and return focus; `focus()`
(decision J); one at a time (decision H); closing when the trigger is removed; and the warning for
a trigger inside a modal dialog the popover isn't in. Every close is cancelable and carries
`cause` (decision F), through a new optional `extra` argument on `dispatchOpenEvent()`
(`src/internal/open-contract.ts`). Dialog's `isTabbable()` moved to `src/internal/focusable.ts`,
shared by both.

- **Amendment C1 (approved by Kelsey Jackson, 2026-12-07, "Approve C1"):** a shadow `<dialog popover="manual">` took focus on
  `showPopover()` in Chromium, Firefox, and WebKit (it focused itself, with or without a slotted
  `autofocus` field), so `show()` from code moved focus, which decision J forbids. A shadow
  `<div role="dialog" popover="manual">` left focus on the trigger in all three (**measured**,
  2026-12-07), and Chromium exposes it as `dialog`, `modal=false`, with no `aria-modal` (**measured**,
  CDP). The panel is now that `<div>`. Alternative: keep the `<dialog>` and put focus back after
  each `show()`, which fires `focusout` / `focusin` on the trigger and may announce the panel.
- **Chromium's tree after C1** (CDP, as Stage 4; each popover opened in turn, so one at a time
  closed the others): each `dialog "<name>" [modal=false]` under its trigger, the trigger
  `[expanded=true controls=1]`, the others `[expanded=false]`.
- **Tab order (measured 2026-12-07):** Chromium and Firefox place a popover shown with
  `showPopover({ source })` right after its source in the Tab order, slotted content included, so
  Tab from the last field goes to the element after the trigger and Shift + Tab from the first to
  the trigger. WebKit does so for a light-DOM popover but not for slotted content, which keeps DOM
  order. A test compares Popover with a plain shadow popover in the same engine, so a WebKit fix is
  noticed. With a native button trigger in WebKit, Shift + Tab from the panel can't reach the
  button (Safari's defaults; CLAUDE.md section 5, Button row); the test compares with a native
  `popovertarget` popover there.
- **Focus leaving:** only a `focusout` whose `relatedTarget` is outside both the panel and the
  trigger closes it. A null `relatedTarget` (the window losing focus, a press on something that
  doesn't take focus, Safari's unfocused buttons) is left to the press-outside rule.
- **Press outside:** a capture `pointerdown` on the document while open; "inside" is the event's
  `composedPath()` containing the host or the trigger. Focus then follows the press: a focusable
  element pressed keeps it; otherwise focus returns to the trigger once the press has settled.
- **Escape:** listened for on the host and the trigger (bubbling), consumed only while open and
  only if not already `defaultPrevented`. A Select inside takes the first Escape; a native modal
  `<dialog>` around stays open (both **tested**).
- **Tests:** 41, all passing in the three engines, three runs in a row; one per keyboard row
  (Enter and Space on native and `minnow-button` triggers, Escape inside, on the trigger, while
  closed, cancelled, inside a modal dialog, after a Select; Tab and Shift + Tab), plus initial
  focus (`autofocus`, first field, the panel with a temporary `tabindex`, a `minnow-button`
  inserted in the same task), `minnow-open` after focus moved, return focus, `show()` / `focus()`,
  `hide()` without events, press outside and inside, one at a time with a nested popover, the
  removed trigger, and the modal warning. The full suite passes in all three engines.
- **Not done here:** the Toast row's inertness check was reduced to the warning (tested); the
  docs text for it is Stage 8. Touch (a tap's late `mousedown`) is a Stage 9 check.

## Stage 6 results (2026-12-07)

Styles in `popover.styles.ts`, every value a component token with a semantic fallback; the
panel's layout, offset, size caps, focus rings, fade, and forced colors as `popover.visual.md`
draws them. The scrolling body becomes a Tab stop through `syncScrollStop()`
(`src/internal/scroll-region.ts`), re-checked by a `ResizeObserver` on the body and the slotted
content while open.

- **Measured (Playwright, 320px and 1024px, trigger at each edge and centred):** without the
  amendment V1 inset, all three engines put the panel flush with the viewport's edge (x = 0 and
  x = 320). With `inset-inline: var(--minnow-space-4)` on block placements (`inset-block` on
  inline ones), it is 16 to 304px at 320px in every case, and centred on the trigger where there is
  room. Added to CLAUDE.md section 5 (Popover row).
- **Values (tested):** light `#f3f4f4` / `#18201c`, dark `#1d2120` / `#e9ebeb`; 1px border,
  12px radius, raised shadow; 16px padding, 8px header gap, heading margins removed; 4px from the
  trigger on all four sides and after a flip; width capped at 320px; height capped with the body
  scrolling. Text on panel and border on page computed at 4.5:1 and 3:1 or better in both themes;
  axe passes open in dark, and with a scrolling body.
- **Focus rings (tested in all three engines):** the panel's own, 2px solid, 2px outside, focus
  ring color, when keyboard-opened with nothing focusable inside; the scrolling body's, 2px, inset
  2px. Both matched `:focus-visible` in Chromium, Firefox, and WebKit.
- **Right-to-left:** `inline-end` sits to the trigger's left in a right-to-left document (tested).
- **Reduced motion:** the real token resolves to `0s` (tested). **Forced colors:** no shadow,
  border in the text color (tested; emulation ran in all three engines).
- **Not automated:** 200% zoom (the tokens are rem-based, and 320 CSS px is covered by V1) and a
  real Windows Contrast theme, both Stage 9 checks; the fade's look, closing included (Firefox
  closes at once, CLAUDE.md section 5, Toast row).
- **Dropped:** `:state(flipped)` (Custom states, above).
- **Tests:** 58, all passing in the three engines, three runs in a row; the full suite passes.

## Stage 7 results (2026-12-07)

78 tests (72 cases, two run per placement), all passing in Chromium, Firefox, and WebKit, three
runs in a row; the full suite passes. Stage 7 added the API tests (`open` attribute, `toggle()`,
`show()` without events, `for` / `trigger` resolution in a shadow root and for a trigger parsed
later, `label`, each `placement`, an unknown `placement`), the events' shape, cancelling each close
cause, disabled triggers, a cancelled open leaving others open, axe for every placement, a nested
popover, and the focused panel, and the right-to-left section in a left-to-right page (the Firefox
defect, asserted).

Every row of the spec's tables maps to at least one test (names as in `popover.test.ts`):

| Spec row                                 | Test(s)                                                                                                                                                                |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role: `dialog`                           | "is a non-modal dialog: a <div role="dialog">…"; axe tests                                                                                                             |
| Accessible name                          | "is named by its heading…", "is named by label…", "prefers the heading…", "has its name on the first render…", "updates the name…", "label: changing it renames…"      |
| `aria-modal` not set                     | "is a non-modal dialog…"                                                                                                                                               |
| `aria-expanded` on the trigger           | "writes aria-expanded and aria-controls on a native trigger…", "…on a minnow-button trigger’s inner button", "leaves an aria-expanded the author wrote alone…"         |
| `aria-controls` on the trigger           | the same, and "keeps aria-controls set by others…", "moves its states when the trigger changes", "removes what it wrote when disconnected…"                            |
| Top layer while open                     | "open: the attribute opens it…", "toggle(force?)…", "a popover parsed with open…"                                                                                      |
| Key: Enter / Space on the trigger        | "Enter on a native trigger opens it…", "Space on a minnow-button trigger…", "a disabled trigger doesn’t open it"                                                       |
| Key: Escape                              | "Escape inside closes it…", "Escape on the trigger closes it; Escape while closed is left alone", "Escape inside a modal dialog…", "a Select inside consumes…"         |
| Key: Tab / Shift + Tab                   | "Tab past the last field…", "Shift + Tab from the first field to the trigger…", "Tab order out of a panel placed away from its trigger…"                               |
| Focus: initial (decision E)              | "initial focus: the autofocus element wins…", "initial focus: the panel itself…", "initial focus waits for a minnow-button…", "minnow-open fires after…"               |
| Focus: `show()` / `focus()` (decision J) | "show() leaves focus where it is…"                                                                                                                                     |
| Focus: on close                          | "a click on the open trigger closes it…", "Escape inside…", "hide() with focus inside…", "a press outside closes it…"                                                  |
| Focus: trigger removed                   | "closes when its trigger is removed while open"                                                                                                                        |
| Indicator                                | "the panel’s own ring…", "caps its height; the body scrolls…"                                                                                                          |
| `open`                                   | "open: the attribute opens it…", "stays closed without a trigger"                                                                                                      |
| `for` / `trigger`                        | "for: an ID in the same tree…", "for resolves inside a shadow root…", "a trigger parsed after the popover…"                                                            |
| `label`                                  | "label: changing it renames the panel", "warns once per page when it has no name"                                                                                      |
| `placement`                              | "placement=…: reflects and reaches the panel" (×4), "placement: an unknown value…", "<placement>: 4px from the trigger…" (×4), "flips above…", right-to-left tests     |
| `show()` / `hide()` / `toggle()`         | "show() fires no events", "hide() with focus inside…", "toggle(force?)…"                                                                                               |
| Events (shape)                           | "events: CustomEvents that bubble and are composed…"                                                                                                                   |
| Events: cancel (decision F)              | "preventDefault() on the trigger’s click, or on minnow-before-open…", "a cancelled minnow-before-close keeps it open on Escape", "every close cause can be cancelled…" |
| `cause`                                  | each keyboard and press test records `type:cause`                                                                                                                      |
| One at a time (decision H)               | "one at a time: a user open closes another…", "one at a time: show() closes another silently", "a cancelled open leaves other popovers open…"                          |
| Slots `heading` / default                | naming tests; "padding: 16px around the body alone…"                                                                                                                   |
| Parts `base` / `header` / `body`         | "registers, renders its parts closed…"; styling tests                                                                                                                  |
| Tokens, themes, motion, forced colors    | Stage 6 tests                                                                                                                                                          |
| Amendment V1                             | "amendment V1: at 320px…"                                                                                                                                              |
| Modal-dialog warning (Toast row)         | "warns once when its trigger is in a modal dialog it is not in"                                                                                                        |
| axe, every state                         | "passes axe closed and open…", "passes axe in every placement, nested, with a scrolling body, and with the panel focused", dark theme and scrolling-body tests         |

Form behavior: not form-associated, so no form tests (spec, Form behavior).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-07 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `popover-example.html` in the repository root was generated on 2026-12-07 from the 13 examples
   in `popover.docs.md`, in order, plus a native baseline: a `popover="auto"` panel with
   `role="dialog"` opened by `popovertarget`. Each example has an `<h2>` ("Example: default");
   "Start here" and "End here" fields give Tab fixed ends; a Theme menu at the top switches light
   and dark.
3. Automated pre-pass on that page, 2026-12-07 (script: `prepass.mjs` in the session scratchpad):
   - axe reports nothing in Chromium, Firefox, or WebKit, in light or dark, with everything
     closed, with each of the 15 page popovers open in turn, and with the in-dialog popover open.
   - No console errors in any engine.
   - Chromium's tree (CDP): each open panel is a `dialog` named by its heading or `label`, and
     its trigger is a `button` with `expanded` true. The names are "Filter results", "About
     delivery estimates", "Share this page", "Options", "Above", "Start", "End",
     "Notifications", "Add a note", "Getting started", "Terms of the offer", "Start edge",
     "End edge", "خيارات", and "Compact".
   - Tab from "Start here", everything closed: 18 stops in Chromium and Firefox, every trigger
     plus "Show help and focus it", "Edit profile", and the native baseline's button. WebKit
     makes none, as buttons need Safari's Tab setting.
   - Fixed by the pre-pass: the "toggletip" example wrapped the popover in a `<p>`. The parser
     closed it at the popover's own `<p>`, so the panel was empty and its link was a stray Tab
     stop. The example now uses a `<div>`, and the docs' do / don't list warns about it.
4. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/popover-example.html` (on iOS, the computer's LAN address).

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate; record exactly what is spoken. A
row passes when the name, role, and state are conveyed and each announcement is spoken once. Extra
or wrong includes:

- **"modal"** spoken for the panel, or the rest of the page unreachable while it's open: it is
  non-modal (amendment C1)
- the trigger's state not spoken ("collapsed" / "expanded"), or not updated after it opens or
  closes
- the panel's name not spoken when focus moves in, or spoken twice; the heading read again as
  the first thing after the name is fine, so record it
- after Escape, focus not on the trigger, or the trigger read without its new state
- the panel read in browse mode while it's closed (it should be absent)
- the toggletip's link announced before the button is pressed

### Scenarios (same for every pairing)

| #   | Element (example)                                                       | Must convey                                                                                                                                                                                                                         |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab to "Filters"                                             | "Filters", button, collapsed                                                                                                                                                                                                        |
| S2  | "default": Enter on "Filters"                                           | The dialog "Filter results" (not modal), then "In stock", checkbox, checked, which has focus                                                                                                                                        |
| S3  | "default": Escape                                                       | Panel gone; "Filters", button, collapsed                                                                                                                                                                                            |
| S4  | "default": Space on "Filters"; Tab through to "Done"; Enter             | Each checkbox, then "Done", button; after Enter, back on "Filters", collapsed                                                                                                                                                       |
| S5  | "default": open it; Shift + Tab from "In stock"; then Shift + Tab again | First: "Filters", button, **expanded** (the panel stays open). Second: focus leaves to "Start here" and the panel closes; nothing else is announced                                                                                 |
| S6  | "default": open it; Tab past "Done"                                     | Focus on "What's this?", button, collapsed; "Filters" panel closed (its button reads collapsed when you go back)                                                                                                                    |
| S7  | "toggletip": browse the section closed; then Enter on "What's this?"    | Closed: "Delivery estimate: 2–4 days", "What's this?", button, collapsed; **no** link. Open: dialog "About delivery estimates"; focus on the link "Delivery times by region"                                                        |
| S8  | "share": Enter on "Share"                                               | Dialog "Share this page"; focus on the "Link" text field (read-only, its value read); Tab to "Copy link", button; Enter: the copy status ("Copied") spoken                                                                          |
| S9  | "native-trigger": Tab to "Options"; Enter; Escape                       | A plain `<button>`: "Options", button, collapsed; then dialog "Options", focus on "Compact rows", checkbox, not checked; after Escape, "Options", collapsed                                                                         |
| S10 | "placement": open "Above", "Start", "End" in turn                       | Each: dialog with the button's name; focus on the panel itself (it holds no control), its text read                                                                                                                                 |
| S11 | "events": open "Notifications"; press outside on blank page             | Dialog "Notifications", focus on "Settings" link; after the press, the panel closes, focus goes back to "Notifications", collapsed, and "Closed (cause: outside)" is shown (the `output` may be spoken; record it)                  |
| S12 | "keep-open": open "Add a note"; type; press outside; then Escape        | Focus on "Note", edit text; the press outside leaves it open; Escape closes it and returns to "Add a note", collapsed                                                                                                               |
| S13 | "from-code": activate "Show help and focus it"                          | Dialog "Getting started", focus on the "Read the guide" link. Shift + Tab reaches "Help", button, expanded (Safari may go back to "Show help and focus it" instead, its DOM order; record it)                                       |
| S14 | "long": open "Terms"                                                    | Dialog "Terms of the offer"; focus on the panel (no controls). Tab once: the scrolling body (a focus stop, so the keys scroll it; Chromium, **measured**), read with its text or as a group; reading on reaches all five paragraphs |
| S15 | "in-dialog": "Edit profile"; Tab to "Rules"; Enter; Escape; Escape      | Dialog "Edit profile" (modal); "Rules", button, collapsed; dialog "Name rules" with its text; first Escape closes only "Name rules" (back on "Rules", collapsed); second Escape closes "Edit profile"                               |
| S16 | "narrow": open "Start edge", then "End edge"                            | Each dialog named, its text read; opening "End edge" closes "Start edge"                                                                                                                                                            |
| S17 | "rtl": open "خيارات"                                                    | Dialog "خيارات" (Arabic voice if installed), its text read                                                                                                                                                                          |
| S18 | "theming-tokens": open "Compact"                                        | Dialog "Compact"; nothing read differs from S10                                                                                                                                                                                     |
| S19 | Baseline: Tab to "Native filters"; Enter; Tab; Escape                   | Record exactly what is said. Native doesn't move focus in (Tab enters the panel) and names the panel through `aria-label`. Compare the trigger's state and the dialog's announcement with S1–S3                                     |
| S20 | Elements list / rotor, all closed                                       | Each trigger once as a button; no closed panel's content (links "Delivery times by region", "Settings", "Read the guide") listed                                                                                                    |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. In browse mode, `H` moves to each example's
heading, `Down Arrow` reads on, `B` moves to the next button. `Tab` moves between controls (NVDA
switches to focus mode in the panel's fields); `Enter` or `Space` activates. `Insert` is the NVDA
key.

| #   | Steps                                                                        | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `H` to "Example: default"; `Tab` to "Filters"                                |                     |        |
| S2  | `Enter`                                                                      |                     |        |
| S3  | `Escape`                                                                     |                     |        |
| S4  | `Space`; `Tab` to "Done"; `Enter`                                            |                     |        |
| S5  | `Enter`; `Shift+Tab`; `Shift+Tab`                                            |                     |        |
| S6  | `Tab` to "Filters"; `Enter`; `Tab` past "Done"                               |                     |        |
| S7  | `H` to "Example: toggletip"; `Down Arrow` through; `Tab`; `Enter`            |                     |        |
| S8  | `Tab` to "Share"; `Enter`; `Tab`; `Enter`                                    |                     |        |
| S9  | `Tab` to "Options"; `Enter`; `Escape`                                        |                     |        |
| S10 | `Tab` to "Above", `Enter`, `Escape`; same for "Start" and "End"              |                     |        |
| S11 | `Tab` to "Notifications"; `Enter`; click on blank page; `H` back to "events" |                     |        |
| S12 | `Tab` to "Add a note"; `Enter`; type; click blank page; `Escape`             |                     |        |
| S13 | `Tab` to "Show help and focus it"; `Enter`; then `Shift+Tab`                 |                     |        |
| S14 | `Tab` to "Terms"; `Enter`; `Tab`; `Down Arrow` through (browse mode)         |                     |        |
| S15 | `Tab` to "Edit profile"; `Enter`; `Tab` to "Rules"; `Enter`; `Escape` ×2     |                     |        |
| S16 | `Tab` to "Start edge"; `Enter`; click "End edge"                             |                     |        |
| S17 | `Tab` to "خيارات"; `Enter`                                                   |                     |        |
| S18 | `Tab` to "Compact"; `Enter`                                                  |                     |        |
| S19 | `Tab` to "Native filters"; `Enter`; `Tab`; `Escape`                          |                     |        |
| S20 | Reload; `Insert+F7`: "Buttons", then "Links"                                 |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (Settings, Advanced), as the triggers are buttons (CLAUDE.md
section 5, Button row). `VO` = `Control+Option`; `VO+Space` activates; `VO+Command+H` moves to
the next heading. Check S5 and S6 especially: Safari keeps slotted content in DOM order
(section 5, Popover row), so Tab relies on the popover sitting right after its trigger.

| #   | Steps                                                                      | Actual announcement | Result |
| --- | -------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Command+H` to "Example: default"; `Tab` to "Filters"                   |                     |        |
| S2  | `Return`                                                                   |                     |        |
| S3  | `Escape`                                                                   |                     |        |
| S4  | `Space`; `Tab` to "Done"; `Return`                                         |                     |        |
| S5  | `Return`; `Shift+Tab`; `Shift+Tab`                                         |                     |        |
| S6  | `Tab` to "Filters"; `Return`; `Tab` past "Done"                            |                     |        |
| S7  | `VO+Right Arrow` through "Example: toggletip"; `Tab`; `Return`             |                     |        |
| S8  | `Tab` to "Share"; `Return`; `Tab`; `Return`                                |                     |        |
| S9  | `Tab` to "Options"; `Return`; `Escape`                                     |                     |        |
| S10 | `Tab` to "Above", `Return`, `Escape`; same for "Start" and "End"           |                     |        |
| S11 | `Tab` to "Notifications"; `Return`; click blank page                       |                     |        |
| S12 | `Tab` to "Add a note"; `Return`; type; click blank page; `Escape`          |                     |        |
| S13 | `Tab` to "Show help and focus it"; `Return`; `Shift+Tab`                   |                     |        |
| S14 | `Tab` to "Terms"; `Return`; `Tab`; `VO+Right Arrow` through                |                     |        |
| S15 | `Tab` to "Edit profile"; `Return`; `Tab` to "Rules"; `Return`; `Escape` ×2 |                     |        |
| S16 | `Tab` to "Start edge"; `Return`; click "End edge"                          |                     |        |
| S17 | `Tab` to "خيارات"; `Return`                                                |                     |        |
| S18 | `Tab` to "Compact"; `Return`                                               |                     |        |
| S19 | `Tab` to "Native filters"; `Return`; `Tab`; `Escape`                       |                     |        |
| S20 | Reload; `VO+U`: "Form Controls" (buttons), then "Links"                    |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari.
Swipe right / left moves between items; double-tap activates; the rotor (two-finger twist) offers
Headings, Links, and Form Controls. There is no Tab or Escape: "Tab" rows are swipes, and
Escape is the two-finger scrub (Z shape). Record whether the scrub closes the panel; if it
doesn't, a tap outside does.

| #   | Steps                                                                | Actual announcement | Result |
| --- | -------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Rotor to Headings, "Example: default"; swipe right to "Filters"      |                     |        |
| S2  | Double-tap                                                           |                     |        |
| S3  | Two-finger scrub                                                     |                     |        |
| S4  | Double-tap "Filters"; swipe to "Done"; double-tap                    |                     |        |
| S5  | Double-tap "Filters"; swipe left from "In stock" twice               |                     |        |
| S6  | Double-tap "Filters"; swipe right past "Done"                        |                     |        |
| S7  | Swipe through "Example: toggletip"; double-tap "What's this?"        |                     |        |
| S8  | Double-tap "Share"; swipe; double-tap "Copy link"                    |                     |        |
| S9  | Double-tap "Options"; scrub                                          |                     |        |
| S10 | Double-tap "Above", "Start", "End" in turn                           |                     |        |
| S11 | Double-tap "Notifications"; tap blank page                           |                     |        |
| S12 | Double-tap "Add a note"; type; tap blank page; scrub                 |                     |        |
| S13 | Double-tap "Show help and focus it"                                  |                     |        |
| S14 | Double-tap "Terms"; swipe through                                    |                     |        |
| S15 | Double-tap "Edit profile"; swipe to "Rules"; double-tap; scrub twice |                     |        |
| S16 | Double-tap "Start edge"; then "End edge"                             |                     |        |
| S17 | Double-tap "خيارات"                                                  |                     |        |
| S18 | Double-tap "Compact"                                                 |                     |        |
| S19 | Double-tap "Native filters"; swipe right; scrub                      |                     |        |
| S20 | Reload; rotor to "Links", then "Form Controls"                       |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. Record
each browser's version under the table. -->

| Check              | How to check                                                                                                                                                                                                                                       | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Every example: panel 8px below its button (above, before, or after for "placement"), rounded border, shadow, 16px padding, heading then body; the same light and dark (Theme menu)                                                                 |        |      |         |                |              |
| Fade               | Opening fades in; closing fades out (Firefox: closes at once, documented)                                                                                                                                                                          |        |      |         |                |              |
| Flip               | Scroll so "Filters" is near the bottom of the window, then open: the panel opens above. "Start" near the left edge (or "End" near the right): it opens on the other side                                                                           |        |      |         |                |              |
| Narrow (V1)        | Window at 320 CSS px (or iPhone portrait): "Start edge" and "End edge" panels stay 16px inside the screen, never cut off; the long text wraps                                                                                                      |        |      |         |                |              |
| Long content       | "Terms": the panel stops short of the window's bottom and its body scrolls with the mouse wheel and touch; opened by keyboard, Tab once from the panel puts a ring on the body and the arrow keys scroll it                                        |        |      |         |                |              |
| Focus on open      | Opening by keyboard puts focus on the first control with a ring; opening by mouse puts focus there without a ring (Chrome, Firefox) or as Safari focuses buttons. "placement" and "long" focus the panel itself, with a ring after a keyboard open |        |      |         |                |              |
| Closing            | Escape, pressing the button again, a press on blank page, and Tab past the last control each close it; focus goes as S3–S6 say. "keep-open" ignores the press outside. Pressing another button outside moves focus to that button                  |        |      |         |                |              |
| One at a time      | Open "Filters", then press "Share": "Filters" closes. A popover inside the in-dialog example stays above the dialog, and Escape closes it first                                                                                                    |        |      |         |                |              |
| Tab order          | "Start here" to "End here": every trigger once (Safari: only with "Press Tab to highlight each item" on); open "Filters" and Tab from the button: focus enters the panel, then continues to "What's this?" after "Done"                            |        |      |         |                |              |
| Touch              | iOS: tapping a button opens and closes; tapping outside closes; the panel isn't hidden behind the keyboard when "Add a note"'s field is focused (it may scroll). Others: "n/a"                                                                     |        |      |         |                |              |
| Right-to-left      | "rtl": the panel opens to the left of "خيارات" (after it in reading order). Firefox: on the far side, documented                                                                                                                                   |        |      |         |                |              |
| Reduced motion     | With "Reduce motion" on (OS setting), the panel appears and disappears at once                                                                                                                                                                     |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Panel in the Canvas color with a CanvasText border, no shadow; the focused panel's ring in Highlight; content readable. Others: "n/a"                                                 |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%: panels stay inside the window and their content wraps; "Terms" scrolls inside the panel, and nothing overflows sideways                                                                                                              |        |      |         |                |              |
| Native comparison  | Baseline "Native filters": compare light dismiss, Escape, and fade with the Minnow examples; record differences that aren't in the docs' "Known limits"                                                                                            |        |      |         |                |              |

Versions tested: Chrome \_\_\_, Edge \_\_\_, Firefox \_\_\_, Safari (macOS) \_\_\_, Safari (iOS)
\_\_\_

Defects and workarounds: <list, or "none">

## Stage 8 results (2026-12-07)

- JSDoc complete on `popover.ts`: the `open`, `for`, `label`, and `placement` attributes, the `trigger` property, `show()` / `hide()` / `toggle()` / `focus()`, the four `@fires` with their detail types (`cause` included), the `heading` and default slots, the `base`, `header`, and `body` parts, and 13 `@cssprop`. `custom-elements.json` regenerated (additions only).
- `popover.docs.md` written: usage, when to pick Popover over Tooltip, Dialog, Disclosure, or Menu Button, plain-HTML setup, 13 runnable examples (filter panel, toggletip, share panel, native trigger, placement, events, keep open for one cause, opening from code, long content, inside a dialog, narrow screens, right-to-left, theming with tokens), keyboard table, API, accessibility notes, known limits (WebKit Tab order for slotted content, Firefox right-to-left mirroring, no invoker attributes), and do / don't.
- Docs site: Popover moved from `planned` to `components` (Overlays, after Tooltip) in `site/src/data/components.mjs`; the page builds (`npm run docs:build`) and, in the dev server, all 16 popovers link to their triggers (`aria-expanded="false"`), the filter panel opens with focus on its first checkbox and Escape returns focus to the trigger, and the console shows no errors.
- `popover-example.html` (repository root): the Stage 9 test page built from the docs examples, with a native `popovertarget` baseline.
- `npm run lint`, `npm run typecheck`, `npm test` (three engines), `npm run check:types`, and `npm run check:cdn` pass.

## Amendment P1 (2026-12-07): placement words

Approved by Kelsey Jackson, 2026-12-07, in chat ("apply this placement language to tooltip and
popover"), following drawer.spec.md decision B. `placement` takes `top | bottom | start | end`;
the default is `bottom` (was `block-end`). `start` and `end` are the inline sides and follow the writing
direction; `top` and `bottom` are the block sides. Behavior is unchanged: the public word maps to
the same logical side through `placementSide()` in `src/internal/anchored-popup.ts`, and the
shadow element's `data-placement` keeps the logical side the shared anchored-popup styles read.
The old words are not accepted: the package is unreleased (0.0.0), so there is no release to
carry both names (CLAUDE.md section 6). Popover's tests, docs, and manifest use the new words.
