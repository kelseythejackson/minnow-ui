# `minnow-button` specification

**Status:** Stage 2 approved; ready for Stage 3
**Approval:** Kelsey Jackson, 2026-11-11 (API approved with the decisions recorded under
"Reviewer decisions")

## APG pattern link

- Pattern: [Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) (fetched 2026-11-11)
- Examples read:
  - [Button Examples](https://www.w3.org/WAI/ARIA/apg/patterns/button/examples/button/): a
    "Print Page" command button on a `div` and a "Mute" toggle button on an `a`, made into
    buttons with `role="button"`, `tabindex="0"`, and `aria-pressed`.
  - [Button Examples (IDL)](https://www.w3.org/WAI/ARIA/apg/patterns/button/examples/button_idl/):
    the same examples, with `role` and `ariaPressed` set through ARIA IDL reflection; decorative
    SVG icons use `aria-hidden="true"`.
  - Both examples say they are not production code and cite "No ARIA is better than Bad ARIA".
    Minnow uses the native element instead of rebuilding it (see Semantics placement decision).
- Product requirements: none provided. This spec covers one visual style (the primary action);
  more variants need a product decision (decision 7).
- Native element: `<button>`.
- What the native element already does:
  - Role `button`; accessible name from content, `aria-label`, or `aria-labelledby`.
  - Focusable and in the tab order; Enter and Space activate it and fire `click`.
  - `disabled` removes it from the tab order, blocks activation, and exposes the disabled state.
  - `type` (`submit` default, `reset`, `button`), `name`, `value`, and `form*` attributes for
    form submission, plus `popovertarget` / `commandfor` invoker attributes.
  - Forced-colors mode applies `ButtonText` / `ButtonFace` because the semantics are native.
- Where browsers diverge or shadow DOM changes native behavior (all **verify** in Stage 4–5 tests):
  - Inside a shadow root the native `<button>` has no form owner, so its `type`, `name`,
    `value`, and `form*` attributes do nothing (CLAUDE.md section 5, Button row).
  - Whether Enter activates on keydown and Space on keyup in all three engines.
  - Whether `click` still reaches listeners when the user clicks slotted content inside a
    disabled `<button>`, in each engine.
  - What each engine does with focus when a focused button becomes disabled (measured; see
    Focus rules).
  - How a disabled form-associated host (`disabled` attribute, or a disabled `<fieldset>`)
    affects focus and events on the inner button.

## Deviations

| Deviation                                                                                                                                     | Reason                                                                                                                                                                                                                                                   | Source / evidence                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Unavailable state uses native `disabled` on the inner `<button>`, not `aria-disabled="true"`. The button leaves the tab order while disabled. | CLAUDE.md 3.2 (native before ARIA). Native `disabled` exposes the same disabled state, blocks activation without script, and works with `<fieldset disabled>` via `formDisabledCallback`. No focusable-while-disabled mode (decision 5).                 | APG roles section: "When the action is unavailable, aria-disabled is set to true."                                                 |
| Menu button behavior (`aria-haspopup`, `aria-expanded`) is not part of `minnow-button`.                                                       | The APG Button pattern defers to the Menu Button pattern for this. Minnow builds it as Menu Button (backlog #9), which will need a package-internal hook to set these states on the inner `<button>`.                                                    | APG About section: a button is exposed as a menu button when `aria-haspopup` is `menu` or `true`.                                  |
| Description (`aria-describedby`) has no public API in this version.                                                                           | An author's `aria-describedby` IDREF on the host cannot reach the inner `<button>`, and the host has no role to carry it. The fix is the shared description controller planned for Tooltip (backlog #8); see Flagged risks and decision 4.               | APG roles section: "If a description exists, aria-describedby references the element containing it." CLAUDE.md section 5, All row. |
| Focus after activation is not managed by the button.                                                                                          | APG lists focus outcomes by action type (open dialog, close dialog, Apply, wizard step, shortcut). The button cannot know the action; the component that owns it (Dialog, Menu Button, the app) moves focus. The docs page will repeat the APG guidance. | APG Keyboard Interaction section.                                                                                                  |

## Roles, states, and properties

| Item            | Value(s)                          | Set on                                        | Driven by (property / condition)                                                  | APG requirement                                             |
| --------------- | --------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Role            | `button`                          | Shadow `<button part="base">` (implicit)      | Always                                                                            | Element has role `button`                                   |
| Accessible name | Text                              | Shadow `<button>`                             | Slotted default content; `label` → `aria-label` on the shadow `<button>` when set | Name from content, or `aria-label` / `aria-labelledby`      |
| Description     | Text                              | Shadow `<button>` (`ariaDescribedByElements`) | Not in this version; shared controller later                                      | `aria-describedby` if a description exists                  |
| Disabled        | native `disabled`                 | Shadow `<button>`                             | `disabled` property, or form-disabled via `formDisabledCallback`                  | `aria-disabled="true"` when unavailable (see Deviations)    |
| Pressed         | `aria-pressed="true"` / `"false"` | Shadow `<button>`                             | Rendered only when `toggle` is true; value from `pressed`                         | Toggle buttons: `aria-pressed` true when on, false when off |
| Hidden icons    | `aria-hidden="true"`              | Author's slotted icon                         | Author responsibility; documented in docs page                                    | From the IDL example (decorative SVG)                       |
| Host semantics  | none (generic)                    | Host                                          | Never: no `role` or `aria-*` on the host (CLAUDE.md 3.3)                          | n/a                                                         |

## Keyboard

| Key   | Action                                                                                                                                                          | Provided natively?                                                                  | Test                                                                                               |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Enter | Activates the button: fires `click`; submits or resets the form for `type="submit"` / `"reset"`; flips `pressed` and fires `minnow-toggle` when `toggle` is set | Activation and `click`: yes. Form action and toggle: Minnow, in the `click` handler | Real Enter key press on the focused button, in all three engines, for each `type` and for `toggle` |
| Space | Same as Enter                                                                                                                                                   | Same as Enter                                                                       | Real Space key press, same matrix; also asserts the page does not scroll                           |

No other keys. Both rows come from the APG Keyboard Interaction section.

## Focus rules

- Focusable element: the shadow `<button>`. The host uses `delegatesFocus: true`, so
  `host.focus()` focuses the inner button in every engine.
- Pointer and label focus: a click on the host, or activating a `<label for>` that targets it,
  focuses the inner button exactly when the same action would focus a native `<button>` in
  that engine. Chromium and Firefox focus it; WebKit / Safari (default settings) does not
  focus buttons on click or label activation, native or Minnow.
- Tab order: one tab stop, like a native `<button>`; the host has no `tabindex`. Safari leaves
  buttons, native or Minnow, out of the Tab order unless "Press Tab to highlight each item on a
  webpage" is on (or the user presses `Option+Tab`).
- These are platform behaviors, so the focus tests assert parity with a native `<button>` in the
  same engine rather than a fixed outcome. (Wording corrected 2026-11-11 after Stage 5 testing in
  WebKit; the approved behavior, `delegatesFocus` on a native button, is unchanged.)
- On activation: focus stays on the button. Moving focus elsewhere is the owner's job (see
  Deviations); Dialog and Menu Button will restore focus to the button that opened them.
- Disabled: leaves the tab order (native). If the button is focused when it becomes disabled,
  focus drops to `<body>`. Measured in the 2026-11-12 audit (H1): Chromium and Firefox do the
  same for a native `<button>`; WebKit keeps focus on a native button but `minnow-button` loses
  it (known difference). Settled 2026-11-12: match the native control (Switch decision G; CLAUDE.md 3.5 exception):
  the docs page tells authors to move focus before disabling a focused button (decision 5:
  native `disabled` only).
- Removal: if the button is removed while focused, the owner chooses the target; the button
  has no documented target of its own.
- Indicator: `:focus-visible` on `[part='base']`, drawn with `outline` using the focus ring tokens
  (`--minnow-focus-ring-width` / `-offset` / `-color`), at least 3:1 against the surface
  (18.73:1 with the Ink tokens). `outline` survives forced-colors mode.

## Flagged risks

| Source (section 5 row or "new")                                           | Difficulty                                                                                                                                                                                                                                                                                       | Mitigation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Status                                                                                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| All                                                                       | IDREFs cannot cross shadow boundaries: an author's `aria-labelledby` / `aria-describedby` on the host cannot reach the inner `<button>`                                                                                                                                                          | Name: slotted content, plus the `label` string prop as the fallback (section 5 mitigation). Description: element reflection from the shared controller, which points outward (shadow → light DOM, in scope). Deferred to Tooltip (backlog #8)                                                                                                                                                                                                                                                                                            | Name: designed. Description: deferred (decision 4)                                               |
| Button                                                                    | Shadow `<button>` cannot submit the host's form                                                                                                                                                                                                                                                  | Host is form-associated (`static formAssociated = true`). On click: `type="submit"` → `internals.form.requestSubmit()`; `type="reset"` → `internals.form.reset()`. The inner `<button>` always renders `type="button"` so it never has its own default action                                                                                                                                                                                                                                                                            | Designed                                                                                         |
| Button                                                                    | No implicit (Enter) submission: Enter in a text field only finds native submit buttons                                                                                                                                                                                                           | Minnow text-entry components handle Enter themselves and call `form.requestSubmit()` (section 5). Native `<input>` fields in a form whose only submit button is `minnow-button` may not submit on Enter; record that in the docs page (**verify** per engine)                                                                                                                                                                                                                                                                            | Documented; nothing to build in Button                                                           |
| Button (detail of the row above)                                          | Submitter data is lost. `requestSubmit()` with no submitter leaves the button's `name` / `value` out of the form data and sets `event.submitter` to `null`. `requestSubmit(submitter)` only accepts a native submit button, and passing a custom element throws (docs/guides/shadow-dom-a11y.md) | Decision 3, option A: when `type="submit"` and `name` is non-empty, call `internals.setFormValue(value)` just before `form.requestSubmit()` and `internals.setFormValue(null)` right after, so `name=value` is in the form data only for this submission. Known limits, to document: `event.submitter` is `null`; `form*` overrides are not supported. Stage 7 tests: native navigation submit, `new FormData(form)` inside a `submit` listener, a canceled `submit` (value must still be cleared), and a form with two `minnow-button`s | Decided (A); **verify** form data in all three engines                                           |
| New                                                                       | Native invoker attributes (`popovertarget`, `commandfor`, `formaction`, `formmethod`, `formnovalidate`, `formtarget`, `formenctype`) do nothing on a shadow `<button>`: IDREF targets are out of scope and there is no form owner                                                                | Not supported (decision 3 chose option A, which cannot pass `form*` overrides); documented as a limitation. To add to CLAUDE.md section 5 at Stage 10                                                                                                                                                                                                                                                                                                                                                                                    | Open: add to section 5 in the Button PR                                                          |
| New                                                                       | Disabled button and events: clicks on slotted content or host padding may still dispatch `click` to listeners on the host while disabled (**verify**)                                                                                                                                            | Host listens for `click` in the capture phase and stops it when `disabled` or form-disabled; covered by a Stage 7 test in all three engines                                                                                                                                                                                                                                                                                                                                                                                              | Designed, pending verification                                                                   |
| New                                                                       | Focus lost when a focused button becomes disabled (CLAUDE.md 3.5)                                                                                                                                                                                                                                | Document the author responsibility (decision 5: native `disabled` only, no focusable-disabled mode)                                                                                                                                                                                                                                                                                                                                                                                                                                      | Settled (CLAUDE.md 3.5 exception, 2026-11-12); WebKit difference from a native button documented |
| Checkbox, Switch, Tabs, Accordion, Dialog, Tooltip, Menu Button, Combobox | n/a                                                                                                                                                                                                                                                                                              | Not this pattern. Tooltip and Menu Button will depend on Button's description and `aria-haspopup` / `aria-expanded` hooks                                                                                                                                                                                                                                                                                                                                                                                                                | n/a                                                                                              |

## Semantics placement decision

- Branch: **A, native element in the shadow root.** `minnow-button` renders
  `<button part="base" type="button">` in its shadow root.
- Why: HTML has a native `<button>` that already provides the role, accessible name from
  content, focus, Enter / Space activation, the disabled state, and forced-colors system
  colors (CLAUDE.md 3.2, 3.3). Branch B would rebuild all of that with ARIA. The one thing
  shadow placement breaks, form submission, is covered by the section 5 Button mitigation.
  This is also the Branch A example in docs/guides/shadow-dom-a11y.md section 2.
- Accessible name source(s), in order of precedence:
  1. `label` property → `aria-label` on the shadow `<button>` (for icon-only buttons; it
     replaces the content name, as `aria-label` does natively).
  2. Slotted content (default, `start`, and `end` slots), which counts as the inner button's
     content for name computation.
  - An author's `aria-label` / `aria-labelledby` attribute on the host is not forwarded in this
    version. The docs page will point to `label`.
- Cross-tree relationships:
  - Name: none (slotted content and `aria-label` are both on the shadow `<button>`).
  - Description: shadow `<button>` → light-DOM description element, through
    `ariaDescribedByElements` (shadow → ancestor tree, in scope). Deferred.
  - Form: host → owning `<form>` through `ElementInternals.form` (not an IDREF).
  - Host `form` attribute (`<minnow-button form="f1">`): handled by the browser for
    form-associated custom elements, since the host is in the light DOM (**verify**).

## API

### Properties and attributes

| Property   | Attribute        | Type                                                                  | Default     | Reflects      | Native equivalent                               | Description                                                                                                                                                                                                                                                                                            |
| ---------- | ---------------- | --------------------------------------------------------------------- | ----------- | ------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `type`     | `type`           | `'submit' \| 'reset' \| 'button'`                                     | `'button'`  | Yes           | `button.type`                                   | What a click does in a form. Default is `'button'`, unlike native `'submit'` (decision 1): submitting needs an explicit `type="submit"`. Has no effect outside a form. As natively, the value ignores case and an unknown value reads as the default (fixed 2026-12-05). The default is not reflected. |
| `disabled` | `disabled`       | `boolean`                                                             | `false`     | Yes           | `button.disabled`                               | Disables the button: removes it from the tab order, blocks activation, styles it as disabled.                                                                                                                                                                                                          |
| `name`     | `name`           | `string`                                                              | `''`        | Yes           | `button.name`                                   | Name sent with the form data when this button submits the form (decision 3, option A).                                                                                                                                                                                                                 |
| `value`    | `value`          | `string`                                                              | `''`        | Yes           | `button.value`                                  | Value sent with `name` when this button submits the form (decision 3, option A).                                                                                                                                                                                                                       |
| `label`    | `label`          | `string \| undefined`                                                 | `undefined` | No            | none (maps to `aria-label` on the inner button) | Accessible name when the visible content is not enough, e.g. icon-only buttons. String fallback from CLAUDE.md section 5, All row.                                                                                                                                                                     |
| `toggle`   | `toggle`         | `boolean`                                                             | `false`     | Yes (styling) | none                                            | Makes this a toggle button: renders `aria-pressed` and flips `pressed` on activation.                                                                                                                                                                                                                  |
| `pressed`  | `pressed`        | `boolean`                                                             | `false`     | Yes (styling) | none (ARIA `aria-pressed`)                      | Toggle state. Ignored unless `toggle` is true. Setting it in code does not fire an event.                                                                                                                                                                                                              |
| `variant`  | `variant`        | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger'`        | `'default'` | Yes (styling) | none                                            | Appearance only (decision 11). An unknown value reads as `default` and warns once per page.                                                                                                                                                                                                            |
| `size`     | `size`           | `'xs' \| 's' \| 'm' \| 'l' \| 'xl' \| 'small' \| 'medium' \| 'large'` | `'m'`       | Yes (styling) | none                                            | Block size, inline padding, gap, and text size (decision 12). An unknown value reads as `m` and warns once per page.                                                                                                                                                                                   |
| `pill`     | `pill`           | `boolean`                                                             | `false`     | Yes (styling) | none                                            | Fully rounds the ends. Wins over `--minnow-button-radius` (decision 9).                                                                                                                                                                                                                                |
| `form`     | none (read-only) | `HTMLFormElement \| null`                                             | n/a         | n/a           | `button.form`                                   | The owning form, from `ElementInternals.form`.                                                                                                                                                                                                                                                         |

The host's `form` _attribute_ (to associate with a form by ID) is handled by the platform for
form-associated custom elements, so it needs no property of its own (**verify** in Stage 7).

Not included: `formaction`, `formenctype`, `formmethod`, `formnovalidate`, `formtarget`,
`popovertarget`, `popovertargetaction`, `command`, `commandfor`, `autofocus` handling, and any
`href` or link mode (APG: buttons do actions, links navigate; use `<a>`). See Flagged risks.

### Events

| Event                                 | Detail type            | Cancelable | Fired when                                                                                                                                                                                              |
| ------------------------------------- | ---------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `click` (native)                      | n/a                    | n/a        | Passes through from the shadow `<button>` (composed); not re-emitted. Not dispatched while disabled. Canceling it cancels the toggle and form action; `el.click()` on the host activates (decision 10). |
| `focus` / `blur` / `keydown` (native) | n/a                    | n/a        | Pass through; not re-emitted.                                                                                                                                                                           |
| `minnow-toggle`                       | `{ pressed: boolean }` | No         | The user activates a button with `toggle` set (click, Enter, or Space), after `pressed` has changed. Not fired for programmatic changes.                                                                |

Form `submit` and `reset` events are fired by the form itself, as with a native button.

### Slots

| Slot      | Purpose                                   | Notes                                                                                                                     |
| --------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| (default) | Button label content                      | Main source of the accessible name. For a toggle, the label must not change with state (APG).                             |
| `start`   | Leading adornment, e.g. an icon           | Rendered before the label in reading direction (RTL-aware). Decorative icons need `aria-hidden="true"` (APG IDL example). |
| `end`     | Trailing adornment, e.g. an icon or count | Same as `start`, after the label.                                                                                         |

### Parts

| Part    | Element                            | Description                                     |
| ------- | ---------------------------------- | ----------------------------------------------- |
| `base`  | `<button>`                         | The native button; the root of the shadow tree. |
| `start` | `<span>` wrapping the `start` slot | Leading adornment container.                    |
| `label` | `<span>` wrapping the default slot | Label container.                                |
| `end`   | `<span>` wrapping the `end` slot   | Trailing adornment container.                   |

### Tokens

| Component token                        | Semantic fallback                    | Used for                                                                                                                                                                |
| -------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--minnow-button-bg`                   | `--minnow-color-action-bg`           | Background                                                                                                                                                              |
| `--minnow-button-bg-hover`             | `--minnow-color-action-bg-hover`     | Background on hover                                                                                                                                                     |
| `--minnow-button-bg-active`            | `--minnow-color-action-bg-pressed`   | Background while being pressed (`:active`)                                                                                                                              |
| `--minnow-button-bg-pressed`           | `--minnow-color-action-bg-pressed`   | Background of a toggle when `pressed`                                                                                                                                   |
| `--minnow-button-fg`                   | `--minnow-color-action-fg`           | Text and `currentColor` icons                                                                                                                                           |
| `--minnow-button-bg-disabled`          | `--minnow-color-disabled-bg`         | Background when disabled                                                                                                                                                |
| `--minnow-button-fg-disabled`          | `--minnow-color-disabled-fg`         | Text when disabled                                                                                                                                                      |
| `--minnow-button-padding-block`        | `--minnow-space-1` (none at `xs`)    | Block padding                                                                                                                                                           |
| `--minnow-button-line-height`          | `--minnow-type-label-md-line-height` | Label line height (decision 12, amended)                                                                                                                                |
| `--minnow-button-padding-inline`       | `--minnow-space-4`                   | Inline padding                                                                                                                                                          |
| `--minnow-button-gap`                  | `--minnow-space-2`                   | Space between `start`, label, and `end`                                                                                                                                 |
| `--minnow-button-radius`               | `--minnow-radius-button`             | Corner radius                                                                                                                                                           |
| `--minnow-button-font-weight`          | `--minnow-font-weight-medium`        | Label weight                                                                                                                                                            |
| `--minnow-button-focus-ring-color`     | `--minnow-focus-ring-color`          | Focus outline color                                                                                                                                                     |
| `--minnow-button-focus-ring-width`     | `--minnow-focus-ring-width`          | Focus outline width                                                                                                                                                     |
| `--minnow-button-focus-ring-offset`    | `--minnow-focus-ring-offset`         | Focus outline offset                                                                                                                                                    |
| `--minnow-button-min-size`             | `--minnow-target-size-min`           | Minimum block and inline size for the 24×24 CSS px target (CLAUDE.md 3.6). The semantic token was added to `tokens.css` in Stage 6 (decision 6).                        |
| `--minnow-button-border-width`         | `--minnow-border-width`              | Border width. The border is transparent by default; it gives the button an edge in forced colors and sets the width of the pressed ring. Added in Stage 6 (decision 8). |
| `--minnow-button-border-color`         | none (`transparent`)                 | Border color. Set to `ButtonBorder` in forced colors. Added in Stage 6 (decision 8).                                                                                    |
| `--minnow-button-border-color-pressed` | `--minnow-color-action-fg`           | Inner ring on a pressed toggle, so pressed differs by more than background color. Added in Stage 6 (decision 8).                                                        |

Forced colors (`@media (forced-colors: active)`): the native `<button>` already gets
`ButtonText` / `ButtonFace`. Set `--minnow-button-bg-pressed: Highlight` with `HighlightText`
text for a pressed toggle (state otherwise shown only by background), and
`--minnow-button-fg-disabled: GrayText`, and `--minnow-button-border-color: ButtonBorder` so the
button has a visible edge. Do not use `forced-color-adjust: none`.

Contrast with the Ink tokens (from `src/tokens/tokens.css`, light theme): fg on bg 18.73:1,
on hover 14.35:1, on active / pressed 10.86:1, disabled 4.65:1. A pressed toggle also shows an
inner ring in `--minnow-button-border-color-pressed` (white on the pressed background, 10.86:1),
so pressed differs by more than color alone. Background, border, and text colors ease over
`--minnow-motion-duration-short`, which is 0s under `prefers-reduced-motion: reduce`.

### Form behavior

- Form-associated: **yes** (`static formAssociated = true`). The button has submit and reset
  behavior (CLAUDE.md section 6, Forms).
- Value submitted: none by default (`setFormValue(null)`). When this button submits the form
  and `name` is non-empty, `name=value` is set with `internals.setFormValue(value)` just before
  `form.requestSubmit()` and cleared right after (decision 3, option A), so it appears only for
  that submission, as natively. `event.submitter` is `null`.
- Validity: none. Buttons are not validated natively; `setValidity` is never called.
- `formDisabledCallback(disabled)`: stores a form-disabled flag that disables the inner
  `<button>` exactly like `disabled`, without changing the public `disabled` property (a
  `<fieldset disabled>` does not set `disabled` on native buttons either).
- `formResetCallback`: no-op. Native buttons hold no value to reset, and `pressed` is not form
  state (**decision**: a toggle's `pressed` survives form reset, as `aria-pressed` would).
- `formStateRestoreCallback`: no-op (no submitted state to restore).

## Reviewer decisions

Recorded 2026-11-11 with the Stage 2 approval.

1. **Default `type`:** `'button'`. Differs from the native default (`'submit'`); the name and
   values still mirror native. Docs must show `type="submit"` for submit buttons.
2. **Toggle:** included in this version (`toggle`, `pressed`, `minnow-toggle`).
3. **Submitter `name` / `value`:** option A, `setFormValue` around `requestSubmit()`.
   `event.submitter` is `null` and `form*` overrides are not supported.
4. **Description:** deferred to the Tooltip build (shared description controller).
5. **Disabled:** native `disabled` only; no focusable-while-disabled mode.
6. **Target size:** add a semantic `--minnow-target-size-min` to `tokens.css` in Stage 6.
7. **Variants:** primary only for now. Superseded by decision 11.
8. **Border tokens** (approved during Stage 6, 2026-11-11): add `--minnow-button-border-width`,
   `--minnow-button-border-color`, and `--minnow-button-border-color-pressed`, plus the global
   `--minnow-scale-border-width-*` and semantic `--minnow-border-width` tokens, so forced colors
   gets a visible edge and the pressed state is not shown by color alone.

9. **Pill** (approved 2026-12-05, from the owner's request): a reflected boolean `pill` that
   sets `border-radius: var(--minnow-radius-full)` on the base, over `--minnow-button-radius`,
   because the attribute is the explicit request.
10. **Click behavior** (fixed 2026-12-05): the action (toggle, then submit or reset) waits until
    the click has reached the page's listeners, so `preventDefault()` cancels it as on a native
    button. It runs from a one-time `window` listener, synchronously within the dispatch; a click
    whose propagation was stopped is settled by a timer after dispatch and still acts (as
    natively). A click aimed at the host (`el.click()`, `<label for>`) is replaced by a click on
    the inner button (Checkbox's rule), so `.click()` activates. Page `click` listeners now read
    `pressed` before it changes; `minnow-toggle` still fires after.

11. **Variants** (approved 2026-12-05 by the owner; CLAUDE.md section 6 amended): `variant` =
    `default` (the unattributed base: a dark button, `--minnow-color-neutral-solid-*`) |
    `primary` (the action color, the old default) | `success` | `warning` | `danger` (new
    `--minnow-color-<tone>-solid-*` tokens). Emphasis and tone share one attribute for Button, an
    exception to "one attribute per axis". The default changed from green to dark, allowed
    because the package is unreleased (0.0.0). Primary and success both use the green action hue
    (green-600 light, green-500 dark), so they look the same; the owner chose this mapping. Every
    fill meets 4.5:1 with its text in both themes (tokens.css contrast table). Menu Button shares
    Button's styles, so its trigger is dark too; Carousel's
    previous, next, and rotation buttons fall back to the neutral solid tokens to match.
12. **Size** (approved 2026-12-05 by the owner; CLAUDE.md section 6 amended): `size` = `xs`
    (24px) | `s` (32px) | `m` (40px, default) | `l` (48px) | `xl` (56px), plus the aliases
    `small`, `medium`, `large` for `s`, `m`, `l`. Each step sets the minimum block size
    (`--minnow-size-control-*`), inline padding, gap, and text size (`--minnow-font-size-xs`,
    `-sm`, `-lg`, `-xl`); `m` inherits the page's font size, so the CLAUDE.md section 4 rule
    still holds at the default. `xs` is the 24px target floor (CLAUDE.md 3.6).
    **Amended 2026-12-05 (fixed after the Menu Button audit):** with `font: inherit`, the label
    took the page's line height, so on the docs site (1.65) `xs` was 30px and `s` 33px, and with
    a line height of 2 even `m` grew past 40px. A native button resets its line height. The label
    now uses `--minnow-button-line-height`, falling back to the label role's
    `--minnow-type-label-md-line-height` (1.25, CLAUDE.md section 4's type-role rule), and `xs`
    has no block padding (12px text at 1.25 plus a 1px border leaves none in 24px). Every step
    keeps its height under `line-height: 2` (tested); Menu Button gets the same through Button's
    styles.

## Fixes from the 2026-12-05 audit

Behavior fixes, no API change:

- A disabled pressed toggle showed the pressed fill under disabled text (1.19:1 light, 1.49:1
  dark, measured). The disabled rule now outranks the pressed rule; the inner ring stays, in the
  disabled text color. In forced colors it is GrayText on ButtonFace with a GrayText ring, not
  Highlight (tested).
- Defaults are not reflected (`useDefault`): a button no longer gets `type`, `value`, `variant`,
  `size`, or `name` attributes nobody wrote, and an unknown `variant` or `size` stays as the author
  wrote it (tested; CLAUDE.md section 5, reflected properties).
- `type` ignores case and reads an unknown value as `'button'`, so `type="SUBMIT"` submits
  (tested).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-11 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. Create `demos/button-example.html` from the "Plain HTML setup" page in
   `button.docs.md`, and paste **all** examples from that file into `<main>`, in order.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/button-example.html`.
4. Reload the page before each pairing so toggle states start from their defaults.

### How to read "Expected"

"Must convey" lists the name, role, and state the screen reader has to communicate. Exact
wording differs between screen readers and versions, so record what is actually spoken. A row
passes when every item in "Must convey" is announced and nothing extra or wrong is announced
(for example a duplicate button, an unlabeled group, or the hidden icon text).

### Scenarios (same for every pairing)

| #   | Element (example)                  | Must convey                                                                                                                                      |
| --- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | "Say hello" (default)              | Name "Say hello"; role button; no state. Exactly one button, not a group plus a button.                                                          |
| S2  | "Say hello", activate              | Activation works by the pairing's activation gesture; the alert dialog opens and is announced.                                                   |
| S3  | Close icon button (icon-only)      | Name "Close"; role button. The icon is not read.                                                                                                 |
| S4  | "+ New message" (adornments)       | Name "New message"; the "+" is not read.                                                                                                         |
| S5  | "Inbox 3" (adornments)             | Name "Inbox 3"; role button.                                                                                                                     |
| S6  | "Mute" (toggle), initial           | Name "Mute"; role toggle button; state not pressed.                                                                                              |
| S7  | "Mute", activate once              | State change to pressed is announced; name stays "Mute"; the "Muted" status text changes (it is not a live region, so it need not be announced). |
| S8  | "Mute", activate again             | State change to not pressed is announced.                                                                                                        |
| S9  | "Bold" (toggle, initially pressed) | Name "Bold"; role toggle button; state pressed.                                                                                                  |
| S10 | "Unavailable" (disabled)           | Name "Unavailable"; role button; state unavailable / dimmed. Reachable by reading (virtual cursor), skipped by Tab.                              |
| S11 | "Ship" (disabled by fieldset)      | Name "Ship"; role button; state unavailable / dimmed. The fieldset is announced as a group named "Shipping" when entering it.                    |
| S12 | Disabled "Bold" (toggle-disabled)  | Name "Bold"; role toggle button; state pressed and unavailable / dimmed.                                                                         |
| S13 | "Buy" (submit), activate           | Form submits: the result text shows `item=Coffee&action=buy`. Focus stays on "Buy" (re-read the focused element).                                |
| S14 | Buttons list / rotor               | The pairing's list of buttons shows every button once, with the names above.                                                                     |
| S15 | Arabic button (rtl)                | Name "رسالة جديدة" in Arabic (if an Arabic voice is installed); the "+" is not read.                                                             |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode.

| #   | Steps                                                                                       | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Press `B` (next button) until "Say hello"; then press `Tab` from the page start to reach it |                     |        |
| S2  | With "Say hello" focused, press `Enter`; dismiss; press `Space`                             |                     |        |
| S3  | Press `B` to reach the Close button                                                         |                     |        |
| S4  | Press `B` to "New message"                                                                  |                     |        |
| S5  | Press `B` to "Inbox"                                                                        |                     |        |
| S6  | Press `B` to "Mute"                                                                         |                     |        |
| S7  | `Tab` to "Mute" (focus mode); press `Space`                                                 |                     |        |
| S8  | Press `Space` again                                                                         |                     |        |
| S9  | Press `B` to "Bold"                                                                         |                     |        |
| S10 | Arrow down to "Unavailable"; then `Tab` past the previous button and confirm it is skipped  |                     |        |
| S11 | Arrow into the Shipping fieldset and to "Ship"                                              |                     |        |
| S12 | Arrow to the disabled "Bold"                                                                |                     |        |
| S13 | `Tab` to "Buy"; press `Enter`; press `NVDA+Tab` to re-read focus                            |                     |        |
| S14 | Press `NVDA+F7`, choose "Buttons"                                                           |                     |        |
| S15 | Press `B` to the Arabic button                                                              |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage" for the `Tab` steps (Safari
skips buttons on `Tab` by default; `Option+Tab` also works). `VO` = `Control+Option`.

| #   | Steps                                                                       | Actual announcement | Result |
| --- | --------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Right Arrow` to "Say hello"; then `Tab` to it                           |                     |        |
| S2  | With "Say hello" focused, press `VO+Space`; dismiss; press `Space`; `Enter` |                     |        |
| S3  | `VO+Right Arrow` to the Close button                                        |                     |        |
| S4  | `VO+Right Arrow` to "New message"                                           |                     |        |
| S5  | `VO+Right Arrow` to "Inbox"                                                 |                     |        |
| S6  | `VO+Right Arrow` to "Mute"                                                  |                     |        |
| S7  | Press `VO+Space`                                                            |                     |        |
| S8  | Press `VO+Space` again                                                      |                     |        |
| S9  | `VO+Right Arrow` to "Bold"                                                  |                     |        |
| S10 | `VO+Right Arrow` to "Unavailable"; `Tab` past it and confirm it is skipped  |                     |        |
| S11 | `VO+Right Arrow` into the Shipping group and to "Ship"                      |                     |        |
| S12 | `VO+Right Arrow` to the disabled "Bold"                                     |                     |        |
| S13 | Focus "Buy"; `VO+Space`; `VO+F3` to describe the focused item               |                     |        |
| S14 | `VO+U`, rotate to "Form Controls" or "Buttons"                              |                     |        |
| S15 | `VO+Right Arrow` to the Arabic button                                       |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari
(use the computer's LAN address instead of `localhost`).

| #   | Steps                                                         | Actual announcement | Result |
| --- | ------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe right until "Say hello"                                 |                     |        |
| S2  | Double-tap; dismiss the alert                                 |                     |        |
| S3  | Swipe right to the Close button                               |                     |        |
| S4  | Swipe right to "New message"                                  |                     |        |
| S5  | Swipe right to "Inbox"                                        |                     |        |
| S6  | Swipe right to "Mute"                                         |                     |        |
| S7  | Double-tap                                                    |                     |        |
| S8  | Double-tap again                                              |                     |        |
| S9  | Swipe right to "Bold"                                         |                     |        |
| S10 | Swipe right to "Unavailable"; double-tap does nothing         |                     |        |
| S11 | Swipe right to "Ship"                                         |                     |        |
| S12 | Swipe right to the disabled "Bold"                            |                     |        |
| S13 | Double-tap "Buy"; swipe left and right to check focus returns |                     |        |
| S14 | Rotor (two-finger rotate) to "Buttons"; swipe down through it |                     |        |
| S15 | Swipe right to the Arabic button                              |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                | How to check                                                                                                                                                                                                                | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states | Every example renders; default, hover (pointer devices), active (hold mouse down), pressed toggle (darker fill plus inner ring), disabled, and fieldset-disabled look distinct.                                             |        |      |         |                |              |
| Keyboard             | Focus each button; `Enter` and `Space` activate it; `Space` does not scroll the page; disabled buttons do nothing.                                                                                                          |        |      |         |                |              |
| Tab order            | `Tab` through the page: each enabled button is one stop, disabled ones are skipped. Compare with a native `<button>` (Safari skips both unless its Tab setting is on).                                                      |        |      |         |                |              |
| Focus visible        | Keyboard focus shows a clear outline offset from the button on every example, including the pressed toggle and the themed (red) button. Mouse clicks do not leave an outline.                                               |        |      |         |                |              |
| Target size          | The icon-only button is at least 24×24 CSS px (DevTools box model).                                                                                                                                                         |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. Buttons have a visible border; pressed toggle uses the highlight color; disabled text is gray. Safari: record "n/a" if the platform has no forced-colors mode. |        |      |         |                |              |
| RTL                  | The Arabic example: "+" on the right; text right-aligned; focus outline intact.                                                                                                                                             |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px wide: no clipped text, no horizontal scrolling caused by a button; labels wrap instead of overflowing.                                                         |        |      |         |                |              |
| Reduced motion       | Turn on the OS "reduce motion" setting: color changes are instant (they ease over 120ms otherwise).                                                                                                                         |        |      |         |                |              |
| Touch                | On touch devices, tapping a button does not leave a hover color behind.                                                                                                                                                     |        |      |         |                |              |
| Form behavior        | "Buy" shows `item=Coffee&action=buy`, "Save for later" shows `action=save`; "Reset" restores "Ada"; "Search" (form attribute) navigates to `/?q=…`.                                                                         |        |      |         |                |              |

Defects and workarounds: <list, or "none">
