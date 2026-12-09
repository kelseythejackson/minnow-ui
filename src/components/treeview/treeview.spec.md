# `minnow-tree` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–L, each the
recommended option). **Requested:** the same day ("build the treeview"). Backlog row 32: "Roving
tabindex, type-ahead, and the open contract for branches", before Treegrid (33), which builds on
it. Element names (`minnow-tree`, `minnow-tree-item`) are proposed in Stage 2.

Items marked **verify** were not confirmed for this draft. Items marked **measured** were tested on
2026-11-30 with Playwright, in Chromium through CDP, on two custom-element models of a small tree
(two root nodes, one with two children):

- **Model A:** each item's host has role `treeitem` through `ElementInternals`. Its label is shadow
  text, and its child items are slotted into a shadow `<div role="group">`.
- **Model B:** each item's host has role `treeitem`, with its label text and child items in the
  light DOM and no group.

`ElementInternals.role = 'treeitem'` and `ariaExpanded` were also checked to set and read back in
Firefox and WebKit. Script: the session scratchpad (`tree-probe.mjs`).

## APG pattern link

- Pattern: [Tree View](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) (read 2026-11-30).
  - A tree is a hierarchical list of nodes. A parent node has children and is open (expanded) or
    closed (collapsed). An end node has no children. A root node has no parent.
  - Single selection or multiple selection (`aria-multiselectable`).
  - Focus is distinct from selection. Selection may follow focus in single selection, and APG
    warns this can hurt; multiple selection never follows focus.
- Examples (read 2026-11-30, last updated 12 August 2025):
  - [File directory, computed properties (1a)](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/examples/treeview-1a/):
    - `ul role="tree"` labeled by a heading, `li role="treeitem"`, and a nested
      `ul role="group"` in each parent;
    - `aria-expanded` on parents only;
    - roving tabindex, starting on the first node;
    - Enter and Space select (`aria-selected` true or false), and selection doesn't follow focus;
    - every key in the table, including type-ahead (it skips nodes inside closed parents) and
      `*`.
    - The browser computes level, position, and set size from the groups. The groups also keep
      children's text out of the parent's name.
  - [File directory, declared properties (1b)](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/examples/treeview-1b/):
    the same, with `aria-level`, `aria-setsize`, and `aria-posinset` declared on every node,
    because computed values may vary between browsers.
  - [Navigation treeview](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/examples/treeview-navigation/):
    - **Caution:** the page itself says a tree is over-engineered for most site navigation, and
      recommends disclosure navigation instead.
    - Each node is an `<a role="treeitem">`, linked to its child `group` by `aria-owns`.
    - Enter and Space follow the link. The current page has `aria-current="page"` (no
      `aria-selected`), and it is always the Tab stop.
    - When focus leaves the tree, the branch holding the current page opens.
    - Focus states use a thicker border rather than transparency, for Windows high contrast, and
      icons use `currentColor`.

## What exists (measured, and in Minnow)

- **No native element is a tree.** Nested `<details>` and lists give disclosure semantics, not a
  tree. Minnow already has Disclosure and Accordion for that, and the APG navigation example points
  site navigation there.
- **Model A works in Chromium (measured):**
  - `treeitem "Fruits" level=1 expanded=true`, then `treeitem "Apple" level=2` and
    `treeitem "Pear" level=2`.
  - The parent's name is its own label only. The shadow `group` around the slot keeps its
    children's text out, as APG's groups do, and gives the children their level.
- **Model B fails (measured):** `treeitem "Fruits Apple Pear"`, with the children's text in the
  parent's name, and the children at `level=1`. Children must sit in a `group`.
- **Firefox and WebKit:** internals roles and states set and read back (**measured**). How those
  engines compute level, position, and set size through a shadow group and slot is **verify**
  (Stage 9). Declaring them (as example 1b does), through `ElementInternals.ariaLevel` /
  `ariaPosInSet` / `ariaSetSize`, would not depend on it.
- **In Minnow already:**
  - `roving-tabindex.ts` (Tabs, Radio Group, Toolbar, Menubar, Carousel), with
    `deepActiveElement`;
  - `type-ahead.ts` (Select, Listbox, Menu Button, Menubar);
  - the open contract (`open-contract.ts`; CLAUDE.md section 6 already lists Treeview for
    branches);
  - Listbox's selection model (single, and multiple with APG's recommended keys);
  - the package-internal hook pattern (`feedArticle`, `slideState`, `submenuLink`) for a parent
    setting state on child elements.

## Roles, states, and properties

| Item            | Value(s)                                                                                                | APG requirement                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Tree            | role `tree`                                                                                             | Required                                                                                                 |
| Name            | `aria-labelledby` a visible label, else `aria-label`                                                    | Required                                                                                                 |
| Node            | role `treeitem`, named by its own label only                                                            | Required                                                                                                 |
| Children        | inside (or owned by) a role `group` that belongs to their parent                                        | Required; also keeps children out of the parent's name                                                   |
| Expanded        | `aria-expanded` `true` / `false` on parent nodes only; never on end nodes                               | Required                                                                                                 |
| Selection       | `aria-selected` (or `aria-checked`, never both): `true` / `false` on selectable nodes; absent on others | When nodes are selectable; APG suggests checked for multi, selected for single, one convention site-wide |
| Multiple        | `aria-multiselectable="true"` on the tree                                                               | For multiple selection                                                                                   |
| Level, position | `aria-level`, `aria-setsize`, `aria-posinset` on every node                                             | Required when the DOM doesn't hold the whole tree; otherwise computed                                    |
| Orientation     | `aria-orientation="horizontal"` when horizontal                                                         | Optional                                                                                                 |
| Current page    | `aria-current="page"` (navigation tree)                                                                 | Navigation example                                                                                       |

## Keyboard

Vertical tree (a horizontal tree swaps the arrows).

| Key                | Action                                                                                                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab                | Into the tree, on the selected node (single), the first selected (multiple), else the first node; out of the tree                                                                                                |
| Right Arrow        | Closed parent: opens it, focus stays. Open parent: to its first child. End node: nothing                                                                                                                         |
| Left Arrow         | Open parent: closes it. Child (end node or closed parent): to its parent. Root end node or closed root: nothing                                                                                                  |
| Down / Up Arrow    | Next / previous visible node; nothing opens or closes                                                                                                                                                            |
| Home / End         | First / last visible node                                                                                                                                                                                        |
| Enter              | The node's default action: open or close a parent, select (when selection doesn't follow focus), or follow a link                                                                                                |
| Type-ahead         | The next visible node whose name starts with the typed text (recommended; strongly over 7 root nodes)                                                                                                            |
| `*` (optional)     | Opens every closed sibling of the focused node; focus stays                                                                                                                                                      |
| Multiple selection | Space toggles; Shift + Down / Up (optional) move and toggle; Shift + Space (optional) selects a range; Control + Shift + Home / End (optional); Control + A (optional). The alternative model as Listbox records |

