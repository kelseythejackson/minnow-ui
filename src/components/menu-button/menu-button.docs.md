# Menu Button

`<minnow-menu-button>` is a button that opens a menu of actions. It implements the
[WAI-ARIA APG Menu Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/):
the button says it opens a menu, the arrow keys move through the items, typing a letter jumps
to an item, and Escape closes the menu and returns to the button. Put the button's text in the
`button` slot and `<minnow-menu-item>` elements in the default slot.

Specification and design decisions: [`menu-button.spec.md`](./menu-button.spec.md).

## Usage

With a bundler:

```js
import 'minnow/menu-button'; // registers <minnow-menu-button>, <minnow-menu-item>, and <minnow-menu-group>
```

```html
<minnow-menu-button>
  <span slot="button">Actions</span>
  <minnow-menu-item value="rename">Rename</minnow-menu-item>
  <minnow-menu-item value="duplicate">Duplicate</minnow-menu-item>
  <minnow-menu-item value="delete">Delete</minnow-menu-item>
</minnow-menu-button>
```

Listen for `minnow-select` on the menu button, or for `click` on each item. Both fire for mouse
and keyboard.

### Menu Button or something else?

- **Menu Button** suits a short list of actions on the page or on one item: Rename, Duplicate,
  Delete. It also suits a few view options, as checkbox and radio items.
- **[Select](/components/select/)** suits choosing a value for a form. A select shows its
  current value; a menu button doesn't.
- **Site navigation** should be links, not a menu: a list of links, or a
  [Disclosure](/components/disclosure/) that shows one. Screen readers treat a menu as an
  application control, not as a set of links.
- If there are only one or two actions, show them as [buttons](/components/button/).

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Actions

The menu closes after an action, and focus returns to the button.

```html
<!-- example: default -->
<minnow-menu-button id="actions-menu">
  <span slot="button">Actions</span>
  <minnow-menu-item value="rename">Rename</minnow-menu-item>
  <minnow-menu-item value="duplicate">Duplicate</minnow-menu-item>
  <minnow-menu-item value="archive">Archive</minnow-menu-item>
  <hr />
  <minnow-menu-item value="delete">Delete</minnow-menu-item>
</minnow-menu-button>
<p id="actions-result" role="status"></p>

<script>
  document.querySelector('#actions-menu').addEventListener('minnow-select', (event) => {
    document.querySelector('#actions-result').textContent = `Chose: ${event.detail.value}`;
  });
</script>
```

An `<hr>` between items is a separator. It groups items visually and screen readers announce
it, but it can't be focused.

### Checkbox and radio items

`type="checkbox"` items turn an option on and off. `type="radio"` items pick one option from a
set; put each set in a `<minnow-menu-group>` with a `label`, which names it and shows it as a
heading. Space toggles an item and keeps the menu open; Enter or a click toggles it and closes
the menu.

```html
<!-- example: checkable -->
<minnow-menu-button id="view-menu">
  <span slot="button">View</span>
  <minnow-menu-item type="checkbox" value="wrap" checked>Word wrap</minnow-menu-item>
  <minnow-menu-item type="checkbox" value="numbers">Line numbers</minnow-menu-item>
  <hr />
  <minnow-menu-group label="Sort by">
    <minnow-menu-item type="radio" value="name" checked>Name</minnow-menu-item>
    <minnow-menu-item type="radio" value="date">Date modified</minnow-menu-item>
    <minnow-menu-item type="radio" value="size">Size</minnow-menu-item>
  </minnow-menu-group>
</minnow-menu-button>
<p id="view-result" role="status"></p>

<script>
  document.querySelector('#view-menu').addEventListener('minnow-select', (event) => {
    const { value, checked } = event.detail;
    document.querySelector('#view-result').textContent = `${value}: ${checked ? 'on' : 'off'}`;
  });
</script>
```

Only a user's choice keeps radio items exclusive. If you set `checked` in code, uncheck the
others in the group yourself.

### Shortcut hints and disabled items

Text in an item's `end` slot shows a shortcut hint. It is left out of the item's name, so screen
readers don't read it as part of every item. If the shortcut really works on your page, set
`keyshortcuts` so screen readers announce it; Minnow doesn't bind the key for you.

A disabled item can still be reached with the arrow keys, so people know it exists, but it
can't be chosen.

