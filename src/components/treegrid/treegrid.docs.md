# Treegrid

`<minnow-treegrid>` shows rows of cells, such as messages, files, or tasks, where any row can
open to show child rows. People move through it by row and by cell, open and close rows, and use
links or buttons inside cells. It implements the
[WAI-ARIA APG Treegrid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/), following
its [e-mail inbox example](https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/examples/treegrid-1/)
with rows focused first.

Rows are `<minnow-treegrid-row>` elements, nested the way the hierarchy is: a row holds its
`<minnow-treegrid-cell>`s, then its child rows. The columns line up at every level.

Specification and design decisions: [`treegrid.spec.md`](./treegrid.spec.md).

## Usage

With a bundler:

```js
import 'minnow/treegrid'; // registers <minnow-treegrid>, <minnow-treegrid-row>, <minnow-treegrid-cell>
```

```html
<minnow-treegrid label="Inbox">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Subject</minnow-treegrid-cell>
    <minnow-treegrid-cell>From</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row open>
    <minnow-treegrid-cell row-header>Launch plan</minnow-treegrid-cell>
    <minnow-treegrid-cell>Ana</minnow-treegrid-cell>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Re: Launch plan</minnow-treegrid-cell>
      <minnow-treegrid-cell>Ben</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
</minnow-treegrid>
```

- Name the treegrid with `label`, or point `labelledby` at a visible heading.
- `header` on the first row makes its cells column headers. `row-header` on a cell makes it the
  row's header, which screen readers read when moving up and down a column.
- Give every row the same number of cells. Child rows go after the row's cells.
- `open` opens a row.

### Treegrid or something else?

- **A hierarchy of single labels** (folders, categories): a [Tree view](/components/treeview/).
  APG says a treegrid whose cells can't be focused should be a tree.
- **Rows and columns with no hierarchy:** a [Table](/components/table/), which keeps the browser's
  own table reading. Screen readers read tables more reliably than treegrids.
- **Rows with child rows, several columns, and things to do in the cells:** a treegrid.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

Tab moves to the first row. Down and Up move between rows; Right opens a closed row, and on an
open row (or one with no children) moves into its cells; Left closes a row, and from the first
cell goes back to the row. Enter on a row with no children fires `minnow-activate`.

```html
<!-- example: default -->
<minnow-treegrid id="tg-default" label="Inbox">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Subject</minnow-treegrid-cell>
    <minnow-treegrid-cell>From</minnow-treegrid-cell>
    <minnow-treegrid-cell>Received</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row open>
    <minnow-treegrid-cell row-header>Launch plan</minnow-treegrid-cell>
    <minnow-treegrid-cell><a href="mailto:ana@example.com">Ana</a></minnow-treegrid-cell>
    <minnow-treegrid-cell>Monday</minnow-treegrid-cell>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Re: Launch plan</minnow-treegrid-cell>
      <minnow-treegrid-cell><a href="mailto:ben@example.com">Ben</a></minnow-treegrid-cell>
      <minnow-treegrid-cell>Tuesday</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Re: Launch plan</minnow-treegrid-cell>
      <minnow-treegrid-cell><a href="mailto:cy@example.com">Cy</a></minnow-treegrid-cell>
      <minnow-treegrid-cell>Wednesday</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row>
    <minnow-treegrid-cell row-header>Team lunch</minnow-treegrid-cell>
    <minnow-treegrid-cell><a href="mailto:di@example.com">Di</a></minnow-treegrid-cell>
    <minnow-treegrid-cell>Thursday</minnow-treegrid-cell>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Re: Team lunch</minnow-treegrid-cell>
      <minnow-treegrid-cell><a href="mailto:ed@example.com">Ed</a></minnow-treegrid-cell>
      <minnow-treegrid-cell>Friday</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
</minnow-treegrid>
<p id="tg-default-out">Press Enter on a reply.</p>
<script>
  document.querySelector('#tg-default').addEventListener('minnow-activate', (event) => {
    const [subject, from] = event.detail.row.cells;
    document.querySelector('#tg-default-out').textContent =
      `Opened "${subject.textContent.trim()}" from ${from.textContent.trim()}.`;
  });
</script>
```

A cell holding one link or button passes focus to it, so Enter follows the link.

### Single selection

With `selection="single"`, Space, Enter on a row with no children, or a click selects a row.
Moving with the arrow keys doesn't change the selection. `minnow-select` tells you a row was
chosen; `selectedRows` lists it.

