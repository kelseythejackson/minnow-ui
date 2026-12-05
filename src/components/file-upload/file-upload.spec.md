# `minnow-file-upload` specification

**Status:** Approved 2026-12-05 (Stage 2); visual direction B approved 2026-12-05 (decision K,
`file-upload.visual.md`); Stage 3 (scaffold) done 2026-12-05; Stage 4 (semantics) done
2026-12-05 (see "Stage 4 results"); Stage 5 (keyboard and focus) done 2026-12-05 (see "Stage 5
results"); Stage 6 (styling) done 2026-12-05 (see "Stage 6 results"); Stage 7 (tests) done 2026-12-05 (see
"Stage 7 results"); Stage 8 (documentation) done 2026-12-05 (see "Stage 8 results"); Stage 9
(cross-browser and screen readers): automated pre-pass done 2026-12-05 (see "Stage 9 automated
pre-pass"), test page and scripts written; the manual browser pass and screen reader matrix are
waiting for a person.
**Approval:** Kelsey Jackson, 2026-12-05, in chat: "Approve as drafted" (decisions A–J, each the
recommended option). Decision K (visual direction B and the API changes it brings): Kelsey
Jackson, 2026-12-05, in chat: "Go with B".
**Requested:** 2026-12-05 (`/component-spec-audit file-upload`). Backlog row 45 (CLAUDE.md
section 9): "File choice with drop, list, and validity; a native-element exception (section 1)".
CLAUDE.md section 1 lists File Upload as an exception to "don't re-implement a native element" on
one condition: **this Stage 1 must name the gap it fills over a native `<input type="file">`, or
the component is dropped.** The section "The gap over a native file input" answers that; Stage 2
decides (decision A).

## Assumptions

- WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3 with
  shadow DOM (CLAUDE.md section 2).
- The component **chooses** files and submits them with its form. It does not send them anywhere
  itself: uploading to a server, retries, and per-file progress belong to the page (decision H).
- Items marked **measured** were run on 2026-12-05 with Playwright 1.65 in Chromium, Firefox, and
  WebKit (scripts: the session scratchpad, `file-probe.mjs` and `file-probe2.mjs`). Playwright
  intercepts the file chooser, so whether a picker opens **without** user activation could not be
  measured: those rows are **verify** (Stage 9).
- Read: CLAUDE.md, `docs/backlog.md`, `docs/templates/component.spec.md`, `textarea.spec.md`,
  `progress.spec.md`, `src/internal/form-associated.ts`, `form-control.ts`, `text-field.ts`,
  `localize.ts`, `src/tokens/tokens.css`.

## Summary

|                 |                                                                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Element         | `minnow-file-upload` (no sub-elements)                                                                                        |
| Class           | `MinnowFileUpload`                                                                                                            |
| APG pattern     | None: parts follow [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/), a native list, and Copy Button's status region |
| Native element  | `<input type="file">` (HTML calls it the File Upload state); the gap is below                                                 |
| Form-associated | Yes                                                                                                                           |
| Open contract   | No                                                                                                                            |

**Purpose.** A form field for choosing one or more files: a labelled "Choose files" button, an
area files can be dropped on, the list of chosen files with a way to remove each one, limits on
type, size, and count that are checked as files arrive, and the same label, hint, error, and
validity as every other Minnow field.

**Use cases**

- An attachment field in a support form (several files, each removable before sending).
- A profile photo (one image, `accept="image/*"`, a size limit).
- A document upload step where the page sends each file itself on `change` and shows its own
  progress (`<minnow-progress>`), reading `files`.

**Non-goals**

- Sending files (no `action` URL, no request building, no retry). The page reads `files` or the
  form's `FormData`.
- Image previews, cropping, or editing (decision I).
- Choosing folders (`webkitdirectory`) in this version (Considered and left out).
- A drop target for the whole page.

## APG pattern link

- Pattern: none. The [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) have no file
  input; a native `<input type="file">` is the control.
- What this component follows instead (CLAUDE.md 3.1, as Card and Comparison): the
  [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) pattern for "Choose files" and each
  "Remove" control (native `<button>`s), a native `<ul>` for the chosen files, Copy Button's status
  live-region rule for announcements, and Input's label, hint, and error.
- What it doesn't do: no roving focus in the file list (each remove button is a Tab stop, as a
  list of native buttons is); no keyboard "drop" (the button is the keyboard and single-pointer way
  to add files, WCAG 2.1.1 and 2.5.7).

## What exists (measured, and in Minnow)

- **A native file input already has** the button role (Chromium: `button "Photo"` with
  `value=cat.png` once chosen, named by its `<label>`; **measured**), a picker opened by click,
  `required` (`valueMissing`, with the browser's own message: "Please select a file." in Chromium
  and Firefox, "Select a file" in WebKit; **measured**), `accept`, `multiple`, `capture`,
  `webkitdirectory`, a `files` property settable from a `DataTransfer` (**measured** in all three),
  and form submission.
- **`accept` is a hint, not a check (measured):** a `text/plain` file set on
  `<input required accept="image/png">` leaves it valid in all three engines. The picker's "All
  files" option and drops bypass it too (**verify** for drops; synthetic drops don't run the
  native default action).
- **An empty native file input still submits (measured):** `FormData` holds
  `photo = File(name="", type="application/octet-stream", size=0)` in all three engines. A
  form-associated host whose value is `null` submits nothing (**measured**).
- **A form-associated host can submit several files (measured):** `setFormValue(formData)` with
  two `File`s under one name gives two entries in the form's `FormData` in all three engines; a
  single `File` value gives one.
- **Events (measured):** from a shadow file input, `input` is composed and reaches the document;
  `change` is not composed and stops at the shadow root (as CLAUDE.md section 5 records for
  Checkbox).
