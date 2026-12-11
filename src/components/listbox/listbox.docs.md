# Listbox

`<minnow-listbox>` shows a list of options that stays open on the page, from which people select
one, or several with `multiple`. It implements the
[WAI-ARIA APG Listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/), following its
[scrollable](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-scrollable/),
[rearrangeable](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-rearrangeable/)
(multiple selection), and
[grouped](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-grouped/) examples.
Focus stays on the listbox, and screen readers follow the active option. It takes part in forms
like a native `<select size>` or `<select multiple>`.

Options are `<minnow-option>` elements (the same as Select's), optionally in
`<minnow-option-group>`s. They hold data only: the listbox draws the list itself.

Specification and design decisions: [`listbox.spec.md`](./listbox.spec.md).

```html
<!-- example: hero -->
<div class="mn-cluster mn-align--start mn-gap--6">
  <minnow-listbox id="toppings" name="toppings" label="Toppings" multiple>
    <minnow-option-group label="Vegetables">
      <minnow-option selected>Peppers</minnow-option>
      <minnow-option>Mushrooms</minnow-option>
      <minnow-option selected>Olives</minnow-option>
    </minnow-option-group>
    <minnow-option-group label="Cheese">
      <minnow-option>Mozzarella</minnow-option>
      <minnow-option>Goat’s cheese</minnow-option>
    </minnow-option-group>
  </minnow-listbox>
  <div
    class="mn-stack mn-gap--2 mn-border mn-rounded--md"
    style="padding: 1rem 1.25rem; min-inline-size: 14rem"
  >
    <strong>Your pizza</strong>
    <span>Margherita, 12 inch</span>
    <span id="toppings-list" class="mn-fg--subtle">+ Peppers, Olives</span>
    <strong id="toppings-price">$16.50</strong>
    <div><minnow-button variant="primary">Add to order</minnow-button></div>
  </div>
</div>
<script>
  {
    const listbox = document.querySelector('#toppings');
    listbox.addEventListener('change', () => {
      const names = listbox.selectedOptions.map((option) => option.textContent.trim());
      document.querySelector('#toppings-list').textContent = names.length
        ? `+ ${names.join(', ')}`
        : 'No toppings';
      document.querySelector('#toppings-price').textContent =
        `$${(14.5 + names.length).toFixed(2)}`;
    });
  }
</script>
```

## Usage

With a bundler:

```js
import 'minnow/listbox'; // registers <minnow-listbox>, <minnow-option-group>, and <minnow-option>
```

```html
<minnow-listbox name="fruit" label="Fruit">
  <minnow-option value="apple">Apple</minnow-option>
  <minnow-option value="banana" selected>Banana</minnow-option>
  <minnow-option value="cherry">Cherry</minnow-option>
</minnow-listbox>
```

Give the listbox a visible label with `label` (or the `label` slot, for markup) and put the
options in the default slot. Each option's text is its label; its `value` attribute is what the
form submits (without one, the text is the value). The `selected` attribute marks the default
selection, as on a native `<option>`.

### Listbox, Select, or native?

- **One choice, list closed until needed:** use [Select](/components/select/) (or a native
  `<select>`). It takes less room.
- **A few choices that fit on screen:** radio buttons (one) or checkboxes (several) show them all
  with no keys to learn.
- **A list people scan while it stays open, or several choices from a longer list:** a listbox.
- **A native `<select multiple>`** needs no JavaScript, but a plain click and the plain arrow keys
  replace the selection, the keys that keep it differ by browser, and in Safari a keyboard user
  can't select options that aren't next to each other. `<minnow-listbox multiple>` uses the same
  keys in every browser, and a plain click adds to the selection.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

With no `selected` option nothing is selected, as in a native list. Tabbing in highlights the
first option; the arrow keys then select as they move, and Space selects the highlighted option.

```html
<!-- example: default -->
<div class="mn-cluster mn-align--start mn-gap--6">
  <minnow-listbox id="berths" name="berth" label="Berth">
    <minnow-option value="a7">A7 · 14 m, shore power</minnow-option>
    <minnow-option value="b12">B12 · 12 m, shore power</minnow-option>
    <minnow-option value="c3">C3 · 10 m</minnow-option>
    <minnow-option value="c9">C9 · 10 m, by the slipway</minnow-option>
  </minnow-listbox>
  <div
    class="mn-stack mn-gap--1 mn-border mn-rounded--md"
    style="padding: 1rem 1.25rem; min-inline-size: 14rem"
  >
    <strong id="berth-name">No berth chosen</strong>
    <span id="berth-detail" class="mn-fg--subtle"
      >Choose a berth to see its length, pontoon, and price.</span
    >
  </div>
</div>
<script>
  {
    const details = {
      a7: ['Berth A7', '14 m, east pontoon. Shore power and water. $55 a night.'],
      b12: ['Berth B12', '12 m, west pontoon. Shore power and water. $42 a night.'],
      c3: ['Berth C3', '10 m, west pontoon. Water only. $36 a night.'],
      c9: ['Berth C9', '10 m, by the slipway. Water only. $34 a night.'],
    };
    const listbox = document.querySelector('#berths');
    listbox.addEventListener('change', () => {
      const [name, detail] = details[listbox.value];
      document.querySelector('#berth-name').textContent = name;
      document.querySelector('#berth-detail').textContent = detail;
    });
  }
</script>
```

### Multiple selection

With `multiple`, the arrow keys move without changing the selection. Space or a click adds or
removes the highlighted option; Shift + arrow keys select as they move; Shift + click or Shift +
Space selects a range; Control + A (Command + A on a Mac) selects everything, or clears it when
everything is selected. The form gets one entry for each selected option.

```html
<!-- example: multiple -->
<minnow-listbox name="days" label="Delivery days" multiple>
  <minnow-option value="mon" selected>Monday</minnow-option>
  <minnow-option value="tue">Tuesday</minnow-option>
  <minnow-option value="wed" selected>Wednesday</minnow-option>
  <minnow-option value="thu">Thursday</minnow-option>
  <minnow-option value="fri">Friday</minnow-option>
</minnow-listbox>
```

### Groups

Group related options under a visible heading with `<minnow-option-group label>`. The heading
names the group for screen readers. A `disabled` group disables every option in it.

```html
<!-- example: groups -->
<minnow-listbox name="toppings" label="Toppings" multiple>
  <minnow-option-group label="Vegetables">
    <minnow-option selected>Peppers</minnow-option>
    <minnow-option>Onions</minnow-option>
    <minnow-option>Olives</minnow-option>
  </minnow-option-group>
  <minnow-option-group label="Meat">
    <minnow-option>Ham</minnow-option>
    <minnow-option>Chicken</minnow-option>
  </minnow-option-group>
  <minnow-option-group label="Sold out" disabled>
    <minnow-option>Anchovies</minnow-option>
  </minnow-option-group>
</minnow-listbox>
```

### Select with Space or Enter (`activation="manual"`)

By default, the arrow keys select as they move in a single-selection listbox. When selecting
does work (loading a preview, filtering a page), use `activation="manual"`: the arrows only
move, and Space or Enter selects.

```html
<!-- example: manual -->
<style>
  .theme-sample {
    padding: 1rem 1.25rem;
    border: 1px solid var(--minnow-color-border);
    border-radius: var(--minnow-radius-md);
    min-inline-size: 14rem;
  }
  .theme-sample[data-theme='paper'] {
    background: #fbf8f1;
    color: #2b2a26;
  }
  .theme-sample[data-theme='ink'] {
    background: #1d2120;
    color: #f2f3f3;
  }
  .theme-sample[data-theme='sea'] {
    background: #e6f2f1;
    color: #0f3d3a;
  }
</style>
<div class="mn-cluster mn-align--start mn-gap--6">
  <minnow-listbox id="lb-manual" label="Preview a theme" activation="manual">
    <minnow-option value="paper" selected>Paper</minnow-option>
    <minnow-option value="ink">Ink</minnow-option>
    <minnow-option value="sea">Sea</minnow-option>
  </minnow-listbox>
  <div class="mn-stack mn-gap--2">
    <div id="lb-manual-sample" class="theme-sample mn-stack mn-gap--1" data-theme="paper">
      <strong>Arrival notes</strong>
      <span>Check in at the harbour office before 18:00.</span>
    </div>
    <span id="lb-manual-status" class="mn-fg--subtle mn-text--sm">Previewing: Paper</span>
  </div>
</div>
<script>
  {
    const listbox = document.querySelector('#lb-manual');
    listbox.addEventListener('change', () => {
      document.querySelector('#lb-manual-sample').dataset.theme = listbox.value;
      document.querySelector('#lb-manual-status').textContent =
        `Previewing: ${listbox.selectedOptions[0].textContent.trim()}`;
    });
  }
</script>
```

### Disabled and disabled options

A disabled listbox is skipped by Tab and left out of the form. A disabled option can't be
selected and is skipped by the arrow keys and type-ahead.

```html
<!-- example: disabled -->
<div class="mn-stack mn-stack--gap-4">
  <minnow-listbox label="Seat" name="seat">
    <minnow-option>Window</minnow-option>
    <minnow-option disabled>Middle (taken)</minnow-option>
    <minnow-option>Aisle</minnow-option>
  </minnow-listbox>
  <minnow-listbox label="Meal" disabled>
    <minnow-option selected>Standard</minnow-option>
    <minnow-option>Vegetarian</minnow-option>
  </minnow-listbox>
</div>
```

### In a form, with `required`

With `required`, the form doesn't submit until something is selected, and the browser shows its
message next to the listbox. Press Enter in the listbox to submit, as in a native list.

```html
<!-- example: form -->
<form id="lb-form" class="mn-stack mn-stack--gap-4">
  <minnow-listbox name="topics" label="Topics to follow" multiple required>
    <minnow-option value="design">Design</minnow-option>
    <minnow-option value="code">Code</minnow-option>
    <minnow-option value="research">Research</minnow-option>
  </minnow-listbox>
  <div>
    <minnow-button type="submit">Save</minnow-button>
    <minnow-button type="reset">Reset</minnow-button>
  </div>
  <output id="lb-form-out"></output>
</form>
<script>
  {
    const form = document.querySelector('#lb-form');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const topics = new FormData(form).getAll('topics');
      document.querySelector('#lb-form-out').textContent = `Saved: ${topics.join(', ')}`;
    });
  }
</script>
```

### Hidden label

When the purpose is clear from what's around it, `hide-label` hides the label and keeps it as
the accessible name.

```html
<!-- example: hidden-label -->
<section>
  <h3>Sort by</h3>
  <minnow-listbox label="Sort by" hide-label name="sort">
    <minnow-option selected>Newest</minnow-option>
    <minnow-option>Oldest</minnow-option>
    <minnow-option>Most popular</minnow-option>
  </minnow-listbox>
</section>
```

### Controlled from script

Set `value` (or an option's `selected`) to change the selection, and read `selectedOptions`.
Listen for `change` to react to the user; changes made in code fire no events. `selectAll()` and
`deselectAll()` work the same way.

```html
<!-- example: controlled -->
<minnow-listbox id="lb-ctl" label="Columns" multiple>
  <minnow-option value="name" selected>Name</minnow-option>
  <minnow-option value="email">Email</minnow-option>
  <minnow-option value="phone">Phone</minnow-option>
  <minnow-option value="city">City</minnow-option>
</minnow-listbox>
<p>
  <minnow-button id="lb-ctl-all">Show all</minnow-button>
  <minnow-button id="lb-ctl-none">Show none</minnow-button>
  <span id="lb-ctl-status">Showing: name</span>
</p>
<script>
  {
    const listbox = document.querySelector('#lb-ctl');
    const status = document.querySelector('#lb-ctl-status');
    const show = () =>
      (status.textContent = `Showing: ${
        listbox.selectedOptions.map((o) => o.value).join(', ') || 'nothing'
      }`);
    listbox.addEventListener('change', show);
    document.querySelector('#lb-ctl-all').addEventListener('click', () => {
      listbox.selectAll(); // no change event: update the status yourself
      show();
    });
    document.querySelector('#lb-ctl-none').addEventListener('click', () => {
      listbox.deselectAll();
      show();
    });
  }
</script>
```

### Long lists

The listbox scrolls once it is taller than `--minnow-listbox-max-block-size` (16rem by default).
The highlighted option is always scrolled into view, and typing the first letters of an option
jumps to it.

```html
<!-- example: long -->
<minnow-listbox name="country" label="Country">
  <minnow-option>Argentina</minnow-option>
  <minnow-option>Australia</minnow-option>
  <minnow-option>Brazil</minnow-option>
  <minnow-option>Canada</minnow-option>
  <minnow-option>Denmark</minnow-option>
  <minnow-option>Egypt</minnow-option>
  <minnow-option>France</minnow-option>
  <minnow-option>Germany</minnow-option>
  <minnow-option>India</minnow-option>
  <minnow-option>Japan</minnow-option>
  <minnow-option>Kenya</minnow-option>
  <minnow-option>Mexico</minnow-option>
  <minnow-option>New Zealand</minnow-option>
  <minnow-option>Norway</minnow-option>
  <minnow-option>Portugal</minnow-option>
  <minnow-option>Spain</minnow-option>
</minnow-listbox>
```

### Themed

Set component tokens on the listbox or any ancestor, then use `::part()` for properties no token
covers. See `docs/guides/theming.md`.

```html
<!-- example: themed -->
<style>
  .lb-themed {
    --minnow-listbox-radius: 0.75rem;
    --minnow-listbox-border-color: #1c43b3;
    --minnow-listbox-option-bg-selected: #dce6fd;
    --minnow-listbox-option-fg-selected: #111d45;
    --minnow-listbox-max-block-size: 10rem;
  }
  .lb-themed minnow-listbox::part(group-label) {
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
</style>
<div class="lb-themed">
  <minnow-listbox name="flavour" label="Flavours" multiple>
    <minnow-option-group label="Classic">
      <minnow-option selected>Vanilla</minnow-option>
      <minnow-option>Chocolate</minnow-option>
      <minnow-option>Strawberry</minnow-option>
    </minnow-option-group>
    <minnow-option-group label="Seasonal">
      <minnow-option>Pistachio</minnow-option>
      <minnow-option>Mango</minnow-option>
    </minnow-option-group>
  </minnow-listbox>
</div>
```

When you change colors, check that text meets 4.5:1 on the listbox and on selected options, and
that the border and the focus ring meet 3:1.

## Keyboard

| Key                                         | One selection                                                 | `multiple`                                             |
| ------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------ |
| Tab                                         | Into the listbox, on the selected option (or the first)       | Into the listbox, on the first selected (or the first) |
| Down / Up                                   | Next / previous option; selects it (only moves with `manual`) | Next / previous option                                 |
| Home / End                                  | First / last option; selects it (only moves with `manual`)    | First / last option                                    |
| Page Down / Page Up                         | 10 options on; selects it (only moves with `manual`)          | 10 options on                                          |
| Letters                                     | The next option starting with what you type                   | The same, without selecting                            |
| Space                                       | Selects the highlighted option                                | Adds or removes the highlighted option                 |
| Enter                                       | Submits the form (selects it with `manual`)                   | Submits the form                                       |
| Shift + Down / Up                           | —                                                             | Moves and selects                                      |
| Shift + Space                               | —                                                             | Selects from the last selected option to here          |
| Control + Shift + Home / End (Command, Mac) | —                                                             | Selects to the first / last option                     |
| Control + A (Command + A, Mac)              | —                                                             | Selects all, or clears all when all are selected       |

Disabled options are skipped. The arrow keys stop at the ends.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property                                                          | Attribute    | Type                      | Default       | Description                                                                                                           |
| ----------------------------------------------------------------- | ------------ | ------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `multiple`                                                        | `multiple`   | `boolean`                 | `false`       | Several options can be selected.                                                                                      |
| `activation`                                                      | `activation` | `'automatic' \| 'manual'` | `'automatic'` | One selection: whether the arrow keys select as they move (`manual`: only Space or Enter selects).                    |
| `value`                                                           | none         | `string`                  | `''`          | The first selected option's value, or `''`. Setting it selects the first option with that value, and only it.         |
| `options`, `selectedOptions`                                      | none         | `MinnowOption[]`          | n/a           | Read-only: every option, and the selected ones, in order (grouped ones included).                                     |
| `disabled`                                                        | `disabled`   | `boolean`                 | `false`       | Removes it from the Tab order and leaves it out of form data and validation.                                          |
| `required`                                                        | `required`   | `boolean`                 | `false`       | At least one option must be selected.                                                                                 |
| `name`                                                            | `name`       | `string`                  | `''`          | Form field name. Nothing is submitted while it is empty; with `multiple`, each selected option is submitted under it. |
| `label`                                                           | `label`      | `string \| undefined`     | `undefined`   | Visible label as text; the `label` slot wins (markup).                                                                |
| `hideLabel`                                                       | `hide-label` | `boolean`                 | `false`       | Hides the label visually; it stays the accessible name.                                                               |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none         | as native                 | n/a           | Read-only, as on a native `<select>`.                                                                                 |

### Methods

| Method                       | Description                                                                                  |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| `selectAll()`                | Selects every enabled option (with `multiple`), without events.                              |
| `deselectAll()`              | Clears the selection, without events.                                                        |
| `checkValidity()`            | Returns `true` if valid; otherwise fires `invalid` and returns `false`.                      |
| `reportValidity()`           | Like `checkValidity()`, and also shows the browser's validation message next to the listbox. |
| `setCustomValidity(message)` | Sets a custom validation message; an empty string clears it.                                 |

### Events

| Event              | Type    | Fired when                                          |
| ------------------ | ------- | --------------------------------------------------- |
| `input`            | `Event` | The user changed the selection (bubbles, composed). |
| `change`           | `Event` | After `input` (bubbles, not composed).              |
| `invalid` (native) | `Event` | Validation failed.                                  |

No event fires for changes made in code (`value`, an option's `selected`, `selectAll()`,
`deselectAll()`), or for a key or click that leaves the selection as it was.

### Slots

| Slot      | Purpose                                                                       |
| --------- | ----------------------------------------------------------------------------- |
| (default) | `minnow-option` and `minnow-option-group` elements. Other content is ignored. |
| `label`   | Visible label, for markup; wins over the `label` attribute.                   |

### Parts

| Part          | Description                                                                                |
| ------------- | ------------------------------------------------------------------------------------------ |
| `base`        | Root: the label above the listbox.                                                         |
| `label`       | The visible label.                                                                         |
| `listbox`     | The listbox: the border, the focus ring, and the scrolling.                                |
| `group`       | Each group of options.                                                                     |
| `group-label` | Each group's heading.                                                                      |
| `option`      | Each option. Also `option-active` (highlighted), `option-selected`, and `option-disabled`. |
| `check`       | The check mark in each selected option.                                                    |

### CSS custom properties

| Token                                    | Falls back to                |
| ---------------------------------------- | ---------------------------- |
| `--minnow-listbox-bg`                    | `--minnow-color-surface`     |
| `--minnow-listbox-fg`                    | `--minnow-color-text`        |
| `--minnow-listbox-border-color`          | `--minnow-color-border`      |
| `--minnow-listbox-border-color-hover`    | `--minnow-color-action-bg`   |
| `--minnow-listbox-border-width`          | `--minnow-border-width`      |
| `--minnow-listbox-radius`                | `--minnow-radius-control`    |
| `--minnow-listbox-padding`               | `--minnow-space-1`           |
| `--minnow-listbox-gap`                   | `--minnow-space-2`           |
| `--minnow-listbox-max-block-size`        | `--minnow-size-listbox`      |
| `--minnow-listbox-option-padding-inline` | `--minnow-space-3`           |
| `--minnow-listbox-option-padding-block`  | `--minnow-space-2`           |
| `--minnow-listbox-option-min-size`       | `--minnow-target-size-min`   |
| `--minnow-listbox-option-bg-selected`    | `--minnow-color-selected-bg` |
| `--minnow-listbox-option-fg-selected`    | `--minnow-color-selected-fg` |
| `--minnow-listbox-group-label-fg`        | `--minnow-color-text-subtle` |
| `--minnow-listbox-fg-disabled`           | `--minnow-color-disabled-fg` |
| `--minnow-listbox-bg-disabled`           | `--minnow-color-disabled-bg` |
| `--minnow-listbox-focus-ring-color`      | `--minnow-focus-ring-color`  |
| `--minnow-listbox-focus-ring-width`      | `--minnow-focus-ring-width`  |
| `--minnow-listbox-focus-ring-offset`     | `--minnow-focus-ring-offset` |

### `minnow-option-group`

| Property   | Attribute  | Type      | Default | Description                                      |
| ---------- | ---------- | --------- | ------- | ------------------------------------------------ |
| `label`    | `label`    | `string`  | `''`    | The group's visible heading and accessible name. |
| `disabled` | `disabled` | `boolean` | `false` | Every option in the group is disabled.           |

### `minnow-option`

The same element as in Select: `value`, `selected` (the default selection; the live state is the
`selected` property), and `disabled`. In a listbox with `multiple`, setting an option's
`selected` leaves the others selected.

## Accessibility notes

- **Roles:** a `listbox` of `option`s, in `group`s named by their headings. With `multiple` it is
  marked multi-selectable, and every option says whether it is selected. Screen readers announce
  the name, "list box" (wording varies), and each option's name, selected state, and position.
- **Focus stays on the listbox.** The highlighted option is announced through
  `aria-activedescendant` and scrolled into view. Support varies between screen readers, so
  [Screen reader support](/accessibility/screen-readers/) lists results for each pairing.
- **Selection isn't color alone:** selected options have a check mark and a tinted background;
  the highlighted option has an outline while the listbox has focus.
- **Name:** the visible label, from `label` or the `label` slot (the slot wins); `hide-label`
  hides it and keeps it as the name. An `aria-label` or `aria-labelledby` on `<minnow-listbox>`
  itself is not used, and an external `<label for>` focuses the listbox but does not name it.
- **Descriptions:** a `<minnow-tooltip for>` describes the listbox. An `aria-describedby` on the
  element itself is not used.
- **Invalid:** the listbox is announced as invalid only after the user has tried to submit or
  changed the selection, as for native controls.
- **Disabled while focused:** like a native control, focus leaves it (to the page). Move focus
  somewhere useful before disabling a focused listbox.
- **Option text:** options are read as plain text. Keep it short, and don't start many options
  with the same words; screen reader users hear each option's whole text.
- **Touch:** options are at least 24 CSS px tall; tap to select (with `multiple`, tap to add or
  remove).
- **Forced colors** (e.g. Windows Contrast themes): selected options use the system highlight
  colors, the highlighted option has an outline in the text color, and the listbox has a solid
  border.
- **Reduced motion:** nothing in the listbox animates.

## Known limits

- **Control + click on a Mac** is a right-click (it opens the context menu), so use Command +
  click there; a plain click already adds or removes an option.
- **Enter in Firefox:** a native list in Firefox doesn't submit on Enter; `<minnow-listbox>` does,
  as in Chrome and Safari.
- **Not supported:** a horizontal listbox, rich content in options (only the text is shown),
  dragging to select a range, and searching (use [Combobox](/components/combobox/)).

## Do and don't

| Do                                                                                        | Don't                                                                              |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Give every listbox a visible label in the `label` slot, or a `label` attribute.           | Leave a listbox without a name.                                                    |
| Use `multiple` when people pick several things from a list too long for checkboxes.       | Use a listbox for two or three choices; radio buttons or checkboxes show them all. |
| Use `activation="manual"` when selecting an option does work (loads, filters, navigates). | Let each arrow key press trigger something slow or disruptive.                     |
| Keep option text short and distinct at the start, so typing a letter finds it.            | Start many options with the same words ("Option A", "Option B").                   |
| Group long lists with `<minnow-option-group>` and short headings.                         | Put links, buttons, or other controls in options; only the text is shown.          |
| Listen for `change` for user choices, and update your own state when you set `value`.     | Expect `change` when your code sets `value` or calls `selectAll()`.                |
| Theme with tokens, then `::part()`, and check contrast afterwards.                        | Style internals with selectors that pierce the shadow root.                        |
