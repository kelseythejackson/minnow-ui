# `minnow-switch` specification

**Status:** Stages 3–8 done 2026-11-12. Stage 9 script written; manual results pending (human
tester). Stage 10: checklist run, reviewer approval pending
**Approval:** Kelsey Jackson, 2026-11-12: decisions A–D and F–H approved as proposed; decision E
changed to the alternative (extract the shared checked state now). See "Reviewer decisions".

## APG pattern link

- Pattern: [Switch Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) (fetched
  2026-11-12; examples page last updated 20 January 2026)
- Examples read (page, live markup, script, and CSS of each, fetched 2026-11-12):
  - [Switch Example](https://www.w3.org/WAI/ARIA/apg/patterns/switch/examples/switch/):
    `div role="switch" tabindex="0" aria-checked`. The label text is inside the switch, so the
    name comes from content. A `keydown` handler toggles on Space and Enter (and prevents the
    default); `click` toggles. Visible "On" / "Off" text next to the graphic is
    `aria-hidden="true"` ("element states are not permitted in accessible names").
  - [Switch Example Using HTML Button](https://www.w3.org/WAI/ARIA/apg/patterns/switch/examples/switch-button/):
    `button type="button" role="switch" aria-checked`, in a `div role="group"` labeled by an
    `h3`. No key handler: the native button turns Space and Enter into `click`, which toggles.
    The SVG graphic uses `currentcolor` with `forced-color-adjust: auto` for high contrast.
  - [Switch Example Using HTML Checkbox Input](https://www.w3.org/WAI/ARIA/apg/patterns/switch/examples/switch-checkbox/):
    `input type="checkbox" role="switch"` inside a `<label>`, in a `<fieldset>` with a
    `<legend>`. State is the native `checked`; the input is drawn at `opacity: 0` with a
    styled sibling. Keyboard table: Tab and **Space only** (no Enter; nothing is scripted
    except a focus class).
  - ARIA-AT candidate reports embedded in the first two examples (unapproved, "lack consensus";
    fetched 2026-11-12), must-have behaviors passed: `div` example: JAWS + Chrome 100%,
    NVDA 2025.2 + Chrome 94%, VoiceOver macOS 26 + Safari 89%. `button` example: JAWS + Chrome
    100%, NVDA 2025.1.2 + Chrome 94%, VoiceOver macOS 15.5 + Safari 78%. The checkbox-input
    example has no report. No report covers NVDA + Firefox, which is in Minnow's matrix.
  - All three examples say they are not production code and cite "No ARIA is better than Bad
    ARIA".
- Product requirements: none provided. One visual style; no size variants.
- Native element: **none in every target browser.** `<input type="checkbox" switch>` exists in
  Safari 17.4+ only (MDN browser-compat-data 8.1.9, 2026-11-12: Chrome no, Firefox no), which
  settles the "verify" in docs/guides/shadow-dom-a11y.md section 5. The closest native control is a
  checkbox, which ARIA in HTML allows to take `role="switch"`.
- What the native element already does: not applicable (no native switch). For the checkbox
  alternative in decision A, see `checkbox.spec.md`.
- Pattern facts that shape the API:
  - A switch is binary: "switches can only be used for binary input while checkboxes and toggle
    buttons allow ... a third middle state". No indeterminate state.
  - "It is critical the label on a switch does not change when its state changes."
  - Keyboard: Space toggles; Enter (Optional) toggles.
  - State: `aria-checked` `true` / `false`; on a checkbox input, the HTML `checked` state
    instead. ARIA in HTML (fetched 2026-11-12): authors must not put `aria-checked` on
    `input type=checkbox`; a form-associated custom element may expose `switch` through
    `ElementInternals`.
- Platform support for the default approach (MDN browser-compat-data 8.1.9): `ElementInternals`
  `role`, `ariaChecked`, `ariaDisabled`, `ariaRequired`, `ariaLabel`, `ariaInvalid` are in
  Chrome 81–103+, Firefox 119+, Safari 16.4+; `ElementInternals.states` in Chrome 90+, Firefox
  126+, Safari 17.4+. All are in the last two versions of every target (Chrome/Edge 156–157,
  Firefox 159–160, Safari 27.1–27.2).
- Where browsers diverge (all **verify**, stage named):
  - Whether an external `<label for>` names a host whose role comes from `ElementInternals`, in
    each engine and screen reader (docs/guides/shadow-dom-a11y.md section 5): Stage 4 (Chromium via
    CDP), Stage 9 (screen readers).
  - How each screen reader announces `switch` (on / off, or checked / not checked): Stage 9.
  - Safari's default Tab order for a host with `tabindex="0"` compared with a native checkbox:
    Stage 5.

## Deviations

| Deviation                                                                                              | Reason                                                                                                                                                                                                                                                                             | Source / evidence                                                                           |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| No visible "On" / "Off" text by default (decision F).                                                  | The examples show it as an aid for people with visual or cognitive disabilities, but it is not in the pattern's requirements, and built-in English strings would need localization. The thumb position and fill show the state; authors can add text. Documented in the docs page. | All three examples, "Accessibility Features"; not in the pattern's Roles/States/Properties. |
| Grouping (`role="group"` + `aria-labelledby`, or `<fieldset>` + `<legend>`) is not provided by Switch. | A group is the author's container. The pattern allows either form; native `<fieldset>` + `<legend>` is preferred (CLAUDE.md 3.2), and the host is form-associated so `<fieldset disabled>` works.                                                                                  | Pattern, Roles/States/Properties; checkbox-input example.                                   |
| Activation goes through `click` (keyboard activation dispatches `click` on the host).                  | Same as a native checkbox or button, where Space fires `click`; author `click` listeners see every activation. The `div` example toggles directly in `keydown`. Decision C.                                                                                                        | Button example (native `click`); `div` example (`keydown`).                                 |

## Roles, states, and properties

Decision A (approved): role and states on the host.

| Item              | Value(s)                                     | Set on                                                | Driven by (property / condition)                                                                                                                                                   | APG requirement                                                             |
| ----------------- | -------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Role              | `switch`                                     | Host, `internals.role` (set once, in the constructor) | Always                                                                                                                                                                             | Role `switch`                                                               |
| Accessible name   | Text                                         | Host                                                  | Default-slot content (name from content); `label` → `internals.ariaLabel`; an external `<label for>` (host is labelable); an author's `aria-label` / `aria-labelledby` on the host | Visible text content, `aria-labelledby` to a visible label, or `aria-label` |
| Checked           | `aria-checked` `"true"` / `"false"`          | Host, `internals.ariaChecked`                         | `checked` property                                                                                                                                                                 | `true` when on, `false` when off                                            |
| Disabled          | `aria-disabled="true"`; not focusable        | Host, `internals.ariaDisabled`; host `tabindex`       | `disabled` property, or `<fieldset disabled>` (shared mixin)                                                                                                                       | Not in the pattern; native-control behavior                                 |
| Required          | `aria-required="true"`                       | Host, `internals.ariaRequired`                        | `required` property                                                                                                                                                                | Not in the pattern                                                          |
| Invalid           | `aria-invalid="true"` only once user-invalid | Host, `internals.ariaInvalid`; validity on the host   | `required` and off, or `setCustomValidity()`; exposed after the user has toggled it or a submit was attempted (HTML-AAM rule for native controls, as in Select)                    | Not in the pattern                                                          |
| Hidden state text | `aria-hidden="true"`                         | Any decorative shadow content (track, thumb)          | Always                                                                                                                                                                             | Examples: state text is not part of the name                                |
| Group             | `group` + name                               | Author's `<fieldset>` + `<legend>`                    | Author markup (Deviations)                                                                                                                                                         | Group with a visible label, either form                                     |
| Description       | `aria-describedby`                           | Host (author attribute)                               | Author's `aria-describedby` on the host works, because the host is the switch and the reference stays in the light DOM. No Minnow API is needed                                    | `aria-describedby` when descriptive text exists                             |
| Host semantics    | Role and states from `ElementInternals` only | Host                                                  | Never as `role` / `aria-*` attributes (CLAUDE.md 3.3). Author `aria-*` attributes on the host override the internals defaults, which is intended                                   | n/a                                                                         |

## Keyboard

| Key   | Action                                                                                                                               | Provided natively?                        | Test                                                                                                                |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Tab   | Moves focus to the switch (one tab stop); Shift+Tab moves away                                                                       | No: host `tabindex="0"` managed by Minnow | One tab stop; skipped while disabled; compared with a native checkbox in the same engine (Safari)                   |
| Space | Toggles `checked`: on `keyup`, after `keydown` prevented the page scroll; dispatches `click` on the host, which toggles (decision C) | No                                        | Real Space press: off → on → off; `input` then `change` fire once each; page does not scroll; disabled does nothing |
| Enter | Toggles, like Space, on `keydown` (decision B). Never submits the form                                                               | No                                        | Real Enter press toggles; no form submission; disabled does nothing                                                 |

Space activates on `keyup` and Enter on `keydown`, as native buttons do (Space can be canceled by
moving away before release; Enter repeats while held only if the key repeats, which is
suppressed: repeated `keydown` events with `event.repeat` are ignored). Modifier combinations
(Ctrl, Alt, Meta) do nothing. No other keys.

## Focus rules

- Focusable element: **the host** (decision A). Minnow sets `tabindex="0"` on the host while
  enabled and removes it while disabled. `tabindex` is not a role or `aria-*` attribute, so
  this does not break CLAUDE.md 3.3; it is the one attribute Minnow writes on the host. An
  author's own `tabindex` is overwritten (documented). No `delegatesFocus`; the shadow root has
  no focusable elements.
- Pointer: a click anywhere on the host (track, thumb, or label text) toggles it. Focus on click
  matches a native checkbox in Chromium and Firefox. **WebKit differs** (decided 2026-11-12,
  Kelsey Jackson: accept and document): it focuses any `tabindex` element on click, so the
  switch is focused where a native checkbox is not; the same applies to `<label for>`.
- External `<label for>`: activation dispatches `click` on the host (it is the labeled
  control), which toggles it; focus follows the engine's rule for labels (parity test).
- On activation: focus stays on the switch.
- Disabled while focused (decision G, approved policy for every control): match the native
  control. Removing `tabindex` lets the browser drop focus to the page body, as it does for a
  native checkbox; the docs tell authors to move focus before disabling a focused switch.
  CLAUDE.md 3.5 now allows this (exception sentence added 2026-11-12, diff approved). Stage 5 measures
  focus after disabling, compared with a native checkbox in each engine.
- Removal: the owner chooses the target.
- Indicator: `:host(:focus-visible)` outline using the focus ring tokens, at least 3:1 against
  the surface. Drawn around the whole host (track and label), as all three examples do.

## Flagged risks

| Source (section 5 row or "new")                                 | Difficulty                                                                                                                                                                                          | Mitigation                                                                                                                                                                                                                                                                                                                                                       | Status                      |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| All                                                             | IDREFs cannot cross shadow boundaries                                                                                                                                                               | With the role on the host, every author IDREF (`aria-labelledby`, `aria-describedby`, `<label for>`) points at the host in the light DOM, so nothing crosses a boundary. The shadow root holds only decorative content                                                                                                                                           | Designed (decision A)       |
| All form-associated                                             | Lit renders before reflecting `disabled`, so a `formDisabledCallback` from that reflection is dropped                                                                                               | `FormAssociatedMixin` and `fieldset-disabled.ts`, unchanged                                                                                                                                                                                                                                                                                                      | Shared code exists          |
| All (testing)                                                   | The accessibility tree cannot be checked automatically                                                                                                                                              | DOM-level tests plus axe; Chromium's tree via CDP; Firefox and WebKit in Stage 9                                                                                                                                                                                                                                                                                 | Known                       |
| Switch                                                          | No cross-browser native switch; label association and form participation                                                                                                                            | Section 5 row as written: role on the host via `ElementInternals`; reuses the Checkbox form machinery (`FormControlMixin`); form-associated, so `<label for>` works. Verify naming in each screen reader (Stage 4 and 9)                                                                                                                                         | Designed (decision A)       |
| Checkbox, Switch                                                | Native `change` is not composed                                                                                                                                                                     | No native control emits events here, so the host dispatches a native-shaped `input` (bubbles, composed) then `change` (bubbles, not composed) after each user toggle (decision H)                                                                                                                                                                                | Decided (H)                 |
| Checkbox, Switch                                                | Clicks aimed at the host never reach an inner control; label text clicks reach the host twice                                                                                                       | Does not apply with the role on the host: the host is the control, and the shadow root has no `<label>`. Applies again if decision A picks the shadow checkbox                                                                                                                                                                                                   | Not applicable (decision A) |
| Checkbox                                                        | Host state stale during a click; Enter submits in Firefox; external label does not name                                                                                                             | Checkbox rows; they apply only if decision A picks the shadow checkbox                                                                                                                                                                                                                                                                                           | Not applicable (decision A) |
| Button, button-based widgets                                    | WebKit's default Tab order skips buttons                                                                                                                                                            | Not a button. A host with `tabindex="0"` is in the Tab order in every engine; Stage 5 records whether that differs from a native checkbox in Safari                                                                                                                                                                                                              | Stage 5 measures            |
| New                                                             | Nothing is native: focusability, Space and Enter, disabled focus removal, forced-colors rendering, validation, and the `click` / `input` / `change` sequence are all Minnow's                       | Decisions A–D and H; Stage 5 tests every key and event in all three engines; Stage 6 forced-colors tests                                                                                                                                                                                                                                                         | Designed                    |
| New                                                             | `click` cancellation: on a native checkbox, canceling `click` in any listener reverts the toggle. Minnow toggles in the host's own `click` listener (decision C)                                    | The host's listener toggles only if the event is not already canceled (capture listeners above). A bubbling listener that cancels later does not revert it; documented. Stage 5 test                                                                                                                                                                             | Decided (C); Stage 5 tests  |
| New                                                             | `FormControlMixin.syncFormState()` passes the native control as the validation anchor. Switch has no visible native control, so a hidden one would anchor the browser's message somewhere invisible | Decision D: a hidden native checkbox supplies validity and the localized message; a backward-compatible `validationAnchor()` hook (the same hook Select decision F approved) lets Switch anchor the message to the host (`setValidity()` accepts the element itself or any shadow-including descendant, and defaults to the element; HTML spec, read 2026-11-12) | Decided (D)                 |
| New                                                             | Forced colors: browsers do not apply system colors to an ARIA role, so the track and thumb could vanish                                                                                             | Track border `ButtonText`, thumb `ButtonText` fill; state shown by thumb position, not color; `Highlight` fill when on. Stage 6 forced-colors tests in all three engines; Windows check in Stage 9                                                                                                                                                               | Designed                    |
| New                                                             | Decision E moves Checkbox onto shared checked-state code in the Switch PR, so a Switch change can break Checkbox                                                                                    | Checkbox's full test suite must pass unchanged in all three engines, with no assertion changed; its public API and manifest entry must be identical (compared as for Button's move onto `FormAssociatedMixin`)                                                                                                                                                   | Decided (E)                 |
| New (Stage 4)                                                   | Chromium exposes a form-associated host as invalid from the start when its validity is invalid, before any interaction (HTML-AAM forbids this for native controls)                                  | Set `internals.ariaInvalid` to `'false'` explicitly until the switch is user-invalid. Measured in Chromium's tree via CDP                                                                                                                                                                                                                                        | Fixed; tested               |
| New (Stage 4)                                                   | Playwright's `ariaSnapshot` ignores roles set through `ElementInternals`: the switches do not appear in any engine's snapshot                                                                       | Chromium's real tree via CDP (correct name, role, states, description); Firefox and WebKit trees in Stage 9                                                                                                                                                                                                                                                      | Known (testing)             |
| New (Stage 5)                                                   | WebKit keeps focus on a host whose `tabindex` is removed, unlike a native control being disabled                                                                                                    | Blur the host when it becomes disabled while focused (decision G: match native); parity test passes in all three engines                                                                                                                                                                                                                                         | Fixed; tested               |
| New (Stage 5)                                                   | WebKit focuses a `tabindex` host on click and on `<label for>`, but not a native checkbox                                                                                                           | Accepted and documented (2026-11-12); tests assert native parity in Chromium and Firefox and the difference in WebKit                                                                                                                                                                                                                                            | Documented                  |
| New (Stage 5)                                                   | Page `click` listeners on the switch run after `input` and `change` (native order is `click`, then `input`, `change`)                                                                               | Kept by decision (2026-11-12); documented with the cancellation limit; tests assert the approved order                                                                                                                                                                                                                                                           | Documented                  |
| New (Stage 7)                                                   | With Safari's default settings a native checkbox is not in the Tab order, but the switch is (`tabindex="0"` in every engine)                                                                        | Kept (decided 2026-11-12, Kelsey Jackson): matching Safari would need `tabindex="-1"` by browser detection, leaving users of Option+Tab or Safari's "Press Tab to highlight each item" setting with no keyboard route (WCAG 2.1.1). Tests assert parity in Chromium and Firefox and the difference in WebKit                                                     | Documented                  |
| New (Stage 7)                                                   | axe reads `role` attributes only, so it cannot see a role set through `ElementInternals`: a nameless switch passes axe. Every axe pass for Switch says nothing about its role, name, or state       | A test asserts the limit (it fails if axe learns ElementInternals). Names and states are checked in Chromium's tree via CDP (Stage 4) and in the Stage 9 screen reader matrix. Extends the section 5 "All (testing)" row                                                                                                                                         | Known (testing)             |
| Button audit H1, Checkbox decision G                            | Focus lost when a focused control becomes disabled                                                                                                                                                  | Match the native control: removing `tabindex` drops focus as a native checkbox does; docs tell authors to move focus first; CLAUDE.md 3.5 exception added 2026-11-12. Also settles Button audit H1 and Checkbox decision G                                                                                                                                       | Decided (G: match native)   |
| Button, Tabs, Accordion, Dialog, Tooltip, Menu Button, Combobox | n/a                                                                                                                                                                                                 | Not this pattern                                                                                                                                                                                                                                                                                                                                                 | n/a                         |

Rows marked "New" were added to CLAUDE.md section 5 on 2026-11-12 (Stage 10, diff approved by
Kelsey Jackson), with the Switch, "All (testing)", and two "Checkbox, Switch" rows corrected.

## Semantics placement decision

- Branch: **B, role and states on the host via `ElementInternals`** (decision A, approved),
  matching the CLAUDE.md section 5 Switch row and docs/guides/shadow-dom-a11y.md section 2.
- Why: HTML has no cross-browser switch element, so Branch A in its strict form (a native
  element that provides the semantics) is not available. A native checkbox with
  `role="switch"` is the nearest native element and is the alternative in decision A.

  | Criterion                   | B: role on the host (default)                                                                                                                                          | Shadow `<input type="checkbox" role="switch">`                                                                               |
  | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
  | Code reused from Checkbox   | `FormAssociatedMixin` and `FormControlMixin` (decision D adds a hook); the checked/default-checked logic (decision E). Focus, keys, events, and click handling are new | Nearly all of `checkbox.ts`: native toggle, click forwarding, events, validation, dirty state. Needs `indeterminate` removed |
  | Focus                       | Host `tabindex`, managed by Minnow; host is the focus target                                                                                                           | Native, through `delegatesFocus`                                                                                             |
  | Keys                        | Space and Enter written by Minnow                                                                                                                                      | Space native; Enter (optional in the pattern) would need a handler                                                           |
  | External `<label for>`      | Names and activates the switch (host is labelable and is the switch); verify per screen reader                                                                         | Activates but does not name (Checkbox's known gap, CLAUDE.md section 5)                                                      |
  | Author `aria-*` on the host | Works: `aria-describedby`, `aria-labelledby`, `aria-label` apply to the switch itself                                                                                  | Not forwarded; axe reports the inner input unnamed (measured for Checkbox)                                                   |
  | Description                 | Works today through the author's `aria-describedby`                                                                                                                    | Deferred to the Tooltip controller, like Checkbox                                                                            |
  | Forced colors               | No native help; all custom (tokens)                                                                                                                                    | `appearance: none` input, so also custom; Checkbox's approach reused                                                         |
  | Screen reader support       | `role="switch"` has ARIA-AT candidate data (up to 100% JAWS, 94% NVDA + Chrome, 78–89% VoiceOver); role from `ElementInternals` must be checked in Stage 4/9           | No ARIA-AT data for this variant                                                                                             |
  | CLAUDE.md                   | Matches section 5 and the backlog ("first host-role control")                                                                                                          | Conflicts with the section 5 Switch row; that row would change (diff first)                                                  |

- Accessible name source(s), in the browser's normal precedence: author `aria-labelledby`;
  author `aria-label`, else the `label` property (`internals.ariaLabel`); an external
  `<label for>`; the default-slot text (name from content). Decorative shadow content is
  `aria-hidden="true"` so it never joins the name.
- Cross-tree relationships: none. Form: host → owning `<form>` through `ElementInternals`.

## How the host becomes a control (decision A)

- **Role and states:** `internals.role = 'switch'` in the constructor; `ariaChecked`,
  `ariaDisabled`, `ariaRequired`, `ariaInvalid`, `ariaLabel` set in `updated()` from properties
  (docs/guides/shadow-dom-a11y.md section 3).
- **Focusable:** `tabindex="0"` while enabled, removed while disabled (directly or by a
  fieldset), set in `updated()` from `isDisabled` (shared mixin).
- **Keys:** one `keydown` listener and one `keyup` listener on the host, ignoring events whose
  `composedPath()` starts outside the host's own content (none can, as the shadow root has no
  focusable content) and events with Ctrl, Alt, or Meta.
  - Space `keydown`: `preventDefault()` (no scroll); remember that Space is down. Space `keyup`:
    if it was down on this host, dispatch `click` (decision C).
  - Enter `keydown` (decision B), not `event.repeat`: `preventDefault()` (no implicit form
    submission), dispatch `click`.
- **Activation (decision C):** the host listens for its own `click`. If the event is not
  canceled and the switch is not disabled, it flips `checked` (marking it dirty), then
  dispatches `input` and `change` (decision H). The mixin's capture-phase listener already
  stops every `click` while disabled. Pointer clicks, keyboard activation, `<label for>`, and
  `host.click()` all take this one path.

## API

### Properties and attributes

| Property                                                  | Attribute        | Type                      | Default     | Reflects | Same on Checkbox?         | Description                                                                                                                                                           |
| --------------------------------------------------------- | ---------------- | ------------------------- | ----------- | -------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `checked`                                                 | none             | `boolean`                 | `false`     | n/a      | Yes                       | Live on/off state. Starts from `defaultChecked`; setting it marks the state dirty, so later `checked` attribute changes no longer apply. Styled via `:state(checked)` |
| `defaultChecked`                                          | `checked`        | `boolean`                 | `false`     | Yes      | Yes                       | Initial state, restored on form reset. While not dirty, `checked` follows it at once                                                                                  |
| `disabled`                                                | `disabled`       | `boolean`                 | `false`     | Yes      | Yes (shared mixin)        | Blocks toggling, removes the host from the tab order, leaves the form data and validation                                                                             |
| `required`                                                | `required`       | `boolean`                 | `false`     | Yes      | Yes                       | The switch must be on for its form to submit (`valueMissing`)                                                                                                         |
| `name`                                                    | `name`           | `string`                  | `''`        | Yes      | Yes (shared mixin)        | Form field name                                                                                                                                                       |
| `value`                                                   | `value`          | `string`                  | `'on'`      | Yes      | Yes                       | Value submitted with `name` when on                                                                                                                                   |
| `label`                                                   | `label`          | `string \| undefined`     | `undefined` | No       | Yes (different mechanism) | Accessible name when there is no visible text: `internals.ariaLabel` here; `aria-label` on the inner input in Checkbox                                                |
| `form`                                                    | none (read-only) | `HTMLFormElement \| null` | n/a         | n/a      | Yes (shared mixin)        | Owning form                                                                                                                                                           |
| `labels`, `validity`, `validationMessage`, `willValidate` | none (read-only) | as native                 | n/a         | n/a      | Yes (shared mixin)        | Native constraint-validation API                                                                                                                                      |

Methods: `checkValidity()`, `reportValidity()`, `setCustomValidity(message)` (shared mixin), and
`click()` (inherited from `HTMLElement`; toggles, because activation runs on `click`).

**Where Switch differs from Checkbox:**

- **No `indeterminate`** property, attribute, state, or styling (the pattern is binary).
- **No host click forwarding:** the host is the control, so a click on the host, an external
  `<label for>`, and `host.click()` toggle directly. No shadow `<label>`, so no double click.
- **`input` is dispatched by Minnow** (Checkbox's comes from its inner input).
- **Enter toggles** (decision B); on Checkbox it does nothing.
- **Author `aria-*` on the host works** (Checkbox does not forward them).

Not included: `indeterminate`, visible state text (decision F), `autofocus` handling, the
WebKit-only native `switch` attribute.

### Events

| Event                                           | Detail type    | Cancelable | Fired when                                                                                                                                                                                  |
| ----------------------------------------------- | -------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `click`                                         | n/a            | Yes        | Native for pointer clicks and `<label for>`; dispatched by Minnow for Space and Enter (decision C). Canceling it before the host's listener stops the toggle. Not dispatched while disabled |
| `input`                                         | none (`Event`) | No         | Decision H. After each user toggle, before `change`: `new Event('input', { bubbles: true, composed: true })`, matching native                                                               |
| `change`                                        | none (`Event`) | No         | Decision H. After `input`: `new Event('change', { bubbles: true })` (not composed), matching Checkbox                                                                                       |
| `focus` / `blur` / `keydown` / `keyup` (native) | n/a            | n/a        | Fired on the host itself; not re-emitted                                                                                                                                                    |
| `invalid` (native)                              | n/a            | Yes        | Fired on the host by the platform when validation fails                                                                                                                                     |

No event for programmatic changes to `checked` (CLAUDE.md 6; also native).

Order (decided 2026-11-12 during Stage 5, Kelsey Jackson: keep decision C as designed): the
host's own `click` listener runs first, toggles, and dispatches `input` then `change`; `click`
listeners added later by the page run after `change`. A native checkbox delivers `click` to
every listener before `input` and `change`. Documented with the cancellation limit.

### Slots

| Slot            | Purpose      | Notes                                                                                              |
| --------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| (default)       | Label text   | Names the switch (name from content). Must not change with state (pattern). No interactive content |
| `start` / `end` | Not provided | Can be added later without a breaking change                                                       |

### Parts

| Part    | Element                            | Description                                                                       |
| ------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| `base`  | `<span>`                           | Root inside the shadow root; lays out the track and the label; the pointer target |
| `track` | `<span aria-hidden="true">`        | The switch graphic's container                                                    |
| `thumb` | `<span>` inside the track          | The moving knob; at inline-start when off, inline-end when on                     |
| `label` | `<span>` wrapping the default slot | Label text container                                                              |

The hidden native checkbox used for validation (decision D) is not structural and has no part.

### Tokens

| Component token                          | Semantic fallback                | Used for                                                                                          |
| ---------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------- |
| `--minnow-switch-track-inline-size`      | `--minnow-space-8`               | Track width (2rem: twice the control size). Stage 6 proposes a semantic token if this reads wrong |
| `--minnow-switch-track-block-size`       | `--minnow-control-size`          | Track height                                                                                      |
| `--minnow-switch-thumb-size`             | `--minnow-space-3`               | Thumb inline and block size                                                                       |
| `--minnow-switch-radius`                 | `--minnow-radius-full`           | Track and thumb corners                                                                           |
| `--minnow-switch-border-width`           | `--minnow-border-width`          | Track border                                                                                      |
| `--minnow-switch-border-color`           | `--minnow-color-border`          | Track border when off (3:1 non-text contrast)                                                     |
| `--minnow-switch-border-color-hover`     | `--minnow-color-action-bg`       | Track border on hover when off (same as Checkbox)                                                 |
| `--minnow-switch-track-bg`               | `--minnow-color-surface`         | Track fill when off                                                                               |
| `--minnow-switch-track-bg-checked`       | `--minnow-color-action-bg`       | Track fill and border when on                                                                     |
| `--minnow-switch-track-bg-checked-hover` | `--minnow-color-action-bg-hover` | Track fill when on, on hover                                                                      |
| `--minnow-switch-thumb-bg`               | `--minnow-color-border`          | Thumb fill when off (3:1 against the track)                                                       |
| `--minnow-switch-thumb-bg-checked`       | `--minnow-color-action-fg`       | Thumb fill when on                                                                                |
| `--minnow-switch-fg`                     | `--minnow-color-text`            | Label text                                                                                        |
| `--minnow-switch-bg-disabled`            | `--minnow-color-disabled-bg`     | Track fill when disabled                                                                          |
| `--minnow-switch-fg-disabled`            | `--minnow-color-disabled-fg`     | Label text, track border, and thumb when disabled                                                 |
| `--minnow-switch-gap`                    | `--minnow-space-2`               | Space between track and label                                                                     |
| `--minnow-switch-min-size`               | `--minnow-target-size-min`       | Minimum block and inline size of `base` (24×24 CSS px target)                                     |
| `--minnow-switch-focus-ring-color`       | `--minnow-focus-ring-color`      | Focus outline color                                                                               |
| `--minnow-switch-focus-ring-width`       | `--minnow-focus-ring-width`      | Focus outline width                                                                               |
| `--minnow-switch-focus-ring-offset`      | `--minnow-focus-ring-offset`     | Focus outline offset                                                                              |

No new semantic tokens. State styling: `:host(:state(checked))`, `:host(:state(disabled))`
(shared mixin), `:host(:focus-visible)`, and `[part='base']:hover`. State is never shown by
color alone: the thumb moves.

Forced colors (`@media (forced-colors: active)`): track border `ButtonText`; thumb fill
`ButtonText`; track fill `Canvas` when off and `Highlight` when on, with the thumb in
`HighlightText`; disabled border and thumb `GrayText`. No `forced-color-adjust: none`.

RTL: logical properties; "on" moves the thumb to inline-end, so it moves left in RTL.
Motion: the thumb slides between the ends over `--minnow-motion-duration-medium` (a logical
`margin-inline-start`, so it slides the right way in RTL) and the track's colors ease over
`--minnow-motion-duration-short`; both are 0s under `prefers-reduced-motion: reduce`.

Contrast with the Ink tokens (light / dark): thumb when on (`action-fg` on `action-bg`)
18.73:1 / 17.33:1; track border when off (`border` on `surface`) 5.02:1 / 5.64:1; thumb when
off (`border` on `surface`) 5.02:1 / 5.64:1 (from the `tokens.css` header).

### Form behavior

- Form-associated: **yes**, through `FormControlMixin(LitElement)`.
- Value submitted: `name=value` when on; nothing when off or disabled:
  `formValue()` returns `checked ? { value, state: 'on' } : { value: null, state: 'off' }`,
  as Checkbox.
- Validity (decision D): a hidden `<input type="checkbox" hidden>` in the shadow root gets
  `required` and `checked` from the host and is returned by `validationTarget()`, so
  `valueMissing` and the browser's localized message are native. The new
  `validationAnchor()` hook returns the host, so the browser shows the message at the switch.
- `formDisabledCallback`: shared mixin.
- `formResetCallback`: `checked = defaultChecked`, dirty flag cleared (as Checkbox).
- `formStateRestoreCallback(state)`: `checked = state === 'on'` (as Checkbox).

### What Switch reuses, and what changes in shared code

Read 2026-11-12: `src/internal/form-associated.ts` and `src/internal/form-control.ts`.

- **`FormAssociatedMixin`, unchanged:** `static formAssociated`, the protected `internals`
  (which also supplies `role` and the ARIA states, so Switch calls no `attachInternals()`),
  `disabled` and `name` (reflected), `form`, `isDisabled` with the fieldset rule, the form
  callbacks, the capture-phase click suppression while disabled, and `:state(disabled)`.
- **`FormControlMixin`:** reused for `labels`, `validity`, `validationMessage`,
  `willValidate`, `checkValidity()`, `reportValidity()`, `setCustomValidity()`, the
  `formValue()` / `validationTarget()` hooks, and `syncFormState()`. **One change (decision D):**
  `syncFormState()` currently calls `internals.setValidity(flags, message, target)`, always
  using the target as the anchor. Add `protected validationAnchor(): HTMLElement`, defaulting
  to the validation target, and pass its result instead. Checkbox's anchor stays
  its inner input, so the change is backward compatible; Checkbox's tests prove it. This is the
  same hook Select decision F approved; Switch builds it first.
- **From `checkbox.ts` (not shared code today):** the `checked` / `defaultChecked` accessors,
  the dirty flag, `applyDefaultChecked()`, `formResetCallback()`, and
  `formStateRestoreCallback()`. **Decision E (approved): extract them now** into a new shared
  module in `src/internal/` that both components use, and move Checkbox onto it in the Switch
  PR. Checkbox keeps its inner-input specifics (reading `checked` from the inner input during a
  click, and `indeterminate`) on top of the shared code. Proof required: Checkbox's tests pass
  unchanged and its manifest entry is identical.
- **Not reused:** Checkbox's click forwarding, label-click suppression, and live reading of an
  inner input (none exists here).

## Later changes (2026-11-30): a visible `label`

The `label` attribute is now the visible label, as plain text, instead of an invisible name
(CLAUDE.md section 6, Labels, approved 2026-11-30). It is the label slot's fallback content, so
the slot, for markup, wins when both are set, and either way the same element names the
control: the host's content (the switch role takes its name from it; `internals.ariaLabel` is no longer set). `aria-label` is no longer set. The new `hide-label` attribute hides the label
visually and keeps it as the name. Tests changed and added for both; docs examples that meant an
invisible name now add `hide-label`. Chromium's tree (CDP) names the control from the fallback
text, and with `hide-label`.

## Reviewer decisions

Recorded 2026-11-12, one decision at a time. Kelsey Jackson approved the proposed default (in
bold) for A–D and F–H, and chose the alternative for E. Follow-ups outside this spec, each shown
as a diff before editing: CLAUDE.md section 3.5 sentence (G); section 5 rows marked "New" in
Flagged risks (Stage 10); notes in `button.spec.md` (audit H1) and `checkbox.spec.md`
(decision G) that decision G settles them. The `validationAnchor()` hook (D) and the shared
checked-state module (E) are built in Stage 3.

- **A. Placement.** _Approved: default._ **Role and states on the host through `ElementInternals` (Branch B), as the
  CLAUDE.md section 5 Switch row says.** Wins on naming (external `<label for>` and author
  `aria-*` attributes apply to the switch itself, and descriptions work now) at the cost of
  writing focus, keys, events, and forced-colors rendering. Alternative: a shadow
  `<input type="checkbox" role="switch">` reusing nearly all of Checkbox, with Checkbox's
  naming gaps; this conflicts with the section 5 row, which would then change (diff first).
- **B. Enter.** _Approved: default._ **Enter toggles**, as the pattern allows ("Enter (Optional)") and the `div` and
  `button` examples do; it never submits the form. Alternative: Space only, as the
  checkbox-input example and Minnow's Checkbox.
- **C. Activation model.** _Approved: default._ **Space (on `keyup`) and Enter (on `keydown`) dispatch `click` on the
  host; the host's own `click` listener toggles.** One path for pointer, keyboard, label, and
  `host.click()`, and author `click` listeners see keyboard activation, as on native controls.
  Limit: a `click` canceled by a bubbling listener after the host's does not revert the toggle
  (documented). Alternative: toggle directly in `keydown` as the `div` example does, with no
  `click` for keyboard activation.
- **D. Validation.** _Approved: default._ **A hidden native checkbox as `validationTarget()`, plus the new
  `validationAnchor()` hook in `FormControlMixin`** (backward compatible; Switch returns the
  host, so the message points at the switch). Same approach Select decision F approved.
  Alternative: Minnow computes `valueMissing` with a fixed English message and leaves
  `form-control.ts` unchanged.
- **E. Shared checked state.** _Approved: alternative (extract now)._ **Copy Checkbox's checked / default-checked logic into Switch now,
  and propose extracting both into `src/internal/` as a separate change after Switch ships**
  (that change touches Checkbox, so it needs its own approval). Alternative: extract it now,
  which means changing Checkbox in the Switch PR.
- **F. Visible state text.** _Approved: default._ **None built in**; documented how authors add their own. The thumb
  position and fill carry the state. Alternative: an `on-label` / `off-label` pair of
  properties rendered as `aria-hidden` text, as the examples show.
- **G. Focus when a focused control becomes disabled** _Approved: default._ (Button audit H1, Checkbox decision G; a
  policy for every control). **Match the native control: focus may drop to the page body, the
  docs tell authors to move focus first, and CLAUDE.md 3.5 gains a sentence allowing this
  (diff shown first).** Measured so far: Checkbox matches native in all three engines; Button
  matches in Chromium and Firefox but drops focus in WebKit where a native button keeps it.
  For Switch (no native counterpart), removing `tabindex` drops focus like a native checkbox.
  Alternative: keep focus on the disabled control (`aria-disabled`, still focusable until it
  blurs), which satisfies 3.5 as written but reverses Button decision 5 and Checkbox's native
  `disabled`, and makes disabled controls behave differently from native ones.
- **H. Events.** _Approved: default._ **Native-shaped `input` (bubbles, composed) then `change` (bubbles, not
  composed), dispatched by Minnow after each user toggle**, as Select decision G. Alternative:
  `change` only, as Checkbox exposes it (Checkbox's `input` comes from its inner input, so this
  would make Switch the odd one out).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-12 by the build agent,
which cannot run screen readers. Every "Actual", "Role as switch?", "State as on/off?", and
"Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. Create `demos/switch-example.html` from the "Plain HTML setup" page in
   `switch.docs.md`, and paste **all** examples from that file into `<main>`, in order.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/switch-example.html`.
4. Reload the page before each pairing so every switch starts from its default state.

### How to read "Expected"

"Must convey" lists the name, role, and state the screen reader has to communicate. Support for
the `switch` role varies, so each step also records two things separately:

- **Role as switch?** Yes if it says "switch" (or the platform's equivalent, such as "toggle
  switch"); otherwise write what it says instead ("checkbox", "toggle button", "button",
  nothing).
- **State as on/off?** Yes if it says "on" / "off"; otherwise write what it says ("checked" /
  "not checked", "pressed", "selected", nothing).

A row passes when the name is right, a role and the current state are both conveyed (in any
wording), state changes are announced, and nothing extra or wrong is announced: for example a
second, unnamed checkbox (the hidden validation input must never be announced), the words of
the decorative track, or the label read twice.

### Scenarios (same for every pairing)

| #   | Element (example)                                    | Must convey                                                                                                                                                              |
| --- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | "Notifications" (default)                            | Name "Notifications"; role switch; state off. Exactly one control.                                                                                                       |
| S2  | S1, toggle with Space                                | The change to on is announced.                                                                                                                                           |
| S3  | S1, toggle with Enter                                | The change to off is announced. Enter does not do anything else.                                                                                                         |
| S4  | "Wi-Fi" (on by default)                              | Name "Wi-Fi"; role switch; state on.                                                                                                                                     |
| S5  | "Airplane mode" (disabled, off)                      | Name; role switch; off; unavailable / dimmed. Reachable by reading (virtual cursor), skipped by Tab; toggling does nothing.                                              |
| S6  | "Location services" (disabled, on)                   | Name; role switch; on; unavailable / dimmed.                                                                                                                             |
| S7  | "Share diagnostics with the support team" (required) | Name; role switch; off; required.                                                                                                                                        |
| S8  | "Save" with that switch off                          | The form does not submit; the browser's validation message is shown at the switch, and announced or reachable; after this the switch may be announced as invalid.        |
| S9  | Turn the required switch on, then "Save"             | The result text shows `consent=on` (read it; it is not a live region, so it need not be announced). The switch is no longer announced as invalid.                        |
| S10 | "Environmental controls" group                       | Entering the group announces "Environmental controls". "Living room lights": off. "Outdoor lights": on.                                                                  |
| S11 | "Dark mode" (change event)                           | Toggling announces the new state; the "Dark mode is on." text changes (read it).                                                                                         |
| S12 | Table rows (label property)                          | Row 1: name "Kitchen speaker power", on. Row 2: name "Garage door power", off. No visible text is needed for the name.                                                   |
| S13 | "Bluetooth" (external `<label for>` and description) | Name "Bluetooth" from the `<label for>` (unlike Checkbox, where this gives no name); description "Turning Bluetooth off disconnects your headphones."; role switch; off. |
| S14 | Arabic switches (RTL)                                | Names "الإشعارات" (off) and "الوضع الداكن" (on), if an Arabic voice is installed; role switch.                                                                           |
| S15 | Form controls list / rotor                           | Every switch appears once, with the names above, and no unnamed checkbox appears.                                                                                        |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode. `F` jumps to the next
form field (use `F`, not `X`, because whether `X` treats a switch as a checkbox is one of the
things being tested); `Insert` is the NVDA key.

| #   | Steps                                                                                         | Actual announcement | Role as switch? | State as on/off? | Result |
| --- | --------------------------------------------------------------------------------------------- | ------------------- | --------------- | ---------------- | ------ |
| S1  | Press `F` until "Notifications"; then press `Tab` from the page start to reach it             |                     |                 |                  |        |
| S2  | With it focused (focus mode), press `Space`                                                   |                     |                 |                  |        |
| S3  | Press `Enter`                                                                                 |                     |                 |                  |        |
| S4  | Press `F` to "Wi-Fi"                                                                          |                     |                 |                  |        |
| S5  | Arrow down to "Airplane mode"; then `Tab` from the previous control and confirm it is skipped |                     |                 |                  |        |
| S6  | Arrow down to "Location services"                                                             |                     |                 |                  |        |
| S7  | Press `F` to the "Share diagnostics…" switch                                                  |                     |                 |                  |        |
| S8  | `Tab` to "Save"; press `Enter`                                                                |                     |                 |                  |        |
| S9  | `Shift+Tab` back to the required switch; `Space`; `Tab` to "Save"; `Enter`; read the result   |                     |                 |                  |        |
| S10 | Arrow into the "Environmental controls" group and through both switches                       |                     |                 |                  |        |
| S11 | `Tab` to "Dark mode"; `Space`; arrow down to the status text                                  |                     |                 |                  |        |
| S12 | Press `F` to each switch in the table                                                         |                     |                 |                  |        |
| S13 | Press `F` to "Bluetooth"; then `Insert+Tab` to re-read focus after tabbing to it              |                     |                 |                  |        |
| S14 | Press `F` to the Arabic switches                                                              |                     |                 |                  |        |
| S15 | Press `Insert+F7`, choose "Form fields"                                                       |                     |                 |                  |        |

Also try `X` (next checkbox) from the page start and record whether it stops on switches:
\_\_\_

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`. The
switch is in Safari's Tab order even with default settings (spec, Flagged risks); record that in
S1 and S5.

| #   | Steps                                                                           | Actual announcement | Role as switch? | State as on/off? | Result |
| --- | ------------------------------------------------------------------------------- | ------------------- | --------------- | ---------------- | ------ |
| S1  | `VO+Right Arrow` to "Notifications"; then `Tab` to it                           |                     |                 |                  |        |
| S2  | Press `Space` (also `VO+Space` after a reload)                                  |                     |                 |                  |        |
| S3  | Press `Enter`                                                                   |                     |                 |                  |        |
| S4  | `VO+Right Arrow` to "Wi-Fi"                                                     |                     |                 |                  |        |
| S5  | `VO+Right Arrow` to "Airplane mode"; `Tab` past it and confirm it is skipped    |                     |                 |                  |        |
| S6  | `VO+Right Arrow` to "Location services"                                         |                     |                 |                  |        |
| S7  | `VO+Right Arrow` to the "Share diagnostics…" switch                             |                     |                 |                  |        |
| S8  | Focus "Save"; `VO+Space`                                                        |                     |                 |                  |        |
| S9  | `VO+Space` on the required switch; `VO+Space` on "Save"; read the result text   |                     |                 |                  |        |
| S10 | `VO+Right Arrow` into the "Environmental controls" group, through both switches |                     |                 |                  |        |
| S11 | `VO+Space` on "Dark mode"; read the status text                                 |                     |                 |                  |        |
| S12 | `VO+Right Arrow` to each switch in the table                                    |                     |                 |                  |        |
| S13 | `VO+Right Arrow` to "Bluetooth"; wait for the description (or `VO+Shift+H`)     |                     |                 |                  |        |
| S14 | `VO+Right Arrow` to the Arabic switches                                         |                     |                 |                  |        |
| S15 | `VO+U`, rotate to "Form Controls"                                               |                     |                 |                  |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right / left moves between items;
double-tap activates.

| #   | Steps                                                                       | Actual announcement | Role as switch? | State as on/off? | Result |
| --- | --------------------------------------------------------------------------- | ------------------- | --------------- | ---------------- | ------ |
| S1  | Swipe right until "Notifications"                                           |                     |                 |                  |        |
| S2  | Double-tap                                                                  |                     |                 |                  |        |
| S3  | Double-tap again                                                            |                     |                 |                  |        |
| S4  | Swipe right to "Wi-Fi"                                                      |                     |                 |                  |        |
| S5  | Swipe right to "Airplane mode"; double-tap does nothing                     |                     |                 |                  |        |
| S6  | Swipe right to "Location services"                                          |                     |                 |                  |        |
| S7  | Swipe right to the "Share diagnostics…" switch                              |                     |                 |                  |        |
| S8  | Double-tap "Save" with the switch off                                       |                     |                 |                  |        |
| S9  | Double-tap the required switch; double-tap "Save"; swipe to the result text |                     |                 |                  |        |
| S10 | Swipe right through the "Environmental controls" group                      |                     |                 |                  |        |
| S11 | Double-tap "Dark mode"; swipe to the status text                            |                     |                 |                  |        |
| S12 | Swipe right to each switch in the table                                     |                     |                 |                  |        |
| S13 | Swipe right to "Bluetooth"; wait for the description                        |                     |                 |                  |        |
| S14 | Swipe right to the Arabic switches                                          |                     |                 |                  |        |
| S15 | Rotor (two-finger rotate) to "Form Controls"; swipe down through it         |                     |                 |                  |        |

Also, with VoiceOver off: tap the track, the label text, and the "Bluetooth" label once each
and confirm each switch toggles exactly once per tap.

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                | How to check                                                                                                                                                                                                                                             | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states | Every example renders. Off: gray thumb at the start of a white track. On: white thumb at the end of a blue track. Disabled (off and on): gray, thumb still at the correct end. On and off are distinguishable in grayscale (thumb position).             |        |      |         |                |              |
| Pointer              | Clicking the track, the thumb, the label text, and the "Bluetooth" label each toggles once. Clicking a disabled switch or its text does nothing.                                                                                                         |        |      |         |                |              |
| Keyboard             | Focus each switch; `Space` toggles on release and does not scroll the page; `Enter` toggles and does not submit the form; holding `Space`, then pressing `Tab`, then releasing does not toggle; other keys do nothing.                                   |        |      |         |                |              |
| Tab order            | `Tab` through the page: each enabled switch is one stop; disabled ones are skipped. In Safari, record that switches are reachable while a native checkbox (add one to compare) is skipped with default settings.                                         |        |      |         |                |              |
| Focus visible        | Keyboard focus shows a clear outline around track and label, on off, on, and the themed example. Mouse clicks do not leave an outline (except Safari focusing on click, which is documented; record whether an outline appears).                         |        |      |         |                |              |
| Hover                | On pointer devices: an off track's border turns blue; an on track darkens; disabled switches do not change.                                                                                                                                              |        |      |         |                |              |
| Target size          | The table-row switches (no visible text) have a clickable area of at least 24×24 CSS px (DevTools box model on `part="base"`).                                                                                                                           |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. Every track has a visible border; the thumb is visible in both states and at the correct end; on uses the highlight color; disabled is gray. Safari: record "n/a" if no forced-colors mode. |        |      |         |                |              |
| RTL                  | The Arabic examples: track to the right of the text; the "on" switch's thumb on the left; focus outline intact.                                                                                                                                          |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px wide: no clipped text or overlapping track; long labels wrap beside the track; no horizontal scrolling caused by a switch.                                                                  |        |      |         |                |              |
| Reduced motion       | Turn on the OS "reduce motion" setting: the thumb jumps to the other end instead of sliding.                                                                                                                                                             |        |      |         |                |              |
| Touch                | On touch devices, tapping the track or label toggles once, and no hover color is left behind.                                                                                                                                                            |        |      |         |                |              |
| Form behavior        | "Save" with the required switch off shows the browser's message at the switch; after turning it on, the result shows `consent=on` (plus `updates=beta` if on); "Reset" turns both off.                                                                   |        |      |         |                |              |
| Back/forward restore | Turn "Notifications" on, follow any link away from the page, press Back: it is still on (browser form restore). Record a native checkbox on the same page for comparison.                                                                                |        |      |         |                |              |

Defects and workarounds: <list, or "none">
