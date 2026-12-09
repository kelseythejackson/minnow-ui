# Input

`<minnow-input>` is a single-line text field for forms: text, email, URL, phone number, password,
or search. A native `<input>` does the typing, so every key, the right mobile keyboard, and
spellcheck work as usual. Input adds what you'd otherwise wire up by hand: a label, hint, and
error message connected for screen readers, errors that appear only once the user has had a
chance, a show-password button, a clear button for search, and a look that follows your tokens.

Specification and design decisions: [`input.spec.md`](./input.spec.md).

```html
<!-- example: hero -->
<form
  class="mn-stack mn-gap--3 mn-align--stretch mn-nowrap mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
  onsubmit="event.preventDefault()"
>
  <div class="mn-split mn-align--baseline">
    <strong>Contact</strong>
    <span class="mn-fg--subtle mn-text--sm">Step 2 of 3</span>
  </div>
  <minnow-input
    name="email"
    type="email"
    autocomplete="email"
    value="ada@example.com"
    hint="We’ll send your receipt here."
    label="Email"
  ></minnow-input>
  <minnow-input
    name="phone"
    type="tel"
    autocomplete="tel"
    hint="Only for delivery problems."
    label="Phone (optional)"
  ></minnow-input>
  <div><minnow-button variant="primary" type="submit">Continue to payment</minnow-button></div>
</form>
```

## Usage

With a bundler:

```js
import 'minnow/input'; // registers <minnow-input>
```

```html
<minnow-input
  name="email"
  type="email"
  autocomplete="email"
  hint="We'll send your receipt here."
  label="Email"
>
</minnow-input>
```

Give the field a visible label with the `label` attribute, or with the `label` slot when it needs
markup (the slot wins when both are set). `hide-label` hides it but keeps it as the field's name,
for a field whose purpose is clear without it (a search box with an icon, for example).

### Input or a native `<input>`?

- **Input** when you want the label, hint, and error handled, consistent styling, and the
  password and search buttons.
- **A native `<input>`** for sign-in forms where browser and password-manager autofill matter
  most, until autofill into Input is confirmed in every browser (see Known limits), and for
  types Input doesn't cover: number, date, color, range, file.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A field with a hint

```html
<!-- example: default -->
<div class="mn-stack">
  <minnow-input
    name="email"
    type="email"
    autocomplete="email"
    hint="We'll send your receipt here."
    label="Email"
  >
  </minnow-input>
</div>
```

### Variants

`variant` changes only the field's look: `outlined` (the default, a full border), `filled` (a
raised background with a bottom edge), or `underlined` (a bottom edge only). Every state, the
focus ring, and the error look the same in each.

```html
<!-- example: variants -->
<div class="mn-stack">
  <minnow-input name="v-outlined" label="Outlined" hint="The default"> </minnow-input>
  <minnow-input name="v-filled" variant="filled" label="Filled"> </minnow-input>
  <minnow-input name="v-underlined" variant="underlined" label="Underlined"> </minnow-input>
  <minnow-input
    name="v-error"
    variant="underlined"
    label="Underlined, with an error"
    error="Enter a city."
  >
  </minnow-input>
</div>
```

Use one variant per form. `underlined` is the hardest to recognize as a field, so keep it for
dense forms people already know. An unknown value looks like `outlined`, and the console warns
once.

### Types

`type` sets the keyboard on phones and the check the browser runs: `email` and `url` must look
like one, `tel` brings up the number pad.

```html
<!-- example: types -->
<div class="mn-stack">
  <minnow-input type="url" name="site" placeholder="https://example.com" label="Website">
  </minnow-input>
  <minnow-input type="tel" name="phone" autocomplete="tel" label="Phone number"> </minnow-input>
</div>
```

### Password

A password field has a show-password button. It keeps the cursor where it was, and screen
readers hear whether it's pressed. Add `no-reveal` to leave it out.

```html
<!-- example: password -->
<div class="mn-stack">
  <minnow-input
    type="password"
    name="password"
    autocomplete="new-password"
    minlength="12"
    hint="At least 12 characters."
    label="New password"
  >
  </minnow-input>
</div>
```

### Search

A search field shows a clear button while it has text, and Escape clears it in every browser.
With an icon and no visible label, set `label` and `hide-label`.

```html
<!-- example: search -->
<div class="mn-stack">
  <minnow-input type="search" label="Search the docs" hide-label value="tabs">
    <svg
      slot="start"
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5 14 14" />
    </svg>
  </minnow-input>
</div>
```

