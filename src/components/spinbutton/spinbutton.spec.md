# `minnow-spinbutton` specification

**Status:** Stage 8 done 2026-11-30 (docs page, site entry, changeset; examples checked in the docs site); Stage 9 plan and test page (`demos/spinbutton-example.html`) written 2026-11-30, manual results pending; Stage 10 dry run 2026-11-30 (one item open: Stage 9); section 5 updated 2026-11-30
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–L, each the
recommended option). Requested the same day ("build the spinbutton"); backlog row 22, next after
Multi-Thumb Slider (21). It brings Slider's range model (`src/internal/range.ts`) to a text
field, and Input's field (label, hint, error) to numbers (Input spec: "number: Spinbutton owns
numeric entry and its keys").

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit: an `<input type="number" min="0" max="20" step="2" value="10">`, an empty one with
`min="5" max="20"`, and an `<input type="text" role="spinbutton">` with ARIA values; keys pressed,
text typed, a mouse wheel over the focused field. Script: the session scratchpad
(`spin-probe.mjs`).

## APG pattern link

- Pattern: [Spinbutton](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) (read 2026-11-30 in
  the browser; the fetch proxy blocks w3.org). "An input widget that restricts its value to a set
  or range of discrete values", usually "a text field that displays the current value, an
  increase button, and a decrease button"; the text field is usually the only focusable part,
  and usually editable.
- Example read: [Quantity Spin Button](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/examples/quantity-spinbutton/)
  (adults 1–8, kids 0–8, animals 0–12, in a `fieldset` "Guests"). What it shows:
  - an `<input type="text" role="spinbutton" inputmode="numeric">` with `aria-valuenow`,
    `aria-valuemin`, `aria-valuemax`, labeled by a `<label for>`; `autocomplete="off"`,
    `spellcheck="false"`;
  - "−" and "+" buttons around it, named by `title` ("Remove adult", "Add adult"),
    `tabindex="-1"` (redundant for keyboard users, but reachable by touch and voice
    assistive technology), `aria-controls` the input, `aria-disabled="true"` at the limits, the
    symbols `aria-hidden`;
  - a visually hidden `<output>` (a polite status) that announces the new value when a button is
    pressed, emptied 2 seconds later;
  - one focus ring around the input and both buttons; forced-colors system colors;
  - out-of-range text: an error style, `aria-invalid="true"`, and `aria-errormessage` pointing at
    "Must be between 1 and 8"; the range shown as help text but not described (already in
    `aria-valuemin` / `aria-valuemax`);
  - keys: Up / Down by 1, Home / End to the limits; no Page keys.
