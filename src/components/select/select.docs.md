# Select

`<minnow-select>` lets people choose one option from a list. It implements the
[WAI-ARIA APG Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), select-only
variant, following the
[Select-Only Combobox example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/):
a combobox that shows the value and opens a list of options. Focus stays on the combobox while
the list is open, and screen readers follow the active option. It takes part in forms like a
native `<select>`.

Options are `<minnow-option>` elements. They hold data only: the select draws the list itself.

Specification and design decisions: [`select.spec.md`](./select.spec.md).

```html
<!-- example: hero -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Delivery</strong>
  <div class="mn-cluster mn-align--end">
    <minnow-input
      name="postcode"
      label="ZIP code"
      value="02139"
      autocomplete="postal-code"
    ></minnow-input>
    <minnow-select name="shipping" label="Shipping">
      <minnow-option value="standard">Standard (5–7 days)</minnow-option>
      <minnow-option value="express" selected>Express (2 days)</minnow-option>
      <minnow-option value="overnight">Overnight</minnow-option>
    </minnow-select>
  </div>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/select'; // registers <minnow-select> and <minnow-option>
```

```html
<minnow-select name="fruit" label="Favorite fruit">
  <minnow-option value="apple">Apple</minnow-option>
  <minnow-option value="banana" selected>Banana</minnow-option>
  <minnow-option value="cherry">Cherry</minnow-option>
</minnow-select>
```

Give the select a visible label with `label` (or the `label` slot, for markup) and put the options in the default slot. Each option's
text is its label; its `value` attribute is what the form submits (without one, the text is
the value). The `selected` attribute marks the default option, as on a native `<option>`.

### Select or native `<select>`?

A native `<select>` needs no JavaScript and is often the better choice. Use it when:

- the browser's look is fine, or Chrome's and Safari's customizable select
  (`appearance: base-select`) covers your styling and you can accept the default look in
  Firefox;
- you want the platform's own picker on phones and tablets, which is easier to use on touch
  screens for long lists;
- you need several selected values (`multiple`), option groups (`<optgroup>`), or a list box
  shown open (`size`), which `<minnow-select>` does not support (for those, see
  [Listbox](/components/listbox/)).

Use `<minnow-select>` when you want:

- the same look, keyboard behavior, and semantics in every browser, including the list;
- Minnow's tokens, parts, focus ring, and forced-colors styling;
- `minnow-open` / `minnow-close` events and cancelable `minnow-before-open` /
  `minnow-before-close`.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

With no `selected` option, the first option that is not disabled is selected.

```html
<!-- example: default -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-stack mn-gap--1">
    <strong>Mooring line</strong>
    <span class="mn-fg--subtle">$4.00 per metre</span>
  </div>
  <div class="mn-cluster mn-align--end">
    <minnow-select name="size" label="Size">
      <minnow-option>Small</minnow-option>
      <minnow-option>Medium</minnow-option>
      <minnow-option>Large</minnow-option>
    </minnow-select>
    <minnow-button variant="primary">Add to basket</minnow-button>
  </div>
</div>
```

### Placeholder with `required`

Make the first option a placeholder by giving it an empty `value`. With `required`, the form
does not submit while the placeholder is selected, and the browser shows its validation
message next to the select.

```html
<!-- example: placeholder-required -->
<form id="sel-required-form">
  <minnow-select name="country" required label="Country">
    <minnow-option value="">Choose a country</minnow-option>
    <minnow-option value="ca">Canada</minnow-option>
    <minnow-option value="mx">Mexico</minnow-option>
    <minnow-option value="us">United States</minnow-option>
  </minnow-select>
  <p><minnow-button type="submit">Continue</minnow-button></p>
</form>
<script>
  document.querySelector('#sel-required-form').addEventListener('submit', (event) => {
    event.preventDefault();
  });
</script>
```

### Preselected

The `selected` attribute sets the default option. When several options have it, the last one
wins, as natively.

