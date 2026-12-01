# `minnow-input` specification

**Status:** Stage 8 done 2026-11-29; Stage 9 plan and test page ready (`input-example.html`), manual pass next
**Approval:** Kelsey Jackson, 2026-11-29, in chat: "Approve as drafted" (decisions A–M, each
the recommended option). Earlier the same day: the CLAUDE.md section 1 exception (Input) and
section 9 row 15 ("Apply and start Stage 1"), and the scope, single-line text types only.

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-29 with Playwright in Chromium, Firefox, and
WebKit (a form-associated test element with a shadow `<input>`, `delegatesFocus`, and slots).

## Scope

One element, `<minnow-input>`, for single-line text entry: `type` of `text` (default), `email`,
`url`, `tel`, `password`, or `search`. Out of scope (decided in chat, 2026-11-29):

- `number`: Spinbutton (backlog 22) owns numeric entry and its keys.
- Multi-line text: a separate Textarea later (not in the backlog yet).
- Date, time, color, range, file, checkbox, radio: other components or native elements.
- `list` / `<datalist>` suggestions: Combobox (backlog 30). `list` is an IDREF and can't reach a
  `<datalist>` outside the shadow root (CLAUDE.md section 5, All).

## APG pattern link

- Pattern: **none.** The [APG patterns index](https://www.w3.org/WAI/ARIA/apg/patterns/) has no
  text field pattern (it was read for Card on 2026-11-29; a single-line textbox is a native
  control, not a composite widget). Like Card (CLAUDE.md 3.1), this spec links what its parts
  follow and lists what it does not do.
- Guidance it follows instead (**verify**: cited, not re-read for this draft):
  - [WAI-ARIA 1.2 `textbox` role](https://www.w3.org/TR/wai-aria-1.2/#textbox) and
    [HTML-AAM](https://www.w3.org/TR/html-aam-1.0/): `<input type=text|email|url|tel|password>`
    maps to `textbox`; `type=search` maps to `searchbox`; `password` has no role in some
    mappings and is exposed as a protected textbox by the platform.
  - [WAI Forms tutorial](https://www.w3.org/WAI/tutorials/forms/): visible labels, instructions
    tied to the field, validation messages tied to the field and said in words.
  - WCAG 2.2: 1.3.1 (label and description programmatic), 1.3.5 (`autocomplete` for personal
    data), 1.4.3 / 1.4.11 (text and field-edge contrast), 2.5.8 (24 × 24 target), 3.3.1 and
    3.3.3 (errors identified and described in text), 3.3.2 (labels or instructions), 4.1.2.
  - [Providing accessible names and descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/):
    a placeholder is not a label.
- Native element: `<input>` with one of the six types above.
- What the native element already does: the `textbox` / `searchbox` role and its states
  (`disabled`, `readonly`, `required`, `invalid` when user-invalid), all text editing keys,
  selection and clipboard, IME composition, spellcheck, the right mobile keyboard per `type` /
  `inputmode` / `enterkeyhint`, autofill and password managers (when the field is in the
  document's form, see Flagged risks), constraint validation (`required`, `minlength`,
  `maxlength`, `pattern`, type mismatch for `email` and `url`), implicit form submission on Enter,
  and the `input` (composed) and `change` (not composed) events.
- Where browsers diverge:
  - **Escape in `type=search`** clears the value in Chromium and Firefox, and does nothing in
    WebKit (**measured**: native and shadow `<input type=search>`).
  - **The search clear button** (×) is drawn by Chromium and WebKit, not Firefox, and is styled
    with engine pseudo-elements (`::-webkit-search-cancel-button`) **verify**.
  - **Password reveal**: Edge draws its own reveal button (`::-ms-reveal`); others don't
    **verify**.
  - **Autofill styling**: each engine paints autofilled fields its own color (`:autofill`)
    **verify**.
  - **iOS zoom**: Safari on iOS zooms the page when a focused field's font size is below 16px
    **verify** (well known; Stage 9 check).

## The gap over native `<input>` (required by the CLAUDE.md section 1 exception)

A plain `<input>` already has the semantics and keys. Minnow's Input earns its place only by
what an author must otherwise wire up by hand, every time:

1. **Label, hint, and error wired up.** One element takes a visible label, hint text, and an
   error message, and connects them for assistive technology: the label names the field, the
   hint and the current error describe it, with no IDs, `for`, or `aria-describedby` to write.
   Authors get this wrong often (placeholder as label, error text not tied to the field).
2. **Error timing.** The field shows its error state and message only once the user has had a
   chance: after they leave a field they changed, or after a submit attempt, not on page load
   or while typing the first character (the `:user-invalid` model, CLAUDE.md section 5,
   form-associated hosts row). Native shows nothing styled unless the author writes
   `:user-invalid` CSS, and its bubble message disappears.
3. **Custom error text that stays.** A `error` message the author sets (server-side errors,
   "this username is taken") is shown under the field and read with it, and sets
   `setCustomValidity`, so the form won't submit while it is set.
4. **Adornments.** `start` / `end` slots for an icon, a currency symbol, a unit, or a button
   (password reveal, clear) inside the field's border, with clicks on the field area focusing
   the input.
5. **Consistent look from tokens**, including focus, hover, disabled, read-only, invalid, and
   forced colors, the same in every engine (native fields differ in height, padding, and
   autofill color).

If Stage 2 can't deliver 1–3 without regressing native behavior (autofill, implicit submission),
the exception says to drop the component; see Flagged risks for the two that decide this.

### Prior art

Not re-read for this draft (**verify** all three).

| Library     | Element                                         | Label / hint / error                                                        | Notes                                                                                                |
| ----------- | ----------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Web Awesome | `<wa-input>`, form-associated, shadow `<input>` | `label` and `hint` attributes and slots; no built-in error message          | Clear and password-toggle buttons built in; `with-clear`, `password-toggle`                          |
| Spectrum WC | `<sp-textfield>`                                | Label is a separate `<sp-field-label for>`; help text in a `help-text` slot | Invalid and valid states with icons                                                                  |
| Material    | `<md-outlined-text-field>`                      | Floating label (`label`), `supporting-text`, `error-text`                   | Floating labels shrink into the border; low contrast and motion are common complaints of that design |

## Deviations

No APG pattern, so these are decisions about what Input does not do, with reasons.

| Decision                                               | Reason                                                                                                                                             | Source / evidence                         |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| No floating label; the label is always above the field | A floating label hides inside the field until focus, shrinks to small text, and is often taken for a placeholder                                   | WAI Forms tutorial, labels **verify**     |
| Placeholder allowed but never the name                 | A placeholder vanishes on typing and usually fails 4.5:1; the name always comes from the label                                                     | APG names and descriptions **verify**     |
| No `number`, multi-line, or `list`                     | Scope (above)                                                                                                                                      | Chat, 2026-11-29                          |
| Escape in `type=search` clears in every engine         | Matches Chromium and Firefox; WebKit does nothing. Only when there is something to clear, so Escape still reaches a dialog when the field is empty | **measured**; decision F                  |
| Error shown on user-invalid only                       | WCAG 3.3.1 needs errors identified; showing them before the user acts is noise                                                                     | HTML `:user-invalid`; CLAUDE.md section 5 |

## Roles, states, and properties

All on the shadow `<input>` (branch A: a native element exists, CLAUDE.md 3.3). Nothing on the
host.

| Item                    | Value(s)                                                | Set on           | Driven by                                                                           | Requirement                             |
| ----------------------- | ------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| Role                    | `textbox`; `searchbox` for `type=search`                | shadow `<input>` | `type`                                                                              | HTML-AAM (native)                       |
| Name                    | The label                                               | shadow `<input>` | `<label for>` in the shadow root around the `label` slot, or `label` → `aria-label` | 1.3.1, 4.1.2; **measured** in Chromium  |
| Description             | Hint, then the error message when shown                 | shadow `<input>` | `aria-describedby` to shadow wrappers of the `hint` slot and the error text         | 1.3.1, 3.3.1; **measured** for the hint |
| Required                | `required`                                              | shadow `<input>` | `required`                                                                          | native                                  |
| Disabled                | `disabled`                                              | shadow `<input>` | `disabled`, or a disabled fieldset (CLAUDE.md section 5)                            | native                                  |
| Read-only               | `readonly`                                              | shadow `<input>` | `readonly`                                                                          | native                                  |
| Invalid                 | `aria-invalid="true"` only while user-invalid           | shadow `<input>` | validity plus "user has interacted or tried to submit"                              | 3.3.1                                   |
| Autocomplete purpose    | `autocomplete` token                                    | shadow `<input>` | `autocomplete`                                                                      | 1.3.5                                   |
| Error message (visible) | Text under the field, with a non-color indicator (icon) | shadow element   | `error`, or the browser's message once user-invalid                                 | 3.3.1, 3.3.3, 1.4.1                     |

`aria-errormessage` is not used: support across screen readers is weaker than
`aria-describedby` **verify**; the error is added to the description instead.

## Keyboard

All native, except the two marked. No APG table exists; these are the native field's keys that
Input must not break, plus Enter, which a shadow field loses.

| Key                                                                               | Action                                                                                  | Provided natively?                                                                                  | Test                               |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Tab / Shift+Tab                                                                   | Moves focus into and out of the field (one stop; adornment buttons are their own stops) | Yes, with `delegatesFocus`                                                                          | Stage 5                            |
| Characters, Backspace, Delete, arrows, Home, End, selection keys, clipboard, undo | Edit text                                                                               | Yes                                                                                                 | Stage 5 (spot checks)              |
| Enter                                                                             | Submits the form (implicit submission)                                                  | **No**: a shadow `<input>` has no form owner, so Enter submits nothing in any engine (**measured**) | Stage 5; **implemented**           |
| Escape (`type=search`, field not empty)                                           | Clears the value                                                                        | Chromium, Firefox: yes; WebKit: no (**measured**)                                                   | Stage 5; **implemented** in WebKit |

Implicit submission follows the HTML rules **verify**: Enter clicks the form's default button
(its first submit button) if it has one; with no submit button, it submits only when the form
has a single field that blocks implicit submission. It never fires while composing text (IME:
`event.isComposing`).

## Focus rules

- Focusable element: the shadow `<input>`, through `delegatesFocus` on the host (**measured**:
  `host.focus()` focuses the input in all three engines). One Tab stop, plus one for each
  focusable adornment (a reveal button).
- Clicking anywhere on the field's box (padding, a decorative adornment) focuses the input, as a
  click on a native field's padding does.
- Removal: nothing inside is removed while focused, except a clear button, which hands focus to
  the input when it empties the field.
- Disabled while focused: behaves like a native field (CLAUDE.md 3.5 exception); docs tell
  authors to move focus first.
- Indicator: `:focus-visible` style on the field's box (the host or base part, via
  `:focus-within`), 3:1 against the surface; never removed.

## Flagged risks

| Source (section 5 row or "new")         | Difficulty                                                                                                                                                                                       | Mitigation                                                                                                                                                                                                                                                              | Status                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| All                                     | IDREFs can't cross the shadow boundary                                                                                                                                                           | Label, hint, and error live in the input's shadow root (slots inside shadow wrappers), so `for` and `aria-describedby` stay in one tree (**measured** in Chromium). External descriptions use the description controller                                                | Planned                   |
| All (testing)                           | The accessibility tree can be read only in Chromium (CDP)                                                                                                                                        | CDP for name, role, description, required, invalid; Firefox and WebKit in Stage 9                                                                                                                                                                                       | Planned                   |
| Checkbox (label association)            | An external `<label for="host">` focuses but does not name the inner input (until Reference Target ships)                                                                                        | The `label` slot or `label` attribute is the supported way; docs say so; tested                                                                                                                                                                                         | Planned                   |
| Checkbox, Switch (events)               | Native `change` is not composed and stops at the shadow root                                                                                                                                     | Host dispatches a native-shaped `change` after the inner one; `input` passes through (composed)                                                                                                                                                                         | Planned                   |
| Button (implicit submission)            | Enter in a shadow `<input>` submits nothing (**measured**, all engines)                                                                                                                          | Handle Enter: default button's `click()` or `requestSubmit()` per the HTML rules (`form-actions.ts`), never during IME composition                                                                                                                                      | Planned                   |
| All form-associated                     | `formDisabledCallback` dropped before the first render                                                                                                                                           | `fieldset-disabled.ts` in `willUpdate` (CLAUDE.md section 5)                                                                                                                                                                                                            | Planned                   |
| Form-associated hosts (Switch, Select)  | Chromium exposes a form-associated host as invalid before any interaction                                                                                                                        | `internals.ariaInvalid = 'false'` until user-invalid                                                                                                                                                                                                                    | Planned                   |
| new: **autofill and password managers** | Browsers and password managers find fields by walking the document; an `<input>` in a shadow root may not be offered autofill, may not trigger "save password", and may not be filled **verify** | Can't be tested in Playwright. Stage 9 checks Chrome, Safari, and Firefox autofill (name, email, address) and two password managers. If it fails for `password`, docs recommend a native `<input>` for sign-in forms, or the component is reconsidered (exception gate) | **Decides the exception** |
| new: autocomplete and restore           | Back/forward cache and session restore refill native fields; a custom element needs `formStateRestoreCallback`                                                                                   | Implement restore through `form-control.ts`; tested with a reload in Stage 7 where the runner allows                                                                                                                                                                    | Planned                   |
| new: iOS zoom                           | Safari on iOS zooms in when a field's font is under 16px **verify**                                                                                                                              | The field's font size token never goes below `1rem`; Stage 9 on iOS                                                                                                                                                                                                     | Planned                   |
| new: engine chrome                      | Search clear (×), Edge's password reveal, and autofill colors differ by engine **verify**                                                                                                        | Decide in Stage 2 whether to hide engine buttons and offer Minnow's own (decisions E and F); autofill color left to the engine, with the field's border still visible                                                                                                   | Open                      |
| new: error announcements                | A message that appears under the field isn't announced on its own; `aria-describedby` is read on the next focus                                                                                  | On submit, focus the first invalid field (the browser does this for native fields) so its description, with the error, is read; no live region by default **verify** behavior per screen reader in Stage 9                                                              | Planned                   |
| Description controller                  | `<minnow-tooltip for>` on the input needs the `[descriptionTarget]()` hook                                                                                                                       | Add the hook returning the shadow `<input>` (Button, Checkbox, Select have it)                                                                                                                                                                                          | Planned                   |

## Semantics placement decision

- Branch: **A, a native element in the shadow root** (CLAUDE.md 3.3). A shadow `<input>` carries
  the role, name, description, and states; nothing is set on the host. The host is
  form-associated (a labelable element) with `delegatesFocus`.
- Why: the native field supplies every key, IME, selection, spellcheck, and the mobile keyboard;
  Input only adds wiring around it.
- Accessible name, in order of precedence (same as Select and Meter):
  1. `label` attribute → `aria-label` on the input, for fields with no visible label.
  2. The `label` slot, inside a shadow `<label for="input">` (**measured** in Chromium).
  - An external `<label for="host-id">` focuses the field but does not name it (Checkbox row,
    CLAUDE.md section 5); the docs point to the slot.
- Description: the input's `ariaDescribedByElements` lists, in order, the shadow hint wrapper
  (around the `hint` slot) and the shadow error element, each only while it has content.
  Element reflection, not an `aria-describedby` string, because the description controller
  (`<minnow-tooltip for>`) appends to the same list (CLAUDE.md section 5, description controller
  row); Input sets its own entries through the controller's read-append-remove rule.
- Cross-tree relationships: none. Label, hint, error, and input share the shadow root; a tooltip
  reaches the input through the `[descriptionTarget]()` hook (shadow → ancestor tree, allowed).
- Form: host → owning `<form>` through `ElementInternals` (`FormControlMixin`).

## API

### Properties and attributes

| Property                                                          | Attribute                 | Type                                                            | Default           | Reflects | Native equivalent       | Description                                                                                                                                     |
| ----------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------- | ----------------- | -------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`                                                            | `type`                    | `'text' \| 'email' \| 'url' \| 'tel' \| 'password' \| 'search'` | `'text'`          | Yes      | `input.type`            | Any other value falls back to `text` (native does the same for unknown types)                                                                   |
| `value`                                                           | none                      | `string`                                                        | `defaultValue`    | n/a      | `input.value`           | Live value. Setting it fires no events (CLAUDE.md 6)                                                                                            |
| `defaultValue`                                                    | `value`                   | `string`                                                        | `''`              | Yes      | `input.defaultValue`    | Initial value, restored on form reset (decision K)                                                                                              |
| `name`                                                            | `name`                    | `string`                                                        | `''`              | Yes      | `input.name`            | From the shared mixin                                                                                                                           |
| `disabled`                                                        | `disabled`                | `boolean`                                                       | `false`           | Yes      | `input.disabled`        | From the shared mixin; also follows a disabled `<fieldset>`                                                                                     |
| `readOnly`                                                        | `readonly`                | `boolean`                                                       | `false`           | Yes      | `input.readOnly`        | Focusable and submitted, not editable; no validation                                                                                            |
| `required`                                                        | `required`                | `boolean`                                                       | `false`           | Yes      | `input.required`        |                                                                                                                                                 |
| `minLength` / `maxLength`                                         | `minlength` / `maxlength` | `number`                                                        | `-1`              | Yes      | same                    |                                                                                                                                                 |
| `pattern`                                                         | `pattern`                 | `string`                                                        | `''`              | Yes      | `input.pattern`         |                                                                                                                                                 |
| `placeholder`                                                     | `placeholder`             | `string`                                                        | `''`              | Yes      | `input.placeholder`     | Example only, never the name; 4.5:1 text color                                                                                                  |
| `autocomplete`                                                    | `autocomplete`            | `string`                                                        | `''`              | Yes      | `input.autocomplete`    | WCAG 1.3.5 tokens; see Flagged risks (autofill)                                                                                                 |
| `inputMode`                                                       | `inputmode`               | `string`                                                        | `''`              | Yes      | `inputMode` (global)    | Mobile keyboard. Forwarded, not applied to the host (decision M)                                                                                |
| `enterKeyHint`                                                    | `enterkeyhint`            | `string`                                                        | `''`              | Yes      | `enterKeyHint` (global) | Forwarded (decision M)                                                                                                                          |
| `spellcheck`, `autocapitalize`, `autocorrect` (attributes)        | same                      | as native                                                       | engine default    | n/a      | global attributes       | Read from the host and copied to the input (decision M)                                                                                         |
| `label`                                                           | `label`                   | `string \| undefined`                                           | `undefined`       | No       | none (`aria-label`)     | Name when there is no visible label; wins over the `label` slot (decision A)                                                                    |
| `error`                                                           | `error`                   | `string`                                                        | `''`              | Yes      | none                    | Author's error message: shown under the field at once, read with it, and set with `setCustomValidity` so the form won't submit (decisions C, D) |
| `noReveal`                                                        | `no-reveal`               | `boolean`                                                       | `false`           | Yes      | none                    | `type="password"` only: hides the show-password button (decision E)                                                                             |
| `revealLabel`                                                     | `reveal-label`            | `string`                                                        | `'Show password'` | No       | none                    | Name of the show-password toggle (decision E)                                                                                                   |
| `clearLabel`                                                      | `clear-label`             | `string`                                                        | `'Clear'`         | No       | none                    | `type="search"` only: name of the clear button (decision F)                                                                                     |
| `selectionStart`, `selectionEnd`, `selectionDirection`            | none                      | as native                                                       | n/a               | n/a      | same                    | Read from and written to the input (decision L)                                                                                                 |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none (read-only)          | as native                                                       | n/a               | n/a      | same                    | From the shared mixin                                                                                                                           |

Methods: `select()`, `setSelectionRange(start, end, direction?)`, `setRangeText(...)` (decision
L); `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` from the shared mixin.
`focus()` and `blur()` work through `delegatesFocus`.

Not in this version: `size`, `list`, `multiple` (`email`), `min` / `max` / `step`, `dirname`,
`form*` attributes, `popovertarget`, character count (decision G), sizes (decision H).

### Events

| Event                                                                   | Detail         | Cancelable | Fired when                                                                                                                                                           |
| ----------------------------------------------------------------------- | -------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input` (native)                                                        | `InputEvent`   | No         | Passes through from the inner input (composed). Also dispatched on the host, as a plain `Event`, when the clear button or Escape empties a search field (decision F) |
| `change`                                                                | none (`Event`) | No         | Re-dispatched on the host after the inner `change` (not composed; CLAUDE.md section 5, Checkbox row): on commit (blur after an edit, Enter), and after a clear       |
| `invalid` (native)                                                      | none           | Yes        | Fired on the host by the platform when validation fails                                                                                                              |
| `select`, `focus`, `blur`, `keydown`, `beforeinput`, composition events | as native      | as native  | Pass through or retarget to the host; not re-emitted                                                                                                                 |

No `minnow-` events: nothing here lacks a native event. No event fires for programmatic
changes.

### Slots

| Slot      | Purpose                                                     | Notes                                                                                                                                                  |
| --------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `label`   | Visible label                                               | Inside the shadow `<label for>`; names the field                                                                                                       |
| `hint`    | Instructions or format ("We'll only use this for receipts") | Inside the hint wrapper; describes the field; hidden (and removed from the description) when empty                                                     |
| `start`   | Leading adornment: icon, currency symbol                    | Inside the field's border, before the text. Decorative content must be `aria-hidden`; meaningful text (a unit) belongs in the label or hint too (docs) |
| `end`     | Trailing adornment: unit, icon, an author's button          | After the text, before Input's own clear or reveal button                                                                                              |
| (default) | Not used                                                    | Content in the default slot is ignored, so markup can't create a second field                                                                          |

### Parts

| Part            | Element                           | Description                                                                            |
| --------------- | --------------------------------- | -------------------------------------------------------------------------------------- |
| `base`          | `<div>`                           | Root: label, field, hint, error                                                        |
| `label`         | `<label>` around the `label` slot | Visible label                                                                          |
| `field`         | `<div>`                           | The bordered box: adornments, input, buttons; carries the focus ring (`:focus-within`) |
| `input`         | `<input>`                         | The native field                                                                       |
| `start` / `end` | `<span>` around each slot         | Adornment areas; hidden when empty                                                     |
| `clear-button`  | `<button>`                        | `type="search"` with a value                                                           |
| `reveal-button` | `<button aria-pressed>`           | `type="password"`, unless `no-reveal`                                                  |
| `hint`          | `<div>` around the `hint` slot    | Hint text                                                                              |
| `error`         | `<div>`                           | Error message with its icon; present only while an error is shown                      |
| `error-icon`    | `<span aria-hidden="true">` (SVG) | The non-color indicator for the error (WCAG 1.4.1)                                     |

### Tokens

| Component token                                          | Semantic fallback               | Used for                                                                    |
| -------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------- |
| `--minnow-input-bg`                                      | `--minnow-color-surface`        | Field background                                                            |
| `--minnow-input-fg`                                      | `--minnow-color-text`           | Typed text, label                                                           |
| `--minnow-input-placeholder-fg`                          | `--minnow-color-text-subtle`    | Placeholder (7.23:1 light, 8.22:1 dark on surface-raised; check on surface) |
| `--minnow-input-border-color`                            | `--minnow-color-border`         | Field edge (3:1 non-text)                                                   |
| `--minnow-input-border-color-hover`                      | `--minnow-color-action-bg`      | Edge on hover                                                               |
| `--minnow-input-border-color-invalid`                    | `--minnow-color-danger-border`  | Edge while an error is shown (plus the message and icon)                    |
| `--minnow-input-border-width`                            | `--minnow-border-width`         | Field edge                                                                  |
| `--minnow-input-radius`                                  | `--minnow-radius-control`       | Field corners                                                               |
| `--minnow-input-padding-inline`                          | `--minnow-space-3`              | Field inline padding                                                        |
| `--minnow-input-padding-block`                           | `--minnow-space-2`              | Field block padding                                                         |
| `--minnow-input-gap`                                     | `--minnow-space-2`              | Between label, field, hint, and error; between adornments                   |
| `--minnow-input-min-size`                                | `--minnow-target-size-min`      | Minimum field height and button size (24 × 24)                              |
| `--minnow-input-font-size`                               | `--minnow-font-size-md`         | Typed text; 1rem, never smaller (iOS zoom)                                  |
| `--minnow-input-icon-size`                               | `--minnow-control-size`         | Clear, reveal, and error icons                                              |
| `--minnow-input-hint-fg`                                 | `--minnow-color-text-subtle`    | Hint text                                                                   |
| `--minnow-input-error-fg`                                | `--minnow-color-danger-icon`    | Error text and icon (4.5:1 on surface, tested for utilities)                |
| `--minnow-input-bg-disabled`                             | `--minnow-color-disabled-bg`    | Disabled field                                                              |
| `--minnow-input-fg-disabled`                             | `--minnow-color-disabled-fg`    | Disabled text and edge                                                      |
| `--minnow-input-bg-readonly`                             | `--minnow-color-surface-raised` | Read-only field (looks fixed, still readable)                               |
| `--minnow-input-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`         | Focus ring on the field                                                     |

State styling: `:host(:state(disabled))`, `:host([readonly])`, `:host(:state(user-invalid))`
(new custom state, decision D), `[part='field']:focus-within`. Forced colors: field edge
`ButtonText` (`GrayText` disabled), error edge and icon `CanvasText` plus the text (color
alone carries nothing there), focus ring `Highlight`; `box-shadow: none` set directly (Card
row). RTL: logical properties; `start` / `end` follow direction. Motion: only the edge color
eases, over the short duration (0s under reduced motion).

### Form behavior

- Form-associated through `FormControlMixin(LitElement)`.
- Value: `formValue()` returns `{ value, state: value }`; nothing is submitted while disabled or
  without `name` (platform). Read-only fields are submitted (native).
- Validity: `validationTarget()` returns the shadow input itself (it is visible, so it is also
  the anchor for the browser's message). `error` calls `setCustomValidity(error)` on top.
- Implicit submission: Enter submits per the HTML rules (Keyboard), through `form-actions.ts`.
- Reset: `value = defaultValue`, error state cleared (not the author's `error`).
- Restore (`formStateRestoreCallback`): `value = state`.
- Disabled fieldset: `fieldset-disabled.ts` in `willUpdate` (CLAUDE.md section 5).

## Stage 4 results (2026-11-29)

- **Chromium accessibility tree (CDP)**, seven fields in a form: `textbox` / `searchbox` with
  the name from the `label` slot or `label`; the hint as the description, then the error;
  `required`, `readonly`, and `disabled` from the native field; `invalid` false until a
  submission attempt (`checkValidity()`), then true with the browser's message ("Please fill
  out this field.") added to the description; an `error` attribute invalid at once with its
  text as the description; "Show password" is a toggle button (`pressed` false); "Clear" a
  button. Matches the role and state table.
- **Tests:** 25 in Chromium, Firefox, and WebKit: every row of the role and state table, the
  hint and error order with a `<minnow-tooltip>` description kept after them, a disabled
  fieldset, the forwarded global attributes, and axe for eight variants (label slot, label
  attribute, hint and error, disabled, read-only, password, search with a value, adornments).
- **Found:** Firefox's `autocomplete` property reads `''` for `address-level2` while the
  attribute is set; the test checks the attribute. Autofill itself is a Stage 9 check.
- **Firefox and WebKit trees:** not readable automatically (CLAUDE.md section 5); Stage 9.

## Stage 5 results (2026-11-29)

One test per keyboard row, with real key events (`sendKeys`) in Chromium, Firefox, and WebKit:

| Key                      | Tests                                                                                                                                                                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab / Shift+Tab          | One stop for the field; the clear button is skipped; the show-password button is its own stop where a native button is (WebKit with Safari's defaults leaves buttons out, CLAUDE.md section 5, Button row; the test compares with a native button)                   |
| Editing keys             | Typing and Backspace update `value` and fire `input` per keystroke; leaving after an edit fires one `change` (not composed); Home, End, and Shift+arrows select natively                                                                                             |
| Enter                    | Clicks the default button (`SubmitEvent.submitter` is that button); submits a form whose only field it is (no submitter); nothing with two fields and no submit button, with a disabled default button, when a page listener cancels Enter, or while composing (IME) |
| Escape (`type="search"`) | Clears, fires `input` then `change`, keeps focus, and consumes the key; not consumed on an empty field (a dialog can close); nothing in other types                                                                                                                  |

Focus: a click on a decorative adornment focuses the input; the clear and show-password buttons
keep focus in the field, and showing the password keeps the caret where it was.

Implementation notes: Enter is decided after the event has reached every listener (a one-time
`window` listener, as in Menu Button), so a page's `preventDefault()` or `stopPropagation()`
keeps the form from submitting. The default button includes `<minnow-button type="submit">`,
which HTML's rule (native submit buttons only) would miss **verify** against native behavior
with a form-associated button in Stage 9.

## Stage 6 results (2026-11-29)

Contrast, measured in the browser on the docs site's surface (minimum in brackets):

| Pair                           | Light | Dark  |
| ------------------------------ | ----- | ----- |
| Typed text on the field [4.5]  | 18.73 | 17.33 |
| Placeholder on the field [4.5] | 7.81  | 9.04  |
| Hint on the page [4.5]         | 7.81  | 9.04  |
| Error text on the page [4.5]   | 7.50  | 9.53  |
| Field edge on the page [3]     | 5.02  | 5.64  |
| Invalid edge on the page [3]   | 5.57  | 9.53  |
| Focus ring on the page [3]     | 18.73 | 17.33 |

- **Tests (10 new, 51 in the file):** the contrast pairs above in both themes; the field and the
  show-password button at least 24 × 24; the focus ring on the field while the input has focus;
  read-only, disabled, and user-invalid each look different and return to the default; typed
  text never below 16px even when `--minnow-input-font-size` is set smaller; colors come from
  the component tokens; RTL puts the `start` adornment on the right; a 10rem container (reflow)
  keeps the field, error, and clear button inside the host; reduced motion stops the edge
  easing; forced colors keep a solid edge, a Highlight ring, and a CanvasText error icon.
- **Looked at** in the browser in light and dark: default with placeholder and hint, error,
  password, search with an icon and a value, price with `$` and `USD`, read-only, disabled.
- **Departure from the approved token list (for reviewer sign-off):** one new component token,
  `--minnow-input-button-bg-hover` → `--minnow-color-surface-hover`, for the clear and
  show-password buttons on hover. The adornments use `--minnow-input-hint-fg` (subtle text).
- **Found:** the edge color eases, so a test reading it right after a state change sees the old
  color; the state test sets the motion duration to 0s (the same issue would hit any
  component test that reads an eased color).
- **Not automated:** 200% browser zoom (the em-free layout reflows, as the 10rem test shows) and
  Windows Contrast themes on real hardware: Stage 9.

## Stage 7 results (2026-11-29)

67 tests in `input.test.ts`, passing twice in Chromium, Firefox, and WebKit; the full suite is
1053 in each engine.

| Spec row                              | Tests                                                                                                                                                                                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role (`textbox` / `searchbox`)        | native input of each type; Chromium tree (Stage 4)                                                                                                                                                                                                   |
| Name                                  | `label` slot through the shadow `<label for>`; `label` attribute → `aria-label`; external `<label for>` focuses but does not name                                                                                                                    |
| Description                           | hint only when present; hint then error; a tooltip kept after both                                                                                                                                                                                   |
| Required, disabled, read-only         | passed to the input; disabled fieldset; disabled and read-only not validated                                                                                                                                                                         |
| Invalid                               | not before interaction; after a submission attempt (fires `invalid` on the host) or a committed edit; an `error` at once; host `ariaInvalid` 'false' until then                                                                                      |
| Autocomplete and forwarded attributes | passed to the input, and updated when they change                                                                                                                                                                                                    |
| Error message                         | shown with its icon, browser message or `error`, cleared when fixed; `error` wins over `setCustomValidity`                                                                                                                                           |
| Keyboard (each row)                   | Stage 5 table                                                                                                                                                                                                                                        |
| Properties                            | every property's default and attribute; unknown types; bad lengths; `value` / `defaultValue`; no empty attributes                                                                                                                                    |
| Events                                | `input` per keystroke; one `change` (not composed); none for changes in code; clear and Escape fire `input` then `change`                                                                                                                            |
| Methods                               | `select()`, `setSelectionRange()`, `setRangeText()` (no events), `checkValidity()`, `setCustomValidity()`                                                                                                                                            |
| Form                                  | `name=value` including empty; nothing without a name or while disabled; read-only submitted; reset to the default and error state cleared; restore; type, pattern, and length validity (length only for typed values, native); moved in the document |
| axe                                   | 13 variants: label slot and attribute, hint and error, a browser error, disabled, read-only, password, search, adornments, every type, dark theme, right-to-left                                                                                     |

## Stage 8 results (2026-11-29)

- `input.docs.md`: usage, "Input or a native `<input>`?", ten examples (a field with a hint;
  types; password; search with an icon; adornments; errors after submitting, with a form;
  your own error message, with a button; read-only and disabled; right-to-left; tokens), the
  API summary, accessibility notes, known limits (autofill first), and do and don't.
- Docs site: the Input page under Form controls (sidebar, Contract from `components.mjs`, a new
  `input` drawing in `illustrations.mjs`); the home page says seventeen built. All ten examples
  render; axe on the examples reports no violations in light or dark. Submitting the empty
  form shows both browser messages and focuses the first field; "Check availability" shows the
  `error` message.
- JSDoc: every public property, attribute, event, slot, part, and custom property is in
  `custom-elements.json` (16 attributes, 2 events, 4 slots, 11 parts, 23 custom properties).
- `.changeset/input.md` (minor).

## Later changes (2026-11-30, during the Spinbutton build)

- **Shared text field (spinbutton.spec.md, decision J):** Input's shared properties (`readonly`,
  `required`, `placeholder`, `autocomplete`, `label`, `error`), user-invalid rule, error message,
  description wiring, implicit submission, field pointer handling, and field styles moved into
  `src/internal/text-field.ts` and `src/internal/text-field.styles.ts`, which Spinbutton uses too.
  The public API is unchanged (the manifest lists the same attributes); the 67 tests pass in all
  three engines.
- **Implicit submission** now counts any field marked as blocking it (Input and Spinbutton), as a
  native text or number field does, instead of only `<minnow-input>`.
- **Fixed:** Enter clicked a `<minnow-button type="submit">` default button's host, which does
  nothing (the button acts on its inner `<button>`), so the form didn't submit. It now clicks the
  inner button; a new test covers it (68 tests).
- **Styles:** the clear and show-password buttons share the field-button rule (`.field-button`);
  Input's tokens map onto the shared field's private properties, with the same fallbacks. In
  forced colors the private properties take the system colors (before, Input's public tokens did).

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | No APG pattern (like Card); the spec links the `textbox` role, HTML-AAM, the WAI Forms tutorial, and the WCAG criteria, and lists five decisions about what Input does not do. The section 1 exception's gap over native `<input>` is named (five points)                 |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Branch A: a native `<input>` in the shadow root; name, description, and states on it; nothing on the host except `internals.ariaInvalid = 'false'` until user-invalid (section 5 rule). Chromium's tree via CDP matches the role and state table                          |
| Every APG key is implemented and tested                                             | Met         | No APG table. The native keys are untouched; Enter (implicit submission, lost in a shadow root) and Escape (search, missing in WebKit) are implemented; one real-key test per row, Stage 5                                                                                |
| Focus is visible, never lost, and restored where required                           | Met         | The field draws the ring while the input has focus; the buttons have their own; the clear button and the show-password button keep focus in the field; disabled while focused behaves like native (docs)                                                                  |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 13 axe tests (every type, label slot and attribute, hint and error, a browser error, disabled, read-only, adornments, dark, RTL); axe on the ten docs examples in light and dark: no violations                                                                           |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan, autofill table, and `input-example.html` are ready; every result cell is empty                                                                                                                                                                         |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | Tokens throughout; the 16px floor uses the global `--minnow-scale-font-16` on purpose (iOS zoom). Eleven parts and 23 tokens documented; forced colors, RTL, reduced motion, and reflow tested. One new token (`--minnow-input-button-bg-hover`) awaits reviewer sign-off |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Form behavior: 16 tests (submit, reset, restore, validity, Enter). The plain-HTML test page is run in Stage 9                                                                                                                                                             |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json` (regenerates identically); ten examples cover every type, adornments, hint, browser and custom errors, read-only, disabled, RTL, and tokens                                                                                   |
| No breaking change without a changelog entry                                        | Met         | New component; `.changeset/input.md` (minor); no shared API changed                                                                                                                                                                                                       |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-29 after the diff was approved: a new Input row and an addition to the All (testing) row                                                                                                                                                                  |

**Section 5 rows found by this build** (applied 2026-11-29): a new Input row (implicit
submission, Escape in search fields, engine buttons, autofill) and an addition to the All
(testing) row (eased colors read mid-transition; Firefox's `autocomplete` property).

**Also open for the reviewer to accept:** the new hover token (Stage 6), and counting
`<minnow-button type="submit">` as the default button for Enter (Stage 5, beyond HTML's rule).
**Decides the exception:** the autofill table in Stage 9.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `input-example.html` in the repository root was generated on 2026-11-29 from the ten examples
   in `input.docs.md`, in order, plus three forms added for the autofill checks (a sign-in form
   with Input, the same form with native inputs for comparison, and a contact form). Each
   example has an `<h2>` label under the page's `<h1>`, and a "Start here" field at the top gives
   Tab a fixed starting point. If the docs examples change, regenerate it the same way. The build
   agent couldn't serve this page (local servers are blocked for it), so open it once and check
   that the fields render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/input-example.html`. For the autofill checks, use the computer's LAN
   address or `localhost`; some password managers won't save on plain `http` (record that).
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Role words differ by screen
reader ("edit text", "text field", "edit"), so record exactly what is spoken. A row passes when
the name, the role, and every listed state or description are conveyed, and nothing extra or
wrong is. Extra or wrong includes:

- the label, hint, or error read twice
- a placeholder read as the name
- the `$`, `USD`, or icons read
- an error read before the user has done anything
- the clear button reached by Tab

### Scenarios (same for every pairing)

| #   | Element (example)                                                       | Must convey                                                                                                                                                                       |
| --- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab to the field                                             | "Email", a text field, "We'll send your receipt here."; not invalid; nothing read twice                                                                                           |
| S2  | "types": Tab to each field                                              | "Website" (with the placeholder only as an example, if read at all); "Phone number"                                                                                               |
| S3  | "password": Tab to the field, type `abc`, Tab, press the button         | "New password", a secure/protected text field, "At least 12 characters."; typed characters not spoken; then "Show password", toggle button, not pressed; pressing it says pressed |
| S4  | "search": Tab to the field; press Escape                                | "Search the docs", a search field, value "tabs"; after Escape the field is empty (said as blank or empty); Tab does not reach "Clear"                                             |
| S5  | "search": reading cursor through the example                            | "Clear", button, is reachable with the reading cursor and empties the field when activated                                                                                        |
| S6  | "adornments": Tab to the field                                          | "Price (US dollars)", a text field, value "42.50"; `$` and `USD` are not read                                                                                                     |
| S7  | "validation": Tab to Submit with both fields empty; activate it         | Focus moves to "Full name", read with required and invalid, and "Please fill out this field." (or the browser's wording)                                                          |
| S8  | "validation": type a name, Tab to "ZIP code", type `12`, Tab, Shift+Tab | "Full name" no longer invalid; on returning to "ZIP code": invalid, "Five digits.", and the browser's pattern message                                                             |
| S9  | "validation": fill both correctly; press Enter in "ZIP code"            | The form submits: "Submitted." is announced (status)                                                                                                                              |
| S10 | "error": activate "Check availability", then Shift+Tab to the field     | The message isn't announced on its own (expected); on the field: "Username", invalid, "Letters and numbers only.", "That username is taken. Try another."                         |
| S11 | "states": Tab and reading cursor                                        | "Account number", read-only, "ACC-2041" (reachable by Tab); "Plan", unavailable/dimmed, "Change your plan in Billing." (not reachable by Tab)                                     |
| S12 | "rtl": Tab to the field                                                 | "المدينة" (Arabic voice if installed), a text field, "المدينة التي تعيش فيها"                                                                                                     |
| S13 | "theming": Tab to the field                                             | "Coupon code", a text field                                                                                                                                                       |
| S14 | Tab from "Start here" through the page                                  | One stop per field; "Show password" and the page's buttons are stops; "Clear" is not                                                                                              |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Tab moves between fields (focus mode turns on in
each field); `H` moves to each example's heading in browse mode; `Down Arrow` reads through.

| #   | Steps                                                                             | Actual announcement | Result |
| --- | --------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to "Email"                                              |                     |        |
| S2  | `Tab` to "Website", then "Phone number"                                           |                     |        |
| S3  | `Tab` to "New password"; type `abc`; `Tab`; `Space`                               |                     |        |
| S4  | `Tab` to "Search the docs"; `Escape`; `Tab`                                       |                     |        |
| S5  | `Escape` to browse mode; `H` to "Example: search"; `Down Arrow`; `Enter` on Clear |                     |        |
| S6  | `Tab` to "Price (US dollars)"                                                     |                     |        |
| S7  | Clear both validation fields; `Tab` to Submit; `Enter`                            |                     |        |
| S8  | As in Scenarios                                                                   |                     |        |
| S9  | As in Scenarios                                                                   |                     |        |
| S10 | `Tab` to "Check availability"; `Enter`; `Shift+Tab`                               |                     |        |
| S11 | `Tab` to "Account number"; `Tab`; browse mode `Down Arrow` to "Plan"              |                     |        |
| S12 | `Tab` to the Arabic field                                                         |                     |        |
| S13 | `Tab` to "Coupon code"                                                            |                     |        |
| S14 | Click "Start here"; `Tab` repeatedly to the end                                   |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row). `VO` = `Control+Option`;
`VO+Right Arrow` reads on; `VO+Space` activates.

| #   | Steps                                                     | Actual announcement | Result |
| --- | --------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to "Email"                      |                     |        |
| S2  | `Tab` to "Website", then "Phone number"                   |                     |        |
| S3  | `Tab` to "New password"; type `abc`; `Tab`; `VO+Space`    |                     |        |
| S4  | `Tab` to "Search the docs"; `Escape`; `Tab`               |                     |        |
| S5  | `VO+Right Arrow` to "Clear"; `VO+Space`                   |                     |        |
| S6  | `Tab` to "Price (US dollars)"                             |                     |        |
| S7  | Clear both validation fields; `Tab` to Submit; `VO+Space` |                     |        |
| S8  | As in Scenarios                                           |                     |        |
| S9  | As in Scenarios                                           |                     |        |
| S10 | `Tab` to "Check availability"; `VO+Space`; `Shift+Tab`    |                     |        |
| S11 | `Tab` to "Account number"; `VO+Right Arrow` to "Plan"     |                     |        |
| S12 | `Tab` to the Arabic field                                 |                     |        |
| S13 | `Tab` to "Coupon code"                                    |                     |        |
| S14 | Click "Start here"; `Tab` repeatedly to the end           |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (the
computer's LAN address). Swipe right to move; double-tap to activate or to start typing. There is
no Tab: S14 is "n/a". Also note the keyboard that appears for each type, and whether the page
zooms when a field takes focus (it should not).

| #   | Steps                                                               | Actual announcement | Result |
| --- | ------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Email"; double-tap (keyboard: email layout?)              |                     |        |
| S2  | Swipe to "Website" and "Phone number" (keyboards: URL, number pad?) |                     |        |
| S3  | Swipe to "New password"; type; swipe to "Show password"; double-tap |                     |        |
| S4  | Swipe to "Search the docs"                                          |                     |        |
| S5  | Swipe to "Clear"; double-tap                                        |                     |        |
| S6  | Swipe through "Example: adornments"                                 |                     |        |
| S7  | Clear both validation fields; double-tap Submit                     |                     |        |
| S8  | As in Scenarios, typing with the on-screen keyboard                 |                     |        |
| S9  | Fill both; press the keyboard's Go/Return key in "ZIP code"         |                     |        |
| S10 | Double-tap "Check availability"; swipe back to the field            |                     |        |
| S11 | Swipe through "Example: states"                                     |                     |        |
| S12 | Swipe to the Arabic field                                           |                     |        |
| S13 | Swipe to "Coupon code"                                              |                     |        |
| S14 | n/a on touch (record "n/a")                                         |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Autofill and password managers

<!-- The check that decides the CLAUDE.md section 1 exception (Flagged risks). Record what the
browser or manager does with the Input forms, next to what it does with the native form. -->

| Check                                                                                                                        | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) | 1Password | Other manager |
| ---------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ | --------- | ------------- |
| Native sign-in form: offers to save after "Sign in", then fills it (baseline)                                                |        |      |         |                |              |           |               |
| Input sign-in form: offers saved credentials when the username field is focused                                              |        |      |         |                |              |           |               |
| Input sign-in form: filling puts the values in both fields (and `value` reads them)                                          |        |      |         |                |              |           |               |
| Input sign-in form: offers to save a new login after "Sign in"                                                               |        |      |         |                |              |           |               |
| Input password field: suggests a strong password (Chrome, Safari) when `autocomplete` is `new-password` ("password" example) |        |      |         |                |              |           |               |
| Contact form: browser offers saved name, email, phone, address, and fills every field                                        |        |      |         |                |              |           |               |
| Filled fields keep the Minnow look (edge visible, text readable) in the engine's autofill color                              |        |      |         |                |              |           |               |

Decision rule: if Input fails a check that the native form passes for passwords, the docs keep
recommending native fields for sign-in (Known limits) and the reviewer decides whether that is
enough for the exception or the component is reconsidered.

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                  | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each field: label above, a bordered box, hint below; the same height and padding in every browser; light and dark themes                                      |        |      |         |                |              |
| Focus ring         | Tabbing into a field draws a ring around the whole box; the show-password button has its own ring                                                             |        |      |         |                |              |
| Engine buttons     | Only Minnow's clear (×) and show-password buttons appear: no second × in Chrome or Safari, no extra eye in Edge                                               |        |      |         |                |              |
| Escape             | Escape empties "Search the docs" in every browser, Safari included                                                                                            |        |      |         |                |              |
| Errors             | Submitting empty shows both messages with a red edge and icon; fixing a field clears its message as you type                                                  |        |      |         |                |              |
| Enter              | Enter in a filled "ZIP code" submits ("Submitted."); in the sign-in form, Enter clicks "Sign in"                                                              |        |      |         |                |              |
| Mobile keyboards   | Email, URL, phone number, and price (`inputmode="decimal"`) bring up the matching keyboard; Return/Go submits. Others: record "n/a"                           |        |      |         |                |              |
| No zoom on focus   | iOS: focusing any field doesn't zoom the page. Others: "n/a"                                                                                                  |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Field edges, the focus ring, and the error icon are visible; text readable. Others: record "n/a" |        |      |         |                |              |
| RTL                | The Arabic field's label, text, and hint start on the right                                                                                                   |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: fields fill the width, messages wrap, nothing overflows sideways                                |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: the edge color changes without easing on hover and errors                                                             |        |      |         |                |              |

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

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Label.** **`label` slot for a visible label, `label` attribute for an invisible name;
  the attribute wins** (Select, Meter). Alternative: slot only.
- **B. Hint.** **`hint` slot only** (it can hold a link or emphasis, CLAUDE.md 6: no props for
  markup). Alternative: also a `hint` attribute for plain text.
- **C. Error text.** **An `error` attribute (string), plus the browser's own messages for
  `required`, `pattern`, `type`, and length.** A string is needed for `setCustomValidity`.
  Alternative: also an `error` slot for rich content (it couldn't block submission by itself).
- **D. When errors show.** **User-invalid: after the user leaves a field they changed, or after
  a submit attempt; once shown, the message updates as they type and clears when fixed. An
  author's `error` shows at once.** Exposed as `:state(user-invalid)`. Alternative: show
  browser errors only on submit.
- **E. Show password.** **Built in for `type="password"`, on by default, `no-reveal` to turn it
  off**: a toggle button after the text (`aria-pressed`, named by `reveal-label`), which keeps
  focus and caret; Edge's own reveal button is hidden so there is one. Helps WCAG 3.3.8.
  Alternative: opt-in (`reveal`), as Web Awesome does.
- **F. Search clear.** **For `type="search"`: hide the engines' ×, show Minnow's clear button
  while there's a value, and make Escape clear in every engine (only when not empty).** Clearing
  fires `input` then `change` and keeps focus in the field. Alternative: keep native chrome
  (no × in Firefox, Escape does nothing in WebKit).
- **G. Character count.** **Later**, as an addition. Alternative: now, with a polite live count.
- **H. Sizes.** **One size**, like every Minnow component; tokens adjust it. Alternative:
  `size="small|medium|large"`.
- **I. Implicit submission.** **Follow the HTML rules: the form's default button, else submit
  when it is the only field; never during IME composition.** Alternative: always
  `requestSubmit()` on Enter.
- **J. Events.** **Native `input` passes through; `change` is re-dispatched on the host; no
  `minnow-` events.** (Checkbox row.)
- **K. Value attribute.** **`value` attribute = `defaultValue` (native), `value` property =
  live value, not reflected.** Alternative: reflect the live value (breaks reset semantics).
- **L. Selection API.** **Mirror `select()`, `setSelectionRange()`, `setRangeText()`, and the
  three selection properties**, for authors (and Combobox) who move the caret. Alternative:
  none; authors reach into `::part(input)` (not possible from script).
- **M. Global attributes.** **Forward `inputmode`, `enterkeyhint`, `spellcheck`,
  `autocapitalize`, and `autocorrect` from the host to the input.** These are global, so they
  also apply to the host itself, where they do nothing. Alternative: properties with new names.

## Later changes (2026-12-01): `variant`

From `docs/text-field-type-variant.plan.md` (approved 2026-12-01), phase 1.

- **API:** `variant` attribute and property, `'outlined' | 'filled' | 'underlined'` (type
  `MinnowFieldVariant`, exported), default `outlined`, reflects. An unknown value reads as
  `outlined`, matches no variant rule, and logs one warning per page
  (`src/internal/variant.ts`). Appearance only: no change to roles, names, descriptions, keys,
  or events.
- **Tokens:** `--minnow-input-filled-bg` (→ `--minnow-color-surface-raised`) and
  `--minnow-input-underline-width` (→ new semantic `--minnow-border-width-strong`, 2px). The
  plan's `--minnow-input-underline-color` wasn't added: the bottom edge is the field's border, so
  the existing border color tokens (rest, hover, invalid, disabled) already color it.
- **Styles:** the shared field (`src/internal/text-field.styles.ts`) now draws its edges,
  background, corners, and inline padding through `--_field-*` properties;
  `textFieldVariantStyles` sets them per variant. Spinbutton and Combobox use the same field but
  don't include the variant styles yet (plan phase 2), so their look is unchanged.
- **Tests (Chromium, Firefox, WebKit):** default and reflection; unknown value (reads, looks like
  outlined, warns once); each variant's edges, background, corners, and padding; component tokens;
  every state (invalid, read-only, disabled) identical across variants; the same focus ring;
  bottom edge 3:1 against the page and text and placeholder 4.5:1 on the field, light and dark;
  forced colors keeps a solid bottom edge in every variant (Field background for `filled`); axe
  for each variant at rest, with an error, read-only, disabled, dark, and right-to-left.
- **Stage 9 additions:** a real Windows Contrast theme for `filled` and `underlined`; read-only
  in `underlined` shows the raised background with no inline padding, so check it reads as
  intended.
