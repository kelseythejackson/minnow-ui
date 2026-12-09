# Spinbutton

`<minnow-spinbutton>` is a number field with − and + buttons: guests, nights, quantities, a
font size. It implements the
[WAI-ARIA APG Spinbutton pattern](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/) with a
native `<input type="number">` underneath, in the same field as [Input](/components/input/):
label, hint, error, and adornments. Minnow adds Home, End, Page Up, and Page Down, named
buttons, words for the value, and a field the mouse wheel doesn't change.

Specification and design decisions: [`spinbutton.spec.md`](./spinbutton.spec.md).

```html
<!-- example: hero -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Your basket</strong>
  <ul id="basket-lines" class="mn-reset-list mn-stack mn-gap--3">
    <li class="mn-split mn-align--center">
      <div class="mn-stack mn-gap--1">
        <strong>Mooring line, 12 m</strong>
        <span class="mn-fg--subtle mn-text--sm">$48.00 each</span>
      </div>
      <div class="mn-cluster mn-align--center mn-gap--4">
        <minnow-spinbutton
          class="qty"
          data-price="48"
          name="qty-1"
          min="1"
          max="10"
          value="2"
          decrement-label="Remove one"
          increment-label="Add one"
          label="Quantity, Mooring line, 12 m"
          hide-label
        ></minnow-spinbutton>
        <span class="line-total" style="min-inline-size: 4rem; text-align: end">$96.00</span>
      </div>
    </li>
    <li class="mn-split mn-align--center">
      <div class="mn-stack mn-gap--1">
        <strong>Fender, cylinder</strong>
        <span class="mn-fg--subtle mn-text--sm">$24.00 each</span>
      </div>
      <div class="mn-cluster mn-align--center mn-gap--4">
        <minnow-spinbutton
          class="qty"
          data-price="24"
          name="qty-2"
          min="1"
          max="10"
          value="1"
          decrement-label="Remove one"
          increment-label="Add one"
          label="Quantity, Fender, cylinder"
          hide-label
        ></minnow-spinbutton>
        <span class="line-total" style="min-inline-size: 4rem; text-align: end">$24.00</span>
      </div>
    </li>
  </ul>
  <div
    class="mn-split mn-border"
    style="border-inline: 0; border-block-end: 0; padding-block-start: 0.75rem"
  >
    <span>Subtotal</span>
    <strong id="basket-subtotal">$120.00</strong>
  </div>
</div>
<script>
  {
    const lines = document.querySelector('#basket-lines');
    lines.addEventListener('input', () => {
      let subtotal = 0;
      lines.querySelectorAll('li').forEach((li) => {
        const qty = li.querySelector('.qty');
        const total = (qty.value ?? 0) * Number(qty.dataset.price);
        li.querySelector('.line-total').textContent = `$${total.toFixed(2)}`;
        subtotal += total;
      });
      document.querySelector('#basket-subtotal').textContent = `$${subtotal.toFixed(2)}`;
    });
  }
</script>
```

## Usage

With a bundler:

```js
import 'minnow/spinbutton'; // registers <minnow-spinbutton>
```

```html
<minnow-spinbutton name="adults" min="1" max="8" value="2" label="Adults"> </minnow-spinbutton>
```

Without `min` and `max` the number has no limits; with them, Home and End go to the limits and
the buttons stop there. Without `value`, the field starts empty.

### Spinbutton or something else?

- **Spinbutton** for a small whole number people nudge up or down (guests, quantity), or type.
- **A [Slider](/components/slider/)** when where the value sits in a range matters more than the
  exact number.
- **An [Input](/components/input/)** for numbers that aren't quantities: phone numbers, card
  numbers, postcodes, years of birth. A spinbutton's keys and buttons would change them by
  accident. Use `inputmode="numeric"` on the Input.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Guests

```html
<!-- example: default -->
<form
  class="mn-stack mn-gap--3 mn-align--stretch mn-nowrap mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
  onsubmit="event.preventDefault()"
>
  <strong>Book a stay</strong>
  <div class="mn-cluster mn-align--start">
    <minnow-input name="dates" value="12 – 15 Dec" label="Dates"></minnow-input>
    <minnow-spinbutton
      name="adults"
      min="1"
      max="8"
      value="2"
      decrement-label="Remove adult"
      increment-label="Add adult"
      label="Adults"
    ></minnow-spinbutton>
    <minnow-spinbutton
      name="children"
      min="0"
      max="8"
      value="0"
      decrement-label="Remove child"
      increment-label="Add child"
      hint="Under 12"
      label="Children"
    ></minnow-spinbutton>
  </div>
  <div><minnow-button variant="primary" type="submit">Search</minnow-button></div>
</form>
```