```html
<!-- example: preselected -->
<minnow-select name="shipping" label="Shipping">
  <minnow-option value="standard">Standard (5–7 days)</minnow-option>
  <minnow-option value="express" selected>Express (2 days)</minnow-option>
  <minnow-option value="overnight">Overnight</minnow-option>
</minnow-select>
```

### Disabled

A disabled select cannot be focused or opened, and it is not submitted. A disabled
`<fieldset>` disables it too.

```html
<!-- example: disabled -->
<minnow-select name="plan" disabled label="Plan">
  <minnow-option selected>Team</minnow-option>
  <minnow-option>Enterprise</minnow-option>
</minnow-select>
```

### Disabled option

A disabled option is shown but cannot be chosen: the arrow keys and type-ahead skip it, and
clicking it does nothing.

```html
<!-- example: disabled-option -->
<div class="mn-stack mn-gap--1">
  <minnow-select name="time" label="Delivery time">
    <minnow-option>Morning</minnow-option>
    <minnow-option disabled>Afternoon (full)</minnow-option>
    <minnow-option>Evening</minnow-option>
  </minnow-select>
  <span class="mn-fg--subtle mn-text--sm">Tomorrow, 9 December</span>
</div>
```

### In a form

The select submits `name=value` for the selected option. Form reset restores the default
option.

```html
<!-- example: form -->
<form id="sel-form">
  <minnow-select name="drink" label="Drink">
    <minnow-option value="coffee">Coffee</minnow-option>
    <minnow-option value="tea" selected>Tea</minnow-option>
    <minnow-option value="water">Water</minnow-option>
  </minnow-select>
  <p>
    <minnow-button type="submit">Order</minnow-button>
    <minnow-button type="reset">Reset</minnow-button>
  </p>
  <output id="sel-form-result"></output>
</form>
<script>
  document.querySelector('#sel-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new URLSearchParams(new FormData(event.target)).toString();
    document.querySelector('#sel-form-result').textContent = `Submitted: ${data}`;
  });
</script>
```

### Hidden label

When the purpose is clear from what is around the select (a table column, a toolbar), give it a
`label` and hide it with `hide-label`: it stays the select's accessible name.

```html
<!-- example: label-property -->
<table>
  <caption>
    Team members
  </caption>
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Role</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Ada</td>
      <td>
        <minnow-select name="role-ada" label="Role for Ada" hide-label>
          <minnow-option selected>Editor</minnow-option>
          <minnow-option>Viewer</minnow-option>
        </minnow-select>
      </td>
    </tr>
  </tbody>
</table>
```

### Controlled from script

Set `value` to change the selection, and listen for `change` to react to the user. Setting
`value`, `open`, or an option's `selected` in code fires no events. `show()`, `hide()`, and
`toggle()` open and close the list without events.

```html
<!-- example: controlled -->
<minnow-select id="sel-theme" name="theme" label="Theme">
  <minnow-option value="light">Light</minnow-option>
  <minnow-option value="dark">Dark</minnow-option>
  <minnow-option value="system" selected>Match the system</minnow-option>
</minnow-select>
<p>
  <minnow-button id="sel-theme-dark">Use dark</minnow-button>
  <span id="sel-theme-status">Current: system</span>
</p>
<script>
  {
    const select = document.querySelector('#sel-theme');
    const status = document.querySelector('#sel-theme-status');
    select.addEventListener('change', () => (status.textContent = `Current: ${select.value}`));
    document.querySelector('#sel-theme-dark').addEventListener('click', () => {
      select.value = 'dark'; // no change event: update the status yourself
      status.textContent = `Current: ${select.value}`;
    });
  }
</script>
```

### Themed

Set component tokens on the select or any ancestor, then use `::part()` for properties no
token covers. See `docs/guides/theming.md`.

