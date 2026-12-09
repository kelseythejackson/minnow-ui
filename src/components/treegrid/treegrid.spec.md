# `minnow-treegrid` specification

**Status:** Stage 8 done 2026-12-01 (documentation); Stage 9 plan and test page written 2026-12-01, manual pass pending (human tester); Stage 10 dry run done 2026-12-01, CLAUDE.md diff applied
**Approval:** Kelsey Jackson, 2026-12-01, in chat: "Approve as drafted" (decisions A–N, each the
recommended option, including D's `tabindex` written on author elements in cells and B's row
semantics on a shadow element).
**Requested:** 2026-12-01 ("build the treegrid"). Backlog row 33, the last: "Treeview plus grid
navigation". It builds on Treeview (the tree model, the open contract for branches) and, softly,
on Table (table semantics, the scroll container). Element names are proposed in Stage 2.

Items marked **verify** were not confirmed for this draft. Items marked **measured** were tested
on 2026-12-01 with Playwright, in Chromium through CDP, on four models of a small treegrid (two
columns; a parent row "Fruits" with two children, then a root end row):

- **Model N:** the author's native `<table role="treegrid">`, slotted into a custom element, with
  `role="row"`, `aria-level`, `aria-expanded`, and `tabindex` written on each `<tr>`, and
  `role="gridcell"` on each `<td>` (APG's example markup).
- **Model F:** flat custom elements: a treegrid host, then one row host per row, each with its
  level declared. Roles and states on the hosts through `ElementInternals`.
- **Model S:** nested custom elements, as Treeview: a row element holds its cells and its child
  rows. The row host has no role. Its shadow root has a `<div role="row">` around a slot of the
  cells, then a plain `<div>` around a slot of the child rows (manual slot assignment).
- **Model P:** `<tr><td>` written directly inside a custom element (the parser check).

Internals roles `row`, `gridcell`, and `columnheader`, with `ariaLevel` and `ariaExpanded`, were
also checked to set and read back in Firefox and WebKit. Script: the session scratchpad
(`treegrid-probe.mjs`).

## APG pattern link

- Pattern: [Treegrid](https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/) (read 2026-12-01).
  - A hierarchical data grid of tabular information that is editable or interactive. Any row can
    have child rows, shown or hidden by expanding and collapsing it.
  - **Both rows and cells are focusable.** Every row and cell holds a focusable element or is
    focusable itself, editable or not. The exception is a column header with no function (no
    sort or filter). The reason given: screen readers usually use application mode in a grid,
    where content that isn't focusable, or doesn't label a row or column, may be missed.
  - Some implementations don't focus rows. Entering the grid may focus the first row or the
    first cell; that is the author's choice.
  - Single selection: the focused item is the selected item. Multiple selection: selection is
    independent of focus, and the design must tell selected and focused apart.
  - Arrow keys that move between cells aren't available inside a cell (a combobox, a text
    caret). The pattern points to the Grid pattern's "Editing and Navigating Inside a Cell".
  - The pattern says nothing about wrapping. Every key stops at an edge.
- Example: [E-mail inbox](https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/examples/treegrid-1/)
  (read 2026-12-01, last updated 12 August 2025):
  - `<table role="treegrid" aria-label="Inbox">`. `role="row"` on every `<tr>` and
    `role="gridcell"` on every `<td>`; the page notes neither is implicit in a treegrid.
  - `aria-level`, `aria-posinset`, and `aria-setsize` on every row. `aria-expanded` on parent
    rows, or, in cell-only mode, on each row's first cell.
  - Roving tabindex over rows and cells. The first row is the Tab stop on load.
  - Three focus models, picked by URL: rows first (cells reachable), cells first (rows
    reachable), cells only. **No row-only model:** a treegrid whose cells can't be focused
    should be a tree view.
  - A cell holding a single widget isn't focusable; the widget takes focus. Cells hold
    `mailto:` links.
  - Tab moves to the next widget in the current row, then out of the grid. Shift + Tab moves back
    from a cell, or out from a row.
  - Left Arrow on a closed row moves to its parent row (the pattern itself says it does nothing).
  - Its keyboard table has no Page Up / Page Down and no selection keys.
  - "Read this first": not for production, with support gaps in browsers and assistive
    technology, above all on touch devices.

## What exists (measured, and in Minnow)

- **No native element is a treegrid.** A `<table>` can't show or hide child rows or say a row's
  level, and has no keyboard model. So no CLAUDE.md section 1 exception is needed: this fills a
  gap no native element covers.
- **The parser (measured):** in Model P the `<tr>` and `<td>` were dropped and only their text
  kept, as Table found. An author's native table must therefore be a whole `<table>`.
