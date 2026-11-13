# Disclosure

`<minnow-disclosure>` shows and hides a section of content with a button. It implements the
[WAI-ARIA APG Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) with a
native `<button>` inside its shadow root, so screen readers announce a button that is
"expanded" or "collapsed", and Enter and Space toggle it. It is also the first component with
Minnow's **open contract**, which later components with an open state follow.

Specification and design decisions: [`disclosure.spec.md`](./disclosure.spec.md).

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
- you are not building an accordion with headings.

Use `<minnow-disclosure>` when you want:

- the same button semantics on every platform (VoiceOver announces a native `<summary>` as a
  "disclosure triangle" rather than a button);
- `minnow-open` / `minnow-close` events for user actions only, and cancelable
  `minnow-before-open` / `minnow-before-close`;
- Minnow's tokens, parts, focus ring, and forced-colors styling.

### Plain HTML setup (no bundler)

Every example on this page runs in plain HTML. To try one:

1. In the repository, run `npm install` and `npm run build`.
2. Save the page below as `disclosure-example.html` in the repository root.
3. Paste an example where the comment says, run `python3 -m http.server 8000` from the
   repository root, and open `http://localhost:8000/disclosure-example.html`.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>minnow-disclosure example</title>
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
      <h1>minnow-disclosure example</h1>
      <!-- Paste an example here. -->
    </main>
  </body>
</html>
```

The page loads `tokens.css`. Without it the disclosure still works, but has no default colors
or spacing, because component tokens fall back to the semantic tokens defined there.

## Examples

### Closed (default)

```html
<!-- example: default -->
<minnow-disclosure>
  <span slot="summary">Shipping details</span>
  <p>Orders ship within two business days. Tracking arrives by email.</p>
</minnow-disclosure>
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
screen. `minnow-before-open` and `minnow-before-close` fire first and can be cancelled. All four
bubble, cross shadow roots, and have `detail: { open }`.

```html
<!-- example: events -->
<minnow-disclosure id="draft">
  <span slot="summary">Draft reply</span>
  <label>Reply <textarea id="reply-text"></textarea></label>
</minnow-disclosure>
<p id="draft-status">Closed.</p>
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

### Rich content

The content slot takes any content. Keep the summary short; it becomes the button's name.

```html
<!-- example: rich-content -->
<minnow-disclosure>
  <span slot="summary">Order <em>#1042</em></span>
  <h3>Items</h3>
  <ul>
    <li>Coffee, 250 g</li>
    <li>Tea, 100 g</li>
  </ul>
  <table>
    <caption>
      Totals
    </caption>
    <tr>
      <th scope="row">Subtotal</th>
      <td>12.00</td>
    </tr>
    <tr>
      <th scope="row">Shipping</th>
      <td>3.50</td>
    </tr>
  </table>
  <p><a href="#receipt">Download the receipt</a></p>
</minnow-disclosure>
```

### Right-to-left

The disclosure follows the page or ancestor `dir`. The closed marker points to the inline end
(left in RTL); open, it points down.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-disclosure>
    <span slot="summary">تفاصيل الشحن</span>
    <p>يتم الشحن خلال يومي عمل.</p>
  </minnow-disclosure>
</div>
```

### Theming with tokens

Set component tokens on the element or any ancestor. See `docs/theming.md`.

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
    font-weight: 600;
  }
  minnow-disclosure.full::part(content) {
    border-inline-start: 2px solid #6b6b75;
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

| Property | Attribute | Type                  | Default     | Description                                                   |
| -------- | --------- | --------------------- | ----------- | ------------------------------------------------------------- |
| `open`   | `open`    | `boolean`             | `false`     | Whether the content is shown. Reflects.                       |
| `label`  | `label`   | `string \| undefined` | `undefined` | Accessible name of the button when the summary is not enough. |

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

| Part      | Description                                                                  |
| --------- | ---------------------------------------------------------------------------- |
| `base`    | Root; wraps the button and the content.                                      |
| `button`  | The native disclosure button; carries the focus outline.                     |
| `icon`    | The marker: points to inline-end when closed and down when open.             |
| `summary` | Container for the `summary` slot.                                            |
| `content` | The container that is shown and hidden; the button's `aria-controls` target. |

### CSS custom properties

| Token                                   | Falls back to                   |
| --------------------------------------- | ------------------------------- |
| `--minnow-disclosure-fg`                | `--minnow-color-text`           |
| `--minnow-disclosure-bg`                | `transparent`                   |
| `--minnow-disclosure-bg-hover`          | `--minnow-color-surface-raised` |
| `--minnow-disclosure-radius`            | `--minnow-radius-md`            |
| `--minnow-disclosure-padding-block`     | `--minnow-space-2`              |
| `--minnow-disclosure-padding-inline`    | `--minnow-space-2`              |
| `--minnow-disclosure-gap`               | `--minnow-space-2`              |
| `--minnow-disclosure-icon-size`         | `--minnow-control-size`         |
| `--minnow-disclosure-content-padding`   | `--minnow-space-2`              |
| `--minnow-disclosure-min-size`          | `--minnow-target-size-min`      |
| `--minnow-disclosure-focus-ring-color`  | `--minnow-focus-ring-color`     |
| `--minnow-disclosure-focus-ring-width`  | `--minnow-focus-ring-width`     |
| `--minnow-disclosure-focus-ring-offset` | `--minnow-focus-ring-offset`    |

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
- **Headings:** for a list of disclosures with headings, wait for Minnow's Accordion, which
  puts each button inside a heading. Don't put a heading in the `summary` slot.
- **Safari:** with default settings Safari leaves buttons out of the Tab order and doesn't
  focus them on click; the disclosure button behaves exactly like a native `<button>` there.
- **Forced colors** (e.g. Windows Contrast themes): the button uses the system button colors,
  and the marker follows the text color. The marker's direction shows the state.
- **Target size:** the button is at least 24×24 CSS px.

## Do and don't

| Do                                                                      | Don't                                                                 |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Keep the summary short and descriptive: "Shipping details".             | Put headings, links, or buttons in the `summary` slot.                |
| Use native `<details>` when you need nothing Minnow adds.               | Use a disclosure to build site navigation menus; they need more keys. |
| Use `minnow-before-close` to keep it open while there is unsaved input. | Rely on `minnow-close` to learn about closes your own code made.      |
| Set `open` or call `show()` / `hide()` from code.                       | Toggle the `hidden` attribute on slotted content yourself.            |
| Theme with tokens, then `::part`.                                       | Style internals with selectors that pierce the shadow root.           |
| Check text contrast against the button background after theming.        | Change colors without checking 4.5:1, including on hover.             |
