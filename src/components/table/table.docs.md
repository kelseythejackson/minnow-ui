# Table

`<minnow-table>` wraps a native `<table>` and adds what native tables leave to every page: sortable
columns that follow the
[WAI-ARIA APG Sortable Table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/),
a scroll container that every keyboard can scroll when the table is wider than the page, and
consistent styling from tokens. It implements the
[APG Table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/) with the native elements, which
APG prefers: your `<table>` stays in the page as you wrote it, with all its native semantics.

Specification and design decisions: [`table.spec.md`](./table.spec.md).

```html
<!-- example: hero -->
<minnow-table striped>
  <table>
    <caption>
      Tonight’s arrivals
      <span class="mn-visually-hidden">, column headers with buttons are sortable</span>
    </caption>
    <thead>
      <tr>
        <th data-sort aria-sort="ascending">Boat</th>
        <th data-sort>Skipper</th>
        <th>Berth</th>
        <th data-sort>Arrives</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Kittiwake</th>
        <td>Kai Tanaka</td>
        <td>D4</td>
        <td>17:40</td>
      </tr>
      <tr>
        <th scope="row">Morwenna</th>
        <td>Grace Hopper</td>
        <td>C12</td>
        <td>18:15</td>
      </tr>
      <tr>
        <th scope="row">Sea Otter</th>
        <td>Sam Rivera</td>
        <td>B12</td>
        <td>19:05</td>
      </tr>
      <tr>
        <th scope="row">Tern</th>
        <td>Ada Moreno</td>
        <td>A3</td>
        <td>20:30</td>
      </tr>
    </tbody>
  </table>
</minnow-table>
```

## Usage

With a bundler:

```js
import 'minnow/table'; // registers <minnow-table>
```

```html
<minnow-table>
  <table>
    <caption>
      Team
    </caption>
    <thead>
      <tr>
        <th data-sort>Name</th>
        <th>Role</th>
        <th data-sort="number">Age</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Ada Lovelace</th>
        <td>Engineer</td>
        <td>36</td>
      </tr>
    </tbody>
  </table>
</minnow-table>
```

Put one `<table>` directly inside `<minnow-table>`, and give it a `<caption>`: the caption names
the table (and its scroll container). Mark a column sortable with `data-sort` on its header cell
(`data-sort="number"` for numbers).

### What it changes in your markup

`<minnow-table>` changes only sortable header cells: it wraps the content of each
`th[data-sort]` in a `<button class="mn-table-sort">` with a direction icon, and keeps `aria-sort`
on the sorted column's header. Sorting reorders the rows inside each `<tbody>`. Everything else is
yours. It also adds one small stylesheet to the page (or to the shadow root the table is in) the
first time it appears there; every rule in it has zero specificity, so your own CSS always wins.

### Table or plain `<table>`?

A plain `<table>` is right when it needs no sorting and fits its container. Use `<minnow-table>`
when you want sorting, a wide table that scrolls (and can be scrolled from the keyboard in every
browser), or Minnow's look. For tables where people select rows, edit cells, or move between cells
with the arrow keys, use a grid instead (not yet in Minnow).

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

Row headers (`<th scope="row">`) make each row's first cell its title, so screen readers say
"Monday to Friday" as people move along the row.

```html
<!-- example: default -->
<div class="mn-grid mn-grid--cols-2 mn-gap--4 mn-align--start mn-width--full">
  <div class="mn-stack mn-gap--2">
    <strong>Harbour office</strong>
    <span>The Quay, Penzance</span>
    <span class="mn-fg--subtle mn-text--sm">VHF channel 12</span>
    <div><minnow-button size="s">Get directions</minnow-button></div>
  </div>
  <minnow-table>
    <table>
      <caption>
        Opening hours
      </caption>
      <thead>
        <tr>
          <th>Day</th>
          <th>Opens</th>
          <th>Closes</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Monday to Friday</th>
          <td>07:00</td>
          <td>19:00</td>
        </tr>
        <tr>
          <th scope="row">Saturday</th>
          <td>08:00</td>
          <td>18:00</td>
        </tr>
        <tr>
          <th scope="row">Sunday</th>
          <td>09:00</td>
          <td>16:00</td>
        </tr>
      </tbody>
    </table>
  </minnow-table>
</div>
```