- **Opening the picker from a shadow root (measured, with Playwright's interception):** a shadow
  `<button>` whose click calls the hidden input's `click()` opened the chooser, and so did an
  external `<label for>` on a host that forwards host-targeted clicks, in all three engines.
- **Keyboard (measured):** a native file input is one Tab stop in Chromium and Firefox. In WebKit
  (Safari defaults) it is not a Tab stop at all, like a button (CLAUDE.md section 5, Button row).
  Space and Enter opened the chooser in Chromium and WebKit; in headless Firefox neither did
  (**verify** in Stage 9).
- **Drops are testable (measured):** a synthetic `DragEvent` carrying a script-built
  `DataTransfer` (`new DataTransfer()`, `items.add(file)`) reaches `dragover` and `drop` listeners
  inside a shadow root with `types` = `Files` and the file, in all three engines, both from
  `dispatchEvent` and from Playwright's `dispatchEvent('drop', { dataTransfer })`.
- **Platform features (measured):** `showPicker()`, `webkitdirectory`, `::file-selector-button`,
  the `DataTransfer` constructor, and `ElementInternals.states` exist in all three engines;
  `capture` is not a reflected property in desktop engines (it is honoured on mobile, **verify**).
- **In Minnow already:** form association and validity (`FormAssociatedMixin`,
  `FormControlMixin`, with Select's hidden-native-control pattern: `validationTarget()` and
  `validationAnchor()`); the label, hint, error, and user-invalid rules (`TextFieldMixin`); Button's
  styles and activation rule (`button.styles.ts`, `src/internal/activation.ts`); Copy Button's
  status region; the locale registry; Progress for pages that show upload progress.

## The gap over a native file input

| Gap                            | Native                                                                                           | What Minnow adds                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Removing one file              | Impossible: the only way to drop one file is to clear the field and pick again                   | A list of chosen files with a "Remove <name>" button each, and focus kept after removal                                                   |
| Adding more files              | A second pick replaces the first                                                                 | With `multiple`, a second pick or drop adds to the list (duplicates skipped)                                                              |
| A drop area that says so       | Drops onto the small input work in some engines (**verify**); nothing tells people they can drop | A visible drop area with its own text and a drag-over state                                                                               |
| Limits checked as files arrive | `accept` isn't enforced (measured); no size or count limit                                       | `accept`, `max-file-size`, and `max-files` checked on pick and drop; files that fail are not added, and the reason is shown and announced |
| Text in the page's language    | "Choose File" / "No file chosen" come from the browser's language, not the page's                | Locale terms, with per-element overrides                                                                                                  |
| Label, hint, error wired up    | Authors write the label, hint, error, and `aria-describedby` by hand                             | Input's: the same `label`, `hint`, `error`, and user-invalid timing as every Minnow field                                                 |
| A consistent look              | `::file-selector-button` styles the button only; the file name text and layout differ by engine  | Button's look for the trigger, tokens for the area and the list                                                                           |
| Announcements                  | A pick or drop changes nothing that a screen reader reads until focus returns to the input       | A polite status: "2 files added", "report.pdf removed", "notes.txt wasn't added: not an accepted file type"                               |

The first four are behaviour a native input can't give at all; that's the case for building it.

## Deviations

| Deviation                                                                                                   | Reason                                                                                                                                                  | Source / evidence                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Not one native file input but a native `<button>`, list, and a hidden native input                          | A visible native input can't remove one file, add to its selection, or show a list (the gap above)                                                      | Measured; decision B                                       |
| The inner input's own `input` event is stopped at the shadow root; the host dispatches `input` and `change` | The host's files are not the inner input's (an added pick keeps the earlier files), so passing the inner event through would report the wrong selection | CLAUDE.md section 6, native-shaped form events; decision F |
| Files outside `accept` are refused                                                                          | Native treats `accept` as a picker hint only (measured). Refusing matches what authors expect from `accept`                                             | Measured; decision E                                       |
| No `aria-required` on the trigger (amended in Stage 4, 2026-12-05)                                          | ARIA doesn't allow it on a `button` (axe `aria-allowed-attr`); a native required file input exposes no required state in Chromium either (measured)     | Stage 4 results                                            |
| No APG pattern                                                                                              | None exists                                                                                                                                             | APG pattern list                                           |

## Roles, states, and properties

| Item                | Value(s)                                                                                        | Set on                                                                               | Driven by                               | Requirement                                                                                                                                                                                                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trigger role        | `button`                                                                                        | Shadow native `<button part="button">`                                               | Always                                  | APG Button                                                                                                                                                                                                                                                                                                 |
| Trigger name        | The field's label, then the button text: "Photo, Choose file"                                   | `aria-labelledby` on the shadow button (label `<span>`, button text)                 | `label` attribute / slot, `button` slot | Native file input names the button by its label (measured)                                                                                                                                                                                                                                                 |
| Trigger description | Hint, then the selection ("No file chosen", "2 files chosen"), then the error, then a tooltip's | `aria-describedby` on the shadow button (same tree), plus the description controller | `hint`, `files`, `error`                | Mirrors native's value text                                                                                                                                                                                                                                                                                |
| Required            | Not exposed: no `aria-required` (amended in Stage 4, 2026-12-05)                                | —                                                                                    | `required`                              | ARIA doesn't allow `aria-required` on a `button` (axe `aria-allowed-attr`), and Chromium exposes no required state on a native `<input type="file" required>` either, only `invalid` from page load (measured via CDP); the error after a submit attempt says a file is needed, and authors mark the label |
| Invalid             | `aria-invalid="true"` once user-invalid                                                         | Shadow button                                                                        | Input's user-invalid rule               | Input's text field                                                                                                                                                                                                                                                                                         |
| Disabled            | `disabled`                                                                                      | Shadow button and every remove button                                                | `disabled` or a disabled `<fieldset>`   | Native                                                                                                                                                                                                                                                                                                     |
| File list           | `list` / `listitem` (native `<ul>` / `<li>`), named "Chosen files" by `aria-label`              | Shadow `<ul part="list">`                                                            | Shown while `files.length > 0`          | Native                                                                                                                                                                                                                                                                                                     |
| Remove control      | `button`, named "Remove report.pdf"                                                             | Shadow `<button part="remove">` per item                                             | One per file                            | APG Button                                                                                                                                                                                                                                                                                                 |
| Status              | `role="status"` (polite, atomic), empty from the first render                                   | Shadow `<div part="status">`, visually hidden                                        | Adds, removals, refusals                | Copy Button's rule                                                                                                                                                                                                                                                                                         |
| Drop area           | No role (presentational container)                                                              | Shadow `<div part="drop-zone">`                                                      | Always rendered                         | Not a widget (decision C)                                                                                                                                                                                                                                                                                  |

Nothing is written as `role` or `aria-*` on the host.

## Keyboard

There's no APG keyboard table; these are the native button keys, all provided by the shadow
`<button>`s. Minnow adds no keys.

| Key                             | Action                                                  | Provided natively?      | Test                                                                                      |
| ------------------------------- | ------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------- |
| Tab / Shift + Tab               | Moves through "Choose files", then each "Remove" button | Yes                     | Tab order with three files; parity with native buttons in WebKit                          |
| Enter / Space on "Choose files" | Opens the picker                                        | Yes (button activation) | The hidden input's `click()` runs once (stubbed in unit tests); picker opening in Stage 9 |
| Enter / Space on "Remove"       | Removes that file and moves focus (Focus rules)         | Yes                     | Removal and the focus target for first, middle, last, only                                |
| Escape in the picker            | Closes the picker; the host dispatches `cancel`         | Yes (OS picker)         | Stage 9 (the picker can't be driven in tests)                                             |

## Focus rules

- Focusable elements: the "Choose files" button (one Tab stop) and each "Remove" button.
  `delegatesFocus: true`; "Choose files" is first in the shadow root's DOM order, so `focus()` and a
  `<label for>` land on it (CLAUDE.md section 5, delegated focus).
- After the picker closes: focus stays on "Choose files" (the platform returns it; **verify** per
  engine in Stage 9).
- After a drop: focus doesn't move (the user's pointer action didn't involve focus).
- After removing a file: the next file's "Remove" button; else the previous one's; else "Choose
  files" (Tag's planned rule; CLAUDE.md 3.5, focus is never lost). Focus is moved in `updated()`
  after the list re-renders.
- A click on the drop area outside the buttons and the list opens the picker and focuses "Choose
  files", as a click on a native `<label>` opens its file input (decision C).
- Disabled while focused: native button behaviour (CLAUDE.md 3.5 exception).
- Indicator: Button's `:focus-visible` ring, 3:1, on every button.

## Flagged risks

| Source (section 5 row or "new")          | Difficulty                                                                                                                                                                                                         | Mitigation                                                                                                                                                                                                                                                                         | Status                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| All (IDREFs)                             | Label, hint, selection text, error, and status must name or describe the shadow button                                                                                                                             | All in the same shadow root (IDs); a tooltip through the description controller with a `[descriptionTarget]()` hook returning the button                                                                                                                                           | Planned                   |
| All (testing)                            | The tree can't be read in Firefox and WebKit; Playwright intercepts the picker                                                                                                                                     | CDP in Chromium for name, role, description; stub the hidden input's `click()` / `showPicker()` in unit tests; drops with synthetic `DragEvent`s (measured to work); picker opening and real OS drags in Stage 9                                                                   | Planned                   |
| All form-associated                      | `formDisabledCallback` arrives before `disabled` reflects                                                                                                                                                          | `FormAssociatedMixin` (computed in `willUpdate`)                                                                                                                                                                                                                                   | Shared code               |
| Select (hidden native control)           | Validity and its localized message need a native control                                                                                                                                                           | Hidden `<input type="file" required? multiple?>` as `validationTarget()`, its `files` set from a `DataTransfer` built from the host's files before each sync (measured settable); `validationAnchor()` returns "Choose files"                                                      | Planned                   |
| Button (activation)                      | `preventDefault()` on `click` must cancel opening the picker; `el.click()` and `<label for>` must act                                                                                                              | `actAfterClick()` from `src/internal/activation.ts` calls the hidden input's `click()`; a capture listener forwards host-targeted clicks to "Choose files" (Checkbox's rule; measured to open the chooser with Playwright)                                                         | Planned                   |
| new: user activation                     | Browsers open a file picker only with transient user activation. `actAfterClick()` runs from a `window` listener in the same task (fine) or, for a stopped click, from a timer (may be past the activation window) | Same task in the normal path; Stage 9 checks the stopped-click path in Safari and Firefox. If refused, the picker doesn't open and nothing else breaks (documented, as Copy Button's late write)                                                                                   | **verify**                |
| Button (Safari Tab order)                | WebKit leaves buttons, and a native file input (measured), out of the Tab order by default                                                                                                                         | Match native; tests compare with a native file input in the same engine; docs note the Safari setting                                                                                                                                                                              | Planned                   |
| Checkbox, Switch (`change` not composed) | Measured again here for the file input                                                                                                                                                                             | Stop the inner `input` at the shadow root; the host dispatches `input` (composed) then `change` (not composed) after each user change                                                                                                                                              | Planned                   |
| All (slotted content)                    | `slotchange` after the first render                                                                                                                                                                                | Read `label`, `hint`, `button`, `drop-text` slot content in `willUpdate` (TextFieldMixin already does for label and hint)                                                                                                                                                          | Shared code               |
| Copy Button (live region)                | A status region must exist before its text changes; a repeated message may not be re-announced                                                                                                                     | Render `role="status"` empty; clear, then set one frame later; a `statusTick` test hook as Combobox                                                                                                                                                                                | Planned                   |
| new: drag-over state                     | `dragenter` / `dragleave` fire for every child crossed, so a naive flag flickers; a drop outside any target makes the browser open the file in the tab                                                             | Count enters and leaves (or check `relatedTarget` containment); `:state(dragover)` only while `types` includes `Files`; `dragover` and `drop` are cancelled on the drop area only (never the page's), including while disabled, so a file dropped on a disabled field isn't opened | Planned                   |
| new: what a drop holds                   | A dropped folder arrives as a `File` with no type that can't be read; text or links arrive with no files                                                                                                           | Ignore drops whose `types` lacks `Files`; refuse entries whose `webkitGetAsEntry()` is a directory (reason `type`)                                                                                                                                                                 | **verify** in each engine |
| new: `accept` matching                   | `accept` mixes extensions (`.pdf`) and MIME types with wildcards (`image/*`); some files have an empty `type`                                                                                                      | Match as HTML describes for the picker: an extension token matches the name case-insensitively, `type/*` the MIME prefix, an exact MIME the type; a file with no type passes only on an extension match                                                                            | Planned (unit tests)      |
| new: an empty submission                 | A native empty file input submits an empty `File` (measured)                                                                                                                                                       | Decision G                                                                                                                                                                                                                                                                         | Open                      |
| All (delegated focus)                    | `delegatesFocus` focuses the first focusable shadow element                                                                                                                                                        | "Choose files" first in DOM order; the list after it                                                                                                                                                                                                                               | Planned                   |
| Forced colors                            | A panel border and a drag-over background must survive                                                                                                                                                             | `CanvasText` dashed border, `Highlight` border while dragging over (a border change, not only a colour fill); `box-shadow: none` set directly                                                                                                                                      | Planned                   |
| new: shared field code                   | `TextFieldMixin` brings `readonly`, `placeholder`, `autocomplete`, and Enter submission, which mean nothing for files (a native file input ignores `readonly`)                                                     | Decision D: extract the label / hint / error / user-invalid part into a `FieldMixin` that `TextFieldMixin` builds on; internal only, no public API change for Input and the rest                                                                                                   | Open                      |
| new: page language for sizes             | Sizes ("2.4 MB") must follow the element's language                                                                                                                                                                | `Intl.NumberFormat(languageOf(this), { style: 'unit', unit: 'megabyte', … })`, decimal units (1 MB = 1,000,000 bytes, as macOS and the SI); documented                                                                                                                             | Planned                   |

## Semantics placement decision

- Branch: native elements in the shadow root (CLAUDE.md 3.3, first branch): a `<button>` for the
  trigger, a `<ul>` of `<li>` each with a `<button>` to remove it, a `role="status"` region, and a
  hidden `<input type="file">` used for its picker and its validity.
- Why: each part has a native element with the right semantics; a visible native file input can't
  do the job (the gap), and a host role (`ElementInternals`) has no role to give: the control is a
  button plus a list, not one widget.
- Accessible name: the trigger's `aria-labelledby` points at the label `<span>` (the `label`
  slot, whose fallback is the `label` attribute) and the button's own text, so it reads "Photo,
  Choose file", as Chromium names a native file input by its label (measured). An external
  `<label for>` focuses and activates it (host forwarding) but does not name it, as Checkbox and
  Select (until Reference Target ships).
