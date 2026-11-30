# `minnow-alert-dialog` specification

**Status:** Stage 8 done (docs page with seven runnable examples; on the docs site); Stage 9 next
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all eight Reviewer
decisions, A–H, as recommended.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Alert Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/)
  (fetched 2026-11-29; no date on the page). "A modal dialog that interrupts the user's
  workflow to communicate an important message and acquire a response": confirmations and
  error confirmations. The role lets browsers and screen readers treat it specially, for example
  with a system alert sound.
- Example read: [Alert Dialog Example](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/examples/alertdialog/)
  ("Page last updated: 12 August 2025", fetched 2026-11-29). A "Discard" button opens a
  `div role="alertdialog" aria-modal="true"` titled "Confirmation", with the message "Are you
  sure you want to discard all of your notes?" (referenced by `aria-describedby`) and the
  buttons "No" and "Yes". Initial focus goes to "No", the least destructive action. Escape and
  "No" close it.
- Reference: [MDN, alertdialog role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/alertdialog_role)
  (fetched 2026-11-29; last modified 29 September 2026): a mashup of dialog and alert, for
  messages that require a response; should be modal; the message **must** be the description
  (`aria-describedby`); a static message with no controls should be an alert instead.
- Native element: `<dialog>` with `showModal()`, as in Dialog. ARIA in HTML allows
  `role="alertdialog"` on `<dialog>` (**verify** that Chromium exposes it as a modal
  `alertdialog`, Stage 4); MDN doesn't say.
- Builds on: `minnow-dialog` (everything modal: top layer, inertness, Escape, focus on open and
  close, `method="dialog"` forms) and Alert (the backlog's live-region foundation, here through
  the role's own alert behavior).

### What the pattern says

| Topic         | APG and MDN                                                                            |
| ------------- | -------------------------------------------------------------------------------------- |
| Role          | `alertdialog`, on the container with the message and every button; `aria-modal="true"` |
| Name          | `aria-labelledby` a visible title, or `aria-label`                                     |
| Description   | **Required:** `aria-describedby` the element holding the message                       |
| Keyboard      | As a modal dialog: Tab and Shift+Tab stay inside; Escape closes (the example)          |
| Initial focus | A control, usually the least destructive action ("No", "Cancel")                       |
| Content       | Must have controls; a static message is an alert                                       |

## Section 5 rows that apply

| Row                            | What it means here                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Dialog                         | Everything: focus trap and inertness, naming from a slotted heading, initial focus with slotted content |
| Open-state components (Dialog) | Escape's `cancel` isn't cancelable without prior user activation; `minnow-before-close` reports it      |
| Button                         | `method="dialog"` across the shadow boundary; a Minnow submit button gives no `returnValue`             |
| Description controller (all)   | The description is a same-tree reference inside the shadow root, not the controller                     |

## Deviations

| Decision                                                                       | Reason                                                                                                           | Source        |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------------- |
| Native `<dialog role="alertdialog">` instead of a `div`                        | As Dialog: the platform provides the top layer, inertness, Tab confinement, and Escape                           | CLAUDE.md 3.2 |
| Tab doesn't wrap; past either end focus visits the browser's UI                | Inherited from Dialog's approved deviation                                                                       | Dialog        |
| No light dismiss                                                               | Decision C. An alert dialog asks for a response; a stray click on the backdrop isn't one                         | APG           |
| Initial focus defaults to the first footer control, even when the body has one | Decision D. The least destructive action is usually the first button; the body of an alert dialog is the message | APG example   |

## Roles, states, and properties

| Item           | Value(s)                                    | Set on                                                                                 | Driven by            | Requirement   |
| -------------- | ------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------- | ------------- |
| Role           | `alertdialog`, modal                        | Shadow `<dialog part="dialog" role="alertdialog">` (modal from `showModal()`)          | `open`               | APG           |
| Name           | The slotted heading, or `label`             | Shadow `<dialog>`: `aria-labelledby` the heading wrapper, or `aria-label`              | As Dialog decision B | APG           |
| Description    | The message (the default slot)              | Shadow `<dialog>`: `aria-describedby="body"`, the body wrapper in the same shadow root | Always (decision E)  | APG, required |
| Close button   | As Dialog: shown unless `no-close-button`   | Shadow `<button part="close-button">`                                                  | Decision F           | APG note      |
| Modality       | The page outside is inert; Tab stays inside | Native                                                                                 | `showModal()`        | APG           |
| Host semantics | No `role` / `aria-*` attributes on the host | Host                                                                                   | CLAUDE.md 3.3        |               |

## Keyboard

| Key             | Action                                                                                                     | Provided by     |
| --------------- | ---------------------------------------------------------------------------------------------------------- | --------------- |
| Tab / Shift+Tab | Moves through the dialog's controls; never reaches the page behind (Dialog's approved deviation)           | Native modal    |
| Escape          | Closes it, as a user action with an empty `returnValue` (a cancelable `minnow-before-close` where allowed) | Native `cancel` |