```html
<!-- example: shortcuts -->
<minnow-menu-button>
  <span slot="button">Edit</span>
  <minnow-menu-item value="undo">Undo<span slot="end">Ctrl+Z</span></minnow-menu-item>
  <minnow-menu-item value="redo" disabled>Redo<span slot="end">Ctrl+Y</span></minnow-menu-item>
  <hr />
  <minnow-menu-item value="cut">Cut<span slot="end">Ctrl+X</span></minnow-menu-item>
  <minnow-menu-item value="copy">Copy<span slot="end">Ctrl+C</span></minnow-menu-item>
  <minnow-menu-item value="paste">Paste<span slot="end">Ctrl+V</span></minnow-menu-item>
</minnow-menu-button>
```

### Icons

Put an icon in an item's `start` slot, and hide decorative icons from screen readers.

```html
<!-- example: icons -->
<minnow-menu-button>
  <span slot="button">Share</span>
  <minnow-menu-item value="link">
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
      <path
        d="M7 9a3 3 0 0 0 4 0l2-2a3 3 0 0 0-4-4l-1 1M9 7a3 3 0 0 0-4 0l-2 2a3 3 0 0 0 4 4l1-1"
      />
    </svg>
    Copy link
  </minnow-menu-item>
  <minnow-menu-item value="email">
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
      <path d="M2 4h12v8H2zM2 4l6 5 6-5" />
    </svg>
    Email
  </minnow-menu-item>
</minnow-menu-button>
```

### Icon-only button

A button that shows only an icon needs a `label`. A [Tooltip](/components/tooltip/) shows the
same words to sighted mouse and keyboard users.

```html
<!-- example: icon-only -->
<minnow-menu-button id="more-menu" label="More actions">
  <svg
    slot="button"
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="currentColor"
  >
    <circle cx="3" cy="8" r="1.5" />
    <circle cx="8" cy="8" r="1.5" />
    <circle cx="13" cy="8" r="1.5" />
  </svg>
  <minnow-menu-item value="pin">Pin</minnow-menu-item>
  <minnow-menu-item value="mute">Mute</minnow-menu-item>
</minnow-menu-button>
<minnow-tooltip for="more-menu">More actions</minnow-tooltip>
```

### Variants

`variant` sets the button's look, with the same values as `<minnow-button>`: `default` (dark),
`primary`, `success`, `warning`, and `danger`. The menu looks the same in each. Color is never the
only cue, so the button's text still says what the menu is for.

```html
<!-- example: variants -->
<minnow-menu-button>
  <span slot="button">Default</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button variant="primary">
  <span slot="button">Primary</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button variant="success">
  <span slot="button">Success</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button variant="warning">
  <span slot="button">Warning</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button variant="danger">
  <span slot="button">Delete</span>
  <minnow-menu-item value="file">This file</minnow-menu-item>
  <minnow-menu-item value="folder">The whole folder</minnow-menu-item>
</minnow-menu-button>
```

### Sizes and pill

`size` takes `xs` (24px), `s` (32px), `m` (40px, the default), `l` (48px), or `xl` (56px), or the
aliases `small`, `medium`, and `large`. The chevron follows the text size; the menu's items keep
their size. `pill` fully rounds the button's ends.

```html
<!-- example: sizes -->
<minnow-menu-button size="xs">
  <span slot="button">Extra small</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button size="s">
  <span slot="button">Small</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button>
  <span slot="button">Medium</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button size="l">
  <span slot="button">Large</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
<minnow-menu-button size="xl" variant="primary" pill>
  <span slot="button">Extra large pill</span>
  <minnow-menu-item value="one">One</minnow-menu-item>
</minnow-menu-button>
```

### Disabled

A disabled menu button can't be focused or opened. Say nearby why it's unavailable.

```html
<!-- example: disabled -->
<div>
  <minnow-menu-button disabled>
    <span slot="button">Export</span>
    <minnow-menu-item value="pdf">PDF</minnow-menu-item>
    <minnow-menu-item value="csv">CSV</minnow-menu-item>
  </minnow-menu-button>
  <p>Export is available once the report has finished loading.</p>
</div>
```

If you disable it while its menu is open, the menu closes without events, and focus falls to
the page, as it does for a native button disabled while focused. Move focus somewhere sensible
first, for example to the next control.

### An item that opens a dialog

When an item is chosen, the menu closes and the button takes focus **before** the item's
`click` listeners run. So an item that opens a [Dialog](/components/dialog/) works without
extra code: when the dialog closes, focus returns to the menu button.

