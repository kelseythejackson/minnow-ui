# Toolbar

`<minnow-toolbar>` groups a set of controls (buttons, a radio group, a menu button, a spinbutton)
into one Tab stop: Tab reaches the toolbar once, and the arrow keys move between its controls. It
implements the [WAI-ARIA APG Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/):
the `toolbar` role, a name, and a roving tabindex over the controls inside it, native or Minnow, in
wrappers or not.

Specification and design decisions: [`toolbar.spec.md`](./toolbar.spec.md).

## Usage

With a bundler:

```js
import 'minnow/toolbar'; // registers <minnow-toolbar>
```

```html
<minnow-toolbar label="Text formatting">
  <minnow-button toggle>Bold</minnow-button>
  <minnow-button toggle>Italic</minnow-button>
  <minnow-button toggle>Underline</minnow-button>
</minnow-toolbar>
```

Name the toolbar with `label`, or point `labelledby` at a visible heading. The toolbar finds its
controls itself: put them in it directly or in wrappers. Tab lands on the control that last had
focus (the first one, the first time); Left and Right move between them.

### Toolbar or something else?

- **Toolbar** for three or more related controls that act on the same thing: an editor's
  formatting, a table's actions, a map's tools.
- **A plain row** (the [`mn-cluster`](/utilities/) utility) for two controls, or for controls that
  are each their own step in a form: people Tab through them as usual.
- **A [Menu Button](/components/menu-button/)** when the actions are many and used rarely.
- **[Tabs](/components/tabs/)** to switch between panels.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Toggle buttons

```html
<!-- example: default -->
<minnow-toolbar label="Text formatting">
  <minnow-button toggle>Bold</minnow-button>
  <minnow-button toggle>Italic</minnow-button>
  <minnow-button toggle>Underline</minnow-button>
  <minnow-button toggle>Strikethrough</minnow-button>
</minnow-toolbar>
```

### Groups and separators

Group controls with any wrapper and draw a line between groups with a `role="separator"` element.
A separator that is a direct child of the toolbar is drawn for you; in a horizontal toolbar give
it `aria-orientation="vertical"`, since its line is vertical.

```html
<!-- example: groups -->
<minnow-toolbar label="Document">
  <div class="mn-cluster">
    <minnow-button>Undo</minnow-button>
    <minnow-button>Redo</minnow-button>
  </div>
  <div role="separator" aria-orientation="vertical"></div>
  <div class="mn-cluster">
    <minnow-button toggle>Bold</minnow-button>
    <minnow-button toggle>Italic</minnow-button>
  </div>
  <div role="separator" aria-orientation="vertical"></div>
  <minnow-copy-button value="Shared from the editor">Copy</minnow-copy-button>
</minnow-toolbar>
```

### An editor toolbar

A radio group, a menu button, a spinbutton, and a switch work inside a toolbar with their own
keys: Left and Right move between the controls, Up and Down are the control's. Inside a toolbar, a
radio group's Up and Down move between its radios without checking them, and Space or Enter checks
one, as in APG's toolbar example.

```html
<!-- example: editor -->
<minnow-toolbar label="Editor">
  <minnow-button toggle>Bold</minnow-button>
  <minnow-button toggle>Italic</minnow-button>
  <div role="separator" aria-orientation="vertical"></div>
  <minnow-radio-group label="Alignment" hide-label orientation="horizontal">
    <minnow-radio value="left" checked>Left</minnow-radio>
    <minnow-radio value="center">Center</minnow-radio>
    <minnow-radio value="right">Right</minnow-radio>
  </minnow-radio-group>
  <div role="separator" aria-orientation="vertical"></div>
  <minnow-menu-button label="Font">
    <minnow-menu-item type="radio" checked>Sans-serif</minnow-menu-item>
    <minnow-menu-item type="radio">Serif</minnow-menu-item>
    <minnow-menu-item type="radio">Monospace</minnow-menu-item>
  </minnow-menu-button>
  <minnow-spinbutton label="Font size" hide-label value="14" min="8" max="40"></minnow-spinbutton>
  <minnow-switch label="Spell check"></minnow-switch>
</minnow-toolbar>
```

### Labelled by a heading

```html
<!-- example: labelledby -->
<h3 id="table-actions">Selected rows</h3>
<minnow-toolbar labelledby="table-actions">
  <minnow-button>Archive</minnow-button>
  <minnow-button>Move</minnow-button>
  <minnow-button>Delete</minnow-button>
</minnow-toolbar>
```

### Vertical

`orientation="vertical"` stacks the controls; Up and Down move between them, and Left and Right are
left to the controls (a slider adjusts).

```html
<!-- example: vertical -->
<minnow-toolbar label="Drawing tools" orientation="vertical" class="mn-max-width--xs">
  <minnow-button toggle>Pen</minnow-button>
  <minnow-button toggle>Highlighter</minnow-button>
  <minnow-button toggle>Eraser</minnow-button>
  <div role="separator"></div>
  <minnow-slider label="Stroke width" min="1" max="12" value="3"></minnow-slider>
</minnow-toolbar>
```

### A search field last

A text field uses Left and Right for its caret, so put it last: inside it, Left and Right move the
caret, and move on to the next or previous control only at the start or end of the text.

```html
<!-- example: search-last -->
<minnow-toolbar label="Messages">
  <minnow-button>Reply</minnow-button>
  <minnow-button>Forward</minnow-button>
  <minnow-button>Archive</minnow-button>
  <minnow-input
    type="search"
    label="Search messages"
    hide-label
    placeholder="Search"
  ></minnow-input>
</minnow-toolbar>
```

