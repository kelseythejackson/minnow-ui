# Button

`<minnow-button>` performs an action, submits or resets a form, or toggles a pressed state. It
implements the [WAI-ARIA APG Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/)
with a native `<button>` inside its shadow root, so the browser provides the button role,
keyboard activation (Enter and Space), focus, and the disabled state.

Specification and design decisions: [`button.spec.md`](./button.spec.md).

## Usage

With a bundler:

```js
import 'minnow'; // registers <minnow-button>
```

```html
<minnow-button>Save</minnow-button>
```

### Plain HTML setup (no bundler)

Every example on this page runs in plain HTML. To try one:

1. In the repository, run `npm install` and `npm run build`.
2. Save the page below as `button-example.html` in the repository root.
3. Paste an example where the comment says, run `python3 -m http.server 8000` from the
   repository root, and open `http://localhost:8000/button-example.html`.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>minnow-button example</title>
    <link rel="stylesheet" href="/src/tokens/tokens.css" />
    <script type="importmap">
      {
        "imports": {
          "lit": "/node_modules/lit/index.js",
          "lit/": "/node_modules/lit/",
          "lit-html": "/node_modules/lit-html/lit-html.js",
          "lit-html/": "/node_modules/lit-html/",
          "lit-element/": "/node_modules/lit-element/",
          "@lit/reactive-element": "/node_modules/@lit/reactive-element/reactive-element.js",
          "@lit/reactive-element/": "/node_modules/@lit/reactive-element/"
        }
      }
    </script>
    <script type="module" src="/dist/index.js"></script>
  </head>
  <body>
    <main>
      <h1>minnow-button example</h1>
      <!-- Paste an example here. -->
    </main>
  </body>
</html>
```

The page loads `tokens.css`. Without it the button still works, but has no default colors or
spacing, because component tokens fall back to the semantic tokens defined there.

## Examples

### Default

`type` defaults to `"button"`: it fires `click` and does nothing else, even inside a form.

```html
<!-- example: default -->
<minnow-button id="greet">Say hello</minnow-button>
<script>
  document.querySelector('#greet').addEventListener('click', () => alert('Hello'));
</script>
```

### Submit a form

Set `type="submit"`. Unlike a native `<button>`, this is not the default. `name` and `value`
are sent with the form data only when this button submits the form.

```html
<!-- example: submit -->
<form id="order">
  <label>Item <input name="item" value="Coffee" /></label>
  <minnow-button type="submit" name="action" value="buy">Buy</minnow-button>
  <minnow-button type="submit" name="action" value="save">Save for later</minnow-button>
</form>
<output id="result"></output>
<script>
  const order = document.querySelector('#order');
  order.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new URLSearchParams(new FormData(order)).toString();
    document.querySelector('#result').textContent = data;
  });
</script>
```

### Reset a form

```html
<!-- example: reset -->
<form>
  <label>Name <input name="name" value="Ada" /></label>
  <minnow-button type="reset">Reset</minnow-button>
</form>
```

### Disabled

A disabled button cannot be activated and is removed from the tab order.

```html
<!-- example: disabled -->
<minnow-button disabled>Unavailable</minnow-button>
```

### Disabled by a fieldset

A `<fieldset disabled>` disables the button without changing its `disabled` property, as with
native buttons. Buttons inside the fieldset's first `<legend>` stay enabled.

```html
<!-- example: fieldset-disabled -->
<form>
  <fieldset disabled>
    <legend>Shipping</legend>
    <label>Address <input name="address" /></label>
    <minnow-button type="submit">Ship</minnow-button>
  </fieldset>
</form>
```

### Icon-only

Give the button an accessible name with `label`, and hide the icon from assistive technology
with `aria-hidden="true"`.

```html
<!-- example: icon-only -->
<minnow-button label="Close">
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
    <path d="M3.3 2.3 8 7l4.7-4.7 1 1L9 8l4.7 4.7-1 1L8 9l-4.7 4.7-1-1L7 8 2.3 3.3z" />
  </svg>
</minnow-button>
```

### Start and end adornments

`start` and `end` follow the reading direction. Decorative icons get `aria-hidden="true"`;
meaningful text in a slot (such as a count) is part of the accessible name.

```html
<!-- example: adornments -->
<minnow-button>
  <span slot="start" aria-hidden="true">+</span>
  New message