- **All three remaining models give a well-formed treegrid in Chromium (measured):**
  - **Model N:** `treegrid` with a `rowgroup` holding the header row (two `columnheader`s), then
    four `row`s, focusable, at `level=1` / `2` / `2` / `1`, with `expanded=true` on "Fruits".
    Each row's cells are `gridcell`s.
  - **Model F:** the same rows and levels, and the header row as a plain `row` with two
    `columnheader`s.
  - **Model S:** the same flat list of rows at the right levels. The row hosts and the child
    rows' `<div>` are generic, so Chromium prunes them: the child rows are reported as
    siblings of their parent row, as ARIA requires (a row can't contain a row).
  - Row names come from their cells. With inline custom elements they ran together ("Fruits2");
    block or table-cell display gives the spaces ("Fruits 2", as Model N). That's styling, but
    a row's name is what a screen reader reads on row focus.
- **Not measured:** whether each engine relates a custom-element cell to its column header for
  the announcement when moving between columns (ARIA's grid algorithm should; **verify** in
  Stage 9); and how Firefox and WebKit build the tree for Models F and S (**verify**).
- **In Minnow already:**
  - Treeview: the tree model, with nested items, manual slot assignment, declared level /
    position / set size (`treeItemState`), and the visible-items walk;
  - the open contract (`open-contract.ts`), per branch;
  - `roving-tabindex.ts` and `deepActiveElement`;
  - Table: a native table's semantics, `scroll-region.ts` for the scroll container, and
    `aria-sort` on headers;
  - Listbox's and Treeview's selection models;
  - Toolbar's `toolbarItem` contract: which keys a nested Minnow control keeps, and how it is a
    Tab stop.

## Roles, states, and properties

| Item            | Value(s)                                                                                                     | APG requirement                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Treegrid        | role `treegrid`                                                                                              | Required                                                              |
| Name            | `aria-labelledby` a visible label, else `aria-label`                                                         | Required                                                              |
| Description     | `aria-describedby` a caption or description                                                                  | When there is one                                                     |
| Row             | role `row`, owned by the treegrid or a `rowgroup`                                                            | Required                                                              |
| Cells           | `gridcell`; `columnheader` for column titles; `rowheader` for a row's title                                  | Required                                                              |
| Expanded        | `aria-expanded` `true` / `false` on parent rows (or the first cell, in cell-only focus); never on other rows | Required                                                              |
| Level, position | `aria-level`, `aria-posinset`, `aria-setsize` on every row                                                   | The example declares them; ARIA 1.2 allows posinset / setsize on rows |
| Selection       | `aria-selected`: single, `true` on the selected row or cell only; multiple, `true` / `false` on every one    | When rows or cells are selectable                                     |
| Multiple        | `aria-multiselectable="true"` on the treegrid                                                                | For multiple selection                                                |
| Sort            | `aria-sort` on the sorted column's header                                                                    | When sorting is offered                                               |
| Read-only       | `aria-readonly="true"` on cells whose editing is disabled (or the treegrid, for all)                         | Only for treegrids that edit                                          |
| Counts, indexes | `aria-rowcount` / `aria-colcount`, `aria-rowindex` / `aria-colindex`                                         | When rows or columns are hidden or not in the DOM (lazy loading)      |
| Spans           | HTML `rowspan` / `colspan` on a native table; `aria-rowspan` / `aria-colspan` otherwise                      | When cells span                                                       |

## Keyboard

"Row" means focus is on a row; "cell" means on a cell (or the single widget in it). Nothing wraps.

| Key                  | Action                                                                                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab                  | Into the grid, on the Tab stop (the first row on load). Inside: the next focusable element in the focused row; from the last, out of the grid. Shift + Tab: back, then out |
| Enter                | Cell-only focus, on the cell with `aria-expanded`: opens or closes the row. Otherwise the default action of the row or cell (the example: open a message, follow a link)   |
| Right Arrow          | Row: closed, opens it; open or a leaf, to its first cell. Cell: one cell right; nothing at the last                                                                        |
| Left Arrow           | Row: open, closes it; closed or a leaf, nothing (the example: to the parent row). Cell: one cell left; first cell, to the row (when rows take focus), else nothing         |
| Down / Up Arrow      | Row: the next / previous visible row. Cell: the cell below / above in the same column. Nothing at the edge                                                                 |
| Page Down / Page Up  | Row or cell: an author-set number of rows down / up, scrolling so the last visible row becomes one of the first (or the reverse). Nothing at the edge                      |
| Home / End           | Row: the first / last row. Cell: the first / last cell in the row                                                                                                          |
| Control + Home / End | Row: the first / last row. Cell: the same column's cell in the first / last row                                                                                            |
| Selection (optional) | Control + Space: row, all cells; cell, its column. Shift + Space: the row. Control + A: all. Shift + arrows: extend by a cell, or (Down / Up on a row) by a row            |

## Focus rules

- One Tab stop: roving tabindex over rows and cells. The example starts on the first row; the
  pattern allows the first cell.
- A cell holding a single widget isn't focusable itself; focus goes to the widget. A cell with
  several widgets, or one that uses the arrow keys (a text field, a select), needs the Grid
  pattern's inside-a-cell mode: Enter or F2 moves into the cell, Escape back out.
- Tab moves through the focused row's widgets, then leaves the grid (the example).
- Closing a row while focus is in one of its descendant rows moves focus to that row (CLAUDE.md
  3.5, the open contract).
- Moving Down / Up from a cell keeps the column; moving to a row with fewer cells (spans) is
  **verify** (the pattern doesn't say).
- A removed focused row gives focus to the next visible row, else the previous, else its parent
  (Treeview's rule).

## Flagged risks

| Source (section 5 row or "new")               | Difficulty                                                                                                                                                                                                                                                                                                                       | Mitigation (Stage 2 decides)                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| new: markup model                             | Three working models (measured), each with a cost. N: Minnow writes `role`, `aria-*`, and `tabindex` on every author `<tr>` and `<td>` (Table's decision C allowed only `th[data-sort]`). F: the hierarchy is a flat list with declared levels. S: nested rows, as Treeview, but columns must line up across nested shadow roots | Stage 2 picks one. N keeps native table layout, spans, and framework-rendered rows; F matches ARIA's flat rows and flat data; S matches Treeview's authoring and hides a closed branch with one element. S and F lay out columns with CSS grid and `subgrid` through `display: contents` hosts (**verify** in all three engines)               |
| Table                                         | The parser drops rows written inside a custom element (measured again); shadow styles can't reach a slotted table's cells                                                                                                                                                                                                        | For N, Table's approach: wrap a whole native `<table>` and adopt one zero-specificity stylesheet into its root. For F and S, no table elements, so no parser issue                                                                                                                                                                             |
| Tree view                                     | A row's name from content would include its child rows if they sat inside it; level computed through shadow trees is measured only in Chromium                                                                                                                                                                                   | S keeps child rows outside the shadow `row` (measured: flat rows, own names). Declare `ariaLevel` / `ariaPosInSet` / `ariaSetSize` on every row, as Treeview (CDP reports level only; assert the rest, confirm in Stage 9)                                                                                                                     |
| new: two focus targets                        | Rows and cells both take focus, in one of three models (rows first, cells first, cells only); the arrow keys mean different things on each                                                                                                                                                                                       | One model or an attribute; Stage 2. Roving over rows and cells together, one Tab stop. In S, the focusable row is the shadow `<div role="row">` (CLAUDE.md 3.3, composite branch), or the host with role `row` and the child rows moved out (F)                                                                                                |
| new: widgets in cells                         | A cell with one widget gives focus to the widget; Tab walks the focused row's widgets, so widgets in other rows must leave the Tab order and come back as focus moves; controls inside cells use the arrow keys (Toolbar's finding)                                                                                              | Reuse the `toolbarItem` contract (`keeps()`, `stops()`, `setStop()`) for Minnow controls in cells, with native controls keeping their own keys; widgets outside the focused row get `tabindex="-1"` (author markup written to, or limited to Minnow controls); the Grid inside-a-cell mode (Enter / F2, Escape) for cells with several widgets |
| All (roving over shadow hosts)                | A host with `tabindex="-1"` removes its whole shadow tree from the Tab order; hosts that don't delegate focus are focused themselves                                                                                                                                                                                             | Rove each target's own focusable element: the row element (host or shadow), the cell host, or the widget; as Toolbar does                                                                                                                                                                                                                      |
| Open-state components                         | Each parent row is an open/close state with the contract's cancelable events, reflection, and focus moved out of a closing branch                                                                                                                                                                                                | `OpenContractMixin` on the row, as `minnow-tree-item`; events bubble to one listener on the grid                                                                                                                                                                                                                                               |
| new: hidden descendants                       | A closed row's descendants must leave the accessibility tree, the Tab order, and every key (Down, Page Down, Control + End count visible rows only)                                                                                                                                                                              | S: the child rows' container is `hidden`. F and N: hide each descendant row; the visible-rows walk from Treeview                                                                                                                                                                                                                               |
| new: Page Up / Page Down                      | "An author-set number of rows", and scrolling so the edge row moves to the other edge                                                                                                                                                                                                                                            | Listbox's `pageIndex()` (the rows that fit in the scroll container), or a fixed count; Stage 2                                                                                                                                                                                                                                                 |
| new: selection                                | None, single, or multiple, of rows or of cells; APG's selection keys are many and optional                                                                                                                                                                                                                                       | Rows only (Treeview's `selection` none / single / multiple, `aria-selected` on rows), cell and column selection out of scope; or none at first; Stage 2                                                                                                                                                                                        |
| new: sorting, lazy rows, counts               | Sorting a hierarchy sorts within each parent; lazily loaded children (Treeview's `branch` and `busy`); `aria-rowcount` when rows aren't in the DOM                                                                                                                                                                               | Treeview's `branch` / `busy` for lazy children; sorting and virtualization out of scope (as Table's virtualization), or Table's `data-sort` model per level; Stage 2                                                                                                                                                                           |
| All (testing)                                 | CDP doesn't report `aria-posinset` / `aria-setsize` (Feed) or `aria-sort` (Table); `ariaSnapshot` doesn't see internals roles; Playwright's WebKit doesn't arrow-scroll a focused scroller                                                                                                                                       | Assert internals values and DOM attributes; CDP for name, role, level, expanded, selected; Stage 9 for column-header announcements and the rest                                                                                                                                                                                                |
| Forced colors (Tree view's backplate finding) | A selected row or cell drawn Highlight / HighlightText loses its text behind Chromium's backplate; focus on a row and on a cell must look different                                                                                                                                                                              | `forced-color-adjust: none` on Highlight rows, as Treeview; a row focus ring around the whole row and a cell ring inside the cell                                                                                                                                                                                                              |
| new: screen reader support                    | The example warns of gaps; screen readers vary in reading treegrid rows, levels, and column headers, and in application mode                                                                                                                                                                                                     | A full Stage 9 matrix, with the docs recommending Treeview or Table when the data allows (APG: a treegrid whose cells aren't focusable should be a tree view)                                                                                                                                                                                  |
| Scrolling regions                             | Wide or tall grids scroll; a scroll container with nothing focusable must be a stop in Safari                                                                                                                                                                                                                                    | A treegrid always holds focusable rows or cells, so its container needs no stop of its own; scroll the focused row or cell into view (Listbox's `scrollOptionIntoView`)                                                                                                                                                                        |
| Naming (CLAUDE.md section 2)                  | Sub-elements follow `minnow-<parent>-<child>`                                                                                                                                                                                                                                                                                    | `minnow-treegrid`, with `minnow-treegrid-row` and `minnow-treegrid-cell` in Models F and S; no exception needed                                                                                                                                                                                                                                |

## Semantics placement (Stage 2 decides)

- No native element is a treegrid. CLAUDE.md 3.3 gives:
  - **Model N:** the native table keeps its structure; Minnow adds the treegrid roles and states
    to the author's elements (a section 3.3 deviation like Table's decision C, needing approval).
  - **Model F:** host roles through `ElementInternals` (second branch): `treegrid`, `row` with
    `ariaLevel` / `ariaExpanded` / `ariaSelected`, `gridcell` / `columnheader` / `rowheader`.
  - **Model S:** the composite branch for rows: the `row` role and its states on a shadow
    element, because the host must hold child rows that can't sit inside a row. Cells as host
    roles.
- Nothing as `role` / `aria-*` attributes on any Minnow host.

## Questions for Stage 2

- A. Markup model: N, F, or S.
- B. Focus model: rows first, cells first, cells only, or an attribute.
- C. Widgets in cells: single widget only, or the inside-a-cell mode as well.
- D. Selection: none, rows (single / multiple), or cells.
- E. Page Up / Page Down step.
- F. Left Arrow on a closed or leaf row: nothing (the pattern) or to the parent (the example).
- G. Sorting, lazy children, and virtualization: in or out.
- H. Element names, parts, and tokens.

## Stage 2 measurement (2026-12-01)

Model S's layout and focus were **measured** in Chromium, Firefox, and WebKit (script:
`treegrid-layout.mjs` in the session scratchpad):

- **Columns line up.** A header row and three levels of nested rows, three columns, with cell
  text of very different lengths. The treegrid's `[part=base]` is a grid, and each row's host,
  shadow wrapper, and child container are `display: contents`. Each shadow `<div role="row">`
  spans every column with `grid-template-columns: subgrid`. Every row's cells started at the same
  three positions (0, 599, 943) in all three engines.
- **Focus.** Focusing the shadow row made the row's host the document's active element (as
  retargeting should), and cell hosts with `tabindex` took focus, in all three engines.
- **Chromium's tree** was unchanged from Stage 1: a flat list of rows at levels 1 / 2 / 3 / 1,
  `expanded` on the parents, `columnheader`s in the header row. The `display: contents` hosts
  don't disturb it.

## Reviewer decisions

Approved as drafted on 2026-12-01: each decision below is the recommended option (bold).

- **A. Markup model.** **Model S: `<minnow-treegrid>` holding `<minnow-treegrid-row>`s, each
  holding its `<minnow-treegrid-cell>`s and then its child rows**, mirroring Treeview's nested
  items. Closing a branch hides one element. Levels, positions, and set sizes come from nesting,
  and the columns line up through `subgrid` (measured).
  - Cost: no cell spans (`colspan` / `rowspan`). Rows are written as elements, not from a native
    `<table>`.
  - Alternatives: Model N, the author's native table with Minnow writing roles, states, and
    `tabindex` on every `<tr>` and `<td>` (spans work, but it rewrites far more author markup than
    Table's decision C); Model F, flat rows with a `level` attribute on each.
- **B. Row semantics in the shadow root.** **The row's host has no role. Its shadow root holds
  `<div part="row" role="row">` around the cells' slot, with `aria-level`, `aria-posinset`,
  `aria-setsize`, `aria-expanded`, `aria-selected`, `aria-disabled`, and `aria-busy` as attributes
  on that shadow element, and the child rows in a sibling container (`hidden` while closed).**
  - This is CLAUDE.md 3.3's composite branch (ARIA on shadow elements, never on the host), for a
    new reason: a row can't contain rows, and the host must hold its child rows. Section 3.3
    gains that reason in Stage 10.
  - Cells are host roles through `ElementInternals` (second branch).
- **C. Focus model.** **Rows first, as APG's example by default: the first row is the Tab stop
  on load (the first selected row, when there is one). Right Arrow from an open parent or a leaf
  row moves into its first cell; Left Arrow from the first cell returns to the row.**
  - Alternatives: cells first, or cells only (which moves `aria-expanded` to the first cell), as
    a `focus` attribute. Not now; they can be added without breaking anything.
- **D. Widgets in cells.**
  - **A cell holding exactly one focusable element (a link, a button, or a Minnow Button, Copy
    Button, Link, Checkbox, or Switch) isn't focusable itself; the arrows move focus to the
    widget (APG).** A cell with none or several is focused itself.
  - **Tab walks the focused row's widgets, then leaves the grid (APG).** For that, Minnow sets
    `tabindex="-1"` on focusable elements in other rows and puts back the author's value when
    their row is focused. Minnow controls use the `toolbarItem` contract's `setStop()` instead.
    Writing `tabindex` on author elements is a deviation, like Table's decision C, and needs
    your approval.
  - **Out of scope:** widgets that use arrow keys or typing (Input, Spinbutton, Select,
    Combobox, Slider, Menu Button, native fields), which need the Grid pattern's inside-a-cell
    mode (Enter / F2 in, Escape out). The docs say so.
  - Alternative: never put widgets in the Tab order (Tab always leaves the grid, as the Grid
    pattern), with no author markup written.
- **E. Branches.** **Each row has the open contract, as `minnow-tree-item`: `open` reflected;
  `show()`, `hide()`, `toggle()`; cancelable `minnow-before-open` / `minnow-before-close`, then
  `minnow-open` / `minnow-close`, from the row and bubbling.** Right and Left on a row open and
  close it; a click on the chevron toggles. Focus inside a closing branch moves to its row.
  `branch` and `busy` for lazy children, as Treeview's decision I.
- **F. Left Arrow on a closed parent or a leaf row.** **Moves to the parent row (the example,
  and Treeview), not "nothing" (the pattern's text).** Listed as a deviation.
- **G. Selection.** **Rows only: `selection="none"` (the default), `"single"`, or `"multiple"`,
  with Treeview's model and keys on rows.** Selection doesn't follow focus (Treeview; APG's
  pattern says single selection follows focus, so this is a deviation, listed). On a cell
  without a widget, Space and Shift + Space act on its row. Cell and column selection
  (Control + Space, Shift + Left / Right) are out of scope.
- **H. Default action and events.**
  - **Enter on a row:** a parent toggles; a leaf is selected (when selectable) and fires
    **`minnow-activate`** (`{ row, cell: null }`).
  - **Enter on a cell without a widget:** the same as its row, with `cell` set. A widget keeps
    its own Enter.
  - **A click on a cell** focuses it (or its widget) and selects its row when selectable
    (Shift + click a range, Command / Control + click toggles, in multiple). The chevron's click
    toggles the branch. A click doesn't activate: in a grid that would make every click on a row
    an action. Pages put a link or a button in a cell for that.
  - **`minnow-select`** (`{ row }`) on user selection changes. Its own detail type, as Tree.
- **I. Page Up / Page Down.** **Listbox's `pageIndex()`: as many visible rows as fit in the
  scroll container, keeping the column when on a cell.**
- **J. Header row and row headers.** **`header` on the first row makes its cells
  `columnheader`s. It's not focusable and the keys skip it (APG: header cells with no function
  needn't be focusable). `row-header` on a cell makes it a `rowheader`.** No sorting, so no
  focusable headers.
- **K. Columns and sizing.** **Every row has the same number of cells. The grid's columns come
  from `--minnow-treegrid-columns` (default: one `auto` column per cell, counted from the first
  row). The base part scrolls when `--minnow-treegrid-max-block-size` is set, and the focused row
  or cell is scrolled into view.** It always holds focusable rows, so it needs no scroll stop of
  its own (CLAUDE.md 5, scrolling regions).
- **L. Indentation and look.** **The first cell of each row draws the indent
  (`--minnow-treegrid-indent` × (level − 1)) and the chevron, or a spacer on leaves, in its own
  shadow root, set by the row through a package-internal hook.** Rows get a bottom border, a
  hover tint, and Treeview's selected background and inline-start bar. A focused row gets an
  outline around the whole row, and a focused cell a ring inside the cell, so the two look
  different. Forced colors: Highlight rows opt out of adjustment (Treeview's finding).
- **M. Name.** **`label` or `labelledby`, as Tree.** A `<caption>`-like description is out.
- **N. Out of scope.** **Sorting (a follow-up; per level, from Table's `data-sort` model), cell
  spans, editing (`aria-readonly`), virtualization and `aria-rowcount`, cell and column
  selection, type-ahead and `*` (not in the treegrid pattern), the cells-first and cells-only
  focus models (C), and the inside-a-cell mode (D).**

### Deviations from APG

| APG says                                              | Minnow does                                   | Why                                                                    |
| ----------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------- |
| Left Arrow on a closed or leaf row: nothing (pattern) | Moves to the parent row                       | APG's own example does, and Treeview does; a quick way back up         |
| Single selection: the focused item is selected        | Selection doesn't follow focus                | Treeview's rule; following focus is optional and APG warns it can hurt |
| Every key in the pattern                              | Selection keys for cells and columns left out | Rows only (G); the pattern lists them as "commonly used", not required |
| Three focus models                                    | Rows first only                               | The example's default; the others can be added later (C)               |

## API (approved 2026-12-01)

```html
<minnow-treegrid label="Inbox" selection="single">
  <minnow-treegrid-row header>
    <minnow-treegrid-cell>Subject</minnow-treegrid-cell>
    <minnow-treegrid-cell>From</minnow-treegrid-cell>
  </minnow-treegrid-row>
  <minnow-treegrid-row open>
    <minnow-treegrid-cell row-header>Treegrids are awesome</minnow-treegrid-cell>
    <minnow-treegrid-cell><a href="mailto:ana@example.com">Ana</a></minnow-treegrid-cell>
    <minnow-treegrid-row>
      <minnow-treegrid-cell row-header>Re: Treegrids are awesome</minnow-treegrid-cell>
      <minnow-treegrid-cell><a href="mailto:ben@example.com">Ben</a></minnow-treegrid-cell>
    </minnow-treegrid-row>
  </minnow-treegrid-row>
  <minnow-treegrid-row branch>
    <minnow-treegrid-cell row-header>Older thread</minnow-treegrid-cell>
    <minnow-treegrid-cell>Cy</minnow-treegrid-cell>
  </minnow-treegrid-row>
</minnow-treegrid>
```

### `<minnow-treegrid>` properties and attributes

| Property       | Attribute    | Type                               | Default  | Reflects | Description                                                     |
| -------------- | ------------ | ---------------------------------- | -------- | -------- | --------------------------------------------------------------- |
| `label`        | `label`      | `string`                           | none     | No       | Invisible name, when there is no visible heading (M)            |
| `labelledby`   | `labelledby` | `string`                           | none     | No       | The ID of a visible heading in the same tree; wins over `label` |
| `selection`    | `selection`  | `'none' \| 'single' \| 'multiple'` | `'none'` | Yes      | G                                                               |
| `rows`         | none         | `MinnowTreegridRow[]`              | n/a      | n/a      | Read-only: every body row, in tree order (not the header row)   |
| `visibleRows`  | none         | `MinnowTreegridRow[]`              | n/a      | n/a      | Read-only: the rows not inside a closed branch                  |
| `selectedRows` | none         | `MinnowTreegridRow[]`              | n/a      | n/a      | Read-only: the selected rows, in tree order                     |

Methods: `expandAll()` and `collapseAll()` (no events).

### `<minnow-treegrid-row>` properties and attributes

| Property   | Attribute  | Type                   | Default | Reflects | Description                                                          |
| ---------- | ---------- | ---------------------- | ------- | -------- | -------------------------------------------------------------------- |
| `open`     | `open`     | `boolean`              | `false` | Yes      | Its branch is open (open contract, E); ignored on leaves             |
| `selected` | `selected` | `boolean`              | `false` | Yes      | Selected (with the treegrid's `selection`); setting it fires nothing |
| `disabled` | `disabled` | `boolean`              | `false` | Yes      | Focusable, but can't be selected or activated (Treeview's H)         |
| `branch`   | `branch`   | `boolean`              | `false` | Yes      | A parent before it has child rows (lazy children, E)                 |
| `busy`     | `busy`     | `boolean`              | `false` | Yes      | Its children are loading (`aria-busy`, an indicator)                 |
| `header`   | `header`   | `boolean`              | `false` | Yes      | The column header row; first row only (J)                            |
| `level`    | none       | `number`               | n/a     | n/a      | Read-only: 1 for root rows                                           |
| `rows`     | none       | `MinnowTreegridRow[]`  | n/a     | n/a      | Read-only: its child rows                                            |
| `cells`    | none       | `MinnowTreegridCell[]` | n/a     | n/a      | Read-only: its cells                                                 |

Methods: `show()`, `hide()`, `toggle(force?)` (open contract, no events).

### `<minnow-treegrid-cell>` properties and attributes

| Property    | Attribute    | Type      | Default | Reflects | Description                            |
| ----------- | ------------ | --------- | ------- | -------- | -------------------------------------- |
| `rowHeader` | `row-header` | `boolean` | `false` | Yes      | The row's header cell (`rowheader`, J) |

### Events

| Event                                                                         | On       | Detail          | Fired when                                                      |
| ----------------------------------------------------------------------------- | -------- | --------------- | --------------------------------------------------------------- |
| `minnow-before-open` / `minnow-open` / `minnow-before-close` / `minnow-close` | the row  | `{ open }`      | The user opens or closes a branch (bubbles: listen on the grid) |
| `minnow-select`                                                               | the grid | `{ row }`       | The user changes the selection (G)                              |
| `minnow-activate`                                                             | the grid | `{ row, cell }` | Enter on a leaf row, or on a cell without a widget in one (H)   |

All bubble and are composed; only the before-events are cancelable. `minnow-select` and
`minnow-activate` are already in `HTMLElementEventMap` (Tabs and Tree), so Treegrid exports its
own detail types (CLAUDE.md 5, event typing).

### Slots and parts

- **`minnow-treegrid`:** default slot for rows; part `base` (the grid and scroll container).
- **`minnow-treegrid-row`:** default slot, assigned manually (cells to the row, child rows to the
  group, as Treeview's decision B); parts `base` (`display: contents`), `row`, and `group`.
- **`minnow-treegrid-cell`:** default slot for content; parts `base`, `toggle` (the chevron,
  first cell of a parent), `spacer` (first cell of a leaf), `busy`, and `content`.

### Tokens

| Token                                                       | Fallback                                                 | Used for                           |
| ----------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------- |
| `--minnow-treegrid-columns`                                 | one `auto` per cell (computed)                           | The grid's column template (K)     |
| `--minnow-treegrid-max-block-size`                          | `none`                                                   | Height before the grid scrolls (K) |
| `--minnow-treegrid-indent`                                  | `--minnow-space-6`                                       | Indent per level (L)               |
| `--minnow-treegrid-cell-padding-block` / `-inline`          | `--minnow-space-2` / `--minnow-space-3` (as Table)       | Cell padding                       |
| `--minnow-treegrid-row-min-size`                            | `--minnow-target-size-min`                               | Row height (24px target)           |
| `--minnow-treegrid-fg` / `-bg`                              | `--minnow-color-text` / `--minnow-color-surface`         | Text and background                |
| `--minnow-treegrid-header-fg` / `-bg`                       | `--minnow-color-text` / `--minnow-color-surface-raised`  | The header row (as Table)          |
| `--minnow-treegrid-border-color` / `-width`                 | `--minnow-color-border-subtle` / `--minnow-border-width` | Row borders (as Table)             |
| `--minnow-treegrid-bg-hover`                                | `--minnow-color-surface-hover`                           | Row hover                          |
| `--minnow-treegrid-bg-selected` / `-fg-selected`            | `--minnow-color-selected-bg` / `-fg`                     | Selected rows                      |
| `--minnow-treegrid-indicator-color` / `-width`              | `--minnow-color-action-bg` / `--minnow-indicator-width`  | The selected row's bar             |
| `--minnow-treegrid-fg-disabled`                             | `--minnow-color-disabled-fg`                             | Disabled rows                      |
| `--minnow-treegrid-chevron-size`                            | `--minnow-control-size`                                  | Chevron and spacer                 |
| `--minnow-treegrid-radius`                                  | `--minnow-radius-control`                                | The container's corners            |
| `--minnow-treegrid-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`                                  | Row and cell focus (L)             |

The chevron turns over `--minnow-motion-duration-short` (0s under reduced motion).

### Semantics

- **Grid host:** `treegrid` with its name (`ariaLabel`, or `ariaLabelledByElements` → the
  heading), and `ariaMultiSelectable` with `multiple`.
- **Row host:** no role. **Shadow:** `<div part="row" role="row">` with `aria-level`,
  `aria-posinset`, `aria-setsize` (body rows), `aria-expanded` (parents and `branch` rows),
  `aria-selected` (`selection` other than `none`), `aria-disabled`, `aria-busy`, and roving
  `tabindex`; then `<div part="group">` around the child rows, `hidden` while closed (B).
- **Cell host:** `gridcell`, `columnheader` (header row), or `rowheader` (`row-header`) through
  `ElementInternals`; roving `tabindex` when it holds no widget or several (D).
- **First cell's shadow:** the indent, the chevron or spacer (`aria-hidden`), the busy indicator
  (`aria-hidden`; the state is `aria-busy` on the row), then the content slot.
- **The grid's state** (level, position, set size, roving, selection, the first-cell flag)
  reaches rows and cells through package-internal hooks (as `treeItemState`).
- Nothing as `role` / `aria-*` attributes on any host. **Minnow writes `tabindex` on the author's
  focusable elements inside cells (D), with your approval.**

### Keyboard summary

| Key                     | Row                                                                                                          | Cell                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Tab / Shift + Tab       | The row's widgets, then out of the grid                                                                      | The row's next / previous widget, then out             |
| Right                   | Closed parent: open (events). Open or leaf: its first cell                                                   | Next cell; nothing at the last                         |
| Left                    | Open parent: close (events). Otherwise: the parent row (root: nothing)                                       | Previous cell; from the first, the row                 |
| Down / Up               | Next / previous visible row                                                                                  | Same column, next / previous visible row               |
| Page Down / Page Up     | A page of visible rows (I)                                                                                   | The same, keeping the column                           |
| Home / End              | First / last visible row                                                                                     | First / last cell in the row                           |
| Control + Home / End    | First / last visible row                                                                                     | Same column, first / last visible row                  |
| Enter                   | Parent: toggle. Leaf: select (if selectable), `minnow-activate`                                              | As its row, with `cell` (a widget keeps its own Enter) |
| Space                   | Single: select. Multiple: toggle                                                                             | As its row (a widget keeps its own Space)              |
| Multiple selection keys | Treeview's (Shift + Down / Up, Shift + Space, Control / Command + A, Control / Command + Shift + Home / End) | Shift + Space selects its row                          |

## Stage 3 results (2026-12-01)

- **Files:**
  - `treegrid.ts`: `MinnowTreegrid`, registered as `minnow-treegrid`. It re-exports the row and
    the cell.
  - `treegrid-row.ts`: `MinnowTreegridRow`, registered as `minnow-treegrid-row`.
  - `treegrid-cell.ts`: `MinnowTreegridCell`, registered as `minnow-treegrid-cell`.
  - `treegrid.styles.ts`: structure only. The grid's base is a grid; the row's host, base, and
    group are `display: contents`; the shadow row spans every column with `subgrid` (decision K,
    as measured in Stage 2); a closed group is hidden.
  - `treegrid.test.ts`: one smoke test.
  - Exports: from `src/index.ts` (the three classes, `MinnowTreegridSelection`,
    `MinnowTreegridSelectEventDetail`, and `MinnowTreegridActivateEventDetail`), and as
    `minnow/treegrid` in `package.json`.
- **Classes:**
  - Every property in the API is typed, with JSDoc for the manifest.
  - **Treegrid:** `label`, `labelledby`, and `selection` (other values read as `none`,
    reflected); `rows`, `visibleRows`, and `selectedRows` (depth first, the header row left out);
    `expandAll()` and `collapseAll()` (no events). The column count comes from the first row's
    cells (`--_columns`), under `--minnow-treegrid-columns`. A subtree `MutationObserver`
    re-renders when rows change.
  - **Row:** the open contract (`open`, `show()`, `hide()`, `toggle()`), plus `selected`,
    `disabled`, `branch`, `busy`, and `header` (all reflected), and the read-only `level`,
    `rows`, and `cells`. `isParent` is `@internal`; a header row is never a parent.
  - **Cell:** `rowHeader` (`row-header`, reflected); role `gridcell`, or `rowheader` with
    `row-header`.
  - Roles are set through `ElementInternals` in module functions (`treegrid`, `gridcell` /
    `rowheader`). The row host has none (decision B).
  - `customElements.upgrade(this)` runs in the treegrid's `connectedCallback`.
- **Row shadow root** (decision B):
  - Manual slot assignment: cells go to the `cells` slot and child rows to the `rows` slot.
    Anything else in a row isn't rendered. A `MutationObserver` on the row's child list
    re-assigns.
  - Render: `<div part="base">` holding `<div part="row" role="row">` around the cells, then
    `<div part="group">` around the child rows, `hidden` on leaves and while closed.
  - Still to come:
    - Stage 4: the row's states, the column headers, the first cell's indent and chevron, and
      the name.
    - Stage 5: roving focus, the keys, and widgets in cells.
- **Checks:**
  - Typecheck, ESLint, and Prettier are clean.
  - `npm run build` emits `dist/components/treegrid/`.
  - The manifest lists:
    - `minnow-treegrid`: 3 attributes, `minnow-select` and `minnow-activate`, 1 part;
    - `minnow-treegrid-row`: 6 attributes, the 4 open-contract events, 3 parts;
    - `minnow-treegrid-cell`: 1 attribute, 2 parts.
  - The smoke test passes in Chromium, Firefox, and WebKit. It covers:
    - registration and row order;
    - slot assignment and levels;
    - parents, including `branch` rows and the header row;
    - the defaults and the `selection` fallback;
    - `collapseAll()` and `expandAll()` hiding and showing the group;
    - a second-level cell lining up with its parent's column.

## Stage 4 results (2026-12-01)

- **Treegrid (B, M):**
  - Role `treegrid` through internals.
  - Its name is `labelledby`'s heading (`ariaLabelledByElements`, found in the treegrid's own
    root), else `label` (`ariaLabel`); `labelledby` wins.
  - `ariaMultiSelectable` is set only with `selection="multiple"`.
  - A `MutationObserver` on the treegrid (child list, subtree) re-syncs the structure when rows
    are added, removed, or moved.
- **Rows (B):** the host has no role. On every update the shadow `<div part="row" role="row">`
  gets, as attributes:
  - `aria-level`, `aria-posinset`, and `aria-setsize` on body rows;
  - `aria-expanded` on parents and `branch` rows only (never on leaves or the header row),
    following `open`;
  - `aria-selected` (`true` / `false`) only while the treegrid has selection, with a
    `selectable` custom state on the host for styling;
  - `aria-disabled` and `aria-busy`.

  A leaf that gains a child row becomes a parent (`aria-expanded`, a chevron, a group).

- **Declared structure (B):** a package-internal hook, `treegridRowState` (a symbol, as Tree's
  `treeItemState`), gives each body row its level, position among its sibling rows, and set
  size from the nesting, plus whether it is selectable. It writes only what differs, and updates
  when rows move. The header row gets none.
- **Header row (J):** `header` counts only on the treegrid's first row (`isHeader`, internal); on
  any other row it is ignored, and that row stays a body row.
- **Cells (J, L):** a second hook, `treegridCellState`, from each row to its cells:
  - Roles: `columnheader` in the header row, else `rowheader` with `row-header`, else
    `gridcell`.
  - The first cell of a body row indents by depth (`--minnow-treegrid-indent` × (level − 1)) and
    draws the chevron (parents) or a spacer (leaves). A busy row's first cell also draws the
    busy indicator. All three are `aria-hidden`; the states are on the row.
  - So the indent has a size, the chevron, spacer, and indicator are sized from
    `--minnow-treegrid-chevron-size` now (Treeview's lesson); the rest of the styling is
    Stage 6.
- **Single selection (G):** a row selected in code or markup tells its treegrid through a
  package-internal, bubbling, non-composed event (`TREEGRID_ROW_SELECT_EVENT`), and the treegrid
  deselects the others. With several `selected` attributes in markup, the last one wins.
- **Chromium tree, through CDP** (`cdp-treegrid.mjs` in the session scratchpad):
  - `treegrid "Inbox"` (named by `labelledby`), `multiselectable`.
  - `row "Subject From"` holding two `columnheader`s, with no level.
  - `row "Treegrids Ana" level=1 expanded=true selected=false`, holding a `rowheader` and a
    `gridcell` that contains `link "Ana"`.
  - `row "Re: Treegrids Ben" level=2 selected=true`.
  - `row "Older Cy" level=2 expanded=false busy`.
  - `row "Closed Di" level=1 expanded=false`, with its child row absent (the closed group is
    hidden).
  - `row "Disabled Flo" disabled`.
  - Every row is reported as a sibling under the treegrid, as Stage 1 measured. CDP doesn't
    report position and set size (CLAUDE.md section 5); the tests assert the shadow
    attributes.
  - Not checkable through CDP: whether a cell is related to its column header for the
    announcement when moving between columns (Stage 9).
- **Tests:** 13, passing in Chromium, Firefox, and WebKit. They cover:
  - axe in 6 states;
  - one test per row of the roles table that applies (decision N leaves out sort, read-only,
    counts, and spans): treegrid, name, row, cells (including `header` only on the first row),
    expanded, level / position / set size (including moved rows), selection (none / single /
    multiple, and markup's last selected row winning), disabled and busy;
  - host semantics (no `role` / `aria-*` attributes on any host);
  - the first cell's indent, chevron, and spacer;
  - a leaf becoming a parent.

  The test file now loads `tokens.css`, as sizes come from tokens (CLAUDE.md section 5).

- **Checks:** typecheck, ESLint, Prettier, and the build are clean. The manifest lists the cell's
  five parts (`base`, `toggle`, `spacer`, `busy`, `content`), and the hooks stay out of it.

## Stage 5 results (2026-12-01)

- **Roving focus (C):**
  - The treegrid keeps one stop: a row, or a cell of a row.
  - The row's own stop is its shadow `[part="row"]` (`tabindex` `0` / `-1`, through a
    package-internal hook, `treegridRowStop`). `row.focus()` focuses it; the header row takes
    no focus.
  - The first stop is the first selected row, else the first row.
  - Focus landing anywhere (a click, `focus()`, a widget) moves the stop there (`focusin`).
- **Cells and widgets (D):**
  - A cell's widgets are native focusable elements, elements with a non-negative `tabindex` of
    their own, and Minnow controls (a `toolbarItem` hook, or a shadow root that delegates
    focus). The walk doesn't look inside a widget.
  - A cell with one widget has no `tabindex`, and the arrows focus the widget.
  - The stop row's widgets keep their own `tabindex`, so Tab walks them and then leaves the
    grid. Widgets in other rows get `tabindex="-1"` (Minnow controls through their
    `toolbarItem` `setStop()`), and get their own value back when their row is the stop again
    or when they leave the treegrid.
  - **Found:** a cell host with `tabindex="-1"` took its slotted widgets out of the Tab order
    (CLAUDE.md section 5, roving over shadow hosts), so Tab skipped the stop row's buttons in
    Chromium and Firefox. A cell holding widgets now has no `tabindex` while its row is the stop
    (unless it is the stop itself, `0`, which keeps its widgets after it in the Tab order), and
    `-1` otherwise.
- **Keys:** every row of the keyboard summary, on rows and on cells. Arrows move from a widget
  too, since widgets that use arrows are out of scope; Enter and Space on a widget are left to
  it.
- **Page Up / Page Down (I):** the step is the rows that fit in the scrolling base part (or the
  viewport, when it doesn't scroll), less one. Listbox's `pageIndex()` does the move; disabled
  rows count, as they are focusable.
- **Branches (E):** Right and Left open and close through a package-internal hook,
  `treegridRowRequestOpen`, with the open contract's events. A click on the first cell's chevron
  toggles. A branch closing around focus (keys or code) focuses its row (detected in the row's
  `willUpdate`). A stop row hidden in a closed branch is replaced by its nearest visible
  ancestor, and a removed one by the row now in its place.
- **Events (H):** `minnow-select` (`{ row }`) on user selection changes; `minnow-activate`
  (`{ row, cell }`) on Enter on a leaf row or one of its cells (`cell` null on the row).

**For you as reviewer** (choices the approved API left open):

1. **Right-to-left swaps Left and Right,** for cells and for opening and closing rows, so the
   keys follow the screen (as Radio Group, Toolbar, and Window Splitter). Treeview doesn't swap
   them. The chevron already points to the inline end, so in right-to-left Left opens the
   row the chevron points along.
2. **Enter selects only in single selection,** and only on a leaf (decision H's wording); a
   parent row toggles without selecting. That matches Treeview's leaves, but Treeview also
   selects a parent on Enter.
3. **A plain click in multiple selection toggles the row,** as in Treeview and Listbox (decision
   H named only Shift + click and Command / Control + click). Command / Control + click also
   toggles.
4. **Shift + Tab** from the stop row's first widget reaches the row itself before leaving the
   grid (the row comes first in the Tab order). APG's example doesn't say.

- **Tests:** 30 in all (17 new), passing in Chromium, Firefox, and WebKit, three runs in a row.
  - One per row of the keyboard summary:
    - Tab (one stop; the first selected row; the header never a stop);
    - Tab / Shift + Tab through the row's widgets, with `tabindex` swapped and given back;
    - Right; Left; right-to-left;
    - Down / Up (closed branches skipped, the column kept, a single widget focused);
    - Page Down / Page Up (in a scrolling base);
    - Home / End; Control + Home / End;
    - Enter (two tests); Space; the multiple selection keys.
  - Focus rules: a branch closing around focus, a removed focused row.
  - Pointer: a click focusing the cell and selecting (Shift + click range, the chevron
    toggling only, a click on a widget left alone), and a click in a single-widget cell
    focusing the widget.
  - **WebKit:** with Safari's defaults Tab skips links and buttons (CLAUDE.md section 5), so the
    test measures a plain link first. In WebKit it checks the `tabindex` values only, and the
    real Tab walk runs in Chromium and Firefox.
- **Checks:** typecheck, ESLint, Prettier, and the build are clean. The manifest now lists the
  row's `focus()` override.

## Stage 6 results (2026-12-01)

- **Styles** (`treegrid.styles.ts`):
  - Every value is a component token with a semantic fallback. The treegrid host maps the 23
    `--minnow-treegrid-*` tokens to private `--_tg-*` properties, which rows and cells inherit
    through the flat tree. System colors appear only as token values in the forced-colors block,
    plus one `forced-color-adjust`. Logical properties only.
  - **Layout:** the base is the grid (`--minnow-treegrid-columns`), capped by
    `--minnow-treegrid-max-block-size` and scrolling, with the treegrid's background and rounded
    corners. Rows are at least 24px tall, with a border at their block end. Cells have token
    padding.
  - **First cell:** indented by `--minnow-treegrid-indent` × (level − 1). Parents get a chevron
    and leaves a spacer, so text lines up (tested: 24px per level, leaves aligned with parents).
    The chevron's box is 24px square (WCAG 2.5.8), with the drawing sized by
    `--minnow-treegrid-chevron-size`. It points to the inline end when closed and down when
    open (an `open` custom state on the first cell), mirrored in right-to-left, and turns over
    the short motion token (0s under reduced motion).
  - **States:**
    - **Header row:** the header background and strong text, through a `header` custom state
      on the row (since `header` counts on the first row only).
    - **Hover:** tints a body row (devices that hover).
    - **Selected:** the selected background and text, plus a bar at the row's inline-start edge,
      only while the treegrid has selection (`:state(selectable)`). Cells inherit the row's text
      color.
    - **Keyboard focus:** a row gets an outline around the whole row; a cell gets a ring inset
      inside it. A widget keeps its own ring.
    - **Disabled:** the disabled color.
    - **Busy:** a static three-dot indicator, with no animation.
  - **Forced colors:** borders and the focus ring CanvasText, the selected row Highlight /
    HighlightText with `forced-color-adjust: none` (Treeview's backplate finding), disabled
    GrayText. The chevron is `currentColor`.
- **Found at 320px wide, and fixed:** the columns shrank until words broke letter by letter. The
  cells' `min-inline-size: 0` let the grid shrink them below their longest word, and
  `overflow-wrap: anywhere` broke it. Cells now keep their minimum content width, and content
  uses `overflow-wrap: break-word`. A narrow viewport scrolls the grid sideways inside its base
  (a data grid is exempt from reflow, WCAG 1.4.10), and the page doesn't scroll (measured, and
  tested).
- **Tokens:** 23 `--minnow-treegrid-*`, all documented with `@cssprop` on `minnow-treegrid`,
  matching the styles exactly (checked by script).
- **Contrast** (tested in light and dark): selected text is at least 4.5:1 on the selected
  background; the row and cell focus rings are at least 3:1 against the surface.
- **Screenshots:** the session scratchpad has `treegrid-{chromium,firefox,webkit}-{light,dark,
forced,rtl}.png`, `treegrid-*-cellfocus.png`, and `treegrid-chromium-narrow.png`. They show
  three levels, an open, a closed, and a `branch` busy row, a selected row, a disabled row, a
  header row, a link and a Minnow Button in cells, and keyboard focus on a row (and on a cell).
  All are as described.
- **Tests:** 10 styling tests (40 in all), passing in Chromium, Firefox, and WebKit, twice in a
  row. They cover:
  - row height, indent by level, leaves lining up, and the indent token;
  - the chevron's target size, direction, right-to-left, and reduced motion;
  - the header row and row borders;
  - selected colors only with selection, the bar, cells taking the row's color, and contrast
    in both schemes;
  - the row outline and the cell ring, and their contrast;
  - hover and disabled;
  - the static busy indicator;
  - the narrow width; the `max-block-size` cap;
  - forced colors, including the backplate opt-out.

## Stage 7 results (2026-12-01)

- **Tests:** 53 in `treegrid.test.ts`, passing in Chromium, Firefox, and WebKit, three runs in a
  row.
  - The full suite passes: 2006 tests per engine, with Firefox's 2 known drag skips.
  - ESLint is clean. Prettier reports only the two `.impeccable/` files, which were already
    modified and aren't part of this work.
- **Added in this stage (13 tests):**
  - reflection (the treegrid's `selection`; the row's `open`, `selected`, `disabled`, `branch`,
    `busy`, and `header`; the cell's `row-header`; `label` and `labelledby` not reflected);
  - the event shapes, including the cancelable before-events;
  - a canceled `minnow-before-open` (keys and the chevron) keeping the row closed;
  - lazy children end to end: a `branch` row opens with its event, the page sets `busy` and adds
    a row, the row is reachable at level 2, and `aria-busy` clears;
  - Right on an open, still-empty branch moving into its first cell, and Left on a root leaf
    doing nothing;
  - a disabled parent still opening and closing, never selected or activated;
  - Tab out from a cell and from a row, and Shift + Tab back to it;
  - switching from multiple to single selection keeping the last selected row;
  - the column count and `--minnow-treegrid-columns`;
  - widgets: a Minnow Switch (through its `toolbarItem` hook), a Minnow Button (delegated
    focus), and an author's own `tabindex="0"` taken out of and back into the Tab order; a
    disabled button not counted as a widget; arrows reaching the Minnow controls; the header row
    taking no focus;
  - axe in 4 more states while in use (a deep cell focused, a multiple range, a widget focused,
    right-to-left);
  - two independent treegrids;
  - reconnecting.
- **Roles, states, and properties table → tests:**

| Row             | Test(s)                                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Treegrid        | "Treegrid: role treegrid through internals…"; CDP in Stage 4                                                               |
| Name            | "Name: label as aria-label; labelledby…"                                                                                   |
| Description     | Not used (decision M)                                                                                                      |
| Row             | "Row: role row on the shadow row…"; CDP                                                                                    |
| Cells           | "Cells: gridcell, rowheader with row-header, columnheader in the header row…"                                              |
| Expanded        | "Expanded: true / false on parents and branch rows only…"; the Right / Left, Enter, chevron, and lazy-children tests       |
| Level, position | "Level, position, set size: declared from the nesting…"; "A leaf row that gains a child row…"; lazy children (level 2)     |
| Selection       | "Selection: none, absent; single…; multiple…"; "Single selection in markup…"; the Space, Enter, selection key, click tests |
| Multiple        | The same "Selection" test (`multiselectable`); the multiple-selection key and Shift + click tests                          |
| Sort            | Not used (decision N)                                                                                                      |
| Read-only       | Not used (decision N: no editing)                                                                                          |
| Counts, indexes | Not used (decision N: no virtualization; every row is in the DOM)                                                          |
| Spans           | Not used (decision A: no spans)                                                                                            |

- **Keyboard summary → tests:** every row has a test with real keys, on rows and on cells:
  - Tab / Shift + Tab (the stop, the row's widgets, out and back);
  - Right, Left, right-to-left; Down / Up; Page Down / Page Up;
  - Home / End; Control + Home / End;
  - Enter (parent, leaf, cell, widget, disabled, single selection);
  - Space (single, multiple, on a cell, Shift + Space on a cell, on a widget);
  - the multiple-selection keys (Shift + Down, Shift + Space, Control + A, Control + Shift +
    End).
- **Form tests:** not applicable (no form value).

## Stage 8 results (2026-12-01)

- **JSDoc:** all three elements document every attribute, property, event, slot, part, and token
  (a manifest check found nothing undocumented). The manifest lists:
  - `minnow-treegrid`: 3 attributes, `minnow-select` and `minnow-activate`, 1 part, 23 tokens;
  - `minnow-treegrid-row`: 6 attributes, the 4 open-contract events, 3 parts, and `focus()`;
  - `minnow-treegrid-cell`: 1 attribute, 5 parts.

  The hooks (`treegridRowState`, `treegridRowStop`, `treegridRowRequestOpen`,
  `treegridCellState`), `isParent`, `isHeader`, and `rowElement` are `@internal`.

- **`treegrid.docs.md`:**
  - **Usage:** nested rows, a `header` row, `row-header` cells, the same number of cells in
    every row.
  - **Treegrid or something else?** A tree view for single labels, a table for rows without
    hierarchy (screen readers read tables more reliably), a treegrid for rows with children,
    columns, and actions.
  - **8 runnable examples:**
    - default (an inbox with links), with `minnow-activate`;
    - single selection, with `minnow-select`;
    - multiple selection, with a disabled row;
    - buttons and links in cells (Minnow Switch and Button), with Tab through the row;
    - lazy child rows with `branch` and `busy`;
    - column sizes, scrolling, and `expandAll()` / `collapseAll()`, with a `labelledby` heading;
    - right-to-left;
    - themed.
  - **Reference:** two keyboard tables (on a row, on a cell), the API (the treegrid, then
    `## API: minnow-treegrid-row` and `## API: minnow-treegrid-cell`, which the site generates
    from the manifest), accessibility notes (including that screen reader support for treegrids
    varies), known limits, and do / don't.
- **Site:**
  - a Content entry ("Treegrid") after Tree view in `site/src/data/components.mjs` (summary,
    keys, semantics), removed from the planned list;
  - a line-art illustration (a grid with a header line, a chevron, and a highlighted row);
  - the home page now says "Thirty-one built, two planned";
  - Tree view's docs now link to Treegrid where they said "not yet in Minnow".
  - After restarting the docs server, all 8 treegrids render on `/components/treegrid/`, each
    with the right Tab stop (the selected row where there is one).
  - Checked with real keys on the page: in the widgets example, Tab from the first row went to
    its Switch, Open, and Archive, then out of the treegrid. In the lazy example, Right on
    "Order 1001" opened it, and two rows loaded at level 2 with `busy` cleared.
  - The column-sizing example's `fr` columns only show at full width, and the site's example
    frame shrinks examples to fit (CLAUDE.md section 5, docs tooling), so that example puts
    `mn-width--full` on the treegrid.
  - This page load's requests all returned 200. One console error, from a hot reload before the
    restart (an old `?t=` timestamp), didn't recur.
- **Changeset:** `.changeset/treegrid.md` (minor).
- **Checks:** `npm run docs:build` builds 43 pages, with only the existing warnings.
  `npm run build` succeeds. ESLint and Prettier are clean for these files.

## Stage 10 checklist, dry run (2026-12-01)

This is not the Stage 10 review: Stage 9 isn't done, so Stage 10 can't start (CLAUDE.md section
7). This dry run takes the section 8 checklist early, to find gaps before the review.

Checks run:

- `npm run typecheck`: clean.
- `npm run lint`: clean for Minnow's files. Prettier warns only about the two `.impeccable/`
  design-tool files.
- `npm run build`: succeeds.
- `npm run docs:manifest`: gives the same file twice.
- The full `npm test`: Chromium and WebKit pass 2006; Firefox passes 2004, with the two native drag
  tests skipped. No failures. (Menubar's type-ahead flake from the Tree view dry run didn't recur.)

| Checklist item (CLAUDE.md section 8)                                                | Status          | Evidence or gap                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met             | The APG Treegrid pattern and its e-mail example; decisions A–N approved, with the deviations table (Left to the parent, selection not following focus, no cell or column selection keys, rows-first only). The four Stage 5 choices await your review (below)                 |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met             | No native treegrid: the treegrid and cells use `ElementInternals`; the row's role and states are on a shadow element (approved decision B; the CLAUDE.md 3.3 wording is in the diff below). Nothing on any host as an attribute (tested). Chromium's tree via CDP matches APG |
| Every APG key is implemented and tested                                             | Met             | Every row of the keyboard summary, on rows and on cells, with real key events in three engines. The pattern's optional cell and column selection keys are out of scope (decision G)                                                                                           |
| Focus is visible, never lost, and restored where required                           | Met             | A row outline and a cell ring (tested, with contrast). A row closing around focus focuses it; a removed focused row gives focus to the next; Shift + Tab returns to the last focused row or cell                                                                              |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met             | 10 axe runs in three engines: none / single / multiple selection, a closed row, disabled and busy, `labelledby`, a deep cell focused, a multiple range, a widget focused, right-to-left                                                                                       |
| Screen reader results recorded for the full matrix                                  | **Open**        | Stage 9: the plan and `demos/treegrid-example.html` are ready, and every result cell is empty. The pass settles the Firefox and WebKit trees, header announcements, `aria-busy`, NVDA's focus mode, and the right-to-left arrow question                                      |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met             | 23 `--minnow-treegrid-*` tokens, documented and matching the styles; 1 part on the treegrid, 3 on the row, 5 on the cell; forced colors (including the backplate opt-out), RTL, reduced motion, and the 320px width tested                                                    |
| Works in plain HTML with no framework; form behavior tested                         | Partly          | Not form-associated. The docs examples run in plain HTML on the docs site; the test page is run in Stage 9                                                                                                                                                                    |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met             | All three elements are in `custom-elements.json`, nothing undocumented. 8 examples cover no selection, single, multiple with a disabled row, widgets, lazy and busy, scrolling and script control with `labelledby`, RTL, and tokens                                          |
| No breaking change without a changelog entry                                        | Met             | New components; `.changeset/treegrid.md` (minor). Tree view's docs gained a link only                                                                                                                                                                                         |
| Section 5 updated with any new difficulty                                           | **Met (fixed)** | CLAUDE.md diff applied 2026-12-01 (sections 3.3, 5, and 6)                                                                                                                                                                                                                    |

**Proposed CLAUDE.md changes** (diff in the session scratchpad, `treegrid-claude.diff`; applied 2026-12-01):

1. **Section 3.3, the composite branch:** it also covers a host that must hold children that
   can't sit inside its role (a treegrid row holding its child rows), as decision B said Stage 10
   would record.
2. **Section 5:**
   - **A new Treegrid row:** no row inside a row; the shadow `row` element with its states; the
     `display: contents` hosts and `subgrid` columns (aligned in all three engines); declared
     structure; one roving stop over rows, cells, and single widgets; the author's widgets taken
     out of and back into the Tab order (approved decision D); the narrow-width word breaking
     and its fix; Left and Right swapping in right-to-left.
   - **The roving over shadow hosts row:** a host's `tabindex="-1"` also takes its slotted
     light-DOM children out of the Tab order (found in Treegrid's cells); such a host gets no
     `tabindex` while it isn't the stop.
   - **The event typing row:** `minnow-select` is shared by Tree view and Treegrid too, and
     `minnow-activate` by Tree view and Treegrid.
3. **Section 6, open contract:** a treegrid's `minnow-treegrid-row` joins the list.

**Also open for the reviewer to accept:**

- the four Stage 5 choices: Left and Right swapping in right-to-left (Tree view doesn't); Enter
  selecting only a leaf, only in single selection; a plain click toggling in multiple selection;
  Shift + Tab from the first widget reaching the row;
- the package-internal hooks (`treegridRowState`, `treegridRowStop`, `treegridRowRequestOpen`,
  `treegridCellState`) and the internal selection event;
- the row's public `focus()` override, which wasn't in the approved API table but is documented;
- the busy indicator being static, as Tree view's.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-01 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`; `dist/` was rebuilt
   2026-12-01 and exports the treegrid).
2. `demos/treegrid-example.html` was generated on 2026-12-01 from the 8 examples
   in `treegrid.docs.md`, in order, and loads the utility stylesheets the examples use
   (`mn-width--full`). Each example has an `<h2>` label under the page's `<h1>`; a "Start here"
   field at the top and an "End here" field at the bottom give Tab fixed points. If the docs
   examples change, regenerate it the same way (`gen-treegrid-page.py` in the session
   scratchpad). The build agent couldn't serve this page (local servers are blocked for it), so
   open it once and check that the treegrids render; the same examples were checked on the docs
   site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/treegrid-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing.

### How to read "Expected"

The treegrid and cell roles are set through `ElementInternals`; each row's `row` role and states
(level, position, set size, expanded, selected, disabled, busy) are attributes on a shadow element,
and the hosts between rows are `display: contents`. Chromium's tree was checked through CDP (Stage
4): a flat list of rows under the treegrid at the right levels. These results are the first record
for Firefox and WebKit, and for what is announced. A row passes when these are conveyed:

- the treegrid's name and role ("tree grid", "table", or the localized word) on entering it;
- on a row: the row's text (its cells, in order), expanded / collapsed on rows with children only,
  and level and position ("level 2, 1 of 2") where the screen reader gives them;
- on a cell: its text, and the column header ("Subject", "From") when moving to another column; the
  row header ("Re: Launch plan") when moving to another row, where the screen reader reads it;
- selected / not selected on rows when the treegrid has selection, and nothing about selection
  when it doesn't;
- disabled (dimmed / unavailable), and busy if the screen reader reports it;
- a widget in a cell announced as itself (link, button, switch with its state).

Extra or wrong includes:

- a row read with its child rows' text;
- rows without children announced as collapsed;
- rows inside a closed row reachable by the arrow keys or the virtual cursor;
- the chevron or the busy dots read;
- the treegrid read as nested tables, or child rows missing from the grid;
- focus lost when a row closes around it;
- a level or position that doesn't match the nesting (if the screen reader computes its own, say
  so).

Open questions this pass settles:

- whether Firefox and WebKit build the grid from shadow `row` elements and `display: contents`
  hosts (rows reported as rows of the treegrid, at their declared levels);
- whether column headers and row headers are announced for custom-element cells (not checkable in
  Stage 4);
- whether `aria-busy` is announced;
- whether NVDA switches to focus mode in the treegrid by itself;
- whether Left / Right should swap in right-to-left (Minnow swaps them to follow the screen; Tree
  view doesn't; record what each screen reader user expects).

### Scenarios (same for every pairing)

| #   | Element (example)                                             | Must convey                                                                                                                                                                      |
| --- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                              | "Inbox", tree grid; row "Launch plan, Ana, Monday", expanded, level 1, 1 of 2                                                                                                    |
| S2  | "default": Down Arrow ×2                                      | Row "Re: Launch plan, Ben, Tuesday", level 2, 1 of 2 (no expanded state); row "Re: Launch plan, Cy, Wednesday", level 2, 2 of 2                                                  |
| S3  | "default": Right Arrow ×2                                     | Cell "Re: Launch plan" (row header; column "Subject"); link "Cy" (column "From")                                                                                                 |
| S4  | "default": Up Arrow                                           | Link "Ben" in the same column (the new row's header "Re: Launch plan", where read)                                                                                               |
| S5  | "default": Left Arrow ×2; Enter                               | Cell "Re: Launch plan"; the row "Re: Launch plan, Ben, Tuesday"; Enter: the paragraph below says "Opened "Re: Launch plan" from Ben." (on screen, not announced)                 |
| S6  | "default": Left Arrow ×2; Down Arrow                          | Row "Launch plan" (focus moves up); "collapsed"; row "Team lunch, Di, Thursday", collapsed, level 1, 2 of 2 (the replies are skipped)                                            |
| S7  | "single": Tab in; Down Arrow; Space                           | "Tasks", tree grid; row "New home page …", selected, level 2, 1 of 2 (focus starts on the selected row); row "Accessibility review …", not selected → selected                   |
| S8  | "multiple": Tab in; Down Arrow; Space; Shift + Down Arrow     | "Files to share", multi-selectable; row "Q1.pdf", selected; row "Q2.pdf", not selected → selected; row "Salaries.pdf (restricted)", dimmed / unavailable, not selected           |
| S9  | "widgets": Tab in; Tab ×4                                     | "Projects"; row "Design system …", expanded; switch "Notify about Design system", off; button "Open"; button "Archive"; then out of the treegrid (the next treegrid's first row) |
| S10 | "widgets": Shift + Tab ×4; Down Arrow; Right Arrow ×2; Space  | Back to row "Design system"; row "Tokens …", level 2; cell "Tokens"; switch "Notify about Tokens", on; then off                                                                  |
| S11 | "lazy": Tab in; Right Arrow; wait 1 s; Down Arrow             | "Orders"; row "Order 1001, €84", collapsed; "expanded" (busy, if reported); row "Notebook, €12", level 2, 1 of 2                                                                 |
| S12 | "controlled": Tab to "Open all"; Enter; Tab into the treegrid | "Open all", button; "Budget", tree grid (named by the heading); row "People …", expanded                                                                                         |
| S13 | "controlled": Page Down; Page Up                              | A screenful of rows down (the treegrid scrolls); back to "People"                                                                                                                |
| S14 | "rtl": Tab in; Left Arrow; Right Arrow ×2                     | "الرسائل", tree grid; the open row, expanded; Left moves into its first cell (row header); Right back to the row; Right closes it (record which direction users expect)          |
| S15 | Reading mode through "default"                                | The grid with its column headers, then each visible row once, cells in order; rows inside a closed row not read                                                                  |
| S16 | Tab from "Start here" to "End here"                           | One stop per treegrid (its selected row, else its first), plus the widgets in that row and the buttons; never a second row of the same treegrid                                  |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. In a treegrid NVDA should switch to focus mode;
if the arrow keys move the reading cursor instead, press `NVDA+Space` and note it. Steps start
where the previous row ended unless they say otherwise.

| #   | Steps                                                                       | Actual announcement | Result |
| --- | --------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                                   |                     |        |
| S2  | `Down Arrow` twice                                                          |                     |        |
| S3  | `Right Arrow` twice                                                         |                     |        |
| S4  | `Up Arrow`                                                                  |                     |        |
| S5  | `Left Arrow` twice; `Enter`                                                 |                     |        |
| S6  | `Left Arrow` twice; `Down Arrow`                                            |                     |        |
| S7  | `Tab` into "Tasks"; `Down Arrow`; `Space`                                   |                     |        |
| S8  | `Tab` into "Files to share"; `Down Arrow`; `Space`; `Shift+Down Arrow`      |                     |        |
| S9  | `Tab` into "Projects"; `Tab` four times                                     |                     |        |
| S10 | `Shift+Tab` four times; `Down Arrow`; `Right Arrow` twice; `Space`          |                     |        |
| S11 | `Tab` into "Orders"; `Right Arrow`; wait 1 s; `Down Arrow`                  |                     |        |
| S12 | `Tab` to "Open all"; `Enter`; `Tab` into "Budget"                           |                     |        |
| S13 | `Page Down`; `Page Up`                                                      |                     |        |
| S14 | `Tab` into the Arabic treegrid; `Left Arrow`; `Right Arrow` twice           |                     |        |
| S15 | Browse mode: `H` to "Example: default"; `Ctrl+Alt+Arrows` through the table |                     |        |
| S16 | Reload; click "Start here"; `Tab` repeatedly to the end                     |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`. Use
the plain arrow keys inside the treegrid, with Quick Nav off. Rows and text cells are Tab stops in
Safari's defaults (they have `tabindex`), but links and buttons in cells are not unless "Press Tab
to highlight each item" is on (CLAUDE.md section 5): turn it on for S9, S10, and S16, and record
both.

| #   | Steps                                                                  | Actual announcement | Result |
| --- | ---------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                              |                     |        |
| S2  | `Down Arrow` twice                                                     |                     |        |
| S3  | `Right Arrow` twice                                                    |                     |        |
| S4  | `Up Arrow`                                                             |                     |        |
| S5  | `Left Arrow` twice; `Return`                                           |                     |        |
| S6  | `Left Arrow` twice; `Down Arrow`                                       |                     |        |
| S7  | `Tab` into "Tasks"; `Down Arrow`; `Space`                              |                     |        |
| S8  | `Tab` into "Files to share"; `Down Arrow`; `Space`; `Shift+Down Arrow` |                     |        |
| S9  | `Tab` into "Projects"; `Tab` four times                                |                     |        |
| S10 | `Shift+Tab` four times; `Down Arrow`; `Right Arrow` twice; `Space`     |                     |        |
| S11 | `Tab` into "Orders"; `Right Arrow`; wait 1 s; `Down Arrow`             |                     |        |
| S12 | `Tab` to "Open all"; `Return`; `Tab` into "Budget"                     |                     |        |
| S13 | `Fn+Down Arrow` (Page Down); `Fn+Up Arrow`                             |                     |        |
| S14 | `Tab` into the Arabic treegrid; `Left Arrow`; `Right Arrow` twice      |                     |        |
| S15 | `VO+Right Arrow` through "Example: default"'s treegrid                 |                     |        |
| S16 | Reload; click "Start here"; `Tab` repeatedly to the end                |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to
activate. Record whether swiping moves by row or by cell, whether a double-tap on a chevron opens a
row (a tap on the chevron toggles; a tap elsewhere selects), whether rows inside a closed row are
skipped, and how levels and headers are spoken. S13 and S16 are "n/a".

| #   | Steps                                                          | Actual announcement | Result |
| --- | -------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Inbox" treegrid                                  |                     |        |
| S2  | Swipe right through the "Launch plan" row and its first reply  |                     |        |
| S3  | Swipe to the link "Cy"                                         |                     |        |
| S4  | Swipe left back to the link "Ben"                              |                     |        |
| S5  | Swipe to "Re: Launch plan" (Ben's row); double-tap             |                     |        |
| S6  | Swipe to "Launch plan"'s chevron; double-tap; swipe on         |                     |        |
| S7  | Swipe into "Tasks"; double-tap "Accessibility review"          |                     |        |
| S8  | Swipe into "Files to share"; double-tap "Q2.pdf"; "Salaries"   |                     |        |
| S9  | Swipe through "Projects"' first row                            |                     |        |
| S10 | Swipe to "Notify about Tokens"; double-tap                     |                     |        |
| S11 | Swipe to "Order 1001"'s chevron; double-tap; wait; swipe right |                     |        |
| S12 | Double-tap "Open all"; swipe into "Budget"                     |                     |        |
| S13 | n/a (no Page keys): record "n/a"                               |                     |        |
| S14 | Swipe into the Arabic treegrid                                 |                     |        |
| S15 | Swipe through "Example: default"'s treegrid                    |                     |        |
| S16 | n/a on touch (record "n/a")                                    |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                           | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Columns line up at every level; the header row tinted and bold; first cells indented per level with chevrons (down when open); selected rows tinted with a bar; light and dark themes                  |        |      |         |                |              |
| Keys               | Rows: Down / Up, Right (open, then into the cells), Left (close, then up), Home / End, Page keys. Cells: arrows keep the column; Home / End; Control + Home / End. Nothing in a closed row reached     |        |      |         |                |              |
| Widgets            | "widgets": Tab walks the focused row's switch and buttons, then leaves; other rows' widgets are skipped until their row is focused; arrows from a widget move between cells                            |        |      |         |                |              |
| Pointer            | A click on the chevron only opens or closes; a click on a cell focuses it and selects the row (single) or toggles it (multiple); Shift + click selects a range; a click on a link or button is its own |        |      |         |                |              |
| Focus ring         | On a row, an outline around the whole row; on a cell, a ring inside the cell; a widget's own ring on a widget                                                                                          |        |      |         |                |              |
| Lazy loading       | "lazy": the row opens, shows the three dots while loading, then two rows                                                                                                                               |        |      |         |                |              |
| Scrolling          | "controlled": the treegrid scrolls within 16rem; Page Down / Up move a screenful; the focused row stays in view                                                                                        |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Selected rows readable on the highlight; borders and focus rings visible. Others: "n/a"                                                   |        |      |         |                |              |
| RTL                | "rtl": columns run from the right, rows indent from the right, chevrons point left when closed and down when open; Left opens and moves forward                                                        |        |      |         |                |              |
| Reduced motion     | With reduced motion on, the chevron turns instantly                                                                                                                                                    |        |      |         |                |              |
| Touch              | iOS: tapping a chevron opens a row; tapping a cell selects (with selection); tapping a link or switch works. Others: "n/a"                                                                             |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: words stay whole, the treegrid scrolls sideways inside itself, and the page doesn't scroll sideways                                      |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Amendment (2026-12-08): solid highlight, no bar

A selected row is now a solid highlight in the action colors (`--minnow-treegrid-bg-selected` / `-fg-selected` fall back to
`--minnow-color-action-bg` / `-fg`): 5.5:1 against the surface in the light theme and 7.7:1 in
dark, so it meets 3:1 and isn't shown by color alone. The bar at the inline-start edge is removed
(requested by the maintainer), with `--minnow-treegrid-indicator-color` and `-width`, which were public tokens: a breaking change,
recorded in the changelog. On a selected row the focus ring is drawn in the row's text color, since the focus color matches the fill. Forced colors are unchanged (Highlight / HighlightText).