```html
<!-- example: dialog -->
<minnow-menu-button>
  <span slot="button">File</span>
  <minnow-menu-item id="file-rename">Rename…</minnow-menu-item>
  <minnow-menu-item id="file-delete">Delete…</minnow-menu-item>
</minnow-menu-button>

<minnow-dialog id="file-dialog">
  <h2 slot="heading">Delete file?</h2>
  <p>“Report.pdf” will be deleted.</p>
  <minnow-button slot="footer" id="file-cancel" autofocus>Cancel</minnow-button>
  <minnow-button slot="footer" id="file-confirm">Delete</minnow-button>
</minnow-dialog>

<script>
  const fileDialog = document.querySelector('#file-dialog');
  document.querySelector('#file-delete').addEventListener('click', () => fileDialog.show());
  document
    .querySelector('#file-cancel')
    .addEventListener('click', () => fileDialog.requestClose('cancel'));
  document
    .querySelector('#file-confirm')
    .addEventListener('click', () => fileDialog.requestClose('delete'));
</script>
```

### Right-to-left

The menu lines up with the button's start edge, so in right-to-left text it lines up with the
button's right edge, and its items mirror.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-menu-button>
    <span slot="button">إجراءات</span>
    <minnow-menu-item value="rename">إعادة تسمية</minnow-menu-item>
    <minnow-menu-item value="duplicate">تكرار</minnow-menu-item>
    <minnow-menu-item value="delete">حذف</minnow-menu-item>
  </minnow-menu-button>
</div>
```

### Theming with tokens

The button takes every Button token (`--minnow-button-*`); the menu has its own.

```html
<!-- example: theming-tokens -->
<style>
  .quiet-menu {
    --minnow-button-bg: transparent;
    --minnow-button-fg: var(--minnow-color-text);
    --minnow-button-border-color: var(--minnow-color-border);
    --minnow-menu-radius: 4px;
    --minnow-menu-item-padding-block: 0.75rem;
  }
</style>
<minnow-menu-button class="quiet-menu">
  <span slot="button">Options</span>
  <minnow-menu-item>Settings</minnow-menu-item>
  <minnow-menu-item>Help</minnow-menu-item>
</minnow-menu-button>
```

When you change colors, check that item text keeps 4.5:1 against the menu, and that the
focused item stays distinct from the others.

### Theming with parts

```html
<!-- example: theming-parts -->
<style>
  .wide-menu::part(menu) {
    min-inline-size: 14rem;
  }
  .wide-menu::part(indicator) {
    display: none;
  }
</style>
<minnow-menu-button class="wide-menu">
  <span slot="button">Account</span>
  <minnow-menu-item>Profile</minnow-menu-item>
  <minnow-menu-item>Sign out</minnow-menu-item>
</minnow-menu-button>
```

### Listening for choices

Each item gets a `click`, from the mouse or from Enter and Space, after the menu has closed and
the button has focus. Then `minnow-select` fires on the menu button with
`detail: { item, value, checked }`. Choose whichever is easier:

```js
// One listener for the whole menu.
menu.addEventListener('minnow-select', (event) => {
  if (event.detail.value === 'delete') confirmDelete();
});

// Or a listener on one item.
document.querySelector('#rename').addEventListener('click', startRename);
```

An item's `click` listeners run before the choice takes effect, so they read `checked` as it was.
Call `preventDefault()` on the `click` to cancel the choice: a checkbox or radio item stays as it
was and `minnow-select` doesn't fire. The menu still closes. If a listener stops the click's
propagation, the choice still happens, a moment after the click.

Opening and closing fire `minnow-before-open`, `minnow-open`, `minnow-before-close`, and
`minnow-close`, for user actions only. Cancelling `minnow-before-close` keeps the menu open for
Escape or a click on the button, but not when an item is chosen or focus leaves.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary for `<minnow-menu-button>`:

| Property   | Attribute  | Type                                                                  | Default     | Description                                                                                      |
| ---------- | ---------- | --------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------ |
| `open`     | `open`     | `boolean`                                                             | `false`     | Whether the menu shows. Reflects. Stays `false` while disabled.                                  |
| `disabled` | `disabled` | `boolean`                                                             | `false`     | Disables the button and closes the menu. Reflects.                                               |
| `label`    | `label`    | `string`                                                              | none        | The button's name when it shows only an icon.                                                    |
| `variant`  | `variant`  | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger'`        | `'default'` | The button's look, as `<minnow-button>`'s. Reflects. An unknown value shows `default` and warns. |
| `size`     | `size`     | `'xs' \| 's' \| 'm' \| 'l' \| 'xl' \| 'small' \| 'medium' \| 'large'` | `'m'`       | The button's size, as `<minnow-button>`'s. Reflects. An unknown value shows `m` and warns.       |
| `pill`     | `pill`     | `boolean`                                                             | `false`     | Fully rounds the button's ends. Reflects.                                                        |
| `form`     | none       | `HTMLFormElement \| null`                                             | none        | The enclosing form, read-only. The menu button never submits it.                                 |

