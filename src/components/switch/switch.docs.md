# Switch

`<minnow-switch>` turns a setting on or off. It implements the
[WAI-ARIA APG Switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/): the element
itself has the `switch` role, so screen readers that support it announce "on" or "off" rather
than "checked". Space and Enter toggle it. It takes part in forms like a native checkbox.

Specification and design decisions: [`switch.spec.md`](./switch.spec.md).

```html
<!-- example: hero -->
<div class="mn-border mn-rounded--md mn-width--full" style="padding: 1rem 1.25rem">
  <fieldset class="mn-reset-fieldset mn-stack mn-gap--3 mn-align--stretch mn-nowrap">
    <legend class="mn-weight--strong">Connections</legend>
    <p class="mn-fg--subtle mn-text--sm" style="margin: 0">Changes apply at once.</p>
    <minnow-switch name="wifi" checked label="Wi-Fi"></minnow-switch>
    <minnow-switch name="bluetooth" label="Bluetooth"></minnow-switch>
    <minnow-switch name="location" checked label="Location services"></minnow-switch>
  </fieldset>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/switch'; // registers <minnow-switch>
```

```html
<minnow-switch name="notifications" label="Notifications"></minnow-switch>
```

Give the switch its label with `label`, or as text inside the element when it needs markup (the
text wins). It names the switch, and clicking it toggles the switch. Keep the label the same in both states: "Notifications", not "Turn notifications on".

### Switch or checkbox?

Both are two-state controls; choose by what the user is doing.

- **Switch:** the change takes effect immediately, like a light switch. "Dark mode",
  "Wi-Fi", "Notifications". Screen readers announce "on" / "off".
- **Checkbox:** the user makes a selection that is submitted or confirmed later, chooses
  several items from a list, or agrees to something. "I accept the terms", "Lettuce, Tomato".
  It can also show a mixed state for a partly selected group; a switch cannot.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Off (default)

```html
<!-- example: default -->
<minnow-switch label="Notifications"></minnow-switch>
```

### On by default

The `checked` attribute sets the starting state, as on a native checkbox. The live state is the
`checked` property; the attribute does not change when the user toggles, and a form reset goes
back to it.

```html
<!-- example: checked -->
<minnow-switch checked label="Wi-Fi"></minnow-switch>
```

### Disabled

A disabled switch cannot be toggled, is removed from the tab order, and is left out of the
form data. The thumb still shows whether it is on or off.

```html
<!-- example: disabled -->
<div class="mn-border mn-rounded--md mn-width--full" style="padding: 1rem 1.25rem">
  <fieldset class="mn-reset-fieldset mn-stack mn-gap--3 mn-align--stretch mn-nowrap">
    <legend class="mn-weight--strong">Device</legend>
    <minnow-switch disabled label="Airplane mode"></minnow-switch>
    <minnow-switch disabled checked label="Location services"></minnow-switch>
    <p class="mn-fg--subtle mn-text--sm" style="margin: 0">Managed by your organization.</p>
  </fieldset>
</div>
```

### Required, in a form

The form data has `name=value` only while the switch is on. `value` defaults to `on`.
`required` stops the form from submitting until the switch is on; the browser shows its usual
message next to the switch.

```html
<!-- example: form -->
<form id="sharing">
  <minnow-switch
    name="consent"
    required
    label="Share diagnostics with the support team"
  ></minnow-switch>
  <minnow-switch name="updates" value="beta" label="Get beta updates"></minnow-switch>
  <minnow-button type="submit">Save</minnow-button>
  <minnow-button type="reset">Reset</minnow-button>
</form>
<output id="sharing-result"></output>
<script>
  {
    const form = document.querySelector('#sharing');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new URLSearchParams(new FormData(form)).toString();
      document.querySelector('#sharing-result').textContent = data;
    });
  }
</script>
```

### A group of switches

Group related switches in a `<fieldset>` with a `<legend>`; screen readers announce the legend
as the group name. A `<fieldset disabled>` disables every switch in it.