```html
<!-- example: single -->
<minnow-treegrid id="tg-single" label="Tasks" selection="single">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Task</minnow-treegrid-cell>
    <minnow-treegrid-cell>Owner</minnow-treegrid-cell>
    <minnow-treegrid-cell>Due</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row open>
    <minnow-treegrid-cell row-header>Website refresh</minnow-treegrid-cell>
    <minnow-treegrid-cell>Ana</minnow-treegrid-cell>
    <minnow-treegrid-cell>March</minnow-treegrid-cell>
    <minnow-treegrid-row selected>
      <minnow-treegrid-cell row-header>New home page</minnow-treegrid-cell>
      <minnow-treegrid-cell>Ben</minnow-treegrid-cell>
      <minnow-treegrid-cell>February</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Accessibility review</minnow-treegrid-cell>
      <minnow-treegrid-cell>Cy</minnow-treegrid-cell>
      <minnow-treegrid-cell>March</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row>
    <minnow-treegrid-cell row-header>Hiring</minnow-treegrid-cell>
    <minnow-treegrid-cell>Di</minnow-treegrid-cell>
    <minnow-treegrid-cell>April</minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>
<p id="tg-single-out">Selected: New home page</p>
<script>
  {
    const grid = document.querySelector('#tg-single');
    grid.addEventListener('minnow-select', () => {
      document.querySelector('#tg-single-out').textContent =
        `Selected: ${grid.selectedRows.map((row) => row.cells[0].textContent.trim()).join(', ')}`;
    });
  }
</script>
```

### Multiple selection

With `selection="multiple"`, Space or a click adds or removes a row; Shift + Down / Up select as
they move; Shift + Space or Shift + click selects a range; Control + A (Command + A on a Mac)
selects everything, or clears it. On a cell, Shift + Space selects its row.

```html
<!-- example: multiple -->
<minnow-treegrid label="Files to share" selection="multiple">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Name</minnow-treegrid-cell>
    <minnow-treegrid-cell>Size</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row open>
    <minnow-treegrid-cell row-header>Reports</minnow-treegrid-cell>
    <minnow-treegrid-cell>3 files</minnow-treegrid-cell>
    <minnow-treegrid-row selected>
      <minnow-treegrid-cell row-header>Q1.pdf</minnow-treegrid-cell>
      <minnow-treegrid-cell>2 MB</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Q2.pdf</minnow-treegrid-cell>
      <minnow-treegrid-cell>3 MB</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row disabled>
      <minnow-treegrid-cell row-header>Salaries.pdf (restricted)</minnow-treegrid-cell>
      <minnow-treegrid-cell>1 MB</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row>
    <minnow-treegrid-cell row-header>Notes.txt</minnow-treegrid-cell>
    <minnow-treegrid-cell>4 KB</minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>
```

A disabled row can be reached (so people learn it exists) but not selected or activated.

### Buttons and links in cells

A cell can hold one widget (a link, a button, a [Button](/components/button/), a
[Checkbox](/components/checkbox/), or a [Switch](/components/switch/)), which takes the cell's
focus. A cell holding several is focused itself. Tab moves through the focused row's widgets, then
out of the treegrid; widgets in other rows are left out of the Tab order until their row is
focused, so Tab doesn't walk the whole grid.

```html
<!-- example: widgets -->
<minnow-treegrid id="tg-widgets" label="Projects">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Project</minnow-treegrid-cell>
    <minnow-treegrid-cell>Notify</minnow-treegrid-cell>
    <minnow-treegrid-cell>Actions</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row open>
    <minnow-treegrid-cell row-header>Design system</minnow-treegrid-cell>
    <minnow-treegrid-cell
      ><minnow-switch label="Notify about Design system"></minnow-switch
    ></minnow-treegrid-cell>
    <minnow-treegrid-cell>
      <minnow-button>Open</minnow-button>
      <minnow-button>Archive</minnow-button>
    </minnow-treegrid-cell>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Tokens</minnow-treegrid-cell>
      <minnow-treegrid-cell
        ><minnow-switch label="Notify about Tokens" checked></minnow-switch
      ></minnow-treegrid-cell>
      <minnow-treegrid-cell><minnow-button>Open</minnow-button></minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row>
    <minnow-treegrid-cell row-header>Docs site</minnow-treegrid-cell>
    <minnow-treegrid-cell
      ><minnow-switch label="Notify about Docs site"></minnow-switch
    ></minnow-treegrid-cell>
    <minnow-treegrid-cell><minnow-button>Open</minnow-button></minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>
```

