# `minnow-combobox` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–R, each the
recommended option). **Requested:** the same day ("build the combobox"). Backlog row 30, after
Listbox (29): an editable combobox, a text field with a popup list of suggestions. It builds on
Input (the text field, label, hint, error, and Enter), Select (the anchored popup, the open
contract, and mirrored `minnow-option`s with `aria-activedescendant`), and Listbox (groups and the
shared `src/internal/listbox-model.ts`). The select-only combobox already exists as Select.

Items marked **verify** were not confirmed for this draft. Items marked **measured** were tested on
2026-11-30 with Playwright, headless, in Chromium, Firefox, and WebKit on macOS. The tests covered
a native `<input list>` with a `<datalist>`, in the page and inside a shadow root: whether the
`list` reference resolves, typing then Down Arrow then Enter, Escape, Enter with nothing typed, and
Chromium's tree through CDP. The headless engines may not show the native picker, so the picker's
own keys and look are **verify** (Stage 9). Script: the session scratchpad (`combobox-probe.mjs`).

## APG pattern link

- Pattern: [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) (read 2026-11-30). A
  combobox is an input with a popup that helps the user set its value. The popup may be a listbox,
  grid, tree, or dialog; this component uses a listbox (grid, tree, and dialog popups are out of
  scope). It is either select-only (Minnow's Select) or editable (this component). An editable
  combobox may accept any text or only the listed values.
- Four autocomplete behaviors:
  1. **None:** the suggestions don't depend on the typed text, for example recent searches.
  2. **List, manual selection:** the suggestions match the typed text. The typed text stays the
     value unless the user picks an option.
  3. **List, automatic selection:** as 2, but the first suggestion is highlighted, and it becomes
     the value when focus leaves, unless the user picks another or edits the text.
  4. **Both (inline completion):** as 3, and the rest of the first suggestion appears after the
     caret as selected text.
- The popup's expansion rules are left to the implementation: on Down Arrow, on the Open button,
  on focus, or after typing that matches. It may close when nothing matches.
- Examples (read 2026-11-30, all last updated 12 August 2025):
  - [List autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/):
    US states filtered by the start of their names. Nothing is highlighted automatically, and the
    typed text is the value on blur.
  - [Both list and inline autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-both/):
    the first match is highlighted, with an inline completion, and becomes the value on blur.
  - [No autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-none/):
    a fixed "Previous Searches" list that isn't filtered.
  - All three:
    - focus stays on the `input type="text"` (`aria-activedescendant`);
    - an Open button with `tabindex="-1"`, named like the list, with `aria-controls` and
      `aria-expanded`, kept for touch screen reader users;
    - `aria-selected="true"` on the active option only;
    - script scrolls the active option into view;
    - the selected option is marked by a 2px border, not color alone;
    - the focus border changes width rather than transparency, for high-contrast mode;
    - no live region or result count.
  - The examples' "Read This First" note warns of support gaps in some browser and screen
    reader combinations, mobile in particular.

## What a native combobox does (measured)

`<input list>` with a `<datalist>` is the native editable combobox.

| Behavior                                | Chromium                                                               | Firefox              | WebKit                            |
| --------------------------------------- | ---------------------------------------------------------------------- | -------------------- | --------------------------------- |
| `list` reference inside a shadow root   | resolves                                                               | resolves             | resolves                          |
| Role (CDP)                              | `combobox`, `autocomplete="list"`, `hasPopup="listbox"`, no `expanded` | **verify** (Stage 9) | **verify** (Stage 9)              |
| Type "Ap", Down Arrow, Enter (headless) | value stays "Ap", form submits (picker not shown headless, **verify**) | the same             | value "Apple", form not submitted |
| Enter with nothing typed                | submits                                                                | submits              | submits                           |

What native can't do, which is the gap Combobox fills (CLAUDE.md section 1):

- the picker can't be styled, and its look, filtering (prefix or substring), and keys are the
  browser's and differ by engine (**verify** each in Stage 9);
- there are no events for the highlighted option, and `aria-expanded` isn't exposed;
- options are text only, with no groups;
- there's no "automatic selection" or inline completion;
- there's no way to restrict the value to the listed options.

## Roles, states, and properties

| Item              | Value(s)                                                                                     | APG requirement                        |
| ----------------- | -------------------------------------------------------------------------------------------- | -------------------------------------- |
| Combobox          | role `combobox` on the text input (`input type="text"` with the role)                        | Required                               |
| Name              | a `<label>`, else `aria-labelledby` a visible label, else `aria-label`                       | Required                               |
| Popup             | `aria-controls` the listbox (may stay while hidden); listbox is the implicit `aria-haspopup` | Required                               |
| Expanded          | `aria-expanded` `true` while the listbox shows, `false` otherwise                            | Required                               |
| Autocomplete      | `aria-autocomplete` `none`, `list`, or `both`                                                | Required for list and both             |
| Active option     | `aria-activedescendant` on the input; DOM focus stays on the input                           | Required                               |
| Listbox           | role `listbox`, named (the examples use the label's text)                                    | Required                               |
| Option            | role `option`; `aria-selected="true"` on the active option only                              | Required                               |
| Group             | role `group`, named (Listbox's `minnow-option-group`)                                        | Optional (Listbox pattern)             |
| Required, invalid | `aria-required`, `aria-invalid`                                                              | Allowed on combobox                    |
| Description       | the hint and the error (`aria-describedby`), as Input                                        | Input's rule                           |
| Open button       | a button, `tabindex="-1"`, named like the list, `aria-controls`, `aria-expanded`             | Optional (all three examples have one) |

## Keyboard

Focus in the input (the popup closed or open, with no active option):

| Key                   | Action                                                                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab                   | Into and out of the input; the Open button, the listbox, and the options are not Tab stops                                                           |
| Down Arrow            | Opens (if needed) and makes the first option active, or the one after an automatically highlighted one                                               |
| Up Arrow (optional)   | Opens (if needed) and makes the last option active                                                                                                   |
| Alt + Down (optional) | Opens without moving the active option                                                                                                               |
| Alt + Up (optional)   | Closes; focus stays in the input                                                                                                                     |
| Enter                 | Accepts the active (or automatically highlighted) option, closes, caret at the end; else closes. The examples don't say whether it submits (Stage 2) |
| Escape                | Closes the popup; if already closed, clears the input (optional; list and both examples)                                                             |
| Printable characters  | Type; filter the options and open the popup when something matches (list, both); type only (none)                                                    |
| Editing keys          | Left / Right / Home / End / Backspace / Delete edit the text as native; script must not take them                                                    |

With an active option (DOM focus is still in the input):

| Key                           | Action                                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Down / Up Arrow               | Next / previous option; wraps in the examples (the pattern also allows stopping, or returning to the input) |
| Enter                         | Accepts the option: value = its text, closes, caret at the end                                              |
| Escape                        | Closes; the active option is dropped; the text is unchanged (optional: clears)                              |
| Left / Right Arrow            | Back to the text (no active option), the popup stays open, the caret moves                                  |
| Home / End (optional)         | Back to the text with the caret at the start / end (the examples), or the first / last option               |
| Printable characters          | Back to the text and type the character                                                                     |
| Backspace / Delete (optional) | Back to the text and edit it; Delete removes an inline completion                                           |

## Focus rules

- Focus stays on the input throughout; the listbox and options are never focused (the
  `aria-activedescendant` model). The Open button isn't focusable (`tabindex="-1"`): a click on it
  focuses the input instead.
- Clicking an option accepts it and leaves focus in the input.
- The active option is scrolled into view when it changes (browsers don't scroll an
  `aria-activedescendant` target).
- Focus leaving the combobox closes the popup. In automatic selection (3, 4), the highlighted
  option becomes the value; in manual selection (2), the typed text stays.
- Disabled while focused: as native (CLAUDE.md 3.5 exception).

## Flagged risks

| Source (section 5 row or "new")            | Difficulty                                                                                                                                                                                      | Mitigation (Stage 2 decides)                                                                                                                                                                                                                                            |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Combobox                                   | `aria-activedescendant` from the input to the options; uneven screen reader support                                                                                                             | Input, listbox, and options in one shadow root (mirrored `minnow-option`s, as Select and Listbox); `listbox-model.ts` for movement; an extra screen reader matrix in Stage 9, including mobile                                                                          |
| Input                                      | A shadow `<input>` has no form owner, so Enter submits nothing; Escape on search fields; autofill reach                                                                                         | Reuse `TextFieldMixin` (`src/internal/text-field.ts`): label, hint, error, implicit submission, user-invalid. Enter accepts an active option and doesn't submit then; otherwise the implicit-submission rule                                                            |
| Anchored popups                            | `anchor-name` scoping; Firefox mirrors a right-to-left popover in a left-to-right page; Firefox and Safari don't hide a list whose anchor is scrolled away; WebKit ignores `position-try-order` | `src/internal/anchored-popup.ts` with Select's list rules (start alignment, anchor width, scrolling); the three engine defects stay known and tested                                                                                                                    |
| Open-state components (Select)             | The open contract's cancelable events vs focus leaving; values committed before `minnow-close`; a disabled control opening                                                                      | `OpenContractMixin` and `requestOpen(next, cancelable, afterApply)` as Select (not cancelable when focus is leaving)                                                                                                                                                    |
| Select (Escape)                            | Escape inside a modal `<dialog>`; a `<minnow-tooltip>` on the combobox also listens for Escape                                                                                                  | Consume Escape only while it closes the list or clears text (so a dialog still closes on the next Escape); the tooltip's first-Escape rule as Select                                                                                                                    |
| new: filtering                             | Prefix or substring; case and accents ("é" vs "e"); locale; long lists; options that come from a server as the user types                                                                       | A built-in filter (prefix, case- and accent-insensitive with `localeCompare` / `Intl.Collator` base sensitivity, **verify** support) and a way to turn it off so the page supplies options itself on `input` (`filter="none"` or a `filter` function property); Stage 2 |
| new: autocomplete modes                    | Three behaviors (none, list, both) and manual vs automatic selection change Enter, blur, and Down Arrow                                                                                         | One `autocomplete` attribute (`none` / `list` / `both`) plus an automatic-selection flag, or fewer modes; Stage 2 decides which to ship                                                                                                                                 |
| new: inline completion                     | Completion text is selected after the caret; it must never fire while an IME composes; Backspace must not re-complete; Delete removes it; it changes `input`'s value event by event             | Only in `both` mode; skip during `compositionstart`…`compositionend`; complete only when text was added at the end; `setSelectionRange()` after rendering; tested with real keys in three engines                                                                       |
| new: value model                           | Free text or restricted to options; an option's `value` may differ from its text (submit "us-ca" while showing "California"); what `value` reads while typing                                   | Free text by default (native); an opt-in `restrict` (or similar) that validates against the options; whether the form gets the text or the option's value: Stage 2                                                                                                      |
| new: announcing the number of results      | The APG examples announce nothing when the list changes; some screen readers say nothing until the user presses Down Arrow                                                                      | No live region (the examples), or an optional polite status ("5 suggestions") reusing Alert / Copy Button's live-region rules; Stage 2; Stage 9 records what each pairing says                                                                                          |
| new: matched text highlighting             | Marking the typed part in each option (`<mark>`) could change or split the option's accessible name                                                                                             | No highlighting, or highlight with styling that leaves the text one string (CSS Custom Highlight API, **verify** support); Stage 2                                                                                                                                      |
| new: touch and mobile                      | APG notes support gaps on mobile; `aria-activedescendant` isn't used by touch screen readers, which reach options by swiping                                                                    | The Open button for touch; options reachable by swiping inside the open list; Stage 9 records VoiceOver iOS                                                                                                                                                             |
| Toolbar (`toolbarItem`)                    | A text field in a toolbar: the caret keys belong to the text away from its edges; the combobox also takes Up / Down                                                                             | Input and Spinbutton's hook (`caretAtEdge`), keeping Up / Down; Stage 2                                                                                                                                                                                                 |
| Description controller                     | A `<minnow-tooltip>` on the combobox                                                                                                                                                            | `[ariaTarget]()` returns the input, as Input                                                                                                                                                                                                                            |
| Form-associated hosts                      | Chromium exposes a form-associated host as invalid before any interaction                                                                                                                       | `ariaInvalid = 'false'` until user-invalid, from the text field                                                                                                                                                                                                         |
| All (child upgrade order, slotted content) | Options inserted with the combobox, or changed later (often on every keystroke, from a server)                                                                                                  | `customElements.upgrade(this)`; `OPTION_CHANGE_EVENT` and the group's notifications, as Listbox; rendering cost with many options measured in Stage 5                                                                                                                   |
| Forced colors, target size                 | The active option and the Open button must show in forced colors; the Open button at least 24 × 24                                                                                              | Select's active-option styling (Highlight); Button-style focus for the Open button; target-size token                                                                                                                                                                   |
| Naming (CLAUDE.md section 2)               | `minnow-option` and `minnow-option-group` are already shared with Combobox by name                                                                                                              | No new exception                                                                                                                                                                                                                                                        |

## Semantics placement (Stage 2 proposes decision A)

- Native `<input list>` can't be styled or extended (above), so ARIA is needed. The combobox
  role goes on a native `<input>` in the shadow root (CLAUDE.md 3.3, composite branch: the
  combobox, its listbox, and its options must be in one tree for `aria-activedescendant` and
  `aria-controls`). The label, hint, and error come from the text field, in the same shadow root.
- The Open button is a shadow `<button tabindex="-1">`, named like the list.
- Nothing on the host as `role` / `aria-*` attributes. The host is form-associated (`FormControlMixin`).

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Build.** **A native `<input>` with role `combobox` in the shadow root, through
  `TextFieldMixin`** (label, hint, error, placeholder, `readonly`, `required`, implicit
  submission, user-invalid; as Input and Spinbutton). The listbox and its mirrored options sit in
  the same shadow root, as a `popover="manual"` list placed by `anchored-popup.ts` with Select's
  list rules. Options are text-only `minnow-option`s, optionally in `minnow-option-group`s, as
  Select and Listbox. Movement uses `listbox-model.ts`, and the open state uses
  `OpenContractMixin`. Alternative: slotted options with an internals role (decided against for
  Select and Listbox).
- **B. Autocomplete behaviors.** **All three APG behaviors, through one `completion` attribute:**
  - `list` (the default): the options are filtered as the user types;
  - `both`: filtered, and the first match is completed inline;
  - `none`: never filtered, as for recent searches.

  An **`auto-select`** boolean highlights the first match in `list` mode (APG's "automatic
  selection"); `both` always does. The attribute isn't called `autocomplete`, which stays the
  autofill hint (Input).

- **C. Filtering.** **Built in: an option matches when its text, or any word in it, starts with
  the typed text, ignoring case and accents** (`Intl.Collator` with base sensitivity). A `filter`
  property takes a function `(optionText, typedText) => boolean` to replace the rule.
  `filter = null` shows the options as given, for pages that supply their own (server results
  on `input`). Inline completion (`both`) only completes an option whose whole text starts with
  the typed text.
- **D. Value model.** **Free text by default, as native:**
  - `value` is the field's text;
  - accepting an option puts its text in the field;
  - the form gets the text, unless the text is exactly an accepted option's text, in which case
    it gets that option's `value` (so "California" can submit `CA`);
  - `selectedOption` (read-only) is that option, or `null`.

  **`restrict`** (opt-in) makes the field invalid (`badInput`, with the message from
  `restrict-message`, "Choose an option from the list.") unless the text matches an option's text,
  ignoring case. When focus leaves, a match is normalized to the option's own text. Alternative:
  always submit the text.

- **E. Enter.**
  - With an active or automatically highlighted option, Enter accepts it, closes the list, and
    doesn't submit.
  - With the list open and nothing active, Enter closes the list only (APG's examples).
  - With the list closed, the text field's implicit submission applies, as Input.
- **F. Escape.** **Closes the list when open; when closed with text, clears it** (the list and both
  examples). Either way the key is consumed. With the list closed and the field empty, Escape is
  left to the page, so an enclosing dialog closes.
- **G. Arrows at the ends.** **Down and Up wrap** (all three examples). Left, Right, Home, End,
  Backspace, Delete, and printable characters drop the active option and edit the text natively
  (the examples). Delete in `both` mode also removes the completion.
- **H. Opening and closing.**
  - **Opens:** when typing leaves at least one match; on Down or Up; on Alt + Down (without an
    active option); and on the Open button. It never opens on focus.
  - **Closes:** when nothing matches; when the text is emptied by editing; on Escape or Alt + Up;
    when an option is accepted; and when focus leaves.
  - Down on an empty field opens every option.
- **I. Open button.** **Always shown**: a shadow `<button tabindex="-1" part="button">`, named by
  the label and with `aria-controls` and `aria-expanded`, as in all three examples (kept for touch
  screen readers). A click toggles the list and leaves focus in the field. At least 24 × 24.
- **J. Results announcement.** **A polite status after typing settles (1s with no keystrokes),
  only while the list is shown or after it closed for no matches.** The words come from
  `resultsFormatter(count)`: "1 suggestion", "5 suggestions", "No suggestions". The status uses
  Alert and Copy Button's live-region rules (rendered empty first, cleared and set a frame later).
  The APG examples have no status, but without one some screen readers say nothing when the list
  changes. Alternative: no status.
- **K. Matched text.** **Not highlighted in this build**, so each option's name stays one string.
  Highlighting can come later (the CSS Custom Highlight API) without a breaking change.
- **L. Leaving the field (blur).**
  - In `list` mode with `auto-select`, and in `both`, the highlighted option is accepted.
  - In `list` without `auto-select`, and in `none`, the text stays.
  - With `restrict`, the text is normalized (D).
  - Each change fires the events in M.
- **M. Events.**
  - `input` passes through from the inner input while typing.
  - Accepting an option (key, click, or blur) dispatches a native-shaped `input`, then `change`,
    then **`minnow-select`** (`{ option }`, bubbles, composed, not cancelable).
  - `change` also fires when focus leaves after an edit, as Input.
  - The open contract's `minnow-before-open` / `minnow-open` / `minnow-before-close` /
    `minnow-close` fire for user opening and closing. They aren't cancelable when focus is
    leaving, as Select (decision O there).
  - `minnow-select` shares its name with Tabs, Menu Button, and Carousel. Combobox exports its own
    detail type (CLAUDE.md section 5, event typing).
- **N. Disabled options.** **Shown, skipped by the arrows, never accepted, and not completed
  inline** (Select, Listbox).
- **O. Groups.** **Supported** (`minnow-option-group`, as Listbox): a group with no matching option
  is hidden with its heading.
- **P. Browser autofill.** **The inner input sets `autocomplete="off"` unless the author sets
  `autocomplete`**, so the browser's own suggestion list doesn't cover the combobox's.
- **Q. Toolbar.** **The `toolbarItem` hook, as Input** (the caret keys pass to the toolbar only at
  the text's edges), keeping Up and Down.
- **R. Size.** **The list's height comes from `--minnow-combobox-listbox-max-block-size`** (the
  popup token, 20rem, as Select), and its width matches the field. There's no virtualization: the
  docs say to supply up to a few hundred options and filter on the server beyond that.

## API (approved 2026-11-30)

`<minnow-combobox>` (class `MinnowCombobox`) holding `<minnow-option>` children, optionally in
`<minnow-option-group>`s.

```html
<minnow-combobox label="State" name="state" auto-select>
  <minnow-option value="AL">Alabama</minnow-option>
  <minnow-option value="AK">Alaska</minnow-option>
  <minnow-option value="AZ">Arizona</minnow-option>
</minnow-combobox>
```

### Properties and attributes

From the text field (as Input): `value` / `defaultValue` (the `value` attribute), `name`,
`disabled`, `readonly`, `required`, `placeholder`, `autocomplete` (autofill hint; `off` by
default here, decision P), `label`, `hide-label`, `hint`, `error`, `form`, `labels`, `validity`,
`validationMessage`, `willValidate`; from the open contract: `open`, `show()`, `hide()`,
`toggle()`. New:

| Property           | Attribute          | Type                                                 | Default                             | Reflects | Description                                                                           |
| ------------------ | ------------------ | ---------------------------------------------------- | ----------------------------------- | -------- | ------------------------------------------------------------------------------------- |
| `completion`       | `completion`       | `'list' \| 'both' \| 'none'`                         | `'list'`                            | Yes      | Filter as typed (`list`), also complete inline (`both`), or never filter (`none`) (B) |
| `autoSelect`       | `auto-select`      | `boolean`                                            | `false`                             | Yes      | `list`: highlight the first match, accepted on Enter or blur (B, L)                   |
| `restrict`         | `restrict`         | `boolean`                                            | `false`                             | Yes      | Only an option's text is valid (D)                                                    |
| `restrictMessage`  | `restrict-message` | `string`                                             | `'Choose an option from the list.'` | No       | The validation message for `restrict`                                                 |
| `buttonLabel`      | `button-label`     | `string`                                             | none (the label's text)             | No       | The Open button's name, when it should differ from the label (I)                      |
| `filter`           | none               | `((text: string, typed: string) => boolean) \| null` | the built-in rule (C)               | n/a      | Replaces the filter; `null` shows the options as given                                |
| `resultsFormatter` | none               | `(count: number) => string`                          | "n suggestions" / "No suggestions"  | n/a      | The status words (J)                                                                  |
| `options`          | none               | `MinnowOption[]`                                     | n/a                                 | n/a      | Read-only: every option, in order                                                     |
| `selectedOption`   | none               | `MinnowOption \| null`                               | `null`                              | n/a      | Read-only: the option whose text is in the field after it was accepted (D)            |

Methods: `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `show()`, `hide()`,
`toggle(force?)` (no events), `select()` (selects the field's text, as native).

### Events

| Event                                                                         | Detail                     | Fired when                                                            |
| ----------------------------------------------------------------------------- | -------------------------- | --------------------------------------------------------------------- |
| `input`                                                                       | none (`Event`)             | Typing (from the inner input), or an option accepted (M)              |
| `change`                                                                      | none (`Event`)             | An option accepted, or focus leaving after an edit (M)                |
| `minnow-select`                                                               | `{ option: MinnowOption }` | An option accepted by key, click, or blur, after `input` and `change` |
| `minnow-before-open` / `minnow-open` / `minnow-before-close` / `minnow-close` | `{ open }`                 | User opening and closing (open contract)                              |
| `invalid` (native)                                                            | n/a                        | Validation failed                                                     |

### Slots

`label`, `hint`, and `start` (a leading adornment such as a search icon), as Input. The default
slot takes `minnow-option` and `minnow-option-group` (data only). No `end` slot: the Open button
takes that place.

### Parts

As Input: `base`, `label`, `field`, `input`, `start`, `hint`, `error`, `error-icon`. New: `button`
(the Open button), `icon` (its chevron), `listbox` (the popup), `group`, `group-label`, `option`
(with `option-active` and `option-disabled`), and `status` (the visually hidden results status).

### Tokens

Field tokens as Spinbutton, each falling back to Input's, then the semantic token:
`--minnow-combobox-bg`, `-fg`, `-placeholder-fg`, `-border-color`, `-border-color-hover`,
`-border-color-invalid`, `-radius`, `-padding-inline`, `-padding-block`, `-min-size`.

List tokens as Select's, falling back to the semantic tokens:
`--minnow-combobox-listbox-bg`, `-listbox-border-color`, `-listbox-radius`, `-listbox-padding`,
`-listbox-shadow`, `-listbox-max-block-size` (`--minnow-popup-max-block-size`),
`-listbox-offset`, `-option-bg-active`, `-option-fg-active`, `-option-indicator-color`,
`-option-indicator-width`, `-group-label-fg`, `-focus-ring-*`.

### Semantics

- **Shadow (the composite branch of CLAUDE.md 3.3), all in one tree:**
  - `<label part="label">`;
  - `<input part="input" role="combobox" aria-autocomplete aria-expanded aria-controls="listbox"
aria-activedescendant aria-describedby="hint error" aria-required aria-invalid>`;
  - `<button part="button" tabindex="-1" aria-labelledby aria-controls aria-expanded>`;
  - `<div part="listbox" role="listbox" popover="manual" aria-labelledby="label">` with `group`
    and `option` children (`aria-selected="true"` on the active option only);
  - `<div part="status" role="status">`.
- **Host:** form-associated, with no role. `delegatesFocus`, with the input first among the
  focusable elements (CLAUDE.md 5, delegated focus).

### Keyboard summary

| Key                       | List closed                                   | List open, no active option | List open, an active option                            |
| ------------------------- | --------------------------------------------- | --------------------------- | ------------------------------------------------------ |
| Down / Up                 | Opens; first / last option active             | First / last option active  | Next / previous, wrapping                              |
| Alt + Down                | Opens, no active option                       | —                           | —                                                      |
| Alt + Up                  | —                                             | Closes                      | Closes; the text stays                                 |
| Enter                     | Implicit submission (Input)                   | Closes                      | Accepts it                                             |
| Escape                    | Clears the text (left to the page when empty) | Closes                      | Closes; the text stays                                 |
| Typing, Backspace, Delete | Edits; opens with matches                     | Edits; filters              | Back to the text, then edits                           |
| Left / Right / Home / End | Caret (native)                                | Caret                       | Back to the text; caret (native)                       |
| Tab                       | Moves on                                      | Closes, moves on            | Closes (accepts with `auto-select` / `both`), moves on |

## Stage 3 results (2026-11-30)

- **Files:**
  - `combobox.ts`: `MinnowCombobox`, registered as `minnow-combobox`. It builds on
    `OpenContractMixin(TextFieldMixin(FormControlMixin(LitElement)))` and re-exports
    `MinnowOption` and `MinnowOptionGroup`.
  - `combobox.styles.ts`: host display and `[hidden]`.
  - `combobox.test.ts`: one smoke test.
  - Exports: from `src/index.ts` (the class, `MinnowComboboxCompletion`,
    `MinnowComboboxFilter`, and `MinnowComboboxSelectEventDetail`), and as `minnow/combobox` in
    `package.json`.
- **Class:**
  - Every property in the API is typed, with JSDoc for the manifest.
  - From the text field and open contract: `value`, `defaultValue`, `name`, `disabled`,
    `readonly`, `required`, `placeholder`, `autocomplete`, `label`, `hide-label`, `hint`,
    `error`, and `open`.
  - New: `completion` (other values read as `list`), `autoSelect`, `restrict`,
    `restrictMessage`, `buttonLabel`, `filter`, `resultsFormatter` (the default words), and
    `options` (options inside groups too).
  - `selectedOption` is `null` until Stage 5, and `select()` selects the text.
  - `customElements.upgrade(this)` runs in `connectedCallback`.
- **Render:**
  - the label;
  - the field, with the `start` slot, the
    `<input role="combobox" aria-autocomplete aria-expanded aria-controls autocomplete="off">`,
    and an empty `tabindex="-1"` Open button;
  - the hint and the error;
  - an empty `<div role="listbox" popover="manual">`;
  - a `status` region;
  - the hidden default slot.

  Mirroring, filtering, keys, and the popup come in Stages 4 and 5.

- **Checks:**
  - Typecheck and ESLint are clean.
  - `npm run build` emits `dist/components/combobox/`.
  - The manifest lists `minnow-combobox` with its attributes, the 7 events, the parts, and 4
    slots.
  - The smoke test passes in Chromium, Firefox, and WebKit. It covers registration, the
    combobox and listbox roles, options in groups, every default, the `completion` fallback,
    and the `value` setter.

## Stage 4 results (2026-11-30)

- **Combobox:** a native `<input type="text" role="combobox">` in the shadow root, named by the
  shadow `<label for>` around the `label` slot (whose fallback is the attribute's text).
  - It sets `aria-autocomplete` from `completion`, `aria-expanded` from `open`, and
    `aria-controls="listbox"`, even while closed.
  - It sets `aria-activedescendant` to the active option only while open.
  - It is `required` natively, with `aria-invalid` once user-invalid. The host's
    `internals.ariaInvalid` stays `'false'` until then, from the text field.
  - Its description comes from the text field, in order: hint, error, then a
    `<minnow-tooltip>` through `[ariaTarget]()`.
- **Open button:** `<button tabindex="-1">`, named by the label (`aria-labelledby`) or by
  `button-label`, with `aria-controls` and `aria-expanded`. Its chevron is `aria-hidden`, and a
  press keeps focus in the field.
- **List:**
  - `<div role="listbox" popover="manual">`, labeled by the same label and placed by
    `anchored-popup.ts` with Select's list rules. It shows in the top layer while `open`.
  - Only matching options are mirrored, as `role="option"` with same-tree IDs (`option-N`, by
    place in `options`). `aria-selected="true"` is on the active option only, and
    `aria-disabled` is set on disabled ones, including through a disabled group.
  - Groups are `role="group"` named by their heading, and a group with no matching option is
    left out.
  - An active option that stops matching, or the list closing, drops the active option.
  - The list never opens while disabled or read-only; `show()` and `toggle()` keep it closed.
- **Filtering (decision C):** `startsWithMatch()` is exported. It matches when the text or any
  word starts with the typed text, using `Intl.Collator` with base sensitivity, so case and
  accents are ignored. Word starts follow whitespace and common punctuation. `filter` replaces
  the rule. `completion="none"`, `filter = null`, or an empty field list every option.
  `matchingOptions` is public and read-only.
- **Form (decision D):**
  - The form gets `selectedOption.value` when the field holds exactly an option's text, else the
    text. The restore state is the text.
  - **Refinement, for the reviewer:** `selectedOption` is the option the user accepted, else any
    enabled option with exactly the field's text. This lets a default `value="Alaska"` submit
    `AK` before the user accepts anything. Decision D said "accepted option".
  - `restrict` sets `badInput` with `restrict-message` when the text matches no enabled option,
    ignoring case. Other errors win: `required` gives `valueMissing` first.
  - Reset restores the default text and closes the list.
  - The inner input's `autocomplete` is `off` unless the author sets it (decision P).
- **Chromium tree, through CDP** (`cdp-combobox.mjs` in the session scratchpad):
  - `combobox "US state"` from markup in the label slot, with description "Type to search.",
    `autocomplete=list`, `hasPopup=listbox`, `required`, `expanded`, `activedescendant`,
    `controls`, and `focused`.
  - `button "US state"`, `expanded`.
  - `listbox "US state"`, with `option "Alabama" selected=false`,
    `option "Alaska" disabled=true`, `group "West"`, and `option "California" selected=true`
    (active).
  - `combobox "Fruit" autocomplete=both`, with `button "Show fruit"`.
  - `combobox "Off" disabled`.
  - The hosts are generic, with `invalid="false"`.
  - The empty `status` regions are in the tree, as intended (Stage 5 fills them, and Stage 6
    hides them visually).
- **Tests:** 27, passing in Chromium, Firefox, and WebKit. They cover:
  - axe in 9 states;
  - one test per row of the roles table, the Open button, and host semantics;
  - never opening while disabled or read-only;
  - the filter rules and options;
  - re-rendering on child changes;
  - form value, `restrict`, `required`, reset, restore, and autocomplete.

## Stage 5 results (2026-11-30)

- **Typing (B, C, H):**
  - The typed text filters the list.
  - With matches the list opens: a cancelable `minnow-before-open`, then `minnow-open`. A
    canceled open keeps it closed.
  - With no matches, or once the field is emptied, it closes.
  - In `list` mode nothing is active. With `auto-select` (and always in `both`) the first
    enabled match is highlighted automatically.
  - It never opens on focus, or while disabled or read-only.
- **Inline completion (`both`):**
  - When text is added at the end with the caret there, the field gets the rest of the first
    enabled option that starts with the typed text. The rest is selected (caret at the typed
    end).
  - Backspace and Delete don't complete again (`inputType` isn't an insert).
  - While an IME composes nothing completes; `compositionend` runs the same rule.
  - Escape on the open list drops the completion back to the typed text (with `input`).
- **Keys:** each row of the keyboard summary is implemented and tested with real keys in three
  engines.
  - Down / Up: open, then the first / last enabled option; next / previous, wrapping and
    skipping disabled options.
  - Alt + Down opens with nothing active. Alt + Up closes.
  - Enter accepts the active option. With the list open and nothing active, it only closes.
    With the list closed, it commits `change` and then runs the text field's implicit
    submission.
  - Escape closes an open list (consumed with `stopPropagation`, as Select, so a dialog stays
    open). On a closed field with text it clears (consumed with `preventDefault`, as Input).
    On an empty field it is left to the page.
  - With an active option, the caret and editing keys (Left, Right, Home, End, Backspace,
    Delete, printable characters) drop it and edit natively. The list stays open unless the
    edit leaves no matches.
- **Accepting an option** (key, click, or leaving with an automatic highlight):
  - The field gets the option's text, the list closes, and the caret goes to the end.
  - Then `input` (if the text changed), `change` (if it differs from the last commit), and
    `minnow-select` (`{ option }`), then `minnow-close`.
  - The open contract's `afterApply` runs before the after-event, so `minnow-close` comes last,
    as Select (decision O there). Decision M didn't fix where `minnow-close` falls.
- **Leaving the field (L):**
  - An automatic highlight is accepted.
  - Otherwise the list closes and the text stays.
  - With `restrict`, text that matches an option in another case becomes that option
    (accepted, with `minnow-select`).
  - `change` fires when the text differs from what it was on entering, as a native field. So
    Escape clearing back to the starting text fires `input` only.
  - The close isn't cancelable when focus is leaving.
- **Pointer:**
  - A click on an enabled option accepts it, and focus stays in the field (the list's
    `pointerdown` is canceled). A disabled option does nothing.
  - The Open button toggles the list and focuses the field. After an accepted option, it shows
    every option (the field's text would otherwise filter to that one).
- **Results status (J):**
  - Typing clears the status.
  - 1s after typing stops (`STATUS_DELAY`), while the field has focus, it says
    `resultsFormatter(count)` of the enabled matches. It speaks while the list is shown, or when
    the list closed for having no matches.
  - It is set a frame after being cleared (Copy Button's rule).
  - There's no status with `completion="none"`.
  - A package-internal `statusTick` symbol hook (as Carousel's `rotationTick`) speaks at once
    in tests. One test waits for the real delay.
- **Scrolling:** the active option is scrolled into view (`scrollOptionIntoView`).
- **Toolbar (Q):** the `toolbarItem` hook keeps Up / Down and Home / End, and the caret keys
  away from the text's edges (Input's `caretAtEdge`). Tested in a horizontal toolbar: Down opens
  the list; Right at the end of the text moves to the next control.
- **Tests:** 51 (24 new) pass in Chromium, Firefox, and WebKit. Select, Input, Listbox, and
  Toolbar pass alongside, unchanged.

## Stage 6 results (2026-11-30)

- **Field:** the shared text field's styles (`text-field.styles.ts`), as Input and Spinbutton.
  - Every field token is `--minnow-combobox-*`, falling back to Input's `--minnow-input-*`, then
    the semantic token (Spinbutton's chain), so a theme for Input covers the combobox too.
  - That gives the label, bordered box, focus ring on the field while the input has focus,
    hint, error with its icon, hover edge, disabled, read-only, user-invalid edge, typed text
    never below 16px, forced colors, and the edge easing (0s under reduced motion).
  - Combobox adds: the field's edge in the hover color while the list is open, and the Open
    button as a `.field-button` with the chevron in the text color (`--minnow-combobox-button-fg`),
    at least 24 × 24, at the inline end.
- **List:** Select's look, with `--minnow-combobox-*` tokens and the same semantic fallbacks.
  - It's a raised popup under the field, start-aligned, as wide as the field, and capped at the
    popup height (20rem) before it scrolls.
  - Options are at least 24px tall and wrap long text.
  - The active option has the selected background plus a bar at its inline-start edge, so it
    isn't shown by color alone.
  - Hover draws an outline without moving the active option.
  - Disabled options use the disabled color. Group headings are small, strong, and subtle.
- **Status:** visually hidden (the 1px technique, as Copy Button) and still in the
  accessibility tree.
- **Forced colors:**
  - The active option is Highlight / HighlightText, with the bar in HighlightText.
  - The list's edge is CanvasText, with no shadow, set directly as CLAUDE.md section 5's forced
    colors row says.
  - The field gets the text field's treatment.
- **Tokens:** 36, all documented with `@cssprop`, and the list matches the styles exactly
  (checked). There are no raw values; system colors appear only as token values in the
  forced-colors block, plus the direct `box-shadow: none`.
- **Contrast** (tested, light and dark): the active option's text on its background is at least
  4.5:1 (15.71:1 and 13.28:1 per `tokens.css`). The field edge is Input's (3:1, tested in Input).
- **Right-to-left:** the Open button sits on the left and the active bar on the right (tested).
  **Reflow:** the field fills its container, and the list matches its width and wraps option
  text.
- **Screenshots:** the session scratchpad has `combobox-{chromium,firefox,webkit}-{light,dark,
forced,rtl}.png`. Each shows an open, filtered list with groups, an active option, a disabled
  option, a `restrict` error, and a disabled field. All are as described. WebKit's forced-colors
  emulation tints Highlight, as noted for other components.
- **Tests:** 10 styling tests (61 in all), passing in Chromium, Firefox, and WebKit. One test
  turns motion off because the field's edge eases (CLAUDE.md section 5, testing row).

## Stage 7 results (2026-11-30)

- **Tests:** 75 in `combobox.test.ts`, passing in Chromium, Firefox, and WebKit.
  - The full suite passes: 1862 tests per engine, with Firefox's 2 known drag skips.
  - ESLint is clean. Prettier reports only the two `.impeccable/` files, which were already
    modified and aren't part of this work.
- **Added in this stage (14 tests):**
  - defaults, reflection, and attributes for every new property;
  - the form-associated API (`form`, `labels`, `willValidate`, `checkValidity()` firing
    `invalid`, `setCustomValidity()`, `error`);
  - a `<label for>` and `select()`;
  - the event shapes (`input` and `change` plain `Event`s, `input` composed and `change` not;
    `minnow-select` a composed, non-cancelable `CustomEvent`);
  - accepting the option already in the field (only `minnow-select`);
  - inline completion skipping disabled options, and Delete removing it;
  - keys and filtering across groups;
  - `filter = null` with options supplied on `input` (server results);
  - `restrict` leaving unknown text invalid, with the message shown;
  - no status after focus has left;
  - Escape in a modal `<dialog>`: it closes the list, then clears, then the dialog closes;
  - the `start` slot and placeholder;
  - a disabled combobox ignoring the Open button.
- **Roles, states, and properties table → tests:**

| Row               | Test(s)                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| Combobox          | "Combobox: role combobox on the native text input…"; CDP in Stage 4                                               |
| Name              | "Name: the shadow <label for>…"; "a <label for> focuses the input…"                                               |
| Popup             | "Popup: aria-controls names the listbox…"                                                                         |
| Expanded          | "Expanded: aria-expanded follows open…"; the keyboard tests (they read `open` after each key)                     |
| Autocomplete      | "Autocomplete: aria-autocomplete follows completion…"                                                             |
| Active option     | "Active option: aria-activedescendant…"; the keyboard tests (they read it after each key)                         |
| Listbox           | "Listbox: role listbox, labeled by the same label"                                                                |
| Option            | "Option: one shadow option per matching minnow-option…"; "Selected: aria-selected true on the active option only" |
| Group             | "Group: role group named by its heading…"; "Down and Up cross group boundaries…"                                  |
| Required, invalid | "Required and invalid…"; the `restrict` and form tests                                                            |
| Description       | "Description: the hint, then the error, then a minnow-tooltip"                                                    |
| Open button       | "Open button: a button out of the Tab order…"; "the Open button toggles the list…"; the styling test for its size |

- **Keyboard summary → tests:** every cell has a test with real key events.
  - Down / Up in the three list states; Alt + Down / Alt + Up.
  - Enter accepting, closing, and submitting.
  - Escape closing, clearing, and left to the page (and in a dialog).
  - Typing, Backspace, and Delete; the caret keys returning to the text.
  - Tab, plus leaving in each mode.
- **Form tests:** the text or an option's value, `restrict`, `required`, reset, restore,
  `autocomplete`, the form-associated API, and Enter's implicit submission.

## Stage 8 results (2026-11-30)

- **JSDoc:** every attribute, property, slot, event, part, and token (`@attr`, `@prop`, `@slot`,
  `@fires`, `@csspart`, 36 `@cssprop`s). The manifest lists `minnow-combobox` with 17 attributes,
  7 events, 15 parts, and 4 slots. The hooks (`statusTick`, `[ariaTarget]`,
  `[toolbarItem]`) are `@internal`.
- **`combobox.docs.md`:**
  - **Choosing a control:** usage, and when to use Combobox, Select, Listbox, or a native
    `<input list>`.
  - **12 runnable examples:**
    - default (list) and `auto-select`;
    - `both` (inline) and `none` (recent searches, with a `start` icon);
    - groups with a hint and a disabled option;
    - `restrict` in a form, submitting option values;
    - options from a server (`filter = null`, with stale replies dropped) and a custom filter;
    - `minnow-select`;
    - read-only, disabled, and `error`;
    - another language in right-to-left (`restrict-message`, `resultsFormatter`);
    - themed through Input's tokens.
  - **Reference:** a keyboard table, the API, accessibility notes, known limits, and do / don't.
- **Found while writing the server example, and fixed:** options that arrive after typing (an
  async reply) didn't open the list until the next keystroke.
  - Now, while the user is typing in the field, options that arrive open the list as typing
    would (with the automatic highlight), and a reply with no options closes it. The status is
    rescheduled.
  - One test was added (76 in all, passing in three engines).
- **Select and Listbox docs** now link to Combobox for searching.
- **Site:**
  - a Form controls entry after Listbox in `site/src/data/components.mjs` (summary, keys,
    semantics, preview), removed from the planned list;
  - a line-art illustration (a field with a caret and a chevron over a list with a highlighted
    row);
  - the home page now says "Twenty-eight built, five planned".
  - After restarting the docs server, all 12 examples (14 comboboxes) render on
    `/components/combobox/` with no console errors. In the server example, typing "pa" opened
    Paris and Parma when the delayed reply arrived.
- **Changeset:** `.changeset/combobox.md` (minor).
- **Checks:** `npm run docs:build` builds 40 pages, with only the existing warnings.
  `npm run build` succeeds. ESLint and Prettier are clean for these files.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 isn't done, so Stage 10 can't start (CLAUDE.md section
7). This dry run takes the section 8 checklist early, to find gaps before the review.

Checks run:

- `npm test`: every test passes. Chromium and WebKit pass 1863; Firefox passes 1861, with the two
  native drag tests skipped.
- `npm run typecheck`: clean.
- `npm run lint`: clean for Minnow's files. Prettier warns only about the two `.impeccable/`
  design-tool files.
- `npm run build`: succeeds.
- `npm run docs:manifest`: gives the same file twice, and lists the seven public events (not the
  internal option and group events).

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Partly      | APG Combobox pattern and its three editable examples; the native datalist measurements; decisions A–R. Four refinements made during the build aren't in the approved text, and are recorded with reasons for the reviewer: `selectedOption` also matches an option with exactly the field's text that wasn't accepted (Stage 4); `minnow-close` comes after a choice's `input`, `change`, and `minnow-select` (Stage 5, as Select); Escape on an open list stops propagation, while clearing only prevents the default (Stage 5); options arriving after typing open the list (Stage 8). The results status (decision J) goes beyond APG's examples, as approved |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | A native `<input>` with the combobox role, the Open button, the listbox, groups, options, and the status, all in one shadow root (composite branch of 3.3), with same-tree IDs and `aria-activedescendant`; nothing on the host (tested). Chromium's tree via CDP matches APG                                                                                                                                                                                                                                                                                                                                                                                    |
| Every APG key is implemented and tested                                             | Met         | Every cell of the keyboard summary (Down / Up, Alt + Down / Up, Enter, Escape, typing and editing, the caret keys, Tab) with real key events in three engines, including inside a modal `<dialog>` and a toolbar                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Focus is visible, never lost, and restored where required                           | Met         | The field's focus ring (shared text field); focus stays in the field through every key and click (the list's and the button's presses are canceled); disabling a focused field drops focus as native (CLAUDE.md 3.5 exception)                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 9 axe runs in three engines: closed, open with an active option, groups open, `both`, disabled, required and user-invalid, `restrict` invalid, hide-label, a label attribute with a hint                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `demos/combobox-example.html` are ready, and every result cell is empty. The pass settles `aria-activedescendant` from the shadow input, the shadow status, inline completion, group names, and touch                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 36 `--minnow-combobox-*` tokens (the field's falling back to Input's), all documented and matching the styles; 15 parts; forced colors, RTL, and reduced motion tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Form behavior is tested: the text or an option's value, `restrict`, `required`, `error`, reset, restore, implicit submission, and the form-associated API. The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | `custom-elements.json` lists every attribute, event, slot, part, and token. 12 examples cover the three completion modes, `auto-select`, groups, disabled options, `restrict` in a form, server options, a custom filter, events, read-only / disabled / error, localization in RTL, and tokens                                                                                                                                                                                                                                                                                                                                                                  |
| No breaking change without a changelog entry                                        | Met         | A new component; `.changeset/combobox.md` (minor). Select, Input, and Listbox are unchanged (their tests pass)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: the Combobox row, Combobox in the anchored popups row, and the `minnow-select` sharers in the event typing row (section 5); Combobox in the Labels and Hints lists (section 6)                                                                                                                                                                                                                                                                                                                                                                                                                                   |

**CLAUDE.md changes** (applied 2026-11-30 after approval; diff in the session scratchpad,
`combobox-claude.diff`):

1. **Section 5:**
   - The Combobox row records:
     - the native datalist measurements;
     - inline completion and IMEs;
     - options arriving after `input`;
     - `restrict` through `setValidity()`;
     - the event order;
     - the Escape rules;
     - the status.
   - The anchored popups row names Combobox as a user, no longer "later".
   - The event typing row adds Carousel and Combobox to the `minnow-select` sharers.
2. **Section 6:** Combobox joins the Labels and Hints lists. It isn't added to the native-shaped
   form events rule, which covers controls with no inner native control; Combobox, like Input,
   has one.

**Also open for the reviewer to accept:**

- the four refinements above;
- the package-internal `statusTick` test hook (as Carousel's `rotationTick`);
- the `startsWithMatch()` helper: it is exported from `minnow/combobox` (the tests use it), but not
  from `minnow`, and it isn't documented, so it counts as private (CLAUDE.md section 6). The
  reviewer decides whether to document it for pages that reuse the rule in their own `filter`;
- the results status being on by default.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`; `dist/` was rebuilt
   2026-11-30).
2. `demos/combobox-example.html` was generated on 2026-11-30 from the 12
   examples in `combobox.docs.md` (14 comboboxes), in order, and loads the utility stylesheets the
   examples use. Each example has an `<h2>` label under the page's `<h1>`; a "Start here" field at
   the top and an "End here" field at the bottom give Tab fixed points. If the docs examples
   change, regenerate it the same way. The build agent couldn't serve this page (local servers
   are blocked for it), so open it once and check that the comboboxes render; the same examples
   were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/combobox-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing. The results status speaks about a second after typing
   stops: wait for it before the next step.

### How to read "Expected"

The combobox, its list, and its options are in the component's shadow root, the highlighted
option is followed through `aria-activedescendant`, and the results status is a shadow
`role="status"`, so these results are the first record for Combobox. Select uses the same
`aria-activedescendant` technique; its Stage 9 asks the same questions. A row passes when these
are conveyed:

- the field's name, "combo box" (or "edit text, autocomplete", or the localized words), and
  collapsed / expanded as the list opens and closes;
- the hint, when there is one;
- each highlighted option's name, and its position ("2 of 5") where the screen reader gives one;
- the results status ("2 suggestions") once typing pauses;
- the chosen text after Enter.

Extra or wrong includes:

- the Open button reached by Tab (it is `tabindex="-1"`);
- nothing read after Down Arrow (the highlighted option wasn't followed: record it as a defect
  with the pairing);
- every keystroke announcing the status (it should wait for the pause);
- the status read twice, or never;
- "selected" read for options that aren't highlighted;
- in `both`, the completed text not read as selected (record what is said);
- focus leaving the field after a choice.

Open questions this pass settles:

- whether each pairing follows `aria-activedescendant` from the shadow input;
- whether the results status is announced from inside a shadow root;
- how inline completion (`both`) is read;
- whether a group's name is spoken when the highlight moves into it;
- whether touch users can reach the options by swiping once the Open button has opened the list.

### Scenarios (same for every pairing)

| #   | Element (example)                                           | Must convey                                                                                                                          |
| --- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | "default": Tab from "Start here"                            | "Country", combo box, collapsed (autocomplete list, if read); the list doesn't open                                                  |
| S2  | "default": type "un"; wait                                  | Expanded; after the pause, "2 suggestions"; nothing highlighted yet                                                                  |
| S3  | "default": Down Arrow ×3                                    | "United Kingdom" (1 of 2); "United States" (2 of 2); "United Kingdom" again (it wraps)                                               |
| S4  | "default": Down Arrow; Enter                                | "United States" in the field, collapsed; focus stays in the field                                                                    |
| S5  | "default": Escape; Escape                                   | The field is cleared (the text read as empty / "blank"); the second Escape does nothing                                              |
| S6  | "auto-select": type "fr"; Tab                               | "Français" announced as highlighted while typing; after Tab the field holds "Français"                                               |
| S7  | "both": type "b"; Enter                                     | "black" with "lack" read as selected text (record wording); Enter: "Black", collapsed                                                |
| S8  | "none": Tab in; Down Arrow                                  | "Search", combo box (autocomplete none, if read); "reset password", 1 of 3, in the "Recent searches" group (if group names are read) |
| S9  | "groups": Tab in; type "y"; wait; Down Arrow                | The hint "Type a city or a code."; "2 suggestions"; "Vancouver (YVR)" in the "Canada" group                                          |
| S10 | "groups": clear; type "m"; wait; Down Arrow                 | "No suggestions" (the only match, Melbourne, is unavailable); Down highlights nothing; the option is dimmed / unavailable if browsed |
| S11 | "restrict": type "kiwi"; wait; Tab; Shift + Tab             | "No suggestions"; back in the field: invalid, with "Choose an option from the list." as its description                              |
| S12 | "restrict": select all, type "alaska"; Tab to "Save"; Enter | Tab turns the text into "Alaska" (auto-select); Save shows "Submitted: state=AK" (on screen, not announced)                          |
| S13 | "server": type "p"; wait                                    | The list opens after the short delay; then "6 suggestions"; Down Arrow: "Paris"                                                      |
| S14 | "events": Down Arrow ×2; Enter                              | "Grace Hopper" in the field; the paragraph below changes (on screen, not announced)                                                  |
| S15 | "states": Tab through                                       | "Plan", read-only, "Team"; "Region" skipped (disabled); "Fruit", invalid, "Kiwi", described by "We don’t stock kiwi this week."      |
| S16 | "localized": Tab in; Down Arrow                             | "المدينة", combo box (Arabic voice if installed); "القاهرة"                                                                          |
| S17 | Tab from "Start here" to "End here"                         | One stop per enabled combobox (the disabled one skipped), plus the form's buttons; never an Open button or an option                 |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. NVDA should switch to focus mode in the field (if typing moves the reading cursor instead, press `NVDA+Space` and note it). Steps start where the previous row ended unless they say otherwise.

| #   | Steps                                                   | Actual announcement | Result |
| --- | ------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                               |                     |        |
| S2  | Type `un`; wait a second                                |                     |        |
| S3  | `Down Arrow` three times                                |                     |        |
| S4  | `Down Arrow`; `Enter`                                   |                     |        |
| S5  | `Escape`; `Escape`                                      |                     |        |
| S6  | `Tab` to "Language"; type `fr`; `Tab`                   |                     |        |
| S7  | `Tab` to "Color"; type `b`; `Enter`                     |                     |        |
| S8  | `Tab` to "Search"; `Down Arrow`                         |                     |        |
| S9  | `Tab` to "Airport"; type `y`; wait; `Down Arrow`        |                     |        |
| S10 | `Control+A`, `Delete`; type `m`; wait; `Down Arrow`     |                     |        |
| S11 | `Tab` to "State"; type `kiwi`; wait; `Tab`; `Shift+Tab` |                     |        |
| S12 | `Control+A`; type `alaska`; `Tab` to "Save"; `Enter`    |                     |        |
| S13 | `Tab` to "City"; type `p`; wait; `Down Arrow`           |                     |        |
| S14 | `Tab` to "Assign to"; `Down Arrow` twice; `Enter`       |                     |        |
| S15 | `Tab` through "Plan", "Region", "Fruit"                 |                     |        |
| S16 | `Tab` to the Arabic combobox; `Down Arrow`              |                     |        |
| S17 | Reload; click "Start here"; `Tab` repeatedly to the end |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`. Type with VoiceOver's Quick Nav off. Record whether VoiceOver reads the highlighted option and the results status.

| #   | Steps                                                   | Actual announcement | Result |
| --- | ------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                               |                     |        |
| S2  | Type `un`; wait a second                                |                     |        |
| S3  | `Down Arrow` three times                                |                     |        |
| S4  | `Down Arrow`; `Return`                                  |                     |        |
| S5  | `Escape`; `Escape`                                      |                     |        |
| S6  | `Tab` to "Language"; type `fr`; `Tab`                   |                     |        |
| S7  | `Tab` to "Color"; type `b`; `Return`                    |                     |        |
| S8  | `Tab` to "Search"; `Down Arrow`                         |                     |        |
| S9  | `Tab` to "Airport"; type `y`; wait; `Down Arrow`        |                     |        |
| S10 | `Cmd+A`, `Delete`; type `m`; wait; `Down Arrow`         |                     |        |
| S11 | `Tab` to "State"; type `kiwi`; wait; `Tab`; `Shift+Tab` |                     |        |
| S12 | `Cmd+A`; type `alaska`; `Tab` to "Save"; `Return`       |                     |        |
| S13 | `Tab` to "City"; type `p`; wait; `Down Arrow`           |                     |        |
| S14 | `Tab` to "Assign to"; `Down Arrow` twice; `Return`      |                     |        |
| S15 | `Tab` through "Plan", "Region", "Fruit"                 |                     |        |
| S16 | `Tab` to the Arabic combobox; `Down Arrow`              |                     |        |
| S17 | Reload; click "Start here"; `Tab` repeatedly to the end |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate; type with the on-screen keyboard. Record whether the open list's options are reached by swiping, whether the results status is spoken, and whether the keyboard covers the list. S5 and S17 are "n/a".

| #   | Steps                                                               | Actual announcement | Result |
| --- | ------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Country" field                                        |                     |        |
| S2  | Double-tap the field; type `un` on the keyboard; wait               |                     |        |
| S3  | Swipe right into the open list, three times                         |                     |        |
| S4  | Double-tap "United States"                                          |                     |        |
| S5  | n/a (no Escape key): record "n/a"                                   |                     |        |
| S6  | Type `fr` in "Language"; tap outside the field                      |                     |        |
| S7  | Type `b` in "Color"; tap the keyboard's return key                  |                     |        |
| S8  | Double-tap the "Search" chevron; swipe into the list                |                     |        |
| S9  | Type `y` in "Airport"; wait; swipe into the list                    |                     |        |
| S10 | Clear the field; type `m`; wait; swipe to the option                |                     |        |
| S11 | Type `kiwi` in "State"; wait; tap outside; swipe back to the field  |                     |        |
| S12 | Clear, type `alaska`, double-tap "Save"                             |                     |        |
| S13 | Type `p` in "City"; wait; swipe into the list                       |                     |        |
| S14 | Double-tap the "Assign to" chevron; double-tap "Grace Hopper"       |                     |        |
| S15 | Swipe through "Plan", "Region", "Fruit"                             |                     |        |
| S16 | Double-tap the Arabic combobox's chevron; swipe to the first option |                     |        |
| S17 | n/a on touch (record "n/a")                                         |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | The field like Input's with a chevron button; the list under the field, as wide, raised; the highlighted option tinted with a bar; group headings; light and dark themes    |        |      |         |                |              |
| Filtering          | "default": "zea" finds New Zealand, "cote" finds Côte d’Ivoire, "united" both Uniteds; the list closes with no match and when the field is emptied                          |        |      |         |                |              |
| Keys               | Down / Up open and wrap; Alt + Down / Alt + Up; Enter chooses (closed: submits in "restrict"); Escape closes, then clears; Left / Right / Home / End return to the text     |        |      |         |                |              |
| Inline completion  | "both": the rest of the match appears selected after the cursor; Backspace and Delete don't bring it back; with a Japanese / Chinese IME, nothing completes while composing |        |      |         |                |              |
| Pointer            | A click on an option chooses it and focus stays in the field; the chevron opens and closes the list; a disabled option does nothing; the list doesn't open on focus         |        |      |         |                |              |
| Leaving            | "auto-select" and "both": leaving chooses the highlight; "restrict": "alaska" becomes "Alaska", "kiwi" shows the error                                                      |        |      |         |                |              |
| Server             | "server": the list opens when the delayed options arrive; typing fast never shows stale options                                                                             |        |      |         |                |              |
| Autofill           | The browser's own suggestion list never covers the combobox's (`autocomplete="off"`); record any password-manager icon                                                      |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The field edge, the list edge, the highlighted option in the system highlight. Others: "n/a"                   |        |      |         |                |              |
| RTL                | "localized": the chevron on the left, the list lined up with the field, the highlight bar on the right                                                                      |        |      |         |                |              |
| Placement          | Scroll so a combobox is near the bottom of the window and open it: the list opens upward or fits (Safari: record, a known limit)                                            |        |      |         |                |              |
| Touch              | iOS: tapping the chevron opens the list; tapping an option chooses it; the on-screen keyboard doesn't hide the list (record). Others: "n/a"                                 |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the field and list fit, option text wraps, no sideways scroll on the page                                     |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Amendment (2026-12-08): solid highlight, no bar

The active option is now a solid highlight in the action colors (`--minnow-combobox-option-bg-active` / `-fg-active` fall back to
`--minnow-color-action-bg` / `-fg`): 5.5:1 against the surface in the light theme and 7.7:1 in
dark, so it meets 3:1 and isn't shown by color alone. The bar at the inline-start edge is removed
(requested by the maintainer), with `--minnow-combobox-option-indicator-color` and `-width`, which were public tokens: a breaking change,
recorded in the changelog. Forced colors are unchanged (Highlight / HighlightText).
