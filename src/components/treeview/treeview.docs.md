# Tree view

`<minnow-tree>` shows a hierarchy, such as folders and files, whose branches open and close, with
optional single or multiple selection. It implements the
[WAI-ARIA APG Tree View pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/), following
its [file directory examples](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/examples/treeview-1b/):
one Tab stop, the arrow keys to move and open branches, type-ahead, and `*` to open every sibling.

Items are `<minnow-tree-item>` elements, nested the way the tree is: an item's own text is its
label, and the items inside it are its children.

Specification and design decisions: [`treeview.spec.md`](./treeview.spec.md).

```html
<!-- example: hero -->
<div class="mn-grid mn-grid--cols-2 mn-gap--4 mn-align--start mn-width--full">
  <minnow-tree id="tv-hero" label="Harbour office" selection="single">
    <minnow-tree-item open>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
      >
        <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      </svg>
      Bookings
      <minnow-tree-item open>
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
        >
          <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
        </svg>
        Winter 2026
        <minnow-tree-item selected
          ><svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
          >
            <path d="M6 3h8l4 4v14H6z" />
            <path d="M14 3v4h4" />
          </svg>
          Berth plan.pdf</minnow-tree-item
        >
        <minnow-tree-item
          ><svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linejoin="round"
          >
            <path d="M6 3h8l4 4v14H6z" />
            <path d="M14 3v4h4" />
          </svg>
          Waiting list.xlsx</minnow-tree-item
        >
      </minnow-tree-item>
      <minnow-tree-item
        ><svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
        >
          <path d="M6 3h8l4 4v14H6z" />
          <path d="M14 3v4h4" />
        </svg>
        Visitor form.pdf</minnow-tree-item
      >
    </minnow-tree-item>
    <minnow-tree-item>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
      >
        <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      </svg>
      Invoices
      <minnow-tree-item
        ><svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
        >
          <path d="M6 3h8l4 4v14H6z" />
          <path d="M14 3v4h4" />
        </svg>
        November.pdf</minnow-tree-item
      >
    </minnow-tree-item>
    <minnow-tree-item>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
      >
        <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      </svg>
      Harbour notices
      <minnow-tree-item
        ><svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
        >
          <path d="M6 3h8l4 4v14H6z" />
          <path d="M14 3v4h4" />
        </svg>
        Winter works.pdf</minnow-tree-item
      >
    </minnow-tree-item>
  </minnow-tree>
  <section class="mn-stack mn-gap--2 mn-border mn-rounded--md" style="padding: 1rem">
    <strong id="tv-hero-name">Berth plan.pdf</strong>
    <span class="mn-fg--subtle mn-text--sm">PDF · 1.4 MB · edited today by Grace Hopper</span>
    <div><minnow-button size="s">Download</minnow-button></div>
  </section>
</div>
<script>
  {
    const tree = document.querySelector('#tv-hero');
    tree.addEventListener('minnow-select', () => {
      document.querySelector('#tv-hero-name').textContent = tree.selectedItems[0]?.labelText ?? '';
    });
  }
</script>
```

## Usage

With a bundler:

```js
import 'minnow/treeview'; // registers <minnow-tree> and <minnow-tree-item>
```

```html
<minnow-tree label="Files">
  <minnow-tree-item open>
    Documents
    <minnow-tree-item>Report.pdf</minnow-tree-item>
    <minnow-tree-item>Budget.xlsx</minnow-tree-item>
  </minnow-tree-item>
  <minnow-tree-item>Notes.txt</minnow-tree-item>
</minnow-tree>
```

Name the tree with `label`, or point `labelledby` at a visible heading. An item's text (and any
icon) is its label; put its child items after the text. `open` opens a branch.

### Tree or something else?

- **Site navigation:** use links in [Disclosure](/components/disclosure/) sections or a plain
  nested list. APG itself warns that a tree is too much for most navigation.
- **One level of choices:** a [Listbox](/components/listbox/) or radio buttons.
- **Rows with several columns or controls in them:** a [Treegrid](/components/treegrid/). Tree
  items are labels, not containers for buttons or fields.
