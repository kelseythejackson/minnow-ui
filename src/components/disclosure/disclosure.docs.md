# Disclosure

`<minnow-disclosure>` shows and hides a section of content with a button. It implements the
[WAI-ARIA APG Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) with a
native `<button>` inside its shadow root, so screen readers announce a button that is
"expanded" or "collapsed", and Enter and Space toggle it. It is also the first component with
Minnow's **open contract**, which later components with an open state follow.

Specification and design decisions: [`disclosure.spec.md`](./disclosure.spec.md).

```html
<!-- example: hero -->
<div class="mn-stack mn-gap--3 mn-width--full">
  <div class="mn-split mn-align--center">
    <div class="mn-cluster mn-gap--3 mn-align--center">
      <svg
        class="mn-rounded--md"
        viewBox="0 0 120 120"
        role="img"
        aria-label="A coil of blue mooring line on a wooden pontoon"
        style="display: block; inline-size: 5rem; flex: none; block-size: auto"
      >
        <rect width="120" height="120" fill="var(--minnow-color-warning-bg)" />
        <circle
          cx="60"
          cy="62"
          r="40"
          fill="none"
          stroke="var(--minnow-color-info-border)"
          stroke-width="10"
        />
        <circle
          cx="60"
          cy="62"
          r="22"
          fill="none"
          stroke="var(--minnow-color-info-border)"
          stroke-width="10"
        />
      </svg>
      <div class="mn-stack mn-gap--1">
        <strong class="mn-text--lg">Mooring line, 12 m</strong>
        <span>$48.00</span>
      </div>
    </div>
    <minnow-button variant="primary">Add to basket</minnow-button>
  </div>
  <div>
    <minnow-disclosure open>
      <span slot="summary">Shipping details</span>
      <p>Orders ship within two business days. Tracking arrives by email.</p>
    </minnow-disclosure>
    <minnow-disclosure>
      <span slot="summary">Return policy</span>
      <p>Return unused items within 30 days for a full refund.</p>
    </minnow-disclosure>
    <minnow-disclosure>
      <span slot="summary">Care instructions</span>
      <p>Rinse in fresh water after use and dry it out of direct sun.</p>
    </minnow-disclosure>
  </div>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/disclosure'; // registers <minnow-disclosure>
```

```html
<minnow-disclosure>
  <span slot="summary">Shipping details</span>
  <p>Orders ship within two business days.</p>
</minnow-disclosure>
```

Put the button's label in the `summary` slot and the content in the default slot. The summary is
inside a button, so keep it to plain text and inline elements: no headings, links, or controls.

### Disclosure or native `<details>`?

The native `<details>` and `<summary>` elements need no JavaScript and are a good choice when:

- you only need to show and hide content, with the browser's default look;
- you don't need events that tell you the user opened or closed it, or a way to cancel that;
- you don't need the button inside a heading.

Use `<minnow-disclosure>` when you want:

- the same button semantics on every platform (VoiceOver announces a native `<summary>` as a
  "disclosure triangle" rather than a button);
- `minnow-open` / `minnow-close` events for user actions only, and cancelable
  `minnow-before-open` / `minnow-before-close`;
- Minnow's tokens, parts, focus ring, and forced-colors styling;
- the button inside a heading (`heading-level`), so the section appears in the page outline.

For several sections in a row, use [`<minnow-accordion>`](/components/accordion/), which gives
every header the same heading level and can keep one open at a time.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Closed (default)

```html
<!-- example: default -->
<form
  class="mn-stack mn-gap--3 mn-align--stretch mn-nowrap mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
  onsubmit="event.preventDefault()"
>
  <strong>Book a berth</strong>
  <div class="mn-cluster">
    <minnow-input name="arrival" value="12 Dec" label="Arrival"></minnow-input>
    <minnow-input name="length" value="11 m" label="Boat length"></minnow-input>
  </div>
  <minnow-disclosure>
    <span slot="summary">Add a note for the harbour office</span>
    <minnow-textarea name="note" label="Note" rows="2"></minnow-textarea>
  </minnow-disclosure>
  <div><minnow-button variant="primary" type="submit">Request berth</minnow-button></div>
</form>
```

### Open by default