- Cross-tree relationships: none inside the component (everything in one shadow root). A
  `<minnow-tooltip>` describes the trigger through the description controller (outward reference,
  allowed).

## API

### Properties and attributes

| Property                                                          | Attribute       | Type                                   | Default     | Reflects | Native equivalent     | Description                                                                                                                        |
| ----------------------------------------------------------------- | --------------- | -------------------------------------- | ----------- | -------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `files`                                                           | —               | `FileList`                             | empty       | n/a      | `input.files`         | The chosen files. Settable with a `FileList` (from a `DataTransfer`); setting it checks nothing and fires nothing, as native       |
| `value`                                                           | —               | `string`                               | `''`        | n/a      | `input.value`         | `C:\fakepath\<first file's name>`, or `''`; setting `''` clears, any other value is ignored (native)                               |
| `accept`                                                          | `accept`        | `string`                               | `''`        | Yes      | `accept`              | File types allowed: extensions and MIME types, comma-separated. Passed to the picker and **checked** on pick and drop (decision E) |
| `multiple`                                                        | `multiple`      | `boolean`                              | `false`     | Yes      | `multiple`            | More than one file; a later pick or drop adds to the list                                                                          |
| `maxFileSize`                                                     | `max-file-size` | `number \| undefined`                  | `undefined` | No       | none                  | Largest file, in bytes; larger files are refused                                                                                   |
| `maxFiles`                                                        | `max-files`     | `number \| undefined`                  | `undefined` | No       | none                  | Most files when `multiple`; files past it are refused. Ignored without `multiple` (the limit is 1)                                 |
| `capture`                                                         | `capture`       | `'user' \| 'environment' \| undefined` | `undefined` | Yes      | `capture`             | On phones, open the camera (front or back) instead of the file picker. Passed to the hidden input                                  |
| `required`                                                        | `required`      | `boolean`                              | `false`     | Yes      | `required`            | At least one file is needed for the form to submit                                                                                 |
| `disabled`                                                        | `disabled`      | `boolean`                              | `false`     | Yes      | `disabled`            | Shared (`FormAssociatedMixin`): no picking, dropping, or removing                                                                  |
| `name`                                                            | `name`          | `string`                               | `''`        | Yes      | `name`                | Shared: the form field name for every file                                                                                         |
| `label`                                                           | `label`         | `string \| undefined`                  | `undefined` | No       | `<label>`             | Shared (section 6, Labels): the visible label; the `label` slot wins                                                               |
| `hideLabel`                                                       | `hide-label`    | `boolean`                              | `false`     | Yes      | none                  | Shared: hides the label; it stays in the name                                                                                      |
| `hint`                                                            | `hint`          | `string \| undefined`                  | `undefined` | No       | none                  | Shared (section 6, Hints): e.g. "PDF or Word, up to 10 MB"; the `hint` slot wins                                                   |
| `error`                                                           | `error`         | `string`                               | `''`        | No       | `setCustomValidity()` | Shared: a custom error shown under the field that blocks submission                                                                |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | —               | read-only                              | —           | n/a      | same                  | Shared (`FormControlMixin`)                                                                                                        |

| `selectionFormatter`, `statusFormatter`, `rejectionFormatter` | — | functions (below) | `undefined` | n/a | none | Override the built-in text (Built-in text table). Signatures set in Stage 5, 2026-12-05: `(count, multiple) => string`; `(status) => string` with `status` one of `{ kind: 'added', count }`, `{ kind: 'removed', name }`, `{ kind: 'duplicate', name }`; `(file, reason, limit) => string`, `limit` as shown ("10 MB", "3", `''` for `type`) |

Number attributes are read with `type: Number`; a negative, zero, or non-numeric `max-file-size`
or `max-files` reads as unset. Reflected properties start `undefined` (CLAUDE.md section 5,
reflected properties).

### Methods

| Method                                                       | Signature                  | Returns | Fires events? | Description                                                                                            |
| ------------------------------------------------------------ | -------------------------- | ------- | ------------- | ------------------------------------------------------------------------------------------------------ |
| `focus()`                                                    | `(options?: FocusOptions)` | `void`  | no            | Focuses "Choose files" (`delegatesFocus`)                                                              |
| `showPicker()`                                               | `() => void`               | `void`  | no            | Opens the picker, as `input.showPicker()`; throws `NotAllowedError` without user activation, as native |
| `checkValidity()`, `reportValidity()`, `setCustomValidity()` | native signatures          |         | `invalid`     | Shared                                                                                                 |

### Events

Native events: the inner input's `input` is stopped at the shadow root (decision F); `click`,
`focus`, `blur`, and `keydown` from the buttons pass through.

| Event           | Type / detail                                    | Bubbles | Composed | Cancelable | Fired when                                                                                       |
| --------------- | ------------------------------------------------ | ------- | -------- | ---------- | ------------------------------------------------------------------------------------------------ |
| `input`         | `Event`                                          | yes     | yes      | no         | After the user adds (pick or drop) or removes files, before `change`                             |
| `change`        | `Event`                                          | yes     | no       | no         | Right after `input`                                                                              |
| `cancel`        | `Event`                                          | yes     | no       | no         | The user closed the picker without choosing (native `cancel` on a file input, re-dispatched)     |
| `minnow-reject` | `CustomEvent<MinnowFileUploadRejectEventDetail>` | yes     | yes      | no         | A pick or drop had files that weren't added; fired after `input` / `change` if others were added |

```ts
export const FILE_REJECT_REASONS = ['type', 'size', 'count'] as const;
export type MinnowFileRejectReason = (typeof FILE_REJECT_REASONS)[number];

export interface MinnowFileUploadRejectEventDetail {
  /** Each file that wasn't added, and why. */
  rejected: Array<{ file: File; reason: MinnowFileRejectReason }>;
}

declare global {
  interface HTMLElementEventMap {
    'minnow-reject': CustomEvent<MinnowFileUploadRejectEventDetail>;
  }
}
```

No event fires for `files` set from code, `form.reset()`, or a duplicate skipped on add (it's not
a refusal; the status says "already chosen", decision E).

### Slots