- **A hierarchy people browse, open, and pick from** (files, categories, an outline): a tree.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Default

Down and Up move through the visible items; Right opens a branch, then moves into it; Left closes
it, then moves to the parent; Home and End jump to the first and last. Typing a letter jumps to
the next item that starts with it. `*` opens every closed branch at the current level. Enter (or
a click) on a file fires `minnow-activate`.

```html
<!-- example: default -->
<minnow-tree id="tv-default" label="Project files">
  <minnow-tree-item open>
    src
    <minnow-tree-item>
      components
      <minnow-tree-item>button.ts</minnow-tree-item>
      <minnow-tree-item>tree.ts</minnow-tree-item>
    </minnow-tree-item>
    <minnow-tree-item>index.ts</minnow-tree-item>
  </minnow-tree-item>
  <minnow-tree-item>
    docs
    <minnow-tree-item>guide.md</minnow-tree-item>
  </minnow-tree-item>
  <minnow-tree-item>package.json</minnow-tree-item>
</minnow-tree>
<p id="tv-default-out">Press Enter on a file.</p>
<script>
  document.querySelector('#tv-default').addEventListener('minnow-activate', (event) => {
    document.querySelector('#tv-default-out').textContent =
      `Opened ${event.detail.item.textContent.trim()}.`;
  });
</script>
```

### Single selection

With `selection="single"`, Enter, Space, or a click selects an item. Moving with the arrow keys
doesn't change the selection, so people can explore first. `minnow-select` tells you what was
chosen; `selectedItems` lists it.

```html
<!-- example: single -->
<div class="mn-grid mn-grid--cols-2 mn-gap--4 mn-align--start mn-width--full">
  <minnow-tree id="tv-single" label="Categories" selection="single">
    <minnow-tree-item open>
      Clothing
      <minnow-tree-item>Jackets</minnow-tree-item>
      <minnow-tree-item selected>Boots</minnow-tree-item>
      <minnow-tree-item>Gloves</minnow-tree-item>
    </minnow-tree-item>
    <minnow-tree-item>
      Deck gear
      <minnow-tree-item>Lines</minnow-tree-item>
      <minnow-tree-item>Fenders</minnow-tree-item>
    </minnow-tree-item>
    <minnow-tree-item>Safety</minnow-tree-item>
  </minnow-tree>
  <section class="mn-stack mn-gap--2">
    <strong id="tv-single-out">Boots · 12 products</strong>
    <ul class="mn-reset-list mn-stack mn-gap--2">
      <li class="mn-split">
        <span>Deck boot</span><span class="mn-fg--subtle mn-text--sm">$89</span>
      </li>
      <li class="mn-split">
        <span>Sea boot</span><span class="mn-fg--subtle mn-text--sm">$120</span>
      </li>
      <li class="mn-split">
        <span>Dinghy shoe</span><span class="mn-fg--subtle mn-text--sm">$45</span>
      </li>
    </ul>
  </section>
</div>
<script>
  {
    const tree = document.querySelector('#tv-single');
    tree.addEventListener('minnow-select', () => {
      document.querySelector('#tv-single-out').textContent =
        `${tree.selectedItems.map((item) => item.labelText).join(', ')} · 12 products`;
    });
  }
</script>
```

### Multiple selection

With `selection="multiple"`, Space or a click adds or removes an item; Shift + arrow keys select
as they move; Shift + Space or Shift + click selects a range; Control + A (Command + A on a Mac)
selects everything, or clears it.

```html
<!-- example: multiple -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-cluster mn-gap--2 mn-align--center">
    <minnow-avatar initials="KT"></minnow-avatar>
    <div class="mn-stack mn-gap--1">
      <strong>Kai Tanaka</strong>
      <span class="mn-fg--subtle mn-text--sm">Dock hand · what Kai can do</span>
    </div>
  </div>
  <minnow-tree label="Kai Tanaka’s access" selection="multiple">
    <minnow-tree-item open>
      Bookings
      <minnow-tree-item selected>View</minnow-tree-item>
      <minnow-tree-item selected>Change</minnow-tree-item>
      <minnow-tree-item>Cancel</minnow-tree-item>
    </minnow-tree-item>
    <minnow-tree-item open>
      Billing
      <minnow-tree-item>View invoices</minnow-tree-item>
      <minnow-tree-item disabled>Change rates (owners only)</minnow-tree-item>
    </minnow-tree-item>
  </minnow-tree>
  <div><minnow-button variant="primary">Save access</minnow-button></div>
</section>
```

