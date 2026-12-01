# `minnow-listbox` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–N, each the
recommended option). **Requested:** the same day ("build the listbox"). Backlog row 29, after
Carousel (28) and before Combobox (30): a standalone listbox (single and multiple selection)
built on Select's `minnow-option`, whose listbox code Combobox then reuses.

Items marked **verify** were not confirmed for this draft. Items marked **measured** were tested
on 2026-11-30 with Playwright in Chromium, Firefox, and WebKit on macOS: a native
`<select size="5">` and `<select multiple size="5">` (Tab in, arrows, Home / End, Page Down,
type-ahead, Shift / Control / Meta with arrows, Space, A, and clicks, and the events); support for
`ElementInternals.ariaActiveDescendantElement` and `ariaMultiSelectable`; and, in Chromium through
CDP, two custom listboxes: (1) role `listbox` on a host through `ElementInternals` with light-DOM
`option` children (internals roles) and `ariaActiveDescendantElement`; (2) a shadow
`<div role="listbox" aria-labelledby>` around a slot of the same light-DOM options, its
`ariaActiveDescendantElement` pointing out to one of them. Scripts: the session scratchpad
(`listbox-probe.mjs`, `listbox-probe2.mjs`).

## APG pattern link

- Pattern: [Listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) (read 2026-11-30). A
  listbox shows a list of options and lets the user select one or more. Options are a flat
  string name: no interactive content or meaningful structure inside an option (use Grid for
  that). Long option names and shared leading words are hard to listen to.
- Examples (read 2026-11-30, all last updated 12 August 2025):
  - [Scrollable Listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-scrollable/):
    single selection; focus stays on the listbox (`tabindex="0"`) with `aria-activedescendant`;
    selection follows focus; script scrolls the active option fully into view after keyboard or
    pointer changes; selection shown by a 2px border above and below as well as color; the check
    mark is `aria-hidden`.
  - [Rearrangeable Listboxes](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-rearrangeable/):
    a single-select pair with a toolbar of move buttons, and a multi-select pair
    (`aria-multiselectable="true"`, every option `aria-selected` true or false). Multi-select
    keys: Space toggles; Shift + Up / Down moves and selects; Control + Shift + Home / End selects
    to the start or end; Control + A (Command + A on macOS) selects all, or unselects all when all
    are selected. Plain arrows move focus without changing selection; the example says it differs
    from a native `<select multiple>` on purpose. Focus and selection are drawn independently.
  - [Listbox with Grouped Options](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-grouped/):
    single selection; `group` elements labelled by their visible heading, each holding options;
    the same keys and scrolling as the scrollable example.
- All three examples use `aria-activedescendant`; the pattern also allows roving focus on the
  options.

## What a native listbox does (measured)

A `<select>` with `size` > 1 or `multiple` is a native listbox (Chromium: role `listbox`,
`multiselectable`, options `selected=true/false`, a disabled option `disabled`). What it does:

