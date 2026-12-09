# Button

`<minnow-button>` performs an action, submits or resets a form, or toggles a pressed state. It
implements the [WAI-ARIA APG Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/)
with a native `<button>` inside its shadow root, so the browser provides the button role,
keyboard activation (Enter and Space), focus, and the disabled state.

Specification and design decisions: [`button.spec.md`](./button.spec.md).

```html
<!-- example: hero -->
<form class="mn-cluster mn-align--end" onsubmit="event.preventDefault()">
  <minnow-input label="Display name" value="Ada Moreno" name="display-name"></minnow-input>
  <minnow-button variant="primary" type="submit">Save changes</minnow-button>
</form>
```

## Usage

With a bundler:

```js
import 'minnow'; // registers <minnow-button>
```

```html
<minnow-button>Save</minnow-button>
```

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Variants

`variant` changes the look only. `default` (no attribute) is the dark button; `primary` uses the
action color; `success`, `warning`, and `danger` use the status hues. Color is never the only
cue, so say what the button does in its label ("Delete project", not "OK").

```html
<!-- example: variants -->
<div class="mn-cluster">
  <minnow-button>Save draft</minnow-button>
  <minnow-button variant="primary">Publish</minnow-button>
  <minnow-button variant="success">Mark as paid</minnow-button>
  <minnow-button variant="warning">Retry upload</minnow-button>
  <minnow-button variant="danger">Delete project</minnow-button>
</div>
```

### Sizes

`size` sets the height, padding, and text size: `xs` (24px), `s` (32px), `m` (40px, the
default), `l` (48px), and `xl` (56px). `small`, `medium`, and `large` are the same as `s`, `m`,
and `l`. `m` keeps the page's text size, so a medium button lines up with text fields. `xs`
stays at the 24px minimum target; use it only where space is tight.

```html
<!-- example: sizes -->
<div class="mn-cluster">
  <minnow-button size="xs">Extra small</minnow-button>
  <minnow-button size="s">Small</minnow-button>
  <minnow-button>Medium</minnow-button>
  <minnow-button size="l">Large</minnow-button>
  <minnow-button size="xl">Extra large</minnow-button>
</div>
```

### Pill

`pill` fully rounds the ends.

```html
<!-- example: pill -->
<div class="mn-cluster">
  <minnow-avatar initials="AM"></minnow-avatar>
  <div class="mn-stack mn-gap--0">
    <strong>Ada Moreno</strong>
    <span class="mn-fg--subtle mn-text--sm">Harbour master, Westhaven</span>
  </div>
  <minnow-button pill>Follow</minnow-button>
</div>
```

### Icon-only

Give the button an accessible name with `label`, and hide the icon from assistive technology
with `aria-hidden="true"`.

```html
<!-- example: icon-only -->
<div
  class="mn-split mn-nowrap mn-align--start mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-stack mn-gap--1">
    <strong>Berth B12 is booked</strong>
    <span class="mn-fg--subtle">Arrive after 14:00 and check in at the harbour office.</span>
  </div>
  <minnow-button label="Close" size="s">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M3.3 2.3 8 7l4.7-4.7 1 1L9 8l4.7 4.7-1 1L8 9l-4.7 4.7-1-1L7 8 2.3 3.3z" />
    </svg>
  </minnow-button>
</div>
```

### Start and end

`start` and `end` follow the reading direction. Decorative icons get `aria-hidden="true"`;
meaningful text in a slot (such as a count) is part of the accessible name.

```html
<!-- example: slots -->
<div class="mn-cluster">
  <minnow-button>
    <svg
      slot="start"
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
    >
      <path d="M8 3v10M3 8h10" />
    </svg>
    New message
  </minnow-button>
  <minnow-button>
    Inbox
    <minnow-badge slot="end" count="3" label="3 unread"></minnow-badge>
  </minnow-button>
</div>
```

### Toggle button

Add `toggle` to make a two-state button. Activation flips `pressed` and fires
`minnow-toggle`. Keep the label the same in both states ("Mute", not "Mute"/"Unmute"); the
pressed state is announced separately.

```html
<!-- example: toggle -->
<div class="mn-stack mn-gap--2 mn-border mn-rounded--md" style="padding: 1rem 1.25rem">
  <strong>Morning tide</strong>
  <span class="mn-fg--subtle mn-text--sm">Harbour sounds · 1:24 / 3:42</span>
  <minnow-progress label="Played" hide-label value="38" max="100"></minnow-progress>
  <div class="mn-cluster">
    <minnow-button toggle id="mute">
      <svg
        slot="start"
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linejoin="round"
      >
        <path d="M2.5 6h2.5l3.5-3v10L5 10H2.5z" />
      </svg>
      Mute
    </minnow-button>
    <span id="status" class="mn-fg--subtle">Sound on</span>
  </div>
</div>
<script>
  document.querySelector('#mute').addEventListener('minnow-toggle', (event) => {
    document.querySelector('#status').textContent = event.detail.pressed ? 'Muted' : 'Sound on';
  });
</script>
```