A disabled item can be reached (so people learn it exists) but not selected.

### Loading children when a branch opens

Mark an item `branch` when its children aren't there yet. When it opens (`minnow-open`), set
`busy`, add the children, then clear `busy`. Screen readers hear it as a collapsed branch before it
loads, and as busy while it loads.

```html
<!-- example: lazy -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-stack mn-gap--1">
    <strong id="tv-lazy-heading">Logbook archive</strong>
    <span class="mn-fg--subtle mn-text--sm">Open a year to load its months.</span>
  </div>
  <minnow-tree id="tv-lazy" labelledby="tv-lazy-heading">
    <minnow-tree-item branch>2024</minnow-tree-item>
    <minnow-tree-item branch>2025</minnow-tree-item>
    <minnow-tree-item branch>2026</minnow-tree-item>
  </minnow-tree>
</section>
<script>
  document.querySelector('#tv-lazy').addEventListener('minnow-open', (event) => {
    const item = event.target;
    if (item.items.length > 0) return; // already loaded
    item.busy = true;
    setTimeout(() => {
      for (const [month, entries] of [
        ['January', 42],
        ['February', 38],
        ['March', 51],
      ]) {
        const child = document.createElement('minnow-tree-item');
        child.textContent = `${month} · ${entries} entries`;
        item.append(child);
      }
      item.busy = false;
    }, 600);
  });
</script>
```

### Opening everything from script

`expandAll()` and `collapseAll()` open or close every branch, and setting `open` opens one; none of
them fires events.

```html
<!-- example: controlled -->
<div class="mn-grid mn-grid--cols-3 mn-gap--4 mn-align--start mn-width--full">
  <nav aria-labelledby="tv-outline-heading" class="mn-stack mn-gap--2">
    <h3 id="tv-outline-heading">Berth holder handbook</h3>
    <div class="mn-cluster mn-gap--2">
      <minnow-button id="tv-open-all" size="s">Open all</minnow-button>
      <minnow-button id="tv-close-all" size="s">Close all</minnow-button>
    </div>
    <minnow-tree id="tv-outline" labelledby="tv-outline-heading">
      <minnow-tree-item>
        Arriving
        <minnow-tree-item>Calling the office</minnow-tree-item>
        <minnow-tree-item>Finding your berth</minnow-tree-item>
      </minnow-tree-item>
      <minnow-tree-item>
        Staying
        <minnow-tree-item>
          Power and water
          <minnow-tree-item>Shore power</minnow-tree-item>
          <minnow-tree-item>Water points</minnow-tree-item>
        </minnow-tree-item>
      </minnow-tree-item>
      <minnow-tree-item>Leaving</minnow-tree-item>
    </minnow-tree>
  </nav>
  <section class="mn-stack mn-gap--2" style="grid-column: span 2">
    <strong>Finding your berth</strong>
    <p>
      Pontoons are lettered from the harbour mouth. Your berth number is on your booking and on the
      post at the end of the finger.
    </p>
  </section>
</div>
<script>
  {
    const tree = document.querySelector('#tv-outline');
    document.querySelector('#tv-open-all').addEventListener('click', () => tree.expandAll());
    document.querySelector('#tv-close-all').addEventListener('click', () => tree.collapseAll());
  }
</script>
```

The heading names the tree through `labelledby`.

### Themed

Set component tokens on the tree or any ancestor; they reach every item.

