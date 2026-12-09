# Radio Group

`<minnow-radio-group>` lets people pick one option from a short set: a size, a delivery speed, a
billing plan. It implements the
[WAI-ARIA APG Radio Group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/) with native
`<input type="radio">` elements, one for each `<minnow-radio>` inside it, rendered in the group's
own fieldset. So the browser provides the radio role, the checked state, "2 of 3", Space, and
validity; Minnow makes the arrow keys wrap in every browser. It takes part in forms like a set of
native radios with one `name`.

Specification and design decisions: [`radio-group.spec.md`](./radio-group.spec.md).

```html
<!-- example: hero -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Checkout</strong>
  <minnow-radio-group
    id="delivery"
    name="shipping"
    label="Delivery"
    hint="Orders placed before 2 pm ship today."
  >
    <minnow-radio value="standard" checked hint="3 to 5 working days. Free.">Standard</minnow-radio>
    <minnow-radio value="express" hint="Next working day. $4.95.">Express</minnow-radio>
    <minnow-radio value="collect" hint="Ready in two hours.">Collect in store</minnow-radio>
  </minnow-radio-group>
  <div
    class="mn-split mn-border"
    style="border-inline: 0; border-block-end: 0; padding-block-start: 0.75rem"
  >
    <span>Total</span>
    <strong id="delivery-total">$48.00</strong>
  </div>
</div>
<script>
  {
    const group = document.querySelector('#delivery');
    group.addEventListener('change', () => {
      document.querySelector('#delivery-total').textContent =
        group.value === 'express' ? '$52.95' : '$48.00';
    });
  }
</script>
```

## Usage

With a bundler:

```js
import 'minnow/radio-group'; // registers <minnow-radio-group> and <minnow-radio>
```

```html
<minnow-radio-group name="size" label="Size">
  <minnow-radio value="s">Small</minnow-radio>
  <minnow-radio value="m" checked>Medium</minnow-radio>
  <minnow-radio value="l">Large</minnow-radio>
</minnow-radio-group>
```

The group's `label` is its visible name, shown as the fieldset's legend; use the `label` slot for
markup. Each radio's text is its label: clicking it checks the radio. `checked` on a radio marks
the one checked at the start (and after a form reset); the group's `value` is the live choice.

### Radio group or something else?

- **Radio group** for a few options (up to about seven) that people should see all at once, where
  exactly one applies.
- **A [Select](/components/select/)** for a longer list, or where space is short.
- **A [Checkbox](/components/checkbox/)** for options that are independent (any number can be on),
  or a single yes/no.
- **A [Switch](/components/switch/)** for a setting that takes effect at once.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

```html
<!-- example: default -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-stack mn-gap--1">
    <strong>Fender, cylinder</strong>
    <span class="mn-fg--subtle">From $24.00</span>
  </div>
  <minnow-radio-group name="size" label="Size" orientation="horizontal">
    <minnow-radio value="s">Small</minnow-radio>
    <minnow-radio value="m" checked>Medium</minnow-radio>
    <minnow-radio value="l">Large</minnow-radio>
  </minnow-radio-group>
</div>
```

### In a row

`orientation="horizontal"` lays the radios out in a row that wraps when it runs out of room. The
arrow keys work the same either way. Keep rows short: two to four radios with short labels.

```html
<!-- example: horizontal -->
<minnow-radio-group name="answer" label="Was this page helpful?" orientation="horizontal">
  <minnow-radio value="yes">Yes</minnow-radio>
  <minnow-radio value="no">No</minnow-radio>
</minnow-radio-group>
```

### None checked at the start

Leave every radio unchecked when people must make a choice rather than accept a default. Add
`required` so the form won't submit until they do. Tab lands on the first radio.

```html
<!-- example: none-checked -->
<minnow-radio-group name="contact" label="How should we contact you?" required>
  <minnow-radio value="email">Email</minnow-radio>
  <minnow-radio value="phone">Phone</minnow-radio>
  <minnow-radio value="post">Post</minnow-radio>
</minnow-radio-group>
```

### A hint, and hints on radios

`hint` describes the group; screen readers read it with the group's name. A radio's `hint` adds a
line under its label and describes that radio only. Use the `hint` slot for markup.

