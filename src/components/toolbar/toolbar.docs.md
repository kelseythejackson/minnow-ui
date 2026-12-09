# Toolbar

`<minnow-toolbar>` groups a set of controls (buttons, a radio group, a menu button, a spinbutton)
into one Tab stop: Tab reaches the toolbar once, and the arrow keys move between its controls. It
implements the [WAI-ARIA APG Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/):
the `toolbar` role, a name, and a roving tabindex over the controls inside it, native or Minnow, in
wrappers or not.

Buttons and menu buttons without a `variant`, and copy buttons, take a quiet look inside a
toolbar: no fill until you hover them, and a pressed toggle in the solid action color. A button
with a `variant` (a primary "Publish") keeps its own look.

Specification and design decisions: [`toolbar.spec.md`](./toolbar.spec.md).

```html
<!-- example: hero -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .group {
    display: flex;
    gap: var(--minnow-space-1);
  }
</style>
<div class="mn-stack mn-width--full">
  <minnow-toolbar label="Text formatting">
    <div class="group">
      <minnow-button>
        Undo
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M5 3L2 6l3 3M2 6h7.5a4 4 0 010 8H6" />
        </svg>
      </minnow-button>
      <minnow-button>
        Redo
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M11 3l3 3-3 3M14 6H6.5a4 4 0 000 8H10" />
        </svg>
      </minnow-button>
    </div>
    <div role="separator" aria-orientation="vertical"></div>
    <div class="group">
      <minnow-button toggle pressed>
        Bold
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M4.5 3h4.25a2.5 2.5 0 010 5H4.5zM4.5 8h5a2.5 2.5 0 010 5h-5z" />
        </svg>
      </minnow-button>
      <minnow-button toggle>
        Italic
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M7 3h5M4 13h5M9.5 3l-3 10" />
        </svg>
      </minnow-button>
      <minnow-button toggle>
        Underline
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M4.5 2.5V7a3.5 3.5 0 007 0V2.5M3.5 13.5h9" />
        </svg>
      </minnow-button>
    </div>
  </minnow-toolbar>
  <minnow-textarea
    label="Note"
    hide-label
    rows="2"
    value="Visitors’ berths are on the west pontoon. Check in at the harbour office before 18:00."
  ></minnow-textarea>
</div>
```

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

The examples draw their icons with inline SVG in each button's `end` slot, marked
`aria-hidden="true"` so the label stays the name. Minnow's icon set has no editing icons, so bring
your own.

```html
<!-- example: default -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
<minnow-toolbar label="Text formatting">
  <minnow-button toggle pressed>
    Bold
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M4.5 3h4.25a2.5 2.5 0 010 5H4.5zM4.5 8h5a2.5 2.5 0 010 5h-5z" />
    </svg>
  </minnow-button>
  <minnow-button toggle>
    Italic
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M7 3h5M4 13h5M9.5 3l-3 10" />
    </svg>
  </minnow-button>
  <minnow-button toggle>
    Underline
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M4.5 2.5V7a3.5 3.5 0 007 0V2.5M3.5 13.5h9" />
    </svg>
  </minnow-button>
  <minnow-button toggle>
    Strikethrough
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path
        d="M3 8h10M10.5 4.6C10 3.6 9 3 7.9 3 6.3 3 5 3.9 5 5.2c0 .9.5 1.5 1.4 1.9M5.4 11.4c.5 1 1.6 1.6 2.8 1.6 1.7 0 2.8-.9 2.8-2.2 0-.6-.2-1-.5-1.4"
      />
    </svg>
  </minnow-button>
</minnow-toolbar>
```

### Groups and separators