| Slot        | Expected content                               | Fallback                                                                                                                                                 | Empty behaviour                                                                                                |
| ----------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `label`     | The label, for markup                          | The `label` attribute                                                                                                                                    | No label row (a name is still required; dev warning as Input)                                                  |
| `hint`      | The hint, for markup                           | The `hint` attribute                                                                                                                                     | Hidden                                                                                                         |
| `button`    | The trigger's text (an icon may sit beside it) | Term `chooseFiles(multiple)`: "Choose file" / "Choose files"; without `multiple` and with a file chosen, term `replaceFile`: "Replace file" (decision K) | Fallback shown                                                                                                 |
| `drop-text` | The status line's text while nothing is chosen | Term `dropFiles(multiple)`: "Drop a file here" / "Drop files here" (decision K)                                                                          | Fallback shown. With files chosen the line shows `filesChosen(count)`; while dragging over, `dropToAdd(count)` |

No default slot: there's no primary content beyond these.

### Parts

| Part         | Element                                        | Description                                                                                                                                              |
| ------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base`       | `<div>`                                        | Root: label, hint, drop area, list, error                                                                                                                |
| `label`      | `<span>`                                       | Wraps the `label` slot                                                                                                                                   |
| `hint`       | `<div>`                                        | Wraps the `hint` slot; rendered in the drop zone's header, under the status line (decision K)                                                            |
| `drop-zone`  | `<div>`                                        | The panel: a solid field border around the header (icon, status line, hint, button), the list, and the rejections (decision K)                           |
| `icon`       | `<span aria-hidden>`                           | The upload icon on its tile, at the header's inline start (decision K)                                                                                   |
| `button`     | The trigger's text (an icon may sit beside it) | Term `chooseFiles(multiple)`: "Choose file" / "Choose files"; without `multiple` and with a file chosen, term `replaceFile`: "Replace file" (decision K) | Fallback shown |
| `drop-text`  | `<span>`                                       | The status line: the `drop-text` slot while empty, the chosen count, or the drag-over text (decision K)                                                  |
| `list`       | `<ul>`                                         | The chosen files, inside the drop zone under a divider; absent while empty                                                                               |
| `item`       | `<li>`                                         | One file; rows are separated by dividers, with no background of their own                                                                                |
| `file-type`  | `<span aria-hidden>`                           | The extension as text ("PDF") on a small tile; not read, as the name already ends with it (decision K)                                                   |
| `file-name`  | `<span>`                                       | The file's name (wraps anywhere, long names don't overflow)                                                                                              |
| `file-size`  | `<span>`                                       | The formatted size                                                                                                                                       |
| `remove`     | `<button>`                                     | Removes the file                                                                                                                                         |
| `rejections` | `<ul>`                                         | Files refused by the last pick or drop, with reasons, as rows at the end of the drop zone; cleared on the next change                                    |
| `error`      | `<div>`                                        | Shared error (icon and text)                                                                                                                             |
| `status`     | `<div role="status">`                          | The live region, visually hidden                                                                                                                         |
| `input`      | `<input type="file">`                          | The hidden native input (picker and validity); exposed so tests and authors can see it, never styled visible                                             |

### Custom states and host selectors

| Selector                                | When it matches                            | Use            |
| --------------------------------------- | ------------------------------------------ | -------------- |
| `:host([disabled])`, `:state(disabled)` | Disabled itself or by a fieldset           | Disabled look  |
| `:state(dragover)`                      | Files are being dragged over the drop area | Drag-over look |
| `:state(has-files)`                     | `files.length > 0`                         | Author layout  |
| `:state(user-invalid)`                  | Shared user-invalid rule                   | Error look     |

### Tokens

| Component token                                                                      | Semantic fallback                                     | Used for                                                                                                           | Forced-colors value |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------- |
| `--minnow-file-upload-min-inline-size`                                               | `--minnow-size-file-upload` (20rem, new global token) | Narrowest width when nothing gives it one, capped at the container (added 2026-12-05, Stage 8)                     | —                   |
| `--minnow-file-upload-gap`                                                           | `--minnow-space-2`                                    | Space between label, panel, and error                                                                              | —                   |
| `--minnow-file-upload-zone-bg`                                                       | `--minnow-color-surface`                              | Panel background                                                                                                   | `Canvas`            |
| `--minnow-file-upload-zone-bg-dragover`                                              | `--minnow-color-selected-bg`                          | Panel background while dragging over                                                                               | `Canvas`            |
| `--minnow-file-upload-zone-border-color`                                             | `--minnow-color-border`                               | Panel border (3:1 against the surface)                                                                             | `ButtonText`        |
| `--minnow-file-upload-zone-border-color-hover`                                       | `--minnow-color-action-bg`                            | Panel border under the pointer (as `--minnow-input-border-color-hover`)                                            | `Highlight`         |
| `--minnow-file-upload-zone-border-color-dragover`                                    | `--minnow-color-action-bg`                            | Panel border while dragging over                                                                                   | `Highlight`         |
| `--minnow-file-upload-zone-border-width`                                             | `--minnow-border-width`                               | Border; `--minnow-border-width-strong` while dragging over and when user-invalid, so neither state is colour alone | —                   |
| `--minnow-file-upload-zone-border-style`                                             | `solid` (a keyword, not a raw value)                  | Border style                                                                                                       | —                   |
| `--minnow-file-upload-zone-radius`                                                   | `--minnow-radius-box`                                 | Panel corners                                                                                                      | —                   |
| `--minnow-file-upload-zone-padding-block` / `-inline`                                | `--minnow-space-4` / `--minnow-space-4`               | Header padding (compact: `--minnow-space-2` / `--minnow-space-3`)                                                  | —                   |
| `--minnow-file-upload-icon-bg`                                                       | `--minnow-color-selected-bg`                          | Icon tile (surface while dragging over)                                                                            | `Canvas`            |
| `--minnow-file-upload-icon-color`                                                    | `--minnow-color-selected-fg`                          | Upload icon                                                                                                        | `CanvasText`        |
| `--minnow-file-upload-icon-tile-size`                                                | `--minnow-size-control-min` (40px)                    | Icon tile (compact: `--minnow-size-control-sm`, 32px)                                                              | —                   |
| `--minnow-file-upload-icon-size`                                                     | `--minnow-scale-size-24` (24px)                       | Upload icon (compact: 20px, **verify** a token)                                                                    | —                   |
| `--minnow-file-upload-drop-text-color`                                               | `--minnow-color-text`                                 | Status line                                                                                                        | `CanvasText`        |
| `--minnow-file-upload-drop-text-color-dragover`                                      | `--minnow-color-selected-fg`                          | Status line while dragging over                                                                                    | `CanvasText`        |
| `--minnow-file-upload-item-divider-color`                                            | `--minnow-color-border-subtle`                        | Divider above each row (decorative)                                                                                | `CanvasText`        |
| `--minnow-file-upload-item-padding-block` / `-inline`                                | `--minnow-space-2` / `--minnow-space-4`               | Row padding (compact: `--minnow-space-1` / `--minnow-space-3`)                                                     | —                   |
| `--minnow-file-upload-type-bg`                                                       | `--minnow-color-surface-raised`                       | Extension tile                                                                                                     | `Canvas`            |
| `--minnow-file-upload-type-color`                                                    | `--minnow-color-text-subtle`                          | Extension text (caption role, semibold)                                                                            | `CanvasText`        |
| `--minnow-file-upload-file-size-color`                                               | `--minnow-color-text-subtle`                          | Size text                                                                                                          | `CanvasText`        |
| `--minnow-file-upload-file-size-font-size` (and line height, weight, letter spacing) | `--minnow-type-caption-*`                             | Size text (section 4, secondary text roles)                                                                        | —                   |
| `--minnow-file-upload-hint-font-size` (and line height, weight, letter spacing)      | `--minnow-type-body-sm-*`                             | Hint (section 4, secondary text roles; added in Stage 6)                                                           | —                   |
| `--minnow-file-upload-error-font-size` (and line height, weight, letter spacing)     | `--minnow-type-body-sm-*`                             | Error and rejection rows (added in Stage 6)                                                                        | —                   |
| `--minnow-file-upload-rejection-bg`                                                  | `--minnow-color-danger-bg`                            | Rejection rows                                                                                                     | `Canvas`            |

The trigger is Button's `primary` variant and reads Button's tokens (decision K); the label, hint,
and error read the shared field tokens; the remove button is a 24×24 minimum
(`--minnow-size-control-xs`, 24px). Density (compact) is a set of
these tokens, not an attribute; it never shrinks the button or the remove targets.

### Built-in text

| Term                                            | English                                                                                                  | Used for                                              | Override             |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------- |
| `chooseFiles: (multiple) => string`             | "Choose file" / "Choose files"                                                                           | Trigger text                                          | `button` slot        |
| `dropFiles: (multiple) => string`               | "Drop a file here" / "Drop files here"                                                                   | Status line while empty                               | `drop-text` slot     |
| `dropToAdd: (count?) => string`                 | "Drop to add 3 files" / "Drop to add files" (count unknown)                                              | Status line while dragging over                       | none                 |
| `replaceFile`                                   | "Replace file"                                                                                           | Trigger text without `multiple` once a file is chosen | `button` slot        |
| `noFileChosen: (multiple) => string`            | "No file chosen" / "No files chosen"                                                                     | Selection description                                 | `selectionFormatter` |
| `filesChosen: (count) => string`                | "1 file chosen" / "3 files chosen"                                                                       | Selection description; status line with files chosen  | `selectionFormatter` |
| `chosenFiles`                                   | "Chosen files"                                                                                           | The list's name                                       | none (structural)    |
| `removeFile: (name) => string`                  | "Remove report.pdf"                                                                                      | Remove button names                                   | none                 |
| `filesAdded: (count) => string`                 | "1 file added" / "3 files added"                                                                         | Status                                                | `statusFormatter`    |
| `fileRemoved: (name) => string`                 | "report.pdf removed"                                                                                     | Status                                                | `statusFormatter`    |
| `fileAlreadyChosen: (name) => string`           | "report.pdf is already chosen"                                                                           | Status                                                | `statusFormatter`    |
| `fileRejected: (name, reason, limit) => string` | "notes.txt wasn't added: not an accepted file type" / "…: larger than 10 MB" / "…: no more than 3 files" | Rejections list and status                            | `rejectionFormatter` |

The formatter properties read `undefined` until set; their JSDoc names the term and the English
(CLAUDE.md section 6, Built-in text). Sizes use `Intl.NumberFormat`, not a term.

### Form behavior

- Form-associated: yes (`FormControlMixin`).
- Value submitted: a `FormData` with each file under `name`, in list order. With no files:
  decision G (recommended: one empty `File` named `""`, `application/octet-stream`, as native,
  measured).
- Validity: from the hidden native input (`required` → `valueMissing`, the browser's localized
  message), its `files` set from the host's files before each sync; plus `error` /
  `setCustomValidity()` (`customError`). `validationAnchor()` is "Choose files". Limits never make
  it invalid, because refused files never get in; `files` set from code aren't checked (native).
- User-invalid timing: shared rule, set after the user's first change or a submit attempt.
- `formDisabledCallback`: shared (fieldset state computed in `willUpdate`).
- `formResetCallback`: clears the files and the rejections, fires nothing.
- `formStateRestoreCallback`: no restore. The state passed to `setFormValue()` is `null`, so the
  browser has nothing to restore; native file inputs aren't restored on history navigation either
  (**verify**).
- Implicit submission: none. A file input doesn't block or trigger it, and the field has no text
  entry.

## Lifecycle and reactivity

- Shadow root: open, `delegatesFocus: true` ("Choose files" first in DOM order).
- Constructor: `attachInternals()` (mixin), host `click` capture listener for forwarding; nothing
  read.
- `connectedCallback`: nothing beyond the mixins. Drag listeners live on the shadow drop area, so
  there are no `window` or `document` listeners to release except `actAfterClick()`'s one-time
  listener (shared code releases it).
- `disconnectedCallback`: reset the drag-over counter and state; cancel the status frame.
- Attribute changes: `multiple` turning off with several files keeps them (as native keeps
  `files`) but the next add replaces; `accept`, `max-*` changes don't re-check chosen files
  (decision E). Derived state (selection text, `:state(has-files)`) in `willUpdate`.
- Slot changes: label, hint, button, and drop-text content read from light-DOM children in
  `willUpdate`; `slotchange` only requests an update.
- Object URLs: none (no previews), so nothing to revoke.

## Theming, right-to-left, and motion

- Theming: tokens above; Button's tokens and `::part(button)`; `::part(item)`, `::part(remove)`.
  A button-only look is `::part(drop-zone)` with no border and padding, and `::part(icon)` and
  `::part(drop-text)` set to `display: none` (docs recipe; decision C).
- Variants: none (the shared vocabulary's axes don't fit; the field variants
  `outlined | filled | underlined` describe text fields).
- Right-to-left: logical properties; the icon tile sits at the inline start and the button and
  remove buttons at the inline end; neither the upload arrow nor the × mirrors.
- Narrow (container under 30rem): the button wraps under the status line and fills the width;
  long file names wrap (never truncated).
- Touch (`pointer: coarse`): the empty status line reads "No files chosen" (`noFileChosen`)
  instead of the drop text, as files can't be dragged in.
- Reduced motion: the drag-over change is a colour and border change with the field's short
  transition, zeroed by the motion tokens.
- Forced colors: system colors above; the drag-over state changes border width as well as colour.

## Browser support and progressive enhancement

- Platform features: form-associated custom elements, `ElementInternals.states`, the
  `DataTransfer` constructor, settable `input.files`, `showPicker()` (all measured present in the
  three engines); `HTMLInputElement` `cancel` event (**verify** in WebKit).
- Before definition: the host is empty (no light-DOM fallback). The docs show `mn-defined`, and
  recommend a native `<input type="file">` inside a plain form where the page must work without
  JavaScript.
- Without JavaScript: nothing; this is a script-built control. (A light-DOM fallback input slot
  was considered: decision B's alternative.)
- Known engine differences: Safari's Tab order (match native); headless Firefox's Space / Enter on
  a native file input (Stage 9); the picker's own UI and its "All files" option differ by OS and
  are not Minnow's.

## Considered and left out

| Feature                            | Why not                                                                                                                                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uploading (`action`, request hook) | Every page sends files its own way (auth, chunking, signed URLs); a built-in request is the largest API and the most likely to be wrong. The page reads `files` on `change` |
| Per-file status and progress       | Belongs with uploading; the docs show a page-built list with `<minnow-progress>`. A later minor could add a status per file (decision H)                                    |
| Image previews / thumbnails        | Object URLs to create and revoke, large images to decode, and names for each preview; a docs recipe instead (decision I)                                                    |
| Folder choice (`webkitdirectory`)  | Dropped folders need entry traversal (`webkitGetAsEntry`), and the list becomes a tree; its own Stage 1 later                                                               |
| Paste to add files                 | Not native on a file input; a paste listener on a button is unexpected. **verify** demand                                                                                   |
| A whole-page drop target           | Non-goal (page layout); the page can forward drops by setting `files`                                                                                                       |

## Reviewer decisions

Approved as drafted on 2026-12-05: each decision below is decided as its recommendation; the
alternatives are kept for the record.

1. **A. Build it?** Recommendation: build it, for the four things a native input can't do
   (remove one file, add to a selection, a drop area, limits checked on arrival). Alternative: drop
   it and document a native `<input type="file">` styled with `::file-selector-button` and Button's
   tokens.
2. **B. Structure.** Recommendation: a shadow `<button>`, list, and hidden native input (above).
   Alternative: wrap an author's light-DOM `<input type="file">` (Link's and Table's model), which
   works without JavaScript and keeps the native control, but then the selection lives in the
   author's input, which can't hold an appended or reduced selection without rewriting its
   `files` from script.
3. **C. The drop area.** Recommendation: always present around the button, with drop text; a
   click on its empty area opens the picker (as a `<label>`); a button-only look through parts
   (docs recipe). Alternative: a boolean attribute that renders the button alone (a second layout
   to test and document).
4. **D. Shared code.** Recommendation: extract `FieldMixin` (label, hint, error, user-invalid,
   description wiring) from `TextFieldMixin`, which then builds on it; no public change to Input,
   Spinbutton, Combobox, or Textarea. Alternative: use `TextFieldMixin` and accept `readonly`,
   `placeholder`, and `autocomplete` attributes that do nothing (an audit would flag them).
5. **E. Limits.** Recommendation: check `accept`, `max-file-size`, and `max-files` on pick and drop;
   refuse whole files that fail (never add them), list them in `[part=rejections]` until the next
   change, announce them, and fire `minnow-reject`. With `multiple`, a second pick adds; a file with
   the same name, size, and `lastModified` as a chosen one is skipped (announced, not a refusal).
   Without `multiple`, a new pick replaces; dropping several files refuses them all (reason
   `count`). Changing a limit later doesn't re-check chosen files. Alternative: add every file and
   make the field invalid until the user removes the bad ones (more like native validity, but a
   form can't submit while one bad file sits among good ones).
6. **F. Events.** Recommendation: native-shaped `input` / `change` on the host (section 6),
   `cancel` re-dispatched, `minnow-reject` for refusals; the inner input's `input` stopped.
   Alternative: also a `minnow-add` / `minnow-remove` pair with the files in `detail` (the page can
   diff `files` today; add them later if asked, a minor change).
7. **G. Empty submission.** Recommendation: submit one empty `File` as native does (measured in all
   three engines), so a server that expects the field sees it. Alternative: submit nothing (simpler).
8. **H. Uploading and progress.** Recommendation: out of scope; the docs show uploading on
   `change` with `<minnow-progress>`. Alternative: a per-file `status` API now (`setFileStatus(file,
{ progress, error })`), which fixes a model before any page has used the component.
9. **I. Previews.** Recommendation: left out, docs recipe. Alternative: an `image-preview` attribute
   with object URLs managed by the component.
10. **J. Name.** Recommendation: keep `minnow-file-upload`, the backlog's and docs site's name and
    HTML's own name for the state ("File Upload state"), although it doesn't upload. Alternative:
    `minnow-file-input` (closer to what it does), renaming the backlog row and site entry before any
    code exists.

11. **K. Visual direction.** Chosen 2026-12-05: direction B, "panel" (`file-upload.visual.md`,
    Figma "File Upload – spec mockup"), over A, a dashed drop area (Figma "File Upload – spec
    mockup A (not chosen)"). It brings these API changes: the hint renders in the drop zone; the
    drop text becomes an always-shown status line (terms `dropFiles` reworded, `dropToAdd` and
    `replaceFile` new, `filesChosen` reused); new parts `icon` and `file-type`; the list and
    rejections sit inside the drop zone; the trigger is Button's `primary` variant; the token set
    above (solid border, hover border, icon, extension tile, dividers, caption-role sizes). No
    attribute, event, or method changes. Decision C stands: the drop area is still always present.

## Spec readiness: 8/10

Complete and measured where it matters; the open **verify** items (the picker and user activation
in the stopped-click path, folder drops, the `cancel` event in WebKit, history restore) are
Stage 9 checks that don't change the API, and decisions A–J need a reviewer.

## Stage 4 results

Done 2026-12-05. `required`, `label`, `hint`, `hide-label`, and `error`, the user-invalid rule,
the error message, and the description order now live in `FieldMixin` (`src/internal/field.ts`,
decision D), which `TextFieldMixin` builds on; Input, Textarea, Spinbutton, and Combobox (and the
suites around them) passed unchanged in all three engines after the move (671 tests). File Upload
renders the structure in "Semantics placement decision"; picking, dropping, removing, and the status
announcements come in Stage 5.

**Chromium's accessibility tree, via CDP** (`Accessibility.getFullAXTree`; the component bundled
with esbuild into a Playwright page; generic, ignored, and text nodes omitted):

```text
main
  button "Photo Choose file" desc="PNG, up to 5 MB No file chosen" invalid=false   (required)
  status live=polite atomic=true
  button "Attachments Choose files" desc="2 files chosen Add at least one file" invalid=true
  list "Chosen files"
    listitem
      button "Remove report.pdf"
    listitem
      button "Remove photo.png"
  status live=polite atomic=true
  button "Docs Choose files" desc="1 file chosen" disabled=true
  list "Chosen files"
    listitem
      button "Remove notes.txt" disabled=true
  status live=polite atomic=true
  button "Photo Choose file" desc="No file chosen"                                 (hide-label)
  status live=polite atomic=true