## Focus rules

- One Tab stop: roving tabindex over the nodes. The tree container isn't focusable (the
  examples). The alternative is `aria-activedescendant`.
- Closing a parent while focus is inside it moves focus to that parent (CLAUDE.md 3.5, and the
  open contract's "focus inside the content when it closes" rule).
- A removed focused node gives focus to the next visible node, else the previous, else the
  parent.
- Navigation tree: the current page is always the Tab stop, and its branch opens when focus leaves
  (the example).

## Flagged risks

| Source (section 5 row or "new")            | Difficulty                                                                                                                                                                           | Mitigation (Stage 2 decides)                                                                                                                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| new: names and groups                      | A node's name from content would include its children (Model B, **measured**); children need a `group` for their level                                                               | Model A: the label in the item's shadow root (from a `label` attribute or a label slot), and child items slotted into a shadow `role="group"`, rendered only for parents (the probe rendered empty groups on end nodes too)  |
| new: label markup vs child items           | An item's own content (text, an icon) and its child items are both light-DOM children                                                                                                | Manual slot assignment (as Radio Group): child items to the group's slot, everything else to the label slot, with no `slot` attributes written on the author's elements; or a `label` attribute plus a `label` slot; Stage 2 |
| All (roving over shadow hosts)             | The host is the treeitem, so it is the focusable element; a host without `delegatesFocus` given `tabindex="0"` is focused itself (here, wanted)                                      | Rove the hosts' `tabindex` with `roving-tabindex.ts`; no `delegatesFocus`                                                                                                                                                    |
| new: level, position, set size             | Computed through shadow groups is measured only in Chromium; engines may differ (APG 1b's reason)                                                                                    | Declare `ariaLevel`, `ariaPosInSet`, and `ariaSetSize` on every item's internals from the tree's structure (CDP doesn't report the last two, as for Feed: assert the internals, confirm in Stage 9); or rely on computation  |
| Open-state components                      | Each parent node is an open/close state: the open contract's cancelable events, `open` reflecting, focus moved out of a closing branch                                               | `OpenContractMixin` on each item (`open`); `minnow-before-open` / `minnow-open` / … bubble from the item, so one listener on the tree sees every branch; focus inside a closing branch goes to the parent                    |
| new: hidden descendants                    | Children of a closed parent must leave the accessibility tree and the Tab order, and the keys and type-ahead must skip them                                                          | The shadow group is `hidden` while closed; the tree's "visible nodes" list walks only open branches                                                                                                                          |
| Type-ahead                                 | Matching on visible nodes only, by name                                                                                                                                              | `type-ahead.ts` over the visible nodes' labels                                                                                                                                                                               |
| new: selection model                       | None, single (with or without selection following focus), multiple; `aria-selected` vs `aria-checked`; parents' checked state with checkboxes (mixed) is a different widget behavior | Reuse Listbox's model (single / multiple with APG's recommended keys, `aria-selected`) or a selection-free tree; tri-state checkbox trees out of scope; Stage 2                                                              |
| new: navigation trees                      | APG discourages trees for site navigation; its example puts the treeitem role on an `<a>`, which a Minnow item can't be                                                              | Out of scope (Disclosure navigation instead), or an `href` on items with `aria-current` through internals and Enter following the link; Stage 2                                                                              |
| All (child upgrade order, slotted content) | Items inserted with the tree connect before they upgrade; items added, removed, or moved later (lazy loading)                                                                        | `customElements.upgrade(this)`; a `MutationObserver` on the tree (subtree) recomputes structure, levels, and the Tab stop                                                                                                    |
| new: lazy children                         | A parent whose children load on first open must be announced as a parent (`aria-expanded="false"`) before it has child items                                                         | An item attribute meaning "has children" (for example `branch` or `lazy`) and the open contract's `minnow-open` to load them; `aria-busy` while loading; Stage 2                                                             |
| new: `*` and many branches                 | Opening every sibling at once fires an event per branch                                                                                                                              | Each opened sibling fires its own `minnow-open` (cancelable before-events skip that sibling); Stage 2                                                                                                                        |
| All (testing)                              | CDP doesn't report `aria-posinset` / `aria-setsize` (Feed); `ariaSnapshot` doesn't see internals roles                                                                               | Assert internals values; CDP for name, role, level, expanded, selected; Stage 9 for the rest                                                                                                                                 |
| Forced colors, motion                      | Focus and selection must show in forced colors without transparency tricks; the expand chevron must follow the text color; rotating chevrons animate                                 | A border or outline for focus, Highlight for selection, `currentColor` chevrons; the rotation over the motion token (0s under reduced motion)                                                                                |
| Naming (CLAUDE.md section 2)               | `minnow-tree-item` follows `minnow-<parent>-<child>`; Treegrid (33) may reuse items                                                                                                  | `minnow-tree` and `minnow-tree-item`; no exception needed now                                                                                                                                                                |

## Semantics placement (Stage 2 proposes decisions C, D)

- No native element is a tree, so roles and states go on the hosts through `ElementInternals`
  (CLAUDE.md 3.3, second branch):
  - `tree` on `<minnow-tree>`, with its name and `aria-multiselectable`;
  - `treeitem` on each `<minnow-tree-item>`, with `aria-expanded` on parents, `aria-selected`
    when selectable, and optionally `aria-level` / `aria-posinset` / `aria-setsize`.
- Each item's shadow root holds its visible row (the label and a chevron for parents) and, for
  parents, a `role="group"` element around the slot of child items (measured to give the right
  level and name in Chromium).
- The items' hosts are the focusable nodes (roving `tabindex` on the hosts).
- Nothing as `role` / `aria-*` attributes on any host.

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Elements.** **`<minnow-tree>` (class `MinnowTree`) holding `<minnow-tree-item>`s (class
  `MinnowTreeItem`), with child items nested inside their parent item**, mirroring the tree's
  shape. Alternative: a data API (items as a property), which loses plain-HTML authoring.
- **B. An item's label.** **Manual slot assignment, as Radio Group:** an item's child
  `minnow-tree-item`s go to its group's slot, and everything else (text, an icon) goes to its label
  slot. No `slot` attributes are written on the author's elements.
  `<minnow-tree-item>Fruits<minnow-tree-item>Apple</minnow-tree-item></minnow-tree-item>` reads
  naturally. Alternative: a `label` attribute (plain text only).
- **C. Model A (measured).** **Each item's host has `treeitem` through `ElementInternals`. Its
  shadow root holds the row (a chevron for parents, then the label slot) and, for parents only, a
  `<div role="group">` around the child slot**, `hidden` while closed. Children's text stays out of
  the parent's name, and closed branches leave the accessibility tree and the Tab order.
- **D. Level, position, and set size.** **Declared on every item through `ElementInternals`
  (`ariaLevel`, `ariaPosInSet`, `ariaSetSize`), computed by the tree from its structure** (APG
  1b), so every engine gets them whatever it computes through shadow groups.
- **E. Branches.** **Each item has the open contract (`open`, reflected; `show()`, `hide()`,
  `toggle()`). User changes fire cancelable `minnow-before-open` / `minnow-before-close` and then
  `minnow-open` / `minnow-close` from the item, bubbling, so one listener on the tree sees every
  branch.**
  - Right and Left open and close.
  - A click on the chevron toggles.
  - `*` opens every closed sibling, each through its own events (a canceled one stays closed).
  - Focus inside a closing branch moves to its parent.
- **F. Selection.** **`selection="none"` (the default), `"single"`, or `"multiple"` on the tree.**
  - **Single:** Enter, Space, or a click selects, and selection doesn't follow focus (APG's
    examples).
  - **Multiple:** Listbox's model with APG's recommended keys (Space toggles; Shift + Up / Down
    move and select; Shift + Space selects a range; Control or Command + Shift + Home / End;
    Control or Command + A selects all, or none). A click toggles, and Shift + click selects a
    range.
  - `aria-selected` is `true` or `false` on selectable items and absent with `none`. There's no
    `aria-checked` and no tri-state checkbox tree.
  - Alternative: single selection follows focus (an option, as Listbox's `activation`).
- **G. Default action and events.**
  - **Enter or a click on a parent** toggles it (and selects it in single or multiple mode, as
    above).
  - **On an end node,** Enter or a click selects it (when selectable) and fires
    **`minnow-activate`** (`{ item }`), the hook for "open this file".
  - **Selection changes** from the user fire **`minnow-select`** (`{ item }`, the item acted on).
    The page reads `selectedItems` for the whole set. The name is shared with Tabs, Menu Button,
    Carousel, and Combobox (CLAUDE.md 5, event typing), so Tree exports its own detail type.
  - Nothing fires for changes made in code.
- **H. Disabled items.** **`disabled` on an item keeps it focusable (so it can be found) but it
  can't be selected or activated, and it is exposed as `aria-disabled`.** Its branch can still
  open and close. Alternative: skipped by the keys (as Listbox's disabled options).
- **I. Lazy children.** **`branch` on an item marks it a parent before it has child items**
  (`aria-expanded="false"`, a chevron). The page loads the children on `minnow-open`, setting
  `busy` while it loads (`aria-busy` and a loading indicator). An open branch that is still empty
  shows nothing extra.
- **J. Name.** **`label` (an invisible name) or `labelledby` (the ID of a visible heading in the
  same tree)** on `<minnow-tree>`, as Toolbar and Carousel.
- **K. Out of scope.** **A horizontal tree, navigation trees with links as nodes** (APG warns
  against them; the docs point to Disclosure), interactive content inside items (APG: a tree's
  nodes aren't containers for controls; that is a treegrid), drag to reorder, and virtualization
  (the declared levels and positions make it possible later).
- **L. Indentation and look.** **Indent by level, from a token
  (`--minnow-tree-indent` × (level − 1)). Parents get a chevron (`currentColor`, rotated when open,
  eased over the motion token, so 0s under reduced motion), and end nodes a spacer of the same
  width.** Selected rows have the selected background plus a bar at their inline-start edge (as
  Select). Keyboard focus draws an outline on the row.

## API (approved 2026-11-30)

```html
<minnow-tree label="Files" selection="single">
  <minnow-tree-item open>
    Documents
    <minnow-tree-item>Report.pdf</minnow-tree-item>
    <minnow-tree-item branch>Archive</minnow-tree-item>
  </minnow-tree-item>
  <minnow-tree-item>Notes.txt</minnow-tree-item>
</minnow-tree>
```

### `<minnow-tree>` properties and attributes

| Property        | Attribute    | Type                               | Default  | Reflects | Description                                                     |
| --------------- | ------------ | ---------------------------------- | -------- | -------- | --------------------------------------------------------------- |
| `label`         | `label`      | `string`                           | none     | No       | Invisible name, when there is no visible heading (J)            |
| `labelledby`    | `labelledby` | `string`                           | none     | No       | The ID of a visible heading in the same tree; wins over `label` |
| `selection`     | `selection`  | `'none' \| 'single' \| 'multiple'` | `'none'` | Yes      | F                                                               |
| `items`         | none         | `MinnowTreeItem[]`                 | n/a      | n/a      | Read-only: every item, in tree order                            |
| `selectedItems` | none         | `MinnowTreeItem[]`                 | n/a      | n/a      | Read-only: the selected items, in tree order                    |

Methods: `expandAll()` and `collapseAll()` (no events).

### `<minnow-tree-item>` properties and attributes

| Property   | Attribute  | Type               | Default | Reflects | Description                                                      |
| ---------- | ---------- | ------------------ | ------- | -------- | ---------------------------------------------------------------- |
| `open`     | `open`     | `boolean`          | `false` | Yes      | Its branch is open (open contract, E); ignored on end nodes      |
| `selected` | `selected` | `boolean`          | `false` | Yes      | Selected (with the tree's `selection`); setting it fires nothing |
| `disabled` | `disabled` | `boolean`          | `false` | Yes      | Focusable, but can't be selected or activated (H)                |
| `branch`   | `branch`   | `boolean`          | `false` | Yes      | A parent before it has child items (lazy children, I)            |
| `busy`     | `busy`     | `boolean`          | `false` | Yes      | Its children are loading (`aria-busy`, an indicator)             |
| `level`    | none       | `number`           | n/a     | n/a      | Read-only: 1 for root items                                      |
| `items`    | none       | `MinnowTreeItem[]` | n/a     | n/a      | Read-only: its child items                                       |

Methods: `show()`, `hide()`, `toggle(force?)` (open contract, no events).

### Events

| Event                                                                         | On       | Detail     | Fired when                                                      |
| ----------------------------------------------------------------------------- | -------- | ---------- | --------------------------------------------------------------- |
| `minnow-before-open` / `minnow-open` / `minnow-before-close` / `minnow-close` | the item | `{ open }` | The user opens or closes a branch (bubbles: listen on the tree) |
| `minnow-select`                                                               | the tree | `{ item }` | The user changes the selection (F)                              |
| `minnow-activate`                                                             | the tree | `{ item }` | Enter or a click on an end node (G), after any selection change |

All bubble and are composed; only the before-events are cancelable.

### Slots and parts

- **`minnow-tree`:**
  - slot: (default) for root items;
  - part: `base`.
- **`minnow-tree-item`:**
  - slots: (default, assigned manually) for its label content, and its child items, which go to
    the group (B);
  - parts:
    - `row` (the visible line: indentation, focus and selection styling);
    - `chevron` (parents only);
    - `spacer` (end nodes);
    - `label`;
    - `busy` (the loading indicator);
    - `group` (the child container).

### Tokens

`--minnow-tree-indent` (`--minnow-space-6`, 24px, the chevron's width), `--minnow-tree-item-padding-block` /
`-inline` (`--minnow-space-1` / `--minnow-space-2`), `--minnow-tree-item-min-size`
(`--minnow-target-size-min`), `--minnow-tree-fg` (`--minnow-color-text`), `--minnow-tree-bg-hover`
(`--minnow-color-surface-hover`), `--minnow-tree-bg-selected` / `-fg-selected`
(`--minnow-color-selected-bg` / `-fg`), `--minnow-tree-indicator-color` / `-width`
(`--minnow-color-action-bg` / `--minnow-indicator-width`), `--minnow-tree-fg-disabled`
(`--minnow-color-disabled-fg`), `--minnow-tree-chevron-size` (`--minnow-control-size`),
`--minnow-tree-radius` (`--minnow-radius-control`), `--minnow-tree-focus-ring-*`
(`--minnow-focus-ring-*`), and the chevron's rotation over `--minnow-motion-duration-short`.

### Semantics

- **Tree host:** `tree` with its name (`ariaLabel`, or `ariaLabelledByElements` → the heading),
  and `ariaMultiSelectable` with `multiple`.
- **Item host:**
  - `treeitem`;
  - `ariaExpanded` (parents and `branch` items only);
  - `ariaSelected` (`selection` other than `none`);
  - `ariaDisabled`;
  - `ariaBusy`;
  - `ariaLevel`, `ariaPosInSet`, `ariaSetSize` (D);
  - roving `tabindex`.
- **Item shadow:** `<div part="row">` with the chevron (`aria-hidden`), the label slot, and the busy
  indicator (`aria-hidden`; the state is `aria-busy`); for parents, `<div part="group"
role="group">` around the child slot, `hidden` while closed.
- **The tree's roving and selection state** reaches items through a package-internal hook (as
  `slideState`), so items expose no public setters for level and position.
- Nothing as `role` / `aria-*` attributes on any host.

### Keyboard summary

| Key                     | Action                                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| Tab                     | Into the tree: the selected item (first selected), else the first item; then out                            |
| Down / Up               | Next / previous visible item                                                                                |
| Right                   | Closed parent: open (events). Open parent: first child. End node: nothing                                   |
| Left                    | Open parent: close (events). Otherwise: to the parent (root: nothing)                                       |
| Home / End              | First / last visible item                                                                                   |
| Enter                   | Parent: toggle (and select if selectable). End node: select (if selectable), `minnow-activate`              |
| Space                   | Single: select. Multiple: toggle                                                                            |
| Type-ahead              | Next visible item whose label starts with the typed text                                                    |
| `*`                     | Open every closed sibling (each through its events); focus stays                                            |
| Multiple selection keys | Shift + Down / Up, Shift + Space, Control / Command + Shift + Home / End, Control / Command + A (Listbox's) |

## Stage 3 results (2026-11-30)

- **Files:**
  - `treeview.ts`: `MinnowTree`, registered as `minnow-tree`; it re-exports the item.
  - `tree-item.ts`: `MinnowTreeItem`, registered as `minnow-tree-item`.
  - `treeview.styles.ts`: host display and `[hidden]` for both, and a closed group hidden.
  - `treeview.test.ts`: one smoke test.
  - Exports: from `src/index.ts` (both classes, `MinnowTreeSelection`, and
    `MinnowTreeItemEventDetail`), and as `minnow/treeview` in `package.json`. The folder is
    `treeview` (the backlog's name), and the elements are `minnow-tree` and `minnow-tree-item`
    (decision A).
- **Classes:**
  - Every property in the API is typed, with JSDoc for the manifest.
  - **Tree:** `label`, `labelledby`, and `selection` (other values read as `none`, reflected);
    `items` (depth first) and `selectedItems`; `expandAll()` and `collapseAll()` (no events).
  - **Item:** the open contract (`open`, `show()`, `hide()`, `toggle()`), plus `selected`,
    `disabled`, `branch`, and `busy` (all reflected), and the read-only `level` and `items`.
  - Roles are set through `ElementInternals` in module functions (`tree`, `treeitem`).
  - `customElements.upgrade(this)` runs in the tree's `connectedCallback`.
- **Item shadow root** (decisions B, C):
  - Manual slot assignment: text and non-item elements go to the `label` slot, and child items
    go to the `items` slot. A `MutationObserver` on the item's child list re-assigns.
  - Render: `<div part="row">`, holding the chevron (parents) or a spacer (end nodes), the label,
    and the busy indicator; then, for parents only, `<div part="group" role="group">`, `hidden`
    while closed.
  - Roving focus, keys, declared levels, and selection come in Stages 4 and 5.
- **Checks:**
  - Typecheck (after filtering the label nodes to `Element | Text`, which `assign()` takes) and
    ESLint are clean.
  - `npm run build` emits `dist/components/treeview/`.
  - The manifest lists `minnow-tree` (3 attributes, `minnow-select` and `minnow-activate`, 1
    part) and `minnow-tree-item` (5 attributes, the 4 open-contract events, 6 parts).
    `isParent` is `@internal`.
  - The smoke test passes in Chromium, Firefox, and WebKit. It covers registration, item order,
    slot assignment, levels, parents, the defaults, the `selection` fallback, `collapseAll()`,
    and `expandAll()`.

## Stage 4 results (2026-11-30)

- **Tree (C, J):**
  - Role `tree` through internals.
  - Its name is `labelledby`'s heading (`ariaLabelledByElements`, found in the tree's own root),
    else `label` (`ariaLabel`); `labelledby` wins.
  - `ariaMultiSelectable` is set only with `selection="multiple"`.
  - A `MutationObserver` on the tree (child list, subtree) re-syncs the structure when items are
    added, removed, or moved.
- **Items (C):** role `treeitem` through each item's own internals, which are now private. On
  every update the item sets:
  - `ariaExpanded` on parents and `branch` items only (never on end nodes), following `open`;
  - `ariaSelected` (`true` / `false`) only while the tree has selection;
  - `ariaDisabled` and `ariaBusy`.

  The busy indicator is `aria-hidden`; `aria-busy` carries the state. An item that gains child
  items becomes a parent (a group, a chevron, and `aria-expanded`).

- **Declared structure (D):**
  - A package-internal hook, `treeItemState` (a symbol, as Carousel's `slideState`), lets the tree
    give every item its `ariaLevel`, `ariaPosInSet`, and `ariaSetSize` from the DOM's shape, plus
    whether it is selectable.
  - It writes only what differs, and updates when items move.
- **Single selection (F):**
  - An item selected in code or markup tells its tree through a package-internal, bubbling,
    non-composed event (`TREE_ITEM_SELECT_EVENT`), and the tree deselects the others.
  - With several `selected` attributes in markup, the last one wins.
  - Switching from `multiple` to `single` keeps the last selected item.
- **Chromium tree, through CDP** (`cdp-tree.mjs` in the session scratchpad):
  - `tree "Project files"` (named by `labelledby`), `multiselectable`.
  - `treeitem "Documents" level=1 expanded=true selected=false`: the name is its own label only.
  - `treeitem "Images" level=1 expanded=false`, with its child "Cat.png" absent (the closed
    branch's group is hidden).
  - `treeitem "Notes.txt" disabled`.
  - `group`, holding `treeitem "Report.pdf" level=2 selected=true` and
    `treeitem "Archive" level=2 expanded=false busy`.
  - CDP doesn't report position and set size (CLAUDE.md section 5); the tests assert the
    internals.
- **Tests:** 13, passing in Chromium, Firefox, and WebKit. They cover:
  - axe in 6 states;
  - one test per row of the roles table: tree, name, node, children, expanded, selection
    (`none` / single / multiple), level / position / set size (including moved items), disabled
    and busy;
  - host semantics (no `role` / `aria-*` attributes on any host);
  - an item becoming a parent.

## Stage 5 results (2026-11-30)

- **Roving focus:**
  - The item hosts are the focusable nodes (`setRovingStop` from `roving-tabindex.ts`), with one
    stop: on first sync, the first selected visible item, else the first item.
  - Focus landing on an item (a key, a click, `focus()`) makes it the stop.
  - `visibleItems` (public, read-only) walks only open branches, so the keys and type-ahead skip
    hidden items, which are also out of the Tab order because their group is `hidden`.
- **Keys** (one `keydown` listener on the tree; the item is the innermost in the event's path),
  each tested with real keys in three engines:
  - **Down / Up:** next and previous visible item, with no wrap.
  - **Right:** opens a closed parent (focus stays), then moves to its first child; nothing on an
    end node.
  - **Left:** closes an open parent; otherwise moves to the parent; nothing on a closed root.
  - **Home / End:** the first and last visible item.
  - **Enter:** the default action (see below).
  - **Space:** selects (single) or toggles (multiple); Shift + Space selects the range from the
    anchor.
  - **Shift + Down / Up:** move and select (multiple).
  - **Control or Command + Shift + Home / End:** select to the first or last visible item and
    move there.
  - **Control or Command + A:** selects all enabled items, or none when all are selected.
  - **`*`:** opens every closed sibling, each through its own events; focus stays.
  - **Type-ahead:** `type-ahead.ts` over the visible items' own label text (`labelText`,
    `@internal`), not their children's.
  - Alt combinations are left to the page.
- **Branches (E):**
  - User opening and closing go through a package-internal hook, `treeItemRequestOpen`, which
    calls the item's `requestOpen()`. So `minnow-before-open` / `minnow-before-close` are
    cancelable, and `minnow-open` / `minnow-close` bubble from the item. A canceled open keeps
    the branch closed (tested).
  - A branch closing with focus inside gives focus to its item, detected in `willUpdate` before
    the group is hidden (the open-state rule in CLAUDE.md section 5). This covers keys and code
    (`hide()`).
- **Selection and default action (F, G):**
  - **Enter** runs the default action. In single selection it selects the item first. Then a
    parent opens or closes, and an end node fires `minnow-activate`.
  - **Clicks:** a click on the chevron only toggles the branch. A click elsewhere on the row
    focuses the item and runs the default action: single selection selects, and multiple
    selection toggles (Shift: the range from the anchor).
  - Selection never follows focus.
  - `minnow-select` (`{ item }`) fires only when the selection changed, after the change.
  - Disabled items are focusable, but are never selected or activated.
  - Code (`open`, `selected`, `show()`, `expandAll()`) fires nothing (tested).
  - `minnow-activate` is declared in `HTMLElementEventMap`. `minnow-select` keeps Tabs' entry, so
    tests cast through `unknown` (CLAUDE.md section 5, event typing).
- **Removed focused item:** the item now in its place among the visible items takes focus, else
  the last.
- **Found:** the chevron's SVG had no size, so the rows were huge and pointer tests missed (Chromium
  and WebKit). The row's flex layout and the chevron and spacer size (`--minnow-control-size`) were
  added now, and the test file loads `tokens.css` (CLAUDE.md section 5, testing row).
- **Tests:** 31 (18 new) pass in Chromium, Firefox, and WebKit.

## Stage 6 results (2026-11-30)

- **Styles** (`treeview.styles.ts`): every value is a component token with a semantic fallback.
  System colors appear only as token values in the forced-colors block, plus one
  `forced-color-adjust` (below). Logical properties only.
  - **Rows:** indented by `--minnow-tree-indent` × (level − 1). The tree gives each item its depth
    through `treeItemState`, and the item puts it on its row as `--_depth`. Rows are at least
    24px tall, with token padding and rounded corners. A pointer cursor is used, and text isn't
    selectable on rows.
  - **Chevron:** parents get one, end nodes a spacer of the same size, so labels line up (tested:
    24px per level, siblings aligned). It points to the inline end when closed and down when
    open, mirrored in right-to-left. It turns over the short motion token, which is 0s under
    reduced motion.
  - **States:**
    - **Hover:** tints the row (devices that hover).
    - **Selected:** the selected background and text, plus a bar at the row's inline-start
      edge, only while the tree has selection (the item's `:state(selectable)`, set through the
      hook).
    - **Keyboard focus:** an outline on the row, not around the item's open subtree. The host's
      own outline is removed only because the row draws its replacement.
    - **Disabled:** the disabled color and the default cursor.
    - **Busy:** a static three-dot indicator, with no animation.
- **Tokens:** 16 `--minnow-tree-*` tokens, all documented with `@cssprop` on the item (and
  `--minnow-tree-fg` on the tree too), matching the styles exactly (checked).
- **Contrast** (tested in light and dark): selected text is at least 4.5:1 on the selected
  background, and the focus outline is at least 3:1 against the surface.
- **Found in the screenshots, and fixed:** in Chromium's forced colors, the selected row's label
  was invisible. Chromium paints its text backplate (Canvas) behind the HighlightText label. The
  selected row now has `forced-color-adjust: none`, since its colors are already system colors.
  Tested where `forced-color-adjust` exists, and re-shot. (Select and Listbox use Highlight rows
  too; whether they show the same backplate in Chromium is worth checking in their Stage 9 passes.)
- **Screenshots:** the session scratchpad has `tree-{chromium,firefox,webkit}-{light,dark,forced,
rtl}.png`. Each shows three levels: open, closed, and `branch` busy items, a selected item, a
  disabled item, and keyboard focus on "2024". All are as described.
  - The first set had no focus ring because the first Tab went to the docs site's dev toolbar.
    The re-shoot focuses an item first.
- **Tests:** 7 styling tests (38 in all), passing in Chromium, Firefox, and WebKit. They cover:
  - indentation, row height, and alignment;
  - the chevron (closed, open, right-to-left, reduced motion);
  - selected colors only with selection, the bar, and contrast in both schemes;
  - the row-only focus outline and its contrast;
  - hover and disabled;
  - the static busy indicator;
  - forced colors, including the backplate opt-out.

## Stage 7 results (2026-11-30)

- **Tests:** 47 in `treeview.test.ts`, passing in Chromium, Firefox, and WebKit.
  - The full suite passes: 1953 tests per engine, with Firefox's 2 known drag skips.
  - ESLint is clean. Prettier reports only the two `.impeccable/` files, which were already
    modified and aren't part of this work.
- **Added in this stage (9 tests):**
  - reflection (the tree's `selection`; the item's `open`, `selected`, `disabled`, `branch`, and
    `busy`; `label` and `labelledby` not reflected);
  - the event shapes;
  - lazy children end to end: a `branch` opens with its event, the page sets `busy` and adds a
    child, the child is reachable with level 2, and `aria-busy` clears;
  - Right on an open, still-empty branch and Left on a root end node doing nothing;
  - a disabled parent still opening (and not being selected);
  - Tab out and Shift + Tab back to the item that had focus;
  - axe in 3 more states while in use (focused deep, a multiple range, right-to-left);
  - two independent trees;
  - reconnecting.
- **Roles, states, and properties table → tests:**

| Row             | Test(s)                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------- |
| Tree            | "Tree: role tree through internals…"; CDP in Stage 4                                               |
| Name            | "Name: label, or labelledby a visible heading…"                                                    |
| Node            | "Node: role treeitem on each item host, named by its own label only"; CDP                          |
| Children        | "Children: a shadow role group (parents only)…"; "An item that gains children becomes a parent…"   |
| Expanded        | "Expanded: aria-expanded on parents (and branch items) only…"; the Right / Left / `*` tests        |
| Selection       | "Selection: aria-selected true / false…"; "Selection (single)…"; the selection key and click tests |
| Multiple        | "Multiple: aria-multiselectable only with…"; the multiple-selection key and click tests            |
| Level, position | "Level, position, set size: declared on every item…"; the lazy-children test (level 2)             |
| Orientation     | Not used (decision K: vertical only)                                                               |
| Current page    | Not used (decision K: no navigation trees)                                                         |

- **Keyboard summary → tests:** every row has a test with real keys:
  - Tab (in, out, and back);
  - Down / Up, Right, Left, Home / End;
  - Enter (parent, end node, single selection, a disabled parent);
  - Space (single and multiple), type-ahead, `*`;
  - the multiple-selection keys (Shift + Down, Shift + Space, Control / Meta + Shift + Home /
    End, Control / Meta + A).
- **Form tests:** not applicable (no form value).

## Stage 8 results (2026-11-30)

- **JSDoc:** both elements document every attribute, property, event, slot, part, and token. The
  manifest lists `minnow-tree` (3 attributes, `minnow-select` and `minnow-activate`, 1 part, 1
  token) and `minnow-tree-item` (5 attributes, the 4 open-contract events, 6 parts, 16 tokens).
  The hooks (`treeItemState`, `treeItemRequestOpen`), `isParent`, and `labelText` are
  `@internal`.
- **`treeview.docs.md`:**
  - **Usage:** nested items, with an item's own text as its label.
  - **When not to use a tree:** site navigation (use Disclosure), one level (use Listbox), rows
    with controls (use a treegrid).
  - **7 runnable examples:**
    - default, with `minnow-activate`;
    - single selection, with `minnow-select`;
    - multiple selection, with a disabled item;
    - lazy children with `branch` and `busy`;
    - `expandAll()` / `collapseAll()` with a `labelledby` heading;
    - right-to-left;
    - themed.
  - **Reference:** a keyboard table, the API (the tree, then an `## API: minnow-tree-item`
    section), accessibility notes, known limits, and do / don't.
- **Site tooling (a small change):**
  - `site/scripts/sync-content.mjs` assumed every entry's element is `minnow-<name>`. The tree's
    entry is `treeview`, and its element is `minnow-tree`, so the build failed.
  - An entry can now name its element with `tag`, falling back to `minnow-<name>` as before. It
    is used for the API section and the "what it promises" line.
  - The item gets its own `## API: minnow-tree-item` section, which the sync already generates
    from the manifest. Carousel and Radio Group keep their sub-elements' tables inside `## API`,
    where the site drops them.
- **Site:**
  - a Content entry ("Tree view", `tag: 'minnow-tree'`) before Window Splitter in
    `site/src/data/components.mjs` (summary, keys, semantics), removed from the planned list;
  - a line-art illustration (a chevron, a guide line, and a highlighted child row);
  - the home page now says "Thirty built, three planned".
  - After restarting the docs server, all 7 trees render on `/components/treeview/` with the
    right Tab stop (the selected item where there is one). In the lazy example, Right on "2024"
    opened it, set it busy, then showed three months with busy cleared. This page load's
    requests all returned 200. Errors left in the tab's log were from loads before the restart.
- **Changeset:** `.changeset/treeview.md` (minor).
- **Checks:** `npm run docs:build` builds 42 pages, with only the existing warnings.
  `npm run build` succeeds. ESLint and Prettier are clean for these files.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 isn't done, so Stage 10 can't start (CLAUDE.md section
7). This dry run takes the section 8 checklist early, to find gaps before the review.

Checks run:

- `npm run typecheck`: clean.
- `npm run lint`: clean for Minnow's files. Prettier warns only about the two `.impeccable/`
  design-tool files.
- `npm run build`: succeeds.
- `npm run docs:manifest`: gives the same file twice.
- The full `npm test`: Chromium and WebKit pass 1953. Firefox passes 1950, with the two native drag tests skipped and **1
  failure: Menubar's type-ahead test**, which Tree view doesn't touch. Run alone three times,
  Menubar passes all 74 tests in all three engines each time. The test waits 600ms against
  type-ahead's 500ms reset, which leaves little margin under full-suite load, so it is a timing
  flake worth widening (a Menubar follow-up, not part of this build).
  - An earlier full run stalled past 10 minutes and was stopped by the app. The next run finished
    in 35 seconds, so the cause is unknown; it may have been machine load.

| Checklist item (CLAUDE.md section 8)                                                | Status          | Evidence or gap                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met             | The APG Tree View pattern and its three examples; decisions A–L approved. No change from the approved API. The scope left out (horizontal trees, navigation trees, controls in items) is listed with reasons               |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met             | No native tree: the roles and states are on the hosts through `ElementInternals`, and each branch's children sit in a shadow `group`. Nothing is on any host as an attribute (tested). Chromium's tree via CDP matches APG |
| Every APG key is implemented and tested                                             | Met             | Every row of the keyboard table, including type-ahead, `*`, and the multiple-selection keys, with real key events in three engines                                                                                         |
| Focus is visible, never lost, and restored where required                           | Met             | The row-only focus outline (tested, with contrast). A branch closing around focus focuses its item, and a removed focused item gives focus to the next. Tab returns to the last focused item                               |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met             | 9 axe runs in three engines: none / single / multiple selection, a closed branch, disabled and busy, `labelledby`, focused deep, a multiple range, right-to-left                                                           |
| Screen reader results recorded for the full matrix                                  | **Open**        | Stage 9: the plan and `demos/treeview-example.html` are ready, and every result cell is empty. The pass settles declared levels in Firefox and WebKit, `aria-busy`, and the right-to-left arrow question                   |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met             | 16 `--minnow-tree-*` tokens, documented and matching the styles; 6 parts on the item and 1 on the tree; forced colors (including the backplate fix), RTL, and reduced motion tested                                        |
| Works in plain HTML with no framework; form behavior tested                         | Partly          | Not form-associated. The docs examples run in plain HTML on the docs site; the test page is run in Stage 9                                                                                                                 |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met             | Both elements are in `custom-elements.json`. 7 examples cover no selection, single, multiple with a disabled item, lazy and busy, script control with `labelledby`, RTL, and tokens                                        |
| No breaking change without a changelog entry                                        | Met             | New components; `.changeset/treeview.md` (minor). The site sync's new `tag` field is additive                                                                                                                              |
| Section 5 updated with any new difficulty                                           | **Met (fixed)** | CLAUDE.md diff applied 2026-12-01 (sections 2, 5, and 6)                                                                                                                                                                   |

**Proposed CLAUDE.md changes** (diff in the session scratchpad, `tree-claude.diff`; applied 2026-12-01):

1. **Section 2, naming:** a note that Tree view's folder and files are `treeview` and its
   elements `minnow-tree` and `minnow-tree-item` (decision A), with the site entry's `tag`.
2. **Section 5:**
   - **A new Tree view row:** names from content including children; level through a shadow
     `group`; manual slot assignment for labels and children; declared level, position, and
     set size through a hook; roving on the item hosts; focus when a branch closes around it.
   - **The forced colors row:** Chromium's text backplate hides HighlightText on an author's
     Highlight row; such rows set `forced-color-adjust: none`. Select's and Listbox's Highlight
     rows are flagged for their Stage 9.
   - **The docs tooling row:** the site sync's `tag` for entries whose element isn't
     `minnow-<name>`, and `## API: minnow-<tag>` sections for sub-elements.
3. **Section 6, open contract:** a tree's `minnow-tree-item` joins the list.

**Also open for the reviewer to accept:**

- the package-internal hooks (`treeItemState`, `treeItemRequestOpen`) and the internal
  selection event;
- the public read-only `visibleItems`, which wasn't in the approved API table but is documented
  (it is what the keys walk);
- the sync script change;
- the busy indicator being static.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`; `dist/` was rebuilt
   2026-11-30).
2. `demos/treeview-example.html` was generated on 2026-11-30 from the 7 examples
   in `treeview.docs.md`, in order, and loads the utility stylesheets the examples use. Each
   example has an `<h2>` label under the page's `<h1>`; a "Start here" field at the top and an "End
   here" field at the bottom give Tab fixed points. If the docs examples change, regenerate it the
   same way. The build agent couldn't serve this page (local servers are blocked for it), so open
   it once and check that the trees render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/treeview-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing.

### How to read "Expected"

The roles and states (`tree`, `treeitem`, expanded, selected, level, position, set size, busy,
disabled) are set through `ElementInternals`, and each branch's children sit in a shadow `group`
around a slot. Chromium's tree was checked through CDP (Stage 4); these results are the first record
for Firefox and WebKit, and for what is announced. A row passes when these are conveyed:

- the tree's name and role ("tree", or the localized word) on entering it;
- each item's own name only (a branch is not read with its children's names);
- expanded / collapsed on branches only, never on files;
- level and position ("level 2, 1 of 3") where the screen reader gives them;
- selected / not selected on items when the tree has selection, and nothing about selection when
  it doesn't;
- disabled (dimmed / unavailable), and busy if the screen reader reports it.

Extra or wrong includes:

- a branch read with its children's text ("src components button.ts …");
- files announced as collapsed;
- items inside a closed branch reachable by the arrow keys or the virtual cursor;
- the chevron or the busy dots read;
- focus lost when a branch closes around it;
- a level or position that doesn't match the nesting (if the screen reader computes its own, say so).

Open questions this pass settles:

- whether Firefox and WebKit honor the declared level, position, and set size through the shadow
  `group`;
- whether `aria-busy` is announced;
- whether Right / Left should swap in right-to-left (Minnow keeps Right = open; record what each
  screen reader user expects).

### Scenarios (same for every pairing)

| #   | Element (example)                                         | Must convey                                                                                                                                                                       |
| --- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                          | "Project files", tree; "src", expanded, level 1, 1 of 3                                                                                                                           |
| S2  | "default": Down Arrow ×2                                  | "components", collapsed, level 2, 1 of 2; "index.ts", level 2, 2 of 2 (no expanded state)                                                                                         |
| S3  | "default": Up Arrow; Right Arrow ×2                       | "components" (collapsed); "expanded"; "button.ts", level 3, 1 of 2                                                                                                                |
| S4  | "default": Left Arrow ×3                                  | "components"; "collapsed"; "src" (focus moves up; nothing lost)                                                                                                                   |
| S5  | "default": type "p"; Enter                                | "package.json", level 1, 3 of 3; Enter: the paragraph below says "Opened package.json." (on screen, not announced)                                                                |
| S6  | "default": Home; `*`                                      | "src"; "docs" opens (check with Down Arrow ×4: "guide.md" is reachable); focus stays on "src"                                                                                     |
| S7  | "single": Tab in                                          | "Categories", tree; "Shirts", selected, level 2, 2 of 3 (focus starts on the selected item)                                                                                       |
| S8  | "single": Down Arrow; Space                               | "Shoes", not selected; then "Shoes", selected (and "Shirts" no longer selected when revisited)                                                                                    |
| S9  | "multiple": Tab in; Down Arrow; Space; Shift + Down Arrow | "Permissions", tree, multi-selectable; "Read", selected; "Write", not selected → selected; "Delete", selected                                                                     |
| S10 | "multiple": Down Arrow ×3; Space                          | "Change plan (owners only)", dimmed / unavailable; Space does nothing                                                                                                             |
| S11 | "lazy": Tab in; Right Arrow; wait 1 s; Right Arrow        | "2024", collapsed; "expanded" (busy, if reported); after loading, "January", level 2, 1 of 3                                                                                      |
| S12 | "controlled": Tab to "Open all"; Enter; Tab into the tree | "Open all", button; "Outline", tree (named by the heading); "Introduction", expanded                                                                                              |
| S13 | "rtl": Tab in; Right Arrow; Down Arrow                    | "الملفات", tree; "المستندات", expanded; Right moves to its first child "التقرير", level 2; Down: "الميزانية" (record whether users expect Right or Left to go into a branch here) |
| S14 | Reading mode through "default"                            | The tree as a list of items, each read once by its own name; items in closed branches not read                                                                                    |
| S15 | Tab from "Start here" to "End here"                       | One stop per tree (on its selected item, else its first), plus the buttons; never an item inside a tree after the first                                                           |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. In a tree NVDA should switch to focus mode; if the arrow keys move the reading cursor instead, press `NVDA+Space` and note it. Steps start where the previous row ended unless they say otherwise.

| #   | Steps                                                                 | Actual announcement | Result |
| --- | --------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                             |                     |        |
| S2  | `Down Arrow` twice                                                    |                     |        |
| S3  | `Up Arrow`; `Right Arrow` twice                                       |                     |        |
| S4  | `Left Arrow` three times                                              |                     |        |
| S5  | Type `p`; `Enter`                                                     |                     |        |
| S6  | `Home`; `*`; `Down Arrow` four times                                  |                     |        |
| S7  | `Tab` into "Categories"                                               |                     |        |
| S8  | `Down Arrow`; `Space`                                                 |                     |        |
| S9  | `Tab` into "Permissions"; `Down Arrow`; `Space`; `Shift+Down Arrow`   |                     |        |
| S10 | `Down Arrow` three times; `Space`                                     |                     |        |
| S11 | `Tab` into "Archive"; `Right Arrow`; wait 1 s; `Right Arrow`          |                     |        |
| S12 | `Tab` to "Open all"; `Enter`; `Tab` into "Outline"                    |                     |        |
| S13 | `Tab` into the Arabic tree; `Right Arrow`; `Down Arrow`               |                     |        |
| S14 | Browse mode: `H` to "Example: default"; `Down Arrow` through the tree |                     |        |
| S15 | Reload; click "Start here"; `Tab` repeatedly to the end               |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`. Use the plain arrow keys inside the tree, with Quick Nav off. Tree items are Tab stops in Safari's defaults (they have `tabindex`); record it if not.

| #   | Steps                                                               | Actual announcement | Result |
| --- | ------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                           |                     |        |
| S2  | `Down Arrow` twice                                                  |                     |        |
| S3  | `Up Arrow`; `Right Arrow` twice                                     |                     |        |
| S4  | `Left Arrow` three times                                            |                     |        |
| S5  | Type `p`; `Return`                                                  |                     |        |
| S6  | `Home`; `*`; `Down Arrow` four times                                |                     |        |
| S7  | `Tab` into "Categories"                                             |                     |        |
| S8  | `Down Arrow`; `Space`                                               |                     |        |
| S9  | `Tab` into "Permissions"; `Down Arrow`; `Space`; `Shift+Down Arrow` |                     |        |
| S10 | `Down Arrow` three times; `Space`                                   |                     |        |
| S11 | `Tab` into "Archive"; `Right Arrow`; wait 1 s; `Right Arrow`        |                     |        |
| S12 | `Tab` to "Open all"; `Return`; `Tab` into "Outline"                 |                     |        |
| S13 | `Tab` into the Arabic tree; `Right Arrow`; `Down Arrow`             |                     |        |
| S14 | `VO+Right Arrow` through "Example: default"'s tree                  |                     |        |
| S15 | Reload; click "Start here"; `Tab` repeatedly to the end             |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate. Record whether double-tap on a branch opens it (a click on the row toggles it), whether items in closed branches are skipped when swiping, and how levels are spoken. S6 and S15 are "n/a".

| #   | Steps                                                 | Actual announcement | Result |
| --- | ----------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Project files" tree                     |                     |        |
| S2  | Swipe right twice                                     |                     |        |
| S3  | Swipe to "components"; double-tap                     |                     |        |
| S4  | Double-tap "components" again; swipe left to "src"    |                     |        |
| S5  | Swipe to "package.json"; double-tap                   |                     |        |
| S6  | n/a (no `*` key): record "n/a"                        |                     |        |
| S7  | Swipe into "Categories"                               |                     |        |
| S8  | Swipe to "Shoes"; double-tap                          |                     |        |
| S9  | Swipe into "Permissions"; double-tap "Write"          |                     |        |
| S10 | Swipe to "Change plan (owners only)"; double-tap      |                     |        |
| S11 | Swipe to "2024"; double-tap; wait; swipe right        |                     |        |
| S12 | Double-tap "Open all"; swipe into "Outline"           |                     |        |
| S13 | Swipe into the Arabic tree; double-tap the first item |                     |        |
| S14 | Swipe through "Example: default"'s tree               |                     |        |
| S15 | n/a on touch (record "n/a")                           |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                          | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Indentation per level, chevrons on branches (down when open), labels lined up, selected rows tinted with a bar; light and dark themes                                                 |        |      |         |                |              |
| Keys               | Down / Up, Right (open, then into), Left (close, then up), Home / End, letters, `*`; nothing inside a closed branch is reached                                                        |        |      |         |                |              |
| Pointer            | A click on the chevron only opens or closes; a click on the row also selects (single), toggles (multiple), or activates a file; Shift + click selects a range (multiple)              |        |      |         |                |              |
| Focus ring         | Keyboard focus draws an outline on the row only, not around an open branch's children                                                                                                 |        |      |         |                |              |
| Lazy loading       | "lazy": the branch opens, shows the three dots while loading, then the months                                                                                                         |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The selected row's label readable on the highlight (fixed for Chromium in Stage 6); focus outline visible. Others: "n/a" |        |      |         |                |              |
| RTL                | "rtl": rows indent from the right, chevrons point left when closed and down when open                                                                                                 |        |      |         |                |              |
| Reduced motion     | With reduced motion on, the chevron turns instantly                                                                                                                                   |        |      |         |                |              |
| Touch              | iOS: tapping a chevron opens a branch; tapping a row selects or activates. Others: "n/a"                                                                                              |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: long labels wrap, nothing scrolls sideways                                                                              |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Amendment (2026-12-08): solid highlight, no bar

A selected row is now a solid highlight in the action colors (`--minnow-tree-bg-selected` / `-fg-selected` fall back to
`--minnow-color-action-bg` / `-fg`): 5.5:1 against the surface in the light theme and 7.7:1 in
dark, so it meets 3:1 and isn't shown by color alone. The bar at the inline-start edge is removed
(requested by the maintainer), with `--minnow-tree-indicator-color` and `-width`, which were public tokens: a breaking change,
recorded in the changelog. On a selected row the focus ring is drawn in the row's text color, since the focus color matches the fill. Forced colors are unchanged (Highlight / HighlightText).