- Native element: `<input type="number">`, exposed as a spinbutton with its value, minimum, and
  maximum (**measured**, Chromium's tree via CDP: `spinbutton "Num" value=12 valuemin=0
valuemax=20`).
- What `<input type="number">` does (**measured**, the same in all three engines unless noted):
  - Up / Down step by `step`, firing `input` then `change`; at a limit nothing changes.
  - **Page Up, Page Down, Home, and End do nothing** (APG asks for Home and End, and optionally
    the Page keys).
  - An empty field: Up and Down both go to `min`.
  - Typed text above `max` is kept and is invalid (`rangeOverflow`): typing isn't clamped.
  - **Letters:** Chromium and WebKit drop them as typed ("1a2" gives `12`); Firefox keeps them,
    and the value is `''` with `badInput`.
  - **A comma** ("3,5" in an English page): Chromium and WebKit drop it (`35`); Firefox keeps it
    (`badInput`). Locale decimal separators are unreliable (**verify** other locales).
  - **Mouse wheel** over the focused field: Chromium changes the value (a page scroll can change
    a number by accident); Firefox and WebKit don't.
  - At the maximum, Up after script set the value: Firefox fires a stray `change` (as found in
    Slider; CLAUDE.md section 5, Slider row).
  - The engines draw their own spin arrows (`::-webkit-inner-spin-button`; Firefox's built-in),
    too small for a 24px target and different in each engine.
- What `<input type="text" role="spinbutton">` does (**measured**): Chromium exposes the role and
  the ARIA values; Up moves the caret to the start and Home too, changing nothing, so every key
  must be handled in script. CDP doesn't report `aria-valuetext` (CLAUDE.md section 5, testing
  row).
- Mobile keyboards (**verify**, Stage 9): `type="number"` and `inputmode="decimal"` /
  `"numeric"` bring up number keyboards; iOS's decimal pad has no minus sign.

## Deviations (settled in Stage 2)

| Deviation                                                                               | Reason                                                                                                                                                                           | Source / evidence                                                          |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Home, End, Page Up, and Page Down handled by Minnow                                     | The native number field ignores them (**measured**); APG asks for Home / End and offers the Page keys                                                                            | **measured**                                                               |
| Increase and decrease buttons drawn by Minnow, not the engine's                         | The engine arrows differ, are too small for 24 × 24 (WCAG 2.5.8), and aren't named; APG's example draws its own                                                                  | APG example; WCAG 2.5.8                                                    |
| The mouse wheel doesn't change the value                                                | Chromium changes it when the page is scrolled over a focused field (**measured**); Firefox and WebKit don't                                                                      | **measured**                                                               |
| Text typed outside the range is kept and marked invalid, not clamped                    | Native behavior (**measured**), and APG allows it: clamping while typing fights the user ("1" on the way to "12" with min 5)                                                     | APG: `aria-invalid` when outside                                           |
| While the control is disabled, the buttons are natively `disabled`, not `aria-disabled` | A disabled control's parts are out of reach together, as the field is; `aria-disabled` stays for a limit and read-only, where the buttons should stay discoverable               | Stage 4                                                                    |
| The − button comes after the input in the DOM, drawn first by CSS `order`               | Delegated focus (`focus()`, a `<label for>`) goes to the first focusable element in the shadow root; with − first it landed on the button. APG's example puts − first in the DOM | Stage 7; screen readers read the field, then −, then + (Stage 9 checks it) |
| `change` passed on only after an `input`                                                | Firefox fires a stray native `change` after a script-set value (measured), as in Slider                                                                                          | Stage 5                                                                    |
| A mouse press on a button moves focus to the field                                      | Keys can follow a click; touch presses keep their default (a touch screen reader stays on the button)                                                                            | Decision E; Stage 5                                                        |

## Roles, states, and properties

| Item                | Value(s)                                                                     | Set on             | Driven by                                                             | APG requirement                                                   |
| ------------------- | ---------------------------------------------------------------------------- | ------------------ | --------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Role                | `spinbutton`                                                                 | the shadow input   | native `type="number"`, or `role` on a text input (Stage 2)           | "role spinbutton … typically an element that supports text input" |
| Value               | the number                                                                   | shadow input       | `value`                                                               | `aria-valuenow` (native with `type="number"`)                     |
| Minimum, maximum    | `min`, `max` when set                                                        | shadow input       | `min`, `max` (no limit when unset)                                    | `aria-valuemin` / `aria-valuemax` "if it has a known" value       |
| Value text          | words for the value                                                          | shadow input       | a formatter, as Slider (Stage 2)                                      | `aria-valuetext` when the number isn't clear                      |
| Name                | the label                                                                    | shadow input       | `label` slot in a `<label for>`, or `label` → `aria-label` (as Input) | `aria-labelledby` / `aria-label`                                  |
| Description         | the hint (and error)                                                         | shadow input       | element reflection (as Input)                                         | not in APG                                                        |
| Invalid             | true when out of range, not a number, or the author's error                  | shadow input       | validity, after user interaction (Input's user-invalid rule)          | `aria-invalid="true"` when outside the range                      |
| Error message       | the error text                                                               | shadow input       | `aria-errormessage` or a description (Input's choice)                 | the example's `aria-errormessage`                                 |
| Disabled, read-only | as native                                                                    | shadow input       | `disabled`, `readonly`                                                | not in APG                                                        |
| Buttons             | "Increase" / "Decrease" (names TBD), `tabindex="-1"`, disabled at the limits | shadow `<button>`s | Stage 2                                                               | not required; the example's                                       |

## Keyboard

| Key                  | Action                                              | Provided natively (`type="number"`)?            | Test    |
| -------------------- | --------------------------------------------------- | ----------------------------------------------- | ------- |
| Up Arrow             | Increase by `step`                                  | Yes                                             | Stage 5 |
| Down Arrow           | Decrease by `step`                                  | Yes                                             | Stage 5 |
| Home                 | Set to `min`, if there is one                       | **No** (**measured**)                           | Stage 5 |
| End                  | Set to `max`, if there is one                       | **No**                                          | Stage 5 |
| Page Up (optional)   | Increase by a larger step                           | **No**                                          | Stage 5 |
| Page Down (optional) | Decrease by a larger step                           | **No**                                          | Stage 5 |
| Text editing keys    | As in any text field (Left, Right, Backspace …)     | Yes; must not be captured                       | Stage 5 |
| Printable characters | Typed into the field (digits, minus, decimal point) | Yes; filtering differs by engine (**measured**) | Stage 5 |
| Enter                | Submits the form (implicit submission)              | No in a shadow root (Input row)                 | Stage 5 |

Home and End move the value, not the caret: with an editable field, APG gives them to the value
when there's a limit; without `min` (or `max`) they stay text-editing keys (**verify** what
screen reader users expect).

## Focus rules

- Focusable: the shadow input only, by Tab (`delegatesFocus`). The buttons are `tabindex="-1"`:
  out of the Tab order, focusable by a pointer or a touch screen reader (APG's example).
- Pressing a button: Stage 2 decides whether focus stays in the field (a `mousedown`
  `preventDefault`, so keyboard and pointer users continue in one place) or moves to the button
  (the example; then the live region announces the value).
- Indicator: one `:focus-within` ring around the field and its buttons (APG's example; Input's
  field already draws one), 3:1.
- Disabled while focused: native behavior (CLAUDE.md 3.5 exception).

## Flagged risks

| Source (section 5 row or "new")        | Difficulty                                                                                                                                                                                                                            | Mitigation                                                                                                                                                                                                | Status                          |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Input (whole row)                      | No form owner for a shadow input: Enter submits nothing; autofill; engine buttons                                                                                                                                                     | Reuse Input's field: implicit submission, label / hint / error wiring, user-invalid. Stage 2: share code with Input (an internal field base) or compose it                                                | Done (shared text field)        |
| Slider (Page keys, Firefox `change`)   | Page keys missing natively; Firefox's stray `change` after a script-set value (**measured** here too)                                                                                                                                 | `rangeKeyDelta()` and `defaultPageStep()` from `src/internal/range.ts`; pass `change` on only after an `input` (as Slider)                                                                                | Done                            |
| new: native number or text with a role | `type="number"` is native (CLAUDE.md 3.2) but filters letters and commas differently per engine, and Firefox reports `''` with `badInput`; a text field with `role="spinbutton"` needs every key in script and its values set as ARIA | Stage 2 decision. Recommendation to weigh: native `type="number"` (role, values, and validity for free), with Minnow's keys and buttons                                                                   | Decided (B)                     |
| new: mouse wheel                       | Chromium changes a focused number on wheel                                                                                                                                                                                            | A `wheel` listener on the input that cancels the native change only while it is focused (the page still scrolls) **verify** cancellation per engine                                                       | Done (measured)                 |
| new: increase / decrease buttons       | Names, target size, focus, announcements                                                                                                                                                                                              | Shadow `<button>`s 24px or larger, named (and nameable, for other languages), `tabindex="-1"`, disabled at the limits; announce through a live region if focus moves to them (Copy Button and Alert rows) | Done (E, F)                     |
| new: values while typing               | Typed text can be out of range or not a number, and screen readers read the value                                                                                                                                                     | Keep native: invalid, not clamped; `aria-invalid` after user interaction (Input's rule); Stage 2 decides whether to clamp on blur                                                                         | Decided (K)                     |
| new: decimal separators and locales    | Engines differ with commas (**measured**)                                                                                                                                                                                             | Document a dot for decimals; Stage 2: `inputmode`, and whether to accept a comma                                                                                                                          | Decided (I)                     |
| new: no limit                          | APG: `aria-valuemin` / `-max` only when known; Home / End only with a limit                                                                                                                                                           | Leave the native attributes off when unset; Home / End do nothing without the limit                                                                                                                       | Done (Stage 9 checks CDP 0 / 0) |
| new: touch screen readers              | Is a number field "adjustable" by swiping in VoiceOver iOS, or only a text field? (**verify**)                                                                                                                                        | The buttons give touch users a way; Stage 9 records it                                                                                                                                                    | Verify                          |
| All (IDREFs)                           | Label, hint, error, and input in one tree                                                                                                                                                                                             | All in the shadow root (as Input)                                                                                                                                                                         | Done                            |
| All (testing)                          | CDP doesn't report `aria-valuetext`                                                                                                                                                                                                   | Assert the attribute; confirm in Stage 9                                                                                                                                                                  | Done (Stage 9 confirms)         |
| All form-associated                    | `formDisabledCallback` before the first render                                                                                                                                                                                        | `fieldset-disabled.ts` in `willUpdate`                                                                                                                                                                    | Done                            |
| Checkbox, Switch (events)              | `change` isn't composed                                                                                                                                                                                                               | Re-dispatch `change` on the host; `input` passes through                                                                                                                                                  | Done                            |
| Form-associated hosts                  | Chromium exposes a form-associated host as invalid before interaction                                                                                                                                                                 | `internals.ariaInvalid = 'false'` until user-invalid (as Input)                                                                                                                                           | Done                            |
| Description controller                 | A tooltip on the spinbutton                                                                                                                                                                                                           | `[ariaTarget]()` returns the input                                                                                                                                                                        | Done                            |
| Button-based widgets (WebKit)          | Safari's defaults don't focus buttons on click                                                                                                                                                                                        | Doesn't matter if buttons keep focus in the field; tests compare with native                                                                                                                              | Done                            |
| Forced colors (Card row)               | Shadows and colors                                                                                                                                                                                                                    | System colors; `box-shadow: none` set directly (as Input)                                                                                                                                                 | Done                            |

## Semantics placement decision (native `type="number"` chosen, decision B)

- Branch: **A, a native element in the shadow root**: the input carries the role, value, limits,
  name, description, and invalid state; nothing on the host (as Input).
- Which native element: `<input type="number">` (native spinbutton) or `<input type="text">`
  with `role="spinbutton"` and ARIA values (APG's example). CLAUDE.md 3.2 favors the first; the
  second gives one behavior for typed text in every engine. Stage 2 decides.
- The buttons: shadow `<button type="button" tabindex="-1">` around or beside the input, named,
  with `aria-controls` the input (same tree) **verify** whether it adds anything.
- Announcements: if pressing a button moves focus away from the input, a polite status region in
  the shadow root (Copy Button's technique) says the new value.

## API (approved 2026-11-30)

Element `<minnow-spinbutton>`, class `MinnowSpinbutton` (decision A), in
`src/components/spinbutton/`. Form-associated through `FormControlMixin(LitElement)`, with
`delegatesFocus`. A shadow `<input type="number">` (decision B) inside Input's field: the same
label, hint, error, start / end adornments, focus ring, and invalid rules as `<minnow-input>`,
from code shared with it (decision J). Everything not listed works as in Input.

### Properties and attributes

| Property                                                                  | Attribute                   | Type                        | Default        | Reflects | Native equivalent       | Description                                                                                                                                  |
| ------------------------------------------------------------------------- | --------------------------- | --------------------------- | -------------- | -------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                                                                   | none                        | `number \| null`            | `defaultValue` | n/a      | `input.valueAsNumber`   | The live number; `null` when the field is empty or not a number. Setting it fires no events, and doesn't clamp (decision C)                  |
| `defaultValue`                                                            | `value`                     | `number \| null`            | `null`         | Yes      | `input.defaultValue`    | The starting number, restored on form reset; `null` starts empty                                                                             |
| `min`, `max`                                                              | same                        | `number \| undefined`       | none           | Yes      | `input.min` / `.max`    | Limits; none by default, as native (APG: limits "if it has" them). Home and End need them                                                    |
| `step`                                                                    | `step`                      | `number \| 'any'`           | `1`            | Yes      | `input.step`            | Up / Down move by it; values are `min` (or 0) plus whole steps, as native                                                                    |
| `pageStep`                                                                | `page-step`                 | `number \| undefined`       | see note       | No       | none                    | Page Up / Page Down: a tenth of the range with both limits, else ten steps (decision D)                                                      |
| `valueFormatter`                                                          | none                        | `(value: number) => string` | none           | n/a      | none (`aria-valuetext`) | Words for the value ("3 nights"), spoken; the field still shows the number (decision G)                                                      |
| `incrementLabel`                                                          | `increment-label`           | `string`                    | `'Increase'`   | No       | none                    | The + button's name ("Add adult") (decision E)                                                                                               |
| `decrementLabel`                                                          | `decrement-label`           | `string`                    | `'Decrease'`   | No       | none                    | The − button's name ("Remove adult")                                                                                                         |
| `noButtons`                                                               | `no-buttons`                | `boolean`                   | `false`        | Yes      | none                    | Hides the buttons (a plain number field; keys still work) (decision E)                                                                       |
| `required`, `readOnly`, `placeholder`, `autocomplete`, `name`, `disabled` | same as Input               | as Input                    | as Input       | Yes      | same                    | As Input; read-only leaves the buttons unavailable                                                                                           |
| `label`, `error`                                                          | same                        | as Input                    | as Input       | as Input | none                    | As Input: `label` → `aria-label`; `error` shows an author's message and makes the field invalid                                              |
| `inputMode`, `enterKeyHint`                                               | `inputmode`, `enterkeyhint` | `string`                    | see note       | Yes      | global attributes       | Forwarded as Input. Without `inputmode`: `decimal` when `step` or `min` has a fraction, else `numeric` (decision I)                          |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate`         | none                        | as native                   |                | n/a      | same                    | From the shared mixin; validity from the native number field (`rangeUnderflow`, `rangeOverflow`, `stepMismatch`, `badInput`, `valueMissing`) |

Methods: `stepUp(n = 1)`, `stepDown(n = 1)` (native names; clamped to the limits; no events),
`select()`, `checkValidity()`, `reportValidity()`, `setCustomValidity()`; `focus()` / `blur()`
through `delegatesFocus`.

Not in this version: a currency or unit format inside the field (the `start` / `end` slots hold a
"$" or "kg"), thousands separators, accepting a comma as the decimal point (decision I),
vertical buttons stacked at the end.

### Events

| Event                                     | Detail    | Cancelable | Fired when                                                                                                                                         |
| ----------------------------------------- | --------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input` (native)                          | `Event`   | No         | Passes through from the field as the user types or presses Up / Down; dispatched by Minnow for Home, End, the Page keys, and the buttons           |
| `change`                                  | `Event`   | No         | Re-dispatched on the host after the field's `change`, only after an `input` (Firefox's stray `change`; as Slider); after each key and button press |
| `invalid` (native)                        | `Event`   | Yes        | As Input                                                                                                                                           |
| `focus`, `blur`, `keydown`, `beforeinput` | as native | as native  | Pass through or retarget                                                                                                                           |

No `minnow-` events; none for changes in code.

### Slots

| Slot    | Purpose                          | Notes                                                                     |
| ------- | -------------------------------- | ------------------------------------------------------------------------- |
| `label` | Visible label                    | As Input                                                                  |
| `hint`  | Instructions ("1 to 8")          | As Input: describes the field                                             |
| `start` | Before the number: "$"           | Inside the field, after the − button; decorative or repeated in the label |
| `end`   | After the number: "kg", "nights" | Inside the field, before the + button                                     |

### Parts

| Part                  | Element                           | Description                                                               |
| --------------------- | --------------------------------- | ------------------------------------------------------------------------- |
| `base`                | `<div>`                           | Root: label, field, hint, error                                           |
| `label`               | `<label>` around the `label` slot | Visible label                                                             |
| `field`               | `<div>`                           | The bordered box: −, `start`, the input, `end`, +; carries the focus ring |
| `input`               | `<input type="number">`           | The native field; the engine's own spin arrows are hidden                 |
| `decrement-button`    | `<button>`                        | The − button                                                              |
| `increment-button`    | `<button>`                        | The + button                                                              |
| `start` / `end`       | `<span>` around each slot         | Adornment areas; hidden when empty                                        |
| `hint`                | `<div>`                           | Hint text                                                                 |
| `error`, `error-icon` | as Input                          | The error message and its icon                                            |

### Tokens

Each `--minnow-spinbutton-*` token falls back to the matching `--minnow-input-*` token, then
Input's semantic fallback, so theming Input themes the spinbutton's field too (decision L, as
Multi-Thumb Slider with Slider). Field tokens: background, text, placeholder, border color (also
hover and invalid), border width, radius, padding, gap, minimum size, font size, icon size, hint,
error, disabled and read-only colors, focus ring. Button tokens:
`--minnow-spinbutton-button-bg-hover` (falls back to `--minnow-input-button-bg-hover`) and
`--minnow-spinbutton-button-fg` (falls back to `--minnow-input-fg`). The field's inline size:
`--minnow-spinbutton-inline-size` → `--minnow-size-spinbutton` (a new global size, about 10rem:
wide enough for the buttons and a few digits, so it doesn't stretch like a text field).

### Form behavior

- Value: the field's text as the native number field submits it (`3`, `2.5`, or nothing when
  empty); nothing while disabled or without `name`.
- Reset: `defaultValue`. Restore: the saved text.
- Validity: from the native field (decision B), so `required`, the limits, the step, and text that
  isn't a number block submission with the browser's messages; shown after user interaction
  (Input's user-invalid rule); `error` as Input.
- Enter submits the form as Input does (implicit submission); a `<minnow-spinbutton>` counts as a
  field that blocks implicit submission, as a native number field does.
- Disabled fieldset: `fieldset-disabled.ts`.

### Semantics (decision B)

- The shadow `<input type="number">` is the spinbutton: role, value, `min` / `max` (only when
  set), name, description (hint, error), invalid; `aria-valuetext` from `valueFormatter`.
- The buttons: shadow `<button type="button" tabindex="-1">` named by `decrement-label` /
  `increment-label`, `aria-controls="input"` (same shadow root), `aria-disabled="true"` at a limit,
  while read-only, or while disabled (kept discoverable for touch screen readers, as APG's
  example), their "−" / "+" icons `aria-hidden`.
- Announcement: a polite status region in the shadow root says the new value (its words, if any)
  after a button press, but only when focus isn't in the field: a focused field's own value change
  is read by the screen reader (decision F).

## Stage 3 results (2026-11-30)

- **Files:** `spinbutton.ts` (`MinnowSpinbutton`, registered as `minnow-spinbutton`),
  `spinbutton.styles.ts` (host display and `[hidden]` only), `spinbutton.test.ts` (one smoke
  test). Exported from `src/index.ts` and as `minnow/spinbutton` in `package.json`.
- **Class:** every property in the API table, typed, with JSDoc for the manifest (`@attr`,
  `@slot`, `@fires`, `@csspart`; `@cssprop` comes with the tokens in Stage 6). Converters: `value`
  reads a number or `null`; `min` / `max` a number or none (Slider's shared `optionalNumber`);
  `step` reads `any` or a positive number, else 1, as native. The value model: the field's text is
  kept as typed or set (it is what the form submits), and `value` is that text as a number, or
  `null` when empty or not a number; until the user or code sets it, the default. The Page step
  default (decision D) is in `effectivePageStep`. `formValue()` submits the text with the text as
  the restore state. Render: an empty `<div part="base">`.
- **Shared code (decision J):** moving Input's field code into internal modules is done in Stage
  4, when the field is rendered, so Input's tests check it at once.
- **Checks:** `npm run typecheck` clean; ESLint clean; `npm run build` emits
  `dist/components/spinbutton/`; the smoke test (registers, renders, starts empty with step 1 and
  no limits) passes in Chromium, Firefox, and WebKit.

## Stage 4 results (2026-11-30)

- **Shared text field (decision J):** `src/internal/text-field.ts` (`TextFieldMixin`) now holds what
  Input and Spinbutton share: the `readonly`, `required`, `placeholder`, `autocomplete`, `label`,
  and `error` properties; which slots have content; the user-invalid rule, the error message, and
  `aria-invalid` (with the host's `ariaInvalid`, CLAUDE.md section 5, form-associated hosts); the
  description (hint, then error, then a tooltip's); Enter's implicit submission, which now
  recognizes any field marked `blocksImplicitSubmission` (Input and Spinbutton) instead of only
  `MinnowInput`; the field's pointer handling; the error icon. `src/internal/text-field.styles.ts`
  holds the field's styles, reading private properties each component maps from its tokens.
  Input uses both, with the same public API (manifest attributes unchanged) and its 67 tests
  passing in all three engines. One change in passing: the `invalid` listener is added in
  `connectedCallback` (the same function each time) instead of the constructor.
- **Rendered:** Input's structure (label, field, hint, error) with a shadow
  `<input type="number">`: `min` / `max` only when set, `step` always, the field's text
  (`live`), `readonly`, `required`, `placeholder`, `autocomplete`, `aria-label` from `label`,
  `aria-valuetext` from `valueFormatter`, `inputmode` (decision I: the author's, else `decimal`
  for a fractional step or minimum, else `numeric`), `enterkeyhint` forwarded. The − button before
  `start` and the + button after `end`: `type="button"`, `tabindex="-1"`, named by
  `decrement-label` / `increment-label`, `aria-controls="input"`, icons with no text, and
  `aria-disabled="true"` at a limit or while read-only; `no-buttons` hides them. An empty
  `role="status"` region (visually hidden) waits for Stage 5's announcements.
- **Departure from the drafted semantics:** while the control is disabled the buttons are natively
  `disabled` (out of reach, like the field), not `aria-disabled`; `aria-disabled` stays for a
  limit and for read-only, where the buttons should stay discoverable (APG's example).
- **Values:** the field keeps the text as typed or set; `value` reads it as a number or `null`; the
  default's text is the `value` attribute as written ("2.50" submits `2.50`, as native). Setting
  `value` syncs validity at once, so a submit right after it sees the new state.
- **Found and fixed:** an initial `null` for the reflected `defaultValue` queued a reflection that
  later rewrote the author's attribute ("2.50" became "2.5"); the property is now an accessor whose
  stored value starts `undefined` (Slider's `undefined` default never had this).
- **Chromium tree (CDP):** `spinbutton "Adults"` (value 1, min 1, max 8, described "1 to 8") between
  `button "Remove adult"` (disabled, from `aria-disabled` at the minimum) and `button "Add
adult"`; `spinbutton "Nights"` (label attribute); read-only "Weight" with both buttons disabled;
  the disabled spinbutton and buttons disabled. CDP reports `valuemin=0 valuemax=0` when no limits
  are set, for a plain native number field and an ARIA spinbutton too, so it is CDP's way of saying
  "none" (**verify** what screen readers read, Stage 9). `aria-valuetext` isn't reported by CDP
  (asserted in the DOM).
- **Tests (33, passing in Chromium, Firefox, and WebKit):** the native role and name (slot,
  attribute); limits only when set, `step` and `any`; value text; hint and tooltip descriptions;
  `error`; no invalid state before interaction; validity from the native field (required, both
  limits, the step); a submit attempt showing the message; the buttons' names, Tab order,
  `aria-controls`, icons; renamed buttons; `aria-disabled` at each limit and read-only, native
  `disabled` while disabled; `no-buttons`; a disabled fieldset; `inputmode`; the status region;
  forwarded field attributes; no `role` or `aria-*` on the host; values (number or `null`, not
  clamped, typed text), the form value as text, nothing without a name or disabled, reset and
  restore, the default attribute untouched; the page step; axe for seven variants. Full suite 1273
  in Chromium and WebKit, Firefox 1271 and the two drag tests skipped.

## Stage 5 results (2026-11-30)

One test per keyboard row, with real key events in Chromium, Firefox, and WebKit:

| Key                  | Tests                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Up / Down            | Native steps, `input` then `change` each; at a limit nothing changes or fires                                                               |
| Home / End           | To the limits; without one, and with Shift, they stay text keys (not prevented); a maximum off the step goes to the last step below it      |
| Page Up / Page Down  | The page step within the limits; ten steps without limits; `page-step`; an empty field starts from 0 into the limits (as native `stepUp()`) |
| Text editing, typing | Typing keeps the text; letters as each engine does (Chromium and WebKit drop them; Firefox keeps them, `badInput`)                          |
| Enter                | Submits through a native default button and a `<minnow-button type="submit">`; doesn't submit a form of two fields with no button           |
| Modifiers, read-only | Not handled                                                                                                                                 |
| Tab                  | One stop, the field; the buttons are skipped                                                                                                |

Also: Firefox's stray `change` after a Minnow-set value doesn't reach the host; decimal steps
without floating-point noise; `stepUp()` / `stepDown()` within the limits, no events.

**Buttons (decision E):** a mouse press steps once, keeps focus in the field (or moves it there
from elsewhere), and fires `input` then `change`; at a limit or read-only it does nothing; an
empty field goes to the minimum or one step from 0; `step="any"` moves by 1. Touch presses keep
their default, so a touch screen reader's focus stays on the button.

**Announcements (decision F):** a press with focus outside the field (a touch screen reader on a
button) puts the new value, or its words, in the status region (cleared, then set a frame later,
as Copy Button); with focus in the field nothing is announced there.

**Mouse wheel (decision H), measured** with Playwright's real wheel in all three engines: making
the focused field read-only for that one event keeps Chromium from stepping and lets the page
scroll everywhere; canceling the wheel event would stop the scroll too. The tests check the guard
with a synthetic wheel (the test runner has no wheel): read-only during the event, restored after,
a read-only field left read-only, an unfocused field left alone.

**Found and fixed (Input too):** Enter's implicit submission clicked a `<minnow-button
type="submit">` host, but the button acts only on clicks on its inner `<button>`, so nothing
submitted. The shared text field now clicks the inner button. New tests in both files (Input 68).

**Totals:** 60 tests in the file; full suite 1301 in Chromium and WebKit, Firefox 1299 and the two
drag tests skipped.

## Stage 6 results (2026-11-30)

- **Shared field look:** the field, label, hint, error, focus ring (on the field while the number
  field has focus), hover, read-only, disabled, user-invalid, and forced-colors rules are the
  shared text field's (Stage 4), so Spinbutton and Input look the same.
- **Spinbutton's own:** the field is `--minnow-spinbutton-inline-size` wide, falling back to a new
  global `--minnow-size-spinbutton` (10rem, in `tokens.css` and the theming guide), never wider
  than its container, while the label and hint keep the full width; the engines' spin arrows are
  hidden; the number is centered in tabular figures; the − / + buttons use the text color
  (`--minnow-spinbutton-button-fg`) and, when unavailable (`aria-disabled` at a limit or
  read-only), the disabled color; ButtonText in forced colors. In right-to-left the − button sits
  at the inline start, on the right. No motion beyond the shared edge-color ease.
- **Tokens (decision L):** 25 `--minnow-spinbutton-*` tokens, each falling back to the matching
  Input token, then Input's semantic fallback; all documented with `@cssprop`. No raw values (the
  status region's 1px is the visually-hidden technique, as Copy Button's).
- **Contrast** (measured in the tests, light and dark): field edge and error edge 3:1 or more
  against the page; the number 4.5:1 on the field; both buttons 3:1 on the field; label, hint, and
  error text 4.5:1; focus ring 3:1. Unavailable buttons use the disabled color (exempt, WCAG 1.4.11).
  **Target size:** both buttons and the field are at least 24 × 24.
- **Looked at** in Chromium, Firefox, and WebKit (Playwright screenshots, light and dark): the label
  and hint, the − at the minimum shown unavailable, a unit in `end`, the focus ring after Up, the
  error state with its icon, right-to-left, disabled; the three engines draw it the same.
- **Tests (11 new, 71 in the file, passing twice in Chromium, Firefox, and WebKit):** contrast in
  light and dark; the default width, a narrow container, and the width token; 24px targets; the
  focus ring on the field; unavailable buttons' color; right-to-left order; tokens with Input's as
  fallback, and Input still themed by its own tokens; forced colors; axe in dark.
- **Test fix found here:** two earlier tests called `requestSubmit()` on an invalid form; Firefox
  then shows its validation bubble, which stays and takes the next mouse click, so a later pointer
  test missed in Firefox. They now call `checkValidity()`, which fires the same `invalid` event
  without the bubble.
- **Full suite:** 1312 in Chromium and WebKit, Firefox 1310 and the two drag tests skipped.

## Stage 7 results (2026-11-30)

87 tests in `spinbutton.test.ts`, passing twice in Chromium, Firefox, and WebKit; the full suite
is 1328 in Chromium and WebKit (Firefox 1326 and the two native drag tests skipped in a background
tab).

| Spec row               | Tests                                                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role, value            | native `type="number"`; `value` as a number or `null`, not clamped; typed text; the default and its attribute as written; restore, including text that isn't a number                                                             |
| Minimum, maximum, step | only when set; bad attributes read as none (step as 1); `any`; limits and step in validity                                                                                                                                        |
| Value text             | `valueFormatter` → `aria-valuetext`; none without it or while empty                                                                                                                                                               |
| Name                   | label slot, `label` attribute, an external `<label for>` (focuses the field)                                                                                                                                                      |
| Description            | hint, error, then a tooltip                                                                                                                                                                                                       |
| Invalid, error message | not before interaction; after a committed out-of-range entry or a validity check; `error`; `setCustomValidity()` and `error`'s precedence; `reportValidity()`                                                                     |
| Disabled, read-only    | the field and buttons; an ancestor fieldset; read-only focusable, submitted, not changed by keys or buttons                                                                                                                       |
| Buttons                | names, Tab order, `aria-controls`, icons, `aria-disabled`, `no-buttons`, presses, focus, announcements; drawn − first and + last with the input first in the DOM                                                                  |
| Keyboard (each row)    | Stage 5 table                                                                                                                                                                                                                     |
| Events                 | typing: `input` (composed) per character, `change` (not composed) on leaving; keys and buttons: `input` then `change`; none for changes in code                                                                                   |
| Form                   | the text as submitted; nothing without a name or disabled; reset; restore; Enter                                                                                                                                                  |
| Methods                | `stepUp` / `stepDown`, `select()`, `focus()`                                                                                                                                                                                      |
| Styling                | Stage 6                                                                                                                                                                                                                           |
| axe                    | 12 variants: label slot and hint, label attribute, at a limit with renamed buttons, error, read-only with a unit, disabled, no buttons, dark, placeholder, right-to-left, a formatter with a unit, invalid after a validity check |

**Found and fixed:**

- **Focus went to the − button.** Delegated focus (`focus()`, an external `<label for>`) goes to the
  first focusable element in the shadow root, and the − button came before the input. The DOM
  order is now `start`, input, `end`, −, +, with the − button and `start` drawn first by CSS
  `order`; Chromium's tree now reads the spinbutton before its buttons.
- **`select()`** was in the approved API but missing; added.

## Stage 8 results (2026-11-30)

- **JSDoc and manifest:** every public property, attribute, method, event, slot, part, and token
  is documented; `npm run docs:manifest` lists no undocumented members. The shared text field's
  `formResetCallback` is now marked internal (it was listed for Input and Spinbutton). Public
  beyond the API table, and in the docs' API section: `valueText` (the formatter's words) and
  `effectivePageStep` (Slider has both).
- **Docs:** `spinbutton.docs.md` covers usage, "Spinbutton or something else?" (an Input with
  `inputmode="numeric"` for numbers that aren't quantities), nine examples (guests with renamed
  buttons and limits, words for the value with a unit, decimals and a page step, reacting to
  changes, a form with validation, without buttons, read-only and disabled, right-to-left,
  theming), the keyboard table, the API, accessibility notes, known limits, and do/don't.
- **Site:** listed under Form controls after Slider, with an illustration; removed from Planned; the
  home page counts twenty-one built, twelve planned. `--minnow-size-spinbutton` is in the theming
  guide (`docs/guides/theming.md`). `npm run docs:build` succeeds.
- **Examples checked** on the docs site (Chromium, 1440px): all nine render with their values
  ("3 nights" as the words); + on the tickets example updated the total ($75); submitting the
  rooms form empty showed "Please fill out this field." and didn't submit; with 2 it submitted
  `rooms=2`; axe reports no violations in the examples in light or dark.
- **Changeset:** `.changeset/spinbutton.md` (minor), including Input's shared field and its Enter
  fix with a `<minnow-button>` default button.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` 1328 in Chromium and WebKit, Firefox 1326 and the two native drag tests
skipped (background tab); `npm run typecheck` clean; `npm run lint` clean for Minnow's files
(Prettier warns only about `.impeccable/config.json` and `.impeccable/hook.cache.json`, design-tool
files outside the library); `npm run build` succeeds; `npm run docs:manifest` gives the same file
twice.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met (fixed) | APG Spinbutton pattern and the Quantity example (read 2026-11-30). Four deviations from the build were missing and are added (native `disabled` buttons while disabled, the − button after the input in the DOM, `change` only after `input`, a mouse press moving focus to the field); the flagged risks' statuses were brought up to date |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Branch A: a native `<input type="number">` carries the role, value, limits (only when set), name, description, and invalid state; ARIA only for `aria-valuetext`, the buttons' `aria-controls` / `aria-disabled`, and the status region; nothing on the host (tested). Chromium's tree via CDP matches                                      |
| Every APG key is implemented and tested                                             | Met         | Up, Down, Home, End, Page Up, Page Down, text editing, and Enter, with real key events in three engines (Stage 5)                                                                                                                                                                                                                           |
| Focus is visible, never lost, and restored where required                           | Met (fixed) | The field's ring while the number field has focus; one Tab stop; a mouse press on a button keeps or moves focus to the field. Found in Stage 7: delegated focus landed on the − button; fixed with the DOM order                                                                                                                            |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 12 axe variants in three engines; the nine docs examples in light and dark: no violations                                                                                                                                                                                                                                                   |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `demos/spinbutton-example.html` are ready; every result cell is empty. It also settles whether VoiceOver on iOS adjusts a number field and what is read for a field without limits (CDP shows 0 and 0)                                                                                                                |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 25 tokens through Input's then semantic tokens (decision L) and a new `--minnow-size-spinbutton`; the status region's 1px is the visually-hidden technique; 11 parts documented; forced colors and RTL tested; only the shared edge-color ease, which reduced motion turns off                                                              |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Form: the text as submitted, required and limits, custom validity, reset, restore, Enter (Stages 4, 5, 7). The plain-HTML test page is run in Stage 9                                                                                                                                                                                       |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json` (the shared field's reset callback now internal); nine examples cover limits and renamed buttons, words, decimals, events, a form with validation, no buttons, read-only and disabled, RTL, tokens                                                                                              |
| No breaking change without a changelog entry                                        | Met         | New component; Input's move onto the shared field keeps its API (manifest attributes unchanged), and its Enter fix with a `<minnow-button>` default button is in `.changeset/spinbutton.md` (minor)                                                                                                                                         |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a Spinbutton row; All (delegated focus) and All (reflected properties) rows; Input's shared field and `<minnow-button>` default; two testing notes                                                                                                                                          |