Give each widget a name that makes sense on its own ("Notify about Tokens", not "Notify"), since
people may reach it without hearing its row. Widgets that use the arrow keys or typing (text
fields, selects, sliders, menu buttons) aren't supported in cells.

### Loading child rows when a row opens

Mark a row `branch` when its children aren't there yet. When it opens (`minnow-open`), set `busy`,
add the rows, then clear `busy`. Screen readers hear it as collapsed before it loads, and as busy
while it loads.

```html
<!-- example: lazy -->
<minnow-treegrid id="tg-lazy" label="Orders">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Order</minnow-treegrid-cell>
    <minnow-treegrid-cell>Total</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row branch>
    <minnow-treegrid-cell row-header>Order 1001</minnow-treegrid-cell>
    <minnow-treegrid-cell>€84</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row branch>
    <minnow-treegrid-cell row-header>Order 1002</minnow-treegrid-cell>
    <minnow-treegrid-cell>€19</minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>
<script>
  document.querySelector('#tg-lazy').addEventListener('minnow-open', (event) => {
    const row = event.target;
    if (row.rows.length > 0) return; // already loaded
    row.busy = true;
    setTimeout(() => {
      for (const [item, price] of [
        ['Notebook', '€12'],
        ['Pens', '€7'],
      ]) {
        const child = document.createElement('minnow-treegrid-row');
        child.innerHTML = `<minnow-treegrid-cell row-header>${item}</minnow-treegrid-cell><minnow-treegrid-cell>${price}</minnow-treegrid-cell>`;
        row.append(child);
      }
      row.busy = false;
    }, 600);
  });
</script>
```

### Column sizes, scrolling, and opening everything

Columns size to their content by default. Set `--minnow-treegrid-columns` to any grid column
template to size them yourself, and `--minnow-treegrid-max-block-size` to make the treegrid
scroll; Page Down and Page Up then move a screenful. `expandAll()` and `collapseAll()` open or
close every row, without events. A heading names this one through `labelledby`, and the
`mn-width--full` utility class lets it fill the width its `fr` columns share.

```html
<!-- example: controlled -->
<style>
  #tg-outline {
    --minnow-treegrid-columns: minmax(12rem, 2fr) 1fr 6rem;
    --minnow-treegrid-max-block-size: 16rem;
  }
</style>
<p>
  <minnow-button id="tg-open-all">Open all</minnow-button>
  <minnow-button id="tg-close-all">Close all</minnow-button>
</p>
<h3 id="tg-outline-heading">Budget</h3>
<minnow-treegrid id="tg-outline" class="mn-width--full" labelledby="tg-outline-heading">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Line</minnow-treegrid-cell>
    <minnow-treegrid-cell>Team</minnow-treegrid-cell>
    <minnow-treegrid-cell>Amount</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row>
    <minnow-treegrid-cell row-header>People</minnow-treegrid-cell>
    <minnow-treegrid-cell>All</minnow-treegrid-cell>
    <minnow-treegrid-cell>€640k</minnow-treegrid-cell>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Salaries</minnow-treegrid-cell>
      <minnow-treegrid-cell>All</minnow-treegrid-cell>
      <minnow-treegrid-cell>€580k</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Training</minnow-treegrid-cell>
      <minnow-treegrid-cell>All</minnow-treegrid-cell>
      <minnow-treegrid-cell>€60k</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row>
    <minnow-treegrid-cell row-header>Tools</minnow-treegrid-cell>
    <minnow-treegrid-cell>Engineering</minnow-treegrid-cell>
    <minnow-treegrid-cell>€90k</minnow-treegrid-cell>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Hosting</minnow-treegrid-cell>
      <minnow-treegrid-cell>Engineering</minnow-treegrid-cell>
      <minnow-treegrid-cell>€55k</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Licenses</minnow-treegrid-cell>
      <minnow-treegrid-cell>Engineering</minnow-treegrid-cell>
      <minnow-treegrid-cell>€35k</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row>
    <minnow-treegrid-cell row-header>Travel</minnow-treegrid-cell>
    <minnow-treegrid-cell>Sales</minnow-treegrid-cell>
    <minnow-treegrid-cell>€40k</minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>
<script>
  {
    const grid = document.querySelector('#tg-outline');
    document.querySelector('#tg-open-all').addEventListener('click', () => grid.expandAll());
    document.querySelector('#tg-close-all').addEventListener('click', () => grid.collapseAll());
  }
</script>
```

