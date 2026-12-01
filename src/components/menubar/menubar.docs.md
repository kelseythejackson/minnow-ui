# Menubar

`<minnow-menubar>` is a persistent bar of menus, like the File / Edit / View bar of a desktop
application. Its items open menus (`<minnow-menu>`), and items in a menu can open submenus. It
implements the [WAI-ARIA APG Menu and Menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)
with Menu Button's items (`<minnow-menu-item>`, `<minnow-menu-group>`): one Tab stop, arrow keys
across the bar and through the menus, type-ahead, and checkbox and radio items.

Specification and design decisions: [`menubar.spec.md`](./menubar.spec.md).

## Usage

With a bundler:

```js
import 'minnow/menubar'; // registers <minnow-menubar>, <minnow-menu>, and the menu items
```

```html
<minnow-menubar label="Editor">
  <minnow-menu-item>File</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>New</minnow-menu-item>
    <minnow-menu-item>Open…</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item>Edit</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>Undo</minnow-menu-item>
    <minnow-menu-item>Redo</minnow-menu-item>
  </minnow-menu>
</minnow-menubar>
```

An item opens a menu when the **next element** is a `<minnow-menu>`; inside a menu, the same
rule makes a submenu. Listen for `minnow-select` on the menubar to act on the item chosen. Name the
menubar with `label`, or point `labelledby` at a visible heading.

### Menubar or something else?

- **Menubar** for an application's commands, grouped into a few menus that stay in view: an editor,
  a drawing tool, a data app.
- **A [Menu Button](/components/menu-button/)** for one menu of actions.
- **A [Toolbar](/components/toolbar/)** for controls used often, shown directly rather than in
  menus.
- **A [Disclosure](/components/disclosure/) with a list of links** for site navigation. APG warns
  against menubars there: they need keys most sites' visitors don't expect, and their items aren't
  links.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### An editor menubar

Shortcut hints go in an item's `end` slot (set `keyshortcuts` when the shortcut really works, so
it's announced). End a label with "…" when the item opens a dialog. Separate groups with `<hr>`.

```html
<!-- example: default -->
<minnow-menubar label="Editor">
  <minnow-menu-item>File</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item keyshortcuts="Control+N">New<span slot="end">Ctrl+N</span></minnow-menu-item>
    <minnow-menu-item keyshortcuts="Control+O"
      >Open…<span slot="end">Ctrl+O</span></minnow-menu-item
    >
    <hr />
    <minnow-menu-item>Export as PDF…</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item>Edit</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>Undo</minnow-menu-item>
    <minnow-menu-item>Redo</minnow-menu-item>
    <hr />
    <minnow-menu-item>Cut</minnow-menu-item>
    <minnow-menu-item>Copy</minnow-menu-item>
    <minnow-menu-item>Paste</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item>Help</minnow-menu-item>
</minnow-menubar>
```

### Submenus

A `<minnow-menu>` after an item in a menu is a submenu: Right Arrow (Left in right-to-left) or
hovering opens it, Left or Escape closes it.

```html
<!-- example: submenus -->
<minnow-menubar label="Document">
  <minnow-menu-item>File</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>New</minnow-menu-item>
    <minnow-menu-item>Open recent</minnow-menu-item>
    <minnow-menu>
      <minnow-menu-item>Quarterly report.pdf</minnow-menu-item>
      <minnow-menu-item>Budget.xlsx</minnow-menu-item>
      <minnow-menu-item>Team photo.jpg</minnow-menu-item>
    </minnow-menu>
    <minnow-menu-item>Share</minnow-menu-item>
    <minnow-menu>
      <minnow-menu-item>Copy link</minnow-menu-item>
      <minnow-menu-item>Email…</minnow-menu-item>
    </minnow-menu>
  </minnow-menu>
  <minnow-menu-item>Help</minnow-menu-item>
</minnow-menubar>
```

### Checkbox and radio items

As in Menu Button: `type="checkbox"` toggles, `type="radio"` checks one in its group. Space toggles
without closing the menu; Enter or a click toggles and closes it.

```html
<!-- example: checkable -->
<minnow-menubar label="Viewer">
  <minnow-menu-item>View</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item type="checkbox" checked>Ruler</minnow-menu-item>
    <minnow-menu-item type="checkbox">Grid</minnow-menu-item>
    <minnow-menu-group label="Zoom">
      <minnow-menu-item type="radio">50%</minnow-menu-item>
      <minnow-menu-item type="radio" checked>100%</minnow-menu-item>
      <minnow-menu-item type="radio">200%</minnow-menu-item>
    </minnow-menu-group>
  </minnow-menu>
</minnow-menubar>
```

