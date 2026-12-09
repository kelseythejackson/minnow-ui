# Copy Button

`<minnow-copy-button>` copies text to the clipboard, shows a check for a moment, and announces
"Copied" to screen readers. It implements the
[WAI-ARIA APG Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) with a native
`<button>`, and adds a status message so everyone learns whether the copy worked. Copying fails
on a page that isn't HTTPS or localhost; the button then shows an alert icon and says so.

Specification and design decisions: [`copy-button.spec.md`](./copy-button.spec.md).

```html
<!-- example: hero -->
<div
  class="mn-split mn-nowrap mn-bg--raised mn-border mn-rounded--md mn-width--full"
  style="padding: 0.375rem 0.375rem 0.375rem 1rem"
>
  <code>$ npm install minnow</code>
  <minnow-copy-button value="npm install minnow" label="Copy install command"></minnow-copy-button>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/copy-button'; // registers <minnow-copy-button>
```

```html
<minnow-copy-button value="npm install minnow">Copy</minnow-copy-button>
```

Give it the text with `value`, or point `from` at the ID of an element to copy from. Write a
visible label that says what is copied, or a `label` when the button shows only an icon.

### Copy button or Button?

Use `<minnow-copy-button>` when the action is "put this text on the clipboard". It gives you
what a plain button with a click handler usually leaves out:

- a status message for screen readers ("Copied", or "Couldn't copy" when the clipboard is
  unavailable), so a silent copy isn't a mystery;
- a name that stays the same while the icon changes, so screen readers don't lose track of it;
- the check and alert icons, timing, and failure handling, themed with Minnow's tokens.

For any other action, use [`<minnow-button>`](/components/button/).

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it. Serve the page
from localhost or HTTPS: browsers only allow copying in a secure context.

## Examples

### Copy a value

The text to copy is in `value`. After a click, the icon becomes a check for two seconds and
screen readers hear "Copied".

```html
<!-- example: default -->
<div class="mn-stack mn-gap--2 mn-border mn-rounded--md" style="padding: 1rem 1.25rem">
  <strong>20% off your first berth</strong>
  <div class="mn-cluster">
    <code class="mn-text--lg">HARBOUR20</code>
    <minnow-copy-button value="HARBOUR20">Copy code</minnow-copy-button>
  </div>
</div>
```

### Icon only