Setting `pressed` in code updates the state but does not fire `minnow-toggle`.

Inside a [Toolbar](/components/toolbar/), a button with no `variant` is quiet: no fill until
hovered, icons in the subtle text color, and a pressed toggle in the solid action color.

### Disabled toggle

```html
<!-- example: toggle-disabled -->
<minnow-button toggle pressed disabled>Bold</minnow-button>
```

### Plain action

`type` defaults to `"button"`: it fires `click` and does nothing else, even inside a form.

```html
<!-- example: default -->
<div class="mn-stack mn-gap--2">
  <div class="mn-cluster">
    <div class="mn-stack mn-gap--0">
      <strong>Mooring line, 12 m</strong>
      <span class="mn-fg--subtle">€48.00</span>
    </div>
    <minnow-button id="add-line">Add to basket</minnow-button>
  </div>
  <p id="basket" class="mn-fg--subtle" style="margin: 0">Basket: empty</p>
</div>
<script>
  let items = 0;
  document.querySelector('#add-line').addEventListener('click', () => {
    items += 1;
    document.querySelector('#basket').textContent =
      `Basket: ${items} ${items === 1 ? 'item' : 'items'}`;
  });
</script>
```

### Disabled

A disabled button cannot be activated and is removed from the tab order. Say why next to it, and
enable it as soon as the reason goes away.

```html
<!-- example: disabled -->
<div class="mn-stack mn-gap--2">
  <minnow-checkbox id="accept-terms">I accept the berth terms</minnow-checkbox>
  <div class="mn-cluster">
    <minnow-button id="book-berth" variant="primary" disabled>Book berth</minnow-button>
    <span id="book-reason" class="mn-fg--subtle">Accept the terms to book.</span>
  </div>
</div>
<script>
  document.querySelector('#accept-terms').addEventListener('change', (event) => {
    const accepted = event.target.checked;
    document.querySelector('#book-berth').disabled = !accepted;
    document.querySelector('#book-reason').hidden = accepted;
  });
</script>
```

### Disabled by a fieldset

A `<fieldset disabled>` disables the button without changing its `disabled` property, as with
native buttons. Buttons inside the fieldset's first `<legend>` stay enabled.

```html
<!-- example: fieldset-disabled -->
<form>
  <fieldset disabled>
    <legend>Shipping</legend>
    <div
      class="mn-flex mn-flex--column mn-flex--row@md mn-align--end mn-justify--between mn-gap--4"
      style="inline-size: 100%"
    >
      <minnow-input name="address" autocomplete="street-address" label="Address"></minnow-input>
      <minnow-button type="submit">Ship</minnow-button>
    </div>
  </fieldset>
</form>
```

### Theming with tokens

Set component tokens on the element or any ancestor. See `docs/guides/theming.md`.

```html
<!-- example: theming-tokens -->
<style>
  .brand {
    --minnow-button-bg: #4338ca;
    --minnow-button-bg-hover: #3730a3;
    --minnow-button-bg-active: #312e81;
    --minnow-button-fg: #ffffff;
  }
</style>
<minnow-button class="brand">Upgrade</minnow-button>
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

| Property   | Attribute  | Type                                                                  | Default     | Description                                                                      |
| ---------- | ---------- | --------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `type`     | `type`     | `'button' \| 'submit' \| 'reset'`                                     | `'button'`  | What activation does in a form.                                                  |
| `disabled` | `disabled` | `boolean`                                                             | `false`     | Removes the button from the tab order and blocks activation.                     |
| `name`     | `name`     | `string`                                                              | `''`        | Name sent with the form data when this button submits the form.                  |
| `value`    | `value`    | `string`                                                              | `''`        | Value sent with `name`.                                                          |
| `label`    | `label`    | `string \| undefined`                                                 | `undefined` | Accessible name when the visible content is not enough. Not reflected.           |
| `toggle`   | `toggle`   | `boolean`                                                             | `false`     | Makes the button a two-state toggle.                                             |
| `pressed`  | `pressed`  | `boolean`                                                             | `false`     | Toggle state. Ignored unless `toggle` is set.                                    |
| `variant`  | `variant`  | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger'`        | `'default'` | Appearance. Reflected; an unknown value shows `default` and warns.               |
| `size`     | `size`     | `'xs' \| 's' \| 'm' \| 'l' \| 'xl' \| 'small' \| 'medium' \| 'large'` | `'m'`       | Height, padding, and text size. Reflected; an unknown value shows `m` and warns. |
| `pill`     | `pill`     | `boolean`                                                             | `false`     | Fully rounds the ends. Reflected.                                                |
| `form`     | none       | `HTMLFormElement \| null`                                             | n/a         | Read-only. The owning form. Use the `form` attribute to associate by ID.         |

### Events