**Also open for the reviewer to accept:** two public read-only helpers beyond the API table
(`valueText`, `effectivePageStep`; Stage 8), and the departures above.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `demos/spinbutton-example.html` was generated on 2026-11-30 from the nine
   examples in `spinbutton.docs.md`, in order. Each example has an `<h2>` label under the page's
   `<h1>`; a "Start here" field at the top and an "End here" field at the bottom give Tab fixed
   points. If the docs examples change, regenerate it the same way. The build agent couldn't serve
   this page (local servers are blocked for it), so open it once and check that the fields render;
   the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/spinbutton-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (the scenarios start from the examples' values).

On a Mac keyboard, Page Up is `fn+Up Arrow`, Page Down `fn+Down Arrow`, Home `fn+Left Arrow`, and
End `fn+Right Arrow`.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Screen readers word spinbuttons
differently ("spin button", "stepper", "incrementable", "edit"), so record exactly what is spoken.
A row passes when the name, the role, and the value (or its words) are conveyed, and each change
is spoken. Extra or wrong includes:

- "minimum 0, maximum 0" (or similar) on a field with no limits: Chromium's tree shows 0 and 0
  there (Stage 4); record what is actually said
- the number read where words are given ("3" instead of "3 nights")
- a change from a button press announced twice (the status region and the field), or not at all
- the "−" and "+" icons read as text ("minus", "plus") instead of the buttons' names
- the buttons reached by Tab

### Scenarios (same for every pairing)

| #   | Element (example)                                            | Must convey                                                                                                                                |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | "default": Tab from "Start here"                             | Group "Guests" (if groups are announced); "Adults", spinbutton, 1, hint "1 to 8"; the limits if the screen reader reads them               |
| S2  | "default", Adults: Up Arrow twice, Down Arrow once           | Each change spoken: 2, 3, 2                                                                                                                |
| S3  | "default", Adults: End, Home; then Down Arrow                | 8, then 1; Down at 1: nothing new                                                                                                          |
| S4  | "default": reading mode past Adults                          | "Remove adult", button, unavailable/dimmed (at 1); "Add adult", button; activate "Add adult": 2 is announced                               |
| S5  | "words": Tab to "Length of stay"; Up Arrow                   | "Length of stay", spinbutton, "3 nights"; then "4 nights"                                                                                  |
| S6  | "decimals": Tab to "Parcel weight"; Up Arrow; Page Up        | 2.5, hint "Up to 50 kg, in half kilograms."; then 3; then 8                                                                                |
| S7  | "events": Tab to "Tickets"; Up Arrow                         | "Tickets", 2; then 3 (the total below changes on screen; it isn't announced, as the docs say)                                              |
| S8  | "form": Tab to "Rooms", to "Check availability"; Enter; back | "Rooms", spinbutton, required, empty, hint; after the failed submit, on the field: invalid, "Please fill out this field." (wording varies) |
| S9  | "no-buttons": Tab to "Year"; reading mode around it          | "Year", spinbutton, 2026; no buttons                                                                                                       |
| S10 | "states": Tab and reading mode                               | "Included bags", read-only, 2 (a Tab stop), its buttons unavailable; "Extra bags", unavailable/dimmed, 0 (not a Tab stop)                  |
| S11 | "rtl": Tab to the Arabic field; Up Arrow                     | "عدد الضيوف" (Arabic voice if installed), 2; then 3                                                                                        |
| S12 | "theming": Tab to "Quantity"                                 | "Quantity", spinbutton, 12                                                                                                                 |
| S13 | Tab from "Start here" to "End here"                          | One stop per enabled field (read-only included), "Check availability"; no buttons                                                          |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves to each field (NVDA switches to
focus mode in an edit field); in browse mode, `H` moves to each example's heading and `B` to the
next button.

| #   | Steps                                                                            | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                                        |                     |        |
| S2  | `Up Arrow` twice, `Down Arrow`                                                   |                     |        |
| S3  | `End`, `Home`, `Down Arrow`                                                      |                     |        |
| S4  | `NVDA+Space` for browse mode; `B` to "Remove adult", `B` to "Add adult"; `Enter` |                     |        |
| S5  | `Tab` to "Length of stay"; `Up Arrow`                                            |                     |        |
| S6  | `Tab` to "Parcel weight"; `Up Arrow`; `Page Up`                                  |                     |        |
| S7  | `Tab` to "Tickets"; `Up Arrow`                                                   |                     |        |
| S8  | `Tab` to "Rooms", `Tab`, `Enter`, `Shift+Tab`                                    |                     |        |
| S9  | `Tab` to "Year"; browse mode `Down Arrow`                                        |                     |        |
| S10 | `Tab` to "Included bags"; browse mode `Down Arrow` to "Extra bags"               |                     |        |
| S11 | `Tab` to the Arabic field; `Up Arrow`                                            |                     |        |
| S12 | `Tab` to "Quantity"                                                              |                     |        |
| S13 | Reload; click "Start here"; `Tab` repeatedly to "End here"                       |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row), so "Check availability" is a
Tab stop. `VO` = `Control+Option`. Keys with `fn` as listed under "Test page".

| #   | Steps                                                            | Actual announcement | Result |
| --- | ---------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                        |                     |        |
| S2  | `Up Arrow` twice, `Down Arrow`                                   |                     |        |
| S3  | `fn+Right`, `fn+Left`, `Down Arrow`                              |                     |        |
| S4  | `VO+Right Arrow` to "Remove adult", then "Add adult"; `VO+Space` |                     |        |
| S5  | `Tab` to "Length of stay"; `Up Arrow`                            |                     |        |
| S6  | `Tab` to "Parcel weight"; `Up Arrow`; `fn+Up`                    |                     |        |
| S7  | `Tab` to "Tickets"; `Up Arrow`                                   |                     |        |
| S8  | `Tab` to "Rooms", `Tab`, `Return`, `Shift+Tab`                   |                     |        |
| S9  | `Tab` to "Year"; `VO+Right Arrow`                                |                     |        |
| S10 | `Tab` to "Included bags"; `VO+Right Arrow` to "Extra bags"       |                     |        |
| S11 | `Tab` to the Arabic field; `Up Arrow`                            |                     |        |
| S12 | `Tab` to "Quantity"                                              |                     |        |
| S13 | Reload; click "Start here"; `Tab` repeatedly to "End here"       |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to
activate. The open question (Stage 1, **verify**): does VoiceOver offer a number field as
"adjustable" (swipe up and down), or only as a text field? Record which. Either way the − and +
buttons must work with a double-tap, and announce the new value. Keys are "n/a"; S13 is "n/a".

| #   | Steps                                                                     | Actual announcement | Result |
| --- | ------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Adults"                                                         |                     |        |
| S2  | Swipe up twice, down once (if adjustable; else "n/a")                     |                     |        |
| S3  | n/a (no Home / End); double-tap the field: which keyboard opens?          |                     |        |
| S4  | Swipe to "Add adult"; double-tap; then to "Remove adult"; double-tap      |                     |        |
| S5  | Swipe to "Length of stay"; swipe up (if adjustable)                       |                     |        |
| S6  | Swipe to "Parcel weight"; double-tap it: a keyboard with a decimal point? |                     |        |
| S7  | Swipe to "Increase" after "Tickets" (the + button); double-tap            |                     |        |
| S8  | Swipe to "Check availability"; double-tap; swipe back to "Rooms"          |                     |        |
| S9  | Swipe to "Year"                                                           |                     |        |
| S10 | Swipe to "Included bags", then "Extra bags"                               |                     |        |
| S11 | Swipe to the Arabic field; double-tap its + button ("زيادة")              |                     |        |
| S12 | Swipe to "Quantity"                                                       |                     |        |
| S13 | n/a on touch (record "n/a")                                               |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                                       | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each field 10rem wide with − at the start and + at the end, the number centered, no engine spin arrows; same look as Input's field; light and dark themes                                                          |        |      |         |                |              |
| Buttons            | Clicking − and + steps once; focus stays in (or moves to) the field; at a limit the button looks unavailable and does nothing; hover background on devices that hover                                              |        |      |         |                |              |
| Keys               | Up / Down a step; Page Up / Page Down a tenth of the range ("Parcel weight": `page-step` 5); Home / End to the limits; in "Length of stay" (no maximum) End moves the caret instead; a key at a limit does nothing |        |      |         |                |              |
| Mouse wheel        | Click into "Quantity", then scroll the page with the wheel over it: the page scrolls and the number doesn't change (Chrome changed it before Minnow's guard)                                                       |        |      |         |                |              |
| Typing             | Type "1a2" in "Quantity": Chrome, Edge, Safari show 12; Firefox keeps "1a2" and shows the field invalid on leaving it. Type "2,5" in "Parcel weight": note what happens                                            |        |      |         |                |              |
| Validation         | "Rooms" empty + "Check availability": not submitted, the message under the field, red edge; Enter in "Rooms" with 2 submits                                                                                        |        |      |         |                |              |
| Mobile keyboards   | iOS: "Quantity" opens a number pad; "Parcel weight" a pad with a decimal point. Others: "n/a"                                                                                                                      |        |      |         |                |              |
| Focus ring         | Tabbing to a field draws a ring around the whole field, buttons included                                                                                                                                           |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Field edge, number, buttons, unavailable buttons (GrayText), focus ring visible. Others: record "n/a"                                                 |        |      |         |                |              |
| RTL                | The Arabic field: − on the right, + on the left, label on the right                                                                                                                                                |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: fields shrink to fit, buttons stay 24px or larger, nothing overflows sideways                                                                        |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Later changes (2026-11-30): a visible `label`