```html
<!-- example: hints -->
<minnow-radio-group name="delivery" label="Delivery" hint="Orders placed before 2 pm ship today.">
  <minnow-radio value="standard" checked hint="3 to 5 working days. Free.">Standard</minnow-radio>
  <minnow-radio value="express" hint="Next working day. £4.95.">Express</minnow-radio>
  <minnow-radio value="collect" disabled hint="Back next week.">Collect in store</minnow-radio>
</minnow-radio-group>
```

### Markup in labels

A radio's content can hold markup; keep it to text formatting. When a radio has no content, its
`label` attribute is its label.

```html
<!-- example: markup -->
<minnow-radio-group name="plan">
  <span slot="label">Billing <strong>plan</strong></span>
  <minnow-radio value="annual"><strong>Annual</strong>, two months free</minnow-radio>
  <minnow-radio value="monthly" label="Monthly" checked></minnow-radio>
</minnow-radio-group>
```

### No visible label

When the question is clear from the layout around it, set `label` and hide it with `hide-label`:
it stays the group's name.

```html
<!-- example: hide-label -->
<div class="mn-stack mn-gap--3 mn-width--full">
  <div class="mn-split mn-align--center">
    <h3 style="margin: 0">Sort results</h3>
    <minnow-radio-group name="sort" label="Sort results" hide-label orientation="horizontal">
      <minnow-radio value="relevance" checked>Relevance</minnow-radio>
      <minnow-radio value="newest">Newest</minnow-radio>
      <minnow-radio value="price">Price</minnow-radio>
    </minnow-radio-group>
  </div>
  <ul class="mn-reset-list mn-stack mn-gap--2">
    <li class="mn-split mn-border mn-rounded--md" style="padding: 0.75rem 1rem">
      <strong>Berth B12</strong><span class="mn-fg--subtle">12 m · $42/night</span>
    </li>
    <li class="mn-split mn-border mn-rounded--md" style="padding: 0.75rem 1rem">
      <strong>Berth C3</strong><span class="mn-fg--subtle">10 m · $36/night</span>
    </li>
    <li class="mn-split mn-border mn-rounded--md" style="padding: 0.75rem 1rem">
      <strong>Berth A7</strong><span class="mn-fg--subtle">14 m · $55/night</span>
    </li>
  </ul>
</div>
```

### Disabled

A disabled radio can't be checked, and the arrow keys skip it. A disabled group disables every
radio, leaves the Tab order, and isn't submitted; so does a `<fieldset disabled>` around it.

```html
<!-- example: disabled -->
<div class="mn-stack">
  <minnow-radio-group name="seat" label="Seat">
    <minnow-radio value="aisle" checked>Aisle</minnow-radio>
    <minnow-radio value="window" disabled>Window (sold out)</minnow-radio>
    <minnow-radio value="middle">Middle</minnow-radio>
  </minnow-radio-group>
  <minnow-radio-group name="meal" label="Meal" disabled>
    <minnow-radio value="standard" checked>Standard</minnow-radio>
    <minnow-radio value="vegetarian">Vegetarian</minnow-radio>
  </minnow-radio-group>
</div>
```

### Errors

The browser's message shows under the group once someone tries to submit without choosing (a
required group). Set `error` for your own message: it shows at once, is read with the group, and
keeps the form from submitting until you clear it.

```html
<!-- example: error -->
<minnow-radio-group name="room" label="Room" error="That room was just booked. Pick another.">
  <minnow-radio value="single">Single</minnow-radio>
  <minnow-radio value="double">Double</minnow-radio>
</minnow-radio-group>
```

### In a form

The form data has `name=value` of the checked radio, and nothing when none is checked. Enter on a
radio submits the form through its submit button, as with native radios. A reset goes back to the
radio marked `checked`.

```html
<!-- example: form -->
<form id="order" class="mn-stack">
  <minnow-radio-group name="size" label="Size" required>
    <minnow-radio value="s">Small</minnow-radio>
    <minnow-radio value="m">Medium</minnow-radio>
    <minnow-radio value="l">Large</minnow-radio>
  </minnow-radio-group>
  <div class="mn-cluster">
    <minnow-button type="submit">Order</minnow-button>
    <minnow-button type="reset">Reset</minnow-button>
  </div>
</form>
<output id="order-result"></output>
<script>
  {
    const form = document.querySelector('#order');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      document.querySelector('#order-result').textContent = new URLSearchParams(
        new FormData(form),
      ).toString();
    });
  }
</script>
```

### Reacting to changes

`change` fires on the group after the user checks a radio (a click, Space, or an arrow key), with
`value` already updated. It doesn't fire when your code sets `value`.

