# `minnow-select` specification

**Status:** Stage 2 approved 2026-11-12. Stage 3 waits for the backlog position in decision H
(after Tooltip); the CLAUDE.md section 9 row is to be proposed as a diff first.
**Approval:** Kelsey Jackson, 2026-11-12: decisions A–M approved as proposed, including C as an
explicit exception to the CLAUDE.md section 2 naming rule. See "Reviewer decisions".

## APG pattern link

- Pattern: [Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), select-only
  variant (fetched 2026-11-12)
- Examples read:
  - [Select-Only Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)
    (fetched 2026-11-12): a `div role="combobox" tabindex="0"` labelled with `aria-labelledby`,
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
    padding, colours, fonts, and the popup are drawn by the browser or OS.
  - Customizable select (`appearance: base-select`, `::picker(select)`, `selectedcontent`)
    per MDN browser-compat-data 8.1.9 (2026-11-12): Chrome and Edge 135+, Safari and iOS
    Safari 27+, Firefox only behind a flag (149+). The last two versions of every target are
    Chrome/Edge 156–157, Firefox 159–160, Safari 27.1–27.2, so Firefox is the only gap. The
    draft's "stop and reconsider" condition is not met. Decision M (approved): build the custom
    widget for every browser and revisit when Firefox ships customizable select.
  - Keyboard behaviour differs by platform (the spec leaves keys to implementations). Measured
    per engine and OS in Stage 5, which builds the parity tests.
  - Safari Tab order: whether a native `<select>` is in the Tab order with Safari's default
    settings is measured in Stage 5 (focus tests). Decision A (a `div` with `tabindex="0"`) puts
    the select in the Tab order in every engine either way; the measurement records whether that
    differs from native in Safari.

## Deviations

| Deviation                                                                                                  | Reason                                                                                                                                                                                                                                                                                     | Source / evidence                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The combobox is named with `aria-labelledby` pointing at a shadow `<label>`, not by an HTML `<label for>`. | The pattern prefers the HTML `label` element "when possible". A `div role="combobox"` is not a labelable element, and an external `<label for>` cannot name an element inside the shadow root (CLAUDE.md 5, All row). `aria-labelledby` to a visible label is the pattern's second choice. | Combobox pattern, Roles/States/Properties, labelling bullet.                                                                                              |
| Options can be disabled (`aria-disabled="true"`, skipped by arrow keys and type-ahead, not selectable).    | Not in the pattern or the example. Native `<option disabled>` parity, and a common product need.                                                                                                                                                                                           | HTML spec: disabled options suppress clicks and are skipped by the default selection. Keyboard skipping is common browser behaviour, measured in Stage 5. |
| Description (`aria-describedby`) has no public API in this version.                                        | Same as Button decision 4 and Checkbox decision C: deferred to the shared description controller planned for Tooltip.                                                                                                                                                                      | CLAUDE.md 5, Tooltip row.                                                                                                                                 |
| On touch devices the custom list is shown; the platform's native picker is not used.                       | One implementation and one set of semantics across devices. Recorded as a risk for Stage 9.                                                                                                                                                                                                | n/a                                                                                                                                                       |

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
| Description        | none                                                                 | n/a                                                                     | Deferred (Deviations)                                                                                                                                                                                                                                            | n/a                                                                                                                                                                                                                                                              |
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
- Pointer: `mousedown` on the listbox is cancelled so clicking an option does not blur the
  trigger. Touch behaviour: **verify** on iOS and Android in Stage 9 (manual pass).
- External `<label for>` on the host and `host.focus()`: focus the trigger, do not open the
  list (native `<select>` does not open on label click). **Verify** per engine in Stage 5 (focus
  tests, compared with a native `<select>`).
- Disabled: leaves the tab order. If focused when it becomes disabled, follows the open
  Button H1 / Checkbox decision G outcome.
- Removal while open: the popover leaves with the host; the owner chooses the focus target.
- Indicator: `:focus-visible` outline on `part="trigger"` using the focus ring tokens, at
  least 3:1 against the surface. The active option's highlight must also be visible in
  forced-colors mode (system colours `Highlight` / `HighlightText`).

## Flagged risks