The `label` attribute is now the visible label, as plain text, instead of an invisible name
(CLAUDE.md section 6, Labels, approved 2026-11-30). It is the label slot's fallback content, so
the slot, for markup, wins when both are set, and either way the same element names the
control: the shadow `<label for>`. `aria-label` is no longer set. The new `hide-label` attribute hides the label
visually and keeps it as the name. Tests changed and added for both; docs examples that meant an
invisible name now add `hide-label`. Chromium's tree (CDP) names the control from the fallback
text, and with `hide-label`.

## Later changes (2026-11-30): a `hint` attribute

A `hint` attribute gives the hint as plain text (CLAUDE.md section 6, Hints, approved
2026-11-30). It is the `hint` slot's fallback content, so the slot, for markup, wins when both are
set, and either way the same element is shown and describes the field. Three tests: the attribute
shown and describing, the slot winning (and no hint with neither), and setting or clearing it
later.

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Element name.** **`<minnow-spinbutton>`**, the APG and backlog name. Alternative:
  `<minnow-number-field>`, plainer for authors.
- **B. Native element.** **`<input type="number">`**: native spinbutton role, value, limits, and
  validity (CLAUDE.md 3.2); Minnow adds the keys, buttons, and wheel guard. The engines' different
  handling of letters and commas is kept and documented (Firefox: invalid; Chromium and WebKit:
  dropped). Alternative: `<input type="text" role="spinbutton">` as APG's example, one behavior for
  typed text everywhere, but every key, value, and validity in script.