```html
<!-- example: themed -->
<style>
  .sel-rounded {
    --minnow-select-radius: 1rem;
    --minnow-select-border-color: #1c43b3;
    --minnow-select-option-bg-active: #dce6fd;
    --minnow-select-option-fg-active: #111d45;
    --minnow-select-listbox-max-block-size: 10rem;
  }
  .sel-rounded minnow-select::part(trigger) {
    font-weight: 600;
  }
</style>
<div class="sel-rounded">
  <minnow-select name="flavour" label="Flavour">
    <minnow-option>Vanilla</minnow-option>
    <minnow-option selected>Chocolate</minnow-option>
    <minnow-option>Strawberry</minnow-option>
    <minnow-option>Pistachio</minnow-option>
    <minnow-option>Mango</minnow-option>
    <minnow-option>Coffee</minnow-option>
  </minnow-select>
</div>
```

When you change colors, check that text meets 4.5:1 on the select and on the active option,
and that the select's border meets 3:1 against the page.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property                                                          | Attribute  | Type                  | Default                    | Description                                                                                                          |
| ----------------------------------------------------------------- | ---------- | --------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `value`                                                           | none       | `string`              | the default option's value | The selected option's value, or `''`. Setting it selects the first option with that value; no match selects nothing. |
| `open`                                                            | `open`     | `boolean`             | `false`                    | Whether the list is shown. Reflects. Stays `false` while disabled.                                                   |
| `disabled`                                                        | `disabled` | `boolean`             | `false`                    | Removes it from the Tab order, blocks opening, and leaves it out of form data and validation.                        |
| `required`                                                        | `required` | `boolean`             | `false`                    | An option other than the placeholder (a first option with an empty value) must be selected.                          |
| `name`                                                            | `name`     | `string`              | `''`                       | Form field name. Nothing is submitted while it is empty.                                                             |
| `label`                                                           | `label`    | `string \| undefined` | `undefined`                | Visible label as text; the `label` slot wins (markup). `hide-label` hides it and keeps it as the name.               |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none       | as native             | n/a                        | Read-only, as on a native `<select>`.                                                                                |

### Events

| Event                 | Type                       | Fired when                                                                                                                             |
| --------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `input`               | `Event`, bubbles, composed | The user committed a different option.                                                                                                 |
| `change`              | `Event`, bubbles           | After `input`. Not composed, like a native `change`.                                                                                   |
| `minnow-before-open`  | `CustomEvent`, `{ open }`  | The user is about to open the list. Cancelable.                                                                                        |
| `minnow-before-close` | `CustomEvent`, `{ open }`  | The user is about to close it. Cancelable, except when focus is leaving (Tab or clicking elsewhere); a canceled close commits nothing. |
| `minnow-open`         | `CustomEvent`, `{ open }`  | The list is open, with the active option in view.                                                                                      |
| `minnow-close`        | `CustomEvent`, `{ open }`  | The list is closed; after `input` and `change` when the value changed.                                                                 |

None of them fire for changes made in code, or when the user chooses the option that is already
selected. Native `click`, `focus`, `blur`, and `keydown` pass through from the combobox.

### Slots

| Slot      | Description                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------ |
| (default) | `<minnow-option>` elements. Other content is ignored.                                                              |
| `label`   | Visible label, for markup; wins over the `label` attribute. Names the select; clicking it focuses without opening. |

### Parts

| Part      | Description                                                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `base`    | Root; wraps the label, the combobox, and the list.                                                                                 |
| `label`   | The visible label. Hidden when there's no label at all.                                                                            |
| `trigger` | The combobox; shows the value and the icon; carries the focus outline.                                                             |
| `value`   | Text of the selected option.                                                                                                       |
| `icon`    | The open indicator.                                                                                                                |
| `listbox` | The list, shown in the top layer next to the combobox.                                                                             |
| `option`  | Each option. Also `option-active`, `option-selected` (the current value, with a check mark), and `option-disabled` for `::part()`. |

### CSS custom properties