| Source (section 5 row or "new")                      | Difficulty                                                                                                                                                                             | Mitigation                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Status                                                        |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| All                                                  | IDREFs cannot cross shadow boundaries                                                                                                                                                  | Trigger, label, listbox, and options are all in the shadow root, so `aria-labelledby`, `aria-controls`, and `aria-activedescendant` are plain same-tree IDREFs. An author's `aria-label` / `aria-labelledby` on the host is not forwarded; docs point to the `label` slot and `label` property                                                                                                                                                                                   | Designed                                                      |
| All form-associated                                  | Lit renders before reflecting `disabled`, so a `formDisabledCallback` from that reflection is dropped                                                                                  | Reuse `FormControlMixin` (which builds on `FormAssociatedMixin` and `fieldset-disabled.ts`)                                                                                                                                                                                                                                                                                                                                                                                      | Shared code exists                                            |
| All (testing)                                        | The accessibility tree cannot be checked automatically                                                                                                                                 | DOM-level tests plus axe; Chromium tree via CDP where needed; Firefox and WebKit in Stage 9                                                                                                                                                                                                                                                                                                                                                                                      | Known                                                         |
| Combobox                                             | `aria-activedescendant` announcements are uneven across screen readers                                                                                                                 | Same-tree IDREF (the best-supported form); extended Stage 9 matrix: every arrow-key move, open, close, commit, and type-ahead recorded per pairing                                                                                                                                                                                                                                                                                                                               | Stage 9                                                       |
| Combobox                                             | Options mirrored from light-DOM data elements                                                                                                                                          | Decision B. `slotchange` does not fire when an existing option's text or attributes change, so `minnow-option` notifies its parent (internal, non-public event) and the parent re-reads                                                                                                                                                                                                                                                                                          | Decided (B: mirror)                                           |
| Checkbox, Switch                                     | Native `change` is not composed                                                                                                                                                        | Host dispatches a native-shaped `change`, and, because there is no inner native control to emit it, a native-shaped `input` first (decision G)                                                                                                                                                                                                                                                                                                                                   | Decided (G)                                                   |
| Checkbox                                             | External `<label for>` focuses but does not name the inner control                                                                                                                     | Same gap. Primary name is the `label` slot; `label` property when there is no visible text. Record what each screen reader announces for an external label                                                                                                                                                                                                                                                                                                                       | Designed; Stage 9                                             |
| Button, button-based widgets                         | WebKit leaves buttons out of the Tab order by default                                                                                                                                  | Decision A chose a `div` trigger, so this row does not apply. Tab-order parity with a native `<select>` is still measured in Stage 5                                                                                                                                                                                                                                                                                                                                             | Not applicable (A: `div` trigger)                             |
| Tooltip                                              | Top-layer positioning                                                                                                                                                                  | Popover API (`popover="manual"`) puts the listbox in the top layer; CSS anchor positioning places it (decision J). This is the first Minnow component to use either                                                                                                                                                                                                                                                                                                              | Decided (J)                                                   |
| New                                                  | Whether `aria-labelledby` to a shadow `<label>` that contains a `<slot>` computes the name from the slotted text in every engine                                                       | Stage 4 measures it (Chromium via CDP; others in Stage 9). Fallback: the `label` property                                                                                                                                                                                                                                                                                                                                                                                        | Verify                                                        |
| New                                                  | `FormControlMixin.validationTarget()` uses the native control as both the source of validity and the anchor for the browser's validation message. Select has no visible native control | Decision F: a hidden native `<select>` in the shadow root supplies native validity and the localized message; the mixin gains an optional anchor hook so the message points at the trigger. This changes shared code that Checkbox uses                                                                                                                                                                                                                                          | Decided (F); Stage 4 verifies                                 |
| New                                                  | CSS anchor positioning is recent                                                                                                                                                       | MDN browser-compat-data 8.1.9 (2026-11-12): `anchor-name`, `position-area`, `position-try-fallbacks`, and `anchor-size()` in Chrome 125–129+, Firefox 147+, Safari 26+; `position-anchor` fully only from Chrome 151, Firefox 151, Safari 27 (partial before: wrong initial value). All are in the last two versions of every target. Set `position-anchor` explicitly rather than relying on its initial value. Stage 6 still tests placement and flipping in all three engines | Resolved by reading; Stage 6 tests                            |
| New                                                  | Escape closes the list; inside a native `<dialog>` the same key press could also close the dialog                                                                                      | Stage 5 test inside a `<dialog>`; stop the event only when the list was open                                                                                                                                                                                                                                                                                                                                                                                                     | Verify                                                        |
| New                                                  | Committing on focus loss (example rule) means clicking elsewhere after arrowing commits the active option                                                                              | Pointer hover does not move the active option, so only deliberate keyboard movement can be committed this way (decision K)                                                                                                                                                                                                                                                                                                                                                       | Decided (K: commit)                                           |
| New                                                  | The custom list replaces the native picker on touch devices                                                                                                                            | Stage 9 on iOS and Android: target sizes, scrolling inside the list, screen reader swipe order                                                                                                                                                                                                                                                                                                                                                                                   | Stage 9                                                       |
| New                                                  | Customizable select is in Chrome, Edge, and Safari but not Firefox (flag only). Minnow's custom widget may become redundant, and authors may compare it with the native one            | Decision M                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Decided (M: custom everywhere; revisit when Firefox ships it) |
| New                                                  | Re-picking the current option: the HTML spec's pick algorithm fires `input` and `change` without checking for a change; browsers may not                                               | Stage 5 measures native behaviour per engine; decision G sets Minnow's rule                                                                                                                                                                                                                                                                                                                                                                                                      | Measure in Stage 5                                            |
| CLAUDE.md 3.3 vs section 5                           | Section 3.3 has two branches (native element in the shadow root, or role on the host). A shadow-root ARIA widget is neither, although the section 5 Combobox row prescribes it         | Follow the section 5 Combobox row (Semantics placement decision). Propose a one-line addition to section 3.3 at Stage 10 (diff shown first)                                                                                                                                                                                                                                                                                                                                      | Flagged                                                       |
| Button audit H1                                      | Focus lost when a focused control becomes disabled                                                                                                                                     | Follows the Button decision                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Open                                                          |
| Button, Switch, Tabs, Accordion, Dialog, Menu Button | n/a                                                                                                                                                                                    | Not this pattern                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | n/a                                                           |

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
    row is what authorises it. Flagged in Flagged risks; a one-line 3.3 addition is proposed for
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