</minnow-button>
<minnow-button>
  Inbox
  <span slot="end">3</span>
</minnow-button>
```

### Toggle button

Add `toggle` to make a two-state button. Activation flips `pressed` and fires
`minnow-toggle`. Keep the label the same in both states ("Mute", not "Mute"/"Unmute"); the
pressed state is announced separately.

```html
<!-- example: toggle -->
<minnow-button toggle id="mute">Mute</minnow-button>
<minnow-button toggle pressed>Bold</minnow-button>
<p id="status">Sound on</p>
<script>
  document.querySelector('#mute').addEventListener('minnow-toggle', (event) => {
    document.querySelector('#status').textContent = event.detail.pressed ? 'Muted' : 'Sound on';
  });
</script>
```

Setting `pressed` in code updates the state but does not fire `minnow-toggle`.

### Disabled toggle

```html
<!-- example: toggle-disabled -->
<minnow-button toggle pressed disabled>Bold</minnow-button>
```

### Associate with a form elsewhere on the page

The `form` attribute links the button to a form by ID, as with native controls.

```html
<!-- example: form-attribute -->
<form id="search" action="/" method="get">
  <label>Search <input name="q" /></label>
</form>
<minnow-button type="submit" form="search">Search</minnow-button>
```

### Right-to-left

The button follows the page or ancestor `dir`. `start` content is on the right in RTL.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-button>
    <span slot="start" aria-hidden="true">+</span>
    رسالة جديدة
  </minnow-button>
</div>
```

### Theming with tokens

Set component tokens on the element or any ancestor. See `docs/theming.md`.

```html
<!-- example: theming-tokens -->
<style>
  .danger {
    --minnow-button-bg: #b91c1c;
    --minnow-button-bg-hover: #991b1b;
    --minnow-button-bg-active: #7f1d1d;
    --minnow-button-radius: 999px;
  }
</style>
<minnow-button class="danger">Delete</minnow-button>
```

When you change colors, check that text still meets 4.5:1 against every background you set.

### Theming with parts

Use `::part` for properties no token covers.