On a narrow screen the treegrid keeps words whole and scrolls sideways inside itself; the page
doesn't scroll.

### Right-to-left

The treegrid follows the page or ancestor `dir`: columns run from the right, rows indent from the
right, and the chevrons point left when closed. Left and Right follow the screen: Left opens a row
and moves to the next cell, Right closes and moves back.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar">
  <minnow-treegrid label="الرسائل" selection="single">
    <minnow-treegrid-row header>
      <minnow-treegrid-cell>الموضوع</minnow-treegrid-cell>
      <minnow-treegrid-cell>المرسل</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row open>
      <minnow-treegrid-cell row-header>خطة الإطلاق</minnow-treegrid-cell>
      <minnow-treegrid-cell>آنا</minnow-treegrid-cell>
      <minnow-treegrid-row>
        <minnow-treegrid-cell row-header>رد: خطة الإطلاق</minnow-treegrid-cell>
        <minnow-treegrid-cell>بن</minnow-treegrid-cell>
      </minnow-treegrid-row>
    </minnow-treegrid-row>
  </minnow-treegrid>
</div>
```

### Themed

Set component tokens on the treegrid or any ancestor; they reach every row and cell.

```html
<!-- example: themed -->
<style>
  .tg-themed {
    --minnow-treegrid-header-bg: #111d45;
    --minnow-treegrid-header-fg: #ffffff;
    --minnow-treegrid-bg-selected: #dce6fd;
    --minnow-treegrid-fg-selected: #111d45;
    --minnow-treegrid-indicator-color: #1c43b3;
    --minnow-treegrid-cell-padding-block: 0.25rem;
    --minnow-treegrid-radius: 0;
  }
</style>
<div class="tg-themed">
  <minnow-treegrid label="Departments" selection="single">
    <minnow-treegrid-row header>
      <minnow-treegrid-cell>Department</minnow-treegrid-cell>
      <minnow-treegrid-cell>People</minnow-treegrid-cell>
    </minnow-treegrid-row>
    <minnow-treegrid-row open>
      <minnow-treegrid-cell row-header>Engineering</minnow-treegrid-cell>
      <minnow-treegrid-cell>42</minnow-treegrid-cell>
      <minnow-treegrid-row selected>
        <minnow-treegrid-cell row-header>Platform</minnow-treegrid-cell>
        <minnow-treegrid-cell>12</minnow-treegrid-cell>
      </minnow-treegrid-row>
    </minnow-treegrid-row>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Marketing</minnow-treegrid-cell>
      <minnow-treegrid-cell>9</minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid>