Group controls with any wrapper (the examples use a flex row with the toolbar's own 4px gap)
and draw a line between groups with a `role="separator"` element.
A separator that is a direct child of the toolbar is drawn for you; in a horizontal toolbar give
it `aria-orientation="vertical"`, since its line is vertical.

```html
<!-- example: groups -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .group {
    display: flex;
    gap: var(--minnow-space-1);
  }
</style>
<minnow-toolbar label="Document">
  <div class="group">
    <minnow-button>
      Undo
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path d="M5 3L2 6l3 3M2 6h7.5a4 4 0 010 8H6" />
      </svg>
    </minnow-button>
    <minnow-button>
      Redo
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path d="M11 3l3 3-3 3M14 6H6.5a4 4 0 000 8H10" />
      </svg>
    </minnow-button>
  </div>
  <div role="separator" aria-orientation="vertical"></div>
  <div class="group">
    <minnow-button>
      Cut
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path
          d="M4.5 13.5a1.75 1.75 0 100-3.5 1.75 1.75 0 000 3.5zM11.5 13.5a1.75 1.75 0 100-3.5 1.75 1.75 0 000 3.5zM5.75 10.5L12 2.5M10.25 10.5L4 2.5"
        />
      </svg>
    </minnow-button>
    <minnow-button>
      Copy
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" />
      </svg>
    </minnow-button>
    <minnow-button>
      Paste
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path d="M5.5 3h-2v11h9V3h-2M5.5 2h5v2.5h-5z" />
      </svg>
    </minnow-button>
  </div>
  <div role="separator" aria-orientation="vertical"></div>
  <minnow-copy-button value="https://example.com/notes/42">Copy link</minnow-copy-button>
</minnow-toolbar>
```

### Vertical

`orientation="vertical"` stacks the controls; Up and Down move between them, and Left and Right are
left to the controls (a slider adjusts).

```html
<!-- example: vertical -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .drawing {
    display: flex;
    flex-wrap: wrap;
    gap: var(--minnow-space-4);
  }
  .drawing minnow-toolbar {
    flex: none;
    inline-size: 12.5rem;
  }
  .drawing .canvas {
    flex: 1 1 16rem;
    min-block-size: 12rem;
    border: var(--minnow-border-width) solid var(--minnow-color-border-subtle);
    border-radius: var(--minnow-radius-box);
    color: var(--minnow-color-text);
  }
</style>
<div class="drawing mn-width--full">
  <minnow-toolbar label="Drawing tools" orientation="vertical">
    <minnow-button toggle pressed>
      Pen
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path d="M10.5 2.5l3 3L6 13H3v-3zM9 4l3 3" />
      </svg>
    </minnow-button>
    <minnow-button toggle>
      Highlighter
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path d="M9.5 2.5l4 4-5 5-4-4zM4.5 7.5L3 12l1 1 4.5-1.5M2.5 14h4" />
      </svg>
    </minnow-button>
    <minnow-button toggle>
      Eraser
      <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
        <path d="M9 2.5l4.5 4.5-6 6H4.5L2.5 11zM6 6l4.5 4.5M7.5 13.5h6" />
      </svg>
    </minnow-button>
    <div role="separator"></div>
    <minnow-slider label="Stroke width" min="1" max="12" value="3"></minnow-slider>
  </minnow-toolbar>
  <svg
    class="canvas"
    role="img"
    aria-label="Canvas: a wavy line"
    viewBox="0 0 480 200"
    preserveAspectRatio="xMidYMid meet"
  >
    <path
      d="M40 150C120 50 200 210 300 100 360 40 420 130 460 80"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
    />
  </svg>
</div>
```

### An editor toolbar

A radio group, a menu button, a spinbutton, and a switch work inside a toolbar with their own
keys: Left and Right move between the controls, Up and Down are the control's. Inside a toolbar, a
radio group's Up and Down move between its radios without checking them, and Space or Enter checks
one, as in APG's toolbar example.

```html
<!-- example: editor -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
<minnow-toolbar label="Editor">
  <minnow-button toggle pressed>
    Bold
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M4.5 3h4.25a2.5 2.5 0 010 5H4.5zM4.5 8h5a2.5 2.5 0 010 5h-5z" />
    </svg>
  </minnow-button>
  <minnow-button toggle>
    Italic
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M7 3h5M4 13h5M9.5 3l-3 10" />
    </svg>
  </minnow-button>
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

### One row, with more controls

With `overflow="expand"`, the toolbar keeps one row. The controls that don't fit wait behind a
"More controls" button at the end of the row, which shows them as more rows inside the toolbar,
pushing the content below down. Whole children move, from the end, so wrap each group in an
element to keep it together. A control that has focus stays on the row until focus leaves it.

```html
<!-- example: overflow-expand -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .group {
    display: flex;
    gap: var(--minnow-space-1);
  }
  .compact {
    max-inline-size: 36rem;
  }
</style>
<div class="compact mn-stack mn-width--full">
  <minnow-toolbar label="Editor" overflow="expand">
    <div class="group">
      <minnow-button toggle pressed>
        Bold
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M4.5 3h4.25a2.5 2.5 0 010 5H4.5zM4.5 8h5a2.5 2.5 0 010 5h-5z" />
        </svg>
      </minnow-button>
      <minnow-button toggle>
        Italic
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M7 3h5M4 13h5M9.5 3l-3 10" />
        </svg>
      </minnow-button>
      <minnow-button toggle>
        Underline
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M4.5 2.5V7a3.5 3.5 0 007 0V2.5M3.5 13.5h9" />
        </svg>
      </minnow-button>
    </div>
    <div role="separator" aria-orientation="vertical"></div>
    <div class="group">
      <minnow-button>
        Undo
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M5 3L2 6l3 3M2 6h7.5a4 4 0 010 8H6" />
        </svg>
      </minnow-button>
      <minnow-button>
        Redo
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M11 3l3 3-3 3M14 6H6.5a4 4 0 000 8H10" />
        </svg>
      </minnow-button>
    </div>
    <div role="separator" aria-orientation="vertical"></div>
    <div class="group">
      <minnow-button>
        Cut
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path
            d="M4.5 13.5a1.75 1.75 0 100-3.5 1.75 1.75 0 000 3.5zM11.5 13.5a1.75 1.75 0 100-3.5 1.75 1.75 0 000 3.5zM5.75 10.5L12 2.5M10.25 10.5L4 2.5"
          />
        </svg>
      </minnow-button>
      <minnow-button>
        Copy
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" />
        </svg>
      </minnow-button>
      <minnow-button>
        Paste
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M5.5 3h-2v11h9V3h-2M5.5 2h5v2.5h-5z" />
        </svg>
      </minnow-button>
    </div>
    <div role="separator" aria-orientation="vertical"></div>
    <div class="group">
      <minnow-button>
        Left
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M2.5 4h11M2.5 8h7M2.5 12h9" />
        </svg>
      </minnow-button>
      <minnow-button>
        Center
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M2.5 4h11M4.5 8h7M3.5 12h9" />
        </svg>
      </minnow-button>
      <minnow-button>
        Right
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M2.5 4h11M6.5 8h7M4.5 12h9" />
        </svg>
      </minnow-button>
    </div>
    <div role="separator" aria-orientation="vertical"></div>
    <div class="group">
      <minnow-button>
        Table
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M2.5 3.5h11v9h-11zM2.5 6.5h11M6.5 6.5v6" />
        </svg>
      </minnow-button>
      <minnow-button>
        Picture
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M2.5 3.5h11v9h-11zM2.5 11L6 7.5l3 3 2-2 2.5 2.5M10.5 6h.01" />
        </svg>
      </minnow-button>
    </div>
  </minnow-toolbar>
  <minnow-textarea
    label="Note"
    hide-label
    rows="2"
    value="Visitors’ berths are on the west pontoon. Check in at the harbour office before 18:00."
  ></minnow-textarea>
</div>
```

The button's name is "More controls" (set `more-label` to change it). It works like a disclosure:
`open`, `show()`, `hide()`, and `toggle()`, and the `minnow-before-open`, `minnow-open`,
`minnow-before-close`, and `minnow-close` events when someone presses it. Vertical toolbars always
wrap.

### Labeled by a heading

```html
<!-- example: labelledby -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
<div class="mn-stack mn-width--full">
  <div class="mn-split">
    <h3 id="table-actions">Selected rows (2)</h3>
    <minnow-toolbar labelledby="table-actions">
      <minnow-button>
        Archive
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M2.5 3.5h11v3h-11zM3.5 6.5v6h9v-6M6.5 9h3" />
        </svg>
      </minnow-button>
      <minnow-button>
        Move
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M2.5 4.5v8h11V6H8L6.5 4.5zM6.5 9.25h4M9 7.75l1.5 1.5-1.5 1.5" />
        </svg>
      </minnow-button>
      <minnow-button>
        Delete
        <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
          <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.5h6l.5-8.5" />
        </svg>
      </minnow-button>
    </minnow-toolbar>
  </div>
  <minnow-table>
    <table>
      <caption class="mn-visually-hidden">
        Files
      </caption>
      <thead>
        <tr>
          <th scope="col"><span class="mn-visually-hidden">Selected</span></th>
          <th scope="col">Name</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <minnow-checkbox checked hide-label>Select Harbour fees 2026.pdf</minnow-checkbox>
          </td>
          <td>Harbour fees 2026.pdf</td>
          <td>Paid</td>
        </tr>
        <tr>
          <td><minnow-checkbox checked hide-label>Select Berth plan.xlsx</minnow-checkbox></td>
          <td>Berth plan.xlsx</td>
          <td>Draft</td>
        </tr>
        <tr>
          <td><minnow-checkbox hide-label>Select Crew list.docx</minnow-checkbox></td>
          <td>Crew list.docx</td>
          <td>Draft</td>
        </tr>
      </tbody>
    </table>
  </minnow-table>
</div>
```

### A search field last

A text field uses Left and Right for its caret, so put it last: inside it, Left and Right move the
caret, and move on to the next or previous control only at the start or end of the text.

```html
<!-- example: search-last -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .messages {
    inline-size: 100%;
  }
  .messages minnow-input {
    flex: 1 1 12rem;
  }
</style>
<minnow-toolbar class="messages" label="Messages">
  <minnow-button>
    Reply
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M6.5 4L3 7.5 6.5 11M3 7.5h6a4 4 0 014 4V13" />
    </svg>
  </minnow-button>
  <minnow-button>
    Forward
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M9.5 4L13 7.5 9.5 11M13 7.5H7a4 4 0 00-4 4V13" />
    </svg>
  </minnow-button>
  <minnow-button>
    Archive
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M2.5 3.5h11v3h-11zM3.5 6.5v6h9v-6M6.5 9h3" />
    </svg>
  </minnow-button>
  <div role="separator" aria-orientation="vertical"></div>
  <minnow-input type="search" label="Search messages" hide-label placeholder="Search messages">
    <svg class="icon" slot="start" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M7 2.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM10.5 10.5l3 3" />
    </svg>
  </minnow-input>
</minnow-toolbar>
```

### Disabled controls

The arrow keys skip disabled controls. If a control should stay findable while it can't be used,
use a native `<button aria-disabled="true">` and ignore its clicks yourself.

```html
<!-- example: disabled -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
<minnow-toolbar label="Clipboard">
  <minnow-button>
    Cut
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path
        d="M4.5 13.5a1.75 1.75 0 100-3.5 1.75 1.75 0 000 3.5zM11.5 13.5a1.75 1.75 0 100-3.5 1.75 1.75 0 000 3.5zM5.75 10.5L12 2.5M10.25 10.5L4 2.5"
      />
    </svg>
  </minnow-button>
  <minnow-button>
    Copy
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" />
    </svg>
  </minnow-button>
  <minnow-button disabled>
    Paste
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M5.5 3h-2v11h9V3h-2M5.5 2h5v2.5h-5z" />
    </svg>
  </minnow-button>
</minnow-toolbar>
```

### Theming with tokens

```html
<!-- example: theming-tokens -->
<style>
  .icon {
    inline-size: 1rem;
    block-size: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .outlined {
    --minnow-toolbar-bg: var(--minnow-color-surface);
    --minnow-toolbar-border-width: var(--minnow-border-width);
    --minnow-toolbar-gap: var(--minnow-space-2);
  }
  .outlined .zoom {
    padding-inline: var(--minnow-space-2);
    color: var(--minnow-color-text-subtle);
  }
</style>
<minnow-toolbar class="outlined" label="View">
  <minnow-button>
    Zoom out
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M7 2.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM10.5 10.5l3 3M5 7h4" />
    </svg>
  </minnow-button>
  <minnow-button>
    Zoom in
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M7 2.5a4.5 4.5 0 110 9 4.5 4.5 0 010-9zM10.5 10.5l3 3M5 7h4M7 5v4" />
    </svg>
  </minnow-button>
  <minnow-button>
    Fit
    <svg class="icon" slot="end" aria-hidden="true" viewBox="0 0 16 16">
      <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
    </svg>
  </minnow-button>
  <span class="zoom">100%</span>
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

With `overflow="expand"`, the "More controls" button is in the arrow order after the first row,
and the hidden controls come after it while they show. End reaches the button while they're
hidden. Enter or Space shows or hides them, and focus stays on the button; hiding them with focus
inside moves focus to the button.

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

| Property      | Attribute     | Type            | Default        | Description                                                                      |
| ------------- | ------------- | --------------- | -------------- | -------------------------------------------------------------------------------- |
| `label`       | `label`       | `string`        | none           | The toolbar's name, when there's no visible label to point at.                   |
| `labelledby`  | `labelledby`  | `string`        | none           | The ID of a visible label in the toolbar's tree; wins over `label`.              |
| `orientation` | `orientation` | `string`        | `'horizontal'` | `horizontal` (a wrapping row) or `vertical` (a column).                          |
| `overflow`    | `overflow`    | `string`        | `'wrap'`       | `wrap` (every control shows) or `expand` (one row and a "More controls" button). |
| `open`        | `open`        | `boolean`       | `false`        | With `expand`, whether the controls that don't fit show.                         |
| `moreLabel`   | `more-label`  | `string`        | none           | The "More controls" button's name.                                               |
| `overflowing` | none          | `boolean`       | n/a            | Read-only. With `expand`, whether some controls don't fit.                       |
| `items`       | none          | `HTMLElement[]` | n/a            | Read-only. The controls the arrows move between, in order.                       |

Methods: `focus()` focuses the Tab stop; `show()`, `hide()`, and `toggle(force?)` show or hide
the controls that don't fit, firing no events. Events, when someone presses "More controls":
`minnow-before-open` and `minnow-before-close` (cancelable), then `minnow-open` and
`minnow-close`, with `detail: { open }`. Slot: the default slot (the controls, and separators).
Parts: `base` (the band), `row` (the first row and the button, with `expand`), `toggle` (the "More
controls" button), `overflow` (the rows that don't fit). State: `:state(overflowing)`.

| Token                              | Falls back to                         |
| ---------------------------------- | ------------------------------------- |
| `--minnow-toolbar-gap`             | `--minnow-space-1`                    |
| `--minnow-toolbar-padding`         | `--minnow-space-1` `--minnow-space-2` |
| `--minnow-toolbar-bg`              | `--minnow-color-surface-raised`       |
| `--minnow-toolbar-border-color`    | `--minnow-color-border`               |
| `--minnow-toolbar-border-width`    | `--minnow-space-0` (no border)        |
| `--minnow-toolbar-radius`          | `--minnow-radius-box`                 |
| `--minnow-toolbar-separator-color` | `--minnow-color-border-subtle`        |
| `--minnow-toolbar-toggle-bg-open`  | `--minnow-color-border-subtle`        |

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
- **"More controls"** is a button with `aria-expanded`, controlling the rows it shows. The hidden
  controls are out of the Tab order, the arrow order, and the accessibility tree until shown.
- **The band is a grouping cue**, not a boundary: it's only a little darker than the page, and each
  control has its own focus ring and target size.
- **Windows Contrast themes:** the band gets a border, and the separators use the text color. The
  "More controls" button's open fill is dropped; its chevron points up while open.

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