The `open` attribute starts it open. It reflects: when the user toggles, the attribute is added
or removed, so `minnow-disclosure[open]` always matches the current state.

```html
<!-- example: open -->
<minnow-disclosure open>
  <span slot="summary">Return policy</span>
  <p>Return unused items within 30 days for a full refund.</p>
</minnow-disclosure>
```

### Rich content

The content slot takes any content. Keep the summary short; it becomes the button's name.

```html
<!-- example: rich-content -->
<div class="mn-width--full">
  <minnow-disclosure open>
    <span slot="summary">Order <em>#1042</em> · 2 December</span>
    <table class="mn-width--full">
      <caption class="mn-visually-hidden">
        Items in order 1042
      </caption>
      <tr>
        <th scope="row" style="text-align: start; font-weight: normal">Mooring line, 12 m × 2</th>
        <td style="text-align: end">$96.00</td>
      </tr>
      <tr>
        <th scope="row" style="text-align: start; font-weight: normal">Fender, cylinder × 1</th>
        <td style="text-align: end">$24.00</td>
      </tr>
      <tr>
        <th scope="row" style="text-align: start">Total</th>
        <td style="text-align: end"><strong>$120.00</strong></td>
      </tr>
    </table>
    <p><a href="#receipt">Download the receipt</a></p>
  </minnow-disclosure>
  <minnow-disclosure>
    <span slot="summary">Order <em>#1031</em> · 14 November</span>
    <p>Shackle, stainless × 4. Total $18.00.</p>
  </minnow-disclosure>
  <minnow-disclosure>
    <span slot="summary">Order <em>#1017</em> · 30 October</span>
    <p>Boat hook, telescopic × 1. Total $36.00.</p>
  </minnow-disclosure>
</div>
```

### Controlled from script

Set `open`, or call `show()`, `hide()`, or `toggle()`. These change the state without firing
`minnow-open` or `minnow-close`, which are for user actions only. If focus is inside the content
when you close it, focus moves to the disclosure's button.

```html
<!-- example: controlled -->
<p>
  <minnow-button id="expand-all">Show all</minnow-button>
  <minnow-button id="collapse-all">Hide all</minnow-button>
</p>
<div id="faq">
  <minnow-disclosure>
    <span slot="summary">Can I change my order?</span>
    <p>Yes, until it ships.</p>
  </minnow-disclosure>
  <minnow-disclosure>
    <span slot="summary">Do you ship abroad?</span>
    <p>We ship to 40 countries.</p>
  </minnow-disclosure>
</div>
<script>
  {
    const items = () => document.querySelectorAll('#faq minnow-disclosure');
    document.querySelector('#expand-all').addEventListener('click', () => {
      for (const item of items()) item.show();
    });
    document.querySelector('#collapse-all').addEventListener('click', () => {
      for (const item of items()) item.hide();
    });
  }
</script>
```

### Listening to events

`minnow-open` and `minnow-close` fire after the user opens or closes it, once the change is on
screen. `minnow-before-open` and `minnow-before-close` fire first and can be canceled. All four
bubble, cross shadow roots, and have `detail: { open }`.

```html
<!-- example: events -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-cluster mn-gap--2 mn-align--center">
    <minnow-avatar initials="AM"></minnow-avatar>
    <strong>Ada Moreno</strong>
    <span class="mn-fg--subtle mn-text--sm">09:12</span>
  </div>
  <p>Can we move the crew briefing to 08:30 tomorrow?</p>
  <minnow-disclosure id="draft">
    <span slot="summary">Draft reply</span>
    <minnow-textarea id="reply-text" label="Reply" rows="2"></minnow-textarea>
  </minnow-disclosure>
  <p id="draft-status" class="mn-fg--subtle mn-text--sm">Closed.</p>
</div>
<script>
  {
    const draft = document.querySelector('#draft');
    const status = document.querySelector('#draft-status');
    draft.addEventListener('minnow-before-close', (event) => {
      // Keep it open while there is unsent text.
      if (document.querySelector('#reply-text').value.trim()) {
        event.preventDefault();
        status.textContent = 'Send or clear the reply before closing.';
      }
    });
    draft.addEventListener('minnow-open', () => (status.textContent = 'Open.'));
    draft.addEventListener('minnow-close', () => (status.textContent = 'Closed.'));
  }
</script>
```

