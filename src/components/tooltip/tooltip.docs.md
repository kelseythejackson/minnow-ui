# Tooltip

`<minnow-tooltip>` shows a short description of a control when the pointer rests on it or it
receives keyboard focus. It follows the
[WAI-ARIA APG Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) (which the APG
marks as work in progress) and WCAG 2.2 SC 1.4.13, Content on Hover or Focus: you can move the
pointer onto the tooltip, Escape dismisses it, and it stays until you leave or dismiss it.

The tooltip is also the control's **accessible description**. Minnow links the control's
focusable element to the tooltip, even when the control is a Minnow component whose button is
inside a shadow root. Screen readers read the description when the control receives focus,
whether or not the tooltip is on screen.

Specification and design decisions: [`tooltip.spec.md`](./tooltip.spec.md).

## Usage

With a bundler:

```js
import 'minnow/tooltip'; // registers <minnow-tooltip>
```

```html
<button id="save">Save</button>
<minnow-tooltip for="save">Saves a draft. Nothing is published.</minnow-tooltip>
```

Point `for` at the trigger's `id`, in the same document or shadow root. The tooltip element can
go anywhere in that tree; it takes no space on the page and is shown next to the trigger in
the top layer, above every other element.

When the trigger has no `id`, or is in another tree, set the `trigger` property to the element
instead. It wins over `for`.

```js
document.querySelector('#tip').trigger = someButtonElement;
```

### When it opens and closes

- **Pointer:** opens after the pointer rests on the trigger for `hover-delay` (500 ms). Closes
  `close-delay` (150 ms) after the pointer leaves both the trigger and the tooltip, so the
  pointer can move onto the tooltip to read it or select its text.
- **Keyboard:** opens when the trigger receives keyboard focus (after `focus-delay`, 0 ms).
  Closes when focus leaves, unless the pointer is over the trigger or the tooltip.
- **Escape** closes it from anywhere without moving focus or the pointer. It doesn't reopen
  until the pointer or focus leaves the trigger and comes back.
- **Touch:** a tap never opens it. Touch users don't see the tooltip, so its text must not be
  needed to use the page (see "Do and don't").
- Only one tooltip is open at a time. It also closes if its trigger is removed or disabled.

### Plain HTML setup (no bundler)

Every example on this page runs in plain HTML. To try one:

1. In the repository, run `npm install` and `npm run build`.
2. Save the page below as `tooltip-example.html` in the repository root.
3. Paste an example where the comment says, run `python3 -m http.server 8000` from the
   repository root, and open `http://localhost:8000/tooltip-example.html`.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>minnow-tooltip example</title>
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
      <h1>minnow-tooltip example</h1>
      <!-- Paste an example here. -->
    </main>
  </body>
</html>
```

The page loads `tokens.css`. Without it the tooltip still works, but has no colors, border,
spacing, or maximum width, because component tokens fall back to the semantic tokens defined
there.

## Examples

### On a native button

```html
<!-- example: native-button -->
<p>
  <button type="button" id="tt-save">Save</button>
  <minnow-tooltip for="tt-save">Saves a draft. Nothing is published.</minnow-tooltip>
</p>
```

### On a Minnow button

Minnow links the description to the `<button>` inside `<minnow-button>`'s shadow root, so the
description works the same as on a native button. The same applies to `<minnow-checkbox>`.

```html
<!-- example: minnow-button -->
<p>
  <minnow-button id="tt-publish">Publish</minnow-button>
  <minnow-tooltip for="tt-publish">Makes the post visible to everyone.</minnow-tooltip>
