# `minnow-radio-group` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–J, each the
recommended option). Requested the same day ("build the radio group"); backlog row 24, after
Window Splitter (23). It combines Checkbox's checked state and form machinery with Tabs' roving
focus.

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit: three native radios with one `name` in a light-DOM `<fieldset>`; three custom elements each
with its own shadow root holding one `<input type="radio">` with the same `name`, in a `<form>`;
and custom elements with `ElementInternals` roles `radiogroup` and `radio` (`ariaChecked`, a
roving `tabindex`). Script: the session scratchpad (`radio-probe.mjs`).

## APG pattern link

- Pattern: [Radio Group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) (read 2026-11-30 in the
  browser; the fetch proxy blocks w3.org). "A set of checkable buttons ... where no more than one of
  the buttons can be checked at a time"; a group may start with none checked, to make people choose.
- Examples: [Roving tabindex](https://www.w3.org/WAI/ARIA/apg/patterns/radio/examples/radio/)
  (read), [aria-activedescendant](https://www.w3.org/WAI/ARIA/apg/patterns/radio/examples/radio-activedescendant/)
  and [Rating](https://www.w3.org/WAI/ARIA/apg/patterns/radio/examples/radio-rating/) (not opened:
  **verify**). The roving example: a `radiogroup` `div` labelled by `aria-labelledby`, `radio`
  `div`s named by their text, `tabindex="0"` on the checked (or first) radio and `-1` on the others;
  the focus ring and hover background cover the radio and its label; SVG circles with
  `forced-color-adjust: auto` so high contrast recolors them.
- Keys (a group not in a toolbar): Tab / Shift + Tab move into and out of the group, landing on the
  checked radio, or the first when none is checked; Space checks the focused radio; Right / Down
  move to the next radio and check it, Left / Up the previous, wrapping at the ends.
- Keys in a toolbar (the special case): arrows move focus without checking, leaving the group at its
  ends; Space (and optionally Enter) checks. Not needed until Toolbar (backlog 25).
- Roles: radios in (or owned by) a `radiogroup`; each `radio` has `aria-checked`; radios named by
  their content, `aria-labelledby`, or `aria-label`; the group named by a visible label
  (`aria-labelledby`) or `aria-label`; descriptions by `aria-describedby`.
- Native element: `<input type="radio">`; a `<fieldset>` with a `<legend>` is the native group.
- What native radios do (**measured**):
  - **In one tree** (light DOM): Down / Right move to the next radio and check it, in all three
    engines; Chromium and Firefox wrap from the last to the first, **WebKit doesn't** (Down on the
    last stays there). Tab into a group with none checked lands on the first radio in Chromium and
    Firefox (Shift + Tab too, unlike APG's note about some browsers going to the last); with Safari's
    defaults WebKit doesn't Tab to radios at all (CLAUDE.md section 5, Button row).
  - **Each in its own shadow root**, same `name`: they aren't a group. Checking one doesn't uncheck
    the others (two checked at once), the arrows don't move between them, each is a separate Tab
    stop, and none is submitted (no form owner). Same in all three engines. Native radio grouping
    works only within one tree.
  - Chromium's tree (CDP): native radios are `radio` with `checked`, named by their labels;
    CDP doesn't report their position in the set (CLAUDE.md section 5, testing row).
- What host-role radios do (**measured**): `ElementInternals` roles `radiogroup` (named by
  `ariaLabel`) and `radio` (named from content, `ariaChecked`), focusable through `tabindex`, are
  exposed correctly in Chromium's tree; the keys are all script.

## Deviations (settled in Stage 2; Stage 5 additions)

| Deviation                                               | Reason                                                                                                                                        | Source / evidence                    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Arrows wrap in every engine                             | APG asks for wrapping; WebKit's native radios don't wrap (**measured**)                                                                       | **measured**                         |
| Toolbar keys only inside a `<minnow-toolbar>`           | Added with Toolbar on 2026-11-30 (toolbar.spec.md, decision C): the toolbar turns the group's toolbar mode on through a package-internal hook | APG toolbar example; toolbar.spec.md |
| Enter clicks the form's submit button (not in APG)      | Native radios do this in Chromium, Firefox, and WebKit; a shadow radio has no form owner, so Minnow supplies it                               | **measured** (Stage 5)               |
| Left / Right follow the writing direction in WebKit too | Chromium and Firefox flip them in right-to-left; WebKit doesn't; one rule everywhere                                                          | **measured** (Stage 5)               |
| Control, Alt, Meta + arrow left to the engine           | Chromium and Firefox ignore them, WebKit moves (without wrapping); screen reader commands use them                                            | **measured** (Stage 5)               |
| A radio's `value` defaults to `''` (native: `on`)       | As approved in the API table; the docs say to always set it                                                                                   | API (Stage 2)                        |

## Roles, states, and properties

| Item              | Value(s)                                           | Set on (Stage 2)         | Driven by                                          | APG requirement                                      |
| ----------------- | -------------------------------------------------- | ------------------------ | -------------------------------------------------- | ---------------------------------------------------- |
| Group role        | `radiogroup` (or a native group)                   | the group                | constant                                           | "contained in ... role radiogroup"                   |
| Group name        | the group's label                                  | the group                | `label` attribute or a `label` slot (Labels)       | `aria-labelledby` / `aria-label`                     |
| Radio role        | `radio`                                            | each radio               | native or `ElementInternals` (Stage 2)             | "role radio"                                         |
| Checked           | `true` on one radio (or none), `false` on the rest | each radio               | the group's `value`                                | `aria-checked`                                       |
| Radio name        | its label text                                     | each radio               | content, or a `label` attribute                    | content / `aria-labelledby` / `aria-label`           |
| Disabled          | the group, or one radio                            | the group and each radio | `disabled` on either                               | not in APG; native                                   |
| Required, invalid | the group must have a checked radio                | the group                | `required`, user-invalid (Input's rule)            | not in APG; native `required` on radios              |
| Description       | a hint or error for the group; a hint per radio    | the group, each radio    | the description controller                         | `aria-describedby`                                   |
| Position in set   | "2 of 3"                                           | each radio               | native grouping, or `ariaPosInSet` / `ariaSetSize` | not in APG; screen readers read it for native groups |

## Keyboard

| Key                      | Action                                                                      | Provided natively? (one tree)                                          | Test                                                                                                         |
| ------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Tab / Shift + Tab        | Into the group: the checked radio, or the first when none; out of the group | Yes (Chromium, Firefox); WebKit: not a Tab stop with Safari's defaults | "Tab: one stop, on the checked radio…", "Tab with none checked…"                                             |
| Space                    | Checks the focused radio                                                    | Yes                                                                    | "Space checks the focused radio…"                                                                            |
| Right Arrow / Down Arrow | The next radio, checked; wraps from the last to the first                   | Yes, but **WebKit doesn't wrap**                                       | "Down and Right: the next radio…", "…wrap from the last…", "…skip disabled", "right-to-left…", "horizontal…" |
| Left Arrow / Up Arrow    | The previous radio, checked; wraps                                          | Yes, but **WebKit doesn't wrap**                                       | "Up and Left: the previous radio…", "…skip disabled", "right-to-left…"                                       |
| Enter (not in APG)       | Clicks the form's default button; the radio stays as it was                 | Yes, in all three (measured, Stage 5)                                  | "Enter" block (4 tests)                                                                                      |

In right-to-left, Right moves to the previous radio and Left to the next, as Chromium and
Firefox's native radios do (measured; WebKit's don't flip, and Minnow flips them there too).
Disabled radios are skipped by the arrows. Control, Alt, and Meta + arrow are left to the engine
(Stage 5 results).

## Focus rules

- One Tab stop for the group: the checked radio, or the first enabled one when none is checked.
- Arrows move focus and the check together; focus never lands on a disabled radio.
- A radio removed while focused: focus moves to the radio now in its place, or the last one (CLAUDE.md
  3.5), **verify** what Stage 2 decides.
- Indicator: a `:focus-visible` ring around the radio and its label (APG's example), 3:1.

## Flagged risks

| Source (section 5 row or "new")                  | Difficulty                                                                                                                                                                            | Mitigation                                                                                                                                                                                                                                                                                                                      | Status                                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| new: the component's shape                       | Native radios group only within one tree (**measured**), so a `<minnow-radio>` with its own shadow `<input type="radio">` can't group with its siblings                               | Stage 2: (A) the group renders every native radio in its own shadow root, with each option's label slotted in (Select's `minnow-option` and Breadcrumb's slots as models); (B) `<minnow-radio>` hosts with the `radio` role through `ElementInternals` and a `radiogroup` host, every key in script (Switch and Tabs as models) | Done (shape A, decision B; Stage 4)                                                                |
| new: WebKit doesn't wrap                         | Native arrows stop at the ends in WebKit (**measured**)                                                                                                                               | Handle the arrows in script in every engine (Slider's precedent for engine differences), or at least at the ends                                                                                                                                                                                                                | Done (Stage 5, tested in three engines)                                                            |
| Button-based widgets (WebKit)                    | With Safari's defaults a radio is not a Tab stop (**measured**: Tab skipped the group)                                                                                                | Native shape (A): match native, tests compare with a native radio; host-role shape (B): keep the host focusable everywhere (as Switch, WCAG 2.1.1) and document the difference                                                                                                                                                  | Done (shape A; tests compare with a native radio)                                                  |
| Checkbox (form, label association)               | An external `<label for>` focuses but doesn't name; clicks forwarded from the host; `change` isn't composed                                                                           | Reuse Checkbox's machinery where it fits (`checked-state.ts`, the click forwarding, re-dispatched `change`); the group is the form-associated host that submits `name=value`                                                                                                                                                    | Done (`<label for>` focuses the checked radio; `change` re-dispatched; no click forwarding needed) |
| Tabs (roving tabindex)                           | One Tab stop across slotted items                                                                                                                                                     | `src/internal/roving-tabindex.ts` (`nextRovingIndex`, `setRovingStop`) for the host-role shape                                                                                                                                                                                                                                  | Not needed (shape A: native grouping gives one Tab stop)                                           |
| All (child upgrade order), All (slotted content) | Radios inserted with the group upgrade later; `slotchange` runs after the first render                                                                                                | `customElements.upgrade(this)` in `connectedCallback`; read children in `willUpdate`                                                                                                                                                                                                                                            | Done (Stage 4, tested)                                                                             |
| new: none checked                                | APG allows a group with none checked; `required` then blocks the form                                                                                                                 | Value `''` until chosen; `required` validity from a hidden native radio group or computed                                                                                                                                                                                                                                       | Done (Stage 4, tested)                                                                             |
| new: position in the set                         | Native radios in one tree get "2 of 3" from the platform; host-role radios need `ariaPosInSet` / `ariaSetSize` (CDP doesn't report either; Feed found the same)                       | Shape A: native; shape B: set both from the group; Stage 9 records what is read                                                                                                                                                                                                                                                 | Verify (Stage 9; CDP can't show it)                                                                |
| new: toolbar variant                             | APG's keys differ inside a toolbar                                                                                                                                                    | Out of scope until Toolbar (backlog 25); leave a seam (a property the toolbar can set)                                                                                                                                                                                                                                          | Done with Toolbar (2026-11-30): a package-internal toolbar mode (toolbar.spec.md, Stage 5)         |
| Form-associated hosts                            | Chromium exposes a form-associated host as invalid before interaction                                                                                                                 | `internals.ariaInvalid = 'false'` until user-invalid (as Input and Switch)                                                                                                                                                                                                                                                      | Done (Stage 4, CDP and tests)                                                                      |
| All (testing)                                    | CDP shows no position in set                                                                                                                                                          | Assert in the DOM; confirm in Stage 9                                                                                                                                                                                                                                                                                           | Done (DOM assertions; Stage 9 for the announcement)                                                |
| Forced colors (Card row)                         | Drawn circles must stay visible                                                                                                                                                       | System colors; `box-shadow: none` directly                                                                                                                                                                                                                                                                                      | Done (Stage 6, tested and screenshots)                                                             |
| Labels and hints (CLAUDE.md section 6)           | The group has a visible label and a hint; each radio has a label                                                                                                                      | The group: `label` attribute or `label` slot, `hint`; each radio: its text content or a `label` attribute                                                                                                                                                                                                                       | Done (Stage 4, tested)                                                                             |
| new: `delegatesFocus` (Stage 5)                  | With it, a click on the shadow legend or hint focused the first radio in Chromium and Firefox (a native fieldset focuses nothing), and it can't pick the checked radio (**measured**) | Not used: `focus()` picks the radio, and a click aimed at the host focuses it                                                                                                                                                                                                                                                   | Done                                                                                               |
| new: showing each radio's content (Stage 4)      | Each `<minnow-radio>`'s content must appear in its own shadow `<label>` without writing `slot` attributes on the author's elements                                                    | Manual slot assignment (`slotAssignment: 'manual'`); `<minnow-radio>` has no shadow root                                                                                                                                                                                                                                        | Done                                                                                               |

## Semantics placement decision (shape A chosen, decision B)

- Shape A (native radios in the group's shadow root): branch A of CLAUDE.md 3.3 for the radios
  (native role, checked state, grouping, Space, and arrows except WebKit's wrap), and a shadow
  `<fieldset>` with the label in its `<legend>` for the group (Multi-Thumb Slider's precedent).
  The options are light-DOM `<minnow-radio>` data elements whose content is slotted into the shadow
  labels.
- Shape B (host-role radios): no native element can group across trees, so each `<minnow-radio>` is
  a radio through `ElementInternals` (as Switch) and the group a `radiogroup` (as Tabs' tablist),
  with a roving `tabindex` and every key in script.
- Either way: nothing on the hosts as `role` / `aria-*` attributes.

## API (approved 2026-11-30)

`<minnow-radio-group>` (class `MinnowRadioGroup`) with `<minnow-radio>` (class `MinnowRadio`)
children (decision A). The group renders every native radio in its own shadow root (decision B):
each `<minnow-radio>` is a light-DOM data element whose content is slotted into the matching
shadow `<label>`. The group is the form-associated control.

```html
<minnow-radio-group name="size" label="Size" hint="Fits like your usual size.">
  <minnow-radio value="s">Small</minnow-radio>
  <minnow-radio value="m" checked>Medium</minnow-radio>
  <minnow-radio value="l" disabled hint="Back next week.">Large</minnow-radio>
</minnow-radio-group>
```

### `<minnow-radio-group>` properties and attributes

| Property                                                          | Attribute     | Type                         | Default      | Reflects | Native equivalent     | Description                                                                                                                                                                   |
| ----------------------------------------------------------------- | ------------- | ---------------------------- | ------------ | -------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                                                           | none          | `string`                     | the default  | n/a      | `RadioNodeList.value` | The checked radio's `value`, or `''` when none is checked. Setting it checks that radio (or none); fires no events                                                            |
| `name`                                                            | `name`        | `string`                     | `''`         | Yes      | `name`                | Form field name                                                                                                                                                               |
| `required`                                                        | `required`    | `boolean`                    | `false`      | Yes      | `required`            | A radio must be checked for the form to submit                                                                                                                                |
| `disabled`                                                        | `disabled`    | `boolean`                    | `false`      | Yes      | `disabled`            | All radios; a disabled fieldset around it too                                                                                                                                 |
| `orientation`                                                     | `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | Yes      | none                  | The radios' layout: a column or a wrapping row (decision D). The arrows work the same either way                                                                              |
| `label`, `hide-label`, `hint`, `error`                            | same          | as Input                     | as Input     | as Input | none                  | The group's visible label (or the `label` slot, which wins), hidden visually by `hide-label`; its hint; an author's error (CLAUDE.md section 6, Labels and Hints; decision E) |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none          | as native                    |              | n/a      | same                  | From the shared mixin                                                                                                                                                         |

Methods: `checkValidity()`, `reportValidity()`, `setCustomValidity()`; `focus()` goes to the
checked radio, or the first enabled one.

### `<minnow-radio>` properties and attributes

| Property   | Attribute  | Type      | Default | Reflects | Native equivalent | Description                                                                                                    |
| ---------- | ---------- | --------- | ------- | -------- | ----------------- | -------------------------------------------------------------------------------------------------------------- |
| `value`    | `value`    | `string`  | `''`    | Yes      | `input.value`     | What the form submits when this radio is checked                                                               |
| `checked`  | `checked`  | `boolean` | `false` | Yes      | `defaultChecked`  | Checked at the start, and after a form reset (the default); the live state is the group's `value` (decision C) |
| `disabled` | `disabled` | `boolean` | `false` | Yes      | `disabled`        | This radio can't be checked or focused; the arrows skip it                                                     |
| `label`    | `label`    | `string`  | none    | No       | none              | The radio's label as plain text when it has no content (CLAUDE.md section 6, Labels)                           |
| `hint`     | `hint`     | `string`  | none    | No       | none              | A line under this radio's label that describes it (decision E)                                                 |

A `<minnow-radio>` has no shadow root, styles, or behavior of its own: it's data for the group, as
`<minnow-option>` is for Select.

### Events (on the group)

| Event            | Detail  | Cancelable | Fired when                                                                                                 |
| ---------------- | ------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| `input` (native) | `Event` | No         | The user checked a radio (a click, Space, an arrow); composed, from the native radio or dispatched like it |
| `change`         | `Event` | No         | Right after `input`, re-dispatched on the host (not composed), only after an `input` (as Slider)           |

Read the group's `value`. None for changes in code.

### Slots

| Slot      | On        | Purpose                                                                 |
| --------- | --------- | ----------------------------------------------------------------------- |
| (default) | the group | The `<minnow-radio>` elements; each one's content is shown as its label |
| `label`   | the group | The group's visible label, for markup; wins over the `label` attribute  |
| `hint`    | the group | The group's hint, for markup; wins over the `hint` attribute            |

### Parts (of the group)

| Part                  | Element                       | Description                                                                 |
| --------------------- | ----------------------------- | --------------------------------------------------------------------------- |
| `base`                | `<fieldset>`                  | The group: legend, hint, radios, error                                      |
| `label`               | `<legend>`                    | The group's label                                                           |
| `hint`                | `<div>`                       | The group's hint                                                            |
| `radios`              | `<div>`                       | The column or row of radios                                                 |
| `radio`               | `<label>` (one per radio)     | A radio's row: its control and its label; the pointer target and focus ring |
| `control`             | `<input type="radio">` (each) | The native radio, drawn as a circle                                         |
| `indicator`           | `<span>` (each)               | The dot drawn when checked                                                  |
| `radio-label`         | `<span>` (each)               | Around the radio's slotted content                                          |
| `radio-hint`          | `<span>` (each)               | The radio's hint                                                            |
| `error`, `error-icon` | as Input                      | The group's error message and its icon                                      |

### Tokens

Each `--minnow-radio-group-*` token falls back to the matching `--minnow-checkbox-*` token, then
Checkbox's semantic fallback, so a theme for Checkbox covers radios too (decision J): control size,
border width and colors (also hover), background (also checked, checked hover, disabled),
indicator color, label color, disabled colors, gap, minimum size (24px), focus ring. New:
`--minnow-radio-group-indicator-size` (the dot) and `--minnow-radio-group-row-gap` (between radios),
with semantic fallbacks. The circle's corners are `--minnow-radius-full`.

### Form behavior

- Form-associated through `FormControlMixin(LitElement)` with the shared text field's label, hint,
  error, and user-invalid rule where they fit (decision E).
- Value: `name=value` of the checked radio; nothing when none is checked, while disabled, or
  without `name`.
- Reset: the radio marked `checked`, or none. Restore: the saved value.
- Validity: from the native radios (`valueMissing` when `required` and none is checked).
- Enter: implicit submission, as Input (a native radio group blocks implicit submission like a field,
  **verify**).

### Semantics (decision B)

- A shadow `<fieldset part="base">` with `<legend part="label">` (the group's name, from the
  `label` attribute as the `label` slot's fallback) holds one `<label part="radio">` per
  `<minnow-radio>`, each wrapping a native `<input type="radio" part="control">` (one shadow `name`,
  so the platform groups them, checks one at a time, and gives "2 of 3") and a named slot carrying
  that radio's content.
- The group's hint and error describe the fieldset (a group description; **verify** that screen
  readers read it on entering the group), and each radio's hint describes its own input.
- Nothing on the hosts as `role` / `aria-*` attributes.

## Stage 3 results (2026-11-30)

- **Files:** `radio-group.ts` (`MinnowRadioGroup`, registered as `minnow-radio-group`), `radio.ts`
  (`MinnowRadio`, registered as `minnow-radio`, a data element that renders nothing, as
  `minnow-option`), `radio-group.styles.ts` (host display and `[hidden]` only),
  `radio-group.test.ts` (one smoke test). Exported from `src/index.ts` (both classes and
  `MinnowRadioGroupOrientation`) and as `minnow/radio-group` in `package.json`; importing the group
  registers `minnow-radio` too.
- **Group class:** every property in the API table, typed, with JSDoc for the manifest (`@attr`,
  `@slot`, `@fires`, `@csspart`; `@cssprop` comes with the tokens in Stage 6). Form-associated
  through `FormControlMixin(LitElement)` with `delegatesFocus`. Not `TextFieldMixin`: its
  `readonly`, `placeholder`, and `autocomplete` don't apply to radios, so `label`, `hint`,
  `hide-label`, and `error` are declared on the group (the shared label, hint, and error markup is
  wired in Stage 4). `value`: the live value once the user or code sets it, else the first
  `<minnow-radio checked>` child's value, else `''`. Render: `<fieldset part="base">` around the
  default slot.
- **Radio class:** `value`, `checked`, `disabled` (reflected), `label`, `hint`.
- **Checks:** `npm run typecheck` clean; ESLint and Prettier clean; `npm run build` emits
  `dist/components/radio-group/`; the manifest lists both elements with their attributes and the
  group's `input` / `change`; the smoke test (both register, base is a fieldset, value from the
  default, vertical) passes in Chromium, Firefox, and WebKit.

## Stage 4 results (2026-11-30)

- **Structure:** a shadow `<fieldset part="base" role="radiogroup">` with `<legend part="label">`
  first (the `label` slot, the `label` attribute as its fallback; `hide-label` hides the text
  visually), the hint, `<div part="radios">` with one `<label part="radio">` per `<minnow-radio>`
  (a native `<input type="radio" part="control">`, the decorative `indicator`, the `radio-label`
  span, and the radio's `radio-hint` when it has one), then the error (Input's markup and icon).
  All the native radios share one shadow `name`, so the platform groups them.
- **`role="radiogroup"` on the fieldset** (new in Stage 4, within decision B): a fieldset is a
  `group`, and ARIA gives `aria-required` and `aria-invalid` to `radiogroup`, not `group`; APG names
  `radiogroup`; ARIA in HTML allows it on `<fieldset>`. The legend still names it (CDP).
- **Showing each radio's content: manual slot assignment.** The shadow root uses
  `slotAssignment: 'manual'`; after each render the group assigns each `<minnow-radio>` to its own
  radio's slot, and `slot="label"` / `slot="hint"` children to theirs. A radio with no content
  isn't assigned, so the slot shows its `label` attribute. No attributes are written on the
  author's elements. Other children aren't shown.
- **`<minnow-radio>` has no shadow root**: it extends `ReactiveElement` with
  `createRenderRoot()` returning itself, so it has properties and reflection but renders nothing
  and its content shows where the group assigns it (the API's "no shadow root"). A property change
  notifies the group with a package-internal event (as Select's option); a `MutationObserver` on
  the group catches added, removed, and re-labelled radios.
- **Names and descriptions:** each radio is named by its `radio-label` span (`aria-labelledby`), so
  its hint, though inside the `<label>` (a click on it checks the radio), isn't part of the name;
  the hint describes it (`aria-describedby`). The group's hint and error describe the fieldset.
- **State:** the live value is stored once the user or code checks a radio; until then (and after a
  form reset) the last radio marked `checked` is checked, as native parsing leaves it. A value no
  radio has checks none. `required` sets `required` on each radio and `aria-required` on the
  group. Disabled: the group (and a disabled fieldset around it) disables the shadow fieldset and
  every radio; a radio's `disabled` disables its own.
- **Form wiring** (needed for the state; tested again in Stage 7): `name=value` of the checked
  radio; nothing with none checked, without `name`, or while disabled. Validity from the first
  enabled native radio (its group's `valueMissing`), state copied first so it is current before a
  render. `error` and `setCustomValidity()` as Input; Input's user-invalid rule; `aria-invalid`
  on the fieldset and on each radio, `internals.ariaInvalid` `'false'` on the host until
  user-invalid. Reset and restore. A click checks the radio natively; its `input` (composed) passes
  through and `change` is re-dispatched on the host (keys and event order are Stage 5).
- **Chromium's tree (CDP):** `radiogroup "Size"` with description "Fits like your usual size.",
  `required=true`; a slotted label with markup and `hide-label`: `radiogroup "Billing plan"`;
  radios `"Small"`, `"Medium"` (checked), `"Large"` (disabled, description "Back next week."),
  `"Annual billing"` (markup content), `"Monthly"` (the `label` attribute); an `error` makes the
  group and its radios `invalid=true` with the error as the group's description; a required group
  with none checked and no interaction: `invalid=false` on the group, its radios, and the host;
  a disabled group's radios `disabled=true`. The hosts are `generic` with no role. Position in the
  set isn't reported by CDP (CLAUDE.md 5, testing row): Stage 9.
- **Not done here:** `focus()` and Tab landing on the checked radio (decision I), the arrows and
  their wrapping (F), and the RTL arrow check are Stage 5 (done there; `delegatesFocus` was then
  removed).
- **Checks:** `npm run typecheck`, ESLint, and Prettier clean; build and manifest regenerate; 36
  tests (semantics 19, validity 4, forms 4, axe 8 variants including user-invalid, smoke 1) pass in
  Chromium, Firefox, and WebKit.

## Stage 5 results (2026-11-30)

- **Native radios measured** (light DOM, Playwright, all three engines; `radio-keys-probe.mjs`):
  - Disabled radios are skipped by the arrows in all three.
  - Enter clicks the form's default button in all three (the radio stays unchecked); with no
    submit button nothing submits (a radio doesn't count as a field for implicit submission).
  - Right-to-left: Right is the previous radio and Left the next in Chromium and Firefox; WebKit
    doesn't flip them.
  - Shift + arrow moves in all three. Control, Alt, or Meta + arrow do nothing in Chromium and
    Firefox; WebKit moves with any of them.
  - Home and End do nothing. An arrow fires `click`, `input`, `change` on the newly checked radio
    (only `click` when it was already checked); WebKit fires nothing at the ends (no wrap).
- **`delegatesFocus` removed** (measured): with it, a click on the shadow legend or hint focused
  the first radio in Chromium and Firefox (a native fieldset focuses nothing), and it can't pick
  the checked radio. Instead:
  - `focus()` goes to the checked radio, else the first enabled one (decision I); a disabled
    checked radio isn't a target; with every radio disabled it does nothing. `blur()` blurs the
    focused radio.
  - A click aimed at the host itself (an external `<label for>`, `host.click()`) focuses that radio
    without checking it.
- **Arrows (decision F):** Minnow handles Down / Right (next) and Up / Left (previous) in every
  engine: the next enabled radio, wrapping, focused and then `click()`ed, so it is checked and
  fires `click`, `input`, `change` as a native arrow does; the key's default is cancelled. Left and
  Right follow the computed direction (Chromium and Firefox's rule, now in WebKit too). With one
  enabled radio they do nothing.
- **Modifiers:** Control, Alt, and Meta + arrow are left to the engine, so each engine matches its
  native radio (Chromium and Firefox: nothing; WebKit: its native move, which doesn't wrap).
  Screen reader commands use these modifiers. Shift + arrow moves, as native.
- **Space and Tab** stay native: one Tab stop, on the checked radio, else the first enabled one;
  with Safari's defaults radios aren't Tab stops (tests compare with a native radio).
- **Enter:** clicks the form's default button (counting `<minnow-button type="submit">`), decided
  after the event reaches every listener, so a page's `preventDefault()` wins; nothing without
  one. Not in APG's table: it matches native radios in all three engines (a shadow radio has no
  form owner). The group doesn't block implicit submission for other fields.
- **Shared code:** `whenKeyUnhandled()` and `clickDefaultButton()` moved out of `TextFieldMixin`
  into exports of `src/internal/text-field.ts`; Input and Spinbutton use them unchanged (their
  162 tests pass).
- **Focus rules:** the radios' DOM is reused by position, so a removed focused radio leaves focus
  on the radio now in its place; when the focused one was the last, focus moves to the new last
  radio. A radio disabled while focused is left as native (CLAUDE.md 3.5 exception).
- **Checks:** typecheck, ESLint, Prettier (the project's files) clean; 58 tests pass in Chromium,
  Firefox, and WebKit (keyboard 13, Enter 4, focus 5 added).

## Stage 6 results (2026-11-30)

- **Tokens:** every value is a `--minnow-radio-group-*` token falling back to the matching
  `--minnow-checkbox-*` token, then Checkbox's semantic fallback (decision J), each read once into
  a private `--_*` property on `:host`. Checkbox's `--minnow-checkbox-size` maps to
  `--minnow-radio-group-control-size` (a group's own "size" would be ambiguous).
  - New, as approved: `indicator-size` (falls back to half the circle) and `row-gap`
    (`--minnow-space-2`).
  - **Added beyond the approved list** (reviewer sign-off at Stage 10): `hint-fg`
    (`--minnow-color-text-subtle`) and `error-fg` (`--minnow-color-danger-icon`), Input's names
    and fallbacks, since Checkbox has no hint or error. The circle's corners use
    `--minnow-radius-full` directly, as the API says (no token: a radio is a circle).
- **Look:** the shadow fieldset is reset; the label, hint, radios, and error stack with `--_gap`.
  Each row (`part="radio"`) is a grid, the circle in a 24px column and the label beside it, the
  radio's hint under the label; rows are at least 24px tall (WCAG 2.5.8). The circle is the
  native input (`appearance: none`); checked fills it with `--_bg-checked` (Checkbox's checked
  box color) and shows the dot (`part="indicator"`, `--_indicator`, white by default) centred
  over it. `orientation="horizontal"` makes the radios a wrapping row.
- **States:** hover (devices that hover) darkens the edge, or the fill when checked; keyboard focus
  draws a ring around the whole row (`:has(:focus-visible)`, APG's example), the circle's own UA
  ring removed; a disabled radio and a disabled group take the disabled colors (and the group's
  label and hint); `cursor: not-allowed` on disabled rows. User-invalid shows only the error
  message (icon and text in `--_error-fg`).
- **Forced colors:** circles Canvas with a ButtonText edge, checked or not; the dot CanvasText
  (it opts out of the adjustment, which would paint its background Canvas); disabled GrayText;
  hover edge and focus ring Highlight; hint and error CanvasText. No `box-shadow` is used.
- **Motion:** the circle's fill and edge ease over `--minnow-motion-duration-short` (0s under
  reduced motion).
- **RTL, reflow:** logical properties only; the circle is at the inline start in both directions.
  At 320 CSS px (400% zoom) the horizontal group wraps and long labels wrap beside the circle
  (screenshot, Chromium). With a two-line label the circle centres on the row, as Checkbox's box
  does.
- **`hide-label`:** the legend is taken out of the flow, so it leaves no row; it still names the
  group (CDP: `radiogroup "Billing plan"`).
- **Screenshots** (light, dark, forced colors; Chromium, Firefox, WebKit; `shot-radio.mjs`): all
  states visible; the checked dot contrasts with the fill; the focus ring wraps the row.
- **Checks:** 16 style tests added (reset fieldset, circle size, shape, 3:1 edge and 24px rows;
  checked fill and centred dot with 3:1; token fallback order; hover; focus ring; disabled; layout;
  RTL; hints and error; hide-label; reduced motion and motion; `[hidden]`; forced colors 2); 74
  tests pass in Chromium, Firefox, and WebKit. In forced colors the Highlight focus ring is
  checked in screenshots, not in a test.

## Stage 7 results (2026-11-30)

- **Added:** properties (13: defaults; which attributes reflect, and `error` removing its
  attribute when empty; `label` and `hint` don't reflect, on the group and on a radio; a radio's
  properties set later update the group; a radio's `checked` is the default only until a radio is
  checked; duplicate values check the first; `labels` and `form`; `willValidate` and
  `reportValidity()`; a reset clears user-invalid; restore ignores non-string state; a user check
  makes a custom error show; `:state(disabled)`), events (6: a click's `input` composed, then
  `change` bubbling but not composed, from the host; `change` reaches the form; re-clicking the
  checked radio fires only `click`; none for code changes (`value`, a radio's `checked`, reset,
  restore); a page cancelling `click` keeps the radio unchecked with no `input` or `change`, from
  a click or an arrow; a disabled group fires nothing), and 6 more axe runs (required and valid,
  right-to-left, in a disabled fieldset, hint with error, markup in radios, a radio focused by the
  keyboard).
- **Axe, every state and variant** (14 runs): default checked; none checked with the label and
  hint slots; radio hints and a disabled radio; `label` attributes on radios; `hide-label` and
  horizontal; error; disabled group; user-invalid; required and valid; right-to-left; in a
  disabled fieldset; hint with error; markup in radios; keyboard focus.
- **Role/state table → tests:**
  - Group role: "a fieldset with the radiogroup role…" (plus CDP, Stage 4).
  - Group name: "the label attribute is the legend text…", "hide-label hides the label text…".
  - Radio role: "one native radio per minnow-radio…".
  - Checked: "none checked…", "the last radio marked checked…", "setting value checks…",
    "a click checks the radio…", the keyboard tests.
  - Radio name: "markup in a radio names it…", "a radio's hint … is not part of its name".
  - Disabled: "disabled: every radio and the fieldset…", "a disabled fieldset around the group…".
  - Required, invalid: "required: aria-required…", "required with none checked…", "the browser's
    message shows only once user-invalid…", "no role or aria attributes on the hosts; … not
    invalid before interaction".
  - Description: "the hint (attribute or slot) describes the group…", "a radio's hint describes
    that radio only…", "error shows at once, describes the group after the hint…".
  - Position in set: "one native radio per minnow-radio, in one shadow group" asserts the one
    shared `name` that groups them; CDP doesn't report it (CLAUDE.md 5): Stage 9.
- **Keyboard table → tests:** listed in the Keyboard section's Test column (Stage 5), plus the
  Enter block and "a page cancelling the click…" (arrow).
- **Checks:** 99 Radio Group tests pass in Chromium, Firefox, and WebKit; typecheck, ESLint, and
  Prettier clean. Full suite (31 files): 1512 in Chromium and WebKit, Firefox 1510 plus 2 skipped (the drag skips, CLAUDE.md 5), none failed.

## Stage 8 results (2026-11-30)

- **JSDoc:** both classes document every attribute, property, slot, event, part, and token
  (`@attr`, `@prop`, `@slot`, `@fires`, `@csspart`, `@cssprop`); the manifest lists
  `minnow-radio-group` (8 attributes, 2 events, 3 slots, 11 parts, 21 tokens) and `minnow-radio`
  (5 attributes, its default slot).
- **`radio-group.docs.md`:** usage (bundler import, the group and radio roles of `label` and
  `checked`), when to use a radio group rather than Select, Checkbox, or Switch, and 13 runnable
  examples: default; none checked with `required`; group and radio hints (with a disabled radio);
  markup in labels and the `label` attribute; horizontal; `hide-label`; disabled radio and group;
  `error`; in a form (submit, reset, output); `change`; right-to-left; tokens; parts. Then the
  keyboard table, the API (both elements, events, slots, parts, tokens), accessibility notes, form
  notes and known limits, and do / don't. Examples use the layout utilities (`mn-stack`,
  `mn-cluster`).
- **Wording held to what's measured:** the docs say the browser exposes the name, state, position,
  and required state for screen readers to announce; what they announce is Stage 9.
- **Site:** a Form controls entry after Switch in `site/src/data/components.mjs` (summary, keys,
  semantics, preview), removed from the planned list; a line-art illustration (three circles, the
  middle one checked); the home page now says "Twenty-three built, ten planned". The docs server
  was restarted, and the page renders with all 13 examples (14 groups) drawing their radios (no console
  errors from the page).
- **Changeset:** `.changeset/radio-group.md` (minor).
- **Checks:** `npm run docs:build` builds 35 pages (only the existing sitemap, i18n, and 404
  warnings); ESLint and Prettier clean for the project's files (the two `.impeccable/` files Prettier
  flags are not this change's).

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 can't start (CLAUDE.md section
7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` 1512 in Chromium and WebKit, Firefox 1510 and the two native drag tests
skipped (background tab); `npm run typecheck` clean; `npm run lint` clean for Minnow's files
(Prettier warns only about the two `.impeccable/` design-tool files); `npm run build` succeeds;
`npm run docs:manifest` gives the same file twice.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met (fixed) | APG Radio Group pattern and its roving-tabindex example. Four deviations from the build were added (Enter, Left / Right in WebKit's right-to-left, modified arrows, a radio's `value` default); the flagged risks' statuses were brought up to date, and two risks found in the build were added (`delegatesFocus`, showing each radio's content) |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Native radios in a shadow `<fieldset>` with a `<legend>` (section 3.3's native branch); `role="radiogroup"` on the fieldset only so `aria-required` and `aria-invalid` apply (a `group` takes neither); nothing on either host (tested). Chromium's tree via CDP matches                                                                          |
| Every APG key is implemented and tested                                             | Met         | Tab, Space, Down / Right, Up / Left, with real key events in three engines, wrapping, disabled radios, right-to-left, horizontal; Enter (native parity) and the modifier rule tested too                                                                                                                                                          |
| Focus is visible, never lost, and restored where required                           | Met         | A ring around the whole row; `focus()` and Tab land on the checked radio, else the first enabled one; a removed focused radio leaves focus on the one in its place, or the last; a radio disabled while focused follows native (3.5 exception, documented)                                                                                        |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 14 axe runs in three engines: checked, none checked, slots, hints, disabled radio and group, a disabled fieldset, `hide-label`, horizontal, right-to-left, error, user-invalid, required, markup, keyboard focus                                                                                                                                  |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `radio-group-example.html` are ready; every result cell is empty. Two questions ride on it: the group's hint on entering, and "2 of 3" through the shadow root                                                                                                                                                              |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 21 tokens (Checkbox fallbacks, then semantic); 11 parts documented; forced colors, reduced motion, RTL tested; reflow at 320 px seen in a screenshot                                                                                                                                                                                              |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Form value, required, validity, `error`, reset, restore, Enter tested; the plain-HTML test page and back / forward restore are checked in Stage 9                                                                                                                                                                                                 |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Both elements' public items in `custom-elements.json`; 13 examples cover default, none checked, hints, markup, horizontal, `hide-label`, disabled, error, a form, `change`, RTL, tokens, parts                                                                                                                                                    |
| No breaking change without a changelog entry                                        | Met         | New component; `.changeset/radio-group.md` (minor). Moving `whenKeyUnhandled()` and `clickDefaultButton()` out of `TextFieldMixin` changes no public API (Input's and Spinbutton's tests pass)                                                                                                                                                    |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a Radio Group row, and the legend and hint clicks with `delegatesFocus` in the All (delegated focus) row                                                                                                                                                                                          |

**Also open for the reviewer to accept:** `role="radiogroup"` on the shadow fieldset (Stage 4);
the `hint-fg` and `error-fg` tokens beyond the approved list (Stage 6); the four deviations added
above; the shared Enter helpers in `text-field.ts` (Stage 5). The element name `minnow-radio`
follows section 2 the way `minnow-tab` does for `minnow-tabs` (decision A).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`).
2. `radio-group-example.html` in the repository root was generated on 2026-11-30 from the 13
   examples in `radio-group.docs.md`, in order, and loads the utility stylesheets the examples use.
   Each example has an `<h2>` label under the page's `<h1>`; a "Start here" field at the top and an
   "End here" field at the bottom give Tab fixed points. If the docs examples change, regenerate it
   the same way. The build agent couldn't serve this page (local servers are blocked for it), so
   open it once and check that the radios render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/radio-group-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (the scenarios start from the examples' defaults).

### How to read "Expected"

The radios are native, so the radio role, checked state, and position come from the browser; these
results settle whether that survives the shadow root. Record exactly what is spoken. A row passes
when the group's name (on entering it), the radio's name, its role, its checked state, and its
position ("2 of 3") are conveyed, and each change is spoken. Wording varies: "radio button",
"radio", "selected", "checked", "1 of 3", "item 1 of 3". Extra or wrong includes:

- no group name on entering the group, or the group name repeated on every arrow key
- a radio's hint read as part of its name (it should come after it, as a description)
- no position, or a position counting radios outside the group
- a disabled radio reachable with the arrow keys
- "invalid" before anyone has tried to submit (outside the "error" example)

Open questions this pass settles (Flagged risks): whether the group's hint, a description on the
fieldset, is read on entering the group; whether the position in the set is read through the
shadow root.

### Scenarios (same for every pairing)

| #   | Element (example)                                             | Must convey                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                              | "Size", radio group (or grouping); "Medium", radio button, checked, 2 of 3                                                                                                                                                      |
| S2  | "default": Down Arrow twice                                   | "Large", checked, 3 of 3; then "Small", checked, 1 of 3 (it wraps); the group's name not repeated                                                                                                                               |
| S3  | "default": Up Arrow, then Left Arrow                          | "Large", checked (wraps back); then "Medium", checked                                                                                                                                                                           |
| S4  | "none-checked": Tab in; Space                                 | "How should we contact you?", group, required (if read); "Email", radio button, not checked, 1 of 3; then "checked"                                                                                                             |
| S5  | "hints": Tab in; Down Arrow twice                             | "Delivery", with "Orders placed before 2 pm ship today." (on entering, if read); "Standard", checked, 1 of 3, then "3 to 5 working days. Free."; "Express" with its hint; then "Standard" again (the disabled radio is skipped) |
| S6  | "hints": reading mode through the group                       | "Collect in store", radio button, unavailable / dimmed, with "Back next week."                                                                                                                                                  |
| S7  | "markup": Tab in; Up Arrow                                    | "Billing plan" as the group; "Monthly", checked, 2 of 2; then "Annual, two months free" as one name, checked, 1 of 2                                                                                                            |
| S8  | "hide-label": Tab in                                          | "Sort results" as the group's name (not shown on screen); "Relevance", checked, 1 of 3                                                                                                                                          |
| S9  | "disabled": Tab to "Seat"; Down Arrow; reading mode to "Meal" | "Aisle", checked; Down: "Middle", checked ("Window" skipped); "Meal" and its radios unavailable / dimmed, and Tab skips them                                                                                                    |
| S10 | "error": Tab in                                               | "Room", group, invalid (if read), "That room was just booked. Pick another."; "Single", not checked, 1 of 2                                                                                                                     |
| S11 | "form": submit with no size; then Medium and Enter            | The browser's message (such as "Please select one of these options"), focus on "Small", the group invalid; then Enter on Medium submits and "size=m" shows (not announced)                                                      |
| S12 | "change-event": Tab in; Down Arrow                            | "Dark", checked, 2 of 3 (the line below changes on screen; it isn't announced)                                                                                                                                                  |
| S13 | "rtl": Tab in; Left Arrow                                     | "المقاس" (Arabic voice if installed); "متوسط", checked, 2 of 3; Left: "كبير", checked, 3 of 3                                                                                                                                   |
| S14 | Tab from "Start here" to "End here"                           | Each enabled group once, on its checked radio (or its first); the "form" buttons too; "Meal" never                                                                                                                              |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves into each group (NVDA should switch to focus mode on a radio); in browse mode, `H` moves to each example's heading. If an arrow key in browse mode moves the reading cursor instead of checking a radio, press `NVDA+Space` for focus mode and repeat, and note it.

| #   | Steps                                                                                                  | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the group                                                                 |                     |        |
| S2  | `Down Arrow` twice                                                                                     |                     |        |
| S3  | `Up Arrow`, then `Left Arrow`                                                                          |                     |        |
| S4  | `Tab` to "How should we contact you?"; `Space`                                                         |                     |        |
| S5  | `Tab` to "Delivery"; `Down Arrow` twice                                                                |                     |        |
| S6  | Browse mode: `H` to "Example: hints"; `Down Arrow` through it                                          |                     |        |
| S7  | `Tab` to "Billing plan"; `Up Arrow`                                                                    |                     |        |
| S8  | `Tab` to "Sort results"                                                                                |                     |        |
| S9  | `Tab` to "Seat"; `Down Arrow`; then browse mode through "Meal"                                         |                     |        |
| S10 | `Tab` to "Room"                                                                                        |                     |        |
| S11 | `Tab` to "Order", `Enter` with no size; then `Shift+Tab` to the group, `Down Arrow` to Medium, `Enter` |                     |        |
| S12 | `Tab` to "Theme"; `Down Arrow`                                                                         |                     |        |
| S13 | `Tab` to the Arabic group; `Left Arrow`                                                                |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end                                                |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to highlight each item on a webpage" (CLAUDE.md section 5, Button row), or radios aren't Tab stops. `VO` = `Control+Option`. Note whether VoiceOver reads the group as "radio group" or "group", and whether it reads the position.

| #   | Steps                                                                                                    | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the group                                                                   |                     |        |
| S2  | `Down Arrow` twice                                                                                       |                     |        |
| S3  | `Up Arrow`, then `Left Arrow`                                                                            |                     |        |
| S4  | `Tab` to "How should we contact you?"; `Space`                                                           |                     |        |
| S5  | `Tab` to "Delivery"; `Down Arrow` twice                                                                  |                     |        |
| S6  | `VO+Right Arrow` through "Example: hints"                                                                |                     |        |
| S7  | `Tab` to "Billing plan"; `Up Arrow`                                                                      |                     |        |
| S8  | `Tab` to "Sort results"                                                                                  |                     |        |
| S9  | `Tab` to "Seat"; `Down Arrow`; then `VO+Right Arrow` through "Meal"                                      |                     |        |
| S10 | `Tab` to "Room"                                                                                          |                     |        |
| S11 | `Tab` to "Order", `Return` with no size; then `Shift+Tab` to the group, `Down Arrow` to Medium, `Return` |                     |        |
| S12 | `Tab` to "Theme"; `Down Arrow`                                                                           |                     |        |
| S13 | `Tab` to the Arabic group; `Left Arrow`                                                                  |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end                                                  |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate (it checks the radio). Note whether the group name is read when entering a group. Keys are "n/a"; S3 and S14 are "n/a".

| #   | Steps                                                               | Actual announcement | Result |
| --- | ------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Size" group's radios                                  |                     |        |
| S2  | Double-tap "Large"; swipe to "Small" and double-tap                 |                     |        |
| S3  | n/a (keys)                                                          |                     |        |
| S4  | Swipe to "Email"; double-tap                                        |                     |        |
| S5  | Swipe through "Delivery"; double-tap "Express"                      |                     |        |
| S6  | Swipe to "Collect in store"; double-tap (nothing should change)     |                     |        |
| S7  | Swipe through "Billing plan"                                        |                     |        |
| S8  | Swipe to the "Sort results" radios                                  |                     |        |
| S9  | Swipe through "Seat" and "Meal"                                     |                     |        |
| S10 | Swipe through "Room"                                                |                     |        |
| S11 | Double-tap "Order" with no size; then double-tap Medium and "Order" |                     |        |
| S12 | Double-tap "Dark"                                                   |                     |        |
| S13 | Swipe through the Arabic group                                      |                     |        |
| S14 | n/a on touch (record "n/a")                                         |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                              | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Circles with labels in a column (a row in "horizontal"); the checked circle filled, with a white dot; hints under labels; light and dark themes                           |        |      |         |                |              |
| Pointer            | A click on a circle, its label, or its hint checks it; a click on the group's label or hint does nothing and moves no focus; hover darkens the edge (or the fill)         |        |      |         |                |              |
| Keys               | The arrows check the next / previous radio and wrap at the ends (Safari too); disabled radios skipped; in "rtl", Left goes to the next radio; Space checks                |        |      |         |                |              |
| Tab                | One stop per group, on the checked radio or the first enabled one (Safari: with "Press Tab to highlight each item" on)                                                    |        |      |         |                |              |
| Focus ring         | A ring around the whole row (circle and label) for keyboard focus; none after a mouse click                                                                               |        |      |         |                |              |
| Forms              | "form": submit with none checked shows the browser's message at the group and the error under it; Enter on a radio submits; Reset goes back to none checked               |        |      |         |                |              |
| Back / forward     | "form": check Large, follow any link away, then Back: Large is still checked (the form restore callback)                                                                  |        |      |         |                |              |
| Touch              | iOS: tapping a label checks its radio; rows are easy to hit. Others: "n/a"                                                                                                |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Circles with an edge, the checked dot visible, disabled radios dimmed, the focus ring visible. Others: "n/a" |        |      |         |                |              |
| RTL                | The Arabic example: circles to the right of their labels                                                                                                                  |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: labels wrap beside their circles, the "horizontal" row wraps, no sideways scroll on the page                |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Names.** **`<minnow-radio-group>` and `<minnow-radio>`**: the radio is a child of the group
  (as `minnow-tab` is of `minnow-tabs`).
- **B. Shape.** **Native radios rendered in the group's shadow root, with each `<minnow-radio>`'s
  content slotted into its label**: native role, checked state, grouping, position in the set,
  Space, and form validity; touch screen readers handle them as radios. Alternative: host-role
  radios through `ElementInternals` with a roving `tabindex` (every key and the position in the set
  in script, but each `<minnow-radio>` is a real element authors can lay out anywhere, such as radio
  cards).
- **C. Checked state.** **The group's `value` is the live state; `checked` on a radio marks the
  default** (as `selected` on Select's options and `defaultChecked` on native radios).
- **D. Layout.** **`orientation="vertical"` (a column) or `horizontal` (a wrapping row)**; the arrows
  work the same in both, as native radios do.
- **E. Labels, hints, errors.** **The group: `label` / `label` slot, `hide-label`, `hint` / `hint`
  slot, `error`, as Input. Each radio: its content (or `label`) and an optional `hint`.**
- **F. Keys.** **Minnow handles the arrows in every engine**: the next or previous enabled radio,
  checked, wrapping (WebKit's native radios don't wrap), skipping disabled ones; Space and Tab stay
  native. Alternative: only fix WebKit's wrap at the ends.
- **G. Events.** **Native-shaped `input` and `change` on the group**, as Checkbox and Select.
- **H. Toolbar keys.** **Later, with Toolbar (backlog 25)**, which will set a mode on the group.
- **I. Focus target.** **`focus()` and Tab go to the checked radio, else the first enabled one.**
- **J. Tokens.** **Fall back to Checkbox's tokens, then the semantic ones**, so one theme covers
  both. Alternative: semantic fallbacks only.