### Disabled controls

The arrow keys skip disabled controls. If a control should stay findable while it can't be used,
use a native `<button aria-disabled="true">` and ignore its clicks yourself.

```html
<!-- example: disabled -->
<minnow-toolbar label="Clipboard">
  <minnow-button>Cut</minnow-button>
  <minnow-button disabled>Paste</minnow-button>
  <minnow-button>Copy</minnow-button>
</minnow-toolbar>
```

### Right-to-left

The toolbar follows the page or ancestor `dir`: it starts at the right, and Left moves to the next
control.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-toolbar label="التنسيق">
    <minnow-button toggle>عريض</minnow-button>
    <minnow-button toggle>مائل</minnow-button>
    <minnow-button toggle>تسطير</minnow-button>
  </minnow-toolbar>
</div>
```

### Theming with tokens

```html
<!-- example: theming-tokens -->
<style>
  .bare {
    --minnow-toolbar-border-width: 0px;
    --minnow-toolbar-padding: 0px;
    --minnow-toolbar-gap: 0.25rem;
  }
</style>
<minnow-toolbar class="bare" label="View">
  <minnow-button>Zoom in</minnow-button>
  <minnow-button>Zoom out</minnow-button>
  <minnow-button>Fit</minnow-button>
</minnow-toolbar>
```

## Keyboard

The toolbar is one Tab stop. Horizontal (vertical: Up and Down in place of Left and Right):

| Key               | Action                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------- |
| Tab / Shift + Tab | Into the toolbar: the control that last had focus, else the first enabled one; then out |
| Right / Left      | The next / previous control, wrapping (swapped in right-to-left)                        |
| Home / End        | The first / last control                                                                |
| Up / Down         | The focused control's own (a menu button opens, a spinbutton steps)                     |

Each control keeps the keys it needs:

| Control             | Keys it keeps in a horizontal toolbar                                       |
| ------------------- | --------------------------------------------------------------------------- |
| Radio Group         | Up / Down (move between its radios without checking); Space or Enter checks |
| Menu Button, Select | Every key while open; Select also Home / End (they open its list)           |
| Spinbutton          | Up / Down, Page Up / Page Down, Home / End                                  |
| Input, text fields  | Home / End, and Left / Right except at the start or end of the text         |
| Slider              | Left / Right, Home / End (put it last, or use a vertical toolbar)           |

Keys with Shift, Control, Alt, or Meta are left alone. With Safari's default settings, buttons
aren't Tab stops, so a toolbar of buttons isn't either (as for native buttons).

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property      | Attribute     | Type            | Default        | Description                                                         |
| ------------- | ------------- | --------------- | -------------- | ------------------------------------------------------------------- |
| `label`       | `label`       | `string`        | none           | The toolbar's name, when there's no visible label to point at.      |
| `labelledby`  | `labelledby`  | `string`        | none           | The ID of a visible label in the toolbar's tree; wins over `label`. |
| `orientation` | `orientation` | `string`        | `'horizontal'` | `horizontal` (a wrapping row) or `vertical` (a column).             |
| `items`       | none          | `HTMLElement[]` | n/a            | Read-only. The controls the arrows move between, in order.          |

Method: `focus()` focuses the Tab stop. No events: each control fires its own. Slot: the default
slot (the controls, and separators). Part: `base` (the row or column).

| Token                              | Falls back to            |
| ---------------------------------- | ------------------------ |
| `--minnow-toolbar-gap`             | `--minnow-space-2`       |
| `--minnow-toolbar-padding`         | `--minnow-space-1`       |
| `--minnow-toolbar-bg`              | `--minnow-color-surface` |
| `--minnow-toolbar-border-color`    | `--minnow-color-border`  |
| `--minnow-toolbar-border-width`    | `--minnow-border-width`  |
| `--minnow-toolbar-radius`          | `--minnow-radius-box`    |
| `--minnow-toolbar-separator-color` | `--minnow-color-border`  |

## Accessibility notes

- **The `toolbar` role** is on `<minnow-toolbar>`, with its name from `label` or `labelledby`, and
  `aria-orientation="vertical"` when vertical. The controls keep their own roles, names, and states.
- **One Tab stop** saves keyboard users from tabbing through every control. Screen reader users in
  reading mode still reach each control.
- **Name every icon-only control** (Button's `label`, or a [Tooltip](/components/tooltip/)), as
  APG's example does with its popup labels.
- **Use three or more controls** (APG); for fewer, a plain row is simpler.
- **Focus is never lost:** if the focused control is removed, focus moves to the control now in its
  place.
- **Windows Contrast themes:** the border and separators use the text color.

## Known limits

- **Composite widgets inside** (Tabs, a Feed, a Listbox, another toolbar) aren't toolbar controls:
  a nested toolbar keeps its own controls, and the others would fight over the arrow keys.
- **Separators inside wrappers** aren't drawn by the toolbar; style them yourself.
- **Disabled Minnow controls aren't focusable**, so the arrow keys skip them; there's no option to
  keep them findable yet.
- **A radio group's last focused radio:** Tab back into the toolbar lands on the group's checked
  radio, not on an unchecked radio that last had focus (native radio Tab order).
- **No shortcut from an editor's text area to its toolbar** (APG suggests one); add your own and
  call the toolbar's `focus()`.

## Do and don't

- **Do** name the toolbar, and every icon-only control in it.
- **Do** keep a text field or slider last in a horizontal toolbar.
- **Do** group related controls with wrappers and separators.
- **Don't** use a toolbar for two controls, or for a form's fields.
- **Don't** put Tabs, a Listbox, or another composite widget in a toolbar.