</p>
```

### On an icon-only button

The tooltip is a **description, not the name**. An icon-only button still needs its own
accessible name: `aria-label` on a native button, or `label` on `<minnow-button>`. Use the
tooltip for something the name doesn't already say. If the tooltip only repeated the name,
screen readers would read it twice ("Delete, button, Delete").

```html
<!-- example: icon-only -->
<p>
  <button type="button" id="tt-trash" aria-label="Delete">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M5 1h6v2h4v2H1V3h4zM2 6h12l-1 9H3z" />
    </svg>
  </button>
  <minnow-tooltip for="tt-trash">Moves the file to the trash for 30 days.</minnow-tooltip>

  <minnow-button id="tt-archive" label="Archive">
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M1 2h14v4H1zM2 7h12v8H2zm4 2v2h4V9z" />
    </svg>
  </minnow-button>
  <minnow-tooltip for="tt-archive">Hides it from the inbox. Find it under Archived.</minnow-tooltip>
</p>
```

### Placement

`placement` sets the preferred side, in logical terms: `block-start` (above, the default),
`block-end` (below), `inline-start` (before the trigger in reading order), and `inline-end`
(after it). When there is no room on that side, the tooltip flips to the opposite side.

```html
<!-- example: placement -->
<p style="display: flex; gap: 1rem; flex-wrap: wrap; padding-block: 3rem">
  <button type="button" id="tt-above">Above</button>
  <minnow-tooltip for="tt-above">block-start (default)</minnow-tooltip>

  <button type="button" id="tt-below">Below</button>
  <minnow-tooltip for="tt-below" placement="block-end">block-end</minnow-tooltip>

  <button type="button" id="tt-before">Before</button>
  <minnow-tooltip for="tt-before" placement="inline-start">inline-start</minnow-tooltip>

  <button type="button" id="tt-after">After</button>
  <minnow-tooltip for="tt-after" placement="inline-end">inline-end</minnow-tooltip>
</p>
```

### Delays

Change the delays per tooltip, in milliseconds. A shorter `hover-delay` suits toolbars, where
people move along a row of icons. Keep `close-delay` long enough for the pointer to reach the
tooltip.

```html
<!-- example: delays -->
<p>
  <button type="button" id="tt-bold" aria-label="Bold"><b aria-hidden="true">B</b></button>
  <minnow-tooltip for="tt-bold" hover-delay="200">Ctrl+B</minnow-tooltip>
</p>
```

### Right-to-left

Placement follows the direction of the tooltip's surroundings: in a right-to-left page,
`inline-end` is on the left.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <button type="button" id="tt-rtl">حفظ</button>
  <minnow-tooltip for="tt-rtl" placement="inline-end">يحفظ مسودة دون نشرها.</minnow-tooltip>
</div>
```

In Firefox, a tooltip inside a right-to-left section of a left-to-right page is placed in the
wrong position (see "Known limits"). A page that is right-to-left as a whole
(`<html dir="rtl">`) works in every browser.

### Theming

Set component tokens on the tooltip or any ancestor, and use `::part(base)` for properties no
token covers. See `docs/theming.md`.

```html
<!-- example: themed -->
<style>
  .dark-tips {
    --minnow-tooltip-bg: #1b1b1f;
    --minnow-tooltip-fg: #ffffff;
    --minnow-tooltip-border-color: #1b1b1f;
    --minnow-tooltip-radius: 0.5rem;
    --minnow-tooltip-padding-inline: 0.75rem;
    --minnow-tooltip-max-inline-size: 14rem;
  }
  .dark-tips minnow-tooltip::part(base) {
    font-size: 0.875rem;
  }
</style>
<p class="dark-tips">
  <button type="button" id="tt-share">Share</button>
  <minnow-tooltip for="tt-share">Copies a link that anyone with the link can open.</minnow-tooltip>
</p>
```

When you change colors, check that the text meets 4.5:1 against the tooltip background, and
that the border, or the background if there is no border, meets 3:1 against the page.

### Listening to events

`minnow-open` and `minnow-close` fire when a hover, keyboard focus, pointer leave, blur, or
Escape opens or closes the tooltip, once the change is on screen. They can fire often, so keep
listeners light. `minnow-before-open` and `minnow-before-close` fire first and can be cancelled,
except a `minnow-before-close` caused by Escape: WCAG 1.4.13 requires that Escape always works.