### As a section heading

`heading-level` puts the button inside a real heading of that level, so the section shows up in
the page outline and in screen readers' heading lists. `region` makes the open content a landmark
named by the button, which helps when it holds headings or a form.

```html
<!-- example: heading -->
<minnow-disclosure heading-level="3" region>
  <span slot="summary">Delivery options</span>
  <p>Courier to your door, or pickup from a locker near you.</p>
</minnow-disclosure>
```

### Theming with tokens

Set component tokens on the element or any ancestor. See `docs/guides/theming.md`.

```html
<!-- example: theming-tokens -->
<style>
  .boxed {
    --minnow-disclosure-bg: #eff4ff;
    --minnow-disclosure-bg-hover: #dce6fd;
    --minnow-disclosure-padding-inline: 1rem;
    --minnow-disclosure-content-padding: 1rem;
    --minnow-disclosure-radius: 0;
  }
</style>
<minnow-disclosure class="boxed">
  <span slot="summary">Technical specifications</span>
  <p>Weight 1.2 kg. Battery life 10 hours.</p>
</minnow-disclosure>
```

When you change colors, check that the summary text still meets 4.5:1 against the button
background, including on hover.

### Theming with parts

Use `::part` for properties no token covers.

```html
<!-- example: theming-parts -->
<style>
  minnow-disclosure.full::part(button) {
    inline-size: 100%;
  }
  minnow-disclosure.full::part(content) {
    border-inline-start: 2px solid #6f6f6f;
  }
</style>
<minnow-disclosure class="full">
  <span slot="summary">Warranty</span>
  <p>Two years, parts and labour.</p>
</minnow-disclosure>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property        | Attribute        | Type                            | Default     | Description                                                                                                               |
| --------------- | ---------------- | ------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `open`          | `open`           | `boolean`                       | `false`     | Whether the content is shown. Reflects.                                                                                   |
| `label`         | `label`          | `string \| undefined`           | `undefined` | Accessible name of the button when the summary is not enough.                                                             |
| `headingLevel`  | `heading-level`  | `1`–`6` \| `undefined`          | `undefined` | Puts the button inside a heading of this level. No heading when unset or invalid.                                         |
| `region`        | `region`         | `boolean`                       | `false`     | While open, makes the content a region landmark (a `<section>`) named by the button. Reflects.                            |
| `iconPlacement` | `icon-placement` | `'end' \| 'start' \| undefined` | `undefined` | Where the icon sits: before the summary when unset or `start`, after it with `end`. Reflects; other values read as unset. |

Methods: `show()`, `hide()`, and `toggle(force?)`, which returns the new state. None of them fire
events.

### Events

| Event                 | Detail     | Fired when                                                                    |
| --------------------- | ---------- | ----------------------------------------------------------------------------- |
| `minnow-before-open`  | `{ open }` | The user is about to open it. Cancelable: `preventDefault()` keeps it closed. |
| `minnow-before-close` | `{ open }` | The user is about to close it. Cancelable: `preventDefault()` keeps it open.  |
| `minnow-open`         | `{ open }` | The user opened it; the content is already visible.                           |
| `minnow-close`        | `{ open }` | The user closed it; the content is already hidden.                            |

All four bubble and are composed. They fire for user actions (click, Enter, Space, and
find-in-page revealing a match), never when your code sets `open` or calls a method. Native
`click`, `focus`, `blur`, and `keydown` pass through from the inner button.

### Slots

| Slot      | Description                                              |
| --------- | -------------------------------------------------------- |
| `summary` | The button's label. Plain text and inline elements only. |
| (default) | The content that is shown and hidden.                    |

### Parts

| Part      | Description                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `base`    | Root; wraps the button and the content.                                                                                       |
| `heading` | The native heading (`h1`–`h6`) around the button, when `heading-level` is set.                                                |
| `button`  | The native disclosure button; carries the focus outline.                                                                      |
| `icon`    | The marker: points to inline-end when closed and down when open. Before the summary, or after it with `icon-placement="end"`. |
| `summary` | Container for the `summary` slot.                                                                                             |
| `content` | The container that is shown and hidden; the button's `aria-controls` target.                                                  |

### CSS custom properties

| Token                                    | Falls back to                     |
| ---------------------------------------- | --------------------------------- |
| `--minnow-disclosure-fg`                 | `--minnow-color-text`             |
| `--minnow-disclosure-bg`                 | `transparent`                     |
| `--minnow-disclosure-bg-hover`           | `--minnow-color-surface-hover`    |
| `--minnow-disclosure-radius`             | `--minnow-radius-button`          |
| `--minnow-disclosure-font-weight`        | `--minnow-font-weight-strong`     |
| `--minnow-disclosure-padding-block`      | `--minnow-space-2`                |
| `--minnow-disclosure-padding-inline`     | `--minnow-space-2`                |
| `--minnow-disclosure-gap`                | `--minnow-space-2`                |
| `--minnow-disclosure-icon-size`          | `--minnow-control-size`           |
| `--minnow-disclosure-content-padding`    | `--minnow-space-2`                |
| `--minnow-disclosure-button-inline-size` | `auto` (the width of its content) |
| `--minnow-disclosure-min-size`           | `--minnow-target-size-min`        |
| `--minnow-disclosure-focus-ring-color`   | `--minnow-focus-ring-color`       |
| `--minnow-disclosure-focus-ring-width`   | `--minnow-focus-ring-width`       |
| `--minnow-disclosure-focus-ring-offset`  | `--minnow-focus-ring-offset`      |
| `--minnow-disclosure-motion-duration`    | `--minnow-motion-duration-medium` |
| `--minnow-disclosure-motion-easing`      | `--minnow-motion-easing`          |

## Accessibility notes

- **Role and keyboard come from a native `<button>`.** Screen readers announce "button,
  collapsed" or "button, expanded" (wording varies). Enter and Space toggle it; no other keys
  are added.
- **Accessible name:** the summary text, or `label` when set. `label` replaces the summary as
  the name, so use it only when the summary alone is unclear (for example an icon). An
  `aria-label` on `<minnow-disclosure>` itself is not used.
- **Closed content is hidden from everyone:** it is not rendered, Tab skips links and controls
  inside it, and screen readers cannot reach it. It is still searchable with the browser's
  find-in-page, which opens the disclosure to show a match (support varies by browser).
- **Focus:** if focus is inside the content when the disclosure closes, focus moves to its
  button, so keyboard users are not left on the page body.
- **Headings:** to make the disclosure a section heading, set `heading-level`; the button then
  sits alone inside a real `h1`–`h6`. For several sections, use
  [`<minnow-accordion>`](/components/accordion/). Don't put a heading in the `summary` slot.
- **Safari:** with default settings Safari leaves buttons out of the Tab order and doesn't
  focus them on click; the disclosure button behaves exactly like a native `<button>` there.
- **Forced colors** (e.g. Windows Contrast themes): the button uses the system button colors,
  and the marker follows the text color. The marker's direction shows the state.
- **Target size:** the button is at least 24×24 CSS px.
- **Motion:** opening and closing slide and fade over `--minnow-disclosure-motion-duration`
  (200ms by default). Set it to `0s` to turn the animation off. It is always off when people ask
  their system to reduce motion, and in forced colors. The height slides only in browsers that can
  animate to `auto` (Chromium); elsewhere the content fades. `minnow-open` and `minnow-close` fire
  when the change is made, as the animation starts, not when it ends. Content in a `region`
  disclosure fades in on opening but closes at once.

## Do and don't

| Do                                                                      | Don't                                                                 |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Keep the summary short and descriptive: "Shipping details".             | Put headings, links, or buttons in the `summary` slot.                |
| Use native `<details>` when you need nothing Minnow adds.               | Use a disclosure to build site navigation menus; they need more keys. |
| Use `minnow-before-close` to keep it open while there is unsaved input. | Rely on `minnow-close` to learn about closes your own code made.      |
| Set `open` or call `show()` / `hide()` from code.                       | Toggle the `hidden` attribute on slotted content yourself.            |
| Theme with tokens, then `::part`.                                       | Style internals with selectors that pierce the shadow root.           |
| Check text contrast against the button background after theming.        | Change colors without checking 4.5:1, including on hover.             |