## API

### Properties and attributes

`minnow-select`

| Property                                                          | Attribute        | Type                  | Default                     | Reflects | Native equivalent           | Description                                                                                                                                                 |
| ----------------------------------------------------------------- | ---------------- | --------------------- | --------------------------- | -------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                                                           | none             | `string`              | value of the default option | n/a      | `select.value`              | Live value. Setting it selects the first option with that value; a value that matches no option selects nothing and reads back as `''` (native). Decision D |
| `open`                                                            | `open`           | `boolean`             | `false`                     | Yes      | none                        | Whether the listbox is shown. Settable. Styled with `:host([open])`                                                                                         |
| `disabled`                                                        | `disabled`       | `boolean`             | `false`                     | Yes      | `select.disabled`           | From the shared mixin. Removes the select from the tab order and from form data and validation                                                              |
| `required`                                                        | `required`       | `boolean`             | `false`                     | Yes      | `select.required`           | A non-placeholder option must be selected for the form to submit                                                                                            |
| `name`                                                            | `name`           | `string`              | `''`                        | Yes      | `select.name`               | From the shared mixin. Form field name                                                                                                                      |
| `label`                                                           | `label`          | `string \| undefined` | `undefined`                 | No       | none (maps to `aria-label`) | Accessible name when there is no visible label. Same meaning as on Button and Checkbox                                                                      |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none (read-only) | as native             | n/a                         | n/a      | same names on `select`      | From the shared mixin                                                                                                                                       |

Methods: `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` from the shared
mixin.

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