```html
<!-- example: events -->
<p>
  <button type="button" id="tt-help">Help</button>
  <minnow-tooltip id="tt-help-tip" for="tt-help"
    >Opens the help center in a new tab.</minnow-tooltip
  >
</p>
<p id="tt-count">Shown 0 times.</p>
<script>
  {
    let shown = 0;
    document.querySelector('#tt-help-tip').addEventListener('minnow-open', () => {
      shown += 1;
      document.querySelector('#tt-count').textContent = `Shown ${shown} times.`;
    });
  }
</script>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property     | Attribute     | Type                                                             | Default         | Description                                                                      |
| ------------ | ------------- | ---------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------- |
| `htmlFor`    | `for`         | `string`                                                         | `''`            | ID of the trigger, in the same document or shadow root. Reflects.                |
| `trigger`    | none          | `Element \| null`                                                | `null`          | The trigger element; wins over `for`. Reading it returns the resolved trigger.   |
| `open`       | `open`        | `boolean`                                                        | `false`         | Whether it is shown. Reflects. Stays `false` without a trigger.                  |
| `placement`  | `placement`   | `'block-start' \| 'block-end' \| 'inline-start' \| 'inline-end'` | `'block-start'` | Preferred side of the trigger. Flips when there is no room. Reflects.            |
| `hoverDelay` | `hover-delay` | `number`                                                         | `500`           | Milliseconds the pointer rests on the trigger before it opens.                   |
| `focusDelay` | `focus-delay` | `number`                                                         | `0`             | Milliseconds after keyboard focus before it opens.                               |
| `closeDelay` | `close-delay` | `number`                                                         | `150`           | Milliseconds it stays after the pointer leaves, so the pointer can move onto it. |

Methods: `show()`, `hide()`, and `toggle(force?)`, which returns the new state. None of them fire
events. `show()` does nothing without a trigger.

The type `MinnowTooltipPlacement` is exported for the `placement` values.

### Events

| Event                 | Detail     | Fired when                                                                                                       |
| --------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `minnow-before-open`  | `{ open }` | A hover or keyboard focus is about to open it. Cancelable: `preventDefault()` keeps it closed.                   |
| `minnow-before-close` | `{ open }` | Pointer leave, blur, Escape, or another tooltip opening is about to close it. Cancelable, **except for Escape**. |
| `minnow-open`         | `{ open }` | It opened; it is already shown and positioned.                                                                   |
| `minnow-close`        | `{ open }` | It closed; it is already hidden.                                                                                 |

All four bubble and are composed. They fire for user actions only, never when your code sets
`open` or calls a method.

### Slots

| Slot      | Description                                                                         |
| --------- | ----------------------------------------------------------------------------------- |
| (default) | The tooltip text. Text and inline phrasing only: no links, buttons, or form fields. |

### Parts

| Part   | Description                                |
| ------ | ------------------------------------------ |
| `base` | The visible tooltip box, in the top layer. |

### CSS custom properties

| Token                              | Falls back to                    |
| ---------------------------------- | -------------------------------- |
| `--minnow-tooltip-bg`              | `--minnow-color-surface-raised`  |
| `--minnow-tooltip-fg`              | `--minnow-color-text`            |
| `--minnow-tooltip-border-width`    | `--minnow-border-width`          |
| `--minnow-tooltip-border-color`    | `--minnow-color-border`          |
| `--minnow-tooltip-radius`          | `--minnow-radius-md`             |
| `--minnow-tooltip-padding-block`   | `--minnow-space-1`               |
| `--minnow-tooltip-padding-inline`  | `--minnow-space-2`               |
| `--minnow-tooltip-offset`          | `--minnow-space-1`               |
| `--minnow-tooltip-max-inline-size` | `--minnow-popup-max-inline-size` |
| `--minnow-tooltip-shadow`          | `--minnow-shadow-raised`         |

## Accessibility notes

- **Role and description:** the tooltip has the `tooltip` role, and the trigger's focusable
  element lists it as its description (`aria-describedby`, set through element references).
  Screen readers typically read the trigger's name and role, then the description. The link
  exists whether the tooltip is open or closed, so the description doesn't depend on hovering.
- **No name of its own:** ARIA doesn't allow naming a tooltip, so an `aria-label` on
  `<minnow-tooltip>` is not used.
- **Existing descriptions are kept:** if the trigger already has `aria-describedby`, the tooltip
  is added after those descriptions and only its own entry is removed later. The browser then
  holds the descriptions as element references, so the trigger's `aria-describedby` attribute
  reads as empty; the descriptions themselves still work.
- **Same tree:** the tooltip must be in the same document or shadow root as the trigger's
  outer element, or in an ancestor of it. A tooltip inside another component's shadow root
  can't describe a control outside it.
- **Focus never moves into the tooltip.** It stays on the trigger, and the trigger's focus ring
  stays visible: the tooltip is offset from the trigger.
- **WCAG 1.4.13:** dismissible (Escape), hoverable (move the pointer onto it), and persistent
  (no timeout; it stays until the pointer and focus leave or Escape is pressed).
- **Keyboard only in Safari:** with default settings Safari leaves buttons out of the Tab order,
  so keyboard users in Safari reach a button trigger only with Option+Tab or the "Press Tab to
  highlight each item" setting. This is the same as for any native button.
- **Touch:** no tooltip is shown. Screen reader users on touch devices still get the
  description from the trigger.
- **Zoom and reflow:** text wraps at `--minnow-tooltip-max-inline-size` (20rem by default), and
  the tooltip flips when there is no room on its side.
- **Forced colors** (e.g. Windows Contrast themes): system colors with a solid border; the
  shadow is removed.
- **Reduced motion:** the tooltip doesn't animate.

## Known limits

- **Firefox, right-to-left section in a left-to-right page:** the tooltip is placed mirrored to
  the far side of the window, often off-screen. A page that is right-to-left as a whole works.
- **Firefox and Safari, scrolling:** when the trigger is scrolled out of view inside a scrolling
  container, the tooltip stays visible at the container's edge instead of hiding until the
  trigger is back in view. It still follows the trigger and doesn't close.
- **Escape** is consumed by the tooltip while it is open. A `keydown` listener on `window` in
  the capture phase still sees it; listeners anywhere else don't.

## Do and don't

| Do                                                                                                  | Don't                                                                                                                           |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Keep it short: one sentence that adds to the control's name.                                        | Put links, buttons, or form fields in a tooltip. Nobody can reach them. Use `<minnow-disclosure>` instead.                      |
| Give every control a visible label or an accessible name of its own.                                | Use a tooltip as the only label for a control. It is a description and is not shown on touch devices.                           |
| Show information people need (errors, rules, required formats) as visible text next to the control. | Put essential information only in a tooltip: touch users never see it, and others may never hover.                              |
| Use tooltips on buttons and other focusable controls.                                               | Put a trigger on plain text, an image, or a disabled button. They can't receive keyboard focus, so keyboard users never see it. |
| Use a different description from the name on icon-only buttons.                                     | Repeat the button's name in its tooltip; screen readers read it twice.                                                          |
| Keep the default delays unless you have a reason; shorten `hover-delay` for toolbars.               | Set `close-delay` to 0; the pointer can't reach the tooltip.                                                                    |
| Theme with tokens, then `::part(base)`, and check contrast afterwards.                              | Style internals with selectors that pierce the shadow root.                                                                     |

What to use instead:

- **Essential or long information:** visible help text under the control, linked with
  `aria-describedby` on native controls.
- **Interactive content or anything you click to show:** `<minnow-disclosure>` (or, when Minnow
  has one, a non-modal Dialog).
- **A name for an icon-only button:** `aria-label` on a native button, or `label` on
  `<minnow-button>`.
- **The browser's `title` attribute:** don't use it alongside a Minnow tooltip, or both appear.
  `title` on its own is not shown to keyboard or touch users.
