# `minnow-table` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–M, each the
recommended option, including decision C's exception: Minnow writes `aria-sort` and a sort
button into the author's `th[data-sort]`). **Requested:** the same day ("build the table"). Backlog row 31, before
Treeview (32) and Treegrid (33). CLAUDE.md section 1 makes Table an exception to "don't
re-implement a native element": its Stage 1 must name the gap it fills over the native elements, or
the component is dropped. The gap is in "The gap over native" below.

Items marked **verify** were not confirmed for this draft. Items marked **measured** were tested on
2026-11-30 with Playwright in Chromium, Firefox, and WebKit on macOS. The tests covered:

- what the HTML parser does with `<tr>` written inside a custom element;
- whether light-DOM rows slotted into a shadow `<table>` lay out as table rows;
- whether a shadow scroll container around a slotted native `<table>` is a Tab stop;
- in Chromium through CDP: the roles and names of native tables, including ones slotted through a
  shadow wrapper, `display: block` and `display: grid` tables, a header cell with
  `aria-sort` and a `<button>`, and a shadow `role="region"` named by the author's light-DOM
  `<caption>` through element reflection.

Scripts: the session scratchpad (`table-probe.mjs`, `table-probe2.mjs`).

## APG pattern link

- Pattern: [Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/) (read 2026-11-30).
  - A table is a static structure of rows and cells, not a widget. Its cells aren't focusable,
    and keyboard interaction is "not applicable". The interactive version is the Grid pattern
    (out of scope: Treegrid is backlog row 33).
  - Each widget inside a table is its own Tab stop, so many widgets make a long Tab sequence.
  - APG strongly prefers the native `<table>`.
  - Roles and labels:
    - roles are `table`, `rowgroup`, `row`, `columnheader`, `rowheader`, and `cell`;
    - the name comes from `aria-labelledby` a visible label, else `aria-label`;
    - a description comes from `aria-describedby`.
  - Sorting: `aria-sort` goes on the header cell of the sorted column.
  - Rows or columns not in the DOM need `aria-rowcount` / `aria-colcount` plus
    `aria-rowindex` / `aria-colindex`.
