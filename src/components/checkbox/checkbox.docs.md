# Checkbox

`<minnow-checkbox>` lets people turn an option on or off, and can show a mixed state for a
group that is partly selected. It implements the
[WAI-ARIA APG Checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/) with a
native `<input type="checkbox">` inside its shadow root, so the browser provides the checkbox
role, the checked and mixed states, Space to toggle, focus, and the disabled state. It takes
part in forms like a native checkbox.

Specification and design decisions: [`checkbox.spec.md`](./checkbox.spec.md).

```html
<!-- example: hero -->
<fieldset>
  <legend>Email me about</legend>
  <div class="mn-stack mn-gap--2">
    <minnow-checkbox name="email" value="orders" checked label="Order updates"></minnow-checkbox>
    <minnow-checkbox name="email" value="features" label="New features"></minnow-checkbox>
    <minnow-checkbox name="email" value="tips" label="Tips and tutorials"></minnow-checkbox>
    <minnow-checkbox disabled checked label="Security alerts (always on)"></minnow-checkbox>
  </div>
</fieldset>
```

## Usage

With a bundler:

```js
import 'minnow/checkbox'; // registers <minnow-checkbox>
```

```html
<minnow-checkbox name="terms" label="I accept the terms"></minnow-checkbox>
```

Give the checkbox its label with `label`, or as text inside the element when it needs markup
(the text wins). It names the checkbox, and clicking it toggles the checkbox.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

```html
<!-- example: default -->
<form
  class="mn-stack mn-gap--3 mn-align--stretch mn-nowrap mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
  onsubmit="event.preventDefault()"
>
  <div class="mn-stack mn-gap--1">
    <strong>Get harbour news</strong>
    <span class="mn-fg--subtle mn-text--sm">Tide tables and event dates, once a month.</span>
  </div>
  <minnow-input type="email" name="email" label="Email" value="ada@example.com"></minnow-input>
  <minnow-checkbox name="features" label="Email me about new features"></minnow-checkbox>
  <div><minnow-button variant="primary" type="submit">Subscribe</minnow-button></div>
</form>
```

### Checked by default

The `checked` attribute sets the starting state, as on a native checkbox. The live state is
the `checked` property; the attribute does not change when the user toggles, and a form reset
goes back to it.

```html
<!-- example: checked -->
<form
  class="mn-stack mn-gap--3 mn-align--stretch mn-nowrap mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
  onsubmit="event.preventDefault()"
>
  <strong>Sign in</strong>
  <minnow-input type="email" name="email" label="Email" value="ada@example.com"></minnow-input>
  <minnow-input type="password" name="password" label="Password"></minnow-input>
  <div class="mn-split mn-align--center">
    <minnow-checkbox name="remember" checked label="Remember me"></minnow-checkbox>
    <a href="#">Forgot password?</a>
  </div>
  <minnow-button variant="primary" type="submit">Sign in</minnow-button>
</form>
```

### Mixed (indeterminate)

Set `indeterminate` to show that a group is partly selected. The checkbox does not manage the
group for you: your code sets `indeterminate` and `checked` from the options it controls, and
updates the options when the user toggles it. Toggling an indeterminate checkbox clears
`indeterminate`, as on a native checkbox.

```html
<!-- example: indeterminate -->
<fieldset id="condiments">
  <legend>Sandwich condiments</legend>
  <minnow-checkbox id="all-condiments" indeterminate label="All condiments"></minnow-checkbox>
  <ul>
    <li><minnow-checkbox class="condiment" checked label="Lettuce"></minnow-checkbox></li>
    <li><minnow-checkbox class="condiment" label="Tomato"></minnow-checkbox></li>
    <li><minnow-checkbox class="condiment" label="Mustard"></minnow-checkbox></li>
    <li><minnow-checkbox class="condiment" label="Sprouts"></minnow-checkbox></li>
  </ul>
</fieldset>
<script>
  // Inline scripts run before the module that defines the element; wait for it.
  customElements.whenDefined('minnow-checkbox').then(() => {
    const all = document.querySelector('#all-condiments');
    const options = [...document.querySelectorAll('#condiments .condiment')];
    const sync = () => {
      const count = options.filter((option) => option.checked).length;
      all.checked = count === options.length;
      all.indeterminate = count > 0 && count < options.length;
    };
    all.addEventListener('change', () => {
      for (const option of options) option.checked = all.checked;
    });
    for (const option of options) option.addEventListener('change', sync);
    sync();
  });
</script>
```