### Sortable columns

Click a sortable header (or press Enter or Space on it) to sort ascending; again for descending.
Text sorts in the table's language with numbers in order ("Item 9" before "Item 10");
`data-sort="number"` compares numbers, ignoring grouping separators. Empty cells always go last.
Use `data-sort-value` when a cell's text isn't what it should sort by. As APG suggests, the caption
explains the buttons once, here as visually hidden text.

```html
<!-- example: sortable -->
<minnow-table>
  <table>
    <caption>
      Berth rates
      <span class="mn-visually-hidden">, column headers with buttons are sortable</span>
    </caption>
    <thead>
      <tr>
        <th data-sort>Pontoon</th>
        <th data-sort="number">Max length</th>
        <th data-sort="number" aria-sort="descending">Nightly</th>
        <th data-sort="number">Weekly</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">C (shore power)</th>
        <td data-sort-value="14">14 m</td>
        <td data-sort-value="120">$120</td>
        <td data-sort-value="720">$720</td>
      </tr>
      <tr>
        <th scope="row">B</th>
        <td data-sort-value="12">12 m</td>
        <td data-sort-value="95">$95</td>
        <td data-sort-value="570">$570</td>
      </tr>
      <tr>
        <th scope="row">A (visitors)</th>
        <td data-sort-value="10">10 m</td>
        <td data-sort-value="80">$80</td>
        <td data-sort-value="480">$480</td>
      </tr>
      <tr>
        <th scope="row">D (day boats)</th>
        <td data-sort-value="8">8 m</td>
        <td data-sort-value="45">$45</td>
        <td></td>
      </tr>
    </tbody>
  </table>
</minnow-table>
```

### Striped and compact

`striped` tints every other row; `compact` reduces the padding.

```html
<!-- example: striped-compact -->
<minnow-table striped compact>
  <table>
    <caption>
      Release history
    </caption>
    <thead>
      <tr>
        <th data-sort>Version</th>
        <th data-sort>Date</th>
        <th>Notes</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">2.1.0</th>
        <td>2026-11-02</td>
        <td>Combobox and Table</td>
      </tr>
      <tr>
        <th scope="row">2.0.0</th>
        <td>2026-09-14</td>
        <td>Tokens renamed</td>
      </tr>
      <tr>
        <th scope="row">1.9.3</th>
        <td>2026-08-01</td>
        <td>Fixes</td>
      </tr>
      <tr>
        <th scope="row">1.9.0</th>
        <td>2026-07-20</td>
        <td>Menubar</td>
      </tr>
    </tbody>
  </table>
</minnow-table>
```

Versions sort as text here, with numbers in order, so "1.9.3" comes after "1.9.0".

### Wide tables

A table wider than its container scrolls sideways inside `<minnow-table>`. While it scrolls and has
nothing focusable inside, the container is a Tab stop named by the caption, so keyboard users can
scroll it with the arrow keys in every browser (Safari doesn't make scroll areas focusable on its
own).

```html
<!-- example: wide -->
<div
  class="mn-stack mn-gap--2 mn-border mn-rounded--md"
  style="inline-size: 18rem; max-inline-size: 100%; padding: 1rem"
>
  <strong>Harbourline</strong>
  <minnow-table>
    <table>
      <caption>
        Visitor nights
      </caption>
      <thead>
        <tr>
          <th>Pontoon</th>
          <th>Jan</th>
          <th>Feb</th>
          <th>Mar</th>
          <th>Apr</th>
          <th>May</th>
          <th>Jun</th>
          <th>Jul</th>
          <th>Aug</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">A</th>
          <td>120</td>
          <td>140</td>
          <td>210</td>
          <td>380</td>
          <td>520</td>
          <td>690</td>
          <td>820</td>
          <td>910</td>
        </tr>
        <tr>
          <th scope="row">B</th>
          <td>90</td>
          <td>105</td>
          <td>160</td>
          <td>290</td>
          <td>410</td>
          <td>560</td>
          <td>700</td>
          <td>760</td>
        </tr>
        <tr>
          <th scope="row">C</th>
          <td>60</td>
          <td>72</td>
          <td>110</td>
          <td>230</td>
          <td>360</td>
          <td>480</td>
          <td>610</td>
          <td>650</td>
        </tr>
      </tbody>
    </table>
  </minnow-table>
  <p class="mn-fg--subtle mn-text--sm">Scroll the table sideways for more months.</p>
</div>
```