- Practice: [Grid and Table Properties](https://www.w3.org/WAI/ARIA/apg/practices/grid-and-table-properties/)
  (read 2026-11-30).
  - `aria-sort` takes `ascending`, `descending`, `other`, or `none` (the default).
  - ARIA can't express several sort levels, so setting a value other than `none` on more than one
    column has limited value: sort by one column at a time.
  - Counts and indexes start at 1. They must be on every row (and on every cell when the columns
    present aren't contiguous), or table reading in screen readers can skip or stop.
  - `aria-rowspan` / `aria-colspan` are only for non-HTML tables; native `rowspan` / `colspan`
    already work.
- Examples (read 2026-11-30, last updated 12 August 2025):
  - [Sortable Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/):
    - Structure: a native `<table>` with a `<caption>`. Every column but one is sortable.
    - The header text of each sortable column is a `<button>` inside the `<th>`. It fills the
      cell, so the whole header is the target, and focus and hover cover the label and the icon
      together.
    - The direction is shown by triangle characters, which survive high-contrast inversion better
      than CSS icons. They are `aria-hidden`, so not part of the button's name.
    - Optionally, a diamond marks an unsorted sortable column; it must differ by more than color
      and size.
    - `aria-sort` sits only on the sorted column's `<th>` and moves when the sort changes.
    - How sorting works is explained once, in off-screen text added to the caption, not on each
      button.
    - There's no live region.
  - [Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/table/): an ARIA table built
    from `div`s and `span`s, shown for the roles. Its page says to prefer the native element.

## What the platform does (measured)

| Behavior                                                                                  | Chromium                                                                                 | Firefox              | WebKit                                                                                       |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------- |
| `<tr>` written inside a custom element in HTML                                            | dropped by the parser (its cells' text stays)                                            | the same             | the same                                                                                     |
| Light-DOM rows slotted into a shadow `<table><tbody><slot>` (added by script)             | lay out as rows; columns line up                                                         | the same             | the same                                                                                     |
| A native `<table>` slotted through a shadow wrapper `<div>`                               | `table` named by its `<caption>`; headers and cells as native                            | **verify** (Stage 9) | **verify** (Stage 9)                                                                         |
| `display: block` / `display: grid` on a `<table>`                                         | still `table`, rows and cells kept                                                       | **verify** (Stage 9) | **verify** (Stage 9; Safari has dropped table semantics for CSS display changes in the past) |
| A shadow scroll container (`overflow: auto`) around a wide table                          | a Tab stop (focusable scroller)                                                          | a Tab stop           | not a Tab stop (CLAUDE.md 5, scrolling regions)                                              |
| A shadow `role="region"` labelled by the light-DOM `<caption>` (`ariaLabelledByElements`) | `region "People"`                                                                        | **verify**           | **verify**                                                                                   |
| `aria-sort` on a `<th>`                                                                   | not reported by CDP at all (as `aria-current`); assert the attribute, confirm in Stage 9 | —                    | —                                                                                            |

So:

- an author's table has to stay a real `<table>` in the light DOM, because rows can't be written
  directly inside a custom element;
- the component can wrap it without changing its semantics;
- Safari needs help for keyboard users to scroll a wide table.

## The gap over native (CLAUDE.md section 1)

A native `<table>` already gives every role, header association, and name, and it must stay the
author's markup. `<minnow-table>` earns its place only for what native leaves to each page:

1. **Sorting that follows APG.**
   - A `<button>` in each sortable header.
   - `aria-sort` on exactly one header, moved as the sort changes.
   - Direction icons that survive forced colors and aren't part of the name.
   - One explanation of the sort buttons for screen readers, not one per button.
   - Rows reordered with locale-aware text and numeric comparison, or the page sorts its own data.

   Native tables have none of this, and every page rebuilds it, often with `aria-sort` on several
   columns or on the button.

2. **A wide table that every keyboard can scroll.**
   - A scroll container named by the table's caption.
   - In the Tab order only while it overflows and holds nothing focusable (CLAUDE.md 5, scrolling
     regions).
   - A focus ring.

   Safari doesn't make scrollers focusable (measured), and axe reports
   `scrollable-region-focusable`. The usual hand-written `tabindex="0"` stays a Tab stop even when
   nothing overflows.

3. **Consistent styling from tokens:** header and cell padding, borders, zebra rows, density,
   numeric alignment, and an optional sticky header row inside the scroll container. Shadow styles
   can't reach an author's `<th>` or `<td>` (`::slotted()` only matches the slotted `<table>`
   itself), so this needs a decision in Stage 2.

Without 1 and 2, the styling alone would be a utility class (`mn-table` in
`src/utilities/style.css`, CLAUDE.md section 1), not a component. Stage 2 should keep that
split in mind.

Out of scope: selecting rows, editing cells, and moving focus between cells. That is the Grid
pattern, which belongs with Treegrid. Also out: pagination, filtering, and virtualization (the
`aria-rowcount` / `aria-rowindex` rules are documented for pages that render part of a table).

## Roles, states, and properties

| Item             | Value(s)                                                                                              | APG requirement / source                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Table            | native `<table>` (role `table`)                                                                       | Required; native preferred                                   |
| Name             | `<caption>` (native), else `aria-labelledby` / `aria-label` on the `<table>`                          | Required                                                     |
| Description      | `aria-describedby`, or text in the caption                                                            | Optional; the sortable example puts sort help in the caption |
| Rows, cells      | native `<tr>`, `<th>` (`columnheader` / `rowheader`, with `scope` where ambiguous), `<td>`            | Required                                                     |
| Spans            | native `rowspan` / `colspan`                                                                          | Native only                                                  |
| Sorted column    | `aria-sort="ascending"` / `"descending"` on its `<th>` only; absent (or `none`) on every other header | One column at a time (practice)                              |
| Sort control     | a native `<button>` inside the `<th>`, named by the header text; the icon `aria-hidden`               | Sortable example                                             |
| Partial rows     | `aria-rowcount` on the table, `aria-rowindex` on every row                                            | Only when not every row is in the DOM                        |
| Scroll container | `region` named by the caption, `tabindex="0"` only while it overflows with nothing focusable inside   | CLAUDE.md 5 (scrolling regions); not APG                     |

## Keyboard

APG: not applicable. The only keys are those of the controls inside the table:

| Key           | Where                        | Action                                                                                                                   |
| ------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Tab           | Page                         | Through the sort buttons (and any controls in cells), in DOM order; to the scroll container when it is a stop            |
| Enter / Space | A sort button                | Sort by that column; again, reverse the direction. Focus stays on the button (the row order changes, the header doesn't) |
| Arrow keys    | The focused scroll container | Scroll it (native)                                                                                                       |

Screen readers' own table commands (moving cell by cell) work on the native table, unchanged.

## Focus rules

- Sorting never moves focus. The button stays where it is, because the header row isn't
  reordered.
- When rows are reordered, a control focused inside a moved row keeps focus. Moving a node
  without removing it from the document is **verify**: `Element.moveBefore()` keeps focus where
  supported, and `append()` (a remove and insert) loses it. Measure in Stage 5.
- The scroll container shows a focus ring while it is a stop.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                                                                                              | Mitigation (Stage 2 decides)                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| new: author markup              | Rows can't be written inside a custom element (the parser drops them, **measured**), so the author's markup must be a whole `<table>` in the light DOM                                                  | `<minnow-table>` wraps a slotted native `<table>`, and its semantics stay native. Alternative: a data API (columns and rows as properties) rendered in the shadow root, which loses plain-HTML authoring and the native-first rule                                                                                                                                                    |
| new: styling the author's cells | Shadow styles can't reach a slotted table's `<th>` / `<td>` (`::slotted()` matches only the top-level element)                                                                                          | A companion stylesheet (`minnow/table.css`) or a utility class (`mn-table`) for cells, scoped with `:where(minnow-table)`; or the component adopts one into the document (a global side effect). Stage 2                                                                                                                                                                              |
| new: changing the author's DOM  | Sort buttons inside `<th>`, `aria-sort` on `<th>` (a native element, so no `ElementInternals`), and reordered rows all change the author's light DOM. Frameworks that own the rows may undo or fight it | Mark sortable headers in markup (for example `<th data-sort>` or the author's own `<button>`); a cancelable `minnow-before-sort` / `minnow-sort` event, so a framework sorts its data and the component only sets `aria-sort`. Stage 2. CLAUDE.md 3.3's "never sprout `role` / `aria-*` on the host" is about the host; this is the author's `<th>`, which needs an explicit decision |
| All (scrolling regions)         | A scroller with nothing focusable can't be scrolled from the keyboard in Safari (**measured**); axe's `scrollable-region-focusable`                                                                     | The shared rule: `tabindex="0"` and a ring only while overflowing with nothing focusable inside, re-checked by a `ResizeObserver` (as Window Splitter's panes); named by the caption through `ariaLabelledByElements` (**measured** in Chromium)                                                                                                                                      |
| All (testing)                   | CDP doesn't report `aria-sort` (**measured**), as it doesn't report `aria-current`                                                                                                                      | Assert the attribute in the DOM; confirm the announcement in Stage 9 (a new item for CLAUDE.md section 5's testing row)                                                                                                                                                                                                                                                               |
| new: CSS display and semantics  | Responsive tables that set `display: block` on table parts have lost table semantics in Safari in the past (Chromium keeps them, **measured**)                                                          | Never change table display. Wide tables scroll horizontally instead of reflowing (WCAG 1.4.10 allows two-dimensional scrolling for data tables). Stage 9 checks Safari                                                                                                                                                                                                                |
| new: sort comparison            | Text vs numbers vs dates; locale order (`Intl.Collator` with `numeric: true`); empty cells; a cell's display text vs its sort value ("1.2k" sorting as 1200); stability for equal values                | `Intl.Collator(numeric)` by default, a `data-sort-value` on cells, and a `sort` / `compare` hook per column; a stable sort (`Array.prototype.sort` is stable)                                                                                                                                                                                                                         |
| new: sort announcement          | The APG example has no live region. Whether screen readers announce an `aria-sort` change on the focused button's header varies                                                                         | No status (APG), or a polite status ("Sorted by Age, ascending") with Copy Button's live-region rules and localizable words; Stage 2; Stage 9 records what each pairing says                                                                                                                                                                                                          |
| new: sticky header              | `position: sticky` on `<th>` needs the scroll container as its nearest scrolling ancestor and the cell styles to reach the `<th>`                                                                       | An opt-in `sticky-header` with a block-size cap on the scroller; depends on the styling decision                                                                                                                                                                                                                                                                                      |
| Forced colors, target size      | Sort icons must survive forced colors (the example used text triangles); sort buttons need 24 × 24; the active sort must not be shown by color alone                                                    | Icons in `currentColor` (SVG with `forced-color-adjust: auto`) or text glyphs; a different shape for sorted and unsorted columns; the button fills the header cell                                                                                                                                                                                                                    |
| All (child upgrade order)       | The table is inserted with the component; rows change later (frameworks, pagination)                                                                                                                    | Read the slotted table in `willUpdate`; a `MutationObserver` on it re-applies the sort state and the scroller check                                                                                                                                                                                                                                                                   |
| Naming                          | Only `minnow-table` is planned; sortable headers may need no element of their own                                                                                                                       | Decided in Stage 2                                                                                                                                                                                                                                                                                                                                                                    |

## Semantics placement (Stage 2 proposes decisions A, C, H)

- Native element exists (CLAUDE.md 3.3, first branch): the `<table>` and everything in it stay
  native, written by the author in the light DOM. The component never gives the host a role.
- The shadow root holds only the scroll container (`role="region"` while it is a stop, named by the
  caption through element reflection, which may point from the shadow root out to the light DOM)
  and, if chosen, a status region.
- `aria-sort` and the sort buttons belong to the author's `<th>` elements. Stage 2 decides whether
  the component writes them or the author does, with the component keeping them in step.

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Model.** **The author writes one native `<table>` inside `<minnow-table>`, and it stays in
  the light DOM** (slotted through a shadow scroll container). Every role, header association,
  and name stays native. A missing `<table>` child, or a table with no caption or
  `aria-label(ledby)`, logs one console warning per page, as Card does. Alternative: a data API
  rendered in the shadow root (loses plain-HTML authoring and native-first).
- **B. Styling the author's cells.** **The component adopts one small stylesheet into the
  table's root (the document, or the shadow root it sits in) the first time a `minnow-table`
  connects there.** The selectors are wrapped in `:where(minnow-table)` (zero specificity, so any
  author rule wins), and every value comes from tokens. It styles the caption, the header and
  data cells, borders, zebra rows, density, and the sort button. It is documented as the one
  global side effect. Alternatives: a companion `minnow/table.css` the page must load, or a
  `mn-table` utility class (both mean a forgotten import gives an unstyled table).
- **C. Sortable columns.** **The author marks a column sortable with `data-sort` on its `<th>`**
  (`data-sort="number"` compares numbers, and any other value or none compares text). On
  connect, the component:
  - wraps that header's content in a native `<button type="button">` with a direction icon
    (`aria-hidden`);
  - keeps `aria-sort` on that `<th>`: `ascending` or `descending` on the sorted column, and
    removed from every other.

  These are the only changes it makes to the author's markup, and only on `th[data-sort]`. An
  `aria-sort` already in the markup is read as the starting state (the rows are assumed to be
  in that order already). Alternative: the author writes the buttons, and the component only
  keeps `aria-sort` in step.

- **D. Who reorders rows.** **A click (or Enter / Space) fires a cancelable
  `minnow-before-sort`. If nothing cancels it, the component reorders the rows of each `<tbody>`,
  sets `aria-sort`, and fires `minnow-sort`.** A framework that owns the rows cancels the event,
  sorts its data, and calls `sort(column, direction)` (no events) so the headers follow. Header
  and footer rows never move. A `<tbody>` with a `rowspan` that crosses rows isn't reordered,
  with one console warning.
- **E. Comparison.**
  - A cell's sort value is its `data-sort-value`, else its trimmed text.
  - Text compares with `Intl.Collator` in the table's language, with `numeric: true`
    ("Item 9" before "Item 10") and base sensitivity.
  - `data-sort="number"` compares `Number()` of the value with grouping separators and spaces
    removed. Non-numbers sort as empty.
  - Empty values go last in both directions.
  - The sort is stable, so equal values keep their order.
  - The first activation sorts ascending; the next toggles. There is no "unsorted" step (the APG
    example).
- **F. Sort status.** **A polite status after each user sort: "Sorted by Age, ascending",** from
  `sortFormatter(headerText, direction)`, using Copy Button's live-region rules. The APG example
  relies on `aria-sort` alone, which not every screen reader announces when the focused button's
  header changes. Stage 9 records what each pairing says. Alternative: no status.
- **G. Explaining the sort buttons.** **The component adds nothing:** the docs show the APG
  approach (a short sentence in the author's caption, visually hidden if wanted, with the
  `mn-visually-hidden` utility). The component doesn't edit the caption.
- **H. Scroll container.**
  - A shadow `<div part="scroller">` with `overflow: auto`.
  - While it overflows and holds nothing focusable, it gets `tabindex="0"`, `role="region"`,
    its name from the caption (or the table's own name) through `ariaLabelledByElements`, and a
    focus ring. Otherwise it is plain.
  - A `ResizeObserver` keeps this current.
  - The logic moves from Window Splitter's panes into a shared `src/internal/scroll-region.ts`,
    and Window Splitter's tests must pass unchanged.
- **I. Sticky header.** **`sticky-header` keeps the `<thead>` row in view while the table scrolls
  inside the container.** The container then has a maximum height,
  `--minnow-table-max-block-size` (default 24rem through a new `--minnow-size-table`). Without
  `sticky-header` there is no height limit, and only wide tables scroll, sideways.
- **J. Look.** **`striped` (zebra rows) and `compact` (less padding) booleans.** Numeric
  alignment is left to the author (a class on the cells). There's no column alignment API.
- **K. Methods and state.** **`sort(column, direction = 'ascending')` sorts without events;
  `sortColumn` (index of the sorted `<th>` in its row, or -1) and `sortDirection` (`'ascending'`,
  `'descending'`, or `'none'`) are read-only.** `clearSort()` removes `aria-sort` and leaves the
  rows as they are.
- **L. Rows not in the DOM.** **Documented, not automated:** pages that render part of a table set
  `aria-rowcount` / `aria-rowindex` themselves (the APG practice); sorting then belongs to the
  page (D).
- **M. Focus during a sort.** **Rows are moved with `moveBefore()` where it exists (focus inside a
  row is kept), else `insertBefore()`.** If focus was inside a moved row and is lost, it is put
  back on the same element. The sort button never moves.

## API (approved 2026-11-30)

`<minnow-table>` (class `MinnowTable`) holding one native `<table>`.

```html
<minnow-table striped>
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
        <th scope="row">Ada</th>
        <td>Engineer</td>
        <td>36</td>
      </tr>
    </tbody>
  </table>
</minnow-table>
```

### Properties and attributes

| Property        | Attribute       | Type                                    | Default                    | Reflects | Description                                                                |
| --------------- | --------------- | --------------------------------------- | -------------------------- | -------- | -------------------------------------------------------------------------- |
| `striped`       | `striped`       | `boolean`                               | `false`                    | Yes      | Zebra rows (J)                                                             |
| `compact`       | `compact`       | `boolean`                               | `false`                    | Yes      | Less cell padding (J)                                                      |
| `stickyHeader`  | `sticky-header` | `boolean`                               | `false`                    | Yes      | The header row stays in view; the container gets a maximum height (I)      |
| `sortColumn`    | none            | `number`                                | `-1`                       | n/a      | Read-only: the sorted column (its `<th>`'s index in the header row), or -1 |
| `sortDirection` | none            | `'ascending' \| 'descending' \| 'none'` | `'none'`                   | n/a      | Read-only                                                                  |
| `sortFormatter` | none            | `(header: string, direction) => string` | "Sorted by Age, ascending" | n/a      | The status words (F)                                                       |
| `table`         | none            | `HTMLTableElement \| null`              | n/a                        | n/a      | Read-only: the slotted table                                               |

Methods: `sort(column, direction?)` and `clearSort()`, both without events (K).

On the author's markup: `data-sort` (empty, or `number`) on a `<th>`, and `data-sort-value` on a cell
(E).

### Events

| Event                | Detail                                                        | Cancelable | Fired when                                                                         |
| -------------------- | ------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------- |
| `minnow-before-sort` | `{ column: number, header: HTMLTableCellElement, direction }` | Yes        | The user activates a sort button, before anything changes; cancel to sort yourself |
| `minnow-sort`        | the same                                                      | No         | After the rows are reordered and `aria-sort` set                                   |

Both bubble and are composed. Nothing fires for `sort()` or `clearSort()`.

### Slots and parts

- Slots: (default) for the one `<table>`.
- Parts: `scroller` (the scroll container: the focus ring and the region while scrollable) and
  `status` (the visually hidden sort status).
- The author's cells are styled by the adopted stylesheet (B), not by parts. Its classes on
  injected elements are public: `mn-table-sort` (the button) and `mn-table-sort-icon`.

### Tokens

| Component token                                          | Semantic fallback                                     | Used for                                         |
| -------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------ |
| `--minnow-table-border-color`                            | `--minnow-color-border-subtle`                        | Row and header borders                           |
| `--minnow-table-border-width`                            | `--minnow-border-width`                               | Those borders                                    |
| `--minnow-table-header-bg`                               | `--minnow-color-surface-raised`                       | Header cells                                     |
| `--minnow-table-header-fg`                               | `--minnow-color-text`                                 | Header text                                      |
| `--minnow-table-fg`                                      | `--minnow-color-text`                                 | Cell text                                        |
| `--minnow-table-bg`                                      | `--minnow-color-surface`                              | Table background                                 |
| `--minnow-table-stripe-bg`                               | `--minnow-color-surface-raised` (**verify** contrast) | Every other body row with `striped`              |
| `--minnow-table-caption-fg`                              | `--minnow-color-text`                                 | The caption                                      |
| `--minnow-table-cell-padding-block`                      | `--minnow-space-2`                                    | Cell padding (`--minnow-space-1` with `compact`) |
| `--minnow-table-cell-padding-inline`                     | `--minnow-space-3`                                    | Cell padding (`--minnow-space-2` with `compact`) |
| `--minnow-table-max-block-size`                          | `--minnow-size-table` (new semantic token, 24rem)     | The container's height with `sticky-header`      |
| `--minnow-table-radius`                                  | `--minnow-radius-control`                             | The container's corners                          |
| `--minnow-table-sort-icon-size`                          | `--minnow-control-size`                               | The direction icon                               |
| `--minnow-table-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`                               | The container's ring and the sort buttons'       |

### Semantics

- **Light DOM (the author's):**
  - the native `<table>`, its `<caption>`, and its rows and cells, unchanged;
  - in each `th[data-sort]`, a `<button type="button" class="mn-table-sort">` with the header's
    content and a `<span class="mn-table-sort-icon" aria-hidden="true">` SVG (an up arrow, a
    down arrow, or a different shape for unsorted, in `currentColor`, so it isn't color alone);
  - `aria-sort` on the sorted `th` only.
- **Shadow:** `<div part="scroller">` around the slot (`role="region"`, `tabindex="0"`, and
  `ariaLabelledByElements` → the caption only while scrollable with nothing focusable, H), and
  `<div part="status" role="status">`.
- **Host:** no role, no `aria-*` (CLAUDE.md 3.3). The `aria-sort` on the author's `<th>` is the
  documented exception that decision C asks the reviewer to accept: a native element can't take
  it through `ElementInternals`.

## Stage 3 results (2026-11-30)

- **Files:**
  - `table.ts`: `MinnowTable`, registered as `minnow-table`. It declares the
    `minnow-before-sort` and `minnow-sort` entries in `HTMLElementEventMap` (new names).
  - `table.styles.ts`: host display and `[hidden]`.
  - `table.test.ts`: one smoke test.
  - Exports: from `src/index.ts` (the class, `MinnowTableSortDirection`, and
    `MinnowTableSortEventDetail`), and as `minnow/table` in `package.json`.
- **Class:**
  - Every property in the API is typed, with JSDoc for the manifest: `striped`, `compact`,
    `stickyHeader` (all reflected), `sortFormatter` (default "Sorted by Age, ascending"), and
    `table` (the first `<table>` child).
  - The read-only `sortColumn` and `sortDirection` exist. `sort()` and `clearSort()` only record
    the state; the rows, the buttons, and `aria-sort` come in Stages 4 and 5.
  - Render: `<div part="scroller">` around the default slot, and `<div part="status"
role="status">`.
- **Checks:**
  - Typecheck and ESLint are clean.
  - `npm run build` emits `dist/components/table/`.
  - The manifest lists `minnow-table` with 3 attributes, the 2 events, 2 parts, and 1 slot.
  - The smoke test passes in Chromium, Firefox, and WebKit. It covers registration, the shadow
    structure, the slotted table and its caption, every default, the formatter, `sort()`, and
    `clearSort()`.

## Stage 4 results (2026-11-30)

- **Shared code (decision H):** Window Splitter's pane rule moves to `src/internal/scroll-region.ts`:
  `containsFocusable()`, `overflows()`, and `syncScrollStop(container, content)`, which sets or
  removes `tabindex="0"` and says whether the container is a stop. Window Splitter now calls it.
  Its 64 tests pass unchanged in all three engines.
- **The author's table:** it stays in the light DOM, exactly as written apart from decision C's
  changes. No `<table>` is rendered in the shadow root.
- **Sort controls (C):** each `th[data-sort]` in the header row (the `<thead>`'s last row, else
  the table's first row) gets a native `<button type="button" class="mn-table-sort">` holding
  the header's original content, plus a
  `<span class="mn-table-sort-icon" aria-hidden="true">` with an SVG for its state:
  - an up arrow for ascending;
  - a down arrow for descending;
  - two chevrons for unsorted (a different shape, not just color).

  Headers without `data-sort` are untouched.

- **`aria-sort` (C):** set only on the sorted column's `<th>` and removed from the others.
  - `sort()` moves it and `clearSort()` removes it.
  - An `aria-sort` in the markup is the starting state, until code or a user sorts.
  - A `MutationObserver` on the table (child list, subtree, `data-sort`) re-applies buttons and
    state when the markup changes. It writes only what differs, so it doesn't loop.
- **Scroll container (H):** `syncScrollStop()` on the slotted table, re-checked by a
  `ResizeObserver` on the container and the table. While it is a stop, it has `role="region"`,
  named by:
  1. the `<caption>` (`ariaLabelledByElements`, pointing out of the shadow root);
  2. else the table's `aria-label`;
  3. else its `aria-labelledby` elements.

  Otherwise it has no role, no name, and no `tabindex`. Sort buttons inside count as focusable,
  so a sortable table adds no extra stop. `overflow: auto` was added in this stage; without it,
  visible overflow was measured as scrolling.

- **Warnings (A):** once per page each, `console.warn` for no `<table>` child and for a table with
  no caption, `aria-label`, or `aria-labelledby`.
- **Chromium tree, through CDP** (`cdp-table.mjs` in the session scratchpad):
  - `table "Team"`, with `columnheader` "Name", "Role", "Age", `rowheader "Ada"`, and `cell`s.
  - `button "Name"` and `button "Age"`: named by the header text only, with the icon left out.
  - `region "Wide"`, focusable, named by its caption.
  - The `status` regions.
  - `aria-sort` isn't reported by CDP, as measured in Stage 1. The DOM shows it on "Age" only.
- **Tests:** 12, passing in Chromium, Firefox, and WebKit. They cover:
  - axe in 5 states;
  - one test per row of the roles table: the table, name, rows, and cells; the sort control;
    the sorted column (`sort()`, `clearSort()`, markup start); the scroll container (named by
    caption, `aria-label`, or `aria-labelledby`; no stop with buttons; removed when it stops
    overflowing);
  - columns marked sortable later;
  - host semantics;
  - the warnings.

## Stage 5 results (2026-11-30)

- **User sorting (D, E):**
  - One `click` listener on the host handles every sort button. Enter and Space reach it as the
    native button's `click`.
  - The first activation sorts ascending, the next toggles, and another column starts
    ascending.
  - `minnow-before-sort` (cancelable) fires first. If it isn't cancelled, the rows are reordered,
    `aria-sort` is set, `minnow-sort` fires, and the status is spoken.
  - Both events are `CustomEvent`s that bubble and are composed, with
    `{ column, header, direction }`.
  - A cancelled sort changes nothing. The page then calls `sort()`, which also reorders (the
    sort is stable, so rows already in order stay put) and sets the headers, without events.
- **Comparison (E):**
  - A cell's value is its `data-sort-value`, else its trimmed text.
  - Text uses `Intl.Collator` in the table's `lang` (the nearest `[lang]`), with `numeric: true`
    and base sensitivity. "item 9" sorts before "Item 10", and "Émile" falls among the E's. Under
    `lang="sv"`, Å and Ä come after Z.
  - `data-sort="number"` removes spaces (including no-break spaces), commas, underscores, and
    apostrophes, then uses `Number()`. Anything else counts as empty.
  - Empty values go last in both directions. The sort is stable.
  - Header and footer rows never move, and each `<tbody>` sorts on its own.
  - A `<tbody>` with a `rowspan` cell is skipped, with one warning.
- **Focus (M, measured):**
  - `moveBefore()` exists in Chromium and Firefox and keeps focus inside a moved row.
  - WebKit has no `moveBefore()`, and `append()` drops focus to the body in all three engines.
  - Rows move with `moveBefore()` where it exists. Otherwise, focus lost from a moved row is put
    back on the same element (`preventScroll`). Tested in all three engines.
  - The sort buttons never move, so focus stays on the one pressed.
- **Status (F):** after a user sort, `sortFormatter(headerText, direction)` ("Sorted by Score,
  ascending") is set in the `role="status"` region, a frame after clearing it (Copy Button's
  rule). `sort()` and `clearSort()` say nothing.
- **Keyboard:** APG's table has no keys. The sort buttons are native buttons: Tab reaches them in
  DOM order, as native buttons in the same engine (Safari's defaults leave buttons out, CLAUDE.md
  section 5), and Enter and Space sort.
- **Tests:** 24 (12 new) pass in Chromium, Firefox, and WebKit. Window Splitter passes alongside
  (88 in all).

## Stage 6 results (2026-11-30)

- **Two sheets** (`table.styles.ts`):
  - **The shadow root's.** The host maps every component token (with its semantic fallback) to
    a private `--_mt-*` property that the author's light-DOM cells inherit. `compact` swaps the
    padding fallbacks. It also styles the scroll container (corners, a keyboard focus ring
    while it is a stop, and the `sticky-header` height cap from the new `--minnow-size-table`,
    24rem) and the visually hidden status.
  - **`cellStyles`, adopted into the table's root (decision B).** It is added once per root (a
    `WeakSet`): the document, or the shadow root that holds the table, appended after that
    root's own adopted sheets. Every selector sits in `:where()`, so it has zero specificity and
    author rules win (tested). It styles:
    - the table (full width, collapsed borders) and the caption (start-aligned, strong);
    - cells (token padding, a bottom border, start alignment);
    - the header row (raised background, strong);
    - `striped` (even body rows tinted);
    - `sticky-header` (sticky header cells);
    - sortable headers: the button fills the cell, at least 24px tall, with the label at the
      start and the icon at the end, a focus ring inset inside the cell, and an underline on
      hover;
    - the icon size, and the unsorted icon in the subtle color as an extra cue on top of its
      different shape (the text color in forced colors).
- **Tokens:** 16 `--minnow-table-*`, all documented (`@cssprop`) and matching the styles exactly
  (checked), plus the new semantic `--minnow-size-table` in `tokens.css`, as decision I said. There
  are no raw values; system colors appear only as token values in the forced-colors block.
- **Contrast** (tested in light and dark): text on the header and on the stripes is at least 4.5:1
  (`surface-raised` behind `text`). Borders are decorative row rules, not a control's edge.
- **Forced colors:** borders CanvasText, the header and stripes Canvas (the row borders carry the
  rows), focus rings Highlight, and the icons `currentColor` with distinct shapes.
- **Right-to-left:** cells align to the right (start), and the sort icon sits at the inline end
  (left). Tested, and seen in the screenshots.
- **Reflow:** the table is 100% wide, and a table wider than its container scrolls inside it
  (WCAG 1.4.10 allows two-dimensional scrolling for data tables). The table's `display` is never
  changed.
- **Screenshots:** the session scratchpad has `table-{chromium,firefox,webkit}-{light,dark,forced,
rtl}.png`. Each shows a striped sortable table sorted by Age with a focused sort button, and a
  wide compact table scrolling in a 300px container. All are as described. The docs server's first
  `load` timed out once; the retry waited for `DOMContentLoaded`.
- **Tests:** 11 styling tests (35 in all), passing in Chromium, Firefox, and WebKit. They cover:
  - the adoption (once per root, including a shadow root);
  - zero specificity;
  - cell tokens;
  - `compact` and `striped`;
  - contrast in both schemes;
  - the sort button's size, layout, and ring;
  - `sticky-header` (the cap, and the header pinned while scrolling);
  - the container's ring;
  - right-to-left;
  - the hidden status;
  - forced colors.

## Stage 7 results (2026-11-30)

- **Tests:** 43 in `table.test.ts`, passing in Chromium, Firefox, and WebKit.
  - The full suite passes: 1906 tests per engine, with Firefox's 2 known drag skips.
  - ESLint is clean. Prettier reports only the two `.impeccable/` files, which were already
    modified and aren't part of this work.
- **Added in this stage (8 tests):**
  - reflection of `striped`, `compact`, and `sticky-header`;
  - axe in 4 more states (styled, sorted with a focused button, right-to-left, scrolled
    sideways);
  - a replaced table being picked up;
  - reconnecting;
  - an author's `aria-sort` on a header without `data-sort` left alone;
  - `sort()` on a column without a sortable header (it orders the rows, with no events);
  - the arrow keys scrolling a focused container, compared with a native focused scroller in the
    same engine;
  - several tables sharing one sheet and sorting independently.
- **Found (measured, new):** in Playwright's WebKit, the arrow keys don't scroll a focused
  scroller at all, even a plain light-DOM `<div tabindex="0">` (Chromium scrolls). The test
  therefore asserts parity with that native baseline, and real Safari's keyboard scrolling of
  the table's container is a Stage 9 check. Recorded for CLAUDE.md section 5's testing row in the
  Stage 10 diff.
- **Roles, states, and properties table → tests:**

| Row              | Test(s)                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Table            | "Table, name, rows, cells: the author's native table stays…"; CDP in Stage 4                                                            |
| Name             | the same; the warnings test; "Scroll container: named by aria-label, else…"                                                             |
| Description      | Not set by the component (decision G); the docs show the caption approach                                                               |
| Rows, cells      | "Table, name, rows, cells…"; the sorting tests (header and footer rows never move)                                                      |
| Spans            | "a tbody with rowspan is left alone, with one warning"                                                                                  |
| Sorted column    | "Sorted column: aria-sort on its th only…"; "…markup is the starting state"; "an aria-sort on a header without data-sort…"              |
| Sort control     | "Sort control: a native button inside each th[data-sort]…"; "…marked sortable later…"; the keyboard tests                               |
| Partial rows     | Not automated (decision L); the docs carry the APG rules                                                                                |
| Scroll container | "Scroll container: a named region and Tab stop only while…"; "…sort buttons inside make it no extra stop"; the ring and arrow-key tests |

- **Keyboard table → tests:**
  - Tab: "Tab: the sort buttons are stops in DOM order…" and "the scroll container shows a focus
    ring when it is a Tab stop".
  - Enter / Space: "Enter and Space on a sort button sort; focus stays on the button".
  - Arrow keys: "the arrow keys scroll a focused scroll container…".
- **Form tests:** not applicable (no form value).

## Stage 8 results (2026-11-30)

- **JSDoc:** every attribute, property, event, slot, part, and token (`@attr`, `@prop`, `@fires`,
  `@slot`, `@csspart`, 16 `@cssprop`s). The manifest lists `minnow-table` with 3 attributes, 2
  events, 2 parts, and 1 slot.
- **`table.docs.md`:**
  - **Usage:** what the component changes in your markup (only `th[data-sort]`, the rows' order,
    and one zero-specificity stylesheet), and when to use it over a plain `<table>` or a grid.
  - **9 runnable examples:**
    - default (row headers and a `colspan`);
    - sortable (text, number, `data-sort-value`, empty cells, the caption explaining the
      buttons);
    - striped and compact;
    - a wide table scrolling;
    - `sticky-header`;
    - sorting your own data (cancel `minnow-before-sort`, render, `sort()`);
    - events and the status;
    - Arabic in right-to-left with a translated `sortFormatter`;
    - themed (tokens, plus plain CSS on the cells).
  - **Reference:** a keyboard table, the API, accessibility notes (including partial tables and
    not changing table display), known limits, and do / don't.
- **Found while checking the docs page:**
  - The "own data" example's script ran before `<minnow-table>` was defined, so `el.table` was
    undefined. It now uses `querySelector('table')`, with a comment. Checked on the page: the
    rows render, then sort by total ascending and descending, with `aria-sort` following.
  - **For the reviewer:** `sort()` (decision K) also reorders the rows with Minnow's comparison,
    as built in Stage 5. A page that sorts its own data differently (another collation, say)
    would see its rows put back in Minnow's order when it calls `sort()` to update the headers.
    The docs say to sort the same way, or to set `data-sort-value` to match. Changing it (for
    example, a way to set the header state without reordering) would change the approved API,
    so it is left for the reviewer.
- **Site:**
  - a Content entry before Window Splitter in `site/src/data/components.mjs` (summary, keys,
    semantics), removed from the planned list;
  - a line-art illustration (a grid with a header row and a sort chevron);
  - the home page now says "Twenty-nine built, four planned".
  - After restarting the docs server, all 9 examples render on `/components/table/`: the sort
    buttons are in place, the wide example's container is a Tab stop, and the salary column
    sorts by `data-sort-value` with the empty cell last. There are no console errors after the
    fix. Errors from loads before the restart stayed in the tab's log; a fresh reload was
    clean.
- **Changeset:** `.changeset/table.md` (minor).
- **Checks:** `npm run docs:build` builds 41 pages, with only the existing warnings.
  `npm run build` succeeds. ESLint and Prettier are clean for these files.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 isn't done, so Stage 10 can't start (CLAUDE.md section
7). This dry run takes the section 8 checklist early, to find gaps before the review.

Checks run:

- `npm test`: every test passes. Chromium and WebKit pass 1906; Firefox passes 1904, with the two
  native drag tests skipped.
- `npm run typecheck`: clean.
- `npm run lint`: clean for Minnow's files. Prettier warns only about the two `.impeccable/`
  design-tool files.
- `npm run build`: succeeds.
- `npm run docs:manifest`: gives the same file twice, and lists the two public events.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Partly      | The APG Table pattern, the Sortable Table and Table examples, and the Grid and Table Properties practice; the gap over native named as CLAUDE.md section 1 requires; decisions A–M. Open for the reviewer: `sort()` also reorders the rows (Stage 8 finding), which a page sorting its own data differently would see as rows put back in Minnow's order. The sort status (F) goes beyond APG's example, as approved |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Native first: the author's `<table>` keeps every role and name. The only ARIA is `aria-sort` on the sorted `<th>` (approved exception, decision C) and the scroll container's `region` and name while it is a stop. Nothing is on the host (tested). Chromium's tree via CDP matches                                                                                                                                 |
| Every APG key is implemented and tested                                             | Met         | APG: no keys. The sort buttons' Enter and Space, Tab order (native parity), and arrow-key scrolling of the container (native parity) are tested with real keys in three engines                                                                                                                                                                                                                                      |
| Focus is visible, never lost, and restored where required                           | Met         | The sort buttons' and the container's rings are tested. Sorting never moves the pressed button. Focus inside a moved row is kept (`moveBefore()`) or put back (WebKit), tested in three engines                                                                                                                                                                                                                      |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 9 axe runs in three engines: sortable, sorted, a scrolling region, a name from `aria-label`, no sortable columns, styled (striped / compact / sticky), sorted with a focused button, right-to-left, scrolled                                                                                                                                                                                                         |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `table-example.html` are ready, and every result cell is empty. It is the only check of the `aria-sort` announcement (CDP can't show it), the status, and real Safari's keyboard scrolling of the container                                                                                                                                                                                    |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 16 `--minnow-table-*` tokens and `--minnow-size-table`, all documented and matching the styles; 2 parts and 2 public classes; forced colors and RTL tested; nothing animates                                                                                                                                                                                                                                         |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not form-associated. Plain HTML is the model (the author's own table); the docs examples run on the docs site, and the plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                                        |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | `custom-elements.json` lists every attribute, event, part, and token. 9 examples cover default, sortable, striped / compact, wide, sticky, own data, events, localized RTL, and themed                                                                                                                                                                                                                               |
| No breaking change without a changelog entry                                        | Met         | A new component; `.changeset/table.md` (minor). Window Splitter moved onto the shared `scroll-region.ts` with no change in behavior (its 64 tests pass unchanged)                                                                                                                                                                                                                                                    |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: the testing row (`aria-sort` not in CDP; WebKit arrow-key scrolling), the scrolling regions row (the shared module, the named region), and a new Table row (section 5)                                                                                                                                                                                               |

**CLAUDE.md changes** (applied 2026-11-30 after approval; diff in the session scratchpad,
`table-claude.diff`):

1. **Section 5, testing row:** CDP doesn't report `aria-sort` (added to the list of attributes to
   assert in the DOM). In Playwright's WebKit the arrow keys don't scroll a focused scroller at
   all, even a plain `<div tabindex="0">`: assert parity with a native scroller, and check Safari
   in Stage 9.
2. **Section 5, scrolling regions row:** the rule now lives in `src/internal/scroll-region.ts`
   (Window Splitter and Table), and Table makes the part a region named by the caption while it
   is a stop.
3. **Section 5, a new Table row:**
   - the parser dropping rows inside custom elements;
   - shadow styles not reaching slotted cells, and the adopted zero-specificity sheet;
   - `aria-sort` on the author's `<th>` (the approved exception);
   - `moveBefore()` in Chromium and Firefox only, and focus restored elsewhere;
   - the cancelable sort for frameworks.

**Also open for the reviewer to accept:**

- the `sort()` reordering question above;
- the global side effect of the adopted stylesheet (decision B, approved, documented);
- the public classes `mn-table-sort` and `mn-table-sort-icon` on injected elements;
- the warnings for a missing table, a missing name, and `rowspan`.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`; `dist/` was rebuilt
   2026-11-30).
2. `table-example.html` in the repository root was generated on 2026-11-30 from the 9 examples in
   `table.docs.md`, in order, and loads the utility stylesheets the examples use. Each example has
   an `<h2>` label under the page's `<h1>`; a "Start here" field at the top and an "End here" field
   at the bottom give Tab fixed points. If the docs examples change, regenerate it the same way. The
   build agent couldn't serve this page (local servers are blocked for it), so open it once and
   check that the tables render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/table-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (sorting changes the rows).

### How to read "Expected"

The tables are the author's native `<table>`s in the page (not in a shadow root), so table reading
should match a plain table: these results confirm that wrapping changes nothing, and record how
the additions are announced. CDP can't show `aria-sort` (measured), so this pass is its only check.
A row passes when these are conveyed:

- the table's name (from its caption) and its size (rows and columns) on entering it;
- column and row headers with each cell, using the screen reader's table commands;
- each sort button's name (the header text) and role;
- after a sort, the status ("Sorted by Name, ascending"), and the sorted state on that column's
  header when it is read again ("sorted ascending", or the screen reader's wording);
- the wide table's scroll area as a named region / group when it is a Tab stop.

Extra or wrong includes:

- the sort icon read (it is hidden);
- "sorted" read on columns that aren't sorted;
- the status read twice, or never;
- the table read as a layout table, or headers missing after a sort;
- focus lost after pressing a sort button;
- a Tab stop on a table that doesn't scroll.

Open questions this pass settles:

- which pairings announce an `aria-sort` change on the focused button's header by themselves;
- whether the shadow status is announced;
- how the scroll area is announced (region, group, or nothing), and whether it appears in the
  landmarks list.

### Scenarios (same for every pairing)

| #   | Element (example)                                                 | Must convey                                                                                                                                      |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | "default": reading mode into the table                            | "Opening hours", table, 4 rows, 3 columns                                                                                                        |
| S2  | "default": table navigation to the "Saturday" row, "Opens" column | "Saturday", "Opens", "10:00" (row and column headers with the cell)                                                                              |
| S3  | "default": the "Sunday" row                                       | "Sunday", "Closed", spanning 2 columns (if the screen reader reports spans)                                                                      |
| S4  | "sortable": reading mode to the caption                           | "Team, column headers with buttons are sortable" (the hidden text is read)                                                                       |
| S5  | "sortable": Tab to "Name"; Enter                                  | "Name", button (not sorted); after Enter: "Sorted by Name, ascending"; focus stays on the button                                                 |
| S6  | "sortable": table navigation along the header row                 | "Name" header announced as sorted ascending; "Role", "Age", "Salary" not announced as sorted                                                     |
| S7  | "sortable": Tab to "Salary"; Enter; Enter                         | "Sorted by Salary, ascending" (rows: Grace, Ada, Katherine, Alan); then "…descending" (Katherine, Ada, Grace, Alan: the empty salary stays last) |
| S8  | "striped-compact": read the table                                 | "Release history", 5 rows, 3 columns; nothing about stripes                                                                                      |
| S9  | "wide": Tab from the previous example's last button               | The scroll area: "Monthly visitors", region (or group / scroll area; record), focusable; arrow keys scroll it (watch the screen)                 |
| S10 | "sticky": read the table; scroll it                               | "Elements", 17 rows, 3 columns; the header row stays visible while scrolling (on screen)                                                         |
| S11 | "own-data": Tab to "Total"; Enter                                 | "Sorted by Total, ascending"; rows Lin, Mona, Ade                                                                                                |
| S12 | "events": Tab to "City"; Enter                                    | "Sorted by City, ascending"; the paragraph below changes (on screen, not announced)                                                              |
| S13 | "localized": Tab to "المدينة"; Enter                              | Arabic header name, button; the Arabic status "مرتبة حسب المدينة، تصاعديًا" (Arabic voice if installed)                                          |
| S14 | Landmarks list (NVDA `NVDA+F7`, VoiceOver rotor)                  | "Monthly visitors" listed as a region only if the scroll area is a stop; no other table areas listed                                             |
| S15 | Tab from "Start here" to "End here"                               | Each sort button in order, the wide example's scroll area; nothing in tables that don't scroll                                                   |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. In browse mode, `T` moves to the next table and `Control+Alt+Arrow` keys move between cells. Steps start where the previous row ended unless they say otherwise.

| #   | Steps                                                                          | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; browse mode: `T` to the first table                        |                     |        |
| S2  | `Control+Alt+Down` / `Control+Alt+Right` to the "Saturday" row, "Opens" column |                     |        |
| S3  | `Control+Alt+Down` to the "Sunday" row; `Control+Alt+Right`                    |                     |        |
| S4  | `T` to "Team"; `Up Arrow` to the caption                                       |                     |        |
| S5  | `Tab` to "Name"; `Enter`                                                       |                     |        |
| S6  | Browse mode: `Control+Alt+Right` along the header row                          |                     |        |
| S7  | `Tab` to "Salary"; `Enter`; `Enter`                                            |                     |        |
| S8  | `T` to "Release history"; read it                                              |                     |        |
| S9  | `Tab` until the "Monthly visitors" scroll area; `Right Arrow` twice            |                     |        |
| S10 | `T` to "Elements"; `Tab` into it and scroll                                    |                     |        |
| S11 | `Tab` to "Total" in "Orders"; `Enter`                                          |                     |        |
| S12 | `Tab` to "City" in "Cities"; `Enter`                                           |                     |        |
| S13 | `Tab` to the Arabic table's first button; `Enter`                              |                     |        |
| S14 | `NVDA+F7`, Landmarks                                                           |                     |        |
| S15 | Reload; click "Start here"; `Tab` repeatedly to the end                        |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`; `VO+Command+T` moves to the next table, and `VO+Arrow` keys move between cells inside it. Turn on Safari's "Press Tab to highlight each item on a webpage" (CLAUDE.md section 5, Button row), or the sort buttons aren't Tab stops; record whether the wide table's scroll area is a stop either way.

| #   | Steps                                                               | Actual announcement | Result |
| --- | ------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `VO+Command+T` to the first table               |                     |        |
| S2  | `VO+Arrow` keys to the "Saturday" row, "Opens" column               |                     |        |
| S3  | `VO+Down Arrow` to the "Sunday" row; `VO+Right Arrow`               |                     |        |
| S4  | `VO+Command+T` to "Team"; `Up Arrow` to the caption                 |                     |        |
| S5  | `Tab` to "Name"; `Return`                                           |                     |        |
| S6  | `VO+Right Arrow` along the header row                               |                     |        |
| S7  | `Tab` to "Salary"; `Return`; `Return`                               |                     |        |
| S8  | `VO+Command+T` to "Release history"; read it                        |                     |        |
| S9  | `Tab` until the "Monthly visitors" scroll area; `Right Arrow` twice |                     |        |
| S10 | `VO+Command+T` to "Elements"; `Tab` into it and scroll              |                     |        |
| S11 | `Tab` to "Total" in "Orders"; `Return`                              |                     |        |
| S12 | `Tab` to "City" in "Cities"; `Return`                               |                     |        |
| S13 | `Tab` to the Arabic table's first button; `Return`                  |                     |        |
| S14 | `VO+U`, Landmarks                                                   |                     |        |
| S15 | Reload; click "Start here"; `Tab` repeatedly to the end             |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate; three-finger swipes scroll. Record whether the sort status is spoken and whether the sorted state is read on the header. S15 is "n/a".

| #   | Steps                                                             | Actual announcement | Result |
| --- | ----------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Opening hours" table                                |                     |        |
| S2  | Swipe through the "Saturday" row                                  |                     |        |
| S3  | Swipe to the "Sunday" row's cells                                 |                     |        |
| S4  | Swipe to the "Team" caption                                       |                     |        |
| S5  | Swipe to "Name"; double-tap                                       |                     |        |
| S6  | Swipe along the header row                                        |                     |        |
| S7  | Swipe to "Salary"; double-tap; double-tap                         |                     |        |
| S8  | Swipe through "Release history"                                   |                     |        |
| S9  | Swipe to the "Monthly visitors" area; three-finger swipe sideways |                     |        |
| S10 | Swipe into "Elements"; three-finger swipe up                      |                     |        |
| S11 | Double-tap "Total" in "Orders"                                    |                     |        |
| S12 | Double-tap "City" in "Cities"                                     |                     |        |
| S13 | Double-tap the Arabic table's first header                        |                     |        |
| S14 | Rotor: Landmarks                                                  |                     |        |
| S15 | n/a on touch (record "n/a")                                       |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                              | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Caption, header row tinted, row borders, row headers bold; striped and compact; light and dark themes                                                     |        |      |         |                |              |
| Sorting            | Click each sortable header: ascending, then descending; numbers by value ("$98k" by its sort value); empty cells last; Release versions in number order   |        |      |         |                |              |
| Icons              | Unsorted: two chevrons; ascending: up arrow; descending: down arrow; only one column shows an arrow                                                       |        |      |         |                |              |
| Keyboard           | Enter and Space on a sort button sort; focus stays on it; the focus ring is visible inside the header cell                                                |        |      |         |                |              |
| Wide table         | "wide": Tab reaches the scroll area (Safari too, with its default settings); arrow keys scroll it; a focus ring shows; a table that fits has no such stop |        |      |         |                |              |
| Sticky header      | "sticky": the table scrolls inside a box and the header row stays at the top                                                                              |        |      |         |                |              |
| Own data           | "own-data": sorting goes through the page's code (rows from the script), and the header arrow follows                                                     |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Borders and the header visible; icons visible; focus ring visible. Others: "n/a"             |        |      |         |                |              |
| RTL                | "localized": columns from the right, the icon at the header's left end, sorting in Arabic order                                                           |        |      |         |                |              |
| Touch              | iOS: tapping a header sorts; the wide table scrolls sideways with a finger. Others: "n/a"                                                                 |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: tables scroll sideways inside their area, the page itself doesn't scroll sideways           |        |      |         |                |              |

Defects and workarounds: <list, or "none">