### Before and after the text

The `start` and `end` slots hold a symbol, a unit, or an icon inside the field. Hide decorative
ones from screen readers (`aria-hidden="true"`); a unit that matters, like the currency here,
belongs in the label too.

```html
<!-- example: adornments -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>List an item</strong>
  <minnow-input name="title" value="Folding bicycle, barely used" label="Title"></minnow-input>
  <minnow-input name="price" value="42.50" inputmode="decimal" label="Price (US dollars)">
    <span slot="start" aria-hidden="true">$</span>
    <span slot="end" aria-hidden="true">USD</span>
  </minnow-input>
</div>
```

### Errors after submitting

The browser's checks (`required`, `pattern`, `minlength`, the type) show their messages once the
user leaves a field they changed, or when they try to submit. Then the message follows what they
type and goes away when it's fixed. Press Submit with the fields empty.

```html
<!-- example: validation -->
<form class="mn-stack" id="signup-form">
  <minnow-input name="name" required autocomplete="name" label="Full name"> </minnow-input>
  <minnow-input
    name="postcode"
    required
    pattern="[0-9]{5}"
    inputmode="numeric"
    hint="Five digits."
    label="ZIP code"
  >
  </minnow-input>
  <minnow-button type="submit">Submit</minnow-button>
  <p id="signup-status" role="status"></p>
</form>

<script>
  document.querySelector('#signup-form').addEventListener('submit', (event) => {
    event.preventDefault();
    document.querySelector('#signup-status').textContent = 'Submitted.';
  });
</script>
```

The browser moves focus to the first field with an error, so its message is read right away.
Enter in a field submits the form, as it would with a native input.

### Your own error message

Set `error` for messages the browser can't know, such as a server's answer. It shows at once,
is read with the field, and keeps the form from submitting until you clear it.

```html
<!-- example: error -->
<div class="mn-stack">
  <minnow-input
    id="username-input"
    name="username"
    value="kelly"
    autocomplete="username"
    hint="Letters and numbers only."
    label="Username"
  >
  </minnow-input>
  <minnow-button id="username-check">Check availability</minnow-button>
</div>

<script>
  const usernameInput = document.querySelector('#username-input');
  document.querySelector('#username-check').addEventListener('click', () => {
    usernameInput.error =
      usernameInput.value === 'kelly' ? 'That username is taken. Try another.' : '';
  });
  usernameInput.addEventListener('input', () => {
    usernameInput.error = '';
  });
</script>
```

### Read-only and disabled

Read-only text can be focused, selected, and copied, and it's submitted. Disabled fields can't be
focused and aren't submitted.

```html
<!-- example: states -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Account</strong>
  <minnow-input name="account" value="ACC-2041" readonly label="Account number"></minnow-input>
  <div class="mn-stack mn-gap--1">
    <minnow-input
      name="plan"
      value="Team"
      disabled
      hint="Change your plan in Billing."
      label="Plan"
    >
    </minnow-input>
    <a href="#">Go to Billing</a>
  </div>
</div>
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .rounded-input {
    --minnow-input-radius: var(--minnow-radius-full);
    --minnow-input-padding-inline: var(--minnow-space-4);
    --minnow-input-border-color-hover: var(--minnow-color-blue-600);
  }
</style>
<div class="mn-stack">
  <minnow-input class="rounded-input" name="coupon" label="Coupon code"> </minnow-input>
</div>
```

`--minnow-input-filled-bg` sets the `filled` background, and `--minnow-input-underline-width` the
bottom edge of `filled` and `underlined`.

