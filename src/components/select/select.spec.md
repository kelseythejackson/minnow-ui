# `minnow-select` specification

**Status:** Stages 3–6 built 2026-11-12: automated tests pass in Chromium, Firefox, and WebKit;
the Firefox and WebKit accessibility trees and all manual checks are Stage 9 and not yet done.
Stage 7 tests (104) written 2026-11-12; Stage 8 docs 2026-11-12; Stage 9 manual script written 2026-11-12, results not yet recorded. Stage 2 approved 2026-11-12 (A–M); re-checked against the built code with new
decisions N–R approved the same day. CLAUDE.md follow-ups (sections 2, 3.3, 5, 6, 9) applied
2026-11-12 with Kelsey Jackson's approval.
**Approval:** Kelsey Jackson, 2026-11-12: decisions A–M approved as proposed, including C as an
explicit exception to the CLAUDE.md section 2 naming rule. Kelsey Jackson, 2026-11-12:
decisions N–R approved as proposed, one at a time. See "Reviewer decisions".

## APG pattern link

- Pattern: [Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), select-only
  variant (fetched 2026-11-12)
- Examples read:
  - [Select-Only Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)
    (fetched 2026-11-12): a `div role="combobox" tabindex="0"` labeled with `aria-labelledby`,
    controlling a `div role="listbox"` of `role="option"` children. DOM focus stays on the
    combobox; `aria-activedescendant` names the visually focused option. Its keyboard and
    attribute tables are copied below. Markup and script read from the page's live example and
    `select-only.js` (fetched 2026-11-12): the label is a `div`; the combobox `div` also has
    `aria-haspopup="listbox"`; the listbox `div` has `tabindex="-1"` and `aria-labelledby`;
    options are `div role="option"` with generated IDs; type-ahead resets after 500 ms and
    matches case-insensitive prefixes, searching from the option after the active one; the
    combobox's `blur` and the listbox's `focusout` commit the active option when focus leaves.
  - Where the example's script differs from its own documentation (this spec follows the
    documentation and the pattern unless a decision says otherwise):
    - `aria-selected`: the attribute table and the pattern ("selection follows focus in the
      popup") put `aria-selected="true"` on the active option; the script keeps it on the
      committed option while the user arrows.
    - Up Arrow on a closed combobox: the keyboard table says it opens and moves to the first
      option; the script opens on the current value (Up Arrow is one of its plain "open" keys).
      The pattern's optional Up Arrow moves to the last option. Decision L (approved): follow
      the example's table.
    - Backspace and Clear: the script treats them as type-ahead keys (they open the list). Not
      in either table; not adopted.
  - The example lists three intended differences from a native `<select>`: typing while closed
    opens the list; moving through options does not change the value until it is committed
    (Space, Enter, Tab, or focus leaving), and Escape keeps the old value; script scrolls the
    active option into view, because browsers do not do that for `aria-activedescendant`.
  - The example says it is not production code.
- Product requirements: none provided. Assumed: single selection, text-only options, one
  visual style, no option groups, no search. Each is confirmed or changed under Reviewer
  decisions.
- Native element: `<select>` (single, `size` 1).
- What the native element already does. Sources, fetched 2026-11-12: HTML Standard
  [4.10.7 `select`](https://html.spec.whatwg.org/multipage/form-elements.html#the-select-element)
  and [4.10.10 `option`](https://html.spec.whatwg.org/multipage/form-elements.html#the-option-element);
  [HTML-AAM](https://w3c.github.io/html-aam/) 3.5.116 (select as a drop-down box), 3.5.99
  (option), 3.6.116 (required), 3.6.42 (disabled).
  - Semantics: a `select` with no `multiple` and a display size of 1 is a drop-down box and
    maps to role `combobox`; each `option` maps to role `option` with `aria-selected` from its
    selectedness. `required` maps to `aria-required`; `disabled` to `aria-disabled`. A required
    control is not exposed as invalid until the user has interacted with it or tried to submit
    the form, and the constraint is unmet ("user validity"). HTML-AAM does not specify the
    popup's role.
  - Name: `select` is labelable (it has a `labels` IDL attribute), so `<label>`,
    `aria-label`, and `aria-labelledby` name it.
  - Option value and label: an option's value is its `value` attribute, or else its text with
    whitespace stripped and collapsed. Its label is its `label` attribute when that is not
    empty, else its text.
  - Default selection: the `selected` attribute is an option's default selectedness. Each
    option also has a dirtiness flag; once the user or script has changed its selectedness,
    adding or removing `selected` no longer changes it. When several options are selected
    without `multiple`, the **last** one wins. When none is selected and the display size is 1,
    the first option that is not disabled is selected.
  - `value`: the getter returns the value of the first selected option, or `''`. The setter
    deselects every option, then selects the first option with that value; if none matches,
    nothing is selected, even with a display size of 1.
  - Picking: the user picks an option by clicking, by changing the value and leaving the
    control, by a menu command, or otherwise. Picking sets the option's selectedness and
    dirtiness, then queues a task that sets user validity, fires `input` (bubbles, composed),
    then `change` (bubbles, not composed). The algorithm does not check whether the option was
    already selected; whether browsers fire events when the user re-picks the current option is
    measured in Stage 5. Keys are not specified: "implementations commonly" use the arrows,
    Home/End, and PageUp/PageDown, and the spec points to the APG for recommendations.
  - Required: with `required` and a display size of 1, if the first option has the value `''`
    and is not in an `optgroup`, it is the placeholder label option (and a required single
    select must have one). The select suffers from being missing (`valueMissing`) when no
    option is selected, or only the placeholder is.
  - Reset: user validity false; every option's selectedness set from its `selected` attribute
    and its dirtiness cleared; then the default-selection rule above runs.
  - Disabled: a disabled `select` is not mutable and cannot have an option picked. A disabled
    `option` has click events on it suppressed; its selectedness can still change from script.
    The default-selection rule skips disabled options.
  - Also available: `showPicker()` to open the picker from script.
  - Customizable select: the spec now defines rendering with base appearance
    (`appearance: base-select`), a `selectedcontent` element, and a picker popover in which DOM
    focus moves between options. See "Where browsers diverge".
- Where browsers diverge, and why Minnow builds this (CLAUDE.md section 1 non-goals):
  - The native popup cannot be styled in every target browser: without base appearance, option
    padding, colors, fonts, and the popup are drawn by the browser or OS.
  - Customizable select (`appearance: base-select`, `::picker(select)`, `selectedcontent`)
    per MDN browser-compat-data 8.1.9 (2026-11-12): Chrome and Edge 135+, Safari and iOS
    Safari 27+, Firefox only behind a flag (149+). The last two versions of every target are
    Chrome/Edge 156–157, Firefox 159–160, Safari 27.1–27.2, so Firefox is the only gap. The
    draft's "stop and reconsider" condition is not met. Decision M (approved): build the custom
    widget for every browser and revisit when Firefox ships customizable select.
  - Keyboard behavior differs by platform (the spec leaves keys to implementations). Measured
    per engine and OS in Stage 5, which builds the parity tests.
  - Safari Tab order: whether a native `<select>` is in the Tab order with Safari's default
    settings is measured in Stage 5 (focus tests). Decision A (a `div` with `tabindex="0"`) puts
    the select in the Tab order in every engine either way; the measurement records whether that
    differs from native in Safari.

## Deviations

| Deviation                                                                                                                                                                                | Reason                                                                                                                                                                                                                                                                                                                                  | Source / evidence                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The combobox is named with `aria-labelledby` pointing at a shadow `<label>`, not by an HTML `<label for>`.                                                                               | The pattern prefers the HTML `label` element "when possible". A `div role="combobox"` is not a labelable element, and an external `<label for>` cannot name an element inside the shadow root (CLAUDE.md 5, All row). `aria-labelledby` to a visible label is the pattern's second choice.                                              | Combobox pattern, Roles/States/Properties, labeling bullet.                                                                                              |
| Options can be disabled (`aria-disabled="true"`, skipped by arrow keys and type-ahead, not selectable).                                                                                  | Not in the pattern or the example. Native `<option disabled>` parity, and a common product need.                                                                                                                                                                                                                                        | HTML spec: disabled options suppress clicks and are skipped by the default selection. Keyboard skipping is common browser behavior, measured in Stage 5. |
| Description (`aria-describedby`): an author's `aria-describedby` on the host has no effect. A `<minnow-tooltip>` can describe the select through the package-internal hook (decision R). | An IDREF on the host cannot reach the shadow trigger, and the host has no role to carry it (CLAUDE.md 5, All row). The shared description controller now exists (`src/internal/describedby-controller.ts`, built with Tooltip); it is package-internal, with no public API for authors' own help text, the same as Button and Checkbox. | Combobox pattern: `aria-describedby` when a description exists. `tooltip.spec.md`, "Description controller".                                             |
| On touch devices the custom list is shown; the platform's native picker is not used.                                                                                                     | One implementation and one set of semantics across devices. Recorded as a risk for Stage 9.                                                                                                                                                                                                                                             | n/a                                                                                                                                                      |

Not deviations, but choices between the pattern and its example (the example is followed):
PageUp/PageDown, Home/End, and Alt+Up Arrow are implemented as in the example; Tab commits and
moves focus on (the example notes this differs from native). Up Arrow on a closed combobox is
decision L (approved: the example's table, first option), because the pattern, the example's
table, and the example's script disagree. Keys
the example's script handles but its tables do not list (Backspace, Clear) are not adopted.

## Roles, states, and properties

| Item               | Value(s)                                                             | Set on                                                                  | Driven by (property / condition)                                                                                                                                                                                                                                 | APG requirement                                                                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role               | `combobox`                                                           | Shadow `<div part="trigger" role="combobox" tabindex="0">` (decision A) | Always                                                                                                                                                                                                                                                           | Element that displays the value has role `combobox`                                                                                                                                                                                                              |
| Accessible name    | Text                                                                 | Shadow trigger                                                          | `aria-labelledby` → shadow `<label part="label">` wrapping the `label` slot; or `label` property → `aria-label` when there is no visible label (decision I)                                                                                                      | `label`, else `aria-labelledby` to a visible label, else `aria-label`                                                                                                                                                                                            |
| Value              | Text content                                                         | Shadow trigger (`part="value"` text)                                    | Label of the selected option                                                                                                                                                                                                                                     | Combobox displays its value                                                                                                                                                                                                                                      |
| Popup relationship | `aria-controls="listbox"`                                            | Shadow trigger                                                          | Always set (the listbox stays in the shadow tree while hidden)                                                                                                                                                                                                   | `aria-controls` points to the popup; may reference a hidden element                                                                                                                                                                                              |
| Expanded           | `aria-expanded` `true` / `false`                                     | Shadow trigger                                                          | `open` property                                                                                                                                                                                                                                                  | `false` when hidden, `true` when visible                                                                                                                                                                                                                         |
| Active option      | `aria-activedescendant="<option id>"`                                | Shadow trigger                                                          | Internal active index while open; removed when closed                                                                                                                                                                                                            | Points to the focused popup element while DOM focus stays on the combobox                                                                                                                                                                                        |
| Popup type         | `aria-haspopup="listbox"`                                            | Shadow trigger                                                          | Always (the example markup sets it)                                                                                                                                                                                                                              | Implicit for `combobox`; the pattern requires it only for other popup types. Set because the example sets it; it has no other effect                                                                                                                             |
| Autocomplete       | none (`aria-autocomplete` not set)                                   | n/a                                                                     | n/a                                                                                                                                                                                                                                                              | Applies to editable comboboxes; the select-only example does not set it                                                                                                                                                                                          |
| Popup role         | `listbox`                                                            | Shadow `part="listbox"`                                                 | Always. The example's listbox also has `tabindex="-1"` so a click inside it keeps focus in the widget; Minnow instead cancels `mousedown` on the listbox (Focus rules), so the listbox has no `tabindex`. Stage 5 checks that dragging its scrollbar still works | Popup has role `listbox`                                                                                                                                                                                                                                         |
| Popup name         | `aria-labelledby` → same shadow label                                | Shadow listbox                                                          | Always                                                                                                                                                                                                                                                           | Example labels the listbox                                                                                                                                                                                                                                       |
| Option role        | `option`, named by its text                                          | Shadow `part="option"` elements, one per `minnow-option` (decision B)   | Light-DOM `minnow-option` children                                                                                                                                                                                                                               | Option's text content is its name                                                                                                                                                                                                                                |
| Selected           | `aria-selected="true"` on the active option, `"false"` on the others | Shadow options                                                          | Internal active index (selection follows focus inside the popup); on open, the active option is the current value                                                                                                                                                | Pattern: "selection follows focus in the popup"; example table: only on the option referenced by `aria-activedescendant`. The example's script instead keeps it on the committed option (see APG pattern link). Native HTML-AAM: from each option's selectedness |
| Option disabled    | `aria-disabled="true"`                                               | Shadow option                                                           | `minnow-option[disabled]`                                                                                                                                                                                                                                        | Not in the pattern (Deviations)                                                                                                                                                                                                                                  |
| Disabled           | `aria-disabled="true"`, `tabindex` removed                           | Shadow trigger                                                          | `disabled` property or `<fieldset disabled>` (shared mixin)                                                                                                                                                                                                      | Not in the pattern. HTML-AAM 3.6.42 maps native `disabled` to `aria-disabled`                                                                                                                                                                                    |
| Required           | `aria-required="true"`                                               | Shadow trigger                                                          | `required` property                                                                                                                                                                                                                                              | Not in the pattern. HTML-AAM 3.6.116 maps native `required` to `aria-required`                                                                                                                                                                                   |
| Invalid            | `aria-invalid="true"` only once user-invalid; none before            | Shadow trigger; validity on the host via the shared mixin               | `required` with no option or only the placeholder selected, or `setCustomValidity()`; exposed after the user has picked an option or a submit was attempted (decision F)                                                                                         | Not in the pattern. HTML-AAM 3.6.116: no initial invalid state; expose it after interaction or a submit attempt                                                                                                                                                  |
| Description        | `ariaDescribedByElements` (element reflection)                       | Shadow trigger, through the package-internal `[ariaTarget]()` hook      | A `<minnow-tooltip>` whose trigger is the select, (decision R, approved)                                                                                                                                                                                         | Combobox pattern: `aria-describedby` when a description exists                                                                                                                                                                                                   |
| Host semantics     | none (generic)                                                       | Host                                                                    | Never: no `role` or `aria-*` on the host (CLAUDE.md 3.3)                                                                                                                                                                                                         | n/a                                                                                                                                                                                                                                                              |

## Keyboard

Rows are the two tables of the Select-Only Combobox example. None is provided natively by the
trigger; all are implemented by Minnow. Each row becomes one Stage 5 test with real key events
in all three engines.

**Closed**

| Key                  | Action                                                                                                                                                                                                                                                                              | Provided natively?               | Test                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------- |
| Tab                  | The combobox is one stop in the page Tab sequence; the listbox and options are not                                                                                                                                                                                                  | Yes (`tabindex="0"`, decision A) | Tab order compared with a native `<select>` in the same engine                      |
| Down Arrow           | Opens the listbox; active option is the current value; value unchanged                                                                                                                                                                                                              | No                               | Opens; `aria-activedescendant` is the selected option; `value` unchanged            |
| Alt + Down Arrow     | Opens the listbox; active option is the current value; value unchanged                                                                                                                                                                                                              | No                               | As above                                                                            |
| Up Arrow             | Opens the listbox and moves the active option to the first option (example's keyboard table; decision L)                                                                                                                                                                            | No                               | Opens; first enabled option active                                                  |
| Enter                | Opens the listbox; value unchanged                                                                                                                                                                                                                                                  | No                               | Opens; no `change`; does not submit the form                                        |
| Space                | Opens the listbox; value unchanged                                                                                                                                                                                                                                                  | No                               | Opens; page does not scroll                                                         |
| Home                 | Opens the listbox; active option is the first                                                                                                                                                                                                                                       | No                               | Opens; first enabled option active                                                  |
| End                  | Opens the listbox; active option is the last                                                                                                                                                                                                                                        | No                               | Opens; last enabled option active                                                   |
| Printable characters | Opens the listbox; active option is the first match. Characters typed within 500 ms match the whole string (case-insensitive prefix, searching from the option after the active one); repeating one character cycles through options that start with it; no match clears the string | No                               | Type "b" twice, then "bl" quickly, against a fixed list; wait 500 ms between groups |

**Open** (DOM focus stays on the combobox throughout)

| Key                  | Action                                                                                     | Provided natively?                | Test                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------ | --------------------------------- | --------------------------------------------------------------------------------- |
| Enter                | Sets the value to the active option, closes, focus stays on the combobox                   | No                                | `value` changes; `input` then `change` fire once; closed                          |
| Space                | Same as Enter                                                                              | No                                | As above; page does not scroll                                                    |
| Tab                  | Sets the value to the active option, closes, and focus moves to the next focusable element | No (default Tab is not prevented) | Value committed; focus on the next element                                        |
| Escape               | Closes; value unchanged; focus stays on the combobox                                       | No                                | Closed; no `change`; an ancestor dialog does not also close (measured in Stage 5) |
| Down Arrow           | Moves the active option to the next option; stays on the last                              | No                                | Active moves; stops at the end; skips disabled options                            |
| Up Arrow             | Moves the active option to the previous option; stays on the first                         | No                                | Active moves; stops at the start; skips disabled options                          |
| Alt + Up Arrow       | Sets the value to the active option and closes                                             | No                                | Value committed; closed                                                           |
| Home                 | Moves the active option to the first option                                                | No                                | First enabled option active                                                       |
| End                  | Moves the active option to the last option                                                 | No                                | Last enabled option active                                                        |
| PageUp               | Moves the active option up 10, or to the first                                             | No                                | With 25 options                                                                   |
| PageDown             | Moves the active option down 10, or to the last                                            | No                                | With 25 options                                                                   |
| Printable characters | Same as when closed                                                                        | No                                | As above                                                                          |

Moving the active option never changes `value` or fires events. The value is committed by
Enter, Space, Tab, Alt + Up Arrow, clicking an option, or focus leaving the combobox while it
is open (the example's rule; see decision K). Escape and clicking the trigger close without
committing.

## Focus rules

- Focusable element: the shadow trigger only. The host uses `delegatesFocus: true` and has no
  `tabindex`. The listbox and options are never focused.
- On open: DOM focus stays on the trigger. The active option is shown with a visible highlight
  (`part~="option-active"`), and Minnow scrolls it into view (`scrollIntoView({ block:
'nearest' })`), because browsers do not scroll to an `aria-activedescendant` target.
- On close (Enter, Space, Alt + Up Arrow, Escape, option click): focus stays on the trigger.
  Nothing has to be restored because focus never left.
- Pointer: `mousedown` on the listbox is canceled so clicking an option does not blur the
  trigger. Touch behavior: **verify** on iOS and Android in Stage 9 (manual pass).
- External `<label for>` on the host and `host.focus()`: focus the trigger, do not open the
  list (native `<select>` does not open on label click). **Verify** per engine in Stage 5 (focus
  tests, compared with a native `<select>`).
- Disabled: leaves the tab order. If focused when it becomes disabled, it matches the native
  control (Switch decision G; CLAUDE.md 3.5 exception): focus may move to the page body, and
  the docs tell authors to move focus first. WebKit keeps focus on an element whose `tabindex` is
  removed (CLAUDE.md 5, Host-role controls row), so the trigger is blurred when it becomes
  disabled while focused, as Switch does. If it is open when it becomes disabled, it closes
  without events (decision N, approved).
- Removal while open: the popover leaves with the host; the owner chooses the focus target.
- Open contract rule 5 (focus on close): DOM focus never enters the listbox, so there is nothing
  to move. Closing by Tab or focus loss leaves focus where the user moved it.
- Indicator: `:focus-visible` outline on `part="trigger"` using the focus ring tokens, at
  least 3:1 against the surface. The active option's highlight must also be visible in
  forced-colors mode (system colors `Highlight` / `HighlightText`).

## Open contract (CLAUDE.md section 6, disclosure.spec.md)

Decision H (approved) said Select follows whatever Disclosure defines. Disclosure decisions E–I
define six rules, implemented in `src/internal/open-contract.ts` (`OpenContractMixin`,
`requestOpen(next, cancelable = true)`). Re-checked 2026-11-12:

| Rule                                                               | How Select follows it                                                                                                                                                                                                                                                                | Fit            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| 1. `open` property and attribute, default `false`, reflects        | Already in the API. Setting it shows the listbox anchored to the trigger with the active option on the current value. **Conflict:** setting it while disabled (decision N)                                                                                                           | Fits, except N |
| 2. `minnow-open` / `minnow-close` after render, `detail: { open }` | Fired after the listbox is shown and positioned with the active option scrolled into view / after it is hidden. The events table previously had no detail; now `{ open }`                                                                                                            | Fits           |
| 3. User actions only                                               | Keys in the Closed and Open tables, trigger click, option click, Tab, and focus loss are user actions. `open` in code, the methods, and a close caused by disabling or removing the select fire nothing                                                                              | Fits           |
| 4. Cancelable `minnow-before-open` / `minnow-before-close`         | Before-open: cancelable; a canceled open also skips the key's other effect (no type-ahead move). Before-close: cancelable for Enter, Space, Alt + Up Arrow, option click, Escape, and trigger click; a canceled close commits nothing. **Conflict:** Tab and focus loss (decision O) | Fits, except O |
| 5. Focus on close                                                  | DOM focus never leaves the trigger while open, so it never needs moving. Tab and focus loss leave focus where the user put it                                                                                                                                                        | Fits           |
| 6. `show()`, `hide()`, `toggle(force?)`                            | From the mixin; equal to setting `open`, no events. `show()` replaces native `showPicker()`. **Conflict:** while disabled (decision N)                                                                                                                                               | Fits, except N |

Commit and close together (Enter, Space, Alt + Up Arrow, option click, Tab, focus loss): the
order of `minnow-before-close`, the value change, `input`, `change`, and `minnow-close` is part
of decision O.

## Flagged risks

| Source (section 5 row or "new")                            | Difficulty                                                                                                                                                                                                                                                                                                            | Mitigation                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Status                                                                                                                                                                                                                      |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| All                                                        | IDREFs cannot cross shadow boundaries                                                                                                                                                                                                                                                                                 | Trigger, label, listbox, and options are all in the shadow root, so `aria-labelledby`, `aria-controls`, and `aria-activedescendant` are plain same-tree IDREFs. An author's `aria-label` / `aria-labelledby` on the host is not forwarded; docs point to the `label` slot and `label` property                                                                                                                                                                                   | Designed                                                                                                                                                                                                                    |
| All form-associated                                        | Lit renders before reflecting `disabled`, so a `formDisabledCallback` from that reflection is dropped                                                                                                                                                                                                                 | Reuse `FormControlMixin` (which builds on `FormAssociatedMixin` and `fieldset-disabled.ts`)                                                                                                                                                                                                                                                                                                                                                                                      | Shared code exists                                                                                                                                                                                                          |
| All (testing)                                              | The accessibility tree cannot be checked automatically                                                                                                                                                                                                                                                                | DOM-level tests plus axe; Chromium tree via CDP where needed; Firefox and WebKit in Stage 9                                                                                                                                                                                                                                                                                                                                                                                      | Known                                                                                                                                                                                                                       |
| Combobox                                                   | `aria-activedescendant` announcements are uneven across screen readers                                                                                                                                                                                                                                                | Same-tree IDREF (the best-supported form); extended Stage 9 matrix: every arrow-key move, open, close, commit, and type-ahead recorded per pairing                                                                                                                                                                                                                                                                                                                               | Stage 9                                                                                                                                                                                                                     |
| Combobox                                                   | Options mirrored from light-DOM data elements                                                                                                                                                                                                                                                                         | Decision B. `slotchange` does not fire when an existing option's text or attributes change, so `minnow-option` notifies its parent (internal, non-public event) and the parent re-reads                                                                                                                                                                                                                                                                                          | Decided (B: mirror)                                                                                                                                                                                                         |
| Checkbox, Switch                                           | Native `change` is not composed                                                                                                                                                                                                                                                                                       | Host dispatches a native-shaped `change`, and, because there is no inner native control to emit it, a native-shaped `input` first (decision G)                                                                                                                                                                                                                                                                                                                                   | Decided (G)                                                                                                                                                                                                                 |
| Checkbox                                                   | External `<label for>` focuses but does not name the inner control                                                                                                                                                                                                                                                    | Same gap. Primary name is the `label` slot; `label` property when there is no visible text. Record what each screen reader announces for an external label                                                                                                                                                                                                                                                                                                                       | Designed; Stage 9                                                                                                                                                                                                           |
| Button, button-based widgets                               | WebKit leaves buttons out of the Tab order by default                                                                                                                                                                                                                                                                 | Decision A chose a `div` trigger, so this row does not apply. Tab-order parity with a native `<select>` is still measured in Stage 5                                                                                                                                                                                                                                                                                                                                             | Not applicable (A: `div` trigger)                                                                                                                                                                                           |
| Tooltip                                                    | Top-layer positioning                                                                                                                                                                                                                                                                                                 | Adopt the anchored popup built with Tooltip (`src/internal/anchored-popup.ts`): `popover="manual"` in the top layer, `showAnchored(listbox, trigger)` sets the trigger as the implicit anchor, `data-placement="block-end"`, flips with `flip-block, flip-inline`. What it lacks for a listbox is decision P; its two engine defects are decision Q (see "Anchored popup")                                                                                                       | Shared code exists; P and Q decided                                                                                                                                                                                         |
| New                                                        | Whether `aria-labelledby` to a shadow `<label>` that contains a `<slot>` computes the name from the slotted text in every engine                                                                                                                                                                                      | Stage 4 measures it (Chromium via CDP; others in Stage 9). Fallback: the `label` property                                                                                                                                                                                                                                                                                                                                                                                        | Measured in Chromium via CDP (Stage 4, 2026-11-12): the combobox and listbox are named from the slotted label text. Firefox and WebKit: Stage 9                                                                             |
| New                                                        | `FormControlMixin.validationTarget()` uses the native control as both the source of validity and the anchor for the browser's validation message. Select has no visible native control                                                                                                                                | Decision F: a hidden native `<select>` in the shadow root supplies native validity and the localized message; the optional `validationAnchor()` hook (already added by Switch, default unchanged for Checkbox) points the message at the trigger. No shared-code change remains                                                                                                                                                                                                  | Decided (F); hook exists. Stage 4 verifies the hidden select                                                                                                                                                                |
| New                                                        | CSS anchor positioning is recent                                                                                                                                                                                                                                                                                      | MDN browser-compat-data 8.1.9 (2026-11-12): `anchor-name`, `position-area`, `position-try-fallbacks`, and `anchor-size()` in Chrome 125–129+, Firefox 147+, Safari 26+; `position-anchor` fully only from Chrome 151, Firefox 151, Safari 27 (partial before: wrong initial value). All are in the last two versions of every target. Set `position-anchor` explicitly rather than relying on its initial value. Stage 6 still tests placement and flipping in all three engines | Measured by Tooltip (Stages 6–7, 2026-11-12): placement on every side, flipping, an anchor in another shadow root, and following the anchor on scroll pass in Chromium, Firefox, and WebKit. Two engine defects: rows below |
| New                                                        | Escape closes the list; inside a native `<dialog>` the same key press could also close the dialog                                                                                                                                                                                                                     | Stage 5 test inside a `<dialog>`; `preventDefault()` and stop the event only when the list was open. Tooltip measured that consuming Escape this way keeps a modal `<dialog>` open in all three engines (its listener is on `document` in the capture phase; Select's is on the focused trigger, so Stage 5 still tests it)                                                                                                                                                      | Tested (Stage 5): the first Escape closes only the list and a modal `<dialog>` stays open, in all three engines                                                                                                             |
| New                                                        | Committing on focus loss (example rule) means clicking elsewhere after arrowing commits the active option                                                                                                                                                                                                             | Pointer hover does not move the active option, so only deliberate keyboard movement can be committed this way (decision K)                                                                                                                                                                                                                                                                                                                                                       | Decided (K: commit)                                                                                                                                                                                                         |
| New                                                        | The custom list replaces the native picker on touch devices                                                                                                                                                                                                                                                           | Stage 9 on iOS and Android: target sizes, scrolling inside the list, screen reader swipe order                                                                                                                                                                                                                                                                                                                                                                                   | Stage 9                                                                                                                                                                                                                     |
| New                                                        | Customizable select is in Chrome, Edge, and Safari but not Firefox (flag only). Minnow's custom widget may become redundant, and authors may compare it with the native one                                                                                                                                           | Decision M                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Decided (M: custom everywhere; revisit when Firefox ships it)                                                                                                                                                               |
| New                                                        | Re-picking the current option: the HTML spec's pick algorithm fires `input` and `change` without checking for a change; browsers may not                                                                                                                                                                              | Stage 5 measures native behavior per engine; decision G sets Minnow's rule                                                                                                                                                                                                                                                                                                                                                                                                       | Measure in Stage 5                                                                                                                                                                                                          |
| CLAUDE.md 3.3 vs section 5                                 | Section 3.3 has two branches (native element in the shadow root, or role on the host). A shadow-root ARIA widget is neither, although the section 5 Combobox row prescribes it                                                                                                                                        | Follow the section 5 Combobox row (Semantics placement decision). Propose a one-line addition to section 3.3 at Stage 10 (diff shown first)                                                                                                                                                                                                                                                                                                                                      | Flagged                                                                                                                                                                                                                     |
| Open-state components (CLAUDE.md 5, added with Disclosure) | Lit renders asynchronously, so after-events could fire before the listbox is shown; focus on close                                                                                                                                                                                                                    | `OpenContractMixin` and `requestOpen(next, cancelable)` (`src/internal/open-contract.ts`) render with `performUpdate()` before `minnow-open` / `minnow-close`. Focus on close does not apply (focus never enters the listbox)                                                                                                                                                                                                                                                    | Shared code exists                                                                                                                                                                                                          |
| All (docs tooling) (CLAUDE.md 5, added with Disclosure)    | The manifest analyzer records an unnamed event when the name is built at run time                                                                                                                                                                                                                                     | Dispatch the open-contract events through `requestOpen()`, and `minnow-option`'s internal change notification and `input` / `change` through module-level helpers; document events with `@fires`                                                                                                                                                                                                                                                                                 | Known pattern                                                                                                                                                                                                               |
| Host-role controls (CLAUDE.md 5, added with Switch)        | WebKit keeps focus on an element whose `tabindex` is removed, unlike a native control being disabled                                                                                                                                                                                                                  | Applies to the `div` trigger (decision A): blur it when it becomes disabled while focused; parity test against a native `<select>` in Stage 5                                                                                                                                                                                                                                                                                                                                    | Designed                                                                                                                                                                                                                    |
| Host-role controls (CLAUDE.md 5, added with Switch)        | WebKit focuses a `tabindex` element on click and `<label for>`, and keeps it in the Tab order                                                                                                                                                                                                                         | Applies to the `div` trigger. Keep it in the Tab order in every engine (decision A). Stage 5 records whether a native `<select>` differs in Safari with default settings                                                                                                                                                                                                                                                                                                         | Measure in Stage 5                                                                                                                                                                                                          |
| Host-role form controls (CLAUDE.md 5, added with Switch)   | Chromium exposed a form-associated host as invalid from its validity before any interaction                                                                                                                                                                                                                           | Select's host has no role, and `aria-invalid` is set on the trigger only once user-invalid (F). Stage 4 checks Chromium's tree via CDP for an invalid state on the generic host; if present, set `internals.ariaInvalid = 'false'` until user-invalid, as Switch does                                                                                                                                                                                                            | Measured (Stage 4): present in Chromium; mitigated (see Stage 4 row below)                                                                                                                                                  |
| Switch (CLAUDE.md 5, added with Switch)                    | A commit made in a component's own `click` listener runs before page `click` listeners on the host, so they see `input` and `change` first                                                                                                                                                                            | Applies to clicking an option: the shadow option's listener commits before the click reaches host listeners. Document it; Stage 5 test asserts the order                                                                                                                                                                                                                                                                                                                         | Document                                                                                                                                                                                                                    |
| All (testing) (CLAUDE.md 5, extended with Switch)          | axe does not check roles set through `ElementInternals`                                                                                                                                                                                                                                                               | Not this case: Select's roles and states are attributes on shadow elements, which axe reads. Chromium's tree via CDP is still used for name computation through the slot                                                                                                                                                                                                                                                                                                         | n/a (attributes)                                                                                                                                                                                                            |
| New (from `tooltip.spec.md`, proposed for CLAUDE.md 5)     | Logical `position-area` keywords resolve against the top layer's containing block, which always has the document's direction                                                                                                                                                                                          | Built into the anchored popup (`self-*` keywords); nothing for Select to do. Stage 6 RTL test for the listbox                                                                                                                                                                                                                                                                                                                                                                    | Shared code exists                                                                                                                                                                                                          |
| New (from `tooltip.spec.md`, proposed for CLAUDE.md 5)     | Firefox places an anchored popover mirrored to the far side (often off-screen) when it is RTL in an LTR document                                                                                                                                                                                                      | For a listbox this hides the options from pointer users in that case; keyboard use and `aria-activedescendant` still work. Decision Q (approved: known defects)                                                                                                                                                                                                                                                                                                                  | Decision Q                                                                                                                                                                                                                  |
| New (from `tooltip.spec.md`, proposed for CLAUDE.md 5)     | Firefox and Safari ignore `position-visibility: anchors-visible` for an anchor clipped by a scroll container                                                                                                                                                                                                          | An open listbox would float at the container edge if the page scrolls the trigger out of a scroll box. Decision Q (approved: known defects)                                                                                                                                                                                                                                                                                                                                      | Decision Q                                                                                                                                                                                                                  |
| New                                                        | The anchored popup has no start alignment, no width matching the anchor, no scrolling maximum height, and no offset: a listbox needs all four                                                                                                                                                                         | Decision P (approved: shared, opt-in)                                                                                                                                                                                                                                                                                                                                                                                                                                            | Decision P                                                                                                                                                                                                                  |
| New (Stage 6)                                              | WebKit (Safari 27.2) reports support for `position-try-order: most-block-size` but ignores it. With the list capped to the available space (decision P), a long list near the bottom of the viewport opens downward, squeezed into the space left (21 px measured), instead of flipping up. Chromium and Firefox flip | Known defect, decided with Kelsey Jackson 2026-11-12 (as decision Q): the CSS is kept; `anchored-popup.test.ts` asserts the flip in Chromium and Firefox and the defect in WebKit, so a fix is noticed. Keyboard, focus, and screen reader use are unaffected. Docs note it. CLAUDE.md section 5 row at Stage 10 (diff first)                                                                                                                                                    | Known defect                                                                                                                                                                                                                |
| New (Stage 4)                                              | Chromium exposed the required select's generic host as invalid before any interaction (measured via CDP 2026-11-12), as the Switch row describes                                                                                                                                                                      | `internals.ariaInvalid` is `'false'` until user-invalid; tested                                                                                                                                                                                                                                                                                                                                                                                                                  | Fixed; tested                                                                                                                                                                                                               |
| New (Stage 5)                                              | A native `<select>` is a Tab stop in all three engines in this test setup, WebKit included (measured 2026-11-12); so is the Select's trigger                                                                                                                                                                          | Tab-order parity asserted in all three engines. Safari with default settings on a real Mac is still a Stage 9 check                                                                                                                                                                                                                                                                                                                                                              | Measured                                                                                                                                                                                                                    |
| New                                                        | Open contract rule 4 (cancelable `minnow-before-close`) cannot be honored when focus is already leaving (Tab, focus loss with commit, decision K): the listbox would stay open with focus elsewhere and no `aria-activedescendant` owner                                                                              | Decision O (approved)                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Decision O                                                                                                                                                                                                                  |
| New                                                        | Open contract rules 1 and 6 let code open the listbox while the select is disabled; native `showPicker()` throws on a disabled `select`                                                                                                                                                                               | Decision N (approved: stays closed)                                                                                                                                                                                                                                                                                                                                                                                                                                              | Decision N                                                                                                                                                                                                                  |
| New                                                        | A `<minnow-tooltip>` on the select (decision R adopts the hook) opens on keyboard focus and listens for Escape on `document` in the capture phase, so with both open the first Escape closes the tooltip and only the second closes the listbox                                                                       | Stage 5 test with both open; record the two-step Escape in the docs. The tooltip sits on `block-start` and the listbox on `block-end`, so they do not overlap by default                                                                                                                                                                                                                                                                                                         | Depends on R                                                                                                                                                                                                                |
| Button audit H1                                            | Focus lost when a focused control becomes disabled                                                                                                                                                                                                                                                                    | Match the native control (Switch decision G; CLAUDE.md 3.5 exception added 2026-11-12); blur the trigger in WebKit, which keeps focus when `tabindex` is removed (see Focus rules)                                                                                                                                                                                                                                                                                               | Decided (Switch G: match native)                                                                                                                                                                                            |
| Button, Switch, Tabs, Accordion, Dialog, Menu Button       | n/a                                                                                                                                                                                                                                                                                                                   | Not this pattern                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | n/a                                                                                                                                                                                                                         |

Rows marked "New" must be added to CLAUDE.md section 5 in the same PR (Stage 10, diff shown
first).

## Semantics placement decision

- Branch: **neither A nor B exactly; a shadow-root ARIA widget.** No native element gives a
  styleable select, so Branch A (native element) is not available. Branch B (role on the host)
  cannot work either, because `aria-activedescendant` must reference an option in the same tree
  as the element that has focus. CLAUDE.md section 5 (Combobox row) already resolves this case:
  the combobox and the listbox both render in the shadow root.
- Why: keeps every ARIA relationship a plain same-tree IDREF, which is the form with the widest
  screen reader support, and keeps `role`/`aria-*` off the host (CLAUDE.md 3.3).
- Checked 2026-11-12 against CLAUDE.md:
  - Section 5, Combobox row: "Input and listbox render in the same shadow root; options mirrored
    from light-DOM data elements; extra screen reader matrix". This spec does all three (the
    mirroring is decision B's default).
  - Section 3.3: its rules hold where they apply (no `role` or `aria-*` on the host; the IDREFs
    are in one tree). But 3.3 offers only two branches, and this is neither, so the section 5
    row is what authorizes it. Flagged in Flagged risks; a one-line 3.3 addition is proposed for
    Stage 10.
  - Section 3.4: a composite widget uses roving tabindex unless the pattern requires
    `aria-activedescendant`. The combobox pattern does: "DOM focus remains on the combobox".
  - Decision M (approved) builds this widget in every browser, so there is no Branch A variant.
- Accessible name source(s), in order of precedence:
  1. `label` property → `aria-label` on the trigger (for selects with no visible label).
  2. `label` slot content inside the shadow `<label>`, referenced by `aria-labelledby`.
  - An external `<label for="host-id">` focuses but does not name.
- Cross-tree relationships:
  - Name, popup, active option: none cross a tree boundary.
  - Options: light-DOM `minnow-option` elements are data. They sit in a hidden default slot
    (not rendered, not in the accessibility tree) and are mirrored into shadow options.
  - Form: host → owning `<form>` through `ElementInternals` (shared mixin).
  - Validation anchor: the trigger, a shadow-including descendant of the host (decision F).
  - Description (decision R, approved): trigger → a light-DOM `<minnow-tooltip>` host, through
    `ariaDescribedByElements` (shadow → ancestor tree, in scope), set by the description
    controller through the package-internal `[ariaTarget]()` hook.
  - Anchor: trigger → listbox through `showPopover({ source })` (an element reference, no
    `anchor-name`), both in the shadow root.

## Anchored popup (`src/internal/anchored-popup.ts`, `tooltip.spec.md`)

Decision J (approved) chose the Popover API and CSS anchor positioning with no JavaScript
positioning. Tooltip has since built the shared foundation. What Select uses as built:

- `showAnchored(listbox, trigger)` / `hideAnchored(listbox)`: `showPopover({ source: trigger })`
  makes the trigger the listbox's implicit anchor; both are in Select's shadow root.
- `anchoredPopupStyles` on the listbox: `position-anchor: auto`, `position-try-fallbacks:
flip-block, flip-inline`, `position-visibility: anchors-visible`, `inset: auto`, `margin: 0`,
  and `position-area` from `data-placement` using `self-*` keywords (placement follows the
  writing direction, fixed in Tooltip Stage 6). Select sets `data-placement="block-end"`; no
  public `placement` property (not in the approved API).
- Tokens: `--minnow-shadow-raised` and `--minnow-popup-max-block-size` exist (Tooltip build),
  so decision J's token follow-up is done.

What a listbox needs that the foundation does not provide (decision P, approved):

| Need                                                                                         | Foundation today                                                            | Smallest change                                                                                                                                                 |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Align with the trigger's inline-start edge (like a native select), growing toward inline-end | Centered on the anchor (`justify-self: anchor-center`) for block placements | `position-area: self-block-end span-self-inline-end` with `justify-self: start` for an opt-in `data-align="start"`                                              |
| At least as wide as the trigger                                                              | Not provided                                                                | `min-inline-size: anchor-size(self-inline)` for an opt-in attribute (`anchor-size()` in Chrome 125, Firefox 147, Safari 26 per `tooltip.spec.md`)               |
| Scroll inside a maximum height, never taller than the space available                        | Not provided (Tooltip has no size rules)                                    | `max-block-size: min(var(<token>), 100%)` and `overflow-y: auto` (in a `position-area`, `100%` is the available area). Stage 6 checks flipping with a long list |
| A gap so the trigger's focus ring stays visible while open (focus stays on the trigger)      | `margin: 0`; each component adds its own offset                             | A component token `--minnow-select-listbox-offset` (fallback `--minnow-space-1`) as a margin on the anchor side, as Tooltip does                                |
| Default side `block-end`                                                                     | Provided (`data-placement`)                                                 | None                                                                                                                                                            |

Engine defects measured with Tooltip that also affect a listbox (decision Q, approved): Firefox's
mirrored placement in an RTL section of an LTR page, and Firefox and Safari not hiding a popup
whose anchor is clipped by a scroll container.

## API

### Properties and attributes

`minnow-select`

| Property                                                          | Attribute        | Type                  | Default                     | Reflects | Native equivalent           | Description                                                                                                                                                                             |
| ----------------------------------------------------------------- | ---------------- | --------------------- | --------------------------- | -------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                                                           | none             | `string`              | value of the default option | n/a      | `select.value`              | Live value. Setting it selects the first option with that value; a value that matches no option selects nothing and reads back as `''` (native). Decision D                             |
| `open`                                                            | `open`           | `boolean`             | `false`                     | Yes      | none                        | Whether the listbox is shown. Open contract rule 1: settable, reflects, no events when set in code. Styled with `:host([open])`. While disabled it stays `false` (decision N, approved) |
| `disabled`                                                        | `disabled`       | `boolean`             | `false`                     | Yes      | `select.disabled`           | From the shared mixin. Removes the select from the tab order and from form data and validation                                                                                          |
| `required`                                                        | `required`       | `boolean`             | `false`                     | Yes      | `select.required`           | A non-placeholder option must be selected for the form to submit                                                                                                                        |
| `name`                                                            | `name`           | `string`              | `''`                        | Yes      | `select.name`               | From the shared mixin. Form field name                                                                                                                                                  |
| `label`                                                           | `label`          | `string \| undefined` | `undefined`                 | No       | none (maps to `aria-label`) | Accessible name when there is no visible label. Same meaning as on Button and Checkbox                                                                                                  |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none (read-only) | as native             | n/a                         | n/a      | same names on `select`      | From the shared mixin                                                                                                                                                                   |

Methods: `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` from the shared
mixin; `show()`, `hide()`, and `toggle(force?)` from the open contract (rule 6: equal to setting
`open`, no events; `toggle` returns the new state). `show()` is the equivalent of native
`showPicker()`, which is not added.

`minnow-option`

| Property          | Attribute  | Type      | Default           | Reflects                                                        | Native equivalent        | Description                                                                                                                                                                                          |
| ----------------- | ---------- | --------- | ----------------- | --------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`           | `value`    | `string`  | the option's text | Yes (the attribute only; the text fallback is not written back) | `option.value`           | Value submitted when this option is selected: the `value` attribute, else the text with whitespace stripped and collapsed (native). An explicit empty string on the first option marks a placeholder |
| `defaultSelected` | `selected` | `boolean` | `false`           | Yes                                                             | `option.defaultSelected` | Default selection, restored on form reset. Decision D                                                                                                                                                |
| `selected`        | none       | `boolean` | `false`           | n/a                                                             | `option.selected`        | Live selectedness. Setting it selects this option (and deselects the others) without firing events. Decision D                                                                                       |
| `disabled`        | `disabled` | `boolean` | `false`           | Yes                                                             | `option.disabled`        | Cannot be chosen; skipped by keyboard navigation                                                                                                                                                     |

Not included in this version: `multiple`, option groups, `size`, `selectedIndex` /
`selectedOptions` / `options`, `showPicker()`, the `label` attribute on options (native options
have one; the option's text is used), `placeholder` property (decision E), rich option content
(decision B), `autofocus` handling, search or filtering (that is Combobox).

### Events

| Event                                        | Detail type       | Cancelable                                               | Fired when                                                                                                                                                                                   |
| -------------------------------------------- | ----------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input`                                      | none (`Event`)    | No                                                       | Decision G. Dispatched on the host when the user commits a different option, before `change`, as `new Event('input', { bubbles: true, composed: true })`, matching native                    |
| `change`                                     | none (`Event`)    | No                                                       | Decision G. Dispatched on the host after `input`, as `new Event('change', { bubbles: true })` (not composed), matching Checkbox                                                              |
| `minnow-before-open`                         | `{ open: true }`  | Yes                                                      | Open contract rule 4. The user is about to open the listbox (keys in the Closed table, trigger click). `preventDefault()` keeps it closed and the key does nothing else (no type-ahead move) |
| `minnow-before-close`                        | `{ open: false }` | Yes, except when focus is leaving (decision O, approved) | The user is about to close it: Enter, Space, Alt + Up Arrow, option click, Escape, trigger click (cancelable); Tab and focus loss (decision O). Canceling keeps it open and commits nothing  |
| `minnow-open`                                | `{ open: true }`  | No                                                       | Open contract rule 2. The user opened it; the listbox is shown and positioned, and the active option is set and scrolled into view                                                           |
| `minnow-close`                               | `{ open: false }` | No                                                       | Open contract rule 2. The user closed it; the listbox is hidden. On a commit, after `input` and `change` (order: decision O, approved)                                                       |
| `click`, `focus`, `blur`, `keydown` (native) | n/a               | n/a                                                      | Pass through; not re-emitted                                                                                                                                                                 |
| `invalid` (native)                           | n/a               | Yes                                                      | Fired on the host by the platform when validation fails                                                                                                                                      |

No event fires for programmatic changes to `value` or `open` (including `show()`, `hide()`,
`toggle()`), or when the user re-selects the current option (CLAUDE.md 6; also native). The four
open-contract events are `CustomEvent`s, bubble, are composed, and carry `detail: { open }`
(open contract, `src/internal/open-contract.ts`). They are dispatched through
`requestOpen(next, cancelable)`, which renders before the after-event.

### Slots

| Slot            | Purpose                  | Notes                                                                                                              |
| --------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| (default)       | `minnow-option` elements | Data only: hidden, mirrored into the shadow listbox. Other content is ignored                                      |
| `label`         | Visible label text       | Inside the shadow `<label>`; names the combobox and the listbox. Clicking it focuses the select without opening it |
| `start` / `end` | Not provided             | Can be added later without a breaking change                                                                       |

### Parts

| Part      | Element                                             | Description                                                                                                                                                   |
| --------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base`    | `<div>`                                             | Root; wraps label, trigger, and listbox                                                                                                                       |
| `label`   | `<label>` wrapping the `label` slot                 | Visible label                                                                                                                                                 |
| `trigger` | `<div role="combobox" tabindex="0">` (decision A)   | The combobox; shows the value and the icon; carries the focus outline; at least 24×24 CSS px                                                                  |
| `value`   | `<span>`                                            | Text of the selected option                                                                                                                                   |
| `icon`    | `<span aria-hidden="true">` with an inline SVG      | Open indicator (chevron, `currentColor`)                                                                                                                      |
| `listbox` | `<div popover="manual" data-placement="block-end">` | The popup, in the top layer, placed by the anchored popup (`src/internal/anchored-popup.ts`) against the trigger; `part="listbox"` unchanged                  |
| `option`  | `<div>` per option                                  | Also carries `option-active`, `option-selected` (the committed value), and `option-disabled` as extra part names, so each state can be styled with `::part()` |

The hidden native `<select>` used for validation (decision F) is not structural and has no
part.

### Tokens

| Component token                          | Semantic fallback                                                                 | Used for                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `--minnow-select-bg`                     | `--minnow-color-surface`                                                          | Trigger background                                                                    |
| `--minnow-select-fg`                     | `--minnow-color-text`                                                             | Trigger text, label text, icon                                                        |
| `--minnow-select-border-color`           | `--minnow-color-border`                                                           | Trigger border (3:1 non-text contrast)                                                |
| `--minnow-select-border-color-hover`     | `--minnow-color-action-bg`                                                        | Trigger border on hover and when open                                                 |
| `--minnow-select-border-width`           | `--minnow-border-width`                                                           | Trigger and listbox border                                                            |
| `--minnow-select-radius`                 | `--minnow-radius-control`                                                         | Trigger corners                                                                       |
| `--minnow-select-padding-inline`         | `--minnow-space-3`                                                                | Trigger and option inline padding                                                     |
| `--minnow-select-padding-block`          | `--minnow-space-2`                                                                | Trigger and option block padding                                                      |
| `--minnow-select-gap`                    | `--minnow-space-2`                                                                | Space between label and trigger, and between value and icon                           |
| `--minnow-select-min-size`               | `--minnow-target-size-min`                                                        | Minimum block size of the trigger and of each option                                  |
| `--minnow-select-icon-size`              | `--minnow-control-size`                                                           | Icon size                                                                             |
| `--minnow-select-bg-disabled`            | `--minnow-color-disabled-bg`                                                      | Trigger background when disabled                                                      |
| `--minnow-select-fg-disabled`            | `--minnow-color-disabled-fg`                                                      | Trigger text, border, and icon when disabled; disabled option text                    |
| `--minnow-select-listbox-bg`             | `--minnow-color-surface`                                                          | Listbox background                                                                    |
| `--minnow-select-listbox-border-color`   | `--minnow-color-border-subtle`                                                    | Listbox border; `CanvasText` in forced colors                                         |
| `--minnow-select-listbox-radius`         | `--minnow-radius-popup`                                                           | Listbox corners                                                                       |
| `--minnow-select-listbox-padding`        | `--minnow-space-1`                                                                | Space between the listbox edge and the options                                        |
| `--minnow-select-listbox-shadow`         | `--minnow-shadow-raised` (exists since Tooltip: global `--minnow-scale-shadow-8`) | Listbox elevation                                                                     |
| `--minnow-select-listbox-max-block-size` | `--minnow-popup-max-block-size` (exists since Tooltip: 20rem)                     | Listbox maximum height before it scrolls                                              |
| `--minnow-select-listbox-offset`         | `--minnow-space-1` (**new component token, decision P, approved**)                | Gap between trigger and listbox, so the trigger's focus ring stays visible while open |
| `--minnow-select-option-bg-active`       | `--minnow-color-selected-bg`                                                      | Active option background                                                              |
| `--minnow-select-option-fg-active`       | `--minnow-color-selected-fg`                                                      | Active option text                                                                    |
| `--minnow-select-option-indicator-color` | `--minnow-color-action-bg`                                                        | Bar at the active option's inline-start edge                                          |
| `--minnow-select-option-indicator-width` | `--minnow-indicator-width`                                                        | Width of that bar                                                                     |
| `--minnow-select-option-radius`          | `--minnow-radius-control`                                                         | Option corners                                                                        |
| `--minnow-select-focus-ring-color`       | `--minnow-focus-ring-color`                                                       | Focus outline color                                                                   |
| `--minnow-select-focus-ring-width`       | `--minnow-focus-ring-width`                                                       | Focus outline width                                                                   |
| `--minnow-select-focus-ring-offset`      | `--minnow-focus-ring-offset`                                                      | Focus outline offset                                                                  |

State styling: `:host([open])`, `:host(:state(disabled))` (set by the shared mixin), and the
option part names above. Hover on options uses `[part~='option']:hover` and does not move the
active option.

Forced colors (`@media (forced-colors: active)`): trigger border `ButtonText`; active option
`Highlight` background with `HighlightText` text; committed-value check mark in `currentColor`;
disabled text `GrayText`; listbox border `CanvasText` (the shadow disappears, so the border
carries the edge). No `forced-color-adjust: none`.

RTL: logical properties only; the icon sits at inline-end. Motion: only the trigger border
eases, over `--minnow-motion-duration-short` (0s under `prefers-reduced-motion: reduce`); moving
the active option is never animated. The active option is a tinted background
(`--minnow-color-selected-bg`, 15.71:1 for its text in light, 13.28:1 in dark) plus an
indicator bar at its inline-start edge in `--minnow-color-action-bg`, so it is not shown by
color alone.

### Form behavior

- Form-associated: **yes**, through `FormControlMixin(LitElement)` (`src/internal/form-control.ts`).
- Value submitted: `formValue()` returns `{ value, state: value }`; nothing is submitted while
  disabled or while `name` is empty (platform rules).
- Default selection: the **last** option with the `selected` attribute; otherwise the first
  enabled option (native: HTML spec selectedness setting algorithm). Decision D.
- Validity: `required` reports `valueMissing` when the selected option is the placeholder.
  Source of validity and of the localized message: decision F. Re-checked 2026-11-12 against
  `src/internal/form-control.ts`: the optional `validationAnchor(target)` hook already exists
  (added by Switch, decision D there, defaulting to the target), and `ValidationTarget` already
  includes `HTMLSelectElement`. Select overrides `validationTarget()` to return the hidden
  native `<select>` and `validationAnchor()` to return the trigger (a shadow-including
  descendant, which `setValidity()` accepts). No change to shared code is needed; F fits as
  approved. Switch's hidden native checkbox (`hidden`, `aria-hidden`, `tabindex="-1"`) is the
  model for the hidden select.
- `formDisabledCallback`: handled by the shared mixin.
- `formResetCallback`: restore the default selection; update form value and validity.
- `formStateRestoreCallback(state)`: `value = state` when an option has that value.

## Re-check against built code (2026-11-12)

The spec was approved before Disclosure, Switch, and Tooltip were built. Approved decisions A–M
are not reopened; this records what the built code settles, and the new decisions N–R.

- **Open contract (H):** followed rule by rule ("Open contract"). Conflicts: N and O.
- **Anchored popup (J):** adopted as built ("Anchored popup"). Gaps: P. Engine defects: Q.
- **Description (deferred):** the controller exists. Decision R.
- **Validation (F):** fits unchanged. `validationAnchor()` and `HTMLSelectElement` support are
  already in `form-control.ts` (added by Switch); Select's Stage 4 changes no shared code.
- **Verify items:**
  - Name through a slotted `<label>`: still Stage 4; partial Chromium evidence from Tooltip
    and Disclosure.
  - `:state()` support: resolved. `ElementInternals.states` is in Chrome 90+, Firefox 126+,
    Safari 17.4+ (MDN browser-compat-data, read for Switch), and `:state(disabled)` styling
    tests pass in all three engines for Checkbox and Switch. Select's `:host(:state(disabled))`
    is safe.
  - Anchor positioning in all three engines: resolved by Tooltip's tests, with two defects (Q).
  - Escape inside a `<dialog>`: Tooltip's evidence; Stage 5 still tests Select's handler.
  - Focus when disabled while focused (Button H1): resolved, match native (Switch G).
  - Hidden native control as a validity source: works for Switch's hidden checkbox in all
    three engines; the hidden `<select>` is still checked in Stage 4.
  - Still open: label click does not open (Stage 5), re-picking the current option (Stage 5),
    Safari Tab order parity (Stage 5), touch (Stage 9).
- **CLAUDE.md section 5:** applicable rows added since approval are in Flagged risks.

## Later changes (2026-11-30): a visible `label`

The `label` attribute is now the visible label, as plain text, instead of an invisible name
(CLAUDE.md section 6, Labels, approved 2026-11-30). It is the label slot's fallback content, so
the slot, for markup, wins when both are set, and either way the same element names the
control: the shadow `<label>` the combobox and listbox reference with `aria-labelledby`. `aria-label` is no longer set. The new `hide-label` attribute hides the label
visually and keeps it as the name. Tests changed and added for both; docs examples that meant an
invisible name now add `hide-label`. Chromium's tree (CDP) names the control from the fallback
text, and with `hide-label`.

## Reviewer decisions

Recorded 2026-11-12. Kelsey Jackson approved the proposed default (in bold) for every decision,
A–M, one at a time. Follow-ups outside this spec, each to be shown as a diff before editing:
CLAUDE.md section 9 backlog row (H), section 2 naming note for `minnow-option` (C), section 6
note on native-shaped form events (G), and section 3.3 note on shadow-root ARIA widgets (Flagged
risks). Done since approval: the two semantic tokens in `tokens.css` (J, added by the Tooltip
build) and the optional `validationAnchor()` hook in `FormControlMixin` (F, added by Switch).

Decisions N–R were added on 2026-11-12 after re-checking against the built open contract,
anchored popup, and description controller (see "Re-check against built code"). Kelsey Jackson
approved the proposed default for each, one at a time, the same day. Decision P adds opt-in
rules to the shared `src/internal/anchored-popup.ts` (Tooltip opts into none, so its tests must
pass unchanged).

- **A. Trigger element.** _Approved: default._ **`<div role="combobox" tabindex="0">`**, as in the APG example. It is
  always in the Tab order, and a click on the label does not activate it. Alternative:
  `<button role="combobox">` (native focus and `disabled`, but Safari's default settings skip
  buttons on Tab, a label click would fire `click` and open the list, and Enter/Space arrive as
  `click`). The earlier guide suggested the button; the APG fetch and CLAUDE.md section 5's
  WebKit row changed the recommendation.
- **B. Option model.** _Approved: default._ **Text-only options mirrored into the shadow root** (CLAUDE.md 5,
  Combobox row). Alternative: real slotted `minnow-option` elements as the options, linked with
  `ariaActiveDescendantElement` (in Chrome 135, Firefox 136, Safari 16.4 per MDN data, read
  2026-11-12), which allows icons and rich content but relies on a newer relationship whose
  screen reader support is unproven here. Changing later is breaking, because option styling
  moves from `::part(option)` to the light-DOM elements.
- **C. Option element name and location.** _Approved: default._ **`minnow-option`, in `src/components/select/option.ts`,**
  imported by `select.ts`, so Combobox can reuse it later. This departs from the letter of
  CLAUDE.md section 2 (`minnow-<parent>-<child>`, one component per folder), so it needs
  explicit approval. Alternative: `minnow-select-option`.
- **D. Default value.** _Approved: default._ **Mirror native:** `selected` attribute on an option is the default;
  `value` is a live property with no attribute; with no `selected` option the first enabled
  option is selected. Same approach as Checkbox decision A. On `minnow-option`, that means the
  native names: the `selected` attribute reflects `defaultSelected`, and `selected` is the live
  property (the draft had `selected` reflecting the default, which clashes with native
  `option.selected`). With several `selected` options the last wins (HTML spec). Alternative: a
  `value` attribute on `minnow-select` as the default (simpler in templates, diverges from
  native).
- **E. Placeholder.** _Approved: default._ **Mirror native:** the author provides a first option with `value=""`
  ("Choose a fruit"), as the APG example does; `required` rejects it. Alternative: a
  `placeholder` property with no option selected.
- **F. Validation source.** _Approved: default._ **A hidden native `<select required>` in the shadow root, kept in
  step with the options and value, as `validationTarget()`, plus a new optional
  `validationAnchor()` hook in `FormControlMixin`** (default: the target, so Checkbox is
  unchanged) so the browser's message points at the trigger. Whether a non-rendered select
  reports validity in every engine: **verify** in Stage 4. The trigger gets `aria-invalid="true"`
  only once the select is user-invalid (after the user picks an option or a submit is
  attempted), as HTML-AAM requires for native controls. Alternative: Minnow computes
  `valueMissing` itself with a fixed English message.
- **G. Change events.** _Approved: default._ **Native-shaped `input` (bubbles, composed) then `change` (bubbles, not
  composed) on the host**, extending Checkbox decision B. CLAUDE.md section 6 still says custom
  events are `minnow-<verb>`; a one-line addition there covering native-shaped form events is
  proposed for Stage 10. The events fire only when the committed value changes; re-picking the
  current option fires nothing, although the HTML spec's pick algorithm would fire both (Stage 5
  measures what browsers do, and this rule is revisited if they all fire).
- **H. Backlog position and open events.** _Approved: default._ Select is not in CLAUDE.md section 9. **Add it as a
  new row before Combobox and build it after Tooltip**, so the `open` API and events
  (Disclosure), top-layer use (Dialog), and anchored positioning (Tooltip) are established
  first, and `minnow-open` / `minnow-close` follow whatever Disclosure defines. Alternative:
  build it now; Select then establishes those three contracts and the later components follow
  it.
- **I. Label.** _Approved: default._ **A `label` slot inside a shadow `<label>`, plus the `label` property for
  `aria-label`**, matching Checkbox. Depends on the "verify" in Flagged risks about names
  computed through a slot.
- **J. Positioning.** _Approved: default._ **Popover API plus CSS anchor positioning, no JavaScript positioning.**
  Anchor positioning is in the last two versions of every target (Flagged risks). Also adds two
  semantic tokens to `tokens.css`: `--minnow-shadow-raised` (listbox elevation) and
  `--minnow-popup-max-block-size` (listbox height before it scrolls), reusable by later popups.
  Alternative: a small positioning controller in `src/internal/` using
  `getBoundingClientRect()`, if Stage 6 finds an engine gap.
- **K. Commit on focus loss.** _Approved: default._ **Follow the APG example:** when focus leaves an open combobox,
  the active option is committed. Alternative: close without committing (closer to what mouse
  users may expect; departs from the example).
- **L. Up Arrow on a closed select.** _Approved: default._ The sources disagree. **Follow the example's keyboard
  table: open and move the active option to the first option.** Alternatives: open on the
  current value, as the example's script does and as Down Arrow does; or open on the last
  option, the pattern's optional behavior.
- **M. Build approach, given customizable select.** _Approved: default._ Native `appearance: base-select` is in
  Chrome, Edge, and Safari, but not Firefox (flag only). **Build the custom widget in this
  spec for every browser**, so behavior and semantics are the same everywhere, and review the
  choice when Firefox ships customizable select. Alternatives: wrap a native `<select>`
  styled with `appearance: base-select` (Branch A) and fall back to this widget only in
  Firefox, which means two implementations and different semantics per browser; or wait and
  build no Select until Firefox ships it.

- **N. Opening while disabled.** _Approved: default._ Open contract rules 1 and 6 let code set `open`
  or call `show()` on a disabled select; native `showPicker()` throws on a disabled `select`.
  **Proposed: `open` stays `false` while disabled** (set back in `willUpdate`, as Tooltip does
  without a trigger); `show()` / `toggle()` do nothing and `toggle()` returns `false`; becoming
  disabled while open closes it without events. Alternatives: allow it (contract as written);
  or throw like `showPicker()`.
- **O. Closing when focus leaves, and event order on commit.** _Approved: default._ Tab and focus loss
  (decision K) commit and close after focus has already moved, so canceling
  `minnow-before-close` would leave an open listbox with focus elsewhere. **Proposed:
  `minnow-before-close` is not cancelable for Tab and focus loss** (`requestOpen(false, false)`,
  as Tooltip's Escape, decision G there); it stays cancelable for every other close. On a
  commit the order is `minnow-before-close`, then the value changes, the listbox closes and
  renders, then `input`, `change`, and `minnow-close`; a canceled close commits nothing.
  Alternatives: make it cancelable everywhere and, for Tab and focus loss, ignore the
  cancellation silently; or fire `minnow-close` before `input` / `change`.
  - **Implementation note (2026-11-12, Stage 3, approved by Kelsey Jackson):** the shared
    `requestOpen()` fired `minnow-close` straight after rendering, so this order needed a
    backward-compatible change to `src/internal/open-contract.ts`: an optional third argument,
    `afterApply`, run after the state is applied and rendered and before `minnow-open` /
    `minnow-close`. Select commits the value and fires `input` / `change` there. Disclosure and
    Tooltip do not pass it; their tests must pass unchanged.
- **P. Listbox sizing and alignment.** _Approved: default._ The anchored popup centers the popup and has
  no size rules ("Anchored popup"). **Proposed: add to the shared foundation, opt-in,** a
  start alignment, a minimum width from the anchor, and a scrolling maximum height that never
  exceeds the available space, because Menu Button and Combobox need the same; plus the
  component token `--minnow-select-listbox-offset` (fallback `--minnow-space-1`). Tooltip is
  unchanged (it opts into none of them). Alternative: put all of it in `select.styles.ts`
  (Select's own override of the shared styles), and move it to the foundation when a second
  component needs it.
- **Q. Anchored-popup engine defects.** _Approved: default._ Firefox mispositions the listbox in an RTL
  section of an LTR page; Firefox and Safari keep it visible when the trigger is scrolled out
  of a scroll box. **Proposed: accept both as known defects, as Tooltip did,** with tests that
  assert them so a fix is noticed, and docs notes. Keyboard and screen reader use are not
  affected. Alternatives: close the listbox when the trigger leaves view (an
  `IntersectionObserver` while open, which fixes the second defect only); or the small
  JavaScript positioning controller that decision J named as its fallback.
- **R. Description support.** _Approved: default._ The description controller exists. **Proposed: adopt
  it now** by adding the package-internal `[ariaTarget]()` hook (returns the trigger),
  as Button and Checkbox did, so `<minnow-tooltip for>` describes a select; with a Stage 5 test
  for the two-step Escape when a tooltip and the listbox are both open. Authors still have no
  public `aria-describedby` route (Deviations). Alternative: keep descriptions deferred.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-12 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester.
aria-activedescendant support is uneven (Flagged risks), so every kind of change has its own
scenario: opening, each arrow move, type-ahead, commit, Escape, and Tab. -->

### Test page

1. `npm install && npm run build`.
2. Create `demos/select-example.html` from the "Plain HTML setup" page in
   `select.docs.md`, and paste **all** examples from that file into `<main>`, in order.
3. After the last example, also paste this snippet. It adds a 25-option list (PageUp /
   PageDown), a native `<select>` for comparison, a select in a modal dialog, a select in a
   scrolling box, a right-to-left section in a left-to-right page, and a tooltip on a select.

   ```html
   <h2>Extra cases</h2>
   <minnow-select id="sr-long" name="number">
     <span slot="label">Number</span>
     <minnow-option>One</minnow-option>
     <minnow-option>Two</minnow-option>
     <minnow-option>Three</minnow-option>
     <minnow-option>Four</minnow-option>
     <minnow-option>Five</minnow-option>
     <minnow-option>Six</minnow-option>
     <minnow-option>Seven</minnow-option>
     <minnow-option>Eight</minnow-option>
     <minnow-option>Nine</minnow-option>
     <minnow-option>Ten</minnow-option>
     <minnow-option>Eleven</minnow-option>
     <minnow-option>Twelve</minnow-option>
     <minnow-option>Thirteen</minnow-option>
     <minnow-option>Fourteen</minnow-option>
     <minnow-option>Fifteen</minnow-option>
     <minnow-option>Sixteen</minnow-option>
     <minnow-option>Seventeen</minnow-option>
     <minnow-option>Eighteen</minnow-option>
     <minnow-option>Nineteen</minnow-option>
     <minnow-option>Twenty</minnow-option>
     <minnow-option>Twenty-one</minnow-option>
     <minnow-option>Twenty-two</minnow-option>
     <minnow-option>Twenty-three</minnow-option>
     <minnow-option>Twenty-four</minnow-option>
     <minnow-option>Twenty-five</minnow-option>
   </minnow-select>
   <p>
     <label for="sr-native">Native size</label>
     <select id="sr-native">
       <option>Small</option>
       <option>Medium</option>
       <option>Large</option>
     </select>
   </p>
   <p>
     <button type="button" onclick="document.querySelector('#sr-dialog').showModal()">
       Open dialog
     </button>
   </p>
   <dialog id="sr-dialog" aria-labelledby="sr-dialog-title">
     <h2 id="sr-dialog-title">Edit order</h2>
     <minnow-select name="dialog-size">
       <span slot="label">Cup size</span>
       <minnow-option>Small</minnow-option>
       <minnow-option selected>Medium</minnow-option>
       <minnow-option>Large</minnow-option>
     </minnow-select>
     <button type="button" onclick="this.closest('dialog').close()">Close</button>
   </dialog>
   <div style="block-size: 10rem; overflow: auto; border: 1px solid">
     <div style="block-size: 4rem"></div>
     <minnow-select name="scroll-box">
       <span slot="label">Inside a scroll box</span>
       <minnow-option>Alpha</minnow-option>
       <minnow-option>Beta</minnow-option>
     </minnow-select>
     <div style="block-size: 20rem"></div>
   </div>
   <div dir="rtl" lang="ar">
     <minnow-select name="mixed">
       <span slot="label">اللون</span>
       <minnow-option>أحمر</minnow-option>
       <minnow-option>أزرق</minnow-option>
     </minnow-select>
   </div>
   <p>
     <minnow-select id="sr-tip-select" name="speed">
       <span slot="label">Speed</span>
       <minnow-option>Slow</minnow-option>
       <minnow-option selected>Normal</minnow-option>
       <minnow-option>Fast</minnow-option>
     </minnow-select>
     <minnow-tooltip for="sr-tip-select">Applies to new uploads only.</minnow-tooltip>
   </p>
   ```

4. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/select-example.html`.
5. Reload the page before each pairing so every select starts from its default value.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Wording differs between screen
readers and versions ("combo box", "pop-up button", "collapsed" / "expanded", "1 of 3"), so
record what is actually spoken. A row passes when every item in "Must convey" is announced and
nothing wrong is: a second control for one select, a nameless control, the check mark read as
text, an option announced that is not the active one, or silence after a key press. For the
`aria-activedescendant` scenarios (S3–S10), record exactly what is spoken after **each** key
press; silence is a failure.

### Scenarios (same for every pairing)

| #   | Element (example) and action                                        | Must convey                                                                                                                                                                              |
| --- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "Size" (default), reached with Tab                                  | Name "Size"; role combobox (or equivalent); value "Small"; collapsed. One control.                                                                                                       |
| S2  | "Size": open with Down Arrow                                        | Expanded; the active option "Small" (and its position, if the screen reader gives one). Focus stays on the combobox.                                                                     |
| S3  | "Size", open: Down Arrow once                                       | "Medium" announced as the new active option.                                                                                                                                             |
| S4  | "Size", open: Down Arrow again                                      | "Large" announced. Pressing it again on the last option announces nothing new or repeats "Large" (no error).                                                                             |
| S5  | "Size", open: Up Arrow                                              | "Medium" announced.                                                                                                                                                                      |
| S6  | "Size", open: Home, then End                                        | "Small", then "Large".                                                                                                                                                                   |
| S7  | "Number" (25 options), open: PageDown, then PageUp                  | "Eleven", then "One".                                                                                                                                                                    |
| S8  | "Number", open: type "t", then "t", then wait and type "tw" quickly | "Two", then "Three", then "Ten" (the first "t" of the new search) and "Twelve" (case-insensitive prefix; a repeated letter cycles; a quick string matches).                              |
| S9  | "Size", closed: type "l"                                            | Opens; expanded; the active option "Large" announced. The value is still "Small" until committed.                                                                                        |
| S10 | "Size", closed: Up Arrow                                            | Opens; the active option "Small" (the first option, decision L).                                                                                                                         |
| S11 | "Size", open on "Large": Enter                                      | Collapsed; the new value "Large" announced (or available when the combobox is read again).                                                                                               |
| S12 | "Size", open, move to "Medium": Escape                              | Collapsed; the value is still "Large"; nothing else happens on the page.                                                                                                                 |
| S13 | "Size", open, move to "Small": Tab                                  | The value is committed: on Shift+Tab back, "Small" is the value. The next element after the select is announced.                                                                         |
| S14 | "Delivery time" (disabled option): open, Down Arrow                 | From "Morning", Down Arrow skips "Afternoon (full)" and announces "Evening". If the screen reader's own navigation reaches the disabled option, it is announced as unavailable / dimmed. |
| S15 | "Plan" (disabled)                                                   | Name, role, value "Team", unavailable / dimmed. Reachable by reading (browse mode / VoiceOver cursor), skipped by Tab.                                                                   |
| S16 | "Country" (required, placeholder)                                   | Name "Country"; required; value "Choose a country". Not invalid before any interaction.                                                                                                  |
| S17 | "Country": activate "Continue" with the placeholder chosen          | The form does not submit; focus moves to "Country"; invalid is announced, and the browser's message ("Please select an item…") is announced or shown next to the select.                 |
| S18 | "Role for Ada" (label property)                                     | Name "Role for Ada"; value "Editor". No visible label needed.                                                                                                                            |
| S19 | Arabic select (RTL example)                                         | Name "المدينة"; value "القاهرة" (if an Arabic voice is installed).                                                                                                                       |
| S20 | "Cup size" in the dialog: open, Escape, Escape                      | First Escape: collapsed, still in the dialog. Second Escape: the dialog closes.                                                                                                          |
| S21 | "Speed" (with a tooltip)                                            | Name "Speed"; value "Normal"; description "Applies to new uploads only.". Open, then Escape: the first Escape hides the tooltip only, the second collapses the list.                     |
| S22 | "Native size" (native select), same steps as S1–S3 and S11          | Reference: record how the native select is announced in the same pairing, for comparison.                                                                                                |
| S23 | Form controls list / rotor                                          | Every select appears once, as a combobox (or pop-up button), with its name.                                                                                                              |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode. `C` jumps to the next
combo box; `Insert` is the NVDA key; `Insert+Tab` reports the focused element. NVDA switches to
focus mode when focus enters the combobox; record whether it does so automatically.

| #   | Steps                                                                                                            | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click the page heading; `Tab` until "Size"                                                                       |                     |        |
| S2  | Press `Down Arrow`                                                                                               |                     |        |
| S3  | Press `Down Arrow`                                                                                               |                     |        |
| S4  | Press `Down Arrow`; press it again                                                                               |                     |        |
| S5  | Press `Up Arrow`                                                                                                 |                     |        |
| S6  | Press `Home`; press `End`                                                                                        |                     |        |
| S7  | `Tab` to "Number"; `Down Arrow`; `PageDown`; `PageUp`                                                            |                     |        |
| S8  | With "Number" open: type `t`; type `t`; wait 1 second; type `t` `w` quickly                                      |                     |        |
| S9  | `Escape`; `Shift+Tab` back to "Size" (closed); type `l`                                                          |                     |        |
| S10 | `Escape`; press `Up Arrow`                                                                                       |                     |        |
| S11 | Press `End`; press `Enter`; press `Insert+Tab`                                                                   |                     |        |
| S12 | `Down Arrow` to open; `Up Arrow` to "Medium"; `Escape`; `Insert+Tab`                                             |                     |        |
| S13 | `Down Arrow` to open; `Home`; `Tab`; then `Shift+Tab`                                                            |                     |        |
| S14 | `Tab` to "Delivery time"; `Down Arrow`; `Down Arrow`                                                             |                     |        |
| S15 | Browse mode (`Escape` if needed): arrow to "Plan"; then `Tab` from the previous control to confirm it is skipped |                     |        |
| S16 | `Tab` to "Country"                                                                                               |                     |        |
| S17 | `Tab` to "Continue"; `Enter`                                                                                     |                     |        |
| S18 | `Tab` to the select in the table                                                                                 |                     |        |
| S19 | `Tab` to the Arabic select                                                                                       |                     |        |
| S20 | `Tab` to "Open dialog", `Enter`; `Tab` to "Cup size"; `Down Arrow`; `Escape`; `Escape`                           |                     |        |
| S21 | `Tab` to "Speed"; wait 2 seconds; `Down Arrow`; `Escape`; `Escape`                                               |                     |        |
| S22 | `Tab` to "Native size"; `Alt+Down Arrow`; `Down Arrow`; `Enter`                                                  |                     |        |
| S23 | Press `Insert+F7`, choose "Form fields"                                                                          |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`.
Keyboard focus and the VoiceOver cursor move together by default; record if that setting is
changed. `VO+F3` describes the item in the VoiceOver cursor.

| #   | Steps                                                                                        | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `Tab` to "Size" (if Safari skips it, also try `Option+Tab` and record)                       |                     |        |
| S2  | Press `Down Arrow`                                                                           |                     |        |
| S3  | Press `Down Arrow`                                                                           |                     |        |
| S4  | Press `Down Arrow`; press it again                                                           |                     |        |
| S5  | Press `Up Arrow`                                                                             |                     |        |
| S6  | Press `Home`; press `End` (also try `Fn+Left Arrow` / `Fn+Right Arrow` on a laptop keyboard) |                     |        |
| S7  | `Tab` to "Number"; `Down Arrow`; `PageDown` (`Fn+Down Arrow`); `PageUp` (`Fn+Up Arrow`)      |                     |        |
| S8  | With "Number" open: type `t`; type `t`; wait 1 second; type `t` `w` quickly                  |                     |        |
| S9  | `Escape`; `Shift+Tab` back to "Size" (closed); type `l`                                      |                     |        |
| S10 | `Escape`; press `Up Arrow`                                                                   |                     |        |
| S11 | Press `End`; press `Enter`; `VO+F3`                                                          |                     |        |
| S12 | `Down Arrow` to open; `Up Arrow` to "Medium"; `Escape`; `VO+F3`                              |                     |        |
| S13 | `Down Arrow` to open; `Home`; `Tab`; then `Shift+Tab`                                        |                     |        |
| S14 | `Tab` to "Delivery time"; `Down Arrow`; `Down Arrow`                                         |                     |        |
| S15 | `VO+Right Arrow` to "Plan"; then `Tab` from the previous control to confirm it is skipped    |                     |        |
| S16 | `Tab` to "Country"                                                                           |                     |        |
| S17 | `Tab` to "Continue"; `Space`                                                                 |                     |        |
| S18 | `Tab` to the select in the table                                                             |                     |        |
| S19 | `Tab` to the Arabic select                                                                   |                     |        |
| S20 | `Tab` to "Open dialog", `Space`; `Tab` to "Cup size"; `Down Arrow`; `Escape`; `Escape`       |                     |        |
| S21 | `Tab` to "Speed"; wait 3 seconds; `Down Arrow`; `Escape`; `Escape`                           |                     |        |
| S22 | `Tab` to "Native size"; `Down Arrow` (or `Space`); arrow; `Enter`                            |                     |        |
| S23 | `VO+U`; rotate to "Form Controls"                                                            |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS), including touch

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right / left moves between items;
double-tap activates. The custom list is shown on touch, not the platform picker (Deviations).

| #   | Steps                                                                                                                                              | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe right until "Size"                                                                                                                           |                     |        |
| S2  | Double-tap: the list opens                                                                                                                         |                     |        |
| T1  | Swipe right: does VoiceOver move into the open list, option by option? Record each option announced and its selected state                         |                     |        |
| T2  | On "Large", double-tap: the list closes and the value is "Large". Record what is announced                                                         |                     |        |
| T3  | Double-tap "Size" to open; swipe to "Medium"; then swipe left past the combobox (leaving the list): record whether it closes and what the value is |                     |        |
| T4  | Open "Size"; use the two-finger scrub gesture (Escape): record whether the list closes without changing the value                                  |                     |        |
| S14 | Open "Delivery time"; swipe to "Afternoon (full)": announced as dimmed; double-tap does nothing                                                    |                     |        |
| S15 | Swipe to "Plan": dimmed; double-tap does nothing                                                                                                   |                     |        |
| S16 | Swipe to "Country"                                                                                                                                 |                     |        |
| S17 | Double-tap "Continue" with the placeholder chosen                                                                                                  |                     |        |
| S18 | Swipe to the select in the table                                                                                                                   |                     |        |
| S19 | Swipe to the Arabic select                                                                                                                         |                     |        |
| S21 | Swipe to "Speed": the description is spoken as a hint; no tooltip appears                                                                          |                     |        |
| S22 | Swipe to "Native size"; double-tap; record the native picker for comparison                                                                        |                     |        |
| S23 | Rotor (two-finger rotate) to "Form Controls"; swipe down through it                                                                                |                     |        |

Touch without VoiceOver (same device):

| #   | Steps                                                                                                                                          | Result |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| T5  | Tap "Size": the list opens below it. Tap "Large": it closes with "Large" shown; the page does not jump.                                        |        |
| T6  | Open "Number": drag inside the list to scroll it; the page behind does not scroll and no option is chosen by the drag.                         |        |
| T7  | Open "Size"; tap an empty area of the page: record whether the list closes (iOS may not move focus on such a tap) and the value.               |        |
| T8  | Each option is easy to hit: no wrong option chosen in ten taps; options are at least 24×24 CSS px.                                             |        |
| T9  | Open "Size" near the bottom of the screen (scroll so it is low): record whether the list opens upward or squeezed below (known WebKit defect). |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                | How to check                                                                                                                                                                                                                                                                                       | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states | Every example renders: label above the combobox, value, chevron at the end. Disabled looks gray. Open: the combobox border turns blue; the list shows the active option (blue fill, white text) and a check mark on the current value. Disabled options are gray.                                  |        |      |         |                |              |
| Pointer              | Click opens on the current value; clicking the combobox again closes without changing it; clicking an option chooses it once; clicking a disabled option does nothing; hovering an option outlines it but does not move the active option.                                                         |        |      |         |                |              |
| Keyboard             | Every key in the spec's two keyboard tables, on "Size" and "Number". Typing is case-insensitive; a pause of half a second starts a new search. Space does not scroll the page; Enter does not submit the form.                                                                                     |        |      |         |                |              |
| Tab order            | `Tab` through the page: each enabled select is one stop; disabled ones are skipped; the list and options are never stops. Compare with "Native size" in the same browser.                                                                                                                          |        |      |         |                |              |
| Focus visible        | Keyboard focus shows a clear outline around the combobox, also while the list is open (the list does not cover it). A mouse click leaves no outline.                                                                                                                                               |        |      |         |                |              |
| Placement            | The list opens below the combobox, lined up with its start edge, at least as wide. Scroll the page so a select is near the bottom: the list opens above (**Safari: squeezed below, known defect**). "Number" scrolls inside the list, with the active option kept in view.                         |        |      |         |                |              |
| Scrolling            | Open "Inside a scroll box" and scroll the box: the list moves with the select. Scroll the select out of the box: Chrome hides the list; **Firefox and Safari keep it at the box edge (known defect)**.                                                                                             |        |      |         |                |              |
| Top layer            | "Cup size" in the dialog: the list appears above the dialog and its backdrop; Escape closes the list first, then the dialog.                                                                                                                                                                       |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. The combobox and list have visible borders; the active option uses the highlight colors; the current value keeps its check mark; disabled text is gray; no shadow. Safari: record "n/a".                                              |        |      |         |                |              |
| RTL                  | RTL example: label and value on the right, chevron on the left; the list lines up with the right edge. Extra-cases Arabic select (RTL section in an LTR page): correct in Chrome and Safari; **Firefox places the list far away (known defect)**. Set `dir="rtl"` on `<html>`: correct everywhere. |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px: the combobox and list fit the window; long values are shortened with an ellipsis in the combobox but shown in full in the list; no horizontal scrolling caused by a select.                                                          |        |      |         |                |              |
| Reduced motion       | Turn on the OS "reduce motion" setting: the trigger border changes instantly (it eases over 120ms otherwise).                                                                                                                                                                                      |        |      |         |                |              |
| Touch                | T5–T9 above (and on an Android device with Chrome if available).                                                                                                                                                                                                                                   |        |      |         |                |              |
| Form behavior        | "Continue" with the placeholder shows the browser's message pointing at "Country"; "Order" shows `drink=tea` (or the chosen drink); "Reset" restores "Tea". Choose another drink, follow a link away, press Back: record whether the value is restored, and compare with "Native size".            |        |      |         |                |              |

Defects and workarounds: three known engine defects, all found by automated tests and accepted
(Flagged risks): Firefox places the list mirrored in an RTL section of an LTR page; Firefox and
Safari keep the list visible when the select is scrolled out of a scroll box; WebKit opens a long
list squeezed below near the bottom of the viewport. No workaround for any. Manual rows above are
still to be checked.

## Amendment (2026-12-08): solid highlight, no bar

The active option is now a solid highlight in the action colors (`--minnow-select-option-bg-active` / `-fg-active` fall back to
`--minnow-color-action-bg` / `-fg`): 5.5:1 against the surface in the light theme and 7.7:1 in
dark, so it meets 3:1 and isn't shown by color alone. The bar at the inline-start edge is removed
(requested by the maintainer), with `--minnow-select-option-indicator-color` and `-width`, which were public tokens: a breaking change,
recorded in the changelog. Forced colors are unchanged (Highlight / HighlightText).