Without visible text, give the button a `label` that says what it copies; without one, it is
called just "Copy" and logs a console warning. A tooltip must add something the name doesn't
say, such as the text being copied: if it repeated the name, screen readers would read it twice
(see [Tooltip](/components/tooltip/#on-an-icon-only-button)).

```html
<!-- example: icon-only -->
<p>
  <code>npm install minnow</code>
  <minnow-copy-button
    id="cb-icon"
    value="npm install minnow"
    label="Copy install command"
  ></minnow-copy-button>
  <minnow-tooltip for="cb-icon">Copies: npm install minnow</minnow-tooltip>
</p>
```

### Show the status text

The "Copied" message is visually hidden by default; the icon shows the result. To show the text
too, style the `status` part.

```html
<!-- example: visible-status -->
<style>
  .cb-visible::part(status) {
    position: static;
    inline-size: auto;
    block-size: auto;
    clip-path: none;
    margin-inline-start: 0.5rem;
    font-size: 0.875em;
  }
</style>
<div class="mn-stack mn-gap--1">
  <span class="mn-fg--subtle mn-text--sm">Wi-Fi password</span>
  <div class="mn-cluster">
    <code class="mn-text--lg">harbour-guest-24</code>
    <minnow-copy-button class="cb-visible" value="harbour-guest-24">Copy</minnow-copy-button>
  </div>
</div>
```

### Your own icons

Replace any icon through its slot. Icons are decorative: the button hides them from screen
readers, and they are sized with the text.

```html
<!-- example: icons -->
<style>
  .swatch {
    inline-size: 2.5rem;
    block-size: 2.5rem;
    border-radius: var(--minnow-radius-control);
    border: 1px solid var(--minnow-color-border-subtle);
  }
</style>
<ul class="mn-reset-list mn-cluster mn-gap--6">
  <li class="mn-cluster mn-gap--2">
    <span class="swatch" style="background: #0f766e"></span>
    <span class="mn-stack mn-gap--0">Tide <code class="mn-text--sm">#0F766E</code></span>
    <minnow-copy-button value="#0F766E" label="Copy Tide, #0F766E">
      <svg
        slot="copy-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      >
        <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
        <path d="M2.5 9.5h11" />
      </svg>
      <svg
        slot="success-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="m3 8.5 3 3L13 5" />
      </svg>
    </minnow-copy-button>
  </li>
  <li class="mn-cluster mn-gap--2">
    <span class="swatch" style="background: #e7d8b1"></span>
    <span class="mn-stack mn-gap--0">Sand <code class="mn-text--sm">#E7D8B1</code></span>
    <minnow-copy-button value="#E7D8B1" label="Copy Sand, #E7D8B1">
      <svg
        slot="copy-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      >
        <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
        <path d="M2.5 9.5h11" />
      </svg>
      <svg
        slot="success-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="m3 8.5 3 3L13 5" />
      </svg>
    </minnow-copy-button>
  </li>
  <li class="mn-cluster mn-gap--2">
    <span class="swatch" style="background: #12324a"></span>
    <span class="mn-stack mn-gap--0">Deep water <code class="mn-text--sm">#12324A</code></span>
    <minnow-copy-button value="#12324A" label="Copy Deep water, #12324A">
      <svg
        slot="copy-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      >
        <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
        <path d="M2.5 9.5h11" />
      </svg>
      <svg
        slot="success-icon"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="m3 8.5 3 3L13 5" />
      </svg>
    </minnow-copy-button>
  </li>
</ul>
```

### Copy from an element

`from` takes the ID of an element on the page. The button copies its text, or the value of an
`input`, `textarea`, `select`, or [`minnow-input`](/components/input/).

```html
<!-- example: from -->
<div class="mn-bg--raised mn-border mn-rounded--md mn-width--full" style="position: relative">
  <pre id="cb-install" style="margin: 0; padding: 1rem; overflow-x: auto"><code>&lt;script
  type="module"
  src="https://cdn.jsdelivr.net/npm/minnow/dist/cdn/autoloader.js"
&gt;&lt;/script&gt;</code></pre>
  <minnow-copy-button
    from="cb-install"
    style="position: absolute; inset-block-start: 0.5rem; inset-inline-end: 0.5rem"
    >Copy code</minnow-copy-button
  >
</div>
```

```html
<!-- example: from-input -->
<div class="mn-cluster mn-gap--3 mn-align--end">
  <minnow-input
    id="cb-link"
    value="https://example.com/invite/4c7f"
    readonly
    style="flex: 1"
    label="Share link"
  >
  </minnow-input>
  <minnow-copy-button from="cb-link">Copy link</minnow-copy-button>
</div>
```

The element must be in the same document or shadow root as the button. For an element anywhere
else, set the `fromElement` property in script.

### When copying fails

A missing source, a page that isn't secure, or a browser that refuses shows the alert icon and
announces the error. Press this one: its `from` points at an ID that doesn't exist.

```html
<!-- example: error -->
<minnow-copy-button from="cb-no-such-id">Copy</minnow-copy-button>
```

Write an `error-label` that tells people what to do next, such as "Couldn't copy. Select the
text and copy it."

### Disabled

```html
<!-- example: disabled -->
<minnow-copy-button value="x" disabled>Copy</minnow-copy-button>
```

A disabled `<fieldset>` disables it too, like a native button.

### In a toolbar

Inside a [Toolbar](/components/toolbar/), a copy button matches the toolbar's buttons: no fill or
edge until you hover it, 40px tall, and its icon after the label.

```html
<!-- example: toolbar -->
<minnow-toolbar label="Share">
  <minnow-button>Print</minnow-button>
  <minnow-copy-button value="https://example.com/notes/42">Copy link</minnow-copy-button>
</minnow-toolbar>
```

### Translated messages

`copied-label` and `error-label` change the announced text for one button; to translate every
component at once, see [Translating Minnow](/localization/). Set `label` in the same language
when the button shows only an icon.

```html
<!-- example: labels -->
<minnow-copy-button
  value="npm install minnow"
  copied-label="Copié"
  error-label="Échec de la copie. Sélectionnez le texte et copiez-le."
  feedback-duration="3000"
>
  Copier
</minnow-copy-button>
```

### Theming with tokens

```html
<!-- example: theming-tokens -->
<style>
  .cb-pill {
    --minnow-copy-button-radius: 999px;
    --minnow-copy-button-padding-inline: 1rem;
    --minnow-copy-button-bg: var(--minnow-color-surface-raised);
    --minnow-copy-button-icon-size: 1.125em;
  }
</style>
<minnow-copy-button class="cb-pill" value="import 'minnow';">Copy import</minnow-copy-button>
```

When you change colors, check that the text and icon still have at least 4.5:1 against the
background.

### Theming with parts

```html
<!-- example: theming-parts -->
<style>
  .cb-quiet::part(base) {
    border-color: transparent;
  }
  .cb-quiet::part(label) {
    font-weight: 600;
  }
</style>
<minnow-copy-button class="cb-quiet" value="x">Copy</minnow-copy-button>
```

### Listening for the result

`minnow-copy` fires after the text is on the clipboard; `minnow-copy-error` fires when it
isn't. Neither fires when properties change in code.

```js
const button = document.querySelector('minnow-copy-button');
button.addEventListener('minnow-copy', (event) => {
  console.log('Copied:', event.detail.value);
});
button.addEventListener('minnow-copy-error', (event) => {
  console.warn('Copy failed:', event.detail.error);
});
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property           | Attribute           | Type                      | Default              | Description                                                                                      |
| ------------------ | ------------------- | ------------------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| `value`            | `value`             | `string`                  | `''`                 | Text to copy. Wins over `from` and `fromElement`. Never sent with a form.                        |
| `from`             | `from`              | `string`                  | `''`                 | ID of the element to copy from, in the button's own document or shadow root.                     |
| `fromElement`      | none                | `Element \| null`         | `null`               | The element to copy from, anywhere. Wins over `from`.                                            |
| `label`            | `label`             | `string \| undefined`     | `undefined`          | Accessible name for an icon-only button.                                                         |
| `disabled`         | `disabled`          | `boolean`                 | `false`              | Disables the button. Reflects.                                                                   |
| `feedbackDuration` | `feedback-duration` | `number`                  | `2000`               | Milliseconds the result icon and message stay.                                                   |
| `copiedLabel`      | `copied-label`      | `string`                  | locale: `copied`     | Message announced after a copy.                                                                  |
| `errorLabel`       | `error-label`       | `string`                  | locale: `copyFailed` | Message announced after a failure.                                                               |
| `form`             | none (read-only)    | `HTMLFormElement \| null` | n/a                  | The form the button belongs to.                                                                  |
| `name`             | `name`              | `string`                  | `''`                 | Has no effect: the button joins its form only so a disabled fieldset disables it. Sends nothing. |

### Events

| Event               | Detail               | Fired when                                                          |
| ------------------- | -------------------- | ------------------------------------------------------------------- |
| `minnow-copy`       | `{ value: string }`  | The text is on the clipboard, after a click, Enter, or Space.       |
| `minnow-copy-error` | `{ error: unknown }` | Copying failed: nothing to copy, no clipboard, or the write failed. |

Both bubble, cross shadow roots, and can't be canceled. The native `click` passes through
once. As on a native button, `preventDefault()` on `click` cancels the copy, and `el.click()` or
an external `<label for>` copies. Page `click` listeners run before the copy starts.

### Slots

| Slot           | Description                               |
| -------------- | ----------------------------------------- |
| (default)      | The visible label. It never changes.      |
| `copy-icon`    | Replaces the copy icon.                   |
| `success-icon` | Replaces the check shown after a copy.    |
| `error-icon`   | Replaces the alert shown after a failure. |

### Parts

| Part     | Description                                                     |
| -------- | --------------------------------------------------------------- |
| `base`   | The native `<button>`.                                          |
| `icon`   | Wrapper of the icon that is showing.                            |
| `label`  | Wrapper of the default slot; hidden when empty.                 |
| `status` | The status message. Visually hidden; style it to show the text. |

### CSS custom properties

| Token                                   | Falls back to                  |
| --------------------------------------- | ------------------------------ |
| `--minnow-copy-button-bg`               | `--minnow-color-surface-key`   |
| `--minnow-copy-button-shadow`           | `none`                         |
| `--minnow-copy-button-shadow-active`    | `none`                         |
| `--minnow-copy-button-bg-hover`         | `--minnow-color-surface-hover` |
| `--minnow-copy-button-fg`               | `--minnow-color-text`          |
| `--minnow-copy-button-fg-disabled`      | `--minnow-color-disabled-fg`   |
| `--minnow-copy-button-border-width`     | `--minnow-border-width`        |
| `--minnow-copy-button-border-color`     | `--minnow-color-border-subtle` |
| `--minnow-copy-button-radius`           | `--minnow-radius-button`       |
| `--minnow-copy-button-padding-block`    | `--minnow-space-1`             |
| `--minnow-copy-button-padding-inline`   | `--minnow-space-3`             |
| `--minnow-copy-button-gap`              | `--minnow-space-2`             |
| `--minnow-copy-button-icon-size`        | `1em`                          |
| `--minnow-copy-button-min-size`         | `--minnow-target-size-min`     |
| `--minnow-copy-button-focus-ring-color` | `--minnow-focus-ring-color`    |

## Accessibility notes

- **Say what is copied.** "Copy code" or "Copy install command" beats "Copy" when a page has
  several copy buttons. Icon-only buttons need a `label`.
- **The name never changes.** Screen readers hear the result from a status message instead
  ("Copied", or your `copied-label`), and focus stays on the button.
- **The result is shown by shape, not color:** a check or an alert icon, so it works in
  grayscale themes and Windows Contrast themes.
- **Disabled buttons leave the Tab order.** If a focused copy button becomes disabled, browsers
  may move focus to the page body, as they do for a native button. Move focus to a sensible
  place before disabling a focused button.
- **Write an error message that helps,** such as "Couldn't copy. Select the text and copy it."
- **Don't hide what is being copied.** People should be able to see, or select by hand, the text
  the button copies.
- **Copying needs a secure page** (HTTPS or localhost) and, inside an `<iframe>`,
  `allow="clipboard-write"`. Otherwise every copy fails, and the button says so.
- **Safari:** with default settings Safari leaves buttons out of the Tab order, as it does for
  native buttons; keyboard users who turn on "Press Tab to highlight each item" reach it as
  usual.
- **Announcements are being verified** in each screen reader (the Stage 9 checks); see Screen
  reader support for the current results.

## Known limits

- **A late `window` listener can't cancel a copy.** `preventDefault()` on `click` in a
  listener on the button or any ancestor cancels the copy. A `click` listener on `window` added
  after Minnow loads runs after the copy has started.
- **A stopped click still copies, a moment later.** If a page calls `stopPropagation()` on the
  click, the copy runs just after the click instead of during it. Safari may refuse that late
  write; the button then shows its error state and fires `minnow-copy-error`.
- **No `copy()` method.** Browsers only allow copying during a user action, so a scripted copy
  would fail in Firefox and Safari.
- **`from` can't reach into other shadow roots.** Use `fromElement` for those.
- **`from` copies `textContent`,** so line breaks come only from the text itself. Syntax
  highlighters that put each line in its own element lose them. For those, set `value` from the
  block's `innerText` before the press, as this docs site does for its code blocks.
- **Only plain text.** It doesn't copy rich text, images, or files.

## Do and don't

- **Do** name what is copied in the label.
- **Do** keep the copied text visible next to the button.
- **Do** write a helpful `error-label`.
- **Don't** use it for actions other than copying.
- **Don't** change the label after a copy: the button announces the result for you.
- **Don't** shorten `feedback-duration` below a second: people need time to notice the check.
- **Don't** disable a copy button while it has focus without moving focus somewhere sensible first.