```

- The upload icon and the extension tiles aren't in the tree (`aria-hidden`). The drop zone has no
  role.
- The selection text is a `hidden` element read only through the trigger's description (Chromium
  reads a directly referenced hidden element), so browse mode doesn't read it twice.
- **Amended:** no `aria-required`. axe refused it on the button, and a native
  `<label>Photo <input type="file" required></label>` measured in Chromium exposes `button "Photo"
invalid=true` with no required state (and invalid from page load, which Minnow avoids). A needed
  file is announced through the error after a submit attempt; the docs will tell authors to mark
  the label.
- Firefox and WebKit trees are Stage 9 checks (CLAUDE.md section 5, All (testing)); their DOM,
  description elements, and axe results are tested.

**Tests (19 new):** the trigger's name from the label attribute and slot, the button slot, "Choose
files" / "Replace file", hide-label; the description order (hint, selection, error, a tooltip's),
the selection formatter; required and user-invalid after a submit attempt; the list, items, remove
names, extension tiles, and `:state(has-files)`; sizes in the element's language in decimal units;
the status line; the empty status region; the hidden native input's constraints and files; disabled
itself and through a fieldset; nothing on the host; the submitted entries (one empty file, as
native) and form reset; axe in every state.

## Stage 5 results

Done 2026-12-05. Every row of the keyboard table and every focus rule is implemented and tested in
Chromium, Firefox, and WebKit (60 tests in the file; 31 new):

- **"Choose files"** opens the picker through `actAfterClick()`, so `preventDefault()` on `click`
  cancels it; `el.click()` and an external `<label for>` reach it through `forwardHostClick()`;
  Enter and Space are the native button's. A click on the panel's empty area focuses the trigger
  and opens the picker; clicks on buttons, the list, and links or controls in slotted content don't.
  Nothing opens while disabled. `showPicker()` calls the hidden input's.
- **Picking** adds the inner input's files under the limits (decision E): `accept` (matched by the
  exported `acceptsFile()`, unit-tested), `max-file-size`, `max-files` (one without `multiple`).
  Refused files are listed in `[part=rejections]`, announced, and reported by `minnow-reject` after
  `input` and `change`; a file already chosen is skipped and announced, firing nothing. The inner
  input's own `input` and `change` stop at the shadow root, its `cancel` is re-dispatched on the
  host, and its `files` are reset to the host's at the next sync, so a refused pick leaves nothing
  behind. Files set from code and a form reset fire nothing.
- **Removing** fires `input` and `change`, announces "report.pdf removed", and, when focus was on
  that button, focuses the next file's remove button, else the previous one's, else "Choose
  files" (tested for first, middle, last, and only). The list is keyed by file (`repeat`), so the
  removed button leaves the DOM instead of being relabelled. A cancelled click removes nothing.
- **Dropping**: `:state(dragover)` and the "Drop to add 2 files" status line, counted across
  children; drags without `Files` are left to the page; `dragover` and `drop` are cancelled on the
  panel even while disabled; several files without `multiple` are refused (`count`); folders
  (`webkitGetAsEntry().isDirectory`) are refused (`type`); focus doesn't move.
- **Status**: emptied, then set a frame later (Copy Button's rule); a `statusTick` test hook shows it
  at once. Messages from one change are joined with ". ".
- **User-invalid** starts after the user's first change (pick, drop, or removal).
- **Form state**: `setFormValue()` gets no restore state, as the spec says (no history restore);
  the Stage 4 restore callback was removed.

Stage 9 checks: the real picker (opening, Escape and `cancel`, focus returning to the trigger) in
each engine, the stopped-click path's user activation, real OS drags and folder drops, and the
touch status line (Stage 6 renders it).

## Stage 6 results

Done 2026-12-05. `file-upload.styles.ts` draws direction B from the tokens; screenshots of every
state in light, dark, right-to-left, forced colors (emulated), and a 375px page were compared with
the Figma mockup. 19 styling tests (79 in the file) pass in Chromium, Firefox, and WebKit.

- **Layout:** one grid on the panel, with padding and gaps as tracks, so the file rows' dividers
  reach the edges with no margins. Narrow (a container query on the host, under 30rem): the button
  moves under the status line and fills the width. With no hint, the status line centres on the
  icon. Long names wrap (tested at 20rem with a 120-character name).
  Added in Stage 8: a minimum width (`--minnow-file-upload-min-inline-size`, 20rem, never wider
  than the container), because inline-size containment gave the host no width of its own and a
  centred flex column on the docs site drew it 0px wide (tested).
- **States:** hover (action edge, on devices that hover), drag-over (selected fill, a strong action
  edge, selected-fg status text, a surface icon tile), user-invalid (a strong danger edge), and
  disabled (disabled surface, subtle edge, disabled text and Button's disabled look). The strong
  edge is the border plus an outline just inside it, so the content doesn't move (tested).
- **Type:** the label and status line use the label role's weight and line height; the hint, the
  error, and the rejections read body-sm through new component tokens
  (`--minnow-file-upload-hint-*`, `--minnow-file-upload-error-*`, added under CLAUDE.md section 4's
  rule for secondary text); sizes and extension tiles read the caption role; names inherit (never
  below 1rem).
- **Targets:** "Choose files" 40px tall; remove buttons 24×24; rows at least 40px.
- **Focus:** a 2px surface gap, then the focus ring, on "Choose files" and each remove button;
  replaced only on `:focus-visible`.
- **Touch:** the empty status line says "No files chosen" under `pointer: coarse` (CSS; the test
  runner can't emulate a coarse pointer, so this is a Stage 9 check).
- **Lists:** both lists carry `role="list"`, so Safari keeps their semantics without markers
  (utilities.spec.md, reset lists).
- **Forced colors:** system colors through private properties, tiles drawn as outlines, no
  shadows. Playwright's emulation only switches the media query and doesn't force colors (the
  emerald button keeps its fill there), so the real look is a Stage 9 check on Windows.
- **Motion:** border, fill, tile, and button colors ease over the short duration; 0s under reduced
  motion (tested).

Differences from `file-upload.visual.md` (recorded there): the trigger has no shadow (Button became
flat with `--minnow-button-shadow` as a hook); the strong edge is drawn as border plus outline; the
extension tile is a minimum size with inline padding, so it grows for longer extensions (open
item 2); the compact icon stays 24px (open item 1).

## Stage 7 results

Done 2026-12-05. `file-upload.test.ts` has 103 tests, passing in Chromium, Firefox, and WebKit (the
full suite too). Every row of the tables maps to at least one test (the `describe` block in
brackets):

| Item                                                                                                                                                                                          | Tests                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Trigger role and name (label attribute, label slot, button slot, hide-label, "Choose files" / "Replace file")                                                                                 | [semantics], [properties and attributes]                       |
| Trigger description (hint, selection, error, tooltip order; hint slot; selection formatter)                                                                                                   | [semantics], [properties and attributes]                       |
| Required (no `aria-required`; validity), invalid (user-invalid timing, error)                                                                                                                 | [semantics], [picking], [methods], [form contract]             |
| Disabled (itself, fieldset; buttons, picker, drops, validation)                                                                                                                               | [semantics], [keyboard and focus], [dropping], [form contract] |
| File list, remove buttons, status region, drop zone without a role                                                                                                                            | [semantics], [picking]                                         |
| Keyboard: Tab order (native parity in WebKit); Enter and Space on "Choose files"; Enter and Space on remove (first, middle, last, only)                                                       | [keyboard and focus]                                           |
| Keyboard: Escape in the picker                                                                                                                                                                | Stage 9 (the picker can't be driven)                           |
| Focus: `focus()`, `<label for>`, after removal, after a drop, panel click                                                                                                                     | [keyboard and focus], [dropping]                               |
| Properties and attributes: defaults, converters, reflection (and none for the limits), `files`, `value`, limits at their boundary, `max-files` without `multiple`, no re-check after a change | [scaffold], [properties and attributes]                        |
| Methods: `showPicker()` (disabled, enabled), `checkValidity()`, `reportValidity()`, `setCustomValidity()` with `error` winning                                                                | [methods]                                                      |
| Events: `input`, `change`, `cancel`, `minnow-reject` (order, shape, current state, none from code or reset); cancelled and stopped clicks                                                     | [picking], [events], [keyboard and focus]                      |
| Slots: `label`, `hint`, `button`, `drop-text`                                                                                                                                                 | [semantics], [properties and attributes]                       |
| Parts: all 17 rendered                                                                                                                                                                        | [properties and attributes]                                    |
| Custom states: `disabled`, `dragover`, `has-files`, `user-invalid`                                                                                                                            | [semantics], [dropping], [styling]                             |
| Form: entries (named, unnamed, disabled, empty file), reset, `willValidate`, `form`, `labels`                                                                                                 | [form value], [form contract]                                  |
| Lifecycle: reconnecting (no doubled listeners), disconnecting mid-drag                                                                                                                        | [events]                                                       |
| axe: every state, light and dark, both directions, narrow                                                                                                                                     | [axe], [styling]                                               |

Not automatable, left to Stage 9: the real picker and `cancel`, OS drags and folder drops
(`webkitGetAsEntry()` can't be faked), the touch status line (`pointer: coarse`), forced colors on
a real Windows theme, and the Firefox and WebKit accessibility trees.

## Stage 8 results

Done 2026-12-05.

- `file-upload.docs.md`: usage, when to choose a native `<input type="file">` instead, plain-HTML
  setup, and twelve runnable examples (default; limits with a `minnow-reject` log; required in a
  form; error; uploading with `minnow-progress`; image previews from object URLs; own words through
  slots and formatters; disabled; narrow; button only, through parts; right-to-left; theming),
  then accessibility notes, known limits, and do and don't.
- Docs site: File Upload moved from planned to Form controls (`site/src/data/components.mjs`),
  with its illustration redrawn to match the built panel (`site/src/data/illustrations.mjs`).
- JSDoc: every property, attribute, event, slot, part, state, and token appears in the regenerated
  manifest and the page's API section. The `remove` part's text no longer holds `<file name>`,
  which the site's MDX read as a tag.
- `npm run docs:build` passes. In the built site (`astro preview`), every example renders with no
  console errors: the limits example logs and lists a rejected file, the words example announces
  its own text, the upload reaches 100% and reads "Uploaded", the preview shows an image, and the
  disabled and button-only examples hold the files set by script.
- Later the same day: every example fills the example frame (`mn-width--full`; the "required"
  field also needs it, as the site's example forms centre their children), and "Theming with
  tokens" became the Lilac theme (chosen from five iterations on the Figma page "File Upload –
  theming explorations"): a dashed 2px edge, round corners, and a pill button from tokens, with
  light and dark values through `light-dark()`, and the tiles' corners through `::part()`. Its
  contrast was measured on the built site in both themes (panel edge 4.7:1 and 5.9:1 against the
  page; every text pair 4.7:1 or more).

## Stage 9 automated pre-pass

Run 2026-12-05 by the build agent on `file-upload-example.html` with Playwright 1.65 in Chromium,
Firefox, and WebKit (a temporary script; the page served from the repository root). It doesn't
replace the manual pass below: Playwright drives a file chooser without showing the OS picker,
can't cancel one, can't drag from the desktop, and its forced-colors emulation doesn't force
colors.

| Check                                                                         | Chromium                         | Firefox                        | WebKit                                                                                       |
| ----------------------------------------------------------------------------- | -------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------- |
| 12 examples render, light and dark, no console errors                         | Pass                             | Pass                           | Pass                                                                                         |
| Enter, Space, and a click on "Choose files" open the file chooser             | Pass (single without `multiple`) | Pass                           | Pass                                                                                         |
| Picking a file: listed, "Replace file", status "1 file added"                 | Pass                             | Pass                           | Pass                                                                                         |
| A `.txt` in "limits": refused, listed with its reason, `minnow-reject` logged | Pass                             | Pass                           | Pass                                                                                         |
| Submitting "required" empty: user-invalid, focused, the engine's message      | Pass ("Please select a file.")   | Pass ("Please select a file.") | Pass ("Select a file")                                                                       |
| Enter on "Remove a.pdf" of two: one left, focus on "Remove b.pdf"             | Pass                             | Pass                           | Pass                                                                                         |
| Tab from "Start here": one stop per enabled field, disabled skipped           | Pass (11 fields, then native)    | Pass                           | No buttons are Tab stops, as for the native file input and native buttons (Safari's default) |
| Reduced motion: the panel's transition is 0s                                  | Pass                             | Pass                           | Pass                                                                                         |
| 320px wide: nothing overflows; the button moves under the status line         | Pass                             | Pass                           | Pass                                                                                         |
| 640px wide (200% zoom of 1280): nothing overflows                             | Pass                             | Pass                           | Pass                                                                                         |

Chromium's tree (CDP): each "Choose files" is a `button` named "<label> Choose file(s)" (or the
`button` slot's text, "Evidence Add evidence") and described by the hint, then the selection ("No
file chosen", "1 file chosen"), then the error; invalid only once user-invalid or with `error`;
the disabled one `disabled`, not focusable; the chosen files a `list` named "Chosen files", the
refused files an unnamed `list`; remove buttons "Remove <file name>"; each field's status region
a polite, atomic `status`, empty until something changes. The native baseline is a `button` named
"Native documents", described by its hint, and invalid from page load (the HTML-AAM difference
noted in Stage 4).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-05 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `file-upload-example.html` in the repository root was generated on 2026-12-05 from the twelve
   examples in `file-upload.docs.md`, in order (script: `gen-file-upload-page.py` in the session
   scratchpad), plus a native `<input type="file" multiple required>` baseline with a label and a
   hint. Each example has an `<h2>` label; "Start here" and "End here" fields give Tab fixed ends;
   a Theme menu at the top switches light and dark. The automated pre-pass above ran on it.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/file-upload-example.html` (on iOS, the computer's LAN address).
4. Keep a few files at hand: a small PNG, two small PDFs, a `.txt` file, and a `.doc` file.
5. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate; record exactly what is spoken. A
row passes when the name, role, description, and state are conveyed and each status is spoken
once. Extra or wrong includes:

- the upload icon or the file-type tile ("PDF") read as its own item
- the hidden native input found while browsing, or read as a second "Choose files"
- "required" announced (the button can't carry it; a native file input doesn't expose it either,
  Stage 4)
- a status spoken twice, or not at all
- the status line ("No files chosen") read twice in a row: once as text, once as the description

### Scenarios (same for every pairing)

| #   | Element (example)                                             | Must convey                                                                                                                                          |
| --- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": move to "Choose file"                              | "Profile photo, Choose file", button; description "A square PNG or JPG works best. No file chosen"                                                   |
| S2  | "default": activate it; pick the PNG                          | The OS picker opens; after picking, "1 file added" is spoken; focus is back on the button, now "Profile photo, Replace file"                         |
| S3  | "default": activate it; cancel the picker (Escape)            | Focus returns to the button; nothing is announced; the file from S2 is still listed                                                                  |
| S4  | "default": read the example from its heading (browsing)       | Label, "1 file chosen", the hint, the button, a list "Chosen files" with one item: the file name, its size, "Remove <name>" button. No icon, no tile |
| S5  | "limits": pick the `.txt`                                     | "notes.txt wasn't added: not an accepted file type" spoken; browsing finds it under the panel; the log text below changes (not spoken)               |
| S6  | "limits": pick both PDFs, then the same two again             | "2 files added"; then "a.pdf is already chosen. b.pdf is already chosen" (or the equivalent); nothing is added                                       |
| S7  | "limits": move to "Remove a.pdf"; activate it                 | "a.pdf removed" spoken; focus on "Remove b.pdf", which is read                                                                                       |
| S8  | "limits": activate "Remove b.pdf" (the last one)              | "b.pdf removed"; focus on "Choose files", read with "No files chosen"                                                                                |
| S9  | "required": activate "Apply" with no file                     | Focus moves to "Your CV, Choose file", read as invalid, with "Please select a file." (WebKit: "Select a file") in the description                    |
| S10 | "error": move to "Choose file"                                | "Receipt, Choose file", button, invalid; description "No file chosen. That file couldn't be read. Try a PDF or a photo."                             |
| S11 | "disabled": browse to it                                      | "Signed contract, Choose file", button, dimmed or unavailable; "contract-signed.pdf" in the list; Tab doesn't stop on it                             |
| S12 | "words": move to it; pick the `.doc`, then a PDF              | "Evidence, Add evidence", button, "No files chosen"; then "<name>.doc: only PDFs, please"; then "1 piece of evidence added"                          |
| S13 | "uploading": pick the PNG                                     | "1 file added"; the progress bar below is found and read (its own announcements belong to Progress's results)                                        |
| S14 | "rtl": move to the button                                     | "المرفقات" (Arabic voice if installed), "Choose files" in English                                                                                    |
| S15 | "theming": move to the button                                 | "Attachments, Choose files", button, "PDF or PNG, up to 10 MB each. No files chosen" (the Lilac theme changes nothing read)                          |
| S16 | Baseline: move to the native input; activate it; pick the PNG | Record exactly what is said; S1, S2, and S4 should convey the same things                                                                            |
| S17 | Tab from "Start here" to "End here" (no files chosen)         | Eleven "Choose" buttons (the disabled one skipped), "Apply", the native input, "Send native" (Safari: only with "Press Tab to highlight each item")  |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves between buttons; in browse mode, `H`
moves to each example's heading and `Down Arrow` reads on. `Enter` or `Space` activates; the
Windows file dialog takes over until it closes.

| #   | Steps                                                        | Actual announcement | Result |
| --- | ------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                    |                     |        |
| S2  | `Enter`; pick the PNG; `Enter` in the dialog                 |                     |        |
| S3  | `Enter`; `Escape` in the dialog                              |                     |        |
| S4  | Browse mode: `H` to "Example: default"; `Down Arrow` through |                     |        |
| S5  | `Tab` to "Documents"; `Enter`; pick the `.txt`               |                     |        |
| S6  | `Enter`; pick both PDFs; repeat                              |                     |        |
| S7  | `Tab` to "Remove a.pdf"; `Enter`                             |                     |        |
| S8  | `Enter` on "Remove b.pdf"                                    |                     |        |
| S9  | `Tab` to "Apply"; `Enter`                                    |                     |        |
| S10 | `Tab` to "Receipt"                                           |                     |        |
| S11 | Browse mode: `H` to "Example: disabled"; `Down Arrow`        |                     |        |
| S12 | `Tab` to "Evidence"; pick the `.doc`; then a PDF             |                     |        |
| S13 | `Tab` to the first "Photos"; pick the PNG                    |                     |        |
| S14 | `Tab` to the Arabic field                                    |                     |        |
| S15 | `Tab` to "Attachments"                                       |                     |        |
| S16 | `Tab` to "Native documents"; `Enter`; pick the PNG           |                     |        |
| S17 | Reload; click "Start here"; `Tab` repeatedly to "End here"   |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row). `VO` = `Control+Option`;
`VO+Space` activates. The macOS open panel takes over until it closes.

| #   | Steps                                                      | Actual announcement | Result |
| --- | ---------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                  |                     |        |
| S2  | `VO+Space`; pick the PNG; `Return`                         |                     |        |
| S3  | `VO+Space`; `Escape`                                       |                     |        |
| S4  | `VO+Right Arrow` from "Example: default" through it        |                     |        |
| S5  | `Tab` to "Documents"; `VO+Space`; pick the `.txt`          |                     |        |
| S6  | `VO+Space`; pick both PDFs; repeat                         |                     |        |
| S7  | `Tab` to "Remove a.pdf"; `VO+Space`                        |                     |        |
| S8  | `VO+Space` on "Remove b.pdf"                               |                     |        |
| S9  | `Tab` to "Apply"; `VO+Space`                               |                     |        |
| S10 | `Tab` to "Receipt"                                         |                     |        |
| S11 | `VO+Right Arrow` through "Example: disabled"               |                     |        |
| S12 | `Tab` to "Evidence"; pick the `.doc`; then a PDF           |                     |        |
| S13 | `Tab` to the first "Photos"; pick the PNG                  |                     |        |
| S14 | `Tab` to the Arabic field                                  |                     |        |
| S15 | `Tab` to "Attachments"                                     |                     |        |
| S16 | `Tab` to "Native documents"; `VO+Space`; pick the PNG      |                     |        |
| S17 | Reload; click "Start here"; `Tab` repeatedly to "End here" |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move; double-tap to
activate. iOS offers Photo Library, Take Photo, and Choose File; pick from Files where the
scenario needs a PDF or `.txt` (put them in Files first). There is no Tab: S17 is "n/a". On touch,
the empty status line reads "No files chosen" instead of "Drop files here".

| #   | Steps                                                 | Actual announcement | Result |
| --- | ----------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Choose file" in "default"                   |                     |        |
| S2  | Double-tap; Photo Library; pick a photo               |                     |        |
| S3  | Double-tap; dismiss the menu (two-finger scrub)       |                     |        |
| S4  | Swipe from "Example: default" through it              |                     |        |
| S5  | "Documents": double-tap; Choose File; pick the `.txt` |                     |        |
| S6  | Pick both PDFs; repeat                                |                     |        |
| S7  | Swipe to "Remove a.pdf"; double-tap                   |                     |        |
| S8  | Double-tap "Remove b.pdf"                             |                     |        |
| S9  | Swipe to "Apply"; double-tap                          |                     |        |
| S10 | Swipe to "Receipt"                                    |                     |        |
| S11 | Swipe through "Example: disabled"                     |                     |        |
| S12 | "Evidence": pick the `.doc`; then a PDF               |                     |        |
| S13 | First "Photos": pick a photo                          |                     |        |
| S14 | Swipe to the Arabic field                             |                     |        |
| S15 | Swipe to "Attachments"                                |                     |        |
| S16 | Swipe to "Native documents"; double-tap; pick a photo |                     |        |
| S17 | n/a on touch (record "n/a")                           |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                                                                    | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Every example: label, panel with icon tile, status line and hint, "Choose files" at the inline end (under the status line in "narrow"); the same in every browser; light and dark (Theme menu)                                                  |        |      |         |                |              |
| Picker             | Click, `Enter`, and `Space` open the OS picker, filtered by `accept` ("default": images only); one file without `multiple`; `Escape` cancels and focus returns; picking adds the files                                                          |        |      |         |                |              |
| Drag from desktop  | Drag two files over "limits": the panel takes the selected fill and a thick edge and says "Drop to add 2 files" (Safari may say "Drop to add files"); dropping adds them; dropping on the page outside a field doesn't open the file in the tab |        |      |         |                | n/a          |
| Folder drop        | Drag a folder onto "limits": it is refused and listed as "not an accepted file type"; no files from inside it are added                                                                                                                         |        |      |         |                | n/a          |
| Disabled drop      | Drag a file onto "disabled": nothing changes, and the browser doesn't open the file                                                                                                                                                             |        |      |         |                | n/a          |
| Remove             | Removing a middle file focuses the next remove button; the last one focuses "Choose files"; nothing jumps                                                                                                                                       |        |      |         |                |              |
| Required and error | "Apply" with no file: red thick edge, error with an icon, the browser's own message; picking a PDF clears it                                                                                                                                    |        |      |         |                |              |
| Touch              | iOS: the empty status line says "No files chosen"; the picker offers Photo Library, Take Photo, Choose File. Others: "n/a"                                                                                                                      | n/a    | n/a  | n/a     | n/a            |              |
| Focus ring         | Tabbing to "Choose files" and a remove button draws a ring with a gap, on light and dark (Safari: with "Press Tab to highlight each item" on)                                                                                                   |        |      |         |                |              |
| Reduced motion     | With "Reduce motion" on (OS setting), hover and drag-over colors change at once                                                                                                                                                                 |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Panel edge, icon, tiles, buttons, focus ring, error, and the drag-over edge visible in system colors. Others: "n/a"                                                                |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the button moves under the status line, long names wrap, nothing overflows sideways                                                                                               |        |      |         |                |              |
| Autofill           | n/a: browsers don't autofill file inputs                                                                                                                                                                                                        | n/a    | n/a  | n/a     | n/a            | n/a          |

Defects and workarounds: <list, or "none">