```html
<!-- example: change-event -->
<minnow-radio-group id="theme" name="theme" label="Theme" orientation="horizontal">
  <minnow-radio value="light" checked>Light</minnow-radio>
  <minnow-radio value="dark">Dark</minnow-radio>
  <minnow-radio value="system">Match my device</minnow-radio>
</minnow-radio-group>
<p id="theme-status">Theme: light.</p>
<script>
  {
    const group = document.querySelector('#theme');
    group.addEventListener('change', () => {
      document.querySelector('#theme-status').textContent = `Theme: ${group.value}.`;
    });
  }
</script>
```

### Theming with tokens

Each `--minnow-radio-group-*` token falls back to the matching `--minnow-checkbox-*` token, so a
Checkbox theme covers radios too. Set radio-group tokens to style radios on their own.

```html
<!-- example: theming-tokens -->
<style>
  .eco {
    --minnow-radio-group-bg-checked: #15803d;
    --minnow-radio-group-bg-checked-hover: #166534;
    --minnow-radio-group-control-size: 1.25rem;
    --minnow-radio-group-row-gap: 0.75rem;
  }
</style>
<minnow-radio-group class="eco" name="shipping" label="Shipping">
  <minnow-radio value="ground" checked>Ground, lowest emissions</minnow-radio>
  <minnow-radio value="air">Air</minnow-radio>
</minnow-radio-group>
```

When you change colors, check that the dot has at least 3:1 against the checked fill, and the
unchecked edge at least 3:1 against the page.

### Theming with parts

Use `::part` for properties no token covers.

```html
<!-- example: theming-parts -->
<style>
  minnow-radio-group.cards::part(radio) {
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--minnow-color-border);
    border-radius: var(--minnow-radius-box);
  }
  minnow-radio-group.cards::part(label) {
    font-weight: var(--minnow-font-weight-strong);
  }
</style>
<minnow-radio-group class="cards" name="speed" label="Speed" orientation="horizontal">
  <minnow-radio value="std" checked>Standard</minnow-radio>
  <minnow-radio value="fast">Fast</minnow-radio>
</minnow-radio-group>
```

## Keyboard

The group is one Tab stop.

| Key                      | Action                                                                     |
| ------------------------ | -------------------------------------------------------------------------- |
| Tab / Shift + Tab        | Into the group: the checked radio, or the first enabled one; then out      |
| Space                    | Checks the focused radio                                                   |
| Down Arrow / Right Arrow | The next radio, checked; from the last, the first                          |
| Up Arrow / Left Arrow    | The previous radio, checked; from the first, the last                      |
| Enter                    | Submits the form through its submit button (as native radios); no checking |

The arrows skip disabled radios. In right-to-left, Right and Left swap. With Safari's default
settings, radios aren't Tab stops (Safari's own setting, as for native radios).

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### `<minnow-radio-group>`

| Property            | Attribute     | Type                      | Default      | Description                                                                                   |
| ------------------- | ------------- | ------------------------- | ------------ | --------------------------------------------------------------------------------------------- |
| `value`             | none          | `string`                  | the default  | The checked radio's `value`, or `''`. Setting it checks that radio (or none); no events.      |
| `name`              | `name`        | `string`                  | `''`         | Form field name.                                                                              |
| `required`          | `required`    | `boolean`                 | `false`      | A radio must be checked for the form to submit.                                               |
| `disabled`          | `disabled`    | `boolean`                 | `false`      | Disables every radio; leaves the Tab order and the form data.                                 |
| `orientation`       | `orientation` | `string`                  | `'vertical'` | `vertical` (a column) or `horizontal` (a wrapping row).                                       |
| `label`             | `label`       | `string \| undefined`     | `undefined`  | The visible label as text; the `label` slot wins. `hide-label` hides it and keeps it as name. |
| `hideLabel`         | `hide-label`  | `boolean`                 | `false`      | Hides the label visually.                                                                     |
| `hint`              | `hint`        | `string \| undefined`     | `undefined`  | The group's hint as text; the `hint` slot wins.                                               |
| `error`             | `error`       | `string`                  | `''`         | Your error message: shown, read with the group, and the form won't submit.                    |
| `form`              | none          | `HTMLFormElement \| null` | n/a          | Read-only. The owning form. Use the `form` attribute to associate by ID.                      |
| `labels`            | none          | `NodeList`                | n/a          | Read-only. Associated `<label>` elements.                                                     |
| `validity`          | none          | `ValidityState`           | n/a          | Read-only. `valueMissing` when required and none is checked.                                  |
| `validationMessage` | none          | `string`                  | n/a          | Read-only. The browser's validation message.                                                  |
| `willValidate`      | none          | `boolean`                 | n/a          | Read-only. `false` while disabled.                                                            |