```html
<!-- example: group -->
<fieldset>
  <legend>Environmental controls</legend>
  <minnow-switch name="lights" value="living-room" label="Living room lights"></minnow-switch>
  <minnow-switch name="lights" value="outdoor" checked label="Outdoor lights"></minnow-switch>
</fieldset>
```

### Reacting to changes

`input` and then `change` fire after each toggle by the user (click, Space, Enter, or a label),
with `checked` already updated. They do not fire when your code sets `checked`.

```html
<!-- example: change-event -->
<style>
  .theme-preview {
    padding: 1rem;
    border: 1px solid var(--minnow-color-border);
    border-radius: var(--minnow-radius-md);
    background: var(--minnow-color-surface);
    color: var(--minnow-color-text);
  }
  .theme-preview.dark {
    background: var(--minnow-color-surface-inverse);
    color: var(--minnow-color-text-inverse);
  }
</style>
<div class="mn-cluster mn-gap--4">
  <minnow-switch id="dark-mode" label="Dark mode"></minnow-switch>
  <div id="theme-preview" class="theme-preview">
    <span class="mn-text--xl">Aa</span>
    <span id="dark-mode-status">Preview: light</span>
  </div>
</div>
<script>
  {
    const control = document.querySelector('#dark-mode');
    control.addEventListener('change', () => {
      document.querySelector('#theme-preview').classList.toggle('dark', control.checked);
      document.querySelector('#dark-mode-status').textContent =
        `Preview: ${control.checked ? 'dark' : 'light'}`;
    });
  }
</script>
```

### No visible label

When the meaning is clear from the layout, for example a row in a settings table, give the
switch a `label` and hide it with `hide-label`: it stays the switch's accessible name.

```html
<!-- example: label-prop -->
<table>
  <thead>
    <tr>
      <th scope="col">Device</th>
      <th scope="col">Power</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Kitchen speaker</td>
      <td><minnow-switch label="Kitchen speaker power" hide-label checked></minnow-switch></td>
    </tr>
    <tr>
      <td>Garage door</td>
      <td><minnow-switch label="Garage door power" hide-label></minnow-switch></td>
    </tr>
  </tbody>
</table>
```

### Label elsewhere on the page

A `<label for>` that points at the switch names it and toggles it. So do `aria-labelledby`
and `aria-describedby` on the element.

```html
<!-- example: external-label -->
<p>
  <label for="bluetooth">Bluetooth</label>
  <minnow-switch id="bluetooth" aria-describedby="bluetooth-hint"></minnow-switch>
</p>
<p id="bluetooth-hint">Turning Bluetooth off disconnects your headphones.</p>
```

### Theming with tokens

Set component tokens on the element or any ancestor. See `docs/guides/theming.md`.

```html
<!-- example: theming-tokens -->
<style>
  .large-green {
    --minnow-switch-track-bg-checked: #15803d;
    --minnow-switch-track-bg-checked-hover: #166534;
    --minnow-switch-track-inline-size: 2.75rem;
    --minnow-switch-track-block-size: 1.5rem;
    --minnow-switch-thumb-size: 1.125rem;
    --minnow-switch-border-width: 2px;
  }
</style>
<minnow-switch class="large-green" checked label="Auto-save"></minnow-switch>
```

When you change colors, check that the thumb has at least 3:1 against the track, and the track
border at least 3:1 against the page, in both states.

### Theming with parts

Use `::part` for properties no token covers.