### Reacting to a choice

`minnow-select` fires on the menubar after an item is activated, with the item, its `value`, and
its `checked` state. Items that open a menu never fire it.

```html
<!-- example: events -->
<minnow-menubar id="app-menu" label="App">
  <minnow-menu-item>Theme</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item type="radio" value="light" checked>Light</minnow-menu-item>
    <minnow-menu-item type="radio" value="dark">Dark</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item value="about">About</minnow-menu-item>
</minnow-menubar>
<p id="app-menu-status">Choose something.</p>
<script>
  {
    const bar = document.querySelector('#app-menu');
    bar.addEventListener('minnow-select', (event) => {
      document.querySelector('#app-menu-status').textContent = `Chose: ${event.detail.value}`;
    });
  }
</script>
```

### Disabled items

Disabled items stay in the arrow-key order, so people know they exist, but can't be activated; a
disabled menubar item doesn't open its menu.

```html
<!-- example: disabled -->
<minnow-menubar label="Editor">
  <minnow-menu-item>Edit</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item disabled>Undo</minnow-menu-item>
    <minnow-menu-item>Redo</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item disabled>Table</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>Insert row</minnow-menu-item>
  </minnow-menu>
</minnow-menubar>
```

### Vertical

`orientation="vertical"` stacks the menubar; Up and Down move along it, and menus open to the side.

```html
<!-- example: vertical -->
<minnow-menubar label="Tools" orientation="vertical" class="mn-max-width--xs">
  <minnow-menu-item>Shapes</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>Rectangle</minnow-menu-item>
    <minnow-menu-item>Ellipse</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item>Text</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>Heading</minnow-menu-item>
    <minnow-menu-item>Paragraph</minnow-menu-item>
  </minnow-menu>
</minnow-menubar>
```

### Right-to-left

The menubar follows the page or ancestor `dir`: Left moves to the next item, and submenus open to
the left. Firefox currently places right-to-left menus on the wrong side (see Known limits).

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-menubar label="المحرر">
    <minnow-menu-item>ملف</minnow-menu-item>
    <minnow-menu>
      <minnow-menu-item>جديد</minnow-menu-item>
      <minnow-menu-item>فتح…</minnow-menu-item>
    </minnow-menu>
    <minnow-menu-item>تحرير</minnow-menu-item>
    <minnow-menu>
      <minnow-menu-item>تراجع</minnow-menu-item>
    </minnow-menu>
  </minnow-menubar>
</div>
```

### Theming with tokens

The bar has its own `--minnow-menubar-*` tokens; menus and items use Menu Button's `--minnow-menu-*`
tokens, so one theme covers both.

```html
<!-- example: theming-tokens -->
<style>
  .quiet-bar {
    --minnow-menubar-border-width: 0px;
    --minnow-menubar-bg: transparent;
    --minnow-menu-radius: 0.25rem;
  }
</style>
<minnow-menubar class="quiet-bar" label="Editor">
  <minnow-menu-item>File</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item>New</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item>Help</minnow-menu-item>