</div>
```

When you change colors, check that text meets 4.5:1 on the header and selected rows, and the focus
outline 3:1.

## Keyboard

On a row:

| Key                                         | Action                                                                                                     |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Tab / Shift + Tab                           | Into the treegrid (the selected row, else the first); the row's widgets; out                               |
| Right                                       | Closed row: opens it. Open row, or no children: its first cell                                             |
| Left                                        | Open row: closes it. Otherwise: its parent row                                                             |
| Down / Up                                   | Next / previous visible row                                                                                |
| Page Down / Page Up                         | A screenful of rows down / up                                                                              |
| Home / End, Control + Home / End            | First / last visible row                                                                                   |
| Enter                                       | Row with children: opens or closes it. Otherwise: `minnow-activate` (selects it first, with one selection) |
| Space                                       | One selection: selects. Several: adds or removes                                                           |
| Shift + Down / Up                           | Several: move and select                                                                                   |
| Shift + Space                               | Several: select from the last selected row to here                                                         |
| Control + Shift + Home / End (Command, Mac) | Several: select to the first / last visible row                                                            |
| Control + A (Command + A, Mac)              | Several: select all, or clear all                                                                          |

On a cell (or the widget in it):

| Key                  | Action                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------- |
| Tab / Shift + Tab    | The row's next / previous widget, then out                                              |
| Right / Left         | Next / previous cell; from the first cell, Left goes back to the row                    |
| Down / Up            | The same column in the next / previous visible row                                      |
| Page Down / Page Up  | A screenful down / up, in the same column                                               |
| Home / End           | First / last cell in the row                                                            |
| Control + Home / End | The same column in the first / last visible row                                         |
| Enter, Space         | A widget's own action. A cell without one: as on its row; Shift + Space selects the row |

In right-to-left, Left and Right swap, so they follow the screen.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the complete
reference. Summary:

### `minnow-treegrid`

| Property       | Attribute    | Type                               | Default  | Description                                                |
| -------------- | ------------ | ---------------------------------- | -------- | ---------------------------------------------------------- |
| `label`        | `label`      | `string`                           | none     | The treegrid's name, when there's no visible heading.      |
| `labelledby`   | `labelledby` | `string`                           | none     | The ID of a visible heading that names the treegrid; wins. |
| `selection`    | `selection`  | `'none' \| 'single' \| 'multiple'` | `'none'` | Whether rows can be selected. Reflects.                    |
| `rows`         | none         | `MinnowTreegridRow[]`              | n/a      | Read-only: every row (not the header row), in order.       |
| `visibleRows`  | none         | `MinnowTreegridRow[]`              | n/a      | Read-only: the rows people can reach (inside open rows).   |
| `selectedRows` | none         | `MinnowTreegridRow[]`              | n/a      | Read-only: the selected rows, in order.                    |

Methods: `expandAll()` and `collapseAll()`, without events.

### Events

| Event                                                                         | On           | Detail          | Fired when                                                                                              |
| ----------------------------------------------------------------------------- | ------------ | --------------- | ------------------------------------------------------------------------------------------------------- |
| `minnow-before-open` / `minnow-open` / `minnow-before-close` / `minnow-close` | the row      | `{ open }`      | People open or close a row (they bubble; listen on the treegrid). The before-events are cancelable.     |
| `minnow-select`                                                               | the treegrid | `{ row }`       | People change the selection.                                                                            |
| `minnow-activate`                                                             | the treegrid | `{ row, cell }` | Enter on a row with no children, or on one of its cells without a widget (`cell` is `null` on the row). |

Nothing fires for changes made in code.

### Slots and parts

- `minnow-treegrid`: the default slot holds the top-level rows; part `base` (the grid, which
  scrolls).
- `minnow-treegrid-row`: its cells, then its child rows, go in directly (no `slot` attributes);
  parts `base`, `row`, and `group`.
- `minnow-treegrid-cell`: its content goes in directly; parts `base`, `toggle` (the chevron),
  `spacer`, `busy`, and `content`.

### CSS custom properties

| Token                                   | Falls back to                   |
| --------------------------------------- | ------------------------------- |
| `--minnow-treegrid-columns`             | one `auto` column per cell      |
| `--minnow-treegrid-max-block-size`      | `none`                          |
| `--minnow-treegrid-radius`              | `--minnow-radius-control`       |
| `--minnow-treegrid-fg`                  | `--minnow-color-text`           |
| `--minnow-treegrid-bg`                  | `--minnow-color-surface`        |
| `--minnow-treegrid-header-fg`           | `--minnow-color-text`           |
| `--minnow-treegrid-header-bg`           | `--minnow-color-surface-raised` |
| `--minnow-treegrid-border-color`        | `--minnow-color-border-subtle`  |
| `--minnow-treegrid-border-width`        | `--minnow-border-width`         |
| `--minnow-treegrid-bg-hover`            | `--minnow-color-surface-hover`  |
| `--minnow-treegrid-bg-selected`         | `--minnow-color-selected-bg`    |
| `--minnow-treegrid-fg-selected`         | `--minnow-color-selected-fg`    |
| `--minnow-treegrid-indicator-color`     | `--minnow-color-action-bg`      |
| `--minnow-treegrid-indicator-width`     | `--minnow-indicator-width`      |
| `--minnow-treegrid-fg-disabled`         | `--minnow-color-disabled-fg`    |
| `--minnow-treegrid-indent`              | `--minnow-space-6` (24px)       |
| `--minnow-treegrid-cell-padding-block`  | `--minnow-space-2`              |
| `--minnow-treegrid-cell-padding-inline` | `--minnow-space-3`              |
| `--minnow-treegrid-row-min-size`        | `--minnow-target-size-min`      |
| `--minnow-treegrid-chevron-size`        | `--minnow-control-size`         |
| `--minnow-treegrid-focus-ring-color`    | `--minnow-focus-ring-color`     |
| `--minnow-treegrid-focus-ring-width`    | `--minnow-focus-ring-width`     |
| `--minnow-treegrid-focus-ring-offset`   | `--minnow-focus-ring-offset`    |

## API: minnow-treegrid-row

The rows' own API (generated from the manifest on the docs site):

| Property   | Attribute  | Type                   | Default | Description                                             |
| ---------- | ---------- | ---------------------- | ------- | ------------------------------------------------------- |
| `open`     | `open`     | `boolean`              | `false` | Its child rows are shown. Reflects.                     |
| `selected` | `selected` | `boolean`              | `false` | Selected (when the treegrid has `selection`). Reflects. |
| `disabled` | `disabled` | `boolean`              | `false` | Reachable, but can't be selected or activated.          |
| `branch`   | `branch`   | `boolean`              | `false` | A row whose child rows aren't loaded yet.               |
| `busy`     | `busy`     | `boolean`              | `false` | Its child rows are loading.                             |
| `header`   | `header`   | `boolean`              | `false` | The column header row; counts on the first row only.    |
| `level`    | none       | `number`               | n/a     | Read-only: 1 for top-level rows.                        |
| `rows`     | none       | `MinnowTreegridRow[]`  | n/a     | Read-only: its child rows.                              |
| `cells`    | none       | `MinnowTreegridCell[]` | n/a     | Read-only: its cells.                                   |

Methods: `show()`, `hide()`, and `toggle(force?)` open and close it without events; `focus()`
focuses the row.

## API: minnow-treegrid-cell

The cells' own API (generated from the manifest on the docs site):

| Property    | Attribute    | Type      | Default | Description                                    |
| ----------- | ------------ | --------- | ------- | ---------------------------------------------- |
| `rowHeader` | `row-header` | `boolean` | `false` | The row's header cell (`rowheader`). Reflects. |

## Accessibility notes

- **Roles:** a `treegrid` of `row`s holding `gridcell`s, with `columnheader`s in the header row
  and `rowheader`s where you set `row-header`. Child rows are reported as rows of the same grid
  (ARIA doesn't allow rows inside rows), with their level, position ("2 of 3"), and set size
  declared on every row.
- **Rows:** a row's name is its cells' text, which screen readers read when the row has focus.
  Rows with children are announced as expanded or collapsed; others have no expanded state. A
  closed row's children are hidden from screen readers and the keyboard.
- **Focus:** one Tab stop, which roves between rows and cells. Closing a row with focus inside it
  moves focus to the row; removing the focused row moves focus to the row now in its place.
- **Widgets:** a cell's single widget takes the cell's focus. Tab reaches only the focused row's
  widgets; Minnow sets `tabindex="-1"` on widgets in other rows and puts your own value back when
  their row is focused or when they leave the treegrid.
- **Selection:** never follows focus. Selected rows have a tinted background and a bar at their
  leading edge (not color alone).
- **Lazy loading:** a `branch` row is announced as collapsed before its children load, and as busy
  while `busy` is set.
- **Name:** `labelledby` (a visible heading) or `label`. An `aria-label` on the element itself
  isn't used.
- **Screen reader support for treegrids varies** more than for tables or trees, above all on
  phones and tablets (APG's example warns about it too). Prefer a [Table](/components/table/) or a
  [Tree view](/components/treeview/) when the data allows.
- **Forced colors:** selected rows use the system highlight colors; borders and focus rings use the
  text color; chevrons follow the text color.
- **Reduced motion:** the chevron turns instantly; nothing else moves.

## Known limits

- No sorting, cell spans, editing, virtualization (every row is in the page), or selection of
  single cells or columns.
- Rows are focused first; there is no cells-only mode.
- Widgets that use the arrow keys or typing (text fields, selects, sliders, comboboxes, menu
  buttons) aren't supported in cells.
- Every row needs the same number of cells.

## Do and don't

| Do                                                                        | Don't                                                         |
| ------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Name every treegrid with a visible heading (`labelledby`) or `label`.     | Leave a treegrid unnamed.                                     |
| Add a `header` row, and mark each row's main cell `row-header`.           | Leave columns without headers.                                |
| Use a treegrid for rows with child rows, several columns, and actions.    | Use one when a Table or a Tree view would do.                 |
| Put at most one widget in most cells, named so it makes sense on its own. | Put text fields, selects, or sliders in cells.                |
| Use `branch` and `busy` for child rows that load later.                   | Leave a row that will have children looking like it has none. |
| Listen for `minnow-activate` and `minnow-select`.                         | Expect events when your code sets `open` or `selected`.       |