| Token                                    | Falls back to                                                                    |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| `--minnow-select-bg`                     | `--minnow-color-surface`                                                         |
| `--minnow-select-fg`                     | `--minnow-color-text`                                                            |
| `--minnow-select-border-color`           | `--minnow-color-border`                                                          |
| `--minnow-select-border-color-hover`     | `--minnow-color-action-bg`                                                       |
| `--minnow-select-border-width`           | `--minnow-border-width`                                                          |
| `--minnow-select-radius`                 | `--minnow-radius-control`                                                        |
| `--minnow-select-padding-inline`         | `--minnow-space-3`                                                               |
| `--minnow-select-padding-block`          | `--minnow-space-1` (the combobox), `--minnow-space-2` (options)                  |
| `--minnow-select-gap`                    | `--minnow-space-2`                                                               |
| `--minnow-select-min-size`               | `--minnow-size-control-min` (the combobox), `--minnow-target-size-min` (options) |
| `--minnow-select-icon-size`              | `--minnow-control-size`                                                          |
| `--minnow-select-bg-disabled`            | `--minnow-color-disabled-bg`                                                     |
| `--minnow-select-fg-disabled`            | `--minnow-color-disabled-fg`                                                     |
| `--minnow-select-listbox-bg`             | `--minnow-color-surface`                                                         |
| `--minnow-select-listbox-border-color`   | `--minnow-color-border-subtle`                                                   |
| `--minnow-select-listbox-radius`         | `--minnow-radius-popup`                                                          |
| `--minnow-select-listbox-padding`        | `--minnow-space-1`                                                               |
| `--minnow-select-listbox-shadow`         | `--minnow-shadow-raised`                                                         |
| `--minnow-select-listbox-max-block-size` | `--minnow-popup-max-block-size`                                                  |
| `--minnow-select-listbox-offset`         | `--minnow-space-1`                                                               |
| `--minnow-select-option-bg-active`       | `--minnow-color-action-bg`                                                       |
| `--minnow-select-option-fg-active`       | `--minnow-color-action-fg`                                                       |
| `--minnow-select-option-radius`          | `--minnow-radius-control`                                                        |
| `--minnow-select-focus-ring-color`       | `--minnow-focus-ring-color`                                                      |
| `--minnow-select-focus-ring-width`       | `--minnow-focus-ring-width`                                                      |
| `--minnow-select-focus-ring-offset`      | `--minnow-focus-ring-offset`                                                     |

## More API

The generated API above covers `<minnow-select>`. Its methods and the `<minnow-option>` element:

### Methods

| Method                       | Description                                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `show()`                     | Opens the list without events. Does nothing while disabled.                                              |
| `hide()`                     | Closes the list without events.                                                                          |
| `toggle(force?)`             | Toggles the list, or sets it to `force`, without events. Returns the new state (`false` while disabled). |
| `checkValidity()`            | Returns `true` if valid; otherwise fires `invalid` and returns `false`.                                  |
| `reportValidity()`           | Like `checkValidity()`, and also shows the browser's validation message next to the select.              |
| `setCustomValidity(message)` | Sets a custom validation message; an empty string clears it.                                             |

### `minnow-option`

| Property          | Attribute  | Type      | Default  | Description                                                                               |
| ----------------- | ---------- | --------- | -------- | ----------------------------------------------------------------------------------------- |
| `value`           | `value`    | `string`  | the text | Value submitted when selected. Without the attribute, the text with whitespace collapsed. |
| `defaultSelected` | `selected` | `boolean` | `false`  | Default selection, restored on form reset.                                                |
| `selected`        | none       | `boolean` | `false`  | Live selection. Setting it selects this option and deselects the others, without events.  |
| `disabled`        | `disabled` | `boolean` | `false`  | Cannot be chosen; skipped by the arrow keys and type-ahead.                               |

## Accessibility notes

