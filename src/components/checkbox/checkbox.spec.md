# `minnow-checkbox` specification

**Status:** Stages 3–8 done (2026-11-12). Stage 9 script written; manual results pending (human
tester). Stage 10: checklist run, reviewer approval pending
**Approval:** Kelsey Jackson, 2026-11-12 (spec approved with reviewer decisions A–F as proposed;
G followed the Button H1 decision, settled 2026-11-12: match the native control)

## APG pattern link

- Pattern: [Checkbox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/) (fetched 2026-11-12)
- Examples read:
  - [Checkbox (Two-State)](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/examples/checkbox/):
    four `div role="checkbox"` elements with `tabindex="0"` and `aria-checked`, named by their
    text content, in a `div role="group"` labelled by an `h3` via `aria-labelledby`, inside a
    `ul`/`li` list. Keyboard: Tab moves focus to the checkbox; Space toggles it. Visual notes:
    the hover target covers box and label; the focus style uses a border instead of
    transparency; the box is drawn with `currentcolor` strokes so it follows high-contrast
    colours (`forced-color-adjust: auto` on the SVG).
  - [Checkbox (Mixed-State)](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/examples/checkbox-mixed/):
    a `div role="checkbox"` with `aria-checked="mixed"` and `aria-controls` (IDREFS) that
    reflects and controls a set of native `<input type="checkbox">` in a `<fieldset>` with a
    `<legend>`. Space cycles unchecked → mixed → checked; "mixed" restores the last mixed
    combination of the group (or the page-load combination).
  - Both examples say they are not production code and cite "No ARIA is better than Bad ARIA".
    Minnow uses the native element instead of rebuilding it (see Semantics placement decision).