Like a native `<button type="button">`, `el.click()` and an external `<label for>` open the menu,
`preventDefault()` on the button's `click` keeps it closed, and a `<fieldset disabled>` disables
it.

Methods: `show()`, `hide()`, and `toggle(force?)` open and close the menu without events or
moving focus; `focus()` focuses the button.

Events: `minnow-select` (`detail: { item, value, checked }`), and `minnow-before-open`,
`minnow-open`, `minnow-before-close`, `minnow-close` (`detail: { open }`).

## API: minnow-menu-item

| Property       | Attribute      | Type                                | Default    | Description                                                                     |
| -------------- | -------------- | ----------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| `type`         | `type`         | `'normal' \| 'checkbox' \| 'radio'` | `'normal'` | An action, an on/off option, or one of a set. Reflects.                         |
| `checked`      | `checked`      | `boolean`                           | `false`    | Checkbox and radio items. Reflects. Setting it in code fires nothing.           |
| `disabled`     | `disabled`     | `boolean`                           | `false`    | Reachable with the arrow keys, but can't be chosen. Reflects.                   |
| `value`        | `value`        | `string`                            | `''`       | Identifies the item in `minnow-select`.                                         |
| `keyshortcuts` | `keyshortcuts` | `string`                            | `''`       | A shortcut that really works, such as `Control+S`, announced to screen readers. |

Slots: the default slot is the item's text; `start` holds an icon; `end` holds a shortcut hint.

## API: minnow-menu-group

| Property | Attribute | Type     | Default | Description                                |
| -------- | --------- | -------- | ------- | ------------------------------------------ |
| `label`  | `label`   | `string` | `''`    | Names the group and shows it as a heading. |

## Accessibility notes

- **The button says it opens a menu**, and whether the menu is open. The menu is named by the
  button, so give the button clear text, or a `label` when it shows only an icon.
- **Keys:** Enter, Space, or Down Arrow open the menu on the first item; Up Arrow opens it on the
  last. In the menu, Up and Down move and wrap, Home and End jump to the ends, and typing a letter
  moves to the next item starting with it. Enter chooses; Space toggles a checkbox or radio item
  without closing. Escape closes the menu and returns to the button. Tab closes it and moves on.
- **Focus** goes to the button after a choice, before your code runs, so a dialog opened from an
  item returns focus to the button.
- **Items are announced with their role**: "menu item", "checkbox, checked", or "radio button,
  not checked", depending on the screen reader. Group names are read when moving into a group.
- **Shortcut hints** aren't part of an item's name. Set `keyshortcuts` only for shortcuts that
  work.
- **A click outside** closes the menu and leaves focus where you clicked.
- **Disabling** the menu button while focus is in its menu drops focus to the page, as a native
  button does. Move focus first.
- **Windows Contrast themes:** the menu gets a visible border, and the focused item uses the
  system highlight color.
- **Safari:** with default settings Safari leaves buttons out of the Tab order, so Tab skips the
  menu button there. Once it has focus, every key works.

## Known limits

- **No submenus** and no link items in this version. Use links for navigation.
- **No split button** (an action plus a menu) and no context menu (right-click or Shift+F10).
- **The menu opens on the side of the button with more room**, below or above, like Select's
  list; there's no placement option.
- **A late `window` listener can't cancel a choice.** A `click` listener on `window` added after
  Minnow loads runs after the item has been chosen.
- **Radio items checked in code** don't uncheck the others; only a user's choice does.

## Do and don't

- **Do** give the button text that says what the menu is for ("Actions", "Sort by").
- **Do** group related checkbox or radio items, and separate groups of actions with `<hr>`.
- **Do** end an item's text with "…" when choosing it opens a dialog that asks for more.
- **Don't** use a menu for site navigation; use links.
- **Don't** put links, buttons, or fields inside an item.
- **Don't** hide important actions in a menu when there's room to show them as buttons.