- **Roles:** a `combobox` that shows the value and controls a `listbox` of `option`s. The
  label names both. Screen readers announce the name, "combobox" (wording varies), the
  value, and whether it is expanded.
- **Focus stays on the combobox** while the list is open. The active option is announced
  through `aria-activedescendant` and scrolled into view. Support for this varies between
  screen readers, so [Screen reader support](/accessibility/screen-readers/) lists results for
  each pairing.
- **Keyboard:** Down Arrow, Enter, or Space opens on the current value; Up Arrow and Home open
  on the first option, End on the last; typing a letter opens on the first match. While open:
  the arrows, Home, End, PageUp, and PageDown move; typing jumps to a match; Enter, Space, or
  Alt + Up Arrow chooses; Tab chooses and moves on; Escape closes without choosing.
- **Moving through the list never changes the value.** It changes only when the user chooses
  an option. Leaving the select while the list is open (Tab, or clicking elsewhere) chooses the
  active option, as in the APG example; Escape and clicking the select again do not.
- **Name:** the visible label, from `label` or the `label` slot (the slot wins); `hide-label`
  hides it and keeps it as the name. An
  `aria-label` or `aria-labelledby` on `<minnow-select>` itself is not used, and an external
  `<label for>` focuses the select but does not name it.
- **Descriptions:** a `<minnow-tooltip for>` describes the select. An `aria-describedby` on
  the element itself is not used. With a tooltip and the list both open, the first Escape
  closes the tooltip and the second the list.
- **Invalid:** the select is announced as invalid only after the user has chosen an option or
  tried to submit, as for native controls.
- **Disabled while focused:** like a native control, focus leaves it (to the page). Move focus
  somewhere useful before disabling a focused select.
- **Touch:** the custom list is shown on phones and tablets, not the platform picker. Options
  are at least 24×24 CSS px.
- **Forced colors** (e.g. Windows Contrast themes): the active option uses the system highlight
  colors; the current value has a check mark in the text color; the list has a solid border.
- **Active option:** a solid fill in the action color, at least 3:1 against the list, so it
  stands out by lightness, not only by color.
- **Reduced motion:** the trigger's border color changes instantly instead of easing. Moving
  through options is never animated.

## Known limits

- **Firefox, right-to-left section in a left-to-right page:** the list is placed mirrored to
  the far side of the window, often off-screen. Keyboard and screen reader use still work.
- **Firefox and Safari, scrolling:** if the page scrolls the select out of a scrolling box
  while the list is open, the list stays visible at the box's edge.
- **Safari, near the bottom of the window:** a long list opens downward in the space left,
  scrolling inside a short box, instead of opening upward where there is more room.
- **Click listeners:** when the user clicks an option, `input` and `change` fire before your
  `click` listeners on `<minnow-select>` see the click.
- Not supported: `multiple`, option groups, `size`, rich content in options, and searching (use
  [Combobox](/components/combobox/)).

## Do and don't

| Do                                                                                                     | Don't                                                                                          |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Give every select a visible label in the `label` slot, or a `label` property.                          | Rely on the placeholder option as the label; it disappears once something is chosen.           |
| Use a first option with `value=""` as the placeholder, and `required` when a choice is needed.         | Add a placeholder to a select that already has a sensible default.                             |
| Keep option text short and distinct at the start, so typing a letter finds it.                         | Start many options with the same words ("Option A", "Option B").                               |
| Use a native `<select>` when its look is fine or you need `multiple` or option groups.                 | Use a select for two or three choices that fit on screen; radio buttons show them all at once. |
| Use a select for a list people can scan; for very long lists, use a [Combobox](/components/combobox/). | Put links, icons, or other markup in options; only the text is shown.                          |
| Listen for `change` for user choices, and update your own state when you set `value`.                  | Expect `change` when your code sets `value`.                                                   |
| Theme with tokens, then `::part()`, and check contrast afterwards.                                     | Style internals with selectors that pierce the shadow root.                                    |