| Event                                        | Detail type    | Cancelable | Fired when                                                                                                                                                                |
| -------------------------------------------- | -------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input`                                      | none (`Event`) | No         | Decision G. Dispatched on the host when the user commits a different option, before `change`, as `new Event('input', { bubbles: true, composed: true })`, matching native |
| `change`                                     | none (`Event`) | No         | Decision G. Dispatched on the host after `input`, as `new Event('change', { bubbles: true })` (not composed), matching Checkbox                                           |
| `minnow-open`                                | none           | No         | Decision H. The user opened the listbox                                                                                                                                   |
| `minnow-close`                               | none           | No         | Decision H. The listbox closed after a user action (commit, Escape, focus loss)                                                                                           |
| `click`, `focus`, `blur`, `keydown` (native) | n/a            | n/a        | Pass through; not re-emitted                                                                                                                                              |
| `invalid` (native)                           | n/a            | Yes        | Fired on the host by the platform when validation fails                                                                                                                   |

No event fires for programmatic changes to `value` or `open`, or when the user re-selects the
current option (CLAUDE.md 6; also native).

### Slots

| Slot            | Purpose                  | Notes                                                                                                              |
| --------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| (default)       | `minnow-option` elements | Data only: hidden, mirrored into the shadow listbox. Other content is ignored                                      |
| `label`         | Visible label text       | Inside the shadow `<label>`; names the combobox and the listbox. Clicking it focuses the select without opening it |
| `start` / `end` | Not provided             | Can be added later without a breaking change                                                                       |

### Parts

| Part      | Element                                           | Description                                                                                                                                                   |
| --------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base`    | `<div>`                                           | Root; wraps label, trigger, and listbox                                                                                                                       |
| `label`   | `<label>` wrapping the `label` slot               | Visible label                                                                                                                                                 |
| `trigger` | `<div role="combobox" tabindex="0">` (decision A) | The combobox; shows the value and the icon; carries the focus outline; at least 24×24 CSS px                                                                  |
| `value`   | `<span>`                                          | Text of the selected option                                                                                                                                   |
| `icon`    | `<span aria-hidden="true">` with an inline SVG    | Open indicator (chevron, `currentColor`)                                                                                                                      |
| `listbox` | `<div popover="manual">`                          | The popup, in the top layer                                                                                                                                   |
| `option`  | `<div>` per option                                | Also carries `option-active`, `option-selected` (the committed value), and `option-disabled` as extra part names, so each state can be styled with `::part()` |

The hidden native `<select>` used for validation (decision F) is not structural and has no
part.

### Tokens

| Component token                          | Semantic fallback                                                                | Used for                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `--minnow-select-bg`                     | `--minnow-color-surface`                                                         | Trigger background                                                 |
| `--minnow-select-fg`                     | `--minnow-color-text`                                                            | Trigger text, label text, icon                                     |
| `--minnow-select-border-color`           | `--minnow-color-border`                                                          | Trigger border (3:1 non-text contrast)                             |
| `--minnow-select-border-color-hover`     | `--minnow-color-action-bg`                                                       | Trigger border on hover and when open                              |
| `--minnow-select-border-width`           | `--minnow-border-width`                                                          | Trigger and listbox border                                         |
| `--minnow-select-radius`                 | `--minnow-radius-md`                                                             | Trigger and listbox corners                                        |
| `--minnow-select-padding-inline`         | `--minnow-space-3`                                                               | Trigger and option inline padding                                  |
| `--minnow-select-padding-block`          | `--minnow-space-2`                                                               | Trigger and option block padding                                   |
| `--minnow-select-gap`                    | `--minnow-space-2`                                                               | Space between label and trigger, and between value and icon        |
| `--minnow-select-min-size`               | `--minnow-target-size-min`                                                       | Minimum block size of the trigger and of each option               |
| `--minnow-select-icon-size`              | `--minnow-control-size`                                                          | Icon size                                                          |
| `--minnow-select-bg-disabled`            | `--minnow-color-disabled-bg`                                                     | Trigger background when disabled                                   |
| `--minnow-select-fg-disabled`            | `--minnow-color-disabled-fg`                                                     | Trigger text, border, and icon when disabled; disabled option text |
| `--minnow-select-listbox-bg`             | `--minnow-color-surface-raised`                                                  | Listbox background                                                 |
| `--minnow-select-listbox-shadow`         | `--minnow-shadow-raised` (**new semantic token, approved in decision J**)        | Listbox elevation                                                  |
| `--minnow-select-listbox-max-block-size` | `--minnow-popup-max-block-size` (**new semantic token, approved in decision J**) | Listbox maximum height before it scrolls                           |
| `--minnow-select-option-bg-active`       | `--minnow-color-action-bg`                                                       | Active option background                                           |
| `--minnow-select-option-fg-active`       | `--minnow-color-action-fg`                                                       | Active option text                                                 |
| `--minnow-select-focus-ring-color`       | `--minnow-focus-ring-color`                                                      | Focus outline colour                                               |
| `--minnow-select-focus-ring-width`       | `--minnow-focus-ring-width`                                                      | Focus outline width                                                |
| `--minnow-select-focus-ring-offset`      | `--minnow-focus-ring-offset`                                                     | Focus outline offset                                               |