### Sticky header

With `sticky-header`, the table scrolls inside a box (24rem tall by default) and the header row
stays in view.

```html
<!-- example: sticky -->
<minnow-table sticky-header striped>
  <table>
    <caption>
      Vessel register
    </caption>
    <thead>
      <tr>
        <th data-sort="number">No.</th>
        <th data-sort>Name</th>
        <th>Type</th>
        <th data-sort="number">Length</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>101</td>
        <th scope="row">Kittiwake</th>
        <td>Day boat</td>
        <td data-sort-value="8">8 m</td>
      </tr>
      <tr>
        <td>102</td>
        <th scope="row">Morwenna</th>
        <td>Ketch</td>
        <td data-sort-value="14">14 m</td>
      </tr>
      <tr>
        <td>103</td>
        <th scope="row">Sea Otter</th>
        <td>Sloop</td>
        <td data-sort-value="10">10 m</td>
      </tr>
      <tr>
        <td>104</td>
        <th scope="row">Tern</th>
        <td>Motor launch</td>
        <td data-sort-value="9">9 m</td>
      </tr>
      <tr>
        <td>105</td>
        <th scope="row">Curlew</th>
        <td>Cutter</td>
        <td data-sort-value="11">11 m</td>
      </tr>
      <tr>
        <td>106</td>
        <th scope="row">Gannet</th>
        <td>Sloop</td>
        <td data-sort-value="9">9 m</td>
      </tr>
      <tr>
        <td>107</td>
        <th scope="row">Puffin</th>
        <td>Dinghy</td>
        <td data-sort-value="6">6 m</td>
      </tr>
      <tr>
        <td>108</td>
        <th scope="row">Bluefin</th>
        <td>Motor boat</td>
        <td data-sort-value="12">12 m</td>
      </tr>
      <tr>
        <td>109</td>
        <th scope="row">Shearwater</th>
        <td>Yawl</td>
        <td data-sort-value="13">13 m</td>
      </tr>
      <tr>
        <td>110</td>
        <th scope="row">Merlin</th>
        <td>Sloop</td>
        <td data-sort-value="10">10 m</td>
      </tr>
      <tr>
        <td>111</td>
        <th scope="row">Petrel</th>
        <td>Day boat</td>
        <td data-sort-value="7">7 m</td>
      </tr>
      <tr>
        <td>112</td>
        <th scope="row">Fulmar</th>
        <td>Ketch</td>
        <td data-sort-value="15">15 m</td>
      </tr>
      <tr>
        <td>113</td>
        <th scope="row">Dunlin</th>
        <td>Dinghy</td>
        <td data-sort-value="5">5 m</td>
      </tr>
      <tr>
        <td>114</td>
        <th scope="row">Osprey</th>
        <td>Cutter</td>
        <td data-sort-value="12">12 m</td>
      </tr>
      <tr>
        <td>115</td>
        <th scope="row">Razorbill</th>
        <td>Motor launch</td>
        <td data-sort-value="9">9 m</td>
      </tr>
      <tr>
        <td>116</td>
        <th scope="row">Skua</th>
        <td>Sloop</td>
        <td data-sort-value="11">11 m</td>
      </tr>
    </tbody>
  </table>
</minnow-table>
```

### Sorting your own data (frameworks)

If your code renders the rows (a framework, or data from a server), cancel `minnow-before-sort`,
sort your data, render it, then call `sort(column, direction)` so the headers follow. `sort()`
fires no events. It also puts the rows in Minnow's order (a stable sort, so rows already in that
order stay put): sort your data the same way, comparing text with
`new Intl.Collator(lang, { numeric: true, sensitivity: 'base' })` and numbers as numbers, or
give cells a `data-sort-value` that matches your order.