## Focus rules

- **On open** (decision D): a slotted `autofocus` element; else the first focusable control in
  the **footer**; else the first in the body; else the close button. Dialog's order puts the
  body first, which would focus a link in the message before Cancel.
- **On close:** the invoker, as Dialog.
- Everything else as Dialog.

## Flagged risks

| Source                | Difficulty                                                                                                 | Mitigation                                                                                                              | Status     |
| --------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------- |
| new                   | `role="alertdialog"` on a native `<dialog>`: do browsers keep it modal and expose the role?                | Stage 4: Chromium's tree via CDP (`alertdialog`, `modal=true`); Firefox and WebKit in Stage 9                           | **verify** |
| new                   | The description from a slotted message: does `aria-describedby` to a shadow wrapper read the slotted text? | Stage 4 via CDP (Dialog's heading naming works the same way); Stage 9 for announcements                                 | **verify** |
| Dialog (code sharing) | A subclass would inherit `light-dismiss`, which an alert dialog must not have                              | Decision A: move Dialog's behavior into an internal base class; both elements extend it. Dialog's tests must stay green | Designed   |
| Dialog                | Everything Dialog measured (Escape cancelability, `method="dialog"`, removal, stacking)                    | Inherited; the alert dialog's tests repeat the key cases                                                                | Inherited  |

## Semantics placement decision

- **Branch A:** the native `<dialog>` in the shadow root, with `role="alertdialog"`, opened
  with `showModal()`.
- **Name and description:** same-tree IDs in the shadow root: `aria-labelledby="heading"` (or
  `aria-label`), and `aria-describedby="body"` pointing at the wrapper of the default slot.

## API

`minnow-alert-dialog` has Dialog's API without `light-dismiss`:

| Property        | Attribute         | Type                  | Default     | Reflects | Description                                  |
| --------------- | ----------------- | --------------------- | ----------- | -------- | -------------------------------------------- |
| `open`          | `open`            | `boolean`             | `false`     | Yes      | Opens it modally; no events when set in code |
| `label`         | `label`           | `string \| undefined` | `undefined` | No       | The name when there's no visible heading     |
| `closeLabel`    | `close-label`     | `string`              | `'Close'`   | No       | The close button's name                      |
| `noCloseButton` | `no-close-button` | `boolean`             | `false`     | Yes      | Removes the close button                     |
| `returnValue`   | none              | `string`              | `''`        | n/a      | The value it last closed with                |

Methods: `show()`, `hide()`, `toggle(force?)`, `requestClose(returnValue?)`.

Events: `minnow-before-close` (cancelable where the platform allows) and `minnow-close`, with
`{ open: false, returnValue }`; no open events (Dialog decision G).

Slots: `heading`, the default slot (the message, which becomes the description), and `footer`
(the responses). Parts: as Dialog (`dialog`, `header`, `heading`, `close-button`, `body`,
`footer`).

Tokens: Dialog's `--minnow-dialog-*` tokens (decision G), so both dialogs theme together.

Form behavior: not form-associated; a slotted `<form method="dialog">` closes it, as Dialog.

## Stage 3 results (2026-11-29)

- **Decision A, the shared base:** Dialog's code moved, unchanged in behavior, into
  `src/components/dialog/dialog-base.ts` (`MinnowDialogBase`, `@internal`, not registered, not
  exported from the package). It has four protected hooks: `closedByValue()`, `dialogRole`,
  `describedByBody`, and `initialFocusSlots`. `MinnowDialog` now extends it and adds only
  `light-dismiss` (through `closedByValue()`); `MinnowDialogCloseEventDetail` is re-exported
  from `dialog.ts`. Two small changes in the base: the body wrapper has `id="body"` (for the
  alert dialog's description), and the name warning is once per page **per element type**
  (`minnow-dialog` and `minnow-alert-dialog` each warn once).
- **Proof that Dialog didn't change:** its 57 tests and Menu Button's 67 (which open a dialog
  from an item) pass unchanged, twice, in all three engines; Dialog's manifest entry has the
  same attributes, public members, events, slots, parts, and custom properties as before. The
  new hooks are listed as protected, which the docs generator leaves out.
- **Fixed during the stage:** the first extraction copied Dialog's `@customElement` decorator
  twice, so the element was defined twice and both test files failed to import; removed.
- **`minnow-alert-dialog`:** `src/components/alert-dialog/alert-dialog.ts` extends the base with
  no overrides yet; JSDoc stubs for its slots, parts, events, and tokens. `src/index.ts` exports
  `MinnowAlertDialog`; `package.json` has an `./alert-dialog` export.
- **Tests (2):** registration and defaults, no `lightDismiss` property, nothing on the host; the
  attributes read and reflected, and a `light-dismiss` attribute leaving `closedby` at
  `closerequest`. Pass in Chromium, Firefox, and WebKit; typecheck, lint, and build pass.

## Stage 4 results (2026-11-29)

**Built:** `MinnowAlertDialog` overrides two of the base's hooks: `dialogRole` returns
`alertdialog`, and `describedByBody` is `true`, so the shadow `<dialog>` gets
`role="alertdialog"` and `aria-describedby="body"` (the default slot's wrapper, same tree). Name,
modality, and everything else come from the base, unchanged.

**Chromium's accessibility tree, via CDP** (generic and text nodes omitted), with the page
behind absent from the tree (inert):

```text
alertdialog "Discard notes?" desc="Your notes will be deleted. You can't undo this." modal=true
  heading "Discard notes?"
  paragraph
  button "Cancel"
  button "Discard"
```

- Both **verify** items hold in Chromium: `role="alertdialog"` on a native `<dialog>` is exposed
  as a modal alert dialog, and `aria-describedby` to the shadow body wrapper gives the slotted
  message as the description. Firefox and WebKit are Stage 9.
- In this headless run the dialog itself, not Cancel, had focus, probably because the page
  wasn't focused when `show()` ran from the script. Initial focus is Stage 5, tested with real
  key events.

**Tests (8 new, 10 in the file):** the name warning once per page, separate from
`minnow-dialog`; the role and modality; the name from the heading and the description from the
slotted message (same-tree IDs); `label`; the page behind inert; `minnow-dialog` still has no role
and no description; nothing on the host; axe open with a heading, with `label`, and without a
close button. All pass in Chromium, Firefox, and WebKit.

## Stage 5 results (2026-11-29)

**Built:** `initialFocusSlots` returns `['footer', '']`, so the base's initial-focus search
looks at the responses before the message (decision D). Everything else (Tab, Escape, focus on
close, forms) is the base's, unchanged.

**Measured:** with real focus, Cancel (the first footer control) gets initial focus in
Chromium, Firefox, and WebKit. The focused dialog in the Stage 4 CDP run came from calling
`show()` in a script on an unfocused headless page.

**Keyboard and focus test map (9 new tests, 19 in the file):**

| Row                  | Tests                                                                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial focus (D)    | the first footer control even with a link in the message; `autofocus` wins; no footer control: the message's control; no control: the close button |
| Tab / Shift+Tab      | never reach the page behind (Dialog's approved native behavior)                                                                                    |
| Escape               | closes as a user action with an empty `returnValue`; focus returns to the opener                                                                   |
| No light dismiss (C) | a click on the backdrop never closes it                                                                                                            |
| Close paths          | the close button; a `method="dialog"` form with the submitter's value; `requestClose(value)`, and a cancelled `minnow-before-close`                |
| Focus on close       | returns to the opener (Escape, `requestClose`)                                                                                                     |

All pass twice in Chromium, Firefox, and WebKit.

## Stage 6 results (2026-11-29)

**Styles:** none of its own. The base's `static styles` are Dialog's (decision G), so the alert
dialog looks like `<minnow-dialog>` and every `--minnow-dialog-*` token restyles both. Its JSDoc
lists all 11 Dialog tokens; a sentence placed after the `@csspart` tags first landed in the
`footer` part's description in the manifest, so it moved to the class description.

**Two bugs found in the shared base (and so in Dialog), fixed and tested.** The browser check
inserted an alert dialog and opened it in the same task, as a framework or script often does.
Focus landed on the dialog itself instead of Cancel:

1. **The footer was still `hidden` at the first render.** Whether the `heading` and `footer`
   slots had content was set from `slotchange`, which fires after the first render, so a dialog
   opened right away rendered its footer `hidden` (its controls couldn't take focus) and had no
   `aria-labelledby` yet. Now the base reads the slot content from its light-DOM children in
   `willUpdate`, before every render; `slotchange` just asks for a render.
2. **A footer `<minnow-button>` hadn't rendered its inner button yet.** Focusing it failed. Now,
   when no candidate takes focus and some candidate is a Lit element that hasn't rendered,
   `focusInitial()` waits for those to render and tries once more, unless focus has moved on from
   the dialog itself in the meantime.

Regression tests: inserted and opened in the same task, `minnow-alert-dialog` and
`minnow-dialog` each focus the footer control and are named by the heading; a footer
`minnow-button` that hasn't rendered yet still takes focus. Each failed in all three engines
before its fix. Dialog's 57 and Menu Button's 67 tests still pass.

**Checked in the browser pane:** the alert dialog matches a dialog's look; opened in the same
task as it was inserted, with Minnow buttons, Cancel has focus and its ring.

**Styling tests (6):** the same box, colors, radius, width, and shadow as `minnow-dialog`; a
`--minnow-dialog-*` token restyles it; 4.5:1 text in light and dark; RTL puts the close button at
the inline end; forced colors give a `CanvasText` border and no shadow; no motion. With the 3
regression tests, 28 in the file, all passing in Chromium, Firefox, and WebKit; the full suite is
860 in each engine.

## Stage 7 results (2026-11-29)

**Gaps found by mapping the spec to the tests, now covered (7 tests, 35 in the file):**

- `toggle()` / `toggle(force)` open and close silently; `requestClose()` while closed does
  nothing.
- No open events; close events bubble and are composed, and only the before-event is
  cancelable.
- The message changing while open keeps the description; a heading added later names it.
- Removed while open, it closes without events (`open` stays true); added back, it opens
  modally again.
- Inside another component's shadow root: initial focus on Cancel, and focus returns to an
  opener in that root.
- Stacked on a `minnow-dialog`: Escape closes only the alert dialog, and focus returns to the
  dialog's Delete button.
- axe in the dark theme, RTL, with a `method="dialog"` form, and with a long message.

No defects found.

**Test map:**

| Spec row                       | Tests                                                                                                          |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Role (`alertdialog`), modality | is a native dialog with role alertdialog, shown modally; keeps the page behind inert                           |
| Name                           | named by its heading; `label`; a heading added later; the name warning; inserted and opened in one task        |
| Description                    | described by its message, same tree; the message changing while open                                           |
| Close button                   | the close button closes it; no close button (axe); focus falls back to it with no other control                |
| Host semantics                 | puts nothing on the host; `minnow-dialog` keeps no role or description                                         |
| Tab / Shift+Tab                | never reach the page behind                                                                                    |
| Escape                         | closes with an empty `returnValue`; stacked on a dialog                                                        |
| Initial focus (D)              | the four focus cases; the two same-task cases (Stage 6)                                                        |
| No light dismiss (C)           | a click on the backdrop never closes it; the scaffold's `light-dismiss` attribute does nothing                 |
| Properties, methods, events    | defaults and reflection; `toggle()`; `requestClose()` open and closed; cancelling; event flags; no open events |
| Forms                          | a `method="dialog"` form closes it with the submitter's value                                                  |
| Edge cases                     | removal and re-adding; inside a shadow root                                                                    |
| Styling (Stage 6)              | the 6 styling tests                                                                                            |
| axe                            | heading, label, no close button; dark, RTL, form, long message                                                 |

All pass three times in Chromium, Firefox, and WebKit; the full suite is 867 in each engine.

## Stage 8 results (2026-11-29)

- **JSDoc:** checked against the regenerated manifest; every public item is described, with the
  shared ones marked as inherited from `MinnowDialogBase`. The 11 Dialog tokens are listed.
- **`alert-dialog.docs.md`:** usage; Alert Dialog, Dialog, or Alert; seven runnable examples
  (a destructive confirmation, acknowledging an error, confirming by typing in a
  `method="dialog"` form, opening from a menu item, `label` without a heading, RTL, theming with
  Dialog's tokens); the API; accessibility notes; known limits; do and don't.
- **Site:** Alert Dialog joined the Feedback group, with an illustration, and left the planned
  list; the home page says "Fourteen built, eighteen planned". `npm run docs:build` passes.
- **Changeset:** `.changeset/alert-dialog.md` (minor), which also records the two Dialog
  initial-focus fixes from Stage 6.
- **Checked in the browser pane:** the confirmation focuses Cancel and reports "discard",
  returning focus to the opener; the form blocks a wrong name, then closes with "delete"; the menu
  example focuses the dialog's Cancel and returns focus to the menu button; the `label` example
  is named and has the `alertdialog` role. The console's only errors were three stale
  "minnow-dialog already defined" entries from Vite hot reloads during Stage 3 (their module URLs
  carry the old reload timestamps; after a fresh load both elements are registered correctly).

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | APG Alert Dialog and its example, plus MDN's alertdialog role (fetched 2026-11-29); four deviations with reasons and sources                                                                                                                                                                                                                                                                                                                                                                 |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Native `<dialog role="alertdialog">` (branch A; ARIA in HTML allows the role); same-tree `aria-labelledby` / `aria-label` and `aria-describedby`. Nothing on the host. Chromium's tree: a modal alertdialog with the message as its description (Stage 4)                                                                                                                                                                                                                                    |
| Every APG key is implemented and tested                                             | Met         | Tab / Shift+Tab (Dialog's approved native behavior) and Escape, with real key events in three engines (Stage 5)                                                                                                                                                                                                                                                                                                                                                                              |
| Focus is visible, never lost, and restored where required                           | Met         | Dialog's close-button and body rings; footer-first initial focus, including the two same-task cases fixed in Stage 6; focus returns to the opener, inside a shadow root, and to a dialog underneath (Stage 7)                                                                                                                                                                                                                                                                                |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 2 axe tests: heading, label, no close button; dark, RTL, form, long message                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and test page are ready; every result cell is empty                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | No styles of its own (Dialog's, decision G); six parts and 11 tokens documented; forced colors, RTL, and motion tested (Stage 6)                                                                                                                                                                                                                                                                                                                                                             |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not form-associated; a `method="dialog"` form tested (Stage 5). The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                                                                                                                                                                   |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met (fixed) | Every public item described; seven examples cover heading, label, no close button, the close button (RTL), a form, and a menu opener. **Found:** `custom-elements.json` was stale again; regenerated (Correction, 2026-11-29, Breadcrumb Stage 8: this was judged by comparing the file's bytes, and the analyzer's module order turned out to vary between runs, so the file may only have been reordered, not stale. The config now sorts modules by path, so the comparison is reliable.) |
| No breaking change without a changelog entry                                        | Met         | `.changeset/alert-dialog.md` (minor), including the Dialog fixes; Dialog's public API unchanged (Stage 3)                                                                                                                                                                                                                                                                                                                                                                                    |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-29 after the diff was approved: an Alert Dialog row, and three All rows (slotted content read before render, child upgrade order, focusing unrendered slotted components) from Stage 6 and the slotchange audit                                                                                                                                                                                                                                                              |

**Also open:**

- **Stale manifest, twice now** (Alert and Alert Dialog), later found to be at least partly the
  analyzer's varying module order (see the correction above): edits after the last `docs:build` can
  still leave `custom-elements.json` behind. Stage 8 should end with `npm run docs:manifest`; a check in
  `npm run lint` that fails when the manifest is out of date would catch it automatically.
- **Other components read slot content from `slotchange`: audited 2026-11-29.** `slotchange`
  and the render it asks for both run as microtasks, before the first paint, so the dialog bug
  needed code acting inside the first update (its `showModal()` and focus). Each component got a
  test that inserts it and checks its slot-driven state in the first animation frame (before
  paint), or right after insertion for public values:

  | Component                | Affected? | Finding and change                                                                                                                                          |
  | ------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Button                   | No        | Start / end wrappers are right in the first paint                                                                                                           |
  | Card                     | No        | Every filled region is shown in the first paint; the heading warning runs on a timer                                                                        |
  | Copy Button              | No        | Named by its text, not the "Copy" fallback, in the first paint                                                                                              |
  | Alert                    | No        | The heading is shown in the first paint (its content reveal comes later anyway)                                                                             |
  | Select                   | No        | Label and value right in the first paint; `value` right synchronously after insertion                                                                       |
  | Tabs                     | **Yes**   | `selectedIndex` was -1 right after insertion: the parent connects before its tabs upgrade. Fixed with `customElements.upgrade(this)` in `connectedCallback` |
  | Accordion (also checked) | **Yes**   | Same cause: `exclusive` and `heading-level` weren't applied right after insertion. Same fix                                                                 |

  The Tabs and Accordion cause is a second difficulty, related but separate: parents that find
  their children with `instanceof` in `connectedCallback`. Both are in the section 5 diff.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `alert-dialog-example.html` in the repository root was generated on 2026-11-29 from every
   example in `alert-dialog.docs.md`, in order. Each example has an `<h2>` label under the
   page's `<h1>`. A "Start here" field at the top gives Tab a fixed starting point, and "Page link
   after the examples" proves the page behind is unreachable. If the docs examples change,
   regenerate it the same way. The build agent couldn't serve this page (local servers are
   blocked for it), so open it once and check that each dialog opens; the same examples were
   checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/alert-dialog-example.html`.
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Record what is actually spoken,
including whether it says "alert dialog" (or "alert") and whether a sound plays. A row passes
when every item in "Must convey" is announced and nothing extra or wrong is. Extra or wrong
includes:

- announced as a plain "dialog" with no alert quality, where the screen reader distinguishes them
- the message not read on open (only the title)
- the page behind (example labels, other buttons, the page link) read or reached while open
- the footer announced as a landmark
- focus left on the page body after closing

### Scenarios (same for every pairing)

| #   | Element (example)                                                           | Must convey                                                                                                                                                    |
| --- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "Discard notes" (confirm): activate it                                      | Alert dialog "Discard notes?"; the message "Your notes will be deleted. You can't undo this." (as its description); then the focused control: button "Cancel"  |
| S2  | Tab through it                                                              | Cancel, Discard, then the browser's own controls, then back; never "Start here", an example label, or the page link                                            |
| S3  | Reading cursor (browse mode / VO keys) through it                           | Heading "Discard notes?", the message, Cancel, Discard. Reading stops at its edges                                                                             |
| S4  | "Discard"                                                                   | Closes; focus on "Discard notes", announced as a button. The status "You chose: discard" is announced if the screen reader speaks status changes (record)      |
| S5  | Reopen; Escape                                                              | Closes; focus on "Discard notes"; status "You chose: cancel"                                                                                                   |
| S6  | "Upload report" (error)                                                     | Alert dialog "Couldn't upload"; the message; focus on "OK". OK closes it and focus returns                                                                     |
| S7  | "Delete project" (form)                                                     | Alert dialog "Delete “Atlas”?"; the message (including "Type Atlas to confirm"); focus on "Cancel". Tab reaches the field "Project name", required if reported |
| S8  | Type a wrong name; "Delete project"                                         | The browser's validation message; the dialog stays open, focus on the field                                                                                    |
| S9  | Menu: "File", then "Delete…"                                                | The menu closes; alert dialog "Delete “Report.pdf”?" with its message; focus on "Cancel". Cancel: focus returns to "File", announced as a menu button          |
| S10 | "Leave page" (label)                                                        | Alert dialog named "Leave page?" (no heading); the message "You have unsaved changes. Leave anyway?"; focus on "Stay"                                          |
| S11 | Arabic example                                                              | Alert dialog "حذف الملف؟"; the close button "إغلاق" (Arabic voice if installed); focus on "إلغاء"                                                              |
| S12 | Any alert dialog open: try to leave with the screen reader's own navigation | Heading, landmark, and link lists (NVDA `Insert+F7`, VO rotor) show only what is inside it                                                                     |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Click "Start here", then Tab to the example's
button and press `Enter`.

| #   | Steps                                                                                | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `Tab` to "Discard notes"; `Enter`                                                    |                     |        |
| S2  | `Tab` repeatedly until focus is back on Cancel                                       |                     |        |
| S3  | `NVDA+Space` to browse mode; `Ctrl+Home`; `Down Arrow` to the end                    |                     |        |
| S4  | `NVDA+Space` back; `Tab` to "Discard"; `Enter`                                       |                     |        |
| S5  | `Enter` to reopen; `Escape`                                                          |                     |        |
| S6  | `Tab` to "Upload report"; `Enter`; then `Enter` on OK                                |                     |        |
| S7  | `Tab` to "Delete project"; `Enter`; `Tab`                                            |                     |        |
| S8  | Type "Atl"; `Tab` to "Delete project"; `Enter`                                       |                     |        |
| S9  | `Tab` to "File"; `Enter`; `Down Arrow` to "Delete…"; `Enter`; then `Enter` on Cancel |                     |        |
| S10 | `Tab` to "Leave page"; `Enter`                                                       |                     |        |
| S11 | `Tab` to "حذف"; `Enter`; `Tab` through                                               |                     |        |
| S12 | With "Discard notes?" open: `Insert+F7`, each list type                              |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage", or Tab skips every button
(CLAUDE.md section 5, Button row). `VO` = `Control+Option`.

| #   | Steps                                                                                   | Actual announcement | Result |
| --- | --------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `Tab` to "Discard notes"; `Return`                                                      |                     |        |
| S2  | `Tab` repeatedly until focus is back on Cancel                                          |                     |        |
| S3  | `VO+A` (read all) from the alert dialog, or `VO+Right Arrow` through it                 |                     |        |
| S4  | `Tab` to "Discard"; `Return`                                                            |                     |        |
| S5  | `Return` to reopen; `Escape`                                                            |                     |        |
| S6  | `Tab` to "Upload report"; `Return`; then `Return` on OK                                 |                     |        |
| S7  | `Tab` to "Delete project"; `Return`; `Tab`                                              |                     |        |
| S8  | Type "Atl"; `Tab` to "Delete project"; `Return`                                         |                     |        |
| S9  | `Tab` to "File"; `Return`; `Down Arrow` to "Delete…"; `Return`; then `Return` on Cancel |                     |        |
| S10 | `Tab` to "Leave page"; `Return`                                                         |                     |        |
| S11 | `Tab` to "حذف"; `Return`; `Tab` through                                                 |                     |        |
| S12 | With "Discard notes?" open: `VO+U` (rotor), each list                                   |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right to move; double-tap to activate.
There is no Tab or Escape: S2 becomes swiping, and S5 the two-finger scrub.

| #   | Steps                                                                          | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Swipe to "Discard notes"; double-tap                                           |                     |        |
| S2  | Swipe right through it, past its last item                                     |                     |        |
| S3  | Swipe left back to the first item, then right through it all                   |                     |        |
| S4  | Swipe to "Discard"; double-tap                                                 |                     |        |
| S5  | Reopen; two-finger scrub                                                       |                     |        |
| S6  | Swipe to "Upload report"; double-tap; double-tap OK                            |                     |        |
| S7  | Swipe to "Delete project"; double-tap; swipe to the field                      |                     |        |
| S8  | Type "Atl"; swipe to "Delete project"; double-tap                              |                     |        |
| S9  | Swipe to "File"; double-tap; swipe to "Delete…"; double-tap; double-tap Cancel |                     |        |
| S10 | Swipe to "Leave page"; double-tap                                              |                     |        |
| S11 | Swipe to "حذف"; double-tap; swipe through                                      |                     |        |
| S12 | With "Discard notes?" open: rotor (two-finger twist), Headings and Links       |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each alert dialog opens centered over a dimmed page and looks like a Dialog; the theming example is narrower and squarer                                    |        |      |         |                |              |
| Modality           | While open, clicking the page behind does nothing, and clicking the backdrop never closes it                                                                |        |      |         |                |              |
| Keyboard           | Escape closes every alert dialog; Tab cycles through it and the browser's own controls, never the page; Enter on the focused button activates it            |        |      |         |                |              |
| Focus              | Opening focuses the first footer button (Cancel, OK, Stay); closing returns focus to the opener (or the menu button) with a visible ring after keyboard use |        |      |         |                |              |
| Form               | "Delete project" with a wrong name shows the browser's message and stays open; Cancel closes without it                                                     |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. A visible border; buttons and their focus rings visible. Others: record "n/a"                  |        |      |         |                |              |
| RTL                | The Arabic example: the close button on the left; Cancel on the left                                                                                        |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: a margin on each side, the message wraps, the buttons stay reachable, nothing is clipped      |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: nothing changes (it never animates)                                                                                 |        |      |         |                |              |
| Touch              | Tapping a button opens its alert dialog; tapping outside doesn't close it; the on-screen keyboard doesn't push the form example off screen                  |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. One element or an option on Dialog, and how code is shared.**
  - **Recommended:** a separate `<minnow-alert-dialog>`. Dialog's behavior moves into an
    internal base class (`src/components/dialog/dialog-base.ts`, not exported); `minnow-dialog`
    adds `light-dismiss`, and `minnow-alert-dialog` adds the role, the description, and its
    focus order. No change to Dialog's public API; its tests must pass unchanged.
  - Alternative: an `alert` attribute on `minnow-dialog` that switches the role, which keeps one
    element but leaves `light-dismiss` and the focus order to the author.
  - Alternative: subclass `MinnowDialog` directly, which inherits `light-dismiss`.
- **B. Element name.**
  - **Recommended:** `minnow-alert-dialog` (the APG name, hyphenated), in
    `src/components/alert-dialog/`.
- **C. Dismissal.**
  - **Recommended:** Escape and the close button close it (an empty `returnValue`); no light
    dismiss.
  - Alternative: no Escape either (`closedby="none"`), which the APG example doesn't do and
    which traps keyboard users without a Cancel button.
- **D. Initial focus.**
  - **Recommended:** `autofocus`, else the first footer control, else the first body control,
    else the close button. The docs tell authors to put the least destructive action first.
  - Alternative: Dialog's order (body first).
- **E. Description.**
  - **Recommended:** always describe the dialog by its message (the default slot), as the APG
    requires.
  - Alternative: a `message` slot separate from other body content, described alone.
- **F. Close button.**
  - **Recommended:** as Dialog: shown by default, removable with `no-close-button` (boolean
    attributes default to false, CLAUDE.md section 6). The docs show alert dialogs with a Cancel
    button and usually `no-close-button`.
  - Alternative: hidden by default, which would need a positive `close-button` attribute and
    differ from Dialog.
- **G. Tokens.**
  - **Recommended:** reuse Dialog's tokens; no `--minnow-alert-dialog-*` tokens.
  - Alternative: separate component tokens.
- **H. Variant.**
  - **Recommended:** none in this version; no tone or icon. A destructive action is shown by the
    words on its button.
  - Alternative: Alert's `variant` and icon in the header.