| Behavior                                                     | Chromium                              | Firefox                  | WebKit                                  |
| ------------------------------------------------------------ | ------------------------------------- | ------------------------ | --------------------------------------- |
| Tab in, nothing selected                                     | nothing selected                      | nothing selected         | nothing selected                        |
| Single: Down / Up / Home / End / Page Down / type-ahead      | move and select (selection follows)   | same                     | same                                    |
| Single: disabled option                                      | skipped by the arrows                 | skipped                  | skipped                                 |
| Multiple: plain Down                                         | moves, selects only the target        | same                     | same                                    |
| Multiple: Shift + Down, Shift + End                          | extends the range                     | same                     | same                                    |
| Multiple: move without selecting                             | Meta + arrow (Control + arrow didn't) | Control + arrow          | none (Control and Meta + arrow replace) |
| Multiple: toggle the focused option                          | Meta + Space                          | Control + Space          | none                                    |
| Multiple: plain Space                                        | selects only the focused option       | same                     | same                                    |
| Multiple: select all                                         | Meta + A (Control + A didn't)         | Control + A and Meta + A | Meta + A                                |
| Pointer: Meta + click toggles, Shift + click selects a range | yes                                   | yes                      | yes                                     |
| Events after a user change                                   | `input` (composed), then `change`     | same                     | same                                    |

So the native multiple listbox follows APG's **alternative** model (plain arrows replace the
selection; modifiers keep it), its modifiers differ by engine, and in WebKit a keyboard user
cannot select options that aren't next to each other. Its options are plain text and can't be
styled much (whether customizable select, `appearance: base-select`, will cover `multiple` or
`size` listboxes, and when, is **verify**; Select decision M found it Chromium-only for the
drop-down). This is the gap Listbox fills (CLAUDE.md section 1: a native element that doesn't
behave consistently): APG's recommended multi-select keys in every engine, styleable options,
and the same `minnow-option` as Select.

## Roles, states, and properties

| Item               | Value(s)                                                                                               | APG requirement                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Listbox            | role `listbox`                                                                                         | Required                                                                            |
| Name               | `aria-labelledby` a visible label, else `aria-label`                                                   | Required (when not part of another widget)                                          |
| Multiple selection | `aria-multiselectable="true"`; absent or false for single                                              | Required for multi-select                                                           |
| Option             | role `option`, named by its text                                                                       | Required; owned by the listbox or a group in it                                     |
| Selected           | `aria-selected` true on selected options; false on selectable unselected ones (needed in multi-select) | Use `aria-selected` or `aria-checked`, never both; pick one convention site-wide    |
| Group              | role `group`, named by `aria-labelledby` / `aria-label`, containing at least one option                | Optional                                                                            |
| Active option      | `aria-activedescendant` on the focused listbox, or DOM focus on the option (roving)                    | One of the two                                                                      |
| Orientation        | `aria-orientation="horizontal"` for a horizontal listbox (default vertical)                            | When horizontal                                                                     |
| Set size, position | `aria-setsize` / `aria-posinset`                                                                       | Only when not every option is in the DOM (not planned: Minnow renders every option) |
| Disabled option    | `aria-disabled="true"` (not covered by the pattern page; ARIA allows it on `option`)                   | Not in the pattern                                                                  |
| Required, invalid  | `aria-required`, `aria-invalid` (allowed on `listbox` by ARIA; not in the pattern)                     | Not in the pattern; needed for form use                                             |
| Disabled listbox   | `aria-disabled="true"`, not focusable                                                                  | Not in the pattern                                                                  |

## Keyboard

Vertical listbox. In a horizontal one, Left / Right replace Up / Down (Left / Right swap in
right-to-left, **verify** what APG expects; Stage 2).

| Key                              | Single selection                                                        | Multiple selection (recommended model)                                               |
| -------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Tab (into the listbox)           | Focus the selected option, else the first                               | Focus the first selected option, else the first; selection unchanged                 |
| Down / Up                        | Next / previous option; selection may follow focus (optional)           | Next / previous option; selection unchanged                                          |
| Home / End                       | First / last option (optional; strongly recommended over 5 options)     | Same                                                                                 |
| Type-ahead                       | Next option starting with the typed string (recommended over 7 options) | Same                                                                                 |
| Space                            | (selects, when selection doesn't follow focus: **verify**, Stage 2)     | Toggles the focused option                                                           |
| Shift + Down / Up                | —                                                                       | Moves and toggles the target (pattern); moves and selects it (rearrangeable example) |
| Shift + Space                    | —                                                                       | Selects from the most recently selected option to the focused one (optional)         |
| Control + Shift + Home / End     | —                                                                       | Selects from the focused option to the first / last; focus may move there (optional) |
| Control + A (Command + A, macOS) | —                                                                       | Selects all; unselects all when all are selected (optional)                          |

APG's alternative multi-select model (plain arrows replace the selection; Control + arrow moves,
Control + Space toggles) is what native does (measured above). Page Up / Page Down aren't in the
pattern; native moves by a page (measured). Enter isn't in the pattern; in a form, a native
listbox does not submit on Enter (**verify** per engine; Stage 5 measures it).

## Focus rules

- The listbox is one Tab stop.
- Entering it puts the active option on the selected option (single), the first selected option
  (multiple), or the first option, as in the table above.
- The active option is always scrolled fully into view inside a scrolling listbox, after keys
  and pointer input (scrollable example); browsers don't scroll to an `aria-activedescendant`
  target (Select, `select.ts`).
- If the active option is removed or disabled, the active option moves to the next remaining one
  (rearrangeable example), else the previous; focus stays on the listbox (CLAUDE.md 3.5).
- A disabled listbox isn't focusable; disabling it while focused behaves like a native control
  (CLAUDE.md 3.5 exception).

## Flagged risks

| Source (section 5 row or "new")             | Difficulty                                                                                                                                                                                                                                                                                                                                                     | Mitigation (Stage 2 decides)                                                                                                                                                                                                                                        |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Combobox, Select (option model)             | Select mirrors text-only `minnow-option` data into shadow options (decision B). A standalone listbox could instead use the light-DOM options themselves: `ariaActiveDescendantElement` exists in all three engines (**measured**), and Chromium resolves it from a shadow listbox to a slotted light-DOM option with an internals `option` role (**measured**) | (a) mirror like Select, text only, sharing Select's listbox code; (b) slotted `minnow-option`s as the options (internals role through a package-internal hook, so they stay data in Select), allowing icons; Combobox follows whichever. Changing later is breaking |
| new: name from a visible label              | A listbox doesn't take its name from content; a host role can't be labelled by a shadow `<label>` (a reference into a shadow tree); Chromium names a shadow listbox from a shadow `aria-labelledby` (**measured**)                                                                                                                                             | Composite branch of CLAUDE.md 3.3 (a shadow `role="listbox"` with the label slot beside it), as Select's combobox; or a host role named by `label` only                                                                                                             |
| All (testing)                               | `ariaSnapshot` doesn't see internals roles; CDP doesn't report the active descendant's target name (returned a related node with no text, **measured**)                                                                                                                                                                                                        | Assert the reflected element in the DOM; CDP for name, role, selected, multiselectable; Stage 9 for announcements                                                                                                                                                   |
| new: native multi-select keys differ        | Authors and users may expect their platform's native keys (Shift + click, Meta / Control + click; plain arrows replacing the selection)                                                                                                                                                                                                                        | Keys: APG's recommended model (the rearrangeable example) in every engine; pointer: native's Shift + click range and Meta (macOS) / Control + click toggle; or a plain click toggles in multiple mode. Stage 2                                                      |
| new: selection follows focus (single)       | APG warns it can hurt where selecting does work (each selection loads something); native single listboxes do it (**measured**)                                                                                                                                                                                                                                 | Follows focus by default (native and the examples), with an option to require Space / Enter; Stage 2                                                                                                                                                                |
| new: `aria-selected` vs `aria-checked`      | APG suggests checked for multi-select, selected for single, one convention site-wide; native uses selected for both                                                                                                                                                                                                                                            | `aria-selected` for both (native, the rearrangeable example, and Select already); Stage 2                                                                                                                                                                           |
| Form-associated hosts (Switch, Select)      | Chromium exposes a form-associated host as invalid before any interaction                                                                                                                                                                                                                                                                                      | Same `ariaInvalid = 'false'` until user-invalid, from `form-control.ts`                                                                                                                                                                                             |
| new: multiple values in a form              | A multiple listbox submits one `name=value` entry per selected option                                                                                                                                                                                                                                                                                          | `internals.setFormValue(FormData)` with one entry each; restore and reset (`formStateRestoreCallback`, `formResetCallback`) from the options' default selection, as Select                                                                                          |
| Select (validity)                           | No visible native control supplies validity or anchors the message                                                                                                                                                                                                                                                                                             | A hidden native `<select>` (with `multiple`) as `validationTarget()`, as Select; anchor to the listbox                                                                                                                                                              |
| new: groups                                 | Select has no option groups; a group needs a name and must hold its options in the accessibility tree; mirroring or slotting both change                                                                                                                                                                                                                       | A `minnow-option-group` (or `minnow-optgroup`) with a `label`, or no groups in this build (Select gets them later with Combobox); Stage 2                                                                                                                           |
| Toolbar (`toolbarItem`)                     | A listbox inside a toolbar uses all four arrows                                                                                                                                                                                                                                                                                                                | Implement the `toolbarItem` hook: keeps Up / Down (or Left / Right when horizontal), Home / End, type-ahead keys; or leave it out (APG doesn't put listboxes in toolbars); Stage 2                                                                                  |
| All (child upgrade order, slotted content)  | Options inserted with the listbox upgrade later; options added, removed, or changed later                                                                                                                                                                                                                                                                      | `customElements.upgrade(this)`; read children in `willUpdate`; `OPTION_CHANGE_EVENT` and a `MutationObserver`, as Select                                                                                                                                            |
| Description controller                      | A `<minnow-tooltip>` on the listbox                                                                                                                                                                                                                                                                                                                            | `[descriptionTarget]()` returns the element with the listbox role                                                                                                                                                                                                   |
| All (scrolling regions)                     | A scrolling listbox is itself focusable, so axe's `scrollable-region-focusable` is met                                                                                                                                                                                                                                                                         | The listbox element is the scroller; a max-height token                                                                                                                                                                                                             |
| new: pointer                                | Click selects and makes the option active; a drag across options selects a range natively (**verify**); hover never moves the active option (Select decision K)                                                                                                                                                                                                | Click and modified click per the decision above; no drag selection; Stage 2                                                                                                                                                                                         |
| Forced colors, target size, not color alone | Selected and active states must be visible in forced colors, and not by color alone (the examples' 2px border, check mark); options at least 24px tall                                                                                                                                                                                                         | A check mark for selected, an outline for the active option while focused; `Highlight` for selected in forced colors; minimum option height from the target-size token                                                                                              |
| Naming (CLAUDE.md section 2)                | `minnow-option` is named as shared by Select and Combobox                                                                                                                                                                                                                                                                                                      | Listbox joins the exception; a CLAUDE.md diff at Stage 10                                                                                                                                                                                                           |

## Semantics placement (Stage 2 proposes decision A)

- No native element gives a styleable listbox with consistent keys (measured above), so ARIA
  roles are needed.
- If the options stay data (risk (a)), the listbox and its options render in the shadow root
  (composite branch of CLAUDE.md 3.3), as Select's list.
- If the light-DOM options are the options (risk (b)), the listbox is a shadow element around the
  slot (so a shadow label can name it), each `minnow-option` gets `option` and `aria-selected`
  through its own `ElementInternals`, and the shadow listbox's `ariaActiveDescendantElement`
  points out to the active option (an ancestor-tree reference, which CLAUDE.md 3.3 allows).
- Nothing on any host as `role` / `aria-*` attributes.

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Option model.** **Mirror the text-only `minnow-option`s into shadow options, as Select
  does** (decision B there). Select's list code (the active option, the next enabled option,
  paging, type-ahead, scrolling into view, mirroring) moves to a shared
  `src/internal/listbox-model.ts`, used by Select, Listbox, and later Combobox. Select's tests must
  pass unchanged. This keeps one option model across all three and keeps references in one shadow
  tree, the screen reader path Select already uses. Alternative: the slotted `minnow-option`s are
  the options (internals `option` role through a package-internal hook; the shadow listbox's
  `ariaActiveDescendantElement` points out to them). That allows icons in options, but its
  announcement is unproven (only Chromium measured), and `minnow-option` would need two modes
  (data in Select, a role in Listbox).
- **B. Multiple selection keys.** **APG's recommended model, as the rearrangeable example**:
  - plain arrows, Home / End, Page Up / Page Down, and type-ahead move without changing the
    selection;
  - Space toggles the active option;
  - Shift + Up / Down move and select the target;
  - Shift + Space selects from the most recently selected option to the active one;
  - Control + Shift + Home / End select from the active option to the first / last and move there;
  - Control + A selects all enabled options, or unselects all when all are selected.

  Meta works wherever Control does, so macOS users can use Command. This is the same in every
  engine. Alternative: native's model (plain arrows replace the selection), whose modifiers
  differ by engine (measured).

- **C. Pointer in multiple mode.** **A click toggles the option; Shift + click selects the range
  from the most recently selected option.** Control / Meta + click also toggles. A click makes the
  option active. There is no drag selection, and hover never moves the active option (Select
  decision K). This works on touch with no modifier. Alternative: native's model (a click
  replaces the selection; Control / Meta + click toggles).
- **D. Single selection.** **Selection follows focus by default (`activation="automatic"`, native
  and all three examples); `activation="manual"` moves without selecting, and Space or Enter
  selects** (APG's warning about selection following focus). Same attribute name and values as
  Tabs. Ignored in multiple mode. The arrows, Home / End, Page Up / Page Down, and type-ahead
  move.
- **E. Default selection.** **Native `size` > 1 rules:** the `selected` attribute sets the default
  (the last one wins in single mode; all count in multiple mode). With none, nothing is selected,
  and tabbing in makes the first enabled option active **without selecting it** (native; APG's
  "optionally selected" is not done).
- **F. State attribute.** **`aria-selected` in both modes**, `true` or `false` on every enabled
  option (native, Select, the rearrangeable example), not `aria-checked`.
- **G. Groups.** **`<minnow-option-group label="…">` in this build**, mirrored into a shadow
  `role="group"` labelled by its visible heading (the grouped example). It is shared, so it has no
  parent name (CLAUDE.md section 2 exception, as `minnow-option`). Select can take groups later
  without a breaking change. Alternative: no groups in this build.
- **H. Orientation.** **Vertical only in this build.** APG has no horizontal example, and adding
  `orientation` later is not breaking.
- **I. Form value.** **Mirror native `select`:**
  - `value` is the first selected option's value, or `''`;
  - `selectedOptions` and `options` are read-only arrays of `minnow-option`;
  - a form gets one `name=value` entry per selected option (`setFormValue(FormData)`);
  - `required` reports `valueMissing` when nothing is selected;
  - the hidden native `<select>` (`multiple` when the listbox is) supplies validity and the
    message, anchored to the listbox, as Select;
  - reset restores the default selection, and form state restore reapplies the saved values.
- **J. Events.** **Native-shaped `input`, then `change`, after each user action that changes the
  selection** (section 6). In automatic single mode, every arrow that selects fires them
  (measured: native does). No `minnow-` event. Nothing fires for code changes or for an action
  that leaves the selection as it was.
- **K. Label.** **`label` attribute or `label` slot, and `hide-label`** (section 6 Labels rule).
  These sit in a shadow `<label>` that names the shadow listbox by `aria-labelledby` (the
  composite branch, measured in Chromium). An external `<label for>` focuses the listbox but
  doesn't name it, as Select. No `hint` in this build; it can be added later without a breaking
  change. A `<minnow-tooltip>` describes the listbox through `[descriptionTarget]()`.
- **L. Size.** **A maximum height token (`--minnow-listbox-max-block-size`, default 16rem through a new `--minnow-size-listbox`) and
  scrolling**, with no `size` attribute. With fewer options the list is as tall as they are.
  Alternative: a `size` attribute counting rows, as native.
- **M. Toolbar.** **No `toolbarItem` hook.** APG doesn't put a listbox in a toolbar. Without the
  hook, a toolbar leaves alone the keys the listbox cancels, which is all of the listbox's keys.
- **N. Disabled options.** **Skipped by the keys and by type-ahead, never selected by Control + A,
  Shift + Space, or ranges, and not clickable** (native, Select). Each is exposed as disabled.

## API (approved 2026-11-30)

`<minnow-listbox>` (class `MinnowListbox`) holding `<minnow-option>` children, optionally inside
`<minnow-option-group>` (class `MinnowOptionGroup`, decision G). The listbox, its options, and its
groups render in the listbox's shadow root (decision A).

```html
<minnow-listbox label="Toppings" name="toppings" multiple>
  <minnow-option-group label="Vegetables">
    <minnow-option value="pep" selected>Peppers</minnow-option>
    <minnow-option value="oni">Onions</minnow-option>
  </minnow-option-group>
  <minnow-option-group label="Meat">
    <minnow-option value="ham">Ham</minnow-option>
    <minnow-option value="sal" disabled>Salami</minnow-option>
  </minnow-option-group>
</minnow-listbox>
```

### `<minnow-listbox>` properties and attributes

| Property                                                          | Attribute    | Type                      | Default       | Reflects | Native equivalent                     | Description                                                                                                    |
| ----------------------------------------------------------------- | ------------ | ------------------------- | ------------- | -------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `multiple`                                                        | `multiple`   | `boolean`                 | `false`       | Yes      | `select.multiple`                     | Multiple selection (decisions B, C)                                                                            |
| `activation`                                                      | `activation` | `'automatic' \| 'manual'` | `'automatic'` | Yes      | none                                  | Single mode: whether selection follows the active option (decision D)                                          |
| `value`                                                           | none         | `string`                  | `''`          | n/a      | `select.value`                        | First selected option's value; setting it selects the first option with that value and only it, without events |
| `name`                                                            | `name`       | `string`                  | `''`          | Yes      | `select.name`                         | Form field name                                                                                                |
| `disabled`                                                        | `disabled`   | `boolean`                 | `false`       | Yes      | `select.disabled`                     | Not focusable, not submitted                                                                                   |
| `required`                                                        | `required`   | `boolean`                 | `false`       | Yes      | `select.required`                     | At least one option must be selected                                                                           |
| `label`                                                           | `label`      | `string`                  | none          | No       | none                                  | Visible label as plain text; the `label` slot wins (decision K)                                                |
| `hideLabel`                                                       | `hide-label` | `boolean`                 | `false`       | Yes      | none                                  | Hides the label visually; it stays the accessible name                                                         |
| `options`, `selectedOptions`                                      | none         | `MinnowOption[]`          | n/a           | n/a      | `select.options` / `.selectedOptions` | Read-only, in document order (groups included)                                                                 |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none         | as native                 | n/a           | n/a      | same                                  | From the shared mixin                                                                                          |

Methods: `checkValidity()`, `reportValidity()`, `setCustomValidity()` (shared mixin);
`selectAll()` and `deselectAll()` (multiple mode; no events). Setting an option's `selected` in
single mode deselects the others; in multiple mode it doesn't (native).

### `<minnow-option-group>`

| Property   | Attribute  | Type      | Default | Reflects | Native equivalent   | Description                                     |
| ---------- | ---------- | --------- | ------- | -------- | ------------------- | ----------------------------------------------- |
| `label`    | `label`    | `string`  | `''`    | No       | `optgroup.label`    | The group's visible heading and accessible name |
| `disabled` | `disabled` | `boolean` | `false` | Yes      | `optgroup.disabled` | Every option in the group is disabled           |

`minnow-option` is unchanged (`value`, `selected` / `defaultSelected`, `disabled`).

### Events

| Event                      | Detail         | Fired when                                                                                     |
| -------------------------- | -------------- | ---------------------------------------------------------------------------------------------- |
| `input`                    | none (`Event`) | The user changed the selection (key or click); bubbles, composed; before `change` (decision J) |
| `change`                   | none (`Event`) | After `input`; bubbles, not composed                                                           |
| `invalid` (native)         | n/a            | Validation failed                                                                              |
| `focus`, `blur`, `keydown` | n/a            | Pass through                                                                                   |

### Slots

| Slot      | Purpose                                                                                      |
| --------- | -------------------------------------------------------------------------------------------- |
| (default) | `minnow-option` and `minnow-option-group` elements: data only, mirrored into the shadow list |
| `label`   | Visible label, for markup; wins over the `label` attribute                                   |

### Parts

| Part          | Element                                                 | Description                                                                                   |
| ------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `base`        | `<div>`                                                 | Root; the label above the listbox                                                             |
| `label`       | `<label>` around the `label` slot                       | Visible label                                                                                 |
| `listbox`     | `<div role="listbox" tabindex="0">`                     | The listbox; the focus ring and the scroller                                                  |
| `group`       | `<div role="group">`                                    | One per `minnow-option-group`                                                                 |
| `group-label` | `<div>`                                                 | The group's heading, which names it                                                           |
| `option`      | `<div role="option">` per option                        | Also `option-active`, `option-selected`, and `option-disabled` as extra part names, as Select |
| `check`       | `<span aria-hidden="true">` with an SVG, in each option | Selected indicator (so selection isn't color alone); shown only on selected options           |

### Tokens

| Component token                                            | Semantic fallback                                                              | Used for                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `--minnow-listbox-bg`                                      | `--minnow-color-surface`                                                       | Listbox background                                                |
| `--minnow-listbox-fg`                                      | `--minnow-color-text`                                                          | Option and label text                                             |
| `--minnow-listbox-border-color`                            | `--minnow-color-border`                                                        | Listbox border (3:1)                                              |
| `--minnow-listbox-border-width`                            | `--minnow-border-width`                                                        | Listbox border                                                    |
| `--minnow-listbox-radius`                                  | `--minnow-radius-control`                                                      | Listbox corners                                                   |
| `--minnow-listbox-padding`                                 | `--minnow-space-1`                                                             | Space inside the listbox edge                                     |
| `--minnow-listbox-gap`                                     | `--minnow-space-2`                                                             | Between the label and the listbox                                 |
| `--minnow-listbox-max-block-size`                          | `--minnow-size-listbox` (new semantic token, `--minnow-scale-size-256`, 16rem) | Height before it scrolls (decision L)                             |
| `--minnow-listbox-border-color-hover`                      | `--minnow-color-action-bg` (added in Stage 6)                                  | Outline of a hovered option, as Select                            |
| `--minnow-listbox-bg-disabled`                             | `--minnow-color-disabled-bg` (added in Stage 6)                                | A disabled listbox's background                                   |
| `--minnow-listbox-option-padding-inline`                   | `--minnow-space-3`                                                             | Option inline padding                                             |
| `--minnow-listbox-option-padding-block`                    | `--minnow-space-2`                                                             | Option block padding                                              |
| `--minnow-listbox-option-min-size`                         | `--minnow-target-size-min`                                                     | Option minimum height (24px)                                      |
| `--minnow-listbox-option-bg-selected`                      | `--minnow-color-selected-bg`                                                   | Selected option background                                        |
| `--minnow-listbox-option-fg-selected`                      | `--minnow-color-selected-fg`                                                   | Selected option text                                              |
| `--minnow-listbox-group-label-fg`                          | `--minnow-color-text-subtle`                                                   | Group heading text                                                |
| `--minnow-listbox-fg-disabled`                             | `--minnow-color-disabled-fg`                                                   | Disabled options and a disabled listbox                           |
| `--minnow-listbox-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`                                                        | The listbox's ring, and the active option's outline while focused |

The active option shows an inset outline in the focus-ring color only while the listbox has
focus, and is scrolled into view. A selected option has its background and a check mark. In
forced colors, selected options are `Highlight` / `HighlightText`, the active option has a
`CanvasText` outline, and disabled options are `GrayText`. Hover draws an outline in `--minnow-listbox-border-color-hover`, as Select (corrected in Stage 6: Select does have one). Logical properties only;
the check sits at inline-start. Nothing animates.

### Semantics

- Shadow (composite branch, CLAUDE.md 3.3): `<label part="label">`, then
  `<div part="listbox" role="listbox" tabindex="0" aria-labelledby aria-multiselectable
aria-activedescendant aria-required aria-invalid aria-disabled>`, holding `role="group"`
  elements (labelled by their heading's ID) and `role="option"` elements with `aria-selected` and
  `aria-disabled`. Every ID is in the same shadow tree.
- Host: form-associated, with no role. `delegatesFocus`, so `focus()` and a `<label for>` reach
  the listbox. The listbox is the only focusable shadow element (CLAUDE.md 5, delegated focus).
- `ariaInvalid` is `'false'` until the control is user-invalid (Form-associated hosts row).

### Keyboard summary

| Key                                 | Single (automatic) | Single (manual) | Multiple                                                   |
| ----------------------------------- | ------------------ | --------------- | ---------------------------------------------------------- |
| Down / Up                           | Move and select    | Move            | Move                                                       |
| Home / End, Page Up / Page Down     | Move and select    | Move            | Move                                                       |
| Type-ahead                          | Move and select    | Move            | Move                                                       |
| Space                               | —                  | Select          | Toggle                                                     |
| Enter                               | —                  | Select          | — (left to the page; **verify** native in a form, Stage 5) |
| Shift + Down / Up                   | —                  | —               | Move and select the target                                 |
| Shift + Space                       | —                  | —               | Select the range from the anchor                           |
| Control / Meta + Shift + Home / End | —                  | —               | Select to the first / last, and move                       |
| Control / Meta + A                  | —                  | —               | Select all, or unselect all                                |

Page Up / Page Down move 10 options, as Select (native moves by a visible page; documented). The
anchor for ranges is the most recently selected option, by key or click.

## Stage 3 results (2026-11-30)

- **Files:**
  - `listbox.ts` (`MinnowListbox`, registered as `minnow-listbox`; re-exports `MinnowOption` and
    `MinnowOptionGroup`).
  - `option-group.ts` (`MinnowOptionGroup`, registered as `minnow-option-group`). It is a data
    element like `minnow-option`. It passes its options' change notifications on to the listbox
    and sends its own when `label` or `disabled` changes.
  - `listbox.styles.ts` (host display and `[hidden]`).
  - `listbox.test.ts` (one smoke test).
  - Exported from `src/index.ts` (both classes and `MinnowListboxActivation`), and as
    `minnow/listbox` in `package.json`.
- **Classes:**
  - Every property in the API tables is typed, with JSDoc for the manifest.
  - `options` reads options inside groups too, and `selectedOptions` and `value` read the
    selection.
  - The `value` setter, `selectAll()`, and `deselectAll()` work without events.
  - `formValue()` gives one entry per selected option with `multiple`.
  - `customElements.upgrade(this)` runs in `connectedCallback`.
  - Render: `base`, the `label` around the `label` slot, an empty
    `<div part="listbox" role="listbox" tabindex="0">`, and the hidden default slot.
  - Mirroring, keys, and the shared `listbox-model.ts` (decision A) come in Stages 4–5.
- **Checks:**
  - Typecheck, ESLint, and Prettier are clean.
  - `npm run build` emits `dist/components/listbox/`.
  - The manifest lists `minnow-listbox` (7 attributes, `input` and `change`, 7 parts, 2 slots)
    and `minnow-option-group` (2 attributes, 1 slot).
  - The smoke test passes in Chromium, Firefox, and WebKit. It covers registration, the
    rendered base and role, options in groups, the selection, the defaults, the `value` setter,
    `selectAll()`, and `deselectAll()`.

## Stage 4 results (2026-11-30)

- **Mirroring (decision A):**
  - The listbox renders a shadow `<div part="listbox" role="listbox">`. Inside it, each
    `minnow-option` becomes a `<div part="option" role="option" id="option-N">`, named by its
    text.
  - Each `minnow-option-group` becomes a `<div part="group" role="group">`, labelled by its
    `<div part="group-label">` heading.
  - Options and groups appear in tree order.
  - Every ID is in the one shadow root.
  - The light-DOM children sit in a hidden default slot.
- **States:**
  - `aria-selected` is `true` or `false` on every option (decision F; disabled ones included,
    as native exposes them).
  - A `check` part appears only in selected options.
  - `aria-disabled` is set on disabled options, including every option in a disabled group
    (native `optgroup`).
  - `aria-multiselectable` is present only with `multiple`.
  - `aria-required`; `aria-disabled` with no `tabindex` on a disabled listbox, including one
    disabled by a fieldset.
  - `aria-activedescendant` names the active option. Stage 5 sets it from keys and clicks.
  - The `option-active`, `option-selected`, and `option-disabled` part names are set.
- **Name (decision K):**
  - `aria-labelledby` points to the shadow `<label>` around the `label` slot. The attribute's
    text is that slot's fallback content.
  - With neither the slot nor the attribute, the label is hidden and not referenced.
  - `hide-label` keeps the reference.
  - A `<minnow-tooltip>` describes the listbox through `[descriptionTarget]()`.
- **Invalid:**
  - `aria-invalid` on the listbox appears only once the control is user-invalid (after an
    `invalid` event).
  - The host's `internals.ariaInvalid` is `'false'` until then, as Select (Chromium, CLAUDE.md
    section 5).
- **Selection (decision E):**
  - In single mode, only the last selected option stays selected; none selected is allowed.
    Selecting an option deselects the others, and turning `multiple` off keeps the last.
  - In multiple mode, every `selected` attribute counts.
  - Options added to or removed from a group are mirrored: the group watches its children and
    passes its options' change notifications on.
- **Form (decision I):**
  - Single mode submits the value.
  - Multiple mode submits one entry per selected option under `name` (`FormData`). Nothing is
    submitted without a `name`.
  - Validity comes from a hidden native `<select size="2">`, which is `multiple` when the
    listbox is. With size 2, nothing is selected by default and `required` means "something
    selected".
  - The validation message is anchored to the listbox.
  - Reset restores the default selection and clears user validity.
  - Restore accepts a string or `FormData`.
- **Chromium tree, through CDP** (`cdp-listbox.mjs` in the session scratchpad):
  - Listboxes: `listbox "Fruit basket" required=true`, from markup in the label slot;
    `listbox "Toppings" multiselectable=true`, with the label hidden and
    `activedescendant=[node]` while focused; `listbox "Off" disabled=true`.
  - Options: `selected` true or false on each. `Cherry` and the disabled group's `Ham` are
    `disabled=true`.
  - Groups: `group "Vegetables"` and `group "Meat"`.
  - The hosts are generic, with `invalid="false"`.
  - As expected for `aria-activedescendant`, the options aren't focusable.
- **Tests:** 27, passing in Chromium, Firefox, and WebKit. They cover:
  - axe in 7 states;
  - one test per row of the roles table;
  - host semantics;
  - selection rules;
  - re-rendering on child changes;
  - form value, validity, reset, and restore.
- **Not yet:** the shared `src/internal/listbox-model.ts` (decision A) holds the active-option
  movement, paging, type-ahead, and scrolling. Nothing in Stage 4 needs it, so it comes with the
  keys in Stage 5, and Select's tests will run against it then. Firefox and WebKit trees are
  checked in Stage 9.

## Stage 5 results (2026-11-30)

- **Shared code (decision A):** `src/internal/listbox-model.ts` holds the movement rules for the
  active option and the scrolling, as pure functions over the option count and a "disabled"
  test: `edgeEnabledIndex`, `nextEnabledIndex`, `pageIndex` (10 options, `LIST_PAGE_SIZE`), and
  `scrollOptionIntoView`. Select now uses them in place of its own copies, and its 106 tests
  pass unchanged in all three engines. Type-ahead stays in `type-ahead.ts`, shared as before.
- **Keys:** every row of the keyboard summary is implemented, with real-key tests.
  - **Single, `automatic`:** the arrows, Home / End, Page Up / Page Down, and type-ahead move and
    select.
  - **Single, `manual`, and multiple:** the same keys only move.
  - **Space:** selects in single mode and toggles in multiple mode.
  - **Shift + Up / Down:** move and select the target.
  - **Shift + Space:** selects from the anchor, the most recently selected option.
  - **Control or Command + Shift + Home / End:** select to the first or last option and move
    there.
  - **Control or Command + A:** selects all enabled options, or unselects all when all are
    selected.
  - The arrows stop at the ends and skip disabled options.
  - Alt + arrows and Control + arrows are left to the page, without `preventDefault`.
  - Each user change fires `input`, then `change`. Nothing fires when the selection is
    unchanged or changed by code.
- **Two key behaviors beyond the approved table, for the reviewer:**
  - **Space in automatic single mode** selects the active option. Without it, a user who tabs
    into a listbox with nothing selected (decision E: the first option is active but not
    selected) can only select that option by moving away and back. Firefox's native listbox
    does the same (measured: Space with nothing selected selects the first option; Chromium and
    WebKit do nothing).
  - **Enter** (when it doesn't select, as in manual mode) clicks the form's default button.
    Native listboxes do this in Chromium and WebKit; Firefox does nothing, and with no submit
    button none submits (measured, `listbox-enter.mjs` in the session scratchpad). It uses
    `whenKeyUnhandled()` and `clickDefaultButton()` (`src/internal/text-field.ts`), as Radio
    Group, so a page's `preventDefault()` still wins. The approved table had left Enter to the
    page, to be measured in Stage 5.
- **Pointer (decision C):**
  - **Single mode:** a click selects.
  - **Multiple mode:** a click toggles, and Shift + click selects the range from the anchor.
    Command + click toggles too. On macOS, Control + click is a right click in Chromium (a
    context menu and no `click`), so it does nothing there, as in a native listbox. Control +
    click toggles on other platforms.
  - A click makes the option active and focuses the listbox. A disabled option does nothing.
  - A pointer press doesn't reset the active option on focus, so the list doesn't scroll away
    from the option being clicked (tested in a scrolling list).
- **Focus:**
  - Tab enters on the selected option in single mode, the first selected in multiple mode, or
    the first enabled option. It never changes the selection.
  - The listbox is one Tab stop, and a disabled listbox isn't one.
  - The active option is kept by element:
    - **Removed:** the option now in its place takes over, else the last.
    - **Disabled:** the next enabled option takes over, else the previous.
  - The active option is scrolled into view when it changes.
  - `<label for>` and `focus()` reach the listbox (`delegatesFocus`, the only focusable shadow
    element).
  - A focused listbox that becomes disabled drops focus.
- **Tests:**
  - 53 Listbox tests (26 new) pass in Chromium, Firefox, and WebKit, with Select (106) and
    Toolbar alongside: 223 per engine.
  - The test file loads `tokens.css`. Without it, the check mark's SVG had no size and changed
    the option heights, which threw off the scrolling test (CLAUDE.md section 5, testing row).

## Stage 6 results (2026-11-30)

- **Styles** (`listbox.styles.ts`): every value is a component token with a semantic fallback.
  System colors appear only as token values in the forced-colors block. Logical properties
  only.
  - The label sits above the listbox. The listbox has a border, scrolls past
    `--minnow-listbox-max-block-size`, and takes no text selection.
  - Each option is a two-column grid with the check mark at inline-start. Unselected options
    keep that column empty, so text lines up.
  - Group headings are small, strong, and subtle.
  - Hidden labels use the visually-hidden rule, as Select.
- **States:**
  - **Selected:** the selected background and text, plus the check mark, so selection isn't
    shown by color alone.
  - **Active:** an inset outline in the focus-ring color, only while the listbox has focus.
  - **Focus:** the listbox's ring appears for keyboard focus only (`:focus-visible`).
  - **Hover:** on devices that hover, an inset outline on enabled options. It never moves the
    active option.
  - **Disabled:** disabled options and a disabled listbox use the disabled colors and the default
    cursor.
  - **Motion:** nothing animates.
- **Forced colors:** the border is CanvasText. Selected options are Highlight / HighlightText. The
  active outline is CanvasText, drawn a ring's width further in so it sits inside a selected
  option's Highlight. In the first pass it was drawn at the option's edge, where it met the
  white Canvas and disappeared (seen in the Firefox screenshot). Disabled text is GrayText.
- **Tokens beyond the approved table:**
  - The new semantic token `--minnow-size-listbox` (`--minnow-scale-size-256`, 16rem) is in
    `tokens.css`, as decision L said.
  - Two new component tokens: `--minnow-listbox-border-color-hover` (the hover outline, as
    Select's) and `--minnow-listbox-bg-disabled` (a disabled listbox's background, as Select's).
  - The API table's line that hover changes only the cursor was wrong about Select, and is
    corrected above.
- **Contrast** (tested in light and dark):
  - Selected text on the selected background is at least 4.5:1 (15.71:1 and 13.28:1 per the
    `tokens.css` table).
  - The listbox border against the surface is at least 3:1.
  - The active outline against a selected option is at least 3:1.
- **Target size:** every option is at least 24 CSS px tall and as wide as the listbox.
- **Right-to-left:** the check mark is at the right. **Reflow:** the listbox fills its
  container's width, and option text wraps (`overflow-wrap: anywhere`), so it fits at 320 CSS px
  and 200% zoom.
- **Screenshots:** the session scratchpad has `listbox-{chromium,firefox,webkit}-{light,dark,
forced,rtl}.png`, plus zoomed forced-colors shots. Each shows a single listbox with a selected
  option, a multiple listbox with groups and focus, and a disabled listbox. All are as described
  above.
- **Tests:** 11 styling tests (64 Listbox tests in all), passing in Chromium, Firefox, and WebKit
  with Select's 106. They cover:
  - target size and text alignment;
  - the max-height token;
  - selected tokens and contrast in both schemes;
  - the active outline only while focused;
  - the keyboard-only focus ring;
  - hover;
  - disabled;
  - hide-label;
  - right-to-left;
  - no transitions;
  - forced colors, including the inset active ring.

## Stage 7 results (2026-11-30)

- **Tests:** 76 in `listbox.test.ts`, passing in Chromium, Firefox, and WebKit. The full suite
  passes too: 1787 tests per engine, with Firefox's 2 known drag skips (CLAUDE.md section 5).
  ESLint is clean. Prettier reports only the two `.impeccable/` files, which were already
  modified and are not part of this work.
- **Added in this stage (11 tests):**
  - defaults and reflection for every property, and for `minnow-option-group`;
  - the form-associated API (`form`, `labels`, `willValidate`, `checkValidity()` firing
    `invalid`, `setCustomValidity()`);
  - no `aria-orientation`;
  - the event shapes (plain `Event`s, `input` composed, `change` not, neither cancelable);
  - axe in 5 states while in use (focused with an active option in single, manual, and multiple
    mode; a disabled group; a scrolled long list);
  - keys and type-ahead across groups;
  - Escape left to the page;
  - inside a horizontal `minnow-toolbar` (decision M: the listbox keeps Up / Down, and Left /
    Right move between the controls);
  - no events for a key that changes nothing;
  - options added while focused, and an empty listbox.
- **Roles, states, and properties table → tests:**

| Row                | Test(s)                                                                                   |
| ------------------ | ----------------------------------------------------------------------------------------- |
| Listbox            | "Listbox: role listbox on a shadow div…"; CDP in Stage 4                                  |
| Name               | "Name: aria-labelledby…", "Name: hide-label…", "hide-label: visually hidden…"             |
| Multiple selection | "Multiple selection: aria-multiselectable…"                                               |
| Option             | "Option: one shadow option per minnow-option…"                                            |
| Selected           | "Selected: aria-selected true or false…"; "selected: the selected tokens…"                |
| Group              | "Group: role group labelled by its visible heading…"; "keys cross group boundaries…"      |
| Active option      | "Active option: aria-activedescendant…"; the keyboard tests (they read it after each key) |
| Orientation        | "Orientation: no aria-orientation…"                                                       |
| Set size, position | Not used: every option is rendered (the Roles table says so); nothing to test             |
| Disabled option    | "Disabled option: aria-disabled…"; "selectAll() skips disabled…"; the click tests         |
| Required, invalid  | "Required: aria-required"; "Invalid: no aria-invalid until user-invalid…"; form tests     |
| Disabled listbox   | "Disabled listbox: aria-disabled and no tabindex…"; "a disabled listbox ignores keys…"    |

- **Keyboard table → tests:** every row of the keyboard summary has a test with real key events,
  as listed in Stage 5 (Tab ×3, Down / Up ×3 modes, Home / End, Page Up / Page Down, type-ahead,
  Space ×2, Enter, Shift + Down / Up, Shift + Space, Control / Meta + Shift + Home / End,
  Control / Meta + A, and the keys left to the page).
- **Form tests:** value in both modes, `name`, disabled, `required`, reset, restore, the
  fieldset, and the form-associated API above.

## Stage 8 results (2026-11-30)

- **JSDoc:** both elements document every attribute, property, slot, event, part, and token
  (`@attr`, `@prop`, `@slot`, `@fires`, `@csspart`, `@cssprop`). The manifest lists
  `minnow-listbox` (7 attributes, `input` and `change`, 7 parts, 2 slots, 20 CSS properties) and
  `minnow-option-group`. The internal events and `[descriptionTarget]` are `@internal`.
- **`listbox.docs.md`:**
  - usage, and when to use Listbox, Select, radios or checkboxes, or a native `<select multiple>`
    (with the measured differences);
  - 11 runnable examples (12 listboxes): default, multiple, groups (with a disabled group), manual activation
    with a `change` listener, disabled listbox and option, a form with `required`, `multiple`,
    and Enter to submit, hidden label, controlled from script (`selectAll()` /
    `deselectAll()`), a long scrolling list, right-to-left, and themed;
  - a keyboard table for both modes;
  - the API (properties, methods, events, slots, parts, tokens, `minnow-option-group`,
    `minnow-option` in a listbox);
  - accessibility notes, known limits (Control + click on a Mac; Enter in Firefox; no
    horizontal listbox, rich options, drag selection, or search), and do / don't.
- **Select docs:** "Select or native" now points to Listbox for `multiple`, groups, and lists
  shown open.
- **Site:**
  - a Form controls entry after Select in `site/src/data/components.mjs` (summary, keys,
    semantics, preview), removed from the planned list;
  - a line-art illustration (a list with check marks and a highlighted row);
  - the home page now says "Twenty-seven built, six planned".
  - After restarting the docs server, all 11 examples (12 listboxes) render on `/components/listbox/` with no
    console errors. The controlled example's "Show all" updates its status, and the manual
    example selects on Down then Enter ("Previewing: ink").
- **Changeset:** `.changeset/listbox.md` (minor).
- **Checks:** `npm run docs:build` builds 39 pages, with only the existing warnings. ESLint and
  Prettier are clean for these files.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 isn't done, so Stage 10 can't start (CLAUDE.md section
7). This dry run takes the section 8 checklist early, to find gaps before the review.

Checks run:

- `npm test`: every test passes. Chromium and WebKit pass 1787; Firefox passes 1785, with the two
  native drag tests skipped.
- `npm run typecheck`: clean.
- `npm run lint`: clean for Minnow's files. Prettier warns only about the two `.impeccable/`
  design-tool files.
- `npm run build`: succeeds.
- `npm run docs:manifest`: gives the same file twice, and lists only `input` and `change` (not
  the internal option and group events).

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Partly      | APG Listbox pattern and its three examples; the native measurements; decisions A–N. Two key behaviors added in Stage 5 aren't in the approved table: Space selecting in automatic single mode, and Enter clicking the default button. Both are recorded with reasons (Stage 5 results), and need the reviewer's acceptance |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | No styleable native listbox with consistent keys: the listbox, its groups, and its options are in the shadow root (composite branch of 3.3), with same-tree IDs and `aria-activedescendant`; nothing on the host (tested). Chromium's tree via CDP matches APG                                                             |
| Every APG key is implemented and tested                                             | Met         | Every row of the pattern's keyboard table, in both models of single selection and the recommended multi-select model, with real key events in three engines; Page Up / Page Down and Enter from native, documented                                                                                                         |
| Focus is visible, never lost, and restored where required                           | Met         | Keyboard ring on the listbox; outline on the active option while focused (CanvasText, inset, in forced colors); a removed or disabled active option is replaced; focus stays on the listbox; disabling a focused listbox drops focus as native (CLAUDE.md 3.5 exception, documented)                                       |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 12 axe runs in three engines: single, multiple with groups, disabled, required and user-invalid, hide-label, label attribute, empty, and 5 while in use (focused single, manual, multiple; a disabled group; a scrolled long list)                                                                                         |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `listbox-example.html` are ready, and every result cell is empty. The pass settles whether each pairing follows `aria-activedescendant`, and how "not selected" and group names are spoken                                                                                                           |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 20 `--minnow-listbox-*` tokens and the new `--minnow-size-listbox`; 7 parts; forced colors (including the inset active ring), RTL (check mark on the right), and no motion, all tested                                                                                                                                     |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Form behavior tested: value in both modes, one entry per option, `name`, disabled, fieldset, `required`, reset, restore, Enter. The plain-HTML test page is run in Stage 9                                                                                                                                                 |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Both elements are in `custom-elements.json` with every attribute, event, slot, part, and token. 11 examples cover single, multiple, groups, manual, disabled, form and required, hidden label, script, long list, RTL, and tokens                                                                                          |
| No breaking change without a changelog entry                                        | Met         | New components; `.changeset/listbox.md` (minor). Select's list movement moved to `src/internal/listbox-model.ts`, with no change to Select's behavior (its 106 tests unchanged and passing)                                                                                                                                |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: the `minnow-option` and `minnow-option-group` naming exceptions (section 2), a Listbox row and the shared module in the Combobox row (section 5), and Listbox in the form-events and Labels lists (section 6)                                                              |

**CLAUDE.md changes** (applied 2026-11-30 after approval; diff in the session scratchpad,
`listbox-claude.diff`):

1. **Section 2, naming:**
   - `minnow-option` is now shared by Select, Listbox, and Combobox.
   - New exception: `minnow-option-group` (decision G).
2. **Section 5:**
   - A Listbox row: the native multi-select inconsistencies, native Enter, group notifications,
     pointer focus, Control + click on macOS, and the forced-colors outline.
   - The Combobox row names the shared `src/internal/listbox-model.ts`.
3. **Section 6:**
   - Listbox joins the native-shaped form events list.
   - Listbox joins the Labels rule's list.

**Also open for the reviewer to accept:**

- the two key behaviors above;
- the two component tokens added in Stage 6 (`--minnow-listbox-border-color-hover`,
  `--minnow-listbox-bg-disabled`);
- the shared `listbox-model.ts`, now used by Select;
- `minnow-option-group` living in `src/components/listbox/` rather than beside `option.ts`.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. Run `npm install && npm run build`. The page loads `dist/index.js`; `dist/` was rebuilt on
   2026-11-30.
2. `listbox-example.html` is in the repository root. It was generated on 2026-11-30 from the 11
   examples in `listbox.docs.md` (12 listboxes), in order, and loads the utility stylesheets the
   examples use.
   - Each example has an `<h2>` label under the page's `<h1>`.
   - A "Start here" field at the top and an "End here" field at the bottom give Tab fixed points.
   - If the docs examples change, regenerate the page the same way.
   - The build agent couldn't serve this page (local servers are blocked for it), so open it
     once and check that the listboxes render. The same examples were checked on the docs site.
3. Run `python3 -m http.server 8000` from the repository root, then open
   `http://localhost:8000/listbox-example.html` (on iOS, use the computer's LAN address).
4. Reload the page before each pairing.

### How to read "Expected"

The listbox and its options are in the component's shadow root, and the active option is
announced through `aria-activedescendant`. Support for that varies between screen readers, so
these results are the first record for Listbox.

A row passes when these are conveyed:

- the listbox's name and role ("list box", or the localized word) on entering;
- for multiple selection, that it is multi-selectable (wording varies: "multi-select", "multiple
  selection");
- the active option's name, its selected state, and its position ("2 of 5") as the keys move;
- a group's name on entering it;
- a change of selection after Space, Shift + arrows, and Control / Command + A.

Extra or wrong includes:

- an option's check mark read as text (it is hidden);
- nothing read after an arrow key: the active option wasn't followed. Record this as a defect
  with the pairing;
- "selected" read for every option in a single-selection list;
- the group heading read twice, or read as an option;
- the label read twice;
- focus lost after a click or a key.

Open questions this pass settles:

- whether each pairing follows `aria-activedescendant` into the listbox's shadow root (Select
  uses the same technique, and its Stage 9 asks the same question);
- whether "not selected" is spoken in multiple mode;
- whether a group name is spoken when moving into the group.

### Scenarios (same for every pairing)

| #   | Element (example)                                                     | Must convey                                                                                                                                                         |
| --- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                                      | "Size", list box; "Small" (not selected), 1 of 4                                                                                                                    |
| S2  | "default": Down Arrow ×2; Up Arrow                                    | "Medium", selected, 2 of 4; "Large", selected; "Medium", selected (selection follows)                                                                               |
| S3  | "default": End; type "s"                                              | "Extra large", selected, 4 of 4; "Small", selected                                                                                                                  |
| S4  | "multiple": Tab in                                                    | "Delivery days", list box, multi-selectable; "Monday", selected, 1 of 5                                                                                             |
| S5  | "multiple": Down Arrow; Space; Space                                  | "Tuesday" (not selected); Tuesday selected; Tuesday not selected                                                                                                    |
| S6  | "multiple": Shift + Down Arrow; Control + A (Command + A on macOS) ×2 | "Wednesday", selected; then all selected (some announcement of the change, or each option's state when moving); then none selected                                  |
| S7  | "groups": Tab in; Down Arrow ×3                                       | "Toppings", list box, multi-selectable; "Vegetables" group with "Peppers", selected; … "Meat" group with "Ham"; the "Sold out" group's option is dimmed and skipped |
| S8  | "manual": Tab in; Down Arrow; Enter                                   | "Preview a theme", list box; "Ink" (not selected); then "Ink", selected; the paragraph below changes on screen (not announced)                                      |
| S9  | "disabled": Tab from "Seat"                                           | "Seat", list box; Down Arrow skips "Middle (taken)"; the "Meal" listbox is skipped by Tab                                                                           |
| S10 | "disabled": reading mode through "Meal"                               | "Meal", list box, dimmed / unavailable, with its options                                                                                                            |
| S11 | "form": Tab to "Save"; Enter (nothing selected)                       | The browser's message ("Please select an item…") at the listbox; on returning to the listbox: invalid                                                               |
| S12 | "form": Tab into the listbox; Space; Enter                            | "Topics to follow", list box, required; Design selected; Enter submits ("Saved: design" appears; not announced)                                                     |
| S13 | "hidden-label": Tab in                                                | "Sort by", list box (the hidden label still names it); "Newest", selected                                                                                           |
| S14 | "long": Tab in; type "n"; Page Down                                   | "Country"; "New Zealand", selected; "Spain" or the 10th option on; the list scrolls to keep the option visible                                                      |
| S15 | "rtl": Tab in; Down Arrow                                             | "المدينة", list box; "عمّان", selected (Arabic voice if installed)                                                                                                  |
| S16 | Tab from "Start here" to "End here"                                   | One stop per listbox (the disabled one skipped), plus the page's buttons and fields; never an option                                                                |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. On a listbox NVDA should switch to focus mode; if the arrow keys move the reading cursor instead, press `NVDA+Space` and note it. In browse mode, `H` moves to each example's heading.

| #   | Steps                                                                | Actual announcement | Result |
| --- | -------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                            |                     |        |
| S2  | `Down Arrow` twice; `Up Arrow`                                       |                     |        |
| S3  | `End`; type `s`                                                      |                     |        |
| S4  | `Tab` into "Delivery days"                                           |                     |        |
| S5  | `Down Arrow`; `Space`; `Space`                                       |                     |        |
| S6  | `Shift+Down Arrow`; `Control+A` twice                                |                     |        |
| S7  | `Tab` into "Toppings"; `Down Arrow` three times                      |                     |        |
| S8  | `Tab` into "Preview a theme"; `Down Arrow`; `Enter`                  |                     |        |
| S9  | `Tab` into "Seat"; `Down Arrow`; `Tab`                               |                     |        |
| S10 | Browse mode: `H` to "Example: disabled"; `Down Arrow` through "Meal" |                     |        |
| S11 | `Tab` to "Save" in "form"; `Enter`; `Shift+Tab` back to the listbox  |                     |        |
| S12 | In the "form" listbox: `Space`; `Enter`                              |                     |        |
| S13 | `Tab` into "Sort by"                                                 |                     |        |
| S14 | `Tab` into "Country"; type `n`; `Page Down`                          |                     |        |
| S15 | `Tab` into the Arabic listbox; `Down Arrow`                          |                     |        |
| S16 | Reload; click "Start here"; `Tab` repeatedly to the end              |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`. Use the plain arrow keys in a listbox, with VoiceOver's Quick Nav off (`Left Arrow+Right Arrow` toggles it). A `div` with `tabindex="0"` is a Tab stop in Safari's defaults; record it if a listbox isn't.

| #   | Steps                                                                | Actual announcement | Result |
| --- | -------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                            |                     |        |
| S2  | `Down Arrow` twice; `Up Arrow`                                       |                     |        |
| S3  | `End`; type `s`                                                      |                     |        |
| S4  | `Tab` into "Delivery days"                                           |                     |        |
| S5  | `Down Arrow`; `Space`; `Space`                                       |                     |        |
| S6  | `Shift+Down Arrow`; `Cmd+A` twice                                    |                     |        |
| S7  | `Tab` into "Toppings"; `Down Arrow` three times                      |                     |        |
| S8  | `Tab` into "Preview a theme"; `Down Arrow`; `Return`                 |                     |        |
| S9  | `Tab` into "Seat"; `Down Arrow`; `Tab`                               |                     |        |
| S10 | `VO+Right Arrow` through "Meal"                                      |                     |        |
| S11 | `Tab` to "Save" in "form"; `Return`; `Shift+Tab` back to the listbox |                     |        |
| S12 | In the "form" listbox: `Space`; `Return`                             |                     |        |
| S13 | `Tab` into "Sort by"                                                 |                     |        |
| S14 | `Tab` into "Country"; type `n`; `Page Down`                          |                     |        |
| S15 | `Tab` into the Arabic listbox; `Down Arrow`                          |                     |        |
| S16 | Reload; click "Start here"; `Tab` repeatedly to the end              |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate. Record whether each option is reached by swiping (the options aren't focusable; VoiceOver reads them from the tree), whether double-tap selects, and whether "selected" is spoken. S16 is "n/a".

| #   | Steps                                                                                | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Swipe to the "Size" listbox                                                          |                     |        |
| S2  | Swipe to "Medium"; double-tap; swipe to "Large"; double-tap                          |                     |        |
| S3  | Swipe to "Extra large"; double-tap                                                   |                     |        |
| S4  | Swipe into "Delivery days"                                                           |                     |        |
| S5  | Swipe to "Tuesday"; double-tap; double-tap                                           |                     |        |
| S6  | Double-tap "Wednesday" (Shift and Command keys: "n/a")                               |                     |        |
| S7  | Swipe through "Toppings"                                                             |                     |        |
| S8  | Swipe to "Ink"; double-tap                                                           |                     |        |
| S9  | Swipe through "Seat" ("Middle (taken)" dimmed); swipe to "Meal"                      |                     |        |
| S10 | Swipe through "Meal"                                                                 |                     |        |
| S11 | Double-tap "Save" in "form" with nothing selected                                    |                     |        |
| S12 | Double-tap "Design"; double-tap "Save"                                               |                     |        |
| S13 | Swipe into "Sort by"                                                                 |                     |        |
| S14 | Swipe into "Country"; swipe down the options (record whether the list scrolls along) |                     |        |
| S15 | Swipe into the Arabic listbox; double-tap the second option                          |                     |        |
| S16 | n/a on touch (record "n/a")                                                          |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                          | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | The label above a bordered list; check marks on selected options, text lined up; group headings small and bold; light and dark themes                                 |        |      |         |                |              |
| Keys (single)      | "default": arrows, Home / End, Page Up / Down, and letters select as they move; "manual": they only move, Space / Enter select                                        |        |      |         |                |              |
| Keys (multiple)    | "multiple": Space toggles; Shift + arrows extend; Shift + Space selects a range; Control / Command + Shift + Home / End; Control / Command + A selects all, then none |        |      |         |                |              |
| Pointer            | Single: a click selects. Multiple: a click toggles, Shift + click selects a range, Command (macOS) / Control + click toggles. A disabled option does nothing          |        |      |         |                |              |
| Focus              | Keyboard focus: the list's ring and the active option's outline; a click: the outline only; one Tab stop per listbox                                                  |        |      |         |                |              |
| Scrolling          | "long": the list scrolls past 16rem; the active option stays in view with the keys; a click far down doesn't jump the list                                            |        |      |         |                |              |
| Form               | "form": Save with nothing selected shows the browser's message at the listbox; with options selected, "Saved: …" lists them; Reset restores the default (none)        |        |      |         |                |              |
| Enter              | In "form", Enter in the listbox submits. Firefox's native list doesn't; record that Minnow does                                                                       |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Selected options highlighted, the active outline visible on them, disabled options dimmed. Others: "n/a" |        |      |         |                |              |
| RTL                | "rtl": the label and options start at the right; the check mark is on the right                                                                                       |        |      |         |                |              |
| Touch              | iOS: tapping selects (toggles in multiple); the list scrolls with a finger without selecting. Others: "n/a"                                                           |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: options wrap, no sideways scroll on the page                                                            |        |      |         |                |              |

Defects and workarounds: <list, or "none">