```html
<!-- example: theming-parts -->
<style>
  minnow-switch.bold::part(label) {
    font-weight: 600;
  }
</style>
<minnow-switch class="bold" label="Do not disturb"></minnow-switch>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property            | Attribute  | Type                      | Default     | Description                                                                                                   |
| ------------------- | ---------- | ------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| `checked`           | none       | `boolean`                 | `false`     | Live on/off state.                                                                                            |
| `defaultChecked`    | `checked`  | `boolean`                 | `false`     | Starting state, restored on form reset.                                                                       |
| `disabled`          | `disabled` | `boolean`                 | `false`     | Blocks toggling; leaves the tab order, the form data, and validation.                                         |
| `required`          | `required` | `boolean`                 | `false`     | Must be on for the form to submit.                                                                            |
| `name`              | `name`     | `string`                  | `''`        | Form field name.                                                                                              |
| `value`             | `value`    | `string`                  | `'on'`      | Value submitted with `name` when on.                                                                          |
| `label`             | `label`    | `string \| undefined`     | `undefined` | Visible label as text; the text in the element wins (markup). `hide-label` hides it and keeps it as the name. |
| `form`              | none       | `HTMLFormElement \| null` | n/a         | Read-only. The owning form. Use the `form` attribute to associate by ID.                                      |
| `labels`            | none       | `NodeList`                | n/a         | Read-only. Associated `<label>` elements.                                                                     |
| `validity`          | none       | `ValidityState`           | n/a         | Read-only. Current validity.                                                                                  |
| `validationMessage` | none       | `string`                  | n/a         | Read-only. The browser's validation message.                                                                  |
| `willValidate`      | none       | `boolean`                 | n/a         | Read-only. `false` while disabled.                                                                            |

Methods: `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`, as on a native
checkbox, and `click()`, which toggles the switch.

### Events

| Event    | Fired when                                                                              |
| -------- | --------------------------------------------------------------------------------------- |
| `input`  | The user toggled the switch. A plain `Event` that bubbles and is composed, as natively. |
| `change` | After `input`. A plain `Event` that bubbles and is not composed, as natively.           |

`click`, `focus`, `blur`, `keydown`, `keyup`, and `invalid` fire on the element. `click` does not
reach listeners while the switch is disabled.

### Slots

| Slot      | Description                                                   |
| --------- | ------------------------------------------------------------- |
| (default) | Label text. Names the switch; clicking it toggles the switch. |

### Parts

| Part    | Description                                                |
| ------- | ---------------------------------------------------------- |
| `base`  | Lays out the track and the label text; the pointer target. |
| `track` | The switch graphic's container.                            |
| `thumb` | The knob: at inline-start when off, inline-end when on.    |
| `label` | Container for the default slot.                            |

### CSS custom properties

| Token                                    | Falls back to                    |
| ---------------------------------------- | -------------------------------- |
| `--minnow-switch-track-inline-size`      | `--minnow-space-8`               |
| `--minnow-switch-track-block-size`       | `--minnow-control-size`          |
| `--minnow-switch-thumb-size`             | `--minnow-space-3`               |
| `--minnow-switch-radius`                 | `--minnow-radius-full`           |
| `--minnow-switch-border-width`           | `--minnow-border-width`          |
| `--minnow-switch-border-color`           | `--minnow-color-border`          |
| `--minnow-switch-border-color-hover`     | `--minnow-color-action-bg`       |
| `--minnow-switch-track-bg`               | `--minnow-color-surface`         |
| `--minnow-switch-track-bg-checked`       | `--minnow-color-action-bg`       |
| `--minnow-switch-track-bg-checked-hover` | `--minnow-color-action-bg-hover` |
| `--minnow-switch-thumb-bg`               | `--minnow-color-border`          |
| `--minnow-switch-thumb-bg-checked`       | `--minnow-color-action-fg`       |
| `--minnow-switch-fg`                     | `--minnow-color-text`            |
| `--minnow-switch-bg-disabled`            | `--minnow-color-disabled-bg`     |
| `--minnow-switch-fg-disabled`            | `--minnow-color-disabled-fg`     |
| `--minnow-switch-gap`                    | `--minnow-space-2`               |
| `--minnow-switch-min-size`               | `--minnow-target-size-min`       |
| `--minnow-switch-focus-ring-color`       | `--minnow-focus-ring-color`      |
| `--minnow-switch-focus-ring-width`       | `--minnow-focus-ring-width`      |
| `--minnow-switch-focus-ring-offset`      | `--minnow-focus-ring-offset`     |

## Accessibility notes

- **The element is the switch.** Its role and on/off state are set through `ElementInternals`,
  so no `role` or `aria-*` attribute appears in your markup. Screen readers announce it as a
  switch that is on or off; the exact wording varies by screen reader and version.
- **Keyboard:** Space and Enter toggle it. Space acts when the key is released, so moving focus
  away while holding it cancels. No other keys are used.
- **Accessible name:** the visible label (`label`, or text inside the element, which wins), a
  `<label for>` that points at it, or `aria-label` / `aria-labelledby` on it; `hide-label` hides
  the label and keeps it as the name. Keep the
  name the same in both states.
- **Descriptions:** `aria-describedby` on the element works.
- **Visible state text:** there is no built-in "On" / "Off" text; the thumb position and fill
  show the state. If your users benefit from words, add them yourself next to the switch and
  mark them `aria-hidden="true"`, because the state is already announced.
- **Groups:** use `<fieldset>` and `<legend>`, so the group has a name.
- **Disabled switches leave the tab order.** If a focused switch becomes disabled, focus moves
  to the page body, as it does for a native checkbox. Move focus to a sensible place first.
- **Safari:** with default settings Safari leaves native checkboxes out of the Tab order and
  does not focus them on click. `<minnow-switch>` stays in the Tab order so keyboard users can
  always reach it, and it takes focus when clicked.
- **Forced colors** (e.g. Windows Contrast themes): the track keeps a visible border, the thumb
  uses the button text color (highlight colors when on), and disabled switches use `GrayText`.
  The thumb's position still shows the state.
- **Target size:** the clickable area (track plus label) is at least 24×24 CSS px.
- **Reduced motion:** the thumb jumps to the other end instead of sliding.

## Form notes and known limits

- **Value:** `name=value` is submitted only while the switch is on. Nothing is submitted while
  `name` is empty or the switch is disabled.
- **Reset** restores the `checked` attribute's state; **back/forward and autofill** restore the
  last state, as natively.
- **Validation:** a required switch reports its error at the switch itself. It is not exposed
  to assistive technology as invalid until the user has toggled it or tried to submit.
- **Event order:** your `click` listeners on the switch run after `input` and `change`. On a
  native checkbox, `click` comes first.
- **Canceling a click:** calling `preventDefault()` on `click` stops the toggle only from a
  listener that runs before the switch's own, such as a capture listener on an ancestor. A
  `click` listener on the switch itself runs too late to cancel it.
- **`change` does not cross shadow roots**, like a native checkbox's `change`. Inside another
  component's shadow root, listen there, or listen for `input`, which does cross.

## Do and don't

| Do                                                                               | Don't                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Use a switch for settings that take effect immediately.                          | Use a switch for "I accept the terms" or picking items from a list. |
| Keep the label the same when the state changes.                                  | Change "Wi-Fi on" to "Wi-Fi off" as the user toggles.               |
| Give every switch a `label` (or text inside it), or point a `<label for>` at it. | Leave a switch with no visible label and no `label`.                |
| Group related switches in `<fieldset>` with a `<legend>`.                        | Rely on a heading alone as the group's name.                        |
| Use the `checked` attribute for the starting state.                              | Expect the `checked` attribute to change when the user toggles.     |
| Listen for `change` to react to the user.                                        | Expect `change` when your code sets `checked`.                      |
| Keep links and buttons out of the label text.                                    | Put interactive content in the label; clicking it also toggles.     |
| Move focus before disabling a focused switch.                                    | Disable the focused switch and leave focus on the page body.        |
| Theme with tokens, then `::part`.                                                | Style internals with selectors that pierce the shadow root.         |
| Check thumb and border contrast after changing tokens.                           | Set colors without checking 3:1 in both states.                     |