Methods: `focus()` (the checked radio, else the first enabled one), `blur()`, `checkValidity()`,
`reportValidity()`, `setCustomValidity(message)`.

### `<minnow-radio>`

| Property   | Attribute  | Type                  | Default     | Description                                                            |
| ---------- | ---------- | --------------------- | ----------- | ---------------------------------------------------------------------- |
| `value`    | `value`    | `string`              | `''`        | What the form submits when this radio is checked.                      |
| `checked`  | `checked`  | `boolean`             | `false`     | Checked at the start and after a reset. The live state is the group's. |
| `disabled` | `disabled` | `boolean`             | `false`     | Can't be checked or focused; the arrows skip it.                       |
| `label`    | `label`    | `string \| undefined` | `undefined` | The label as text, when the radio has no content.                      |
| `hint`     | `hint`     | `string \| undefined` | `undefined` | A line under the label that describes this radio.                      |

A `<minnow-radio>` has no shadow root or styles of its own: it's shown inside the group.

### Events

| Event    | Fired when                                                                                    |
| -------- | --------------------------------------------------------------------------------------------- |
| `input`  | The user checked a radio (a click, Space, an arrow key). From the native radio; composed.     |
| `change` | Right after `input`, on the group. A plain `Event` that bubbles and is not composed (native). |

Native `click`, `focus`, `blur`, `keydown`, and `invalid` pass through.

### Slots

| Slot      | Description                                                             |
| --------- | ----------------------------------------------------------------------- |
| (default) | The `<minnow-radio>` elements; each one's content is shown as its label |
| `label`   | The group's label, for markup; wins over the `label` attribute          |
| `hint`    | The group's hint, for markup; wins over the `hint` attribute            |

### Parts

| Part                  | Description                                                                 |
| --------------------- | --------------------------------------------------------------------------- |
| `base`                | The `<fieldset>`: label, hint, radios, error                                |
| `label`               | The `<legend>`: the group's label                                           |
| `hint`                | The group's hint                                                            |
| `radios`              | The column or row of radios                                                 |
| `radio`               | A radio's row (`<label>`, one per radio): the pointer target and focus ring |
| `control`             | The native radio, drawn as the circle (each)                                |
| `indicator`           | The dot shown when checked (each)                                           |
| `radio-label`         | Around the radio's content (each)                                           |
| `radio-hint`          | The radio's hint (each)                                                     |
| `error`, `error-icon` | The error message and its icon                                              |

### CSS custom properties

| Token                                        | Falls back to                                                        |
| -------------------------------------------- | -------------------------------------------------------------------- |
| `--minnow-radio-group-control-size`          | `--minnow-checkbox-size`, then `--minnow-control-size`               |
| `--minnow-radio-group-indicator-size`        | half the circle                                                      |
| `--minnow-radio-group-border-width`          | `--minnow-checkbox-border-width`, then `--minnow-border-width`       |
| `--minnow-radio-group-border-color`          | `--minnow-checkbox-border-color`, then `--minnow-color-border`       |
| `--minnow-radio-group-border-color-hover`    | `--minnow-checkbox-border-color-hover`, then action background       |
| `--minnow-radio-group-bg`                    | `--minnow-checkbox-bg`, then `--minnow-color-surface`                |
| `--minnow-radio-group-bg-checked`            | `--minnow-checkbox-bg-checked`, then `--minnow-color-action-bg`      |
| `--minnow-radio-group-bg-checked-hover`      | `--minnow-checkbox-bg-checked-hover`, then action hover background   |
| `--minnow-radio-group-indicator-color`       | `--minnow-checkbox-indicator-color`, then `--minnow-color-action-fg` |
| `--minnow-radio-group-fg`                    | `--minnow-checkbox-fg`, then `--minnow-color-text`                   |
| `--minnow-radio-group-border-color-disabled` | `--minnow-checkbox-border-color-disabled`, then disabled text        |
| `--minnow-radio-group-bg-disabled`           | `--minnow-checkbox-bg-disabled`, then disabled background            |
| `--minnow-radio-group-fg-disabled`           | `--minnow-checkbox-fg-disabled`, then disabled text                  |
| `--minnow-radio-group-gap`                   | `--minnow-checkbox-gap`, then `--minnow-space-2`                     |
| `--minnow-radio-group-row-gap`               | `--minnow-space-2`                                                   |
| `--minnow-radio-group-min-size`              | `--minnow-checkbox-min-size`, then `--minnow-target-size-min`        |
| `--minnow-radio-group-hint-fg`               | `--minnow-color-text-subtle`                                         |
| `--minnow-radio-group-error-fg`              | `--minnow-color-danger-icon`                                         |
| `--minnow-radio-group-focus-ring-color`      | `--minnow-checkbox-focus-ring-color`, then the focus ring color      |
| `--minnow-radio-group-focus-ring-width`      | `--minnow-checkbox-focus-ring-width`, then the focus ring width      |
| `--minnow-radio-group-focus-ring-offset`     | `--minnow-checkbox-focus-ring-offset`, then the focus ring offset    |