| Event           | Detail                 | Fired when                                                               |
| --------------- | ---------------------- | ------------------------------------------------------------------------ |
| `minnow-toggle` | `{ pressed: boolean }` | The user activates a `toggle` button. Bubbles, composed, not cancelable. |

Native `click`, `focus`, `blur`, and `keydown` pass through unchanged. `click` does not reach
listeners while the button is disabled. As on a native button, `preventDefault()` on `click`
cancels the toggle and the form action, and `el.click()` (or an external `<label for>`)
activates the button. Page `click` listeners run before the toggle, so they read the old
`pressed`; `minnow-toggle` comes after it.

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

| Token                                  | Falls back to                                                                                 |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `--minnow-button-bg`                   | the variant's `--minnow-color-<tone>-solid-bg` (`--minnow-color-action-bg` for primary)       |
| `--minnow-button-bg-hover`             | the variant's `-solid-bg-hover`                                                               |
| `--minnow-button-bg-active`            | the variant's `-solid-bg-pressed`                                                             |
| `--minnow-button-bg-pressed`           | the variant's `-solid-bg-pressed`                                                             |
| `--minnow-button-fg`                   | the variant's `-solid-fg`                                                                     |
| `--minnow-button-fg-pressed`           | `--minnow-button-fg`, then the variant's text color (`--minnow-color-action-fg` in a toolbar) |
| `--minnow-button-bg-disabled`          | `--minnow-color-disabled-bg`                                                                  |
| `--minnow-button-fg-disabled`          | `--minnow-color-disabled-fg`                                                                  |
| `--minnow-button-padding-block`        | `--minnow-space-1` (none at `xs`)                                                             |
| `--minnow-button-padding-inline`       | the size's (`--minnow-space-4` at `m`)                                                        |
| `--minnow-button-gap`                  | the size's (`--minnow-space-2` at `m`)                                                        |
| `--minnow-button-font-size`            | the size's (`--minnow-font-size-xs` to `-xl`; the page's at `m`)                              |
| `--minnow-button-line-height`          | `--minnow-type-label-md-line-height` (1.25), not the page's                                   |
| `--minnow-button-radius`               | `--minnow-radius-button`                                                                      |
| `--minnow-button-font-weight`          | `--minnow-font-weight-medium`                                                                 |
| `--minnow-button-border-width`         | `--minnow-border-width`                                                                       |
| `--minnow-button-border-color`         | `transparent`                                                                                 |
| `--minnow-button-border-color-pressed` | the variant's text color                                                                      |
| `--minnow-button-focus-ring-color`     | `--minnow-focus-ring-color`                                                                   |
| `--minnow-button-focus-ring-width`     | `--minnow-focus-ring-width`                                                                   |
| `--minnow-button-focus-ring-offset`    | `--minnow-focus-ring-offset`                                                                  |
| `--minnow-button-min-size`             | the size's (`--minnow-size-control-xs` to `-xl`; `--minnow-size-control-min` at `m`)          |
| `--minnow-button-shadow`               | `none`                                                                                        |
| `--minnow-button-shadow-active`        | `none`                                                                                        |

## Accessibility notes

- **Role and keyboard come from a native `<button>`.** Enter and Space activate it; no other
  keys are added.
- **Accessible name:** the slotted content, or `label` when set. `label` replaces the content
  name, so use it for icon-only buttons, not to add extra words. An `aria-label` or
  `aria-labelledby` attribute on `<minnow-button>` itself is not used; use `label`.
- **Descriptions:** an `aria-describedby` on `<minnow-button>` is not forwarded. Use
  `<minnow-tooltip>`, which describes the inner button.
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
  toggles use the system highlight color, disabled text uses `GrayText`, and any theme shadow is
  removed.
- **Flat by default.** Hover, pressed, and disabled each change the background, and a pressed
  toggle adds an inner ring, so no state depends on a shadow. A theme can add one with
  `--minnow-button-shadow` and `--minnow-button-shadow-active`.
- **Size:** at least 40px tall by default (`--minnow-size-control-min`), so buttons line up with
  text fields and selects. If you lower `--minnow-button-min-size`, keep it at 24×24 CSS px or
  more (WCAG 2.5.8).
- **Reduced motion:** color changes are instant instead of easing.

## Form notes and known limits

- `event.submitter` is `null` when a `<minnow-button>` submits a form; read the button's
  `name`/`value` from the form data instead.
- `formaction`, `formmethod`, `formenctype`, `formnovalidate`, and `formtarget` are not
  supported. Neither are `popovertarget`, `command`, or `commandfor`.
- **Pressing Enter in a native text field** submits a form only when the form has a native
  submit button (or a single field, depending on the browser). Minnow's text-entry components
  (Input, Spinbutton, Combobox) submit through `<minnow-button type="submit">` themselves.
- A `click` listener on `window` added before the page loads Minnow runs before the button acts,
  so its `preventDefault()` still cancels; one added later on `window` runs after, too late to
  cancel. Listeners on the button or any ancestor element always run in time.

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