```html
<!-- example: own-data -->
<minnow-table id="tb-own">
  <table>
    <caption>
      Orders
    </caption>
    <thead>
      <tr>
        <th data-sort>Customer</th>
        <th data-sort="number">Total</th>
      </tr>
    </thead>
    <tbody></tbody>
  </table>
</minnow-table>
<script>
  {
    const el = document.querySelector('#tb-own');
    const orders = [
      { customer: 'Mona', total: 42 },
      { customer: 'Ade', total: 310 },
      { customer: 'Lin', total: 17 },
    ];
    const keys = ['customer', 'total'];
    const render = () => {
      // querySelector, not el.table: this may run before <minnow-table> is defined.
      el.querySelector('table').tBodies[0].replaceChildren(
        ...orders.map((o) => {
          const row = document.createElement('tr');
          row.innerHTML = `<th scope="row"></th><td></td>`;
          row.cells[0].textContent = o.customer;
          row.cells[1].textContent = `$${o.total}`;
          row.cells[1].dataset.sortValue = String(o.total);
          return row;
        }),
      );
    };
    render();
    el.addEventListener('minnow-before-sort', (event) => {
      event.preventDefault(); // we sort the data ourselves
      const { column, direction } = event.detail;
      const key = keys[column];
      const sign = direction === 'ascending' ? 1 : -1;
      orders.sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * sign);
      render();
      el.sort(column, direction);
    });
  }
</script>
```

### Events and the status

After each sort, `minnow-sort` tells you the column and direction, and a polite status tells
screen reader users "Sorted by Age, ascending". Change its words with `sortFormatter`.

```html
<!-- example: events -->
<minnow-table id="tb-events">
  <table>
    <caption>
      Cities
    </caption>
    <thead>
      <tr>
        <th data-sort>City</th>
        <th data-sort="number">Population</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Lagos</th>
        <td>15,388,000</td>
      </tr>
      <tr>
        <th scope="row">Lima</th>
        <td>10,883,000</td>
      </tr>
      <tr>
        <th scope="row">Lyon</th>
        <td>522,000</td>
      </tr>
    </tbody>
  </table>
</minnow-table>
<p id="tb-events-out">Not sorted yet.</p>
<script>
  document.querySelector('#tb-events').addEventListener('minnow-sort', (event) => {
    const { header, direction } = event.detail;
    document.querySelector('#tb-events-out').textContent =
      `Sorted by ${header.textContent.trim()}, ${direction}.`;
  });
</script>
```

### Another language

Text sorts in the table's language (`lang`). Translate the status
for every table with the `sortedBy` term ([Translating Minnow](/localization/)), or for one
with `sortFormatter`.

```html
<!-- example: localized -->
<div dir="rtl" lang="ar">
  <minnow-table id="tb-ar">
    <table>
      <caption>
        المدن
      </caption>
      <thead>
        <tr>
          <th data-sort>المدينة</th>
          <th data-sort="number">السكان</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">القاهرة</th>
          <td>21,750,000</td>
        </tr>
        <tr>
          <th scope="row">عمّان</th>
          <td>4,061,000</td>
        </tr>
        <tr>
          <th scope="row">بيروت</th>
          <td>2,433,000</td>
        </tr>
      </tbody>
    </table>
  </minnow-table>
</div>
<script>
  document.querySelector('#tb-ar').sortFormatter = (header, direction) =>
    `مرتبة حسب ${header}، ${direction === 'ascending' ? 'تصاعديًا' : 'تنازليًا'}`;
</script>
```

### Themed

Set component tokens on the table or any ancestor. Because the cell styles have zero specificity,
you can also style `th`, `td`, and `caption` directly.