- **C. Value.** **`value` is a `number | null`** (`null` when empty or not a number), the
  `value` attribute the default; setting it doesn't clamp, as native (an out-of-range value is
  invalid). Alternative: a string, as native `value`.
- **D. Page keys.** **`page-step`, default a tenth of the range when both limits are set, else ten
  steps.** Home and End only with the matching limit (else they stay text keys). Alternative: no
  Page keys (APG's example).
- **E. Buttons.** **− at the field's inline start and + at its end, named by `decrement-label` /
  `increment-label` ("Decrease" / "Increase"), `tabindex="-1"`, `aria-disabled` at a limit;
  `no-buttons` hides them.** A press keeps focus in the field when it's there (as Input's clear
  button), and moves focus to the field when it isn't (a mouse press), so keys follow.
  Alternative: both buttons together at the end, stacked (a common desktop look; small targets).
- **F. Announcing button presses.** **A polite status region, only when focus isn't in the field**
  (a touch screen reader on a button). Alternative: always (risks a double announcement), or never.
- **G. Value words.** **`valueFormatter(value)` → `aria-valuetext`**, spoken only; the field shows
  the number. No `value-text` attribute (it would go stale as the user types).
- **H. Mouse wheel.** **A focused field ignores the wheel** (cancels Chromium's change; the page
  scrolls). Alternative: leave each engine's behavior.
- **I. Decimals.** **`inputmode` `decimal` when the step or minimum has a fraction, else
  `numeric`; a dot is the decimal point (documented); no comma handling.** Alternative: accept a
  comma and convert it (only possible with decision B's alternative).
- **J. Shared code with Input.** **Move Input's implicit submission, its description and error
  wiring, its user-invalid rule, and its field styles into internal modules
  (`src/internal/text-field.ts`, `src/internal/text-field.styles.ts`), and switch Input to them in
  this build**, with Input's 67 tests as the check. Alternative: copy them (two places to fix).
- **K. Out-of-range text.** **Kept and invalid, as native; no clamping on blur.** Alternative:
  clamp to the limits on blur (and on Enter), which changes what the user typed.
- **L. Tokens.** **Fall back to Input's tokens, then the semantic ones**, so one theme covers both
  fields; a new global `--minnow-size-spinbutton` for the default width. Alternative: semantic
  fallbacks only.