Keep the field's edge at 3:1 against the page and the placeholder at 4.5:1 against the field. In
`filled` and `underlined` the bottom edge is the whole boundary, so it must reach 3:1 on its own.
The typed text never goes below 16px, so Safari on iPhone doesn't zoom in on focus.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property       | Attribute      | Type      | Default                | Description                                                                                            |
| -------------- | -------------- | --------- | ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `type`         | `type`         | `string`  | `'text'`               | `text`, `email`, `url`, `tel`, `password`, or `search`.                                                |
| `value`        | none           | `string`  | `defaultValue`         | The live value. Setting it fires no events.                                                            |
| `defaultValue` | `value`        | `string`  | `''`                   | The starting value, restored on form reset.                                                            |
| `name`         | `name`         | `string`  | `''`                   | Form field name.                                                                                       |
| `label`        | `label`        | `string`  | none                   | Visible label as text; the `label` slot wins (markup). `hide-label` hides it and keeps it as the name. |
| `hint`         | `hint`         | `string`  | none                   | Hint as text; the `hint` slot wins (markup). Describes the control.                                    |
| `error`        | `error`        | `string`  | `''`                   | Your error message; blocks submission while set.                                                       |
| `required`     | `required`     | `boolean` | `false`                | Must have a value to submit.                                                                           |
| `readOnly`     | `readonly`     | `boolean` | `false`                | Focusable and submitted, not editable.                                                                 |
| `disabled`     | `disabled`     | `boolean` | `false`                | Not focusable, not submitted.                                                                          |
| `minLength`    | `minlength`    | `number`  | `-1`                   | Minimum characters typed.                                                                              |
| `maxLength`    | `maxlength`    | `number`  | `-1`                   | Maximum characters.                                                                                    |
| `pattern`      | `pattern`      | `string`  | `''`                   | Regular expression the value must match.                                                               |
| `placeholder`  | `placeholder`  | `string`  | `''`                   | An example; never the label.                                                                           |
| `autocomplete` | `autocomplete` | `string`  | `''`                   | Autofill hint, such as `email` or `current-password`.                                                  |
| `noReveal`     | `no-reveal`    | `boolean` | `false`                | Password: no show-password button.                                                                     |
| `revealLabel`  | `reveal-label` | `string`  | locale: `showPassword` | Name of the show-password button.                                                                      |
| `clearLabel`   | `clear-label`  | `string`  | locale: `clear`        | Search: name of the clear button.                                                                      |

`inputmode`, `enterkeyhint`, `spellcheck`, `autocapitalize`, and `autocorrect` on the element
are passed to the field. Methods: `select()`, `setSelectionRange()`, `setRangeText()`,
`checkValidity()`, `reportValidity()`, `setCustomValidity()`; properties `validity`,
`validationMessage`, `selectionStart`, `selectionEnd`, `selectionDirection`, `form`, `labels`.
Events: `input` and `change`, shaped like a native input's. Slots: `label`, `hint` (each with an attribute for plain text), `start`,
`end`.

## Accessibility notes

- **A native `<input>`** inside the element is what screen readers meet: a text field (a search
  field for `type="search"`) with its name, hint, and error.
- **Name it** with `label` or the `label` slot; `hide-label` hides the label but keeps the name. A
  `<label for>` outside the element focuses the field but doesn't name it yet, because a label
  can't reach into the element's shadow root.
- **The hint and the error** are read after the name, in that order. The error has an icon as
  well as color, so it doesn't rely on color alone.
- **Errors appear only after the user acts**: they leave a field they changed, or try to submit.
  Nothing is announced the moment an error appears; it's read when the user reaches the field,
  and the browser moves focus to the first invalid field on submit.
- **Placeholders aren't labels**: they disappear as you type. Use them for examples only.
- **The clear button isn't a Tab stop** (Escape does the same); the show-password button is.
- **`autocomplete`** on personal-data fields (name, email, address, phone) lets browsers fill
  them in (WCAG 1.3.5).
- **Windows Contrast themes**: the field, its edge, the focus ring, and the error icon use system
  colors.
- **Variants** change appearance only: the name, role, and announcements are the same in each.
  In `filled` and `underlined`, the bottom edge alone marks the field, at 3:1 against the page.

## Known limits

- **Autofill and password managers** may not find a field inside a shadow root in every browser
  and password manager. Until that's confirmed, use a native `<input>` for sign-in forms.
- **Single-line text only**: no `number`, date, color, range, or file. For multi-line text, use
  [Textarea](/components/textarea/).
- **No `list` suggestions** (`<datalist>`); a combobox will cover suggestions.
- **No character counter** yet.
- **`SubmitEvent.submitter`** is the default button when Enter clicks a native submit button.
  It's `null` when the default button is a `<minnow-button>` (its inner button can't be the
  submitter) or when there's no submit button, as natively.

## Do and don't

- **Do** give every field a visible label, and put format rules in the hint before the user
  types, not only in the error.
- **Do** set `autocomplete` on personal-data fields, and the right `type` for phones and email.
- **Do** write errors that say how to fix the problem ("Enter five digits").
- **Don't** use a placeholder as the label, or put important instructions only in it.
- **Don't** set `error` on page load for a field the user hasn't touched.
- **Don't** disable a field to show a value people may need to copy; make it read-only.
- **Don't** mix field variants in one form.