### Disabled

A disabled checkbox cannot be toggled, is removed from the tab order, and is left out of the
form data.

```html
<!-- example: disabled -->
<div class="mn-border mn-rounded--md mn-width--full" style="padding: 1rem 1.25rem">
  <fieldset class="mn-reset-fieldset mn-stack mn-gap--3 mn-align--stretch mn-nowrap">
    <legend class="mn-weight--strong">Plan extras</legend>
    <minnow-checkbox checked label="Harbour office account"></minnow-checkbox>
    <minnow-checkbox label="Extra storage, 100 GB"></minnow-checkbox>
    <minnow-checkbox disabled label="Priority support (Team plan only)"></minnow-checkbox>
    <minnow-checkbox
      disabled
      checked
      label="Daily backups (included in every plan)"
    ></minnow-checkbox>
  </fieldset>
</div>
```

### A group, and disabled by a fieldset

Group related checkboxes in a `<fieldset>` with a `<legend>`; screen readers announce the
legend as the group name. A `<fieldset disabled>` disables every checkbox in it without
changing their `disabled` property, as with native checkboxes.

```html
<!-- example: fieldset-disabled -->
<form>
  <fieldset disabled>
    <legend>Delivery options</legend>
    <minnow-checkbox name="delivery" value="gift" label="Gift wrap"></minnow-checkbox>
    <minnow-checkbox name="delivery" value="signature" checked
      >Signature on delivery</minnow-checkbox
    >
  </fieldset>
</form>
```

### In a form

The form data has `name=value` only while the checkbox is checked. `value` defaults to `on`.
`required` stops the form from submitting until the checkbox is checked; the browser shows
its usual message.

```html
<!-- example: form -->
<form id="signup">
  <minnow-checkbox name="terms" required label="I accept the terms"></minnow-checkbox>
  <minnow-checkbox
    name="news"
    value="weekly"
    label="Send me the weekly newsletter"
  ></minnow-checkbox>
  <minnow-button type="submit">Sign up</minnow-button>
  <minnow-button type="reset">Reset</minnow-button>
</form>
<output id="signup-result"></output>
<script>
  {
    const form = document.querySelector('#signup');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new URLSearchParams(new FormData(form)).toString();
      document.querySelector('#signup-result').textContent = data || '(nothing checked)';
    });
  }
</script>
```

### Reacting to changes

`change` fires on the checkbox after each toggle by the user (click, Space, or a label), with
`checked` already updated. It bubbles, so you can listen on a container. It does not fire when
your code sets `checked` or `indeterminate`.

```html
<!-- example: change-event -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--baseline">
    <strong>Mooring line, 12 m</strong>
    <span id="line-price" class="mn-text--lg">€48.00 incl. VAT</span>
  </div>
  <minnow-checkbox id="vat" checked label="Show prices with VAT"></minnow-checkbox>
</div>
<script>
  {
    const box = document.querySelector('#vat');
    box.addEventListener('change', () => {
      document.querySelector('#line-price').textContent = box.checked
        ? '€48.00 incl. VAT'
        : '€40.00 excl. VAT';
    });
  }
</script>
```

### No visible label

When the meaning is clear from the layout, for example a row in a table, give the checkbox a
`label` and hide it with `hide-label`: it stays the checkbox's accessible name.

```html
<!-- example: label-prop -->
<table>
  <thead>
    <tr>
      <th scope="col">Select</th>
      <th scope="col">File</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><minnow-checkbox label="Select report.pdf" hide-label></minnow-checkbox></td>
      <td>report.pdf</td>
    </tr>
    <tr>
      <td><minnow-checkbox label="Select photo.jpg" hide-label checked></minnow-checkbox></td>
      <td>photo.jpg</td>
    </tr>
  </tbody>
</table>
```

### Associate with a form elsewhere on the page

The `form` attribute links the checkbox to a form by ID, as with native controls.

```html
<!-- example: form-attribute -->
<form id="preferences"></form>
<minnow-checkbox form="preferences" name="sounds" checked label="Play sounds"></minnow-checkbox>
```

### Theming with tokens

Set component tokens on the element or any ancestor. See `docs/guides/theming.md`.

```html
<!-- example: theming-tokens -->
<style>
  .success {
    --minnow-checkbox-bg-checked: #15803d;
    --minnow-checkbox-bg-checked-hover: #166534;
    --minnow-checkbox-size: 1.25rem;
    --minnow-checkbox-radius: 50%;
  }
</style>
<minnow-checkbox class="success" checked label="Task complete"></minnow-checkbox>
```