```html
<!-- example: themed -->
<style>
  .tv-themed {
    --minnow-tree-indent: 1rem;
    --minnow-tree-bg-selected: #1c43b3;
    --minnow-tree-fg-selected: #ffffff;
    --minnow-tree-radius: 0;
  }
</style>
<div class="tv-themed">
  <minnow-tree label="Departments" selection="single">
    <minnow-tree-item open>
      Engineering
      <minnow-tree-item selected>Platform</minnow-tree-item>
      <minnow-tree-item>Design systems</minnow-tree-item>
    </minnow-tree-item>
    <minnow-tree-item>Marketing</minnow-tree-item>
  </minnow-tree>
</div>
```

When you change colors, check that text meets 4.5:1 on the selected row and the focus outline 3:1.

## Keyboard

| Key                                         | Action                                                                                 |
| ------------------------------------------- | -------------------------------------------------------------------------------------- |
| Tab                                         | Into the tree (on the selected item, else the first), and out of it                    |
| Down / Up                                   | Next / previous visible item                                                           |
| Right                                       | Closed branch: opens it. Open branch: its first child. A file: nothing                 |
| Left                                        | Open branch: closes it. Otherwise: its parent                                          |
| Home / End                                  | First / last visible item                                                              |
| Enter                                       | Branch: opens or closes it. File: `minnow-activate`. Selects first, with one selection |
| Space                                       | One selection: selects. Several: adds or removes                                       |
| Letters                                     | The next visible item that starts with what you type                                   |
| `*`                                         | Opens every closed branch at this level                                                |
| Shift + Down / Up                           | Several: move and select                                                               |
| Shift + Space                               | Several: select from the last selected item to here                                    |
| Control + Shift + Home / End (Command, Mac) | Several: select to the first / last visible item                                       |
| Control + A (Command + A, Mac)              | Several: select all, or clear all                                                      |

Right and Left keep their meaning in right-to-left: Right opens, Left closes.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the complete
reference. Summary:

### `minnow-tree`

| Property        | Attribute    | Type                               | Default  | Description                                                   |
| --------------- | ------------ | ---------------------------------- | -------- | ------------------------------------------------------------- |
| `label`         | `label`      | `string`                           | none     | The tree's name, when there's no visible heading.             |
| `labelledby`    | `labelledby` | `string`                           | none     | The ID of a visible heading that names the tree; wins.        |
| `selection`     | `selection`  | `'none' \| 'single' \| 'multiple'` | `'none'` | Whether items can be selected. Reflects.                      |
| `items`         | none         | `MinnowTreeItem[]`                 | n/a      | Read-only: every item, in order.                              |
| `visibleItems`  | none         | `MinnowTreeItem[]`                 | n/a      | Read-only: the items people can reach (inside open branches). |
| `selectedItems` | none         | `MinnowTreeItem[]`                 | n/a      | Read-only: the selected items, in order.                      |

Methods: `expandAll()` and `collapseAll()`, without events.

### Events

| Event                                                                         | On       | Detail     | Fired when                                                                                         |
| ----------------------------------------------------------------------------- | -------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `minnow-before-open` / `minnow-open` / `minnow-before-close` / `minnow-close` | the item | `{ open }` | People open or close a branch (they bubble; listen on the tree). The before-events are cancelable. |
| `minnow-select`                                                               | the tree | `{ item }` | People change the selection.                                                                       |
| `minnow-activate`                                                             | the tree | `{ item }` | Enter or a click on an item without children.                                                      |

Nothing fires for changes made in code.

### Slots and parts

- `minnow-tree`: the default slot holds the top-level items; part `base`.
- `minnow-tree-item`: its text, icons, and child items go in directly (no `slot` attributes); parts
  `row`, `chevron`, `spacer`, `label`, `busy`, and `group`.

### CSS custom properties