Name the buttons for what they do (`decrement-label`, `increment-label`): "Add adult" says more
to a screen reader or voice control user than "Increase". At a limit, that button is shown
unavailable but stays reachable.

### Without buttons

`no-buttons` leaves a plain number field; the keys still work.

```html
<!-- example: no-buttons -->
<minnow-spinbutton name="year" min="1900" max="2100" value="2026" no-buttons label="Year">
</minnow-spinbutton>
```

### Words for the value

`valueFormatter` gives screen readers words instead of the number; the field still shows the
number. Put a unit people need to see in the `end` slot.

```html
<!-- example: words -->
<minnow-spinbutton id="stay-length" min="1" max="30" value="3" label="Length of stay">
  <span slot="end">nights</span>
</minnow-spinbutton>

<script>
  document.querySelector('#stay-length').valueFormatter = (value) =>
    value === 1 ? '1 night' : `${value} nights`;
</script>
```

### Decimals and larger steps

`step` sets how far Up, Down, and the buttons move; values are `min` plus whole steps. Page Up and
Page Down move a tenth of the range when both limits are set, or `page-step`. A step with a
fraction brings up a keyboard with a decimal point on phones.

```html
<!-- example: decimals -->
<minnow-spinbutton
  name="weight"
  min="0"
  max="50"
  step="0.5"
  value="2.5"
  page-step="5"
  hint="Up to 50 kg, in half kilograms."
  label="Parcel weight"
>
  <span slot="end">kg</span>
</minnow-spinbutton>
```

Type a dot for the decimal point. Browsers handle a comma differently (some drop it, Firefox
marks the field invalid), so don't rely on one.

### Reacting to changes

`input` fires as the number changes (typing, keys, buttons); `change` fires after each key or
button press, and when the user leaves the field after typing. Read `value`: a number, or `null`
when the field is empty or doesn't hold a number.

```html
<!-- example: events -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-stack mn-gap--1">
    <strong>Harbour fireworks</strong>
    <span class="mn-fg--subtle mn-text--sm">31 December, 23:30 · $25 each</span>
  </div>
  <div class="mn-cluster mn-align--end">
    <minnow-spinbutton
      id="ticket-count"
      min="1"
      max="10"
      value="2"
      label="Tickets"
    ></minnow-spinbutton>
    <p id="ticket-total" style="margin: 0; padding-block-end: 0.6rem">Total: $50</p>
  </div>
  <div><minnow-button variant="primary">Buy tickets</minnow-button></div>
</div>
<script>
  {
    const tickets = document.querySelector('#ticket-count');
    tickets.addEventListener('input', () => {
      const count = tickets.value ?? 0;
      document.querySelector('#ticket-total').textContent = `Total: $${count * 25}`;
    });
  }
</script>
```

### In a form, with validation

`required`, `min`, `max`, and `step` are checked as on a native number field. The browser's message
shows under the field once the user has left it or tried to submit; `error` shows your own.

```html
<!-- example: form -->
<form class="mn-stack mn-align--start" id="rooms-form">
  <minnow-spinbutton
    name="rooms"
    min="1"
    max="4"
    required
    hint="1 to 4 rooms per booking."
    label="Rooms"
  >
  </minnow-spinbutton>
  <minnow-button type="submit">Check availability</minnow-button>
  <output id="rooms-output"></output>
</form>

<script>
  document.querySelector('#rooms-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new URLSearchParams(new FormData(event.target));
    document.querySelector('#rooms-output').textContent = `Submitted: ${data}`;
  });
</script>
```

Enter in the field submits the form, as in a native field.

### Read-only and disabled

```html
<!-- example: states -->
<div class="mn-stack">
  <minnow-spinbutton value="2" readonly hint="Part of your fare." label="Included bags">
  </minnow-spinbutton>
  <minnow-spinbutton value="0" disabled hint="Choose a seat first." label="Extra bags">
  </minnow-spinbutton>
</div>
```

A read-only field is focusable and submitted; its buttons are unavailable. A disabled one is
skipped and not submitted.

### Theming with tokens

Each `--minnow-spinbutton-*` token falls back to the matching `--minnow-input-*` token, so a theme
for Input covers the spinbutton's field too.

```html
<!-- example: theming -->
<style>
  .roomy-spinbutton {
    --minnow-spinbutton-inline-size: 12rem;
    --minnow-spinbutton-radius: var(--minnow-radius-full);
    --minnow-spinbutton-button-fg: var(--minnow-color-blue-600);
  }
</style>
<minnow-spinbutton class="roomy-spinbutton" min="0" max="99" value="12" label="Quantity">
</minnow-spinbutton>
```