When you change colors, check that the checkmark has at least 3:1 against the checked
background, and the unchecked border at least 3:1 against the page.

### Theming with parts

Use `::part` for properties no token covers.

```html
<!-- example: theming-parts -->
<style>
  minnow-checkbox.fine-print::part(label) {
    font-size: 0.875rem;
  }
</style>
<minnow-checkbox class="fine-print" label="Share anonymous usage data"></minnow-checkbox>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property            | Attribute       | Type                      | Default     | Description                                                                                                   |
| ------------------- | --------------- | ------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| `checked`           | none            | `boolean`                 | `false`     | Live checked state.                                                                                           |
| `defaultChecked`    | `checked`       | `boolean`                 | `false`     | Starting state, restored on form reset.                                                                       |
| `indeterminate`     | `indeterminate` | `boolean`                 | `false`     | Mixed state. Cleared when the user toggles. Not reflected.                                                    |
| `disabled`          | `disabled`      | `boolean`                 | `false`     | Blocks toggling; leaves the tab order, the form data, and validation.                                         |
| `required`          | `required`      | `boolean`                 | `false`     | Must be checked for the form to submit.                                                                       |
| `name`              | `name`          | `string`                  | `''`        | Form field name.                                                                                              |
| `value`             | `value`         | `string`                  | `'on'`      | Value submitted with `name` when checked.                                                                     |
| `label`             | `label`         | `string \| undefined`     | `undefined` | Visible label as text; the text in the element wins (markup). `hide-label` hides it and keeps it as the name. |
| `form`              | none            | `HTMLFormElement \| null` | n/a         | Read-only. The owning form. Use the `form` attribute to associate by ID.                                      |
| `labels`            | none            | `NodeList`                | n/a         | Read-only. Associated `<label>` elements.                                                                     |
| `validity`          | none            | `ValidityState`           | n/a         | Read-only. Current validity.                                                                                  |
| `validationMessage` | none            | `string`                  | n/a         | Read-only. The browser's validation message.                                                                  |
| `willValidate`      | none            | `boolean`                 | n/a         | Read-only. `false` while disabled.                                                                            |

Methods: `checkValidity()`, `reportValidity()`, and `setCustomValidity(message)`, as on a
native checkbox.

### Events

| Event    | Fired when                                                                                    |
| -------- | --------------------------------------------------------------------------------------------- |
| `change` | The user toggled the checkbox. A plain `Event` that bubbles and is not composed, as natively. |

Native `click`, `input`, `focus`, `blur`, `keydown`, and `invalid` pass through unchanged.
None of them reach listeners while the checkbox is disabled.

### Slots

| Slot      | Description                                                       |
| --------- | ----------------------------------------------------------------- |
| (default) | Label text. Names the checkbox; clicking it toggles the checkbox. |

### Parts

| Part        | Description                                                    |
| ----------- | -------------------------------------------------------------- |
| `base`      | The `<label>` around the box and the text; the pointer target. |
| `control`   | The native checkbox, drawn as the box.                         |
| `indicator` | The checkmark or dash drawn over the box.                      |
| `label`     | Container for the default slot.                                |

### CSS custom properties

| Token                                     | Falls back to                    |
| ----------------------------------------- | -------------------------------- |
| `--minnow-checkbox-size`                  | `--minnow-control-size`          |
| `--minnow-checkbox-radius`                | `--minnow-radius-box`            |
| `--minnow-checkbox-border-width`          | `--minnow-border-width`          |
| `--minnow-checkbox-border-color`          | `--minnow-color-border`          |
| `--minnow-checkbox-border-color-hover`    | `--minnow-color-action-bg`       |
| `--minnow-checkbox-bg`                    | `--minnow-color-surface`         |
| `--minnow-checkbox-bg-checked`            | `--minnow-color-action-bg`       |
| `--minnow-checkbox-bg-checked-hover`      | `--minnow-color-action-bg-hover` |
| `--minnow-checkbox-indicator-color`       | `--minnow-color-action-fg`       |
| `--minnow-checkbox-fg`                    | `--minnow-color-text`            |
| `--minnow-checkbox-border-color-disabled` | `--minnow-color-disabled-fg`     |
| `--minnow-checkbox-bg-disabled`           | `--minnow-color-disabled-bg`     |
| `--minnow-checkbox-fg-disabled`           | `--minnow-color-disabled-fg`     |
| `--minnow-checkbox-gap`                   | `--minnow-space-2`               |
| `--minnow-checkbox-min-size`              | `--minnow-target-size-min`       |
| `--minnow-checkbox-focus-ring-color`      | `--minnow-focus-ring-color`      |
| `--minnow-checkbox-focus-ring-width`      | `--minnow-focus-ring-width`      |
| `--minnow-checkbox-focus-ring-offset`     | `--minnow-focus-ring-offset`     |

## Accessibility notes

- **Role, states, and keyboard come from a native checkbox.** Space toggles it; no other keys
  are added (Enter does nothing, as in the APG pattern).
- **Accessible name:** the visible label: the text in the element, or `label` when there is no
  text (the text wins). `hide-label` hides it and keeps it as the name. An
  `aria-label` or `aria-labelledby` attribute on `<minnow-checkbox>` itself is not used.
- **External `<label for>`:** a `<label for="id">` that points at the checkbox focuses and
  toggles it, but browsers do not use the label's text as the checkbox's name yet (a platform
  limit of shadow DOM). Use `label` (or text inside the element) instead.
- **Groups:** use `<fieldset>` and `<legend>`, so the group has a name.
- **Mixed state:** screen readers announce it as "mixed" or "partially checked" (wording
  varies). Pressing Space goes to checked or unchecked; it does not cycle back to mixed. If your
  group needs a three-way cycle, implement it in the group's `change` handler.
- **Descriptions** (`aria-describedby`) are not supported yet. They will come with Tooltip.
  Until then, put short help text in the label, or next to the group's legend.
- **Disabled checkboxes leave the tab order.** If a focused checkbox becomes disabled, browsers
  may move focus to the page body. Move focus to a sensible place before disabling it.
- **Safari:** with default settings, Safari may leave checkboxes out of the Tab order and not
  focus them on click. `<minnow-checkbox>` behaves exactly like a native checkbox here.
- **Forced colors** (e.g. Windows Contrast themes): the box keeps a visible border, the
  checkmark uses the text color, and disabled checkboxes use `GrayText`.
- **Reduced motion:** the box fills and the checkmark appears instantly instead of drawing in.
- **Target size:** the box is 16 CSS px by default, but the clickable area (box plus label) is
  at least 24×24 CSS px.

## Form notes and known limits

- **Value:** `name=value` is submitted only while checked, whether or not it is
  indeterminate. Nothing is submitted while `name` is empty or the checkbox is disabled.
- **Reset** restores the `checked` attribute's state; `indeterminate` is not reset (native).
- **Back/forward and autofill** restore the checked state, as natively.
- **`change` does not cross shadow roots**, exactly like a native checkbox's `change`. If the
  checkbox is inside another component's shadow root, listen inside that root, or listen for
  `input`, which does cross.
- **Enter does not submit the form.** In Firefox, Enter on a focused native checkbox submits
  its form; Chrome and Safari do nothing. `<minnow-checkbox>` does nothing in every browser,
  as the APG pattern specifies.
- **`click.preventDefault()`** cancels the toggle, as natively: `checked` returns to its
  previous value and no `input` or `change` fires.
- **Capture listeners above the checkbox** (for example `document.addEventListener('click',
fn, true)`) see two `click` events when the checkbox is toggled by an external
  `<label for>` or by `checkbox.click()` in code: the first is aimed at the element, before
  Minnow forwards it to the inner checkbox. Listeners on the checkbox itself, and bubbling
  listeners, see one.

## Do and don't

| Do                                                             | Don't                                                           |
| -------------------------------------------------------------- | --------------------------------------------------------------- |
| Give every checkbox a `label` (or text inside it).             | Rely on `<label for>` alone to name it.                         |
| Use `label` when there is no visible text.                     | Put `aria-label` on `<minnow-checkbox>`; it is not forwarded.   |
| Group related checkboxes in `<fieldset>` with a `<legend>`.    | Use a heading alone as the group's name.                        |
| Use `checked` (attribute) for the starting state.              | Expect the `checked` attribute to change when the user toggles. |
| Listen for `change` to react to the user.                      | Expect `change` when your code sets `checked`.                  |
| Keep links and buttons out of the label text.                  | Put interactive content in the label; clicking it also toggles. |
| Move focus before disabling a focused checkbox.                | Disable the focused checkbox and leave focus on the page body.  |
| Theme with tokens, then `::part`.                              | Style internals with selectors that pierce the shadow root.     |
| Check the checkmark and border contrast after changing tokens. | Set colors without checking 3:1 for the mark and the border.    |