</minnow-menubar>
```

## Keyboard

The menubar is one Tab stop. Horizontal menubar (a vertical one swaps the arrows along the bar for
Up and Down, and opens menus with Right):

| Key               | In the menubar                                                               | In a menu                                                                                                                |
| ----------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Tab / Shift + Tab | Into the menubar: the item that last had focus; out of it                    | Closes every menu and leaves the menubar                                                                                 |
| Right / Left      | The next / previous item, wrapping; an open menu follows to the item reached | Right: opens a submenu, or moves to the next menubar item. Left: closes a submenu, or moves to the previous menubar item |
| Down / Up         | Opens the item's menu on its first / last item                               | The next / previous item, wrapping                                                                                       |
| Enter             | Opens the item's menu, or activates the item                                 | Opens a submenu, or activates the item and closes the menus                                                              |
| Space             | As Enter                                                                     | Toggles a checkbox or radio item without closing; otherwise as Enter                                                     |
| Home / End        | The first / last item                                                        | The first / last item                                                                                                    |
| A letter          | The next item starting with it                                               | The next item starting with it                                                                                           |
| Escape            | Closes an open menu                                                          | Closes the menu, back to the item that opened it                                                                         |

Right and Left swap in right-to-left. Keys with Control, Alt, or Meta are left alone.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### `<minnow-menubar>`

| Property      | Attribute     | Type               | Default        | Description                                                         |
| ------------- | ------------- | ------------------ | -------------- | ------------------------------------------------------------------- |
| `label`       | `label`       | `string`           | none           | The menubar's name, when there's no visible label to point at.      |
| `labelledby`  | `labelledby`  | `string`           | none           | The ID of a visible label in the menubar's tree; wins over `label`. |
| `orientation` | `orientation` | `string`           | `'horizontal'` | `horizontal` (a row; menus open below) or `vertical` (a column).    |
| `items`       | none          | `MinnowMenuItem[]` | n/a            | Read-only. The menubar's own items.                                 |

Methods: `focus()` (the item that last had focus), `closeAll()` (closes every menu, no events).
Event: `minnow-select`, `detail: { item, value, checked }`, after an item without a menu is
activated (after the item's own `click`).

### `<minnow-menu>`

| Property | Attribute | Type      | Default | Description                                                                        |
| -------- | --------- | --------- | ------- | ---------------------------------------------------------------------------------- |
| `open`   | `open`    | `boolean` | `false` | Whether it shows; opening opens the menus it sits in, closing closes its submenus. |
| `label`  | `label`   | `string`  | none    | Its name, when its item's text isn't enough.                                       |

Methods: `show()`, `hide()`, `toggle(force?)` (no events). Events for user actions:
`minnow-before-open` / `minnow-open`, `minnow-before-close` / `minnow-close`, `detail: { open }`
(before-events are cancelable, except a close when focus is leaving or an item was activated).

Items and groups: see [Menu Button](/components/menu-button/) (`type`, `checked`, `disabled`,
`value`, `keyshortcuts`; `start` and `end` slots). An item before a menu also has the
`submenu-indicator` part (its chevron).

### Tokens

| Token                           | Falls back to                  |
| ------------------------------- | ------------------------------ |
| `--minnow-menubar-bg`           | `--minnow-color-surface`       |
| `--minnow-menubar-gap`          | `--minnow-space-1`             |
| `--minnow-menubar-padding`      | `--minnow-space-1`             |
| `--minnow-menubar-border-color` | `--minnow-color-border`        |
| `--minnow-menubar-border-width` | `--minnow-border-width`        |
| `--minnow-menubar-radius`       | `--minnow-radius-box`          |
| `--minnow-menubar-item-bg-open` | `--minnow-color-surface-hover` |
| `--minnow-menu-*`               | As in Menu Button              |

## Accessibility notes

- **Roles:** `menubar` on `<minnow-menubar>`, `menu` on each `<minnow-menu>`, and
  `menuitem` / `menuitemcheckbox` / `menuitemradio` on the items. An item that opens a menu says so
  (`aria-haspopup`, `aria-expanded`), and its menu is named after it.
- **Structure:** each menu is the next sibling of its item, as APG describes, which keeps the
  item's name to its own text.
- **Pointer:** a click opens the first menu; after that, hovering moves between menus, as in desktop
  menubars (so a screen magnifier user isn't surprised by menus popping up on hover alone).
- **Focus is never lost:** activating an item returns focus to the menubar before the item's own
  `click` listeners run, so a dialog it opens returns focus to a visible element. Escape and Left
  return focus to the item that opened the menu.
- **Windows Contrast themes:** the bar and menus keep their edges, the focused item uses the
  highlight colors, and an open item is outlined.

## Known limits

- **Firefox, right-to-left:** menus open on the wrong side, and a submenu may open off-screen (a
  Firefox defect with right-to-left popovers in a left-to-right page). Chrome, Edge, and Safari are
  correct.
- **No link items:** use a Disclosure with links for site navigation.
- **Items that open a menu don't act** (no `click` action, no `minnow-select`), as APG recommends.
- **Submenus only in a menubar** for now; a Menu Button's menu can't hold a `<minnow-menu>` yet.
- **No shortcut to reach the menubar** (APG mentions one for editors); add your own and call
  `focus()`.

## Do and don't

- **Do** name the menubar, and keep its items to a few words.
- **Do** put "…" on items that open a dialog, and shortcut hints in the `end` slot.
- **Do** use a Disclosure, not a menubar, for site navigation.
- **Don't** make an item that both acts and opens a menu.
- **Don't** nest more than two levels of submenus; long menus and deep nesting are hard to use.