Keep the buttons at 3:1 and the field's edge at 3:1 against the page.

## Keyboard

| Key                | Action                                                            |
| ------------------ | ----------------------------------------------------------------- |
| Up Arrow           | Increases by `step`                                               |
| Down Arrow         | Decreases by `step`                                               |
| Page Up            | Increases by a larger step (a tenth of the range, or `page-step`) |
| Page Down          | Decreases by a larger step                                        |
| Home               | Goes to `min`, if there is one                                    |
| End                | Goes to `max`, if there is one                                    |
| Enter              | Submits the form                                                  |
| Typing and editing | As in any text field                                              |

Without a limit, and with Shift, Home and End move the caret, as in a text field. The buttons
aren't Tab stops: the keys do the same.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property                                                                  | Attribute                            | Type              | Default                        | Description                                                                    |
| ------------------------------------------------------------------------- | ------------------------------------ | ----------------- | ------------------------------ | ------------------------------------------------------------------------------ |
| `value`                                                                   | none                                 | `number \| null`  | the default                    | The live number; `null` when empty or not a number. Not clamped.               |
| `defaultValue`                                                            | `value`                              | `number \| null`  | `null`                         | The starting number, restored on form reset.                                   |
| `min`, `max`                                                              | same                                 | `number`          | none                           | The limits.                                                                    |
| `step`                                                                    | `step`                               | `number \| 'any'` | `1`                            | How far Up, Down, and the buttons move.                                        |
| `pageStep`                                                                | `page-step`                          | `number`          | see Keyboard                   | How far Page Up and Page Down move.                                            |
| `valueFormatter`                                                          | none                                 | `function`        | none                           | `(value) => words`, read instead of the number.                                |
| `decrementLabel`, `incrementLabel`                                        | `decrement-label`, `increment-label` | `string`          | locale: `decrease`, `increase` | The buttons' names.                                                            |
| `noButtons`                                                               | `no-buttons`                         | `boolean`         | `false`                        | Hides the buttons.                                                             |
| `label`, `error`                                                          | same                                 | `string`          | none                           | As Input: `label` is the visible label (the slot wins); `hide-label` hides it. |
| `hint`                                                                    | `hint`                               | `string`          | none                           | Hint as text; the `hint` slot wins (markup). Describes the control.            |
| `name`, `required`, `readOnly`, `disabled`, `placeholder`, `autocomplete` | same (`readonly`)                    | as native         | as native                      | As a native number field.                                                      |

Methods: `stepUp(n)`, `stepDown(n)`, `select()`, `checkValidity()`, `reportValidity()`,
`setCustomValidity()`. Read-only: `valueText` (the formatter's words), `effectivePageStep`.
Events: `input` and `change`, shaped like a native field's. Slots: `label`, `hint` (each with an attribute for plain text), `start`, `end`.

## Accessibility notes

- **A native number field** is what assistive technology meets: a spinbutton with its name,
  value, and limits (only when set), described by the hint and any error.
- **The buttons** are named (`decrement-label`, `increment-label`), left out of the Tab order (the
  keys do the same), and reachable by touch screen readers and voice control. At a limit they're
  marked unavailable but stay discoverable.
- **Pressing a button** with the mouse keeps or puts focus in the field. When focus is on a button
  (a touch screen reader), the new value is announced.
- **Invalid** is shown after the user has committed a value or tried to submit, with the message
  under the field and read with it, as in Input.
- **The mouse wheel** doesn't change a focused field (Chrome would otherwise change it as the page
  scrolls); the page scrolls instead.
- **Windows Contrast themes:** the field and buttons use system colors.

## Known limits

- **No number formatting**: no thousands separators or currency inside the field; put a symbol
  or unit in `start` or `end`.
- **A dot is the decimal point**; a comma is handled differently by each browser.
- **Typed text isn't corrected**: a number outside the limits is kept and shown as invalid.
- **Typing letters**: Chrome and Safari ignore them; Firefox keeps them and marks the field invalid.

## Do and don't

- **Do** give the buttons names that say what they change.
- **Do** say the limits in the hint ("1 to 8"), so everyone knows them before trying.
- **Do** use `valueFormatter` when a unit matters to the meaning.
- **Don't** use a spinbutton for numbers that aren't quantities (phone, card, postcode); use an
  Input with `inputmode="numeric"`.
- **Don't** use it for a wide range people scan (a price from 0 to 10,000); use a Slider or a
  Multi-Thumb Slider.