State styling: `:host([open])`, `:host(:state(disabled))` (set by the shared mixin), and the
option part names above. Hover on options uses `[part~='option']:hover` and does not move the
active option.

Forced colors (`@media (forced-colors: active)`): trigger border `ButtonText`; active option
`Highlight` background with `HighlightText` text; committed-value check mark in `currentColor`;
disabled text `GrayText`; listbox border `CanvasText` (the shadow disappears, so the border
carries the edge). No `forced-color-adjust: none`.

RTL: logical properties only; the icon sits at inline-end. Reduced motion: no transitions
planned; any added later is removed under `prefers-reduced-motion: reduce`. Contrast of the
active option pair is the Button fg/bg pair; the rest is measured in Stage 6.

### Form behavior

- Form-associated: **yes**, through `FormControlMixin(LitElement)` (`src/internal/form-control.ts`).
- Value submitted: `formValue()` returns `{ value, state: value }`; nothing is submitted while
  disabled or while `name` is empty (platform rules).
- Default selection: the **last** option with the `selected` attribute; otherwise the first
  enabled option (native: HTML spec selectedness setting algorithm). Decision D.
- Validity: `required` reports `valueMissing` when the selected option is the placeholder.
  Source of validity and of the localized message: decision F.
- `formDisabledCallback`: handled by the shared mixin.
- `formResetCallback`: restore the default selection; update form value and validity.
- `formStateRestoreCallback(state)`: `value = state` when an option has that value.

## Reviewer decisions

Recorded 2026-11-12. Kelsey Jackson approved the proposed default (in bold) for every decision,
A–M, one at a time. Follow-ups outside this spec, each to be shown as a diff before editing:
CLAUDE.md section 9 backlog row (H), section 2 naming note for `minnow-option` (C), section 6
note on native-shaped form events (G), section 3.3 note on shadow-root ARIA widgets (Flagged
risks), and the two new semantic tokens in `tokens.css` (J). `FormControlMixin` gains the
optional `validationAnchor()` hook during Stage 4 (F).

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
  option, the pattern's optional behaviour.
- **M. Build approach, given customizable select.** _Approved: default._ Native `appearance: base-select` is in
  Chrome, Edge, and Safari, but not Firefox (flag only). **Build the custom widget in this
  spec for every browser**, so behaviour and semantics are the same everywhere, and review the
  choice when Firefox ships customizable select. Alternatives: wrap a native `<select>`
  styled with `appearance: base-select` (Branch A) and fall back to this widget only in
  Firefox, which means two implementations and different semantics per browser; or wait and
  build no Select until Firefox ships it.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Not started. -->

| Scenario     | NVDA + Firefox | VoiceOver + Safari (macOS) | Mobile: <VoiceOver iOS / TalkBack + browser> |
| ------------ | -------------- | -------------------------- | -------------------------------------------- |
| Name         |                |                            |                                              |
| Role         |                |                            |                                              |
| State        |                |                            |                                              |
| State change |                |                            |                                              |

Versions tested: <NVDA x, Firefox x; macOS x, Safari x; iOS/Android x, ...>

## Cross-browser results

<!-- Stage 9 manual pass. Not started. -->

| Check                         | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ----------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states          |        |      |         |                |              |
| Keyboard                      |        |      |         |                |              |
| Focus visible                 |        |      |         |                |              |
| Forced colors                 |        |      |         |                |              |
| RTL                           |        |      |         |                |              |
| 200% zoom / reflow            |        |      |         |                |              |
| Reduced motion                |        |      |         |                |              |
| Form behavior (if applicable) |        |      |         |                |              |

Defects and workarounds: <list, or "none">