- Product requirements: none provided. One visual style; no size variants.
- Native element: `<input type="checkbox">`.
- What the native element already does (HTML spec, [Checkbox state](<https://html.spec.whatwg.org/multipage/input.html#checkbox-state-(type=checkbox)>);
  [HTML-AAM](https://w3c.github.io/html-aam/), both fetched 2026-11-12):
  - Role `checkbox`. `aria-checked` is `"mixed"` when the `indeterminate` IDL attribute is true,
    otherwise `"true"` / `"false"` from checkedness (HTML-AAM).
  - Name from a wrapping or `for`-linked `<label>`, `aria-label`, or `aria-labelledby`.
  - Focusable, in the tab order; Space toggles. Clicking a wrapping `<label>` toggles it.
  - Activation (legacy-pre-activation): flips checkedness and sets `indeterminate` to `false`;
    restores both if the `click` is cancelled. Then fires `input` (**bubbles, composed**) and
    `change` (**bubbles, not composed**).
  - `indeterminate` is an IDL property only; it has no content attribute.
  - The `checked` content attribute is the _default_ checkedness (`defaultChecked`); the
    `checked` property is the live state and does not reflect. After the first user or script
    change (dirty checkedness flag), the attribute no longer changes the live state.
  - Form: submits `name=value` only when checked; `value` defaults to `"on"`; `required` makes
    an unchecked box "suffering from being missing" (`valueMissing`). Form reset restores
    checkedness from the `checked` attribute (indeterminate is not reset).
  - `disabled` and `<fieldset disabled>` remove it from the tab order and block activation.
  - Forced-colors mode applies system colours because the semantics are native.
- Where browsers diverge or shadow DOM changes native behaviour (all **verify** in Stage 4–7 tests):
  - Inside a shadow root the native input has no form owner, so its `name`, `value`,
    `required`, and validity do not reach the page's form (CLAUDE.md section 5, Checkbox row).
  - `change` is not composed, so it never leaves the shadow root; `input` and `click` do.
  - An external `<label for>` targeting the host: browsers dispatch the label's activation
    `click` on the host, which does not reach the inner input, so nothing toggles unless the
    host forwards it.
  - Enter in a focused native checkbox may trigger implicit form submission in some engines;
    inside a shadow root there is no form, so it will not.
  - Clicking the box or label focuses the checkbox in Chromium and Firefox; Safari (default
    settings) may not focus checkboxes on click and may leave them out of the Tab order, as
    with buttons (Button spec, Focus rules).
  - Focus when a focused checkbox becomes disabled (Button measured a drop to `<body>` in all
    three engines for the custom element).
  - Whether `appearance: none` on the inner input keeps forced-colors system colours on its
    border and background in every engine.

## Deviations

| Deviation                                                                                                                                    | Reason                                                                                                                                                                                                                                                                                                                                                                               | Source / evidence                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Space on an indeterminate checkbox goes to checked (or unchecked) and clears `indeterminate`; it does not cycle unchecked → mixed → checked. | Native `<input type="checkbox">` behaviour (CLAUDE.md 3.2). The cycle in the APG mixed example belongs to the group controller that owns the children and remembers their last mixed combination; the checkbox alone cannot know it. Authors who need the cycle set `indeterminate` from their own group logic. A group controller is out of scope (not in the CLAUDE.md 9 backlog). | APG About section ("in some implementations, the system may remember..."); Mixed-State example keyboard table; HTML spec legacy-pre-activation behaviour. |
| No `aria-controls` from a mixed checkbox to the boxes it controls.                                                                           | Not in the pattern's required roles/states; it is only in the Mixed-State example. An author's `aria-controls` IDREF on the host cannot reach the inner input (CLAUDE.md 5, All row). Could be added later through the shared relation controller (element reflection, shadow → light DOM, in scope).                                                                                | APG Mixed-State example, Role/Property table. docs/shadow-dom-a11y.md section 4.                                                                          |
| Description (`aria-describedby`) has no public API in this version.                                                                          | Same as Button decision 4: an author's IDREF on the host cannot reach the inner input. The fix is the shared description controller planned for Tooltip (backlog #8). **Reviewer decision C** offers an alternative.                                                                                                                                                                 | APG roles section: "the checkbox ... has the property aria-describedby set to the ID of the element containing the description."                          |
| Grouping (`role="group"` + `aria-labelledby`) is not provided by `minnow-checkbox`.                                                          | A group is the author's container, not the checkbox. Native `<fieldset>` + `<legend>` gives the group role and name (CLAUDE.md 3.2), and the host is form-associated so `<fieldset disabled>` works. The docs page will show it.                                                                                                                                                     | APG roles section ("If a set of checkboxes is presented as a logical group..."); Mixed-State example uses `<fieldset>`/`<legend>`.                        |

## Roles, states, and properties

| Item            | Value(s)                                   | Set on                                                     | Driven by (property / condition)                                                                           | APG requirement                                                             |
| --------------- | ------------------------------------------ | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Role            | `checkbox`                                 | Shadow `<input type="checkbox" part="control">` (implicit) | Always                                                                                                     | Role `checkbox`                                                             |
| Accessible name | Text                                       | Shadow `<input>`                                           | Default-slot content inside the shadow `<label part="base">`; `label` → `aria-label` on the input when set | Visible text content, `aria-labelledby` to a visible label, or `aria-label` |
| Checked         | `aria-checked` `true` / `false` (implicit) | Shadow `<input>` (`.checked`)                              | `checked` property                                                                                         | `aria-checked="true"` when checked, `"false"` when not                      |
| Mixed           | `aria-checked="mixed"` (implicit)          | Shadow `<input>` (`.indeterminate`)                        | `indeterminate` property (takes precedence over `checked`, HTML-AAM)                                       | `aria-checked="mixed"` when partially checked                               |
| Disabled        | native `disabled`                          | Shadow `<input>`                                           | `disabled` property, or `<fieldset disabled>` (via `formDisabledCallback` + `isDisabledByFieldset`)        | Not in the pattern; native behaviour                                        |
| Required        | native `required`                          | Shadow `<input>` (exposed state), validity on the host     | `required` property                                                                                        | Not in the pattern; native behaviour                                        |
| Invalid         | none by default                            | Host validity via `internals.setValidity`                  | `required` and unchecked, or `setCustomValidity()`                                                         | Not in the pattern                                                          |
| Group           | `group` + name                             | Author's `<fieldset>` + `<legend>`                         | Author markup (see Deviations)                                                                             | `role="group"` with `aria-labelledby` for a labelled set                    |
| Description     | none                                       | n/a                                                        | Deferred (see Deviations, decision C)                                                                      | `aria-describedby` when descriptive text exists                             |
| Host semantics  | none (generic)                             | Host                                                       | Never: no `role` or `aria-*` on the host (CLAUDE.md 3.3)                                                   | n/a                                                                         |

## Keyboard

| Key   | Action                                                                                                    | Provided natively?                                                              | Test                                                                                                                                                                          |
| ----- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Space | Toggles `checked`; clears `indeterminate`; fires `input` and `change` on the host; updates the form value | Toggle and `input`: yes. Host `change`, form value, and host state sync: Minnow | Real Space press on the focused checkbox in all three engines: unchecked → checked, checked → unchecked, indeterminate → cleared; page does not scroll; disabled does nothing |
| Tab   | Moves focus to the checkbox (one tab stop); Shift+Tab moves away                                          | Yes (`delegatesFocus`)                                                          | Tab order matches a native checkbox in the same engine (parity test, as for Button)                                                                                           |

Only Space comes from the pattern's Keyboard Interaction section; Tab is from the Two-State
example's table. Enter has no action (CLAUDE.md 3.4: no extra keys). A test asserts Enter does
not toggle.

## Focus rules

- Focusable element: the shadow `<input>`. The host uses `delegatesFocus: true`, so
  `host.focus()` focuses the input. The host has no `tabindex`.
- Pointer and label focus: clicking the box or the label text, or activating an external
  `<label for>` that targets the host, focuses the input exactly when the same action would
  focus a native checkbox in that engine (parity tests, as for Button).
- On activation: focus stays on the checkbox.
- Disabled: leaves the tab order (native). If it is focused when it becomes disabled, focus
  drops to `<body>`, exactly as for a native checkbox in Chromium, Firefox, and WebKit (measured
  2026-11-12, Stage 10). Decision G: settled 2026-11-12: match the native control (Switch decision G; CLAUDE.md 3.5 exception); the docs page
  tells authors to move focus first.
- Removal: the owner chooses the target; the checkbox has no documented target of its own.
- Indicator: `:focus-visible` on `[part='control']`, drawn with `outline` using the focus ring
  tokens, at least 3:1 against the surface. `outline` survives forced-colors mode.

## Flagged risks

| Source (section 5 row or "new")                                         | Difficulty                                                                                                                                                                                                                                                          | Mitigation                                                                                                                                                                                                                                                                                                                                                                    | Status                                                                             |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| All                                                                     | IDREFs cannot cross shadow boundaries: an author's `aria-labelledby` / `aria-describedby` / `aria-controls` on the host cannot reach the inner input                                                                                                                | Name: default-slot text in the shadow `<label>` (same tree as the input), plus the `label` string prop. Description: deferred to the shared controller (decision C). `aria-controls`: not supported (Deviations)                                                                                                                                                              | Name: designed. Description: decision C                                            |
| Checkbox                                                                | Label association: an external `<label for>` focuses/activates the host but does not name the inner input until Reference Target ships                                                                                                                              | Primary name is slotted text inside the shadow `<label>`. Docs: "put the label text in the default slot; use `label` when there is no visible text". Record what each screen reader announces for an external `<label for>`. Reference Target status: **verify**; not depended on                                                                                             | Designed; screen reader results in Stage 9                                         |
| Checkbox                                                                | Form participation: the inner input has no form owner                                                                                                                                                                                                               | Host `static formAssociated = true`; `internals.setFormValue(checked ? value : null, state)`; validity mirrored from the inner input with `internals.setValidity(input.validity, input.validationMessage, input)`; all three form callbacks (see Form behavior). Builds the shared `FormAssociated` mixin in `src/internal/` (backlog: Checkbox "establishes the form mixin") | Designed                                                                           |
| Checkbox                                                                | Host `aria-label` is not forwarded and may be flagged by axe on a role-less host (docs/shadow-dom-a11y.md)                                                                                                                                                          | `label` prop → `aria-label` on the inner input; docs point to `label`. Stage 7 axe test with a host `aria-label`: measured 2026-11-12, axe reports `label` (inner input unnamed) in all three engines; asserted in a test                                                                                                                                                     | Designed                                                                           |
| New                                                                     | `change` is not composed (HTML spec), so the inner input's `change` never reaches page listeners; `input` does                                                                                                                                                      | Host dispatches its own `change` after each user toggle (**decision B**)                                                                                                                                                                                                                                                                                                      | Decision B                                                                         |
| New                                                                     | External `<label for>` and `host.click()` dispatch `click` on the host, which does not reach the inner input, so the checkbox does not toggle (Button audit M4 is the same gap)                                                                                     | Host `click` listener: when the event's original target is the host itself (`composedPath()[0] === this`), not disabled, call `input.click()`; the forwarded click toggles natively (**decision D**)                                                                                                                                                                          | Done (decision D); label activation tested in all three engines                    |
| New (found in Stage 5 review)                                           | For an external `<label for>` or `host.click()`, capture-phase listeners on ancestors (e.g. `document`) also see the original click aimed at the host, before Minnow stops it and forwards it to the input. Host listeners and bubble-phase listeners see one click | Cannot be intercepted before ancestor capture listeners. Document in the docs page; asserted in a Stage 5 test                                                                                                                                                                                                                                                                | Known limitation                                                                   |
| New                                                                     | Clicking the label text inside the shadow `<label>` may deliver two `click` events to host listeners (the label's own click, then the input's synthetic click); a native checkbox's listener sees one                                                               | Stage 7 test counts host `click` events for clicks on the box and on the label text in all three engines. Measured in Stage 5: two arrive in all three engines without a fix. The shadow `<label>` stops its own click, so host listeners see one; tested                                                                                                                     | Done (mitigated and tested)                                                        |
| New                                                                     | Enter-key implicit submission may be lost (no form owner)                                                                                                                                                                                                           | None: APG gives Enter no action. Measured 2026-11-12: Enter on a native checkbox submits its form in Firefox only; Minnow submits in no engine. Noted in the docs page                                                                                                                                                                                                        | Documented (differs from native in Firefox)                                        |
| All form-associated (section 5, added 2026-11-12)                       | Lit renders before reflecting `disabled`, so a `formDisabledCallback` fired by that reflection is dropped                                                                                                                                                           | Reuse `src/internal/fieldset-disabled.ts`: compute fieldset-disabled in `willUpdate()`, call `requestUpdate()` from `formDisabledCallback()`                                                                                                                                                                                                                                  | Designed (shared code exists)                                                      |
| Button audit H1                                                         | Focus lost when a focused control becomes disabled (CLAUDE.md 3.5)                                                                                                                                                                                                  | Follows the Button decision (decision G)                                                                                                                                                                                                                                                                                                                                      | Settled (CLAUDE.md 3.5 exception, 2026-11-12); matches native in all three engines |
| New                                                                     | `appearance: none` on the input: forced-colors system colours and the checkmark must stay visible                                                                                                                                                                   | Indicator SVG uses `currentColor` strokes with `forced-color-adjust: auto` (APG example note); forced-colors tokens set below. Emulated forced colors pass in all three engines (Stage 6 tests); real Windows contrast themes: Stage 9 manual                                                                                                                                 | Emulation passes; manual check pending                                             |
| Switch, Tabs, Accordion, Dialog, Tooltip, Menu Button, Combobox, Button | n/a                                                                                                                                                                                                                                                                 | Not this pattern. Switch will reuse the form mixin built here                                                                                                                                                                                                                                                                                                                 | n/a                                                                                |

Items marked "New" were added to CLAUDE.md section 5 on 2026-11-12 (Stage 10, diff approved by
Kelsey Jackson). Focus loss on disable (Button audit H1) is covered by the CLAUDE.md 3.5
exception added 2026-11-12, not by a section 5 row.

## Semantics placement decision

- Branch: **A, native element in the shadow root.** `minnow-checkbox` renders
  `<input type="checkbox" part="control">` inside a shadow `<label part="base">` that also
  wraps the default slot.
- Why: HTML has a native checkbox that provides the role, `aria-checked` including `mixed`,
  focus, Space, the disabled state, the required state, and forced-colors system colours
  (CLAUDE.md 3.2, 3.3). This is the CLAUDE.md section 5 Checkbox row and the Branch A note in
  docs/shadow-dom-a11y.md section 2. Branch B would rebuild all of that with ARIA and would
  lose native forced-colors handling.
- Accessible name source(s), in order of precedence:
  1. `label` property → `aria-label` on the shadow input (replaces the content name, as
     `aria-label` does natively; for checkboxes with no visible text).
  2. Default-slot content, which is inside the shadow `<label>` and so names the input (same
     tree).
  - An external `<label for="host-id">` activates and focuses but does not name (section 5).
  - An author's `aria-label` / `aria-labelledby` on the host is not forwarded.
- Cross-tree relationships:
  - Name: none (shadow `<label>` wraps the input; `aria-label` is on the input).
  - Description: shadow input → light-DOM element via `ariaDescribedByElements` (shadow →
    ancestor tree, in scope). Deferred (decision C).
  - Form: host → owning `<form>` via `ElementInternals.form`; host `form` attribute handled by
    the platform for form-associated elements (tested for Button).
  - Validation anchor: `setValidity(..., input)` anchors to the shadow input, a
    shadow-including descendant of the host (allowed).

## API

### Properties and attributes

| Property            | Attribute        | Type                      | Default     | Reflects | Native equivalent                | Description                                                                                                                                                                                       |
| ------------------- | ---------------- | ------------------------- | ----------- | -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `checked`           | none             | `boolean`                 | `false`     | n/a      | `input.checked`                  | Live checked state. Starts from `defaultChecked`. Setting it marks the state dirty, so later `checked` attribute changes no longer apply (native). Styled via `:state(checked)` (**decision A**). |
| `defaultChecked`    | `checked`        | `boolean`                 | `false`     | Yes      | `input.defaultChecked`           | Initial checked state, restored on form reset. The `checked` attribute sets this, as natively (**decision A**).                                                                                   |
| `indeterminate`     | `indeterminate`  | `boolean`                 | `false`     | No       | `input.indeterminate` (IDL only) | Shows the mixed state (`aria-checked="mixed"`). Cleared when the user toggles. Not submitted and not reset. Attribute added for plain-HTML use (CLAUDE.md 6: primitives get an attribute).        |
| `disabled`          | `disabled`       | `boolean`                 | `false`     | Yes      | `input.disabled`                 | Disables the checkbox: removes it from the tab order, blocks activation, excludes it from the form data and from validation.                                                                      |
| `required`          | `required`       | `boolean`                 | `false`     | Yes      | `input.required`                 | The checkbox must be checked for the form to submit (`valueMissing`).                                                                                                                             |
| `name`              | `name`           | `string`                  | `''`        | Yes      | `input.name`                     | Form field name.                                                                                                                                                                                  |
| `value`             | `value`          | `string`                  | `'on'`      | Yes      | `input.value` (mode default/on)  | Value submitted with `name` when checked.                                                                                                                                                         |
| `label`             | `label`          | `string \| undefined`     | `undefined` | No       | none (maps to `aria-label`)      | Accessible name when there is no visible label text. Same as Button's `label`.                                                                                                                    |
| `form`              | none (read-only) | `HTMLFormElement \| null` | n/a         | n/a      | `input.form`                     | Owning form, from `ElementInternals.form`.                                                                                                                                                        |
| `labels`            | none (read-only) | `NodeList`                | n/a         | n/a      | `input.labels`                   | `<label>` elements associated with the host, from `ElementInternals.labels`.                                                                                                                      |
| `validity`          | none (read-only) | `ValidityState`           | n/a         | n/a      | `input.validity`                 | From `ElementInternals.validity` (**decision E**).                                                                                                                                                |
| `validationMessage` | none (read-only) | `string`                  | n/a         | n/a      | `input.validationMessage`        | From `ElementInternals` (**decision E**).                                                                                                                                                         |
| `willValidate`      | none (read-only) | `boolean`                 | n/a         | n/a      | `input.willValidate`             | From `ElementInternals` (**decision E**).                                                                                                                                                         |

Methods (**decision E**): `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`,
mirroring native and delegating to `ElementInternals` (custom message applied to the inner
input, then mirrored). `click()` is not overridden; decision D covers it through the host
`click` listener, so `host.click()` toggles like `input.click()`.

Not included: `autofocus` handling, `switch` attribute (Switch is its own component),
`popover*`/`form*` attributes (not applicable to checkboxes).

### Events

| Event                                 | Detail type    | Cancelable | Fired when                                                                                                                                                                       |
| ------------------------------------- | -------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `click` (native)                      | n/a            | Yes        | Passes through from the inner input (composed). Cancelling it reverts the toggle, natively. Not dispatched while disabled. One per activation (see Flagged risks, **verify**).   |
| `input` (native)                      | n/a            | No         | Passes through from the inner input (composed, retargeted to the host) after a user toggle. Host `checked` / `indeterminate` are already updated when it reaches host listeners. |
| `change`                              | none (`Event`) | No         | **Decision B.** Dispatched on the host by Minnow after each user toggle, after `input`, as `new Event('change', { bubbles: true })` (not composed), matching the native event.   |
| `focus` / `blur` / `keydown` (native) | n/a            | n/a        | Pass through; not re-emitted.                                                                                                                                                    |
| `invalid` (native)                    | n/a            | Yes        | Fired on the host by the platform when validation fails (`checkValidity()`, `reportValidity()`, form submission).                                                                |

No event for programmatic changes to `checked` or `indeterminate` (CLAUDE.md 6; also native).

### Slots

| Slot            | Purpose      | Notes                                                                                                                                              |
| --------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| (default)       | Label text   | Inside the shadow `<label>`, so it names the input and clicking it toggles. Keep interactive content (links) out of it; document in the docs page. |
| `start` / `end` | Not provided | The box is the leading element and the label is the content; adornments can go in the default slot. Can be added later without a breaking change.  |

### Parts

| Part        | Element                                              | Description                                                                                 |
| ----------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `base`      | `<label>`                                            | Root; wraps the box and label text; the pointer target (at least 24×24 CSS px).             |
| `control`   | `<input type="checkbox">` with `appearance: none`    | The native checkbox, drawn as the box. Carries the focus outline. (**decision F**)          |
| `indicator` | `<span aria-hidden="true">` containing an inline SVG | Checkmark or dash, layered over the box with `pointer-events: none`. Hidden when unchecked. |
| `label`     | `<span>` wrapping the default slot                   | Label text container.                                                                       |

### Tokens

| Component token                           | Semantic fallback                                            | Used for                                                                                                                            |
| ----------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `--minnow-checkbox-size`                  | `--minnow-control-size` (**new semantic token, decision F**) | Box inline and block size                                                                                                           |
| `--minnow-checkbox-radius`                | `--minnow-radius-box`                                        | Box corner radius                                                                                                                   |
| `--minnow-checkbox-border-width`          | `--minnow-border-width`                                      | Box border width                                                                                                                    |
| `--minnow-checkbox-border-color`          | `--minnow-color-border`                                      | Box border, unchecked (non-text contrast 3:1, WCAG 1.4.11)                                                                          |
| `--minnow-checkbox-border-color-hover`    | `--minnow-color-action-bg`                                   | Box border when unchecked, on hover (added 2026-11-12 on review; the APG example shows hover feedback). Forced colors: `ButtonText` |
| `--minnow-checkbox-bg`                    | `--minnow-color-surface`                                     | Box background, unchecked                                                                                                           |
| `--minnow-checkbox-bg-checked`            | `--minnow-color-action-bg`                                   | Box background when checked or indeterminate (border uses the same colour)                                                          |
| `--minnow-checkbox-bg-checked-hover`      | `--minnow-color-action-bg-hover`                             | Box background when checked or indeterminate, on hover                                                                              |
| `--minnow-checkbox-indicator-color`       | `--minnow-color-action-fg`                                   | Checkmark and dash                                                                                                                  |
| `--minnow-checkbox-fg`                    | `--minnow-color-text`                                        | Label text                                                                                                                          |
| `--minnow-checkbox-border-color-disabled` | `--minnow-color-disabled-fg`                                 | Box border when disabled                                                                                                            |
| `--minnow-checkbox-bg-disabled`           | `--minnow-color-disabled-bg`                                 | Box background when disabled (checked or not)                                                                                       |
| `--minnow-checkbox-fg-disabled`           | `--minnow-color-disabled-fg`                                 | Label text and indicator when disabled                                                                                              |
| `--minnow-checkbox-gap`                   | `--minnow-space-2`                                           | Space between box and label                                                                                                         |
| `--minnow-checkbox-min-size`              | `--minnow-target-size-min`                                   | Minimum block and inline size of `base`, the 24×24 CSS px target (CLAUDE.md 3.6)                                                    |
| `--minnow-checkbox-focus-ring-color`      | `--minnow-focus-ring-color`                                  | Focus outline colour                                                                                                                |
| `--minnow-checkbox-focus-ring-width`      | `--minnow-focus-ring-width`                                  | Focus outline width                                                                                                                 |
| `--minnow-checkbox-focus-ring-offset`     | `--minnow-focus-ring-offset`                                 | Focus outline offset                                                                                                                |

State styling uses `internals.states` and `:host(:state(...))`, per CLAUDE.md 4: `checked`,
`indeterminate`, and `disabled` (set for both `disabled` and fieldset-disabled, so the
fieldset case is covered without inner-element pseudo-classes; this also tests the Button audit
M2 option). Hover uses `[part='base']:hover`; focus uses `[part='control']:focus-visible`.
`:state()` support (CustomStateSet) in the CLAUDE.md 2 browser targets: **verify**.

Forced colors (`@media (forced-colors: active)`): box border `ButtonText` (also on hover); checked background
`Canvas` with the indicator in `CanvasText` (the SVG uses `currentColor` and
`forced-color-adjust: auto`, so the check stays visible); disabled border, text, and indicator
`GrayText`. Do not use `forced-color-adjust: none`. **Verify** in Windows contrast themes.

Contrast with the Ink tokens: indicator on checked background uses the Button fg/bg pair
(18.73:1 light, 17.33:1 dark). Unchecked border `--minnow-color-border` on surface: 5.02:1
light, 5.64:1 dark (`tokens.css` header).

RTL: logical properties only; the box sits at inline-start, so it moves to the right in RTL.
Motion: the box's fill and border ease over `--minnow-motion-duration-short`, and the
checkmark draws in over `--minnow-motion-duration-medium` while the checkbox is hovered or
focused (so a checkbox rendered checked does not animate on load). Both are 0s under
`prefers-reduced-motion: reduce`.

### Form behavior

- Form-associated: **yes** (`static formAssociated = true`). It has a value (CLAUDE.md 6, Forms).
- Value submitted: `name=value` when `checked` (regardless of `indeterminate`), nothing when
  unchecked or disabled: `internals.setFormValue(checked ? value : null, checked ? 'on' : 'off')`
  after every change to `checked`, `value`, or `name`.
- Validity: the inner input gets `required`; after each update the host mirrors it with
  `internals.setValidity(input.validity, input.validationMessage, input)`, so the browser's
  localised "please check this box" message and the anchor for the validation bubble are
  native. `setCustomValidity` sets the inner input's custom message, then mirrors.
  Whether an inner input with no form owner computes validity in every engine: **verify**.
- `formDisabledCallback(disabled)`: `requestUpdate()`; `willUpdate()` recomputes
  fieldset-disabled with `isDisabledByFieldset(this)` (shared, from Button). The inner input is
  disabled when `disabled || fieldsetDisabled`; the public `disabled` property is unchanged.
- `formResetCallback`: `checked = defaultChecked`, clear the dirty flag, leave `indeterminate`
  unchanged (native reset does not touch it), update the form value and validity.
- `formStateRestoreCallback(state)`: `checked = state === 'on'` (browser back/forward and
  autofill restore), as native restores checkedness.
- Implementation note (not API): this is where the shared `FormAssociated` mixin is created
  in `src/internal/` (audit section 7), and Button is moved onto it in a separate change.

## Later changes (2026-11-30): a visible `label`

The `label` attribute is now the visible label, as plain text, instead of an invisible name
(CLAUDE.md section 6, Labels, approved 2026-11-30). It is the label slot's fallback content, so
the slot, for markup, wins when both are set, and either way the same element names the
control: the shadow `<label>` around the input. `aria-label` is no longer set. The new `hide-label` attribute hides the label
visually and keeps it as the name. Tests changed and added for both; docs examples that meant an
invisible name now add `hide-label`. Chromium's tree (CDP) names the control from the fallback
text, and with `hide-label`.

## Reviewer decisions

Approved 2026-11-12 with the defaults in bold.

- **A. `checked` attribute semantics:** **mirror native**: `checked` attribute ↔
  `defaultChecked` (reflects), `checked` property is live state with no attribute, styled by
  `:state(checked)`. Alternative: reflect `checked` to the attribute (simpler CSS and
  framework binding, but diverges from native reset and dirty-flag behaviour).
- **B. Change event:** **dispatch a native-shaped `change` (`Event`, bubbles, not composed)
  on the host** after each user toggle. CLAUDE.md 6 says custom events are `minnow-<verb>` and
  composed native events pass through; it does not cover a native event that is _not_
  composed, so this is an interpretation that needs your approval (CLAUDE.md: flag conflicts).
  Alternative: `minnow-change` (`CustomEvent`, `{ checked, indeterminate }`, bubbles,
  composed) instead of, or in addition to, `change`.
- **C. Description:** **defer to the Tooltip shared controller**, as Button decision 4.
  Alternative: a `description` slot now; the inner input points at the slotted element with
  `ariaDescribedByElements` (shadow → light, in scope), screen reader support **verify**.
- **D. Host click forwarding:** **yes**: a click whose original target is the host (external
  `<label for>`, `host.click()`) is forwarded to the inner input. If approved, the same fix
  should be considered for Button (audit M4) for consistency.
- **E. Validation API:** **include** `validity`, `validationMessage`, `willValidate`,
  `checkValidity()`, `reportValidity()`, `setCustomValidity()`.
- **F. Visual construction:** **native input with `appearance: none` as the box, plus an
  `aria-hidden` indicator SVG**, and a **new semantic token `--minnow-control-size`** in
  `tokens.css` (box size; shared later by Switch and Radio-like controls). Alternative:
  visually hidden input with a drawn `<span>` box (more styling freedom, but a 1-pixel input
  is harder to find by touch exploration and the focus ring must be drawn on a sibling).
- **G. Focus when disabled while focused:** follows the CLAUDE.md 3.5 / Button H1 decision.
  Settled 2026-11-12: match the native control (Switch decision G; CLAUDE.md 3.5 exception).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-12 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. Create `checkbox-example.html` in the repository root from the "Plain HTML setup" page in
   `checkbox.docs.md`, and paste **all** examples from that file into `<main>`, in order.
3. After the last example, also paste this snippet (the external-label case, which the docs
   page tells authors not to rely on; scenario S16 records what it does):

   ```html
   <p>
     <label for="ext-label">Subscribe to updates</label>
     <minnow-checkbox id="ext-label"></minnow-checkbox>
   </p>
   ```

4. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/checkbox-example.html`.
5. Reload the page before each pairing so every checkbox starts from its default state.

### How to read "Expected"

"Must convey" lists the name, role, and state the screen reader has to communicate. Exact
wording differs between screen readers and versions (for example "not checked" or
"unchecked"; "mixed", "half checked", or "partially checked"), so record what is actually
spoken. A row passes when every item in "Must convey" is announced and nothing extra or wrong is
announced (for example two checkboxes for one element, a nameless control, the checkmark
graphic, or "clickable" text announced as a separate item).

### Scenarios (same for every pairing)

| #   | Element (example)                               | Must convey                                                                                                                                            |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | "Email me about new features" (default)         | Name "Email me about new features"; role checkbox; state not checked. Exactly one control, not a group or label plus a checkbox.                       |
| S2  | S1, toggle once                                 | The change to checked is announced.                                                                                                                    |
| S3  | S1, toggle again                                | The change to not checked is announced.                                                                                                                |
| S4  | "Remember me" (checked)                         | Name "Remember me"; role checkbox; state checked.                                                                                                      |
| S5  | "All condiments" (indeterminate)                | Entering the group announces "Sandwich condiments" as a group. Name "All condiments"; role checkbox; state mixed / partially checked.                  |
| S6  | "All condiments", toggle once                   | State change to checked is announced. Moving to Lettuce, Tomato, Mustard, Sprouts: each is checked.                                                    |
| S7  | "Tomato", toggle; then move back to "All…"      | Tomato changes to not checked. "All condiments" is now mixed / partially checked.                                                                      |
| S8  | "Unavailable option" (disabled)                 | Name; role checkbox; state not checked and unavailable / dimmed. Reachable by reading (virtual cursor), skipped by Tab.                                |
| S9  | "Included in every plan" (disabled, checked)    | Name; role checkbox; state checked and unavailable / dimmed.                                                                                           |
| S10 | "Gift wrap" (disabled by fieldset)              | Entering the group announces "Delivery options". Name "Gift wrap"; role checkbox; unavailable / dimmed. "Signature on delivery": checked, unavailable. |
| S11 | "I accept the terms" (required)                 | Name; role checkbox; not checked; required.                                                                                                            |
| S12 | "Sign up" with terms unchecked                  | The form does not submit; focus moves to "I accept the terms"; the browser's validation message (e.g. "Please check this box…") is announced or shown. |
| S13 | Check terms, then "Sign up"                     | The result text shows `terms=on` (read it; it is not a live region, so it need not be announced).                                                      |
| S14 | Table rows (label prop)                         | Row 1: name "Select report.pdf", not checked. Row 2: name "Select photo.jpg", checked. No visible text is needed for the name.                         |
| S15 | Arabic checkbox (rtl)                           | Name "أوافق على الشروط" (if an Arabic voice is installed); role checkbox; not checked.                                                                 |
| S16 | "Subscribe to updates" (external `<label for>`) | **Known gap (CLAUDE.md section 5):** the checkbox is expected to have no name. Record exactly what is announced; activating the label toggles it.      |
| S17 | Form controls list / rotor                      | Every checkbox appears once, with the names above (S16 may appear unnamed).                                                                            |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode. `X` jumps to the next
checkbox; `Insert` is the NVDA key.

| #   | Steps                                                                                                  | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Press `X` until "Email me about new features"; then press `Tab` from the page start to reach it        |                     |        |
| S2  | With it focused (focus mode), press `Space`                                                            |                     |        |
| S3  | Press `Space` again                                                                                    |                     |        |
| S4  | Press `X` to "Remember me"                                                                             |                     |        |
| S5  | Press `X` to "All condiments" (listen for the group as you enter it)                                   |                     |        |
| S6  | `Tab` to "All condiments"; press `Space`; then `X` through the four options                            |                     |        |
| S7  | `Tab` to "Tomato"; press `Space`; `Shift+Tab` back to "All condiments"                                 |                     |        |
| S8  | Arrow down to "Unavailable option"; then `Tab` from the previous control and confirm it is skipped     |                     |        |
| S9  | Arrow down to "Included in every plan"                                                                 |                     |        |
| S10 | Arrow into the "Delivery options" group, through both checkboxes                                       |                     |        |
| S11 | Press `X` to "I accept the terms"                                                                      |                     |        |
| S12 | `Tab` to "Sign up"; press `Enter`                                                                      |                     |        |
| S13 | `Shift+Tab` to the terms checkbox; `Space`; `Tab` to "Sign up"; `Enter`; arrow down to the result text |                     |        |
| S14 | Press `X` to each checkbox in the table                                                                |                     |        |
| S15 | Press `X` to the Arabic checkbox                                                                       |                     |        |
| S16 | Press `X` to the last checkbox; then click the "Subscribe to updates" label with the mouse             |                     |        |
| S17 | Press `Insert+F7`, choose "Form fields"                                                                |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage" for the `Tab` steps (Safari may
skip checkboxes on `Tab` by default; `Option+Tab` also works). `VO` = `Control+Option`.

| #   | Steps                                                                             | Actual announcement | Result |
| --- | --------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Right Arrow` to "Email me about new features"; then `Tab` to it               |                     |        |
| S2  | Press `Space` (also try `VO+Space` after a reload)                                |                     |        |
| S3  | Press `Space` again                                                               |                     |        |
| S4  | `VO+Right Arrow` to "Remember me"                                                 |                     |        |
| S5  | `VO+Right Arrow` into "Sandwich condiments" and to "All condiments"               |                     |        |
| S6  | `VO+Space` on "All condiments"; `VO+Right Arrow` through the four options         |                     |        |
| S7  | `VO+Space` on "Tomato"; `VO+Left Arrow` back to "All condiments"                  |                     |        |
| S8  | `VO+Right Arrow` to "Unavailable option"; `Tab` past it and confirm it is skipped |                     |        |
| S9  | `VO+Right Arrow` to "Included in every plan"                                      |                     |        |
| S10 | `VO+Right Arrow` into the "Delivery options" group, through both checkboxes       |                     |        |
| S11 | `VO+Right Arrow` to "I accept the terms"                                          |                     |        |
| S12 | Focus "Sign up"; `VO+Space`                                                       |                     |        |
| S13 | `VO+Space` on the terms checkbox; `VO+Space` on "Sign up"; read the result text   |                     |        |
| S14 | `VO+Right Arrow` to each checkbox in the table                                    |                     |        |
| S15 | `VO+Right Arrow` to the Arabic checkbox                                           |                     |        |
| S16 | `VO+Right Arrow` to the last checkbox; then click its label with the mouse        |                     |        |
| S17 | `VO+U`, rotate to "Form Controls"                                                 |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari
(use the computer's LAN address instead of `localhost`). Swipe right / left moves between items;
double-tap activates.

| #   | Steps                                                                         | Actual announcement | Result |
| --- | ----------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe right until "Email me about new features"                               |                     |        |
| S2  | Double-tap                                                                    |                     |        |
| S3  | Double-tap again                                                              |                     |        |
| S4  | Swipe right to "Remember me"                                                  |                     |        |
| S5  | Swipe right to "All condiments"                                               |                     |        |
| S6  | Double-tap; swipe right through the four options                              |                     |        |
| S7  | Double-tap "Tomato"; swipe left back to "All condiments"                      |                     |        |
| S8  | Swipe right to "Unavailable option"; double-tap does nothing                  |                     |        |
| S9  | Swipe right to "Included in every plan"                                       |                     |        |
| S10 | Swipe right to "Gift wrap" and "Signature on delivery"                        |                     |        |
| S11 | Swipe right to "I accept the terms"                                           |                     |        |
| S12 | Double-tap "Sign up" with terms unchecked                                     |                     |        |
| S13 | Double-tap terms; double-tap "Sign up"; swipe to the result text              |                     |        |
| S14 | Swipe right to each checkbox in the table                                     |                     |        |
| S15 | Swipe right to the Arabic checkbox                                            |                     |        |
| S16 | Swipe right to the last checkbox; then double-tap the "Subscribe…" label text |                     |        |
| S17 | Rotor (two-finger rotate) to "Form Controls"; swipe down through it           |                     |        |

Also, with VoiceOver off: tap directly on each label text in S1, S4, and S6 and confirm the
checkbox toggles once per tap.

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                | How to check                                                                                                                                                                                                                                                                | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states | Every example renders; unchecked (gray border), checked (blue box, white check), mixed (blue box, white dash), disabled, disabled-checked, and fieldset-disabled look distinct. The checkmark and dash are centred in the box.                                              |        |      |         |                |              |
| Pointer              | Clicking the box, the label text, and the "Subscribe to updates" label each toggles once. Clicking a disabled checkbox or its text does nothing.                                                                                                                            |        |      |         |                |              |
| Keyboard             | Focus each checkbox; `Space` toggles it and does not scroll the page; `Enter` does nothing (and does not submit the sign-up form); disabled checkboxes cannot be reached or toggled.                                                                                        |        |      |         |                |              |
| Tab order            | `Tab` through the page: each enabled checkbox is one stop, disabled ones are skipped. Compare with a native `<input type="checkbox">` (Safari may skip both unless its Tab setting is on).                                                                                  |        |      |         |                |              |
| Focus visible        | Keyboard focus shows a clear outline offset from the box, on unchecked, checked, mixed, and themed (green, round) examples. Mouse clicks do not leave an outline.                                                                                                           |        |      |         |                |              |
| Hover                | On pointer devices: the unchecked box border turns blue on hover over the box or text; a checked box darkens. Disabled checkboxes do not change.                                                                                                                            |        |      |         |                |              |
| Target size          | The table-row checkboxes (no visible text) have a clickable area of at least 24×24 CSS px (DevTools box model on `part="base"`).                                                                                                                                            |        |      |         |                |              |
| Mixed group          | "All condiments" starts mixed; toggling it checks all four; unchecking one option makes it mixed again; checking all four makes it checked.                                                                                                                                 |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. Every box has a visible border; checked shows a check mark and mixed a dash in the text color; disabled is gray. Safari: record "n/a" if the platform has no forced-colors mode.                               |        |      |         |                |              |
| RTL                  | The Arabic example: box on the right, text to its left; focus outline intact.                                                                                                                                                                                               |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px wide: no clipped text or overlapping box; long labels wrap beside the box; no horizontal scrolling caused by a checkbox.                                                                                       |        |      |         |                |              |
| Reduced motion       | Turn on the OS "reduce motion" setting: the box fills and the checkmark appears instantly (they ease and draw in otherwise).                                                                                                                                                |        |      |         |                |              |
| Touch                | On touch devices, tapping the box or label toggles once, and no hover color is left behind.                                                                                                                                                                                 |        |      |         |                |              |
| Form behavior        | "Sign up" with terms unchecked shows the browser's validation message; after checking terms it shows `terms=on` (plus `news=weekly` if checked); "Reset" restores both to unchecked. The "Play sounds" checkbox belongs to the `preferences` form (DevTools: `$0.form.id`). |        |      |         |                |              |
| Back/forward restore | Check "Email me about new features", follow any link away from the page, press Back: the checkbox is still checked (browser form restore). Record the behavior of a native checkbox on the same page for comparison.                                                        |        |      |         |                |              |

Defects and workarounds: <list, or "none">