```html
<!-- example: themed -->
<style>
  .tb-themed {
    --minnow-table-header-bg: #111d45;
    --minnow-table-header-fg: #ffffff;
    --minnow-table-stripe-bg: #eef2fd;
    --minnow-table-border-color: #c7d2fe;
  }
  .tb-themed td:last-child {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
</style>
<div class="tb-themed">
  <minnow-table striped>
    <table>
      <caption>
        Budget
      </caption>
      <thead>
        <tr>
          <th data-sort>Item</th>
          <th data-sort="number">Cost</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Hosting</th>
          <td>1,200</td>
        </tr>
        <tr>
          <th scope="row">Design</th>
          <td>4,500</td>
        </tr>
        <tr>
          <th scope="row">Support</th>
          <td>800</td>
        </tr>
      </tbody>
    </table>
  </minnow-table>
</div>
```

When you change colors, check that text meets 4.5:1 on the header and on the stripes, and that the
focus ring meets 3:1.

## Keyboard

A table isn't a widget: it has no keys of its own (APG). Screen readers' table commands move cell
by cell through the native table.

| Key           | Where                        | Action                                                                                  |
| ------------- | ---------------------------- | --------------------------------------------------------------------------------------- |
| Tab           | The page                     | To each sort button (and controls in cells); to the scroll container while it is a stop |
| Enter / Space | A sort button                | Sorts by that column; again, reverses. Focus stays on the button                        |
| Arrow keys    | The focused scroll container | Scroll the table (the browser's own scrolling)                                          |

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the complete
reference. Summary:

### Properties and attributes

| Property        | Attribute       | Type                                    | Default            | Description                                                           |
| --------------- | --------------- | --------------------------------------- | ------------------ | --------------------------------------------------------------------- |
| `striped`       | `striped`       | `boolean`                               | `false`            | Zebra rows.                                                           |
| `compact`       | `compact`       | `boolean`                               | `false`            | Less cell padding.                                                    |
| `stickyHeader`  | `sticky-header` | `boolean`                               | `false`            | The header row stays in view; the table scrolls inside a box (24rem). |
| `sortColumn`    | none            | `number`                                | `-1`               | Read-only: the sorted column (its header's index in the header row).  |
| `sortDirection` | none            | `'ascending' \| 'descending' \| 'none'` | `'none'`           | Read-only.                                                            |
| `sortFormatter` | none            | `(header, direction) => string`         | locale: `sortedBy` | The status words after a sort.                                        |
| `table`         | none            | `HTMLTableElement \| null`              | n/a                | Read-only: your table.                                                |

On your markup: `data-sort` (or `data-sort="number"`) on a header cell, `data-sort-value` on a data
cell.

### Methods

| Method                     | Description                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `sort(column, direction?)` | Sorts the rows by that column (`'ascending'` by default) and updates the headers, without events. |
| `clearSort()`              | Removes the sort state from the headers; the rows stay as they are. No events.                    |

### Events

| Event                | Detail                          | Fired when                                                                             |
| -------------------- | ------------------------------- | -------------------------------------------------------------------------------------- |
| `minnow-before-sort` | `{ column, header, direction }` | People ask to sort, before anything changes. Cancelable: cancel to sort your own data. |
| `minnow-sort`        | `{ column, header, direction }` | After the rows are sorted and the headers updated.                                     |

### Slots and parts

| Name                       | Description                                                                |
| -------------------------- | -------------------------------------------------------------------------- |
| (default slot)             | One native `<table>`.                                                      |
| `scroller` part            | The scroll container: its focus ring, and a named region while it scrolls. |
| `status` part              | The visually hidden sort status.                                           |
| `mn-table-sort` class      | The sort button added to each `th[data-sort]`.                             |
| `mn-table-sort-icon` class | Its direction icon (`data-state` is `ascending`, `descending`, or `none`). |

### CSS custom properties

| Token                                | Falls back to                                          |
| ------------------------------------ | ------------------------------------------------------ |
| `--minnow-table-fg`                  | `--minnow-color-text`                                  |
| `--minnow-table-bg`                  | `--minnow-color-surface`                               |
| `--minnow-table-header-fg`           | `--minnow-color-text`                                  |
| `--minnow-table-header-bg`           | `--minnow-color-surface-raised`                        |
| `--minnow-table-stripe-bg`           | `--minnow-color-surface-raised`                        |
| `--minnow-table-caption-fg`          | `--minnow-color-text`                                  |
| `--minnow-table-border-color`        | `--minnow-color-border-subtle`                         |
| `--minnow-table-border-width`        | `--minnow-border-width`                                |
| `--minnow-table-cell-padding-block`  | `--minnow-space-2` (`--minnow-space-1` with `compact`) |
| `--minnow-table-cell-padding-inline` | `--minnow-space-3` (`--minnow-space-2` with `compact`) |
| `--minnow-table-max-block-size`      | `--minnow-size-table` (24rem)                          |
| `--minnow-table-radius`              | `--minnow-radius-control`                              |
| `--minnow-table-sort-icon-size`      | `--minnow-control-size`                                |
| `--minnow-table-focus-ring-color`    | `--minnow-focus-ring-color`                            |
| `--minnow-table-focus-ring-width`    | `--minnow-focus-ring-width`                            |
| `--minnow-table-focus-ring-offset`   | `--minnow-focus-ring-offset`                           |

## Accessibility notes

- **Native semantics:** your `<table>`, caption, headers, and cells are what screen readers read,
  unchanged. Use `<th scope="row">` for row titles and `<th>` in `<thead>` for column titles.
- **Name:** the `<caption>` names the table. Without one, put `aria-label` or `aria-labelledby` on
  the `<table>`; `<minnow-table>` warns once in the console when a table has no name.
- **Sorting:** each sortable header holds a button named by the header text; `aria-sort` is on the
  sorted column only, as APG recommends (ARIA can't express several sort levels). The direction
  icon has a different shape for ascending, descending, and unsorted, and isn't part of the name.
  Explain the buttons once in the caption, not on each button.
- **Status:** after a sort, a polite status says what changed ("Sorted by Age, ascending"),
  because not every screen reader announces an `aria-sort` change.
- **Focus:** sorting never moves focus; a focused control inside a moved row keeps focus.
- **Scrolling:** a wide table scrolls inside its container instead of reflowing (WCAG allows
  two-dimensional scrolling for data tables). The container becomes a named Tab stop only while
  it scrolls and holds nothing focusable.
- **Don't change table display:** setting `display: block` or `grid` on table parts has removed
  table semantics in some browsers. Let a wide table scroll.
- **Partial tables:** if you render only some rows (paging, virtual scrolling), set
  `aria-rowcount` on the `<table>` and `aria-rowindex` on every row, as APG describes, and sort
  your own data (see "Sorting your own data").
- **Forced colors:** borders use the text color and the header the canvas color; sort icons stay
  visible.
- **Reduced motion:** nothing in the table animates.

## Known limits

- The table must be a direct child of `<minnow-table>` (rows written straight inside a custom
  element are dropped by the HTML parser).
- A `<tbody>` with a cell that spans rows (`rowspan`) isn't sorted (a console warning). A
  sortable header's column is its position in the header row, so `colspan` in that row shifts it.
- Sorting compares one column at a time; there's no secondary sort.
- `data-sort="number"` ignores commas and spaces as separators; for numbers written with a decimal
  comma ("1,5") or units ("2k"), use `data-sort-value`.
- Selecting rows, editing cells, and moving between cells with arrow keys are a grid's job, not a
  table's.

## Do and don't

| Do                                                                               | Don't                                                             |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Give every table a `<caption>`.                                                  | Use a table for layout.                                           |
| Use `<th scope="row">` for the cell that names each row.                         | Put everything in `<td>`, leaving screen readers no headers.      |
| Mark only the columns people actually sort by with `data-sort`.                  | Make every column sortable "just in case".                        |
| Explain the sort buttons once, in the caption.                                   | Repeat "sortable" in every header.                                |
| Use `data-sort-value` for formatted values ("$125k", dates in words).            | Expect "2k" to sort as 2000 without `data-sort-value`.            |
| Cancel `minnow-before-sort` and call `sort()` when your framework owns the rows. | Let the component and your framework both reorder the same rows.  |
| Let wide tables scroll.                                                          | Change table parts to `display: block` to make them "responsive". |