## Accessibility notes

- **Native radios, one group.** The radios are real `<input type="radio">` elements in one
  fieldset with the `radiogroup` role, so the browser exposes the group's name, each radio's name
  and state, and its position ("2 of 3") for screen readers to announce.
- **Names:** the group is named by its label (the legend); each radio by its own content, or its
  `label` attribute. A radio's hint describes it and isn't part of its name. An `aria-label` or
  `aria-labelledby` on the elements themselves isn't used.
- **Descriptions:** the group's hint, and its error when there is one, are read with the group.
- **External `<label for>`:** points focus at the checked radio, but doesn't name the group; use
  `label`.
- **Required and errors:** `required` is exposed on the group. The group isn't announced as
  invalid until someone tries to submit, or you set `error`.
- **Focus** is shown as a ring around the whole row (the circle and its label). If a focused radio
  is removed, focus moves to the radio in its place, or the last one. If a focused radio becomes
  disabled, browsers may move focus to the page body: move it first.
- **Windows Contrast themes:** circles keep a visible edge, the checked dot uses the text color,
  and disabled radios use `GrayText`.
- **Reduced motion:** the circle's color changes instantly.
- **Target size:** the circle is 16 CSS px, but each row (circle and label) is at least 24 CSS px
  tall and is all clickable.

## Form notes and known limits

- **Value:** `name=value` of the checked radio; nothing when none is checked, without `name`, or
  while disabled. A radio's `value` defaults to `''` (a native radio's is `on`): always set it.
- **One check at a time:** setting `value` to a value no radio has checks none. Two radios with
  the same value: the first is checked.
- **Reset** goes back to the radio marked `checked` (the last one, if several are marked, as
  native parsing does).
- **Back/forward:** when the browser restores the form, the group gets its value back (the form
  restore callback).
- **`change` doesn't cross shadow roots**, like a native radio's. Inside another component's
  shadow root, listen there, or listen for `input`, which crosses.
- **`click.preventDefault()`** cancels the check, as natively: no `input` or `change`.
- **Modifier keys:** Control, Alt, or Meta with an arrow is left to the browser (Safari moves
  without wrapping; Chrome and Firefox do nothing), because screen readers use those keys.
- **In a [Toolbar](/components/toolbar/):** the group's keys change, as APG's toolbar example
  does. The toolbar's arrows go through the radios one at a time and on to the next control; the
  other arrows move between the radios without checking them; Space or Enter checks.
- **Not supported yet:** radios laid out as separate elements anywhere on the page (all radios are
  inside the group).

## Do and don't

| Do                                                                     | Don't                                                        |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| Give the group a `label` (or the `label` slot) that asks the question. | Rely on a nearby heading alone to name it; use `hide-label`. |
| Give every radio a `value`.                                            | Leave `value` empty; the form submits an empty string.       |
| Check a sensible default, or leave none checked and set `required`.    | Check a default that people might submit without noticing.   |
| Keep to a few short options; use a Select for long lists.              | Put links or buttons inside a radio's label.                 |
| Read the group's `value`, and listen for `change` on the group.        | Read `checked` on a `<minnow-radio>` for the live choice.    |
| Theme with tokens (Checkbox's tokens cover radios), then `::part`.     | Style internals with selectors that pierce the shadow root.  |
| Check the dot and edge contrast after changing tokens.                 | Set colors without checking 3:1 for the dot and the edge.    |