| Token                               | Falls back to                  |
| ----------------------------------- | ------------------------------ |
| `--minnow-tree-fg`                  | `--minnow-color-text`          |
| `--minnow-tree-indent`              | `--minnow-space-6` (24px)      |
| `--minnow-tree-item-padding-block`  | `--minnow-space-1`             |
| `--minnow-tree-item-padding-inline` | `--minnow-space-2`             |
| `--minnow-tree-item-min-size`       | `--minnow-target-size-min`     |
| `--minnow-tree-bg-hover`            | `--minnow-color-surface-hover` |
| `--minnow-tree-bg-selected`         | `--minnow-color-action-bg`     |
| `--minnow-tree-fg-selected`         | `--minnow-color-action-fg`     |
| `--minnow-tree-fg-disabled`         | `--minnow-color-disabled-fg`   |
| `--minnow-tree-chevron-size`        | `--minnow-control-size`        |
| `--minnow-tree-radius`              | `--minnow-radius-control`      |
| `--minnow-tree-focus-ring-color`    | `--minnow-focus-ring-color`    |
| `--minnow-tree-focus-ring-width`    | `--minnow-focus-ring-width`    |
| `--minnow-tree-focus-ring-offset`   | `--minnow-focus-ring-offset`   |

## API: minnow-tree-item

The items' own API (generated from the manifest on the docs site):

| Property   | Attribute  | Type               | Default | Description                                         |
| ---------- | ---------- | ------------------ | ------- | --------------------------------------------------- |
| `open`     | `open`     | `boolean`          | `false` | Its branch is open. Reflects.                       |
| `selected` | `selected` | `boolean`          | `false` | Selected (when the tree has `selection`). Reflects. |
| `disabled` | `disabled` | `boolean`          | `false` | Reachable, but can't be selected or activated.      |
| `branch`   | `branch`   | `boolean`          | `false` | A branch whose children aren't loaded yet.          |
| `busy`     | `busy`     | `boolean`          | `false` | Its children are loading.                           |
| `level`    | none       | `number`           | n/a     | Read-only: 1 for top-level items.                   |
| `items`    | none       | `MinnowTreeItem[]` | n/a     | Read-only: its child items.                         |

Methods: `show()`, `hide()`, and `toggle(force?)` open and close its branch without events.

## Accessibility notes

- **Roles:** a `tree` of `treeitem`s; each branch keeps its children in a `group`, so an item's
  name is its own label (not its children's) and screen readers hear its level. Level, position
  ("2 of 5"), and set size are declared on every item, so every browser reports them the same way.
- **Branches:** open and closed branches are announced as expanded or collapsed; items without
  children have no expanded state. Closed branches' children are hidden from screen readers and
  the keyboard.
- **Focus:** one Tab stop. Closing a branch with focus inside moves focus to the branch; removing
  the focused item moves focus to the item now in its place.
- **Selection:** never follows focus, so people can move freely; Enter, Space, or a click selects.
  Selected items have a solid row in the action color, at least 3:1 against the tree (not color
  alone).
- **Lazy loading:** a `branch` item is announced as collapsed before its children load, and as
  busy while `busy` is set.
- **Name:** `labelledby` (a visible heading) or `label`. An `aria-label` on the element itself
  isn't used.
- **Forced colors:** selected rows use the system highlight colors; the focus outline uses the text
  color; chevrons follow the text color.
- **Reduced motion:** the chevron turns instantly; nothing else moves.

## Known limits

- Vertical trees only; no navigation trees with links as items, no drag to reorder, and no
  virtualization (every item is in the page).
- Items are labels: don't put buttons, links, or fields inside them (use a treegrid for that).
- An item's label is its own text and icons; keep it short and put it before the child items.

## Do and don't

| Do                                                                               | Don't                                                            |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Name every tree with a visible heading (`labelledby`) or `label`.                | Leave a tree unnamed.                                            |
| Use a tree for hierarchies people browse: files, categories, outlines.           | Use a tree for site navigation; use Disclosure or a nested list. |
| Keep item labels short and distinct at the start, so typing a letter finds them. | Start many items with the same words.                            |
| Use `branch` and `busy` for children that load later.                            | Leave an empty branch looking like a file until it loads.        |
| Listen for `minnow-activate` to open files and `minnow-select` for choices.      | Expect events when your code sets `open` or `selected`.          |
| Theme with tokens, and check contrast afterwards.                                | Put controls inside items.                                       |