```html
<!-- example: theming-parts -->
<style>
  minnow-button.caps::part(label) {
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
</style>
<minnow-button class="caps">Continue</minnow-button>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property   | Attribute  | Type                              | Default     | Description                                                              |
| ---------- | ---------- | --------------------------------- | ----------- | ------------------------------------------------------------------------ |
| `type`     | `type`     | `'button' \| 'submit' \| 'reset'` | `'button'`  | What activation does in a form.                                          |
| `disabled` | `disabled` | `boolean`                         | `false`     | Removes the button from the tab order and blocks activation.             |
| `name`     | `name`     | `string`                          | `''`        | Name sent with the form data when this button submits the form.          |
| `value`    | `value`    | `string`                          | `''`        | Value sent with `name`.                                                  |
| `label`    | `label`    | `string \| undefined`             | `undefined` | Accessible name when the visible content is not enough. Not reflected.   |
| `toggle`   | `toggle`   | `boolean`                         | `false`     | Makes the button a two-state toggle.                                     |
| `pressed`  | `pressed`  | `boolean`                         | `false`     | Toggle state. Ignored unless `toggle` is set.                            |
| `form`     | none       | `HTMLFormElement \| null`         | n/a         | Read-only. The owning form. Use the `form` attribute to associate by ID. |

### Events

| Event           | Detail                 | Fired when                                                               |
| --------------- | ---------------------- | ------------------------------------------------------------------------ |
| `minnow-toggle` | `{ pressed: boolean }` | The user activates a `toggle` button. Bubbles, composed, not cancelable. |

Native `click`, `focus`, `blur`, and `keydown` pass through unchanged. `click` does not reach
listeners while the button is disabled.

### Slots

| Slot      | Description                                |
| --------- | ------------------------------------------ |
| (default) | Label. Main source of the accessible name. |
| `start`   | Leading adornment, e.g. an icon.           |
| `end`     | Trailing adornment, e.g. an icon or count. |

### Parts

| Part    | Description                     |
| ------- | ------------------------------- |
| `base`  | The native `<button>`.          |
| `start` | Container for the `start` slot. |
| `label` | Container for the default slot. |
| `end`   | Container for the `end` slot.   |

### CSS custom properties

| Token                                  | Falls back to                      |
| -------------------------------------- | ---------------------------------- |
| `--minnow-button-bg`                   | `--minnow-color-action-bg`         |
| `--minnow-button-bg-hover`             | `--minnow-color-action-bg-hover`   |
| `--minnow-button-bg-active`            | `--minnow-color-action-bg-pressed` |
| `--minnow-button-bg-pressed`           | `--minnow-color-action-bg-pressed` |
| `--minnow-button-fg`                   | `--minnow-color-action-fg`         |
| `--minnow-button-bg-disabled`          | `--minnow-color-disabled-bg`       |
| `--minnow-button-fg-disabled`          | `--minnow-color-disabled-fg`       |
| `--minnow-button-padding-block`        | `--minnow-space-2`                 |
| `--minnow-button-padding-inline`       | `--minnow-space-4`                 |
| `--minnow-button-gap`                  | `--minnow-space-2`                 |
| `--minnow-button-radius`               | `--minnow-radius-md`               |
| `--minnow-button-border-width`         | `--minnow-border-width`            |
| `--minnow-button-border-color`         | `transparent`                      |
| `--minnow-button-border-color-pressed` | `--minnow-color-action-fg`         |
| `--minnow-button-focus-ring-color`     | `--minnow-focus-ring-color`        |
| `--minnow-button-focus-ring-width`     | `--minnow-focus-ring-width`        |
| `--minnow-button-focus-ring-offset`    | `--minnow-focus-ring-offset`       |
| `--minnow-button-min-size`             | `--minnow-target-size-min`         |

## Accessibility notes

- **Role and keyboard come from a native `<button>`.** Enter and Space activate it; no other
  keys are added.
- **Accessible name:** the slotted content, or `label` when set. `label` replaces the content
  name, so use it for icon-only buttons, not to add extra words. An `aria-label` or
  `aria-labelledby` attribute on `<minnow-button>` itself is not used; use `label`.
- **Descriptions** (`aria-describedby`) are not supported yet. They will come with Tooltip.
- **Toggle buttons:** keep the label constant; screen readers announce "pressed" / "not
  pressed" (exact wording varies by screen reader).
- **Disabled buttons leave the tab order.** If a focused button becomes disabled, browsers may
  move focus to the page body. Move focus to a sensible place before disabling a focused button.
- **Focus after activation is your job.** Per the APG: a button that opens a dialog moves focus
  into it; closing a dialog returns focus to the button that opened it; a button that does not
  change context (Apply, Recalculate) keeps focus.
- **Safari:** by default, Safari leaves buttons out of the Tab order and does not focus them on
  click. `<minnow-button>` behaves exactly like a native `<button>` in this respect.
- **Forced colors** (e.g. Windows Contrast themes): the button gets a visible border, pressed
  toggles use the system highlight color, and disabled text uses `GrayText`.
- **Target size:** at least 24×24 CSS px, even with no padding.

## Form notes and known limits

- `event.submitter` is `null` when a `<minnow-button>` submits a form; read the button's
  `name`/`value` from the form data instead.
- `formaction`, `formmethod`, `formenctype`, `formnovalidate`, and `formtarget` are not
  supported. Neither are `popovertarget`, `command`, or `commandfor`.
- **Pressing Enter in a native text field** submits a form only when the form has a native
  submit button (or a single field, depending on the browser). If `<minnow-button>` is the
  only submit button, handle Enter yourself or add Minnow text-entry components, which do.
- Calling `.click()` on `<minnow-button>` in code dispatches a `click` event but does not submit,
  reset, or toggle. Activate it through user interaction, or call `form.requestSubmit()`
  directly.

## Do and don't

| Do                                                               | Don't                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------- |
| Use `type="submit"` for buttons that submit a form.              | Rely on a default submit type; it is `"button"`.              |
| Use `label` for icon-only buttons and `aria-hidden` on the icon. | Put `aria-label` on `<minnow-button>`; it is not forwarded.   |
| Keep a toggle's label the same when it is pressed.               | Change "Mute" to "Unmute" and also use `toggle`.              |
| Use a link (`<a href>`) to navigate.                             | Use `<minnow-button>` to go to another page.                  |
| Move focus before disabling a focused button.                    | Disable the focused button and leave focus on the page body.  |
| Theme with tokens, then `::part`.                                | Style internals with selectors that pierce the shadow root.   |
| Check text contrast after changing color tokens.                 | Set background tokens without checking the text against them. |
