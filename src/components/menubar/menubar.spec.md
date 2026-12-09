# `minnow-menubar` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–P, each the
recommended option). Requested the same day ("build the menubar"); backlog row 26, after Toolbar
(25). It composes Menu Button's items (`minnow-menu-item`, `minnow-menu-group`, shared by design,
menu-button.spec.md decision B) and adds what Menu Button left out: submenus (menu-button decision
A). Decision B needs a CLAUDE.md section 2 naming exception for `minnow-menu` (proposed in the
Stage 10 diff).

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit, with plain custom elements that set their roles through `ElementInternals` (`menubar`,
`menuitem`, `menu`): a menubar with two items, the first opening a menu (a `popover="manual"`
element) that holds an item opening a second menu, in two structures (the submenu inside its
parent item, and the submenu as the item's next sibling), checking focus, the keydown path, Tab,
nested popovers, and Chromium's tree through CDP. Scripts: the session scratchpad
(`menubar-probe.mjs`, `menubar-probe2.mjs`).

## APG pattern link

- Pattern: [Menu and Menubar](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) (read 2026-11-30
  in the browser). A menubar is "a menu that is visually persistent", typically horizontal, like a
  desktop application's menu bar; its items open submenus (menus), whose items may open further
  submenus.
- Examples (read): [Editor Menubar](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/examples/menubar-editor/)
  (Font, Style / Color, Text Align, Size menus with `menuitemradio` and `menuitemcheckbox` items in
  groups, disabled Smaller / Larger items; one level of submenus) and
  [Navigation Menubar](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/examples/menubar-navigation/)
  (links as menu items, two levels). The navigation example opens with a caution: "the disclosure
  pattern is better suited for most web sites"; a menubar is for application commands.
- Behavior in the examples beyond the keys:
  - A submenu opens on hover over a menubar item only if another submenu is already open; with all
    closed, a click is needed (eases screen magnifier use).
  - Focus follows hover in two cases: from one open menubar item to another, and over the items
    of an open submenu.
  - A border on the menubar while focus is within it signals that the arrow keys work.
  - Indicators (the down arrow, check marks) are `aria-hidden` so they stay out of names.
  - Disabled items are focusable but can't be activated (`aria-disabled`).

## Deviations (settled in Stage 2)

| Deviation                                                               | Reason                                                                                          | Source / evidence |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------- |
| No link items                                                           | Site navigation is better served by a Disclosure (APG's own caution); as Menu Button decision A | Decision I        |
| Parent items don't act; they only open their menu                       | APG asks authors to avoid items that both act and open a submenu                                | Decision H        |
| A click outside closes every menu, focus staying where the click put it | Neither example describes it; platform menus and Menu Button do this                            | Decision F        |
| Submenus only under a menubar in this version                           | Menu Button adopts `minnow-menu` later                                                          | Decision P        |

## Roles, states, and properties

| Item                  | Value(s)                                                                                                     | APG requirement                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Menubar               | role `menubar`; `aria-orientation` `vertical` only when vertical                                             | "role menubar"; horizontal is the default                                         |
| Menubar name          | `aria-labelledby` a visible label, else `aria-label`                                                         | Required                                                                          |
| Items                 | `menuitem`, `menuitemcheckbox`, `menuitemradio` (also in the menubar itself)                                 | Children of the menu or menubar                                                   |
| Parent item           | `aria-haspopup="menu"` (or `true`); `aria-expanded` `true` / `false` with its submenu                        | Required on items that open submenus                                              |
| Submenu               | role `menu`, named by `aria-labelledby` its parent item (or `aria-label`)                                    | "Contained inside the same menu element as its parent menuitem", its next sibling |
| Checked               | `aria-checked` on checkbox and radio items                                                                   | Required                                                                          |
| Disabled              | `aria-disabled="true"`; still focusable                                                                      | Required                                                                          |
| Groups and separators | `group` (radio sets), `separator` (not focusable) with `aria-orientation` matching its line                  | APG                                                                               |
| Focus                 | Roving tabindex: `tabindex="-1"` on every item, except one menubar item with `0`; or `aria-activedescendant` | Either                                                                            |

## Keyboard

Horizontal menubar with vertical submenus (a vertical menubar swaps the arrow pairs):

| Key               | In the menubar                                                                       | In a submenu                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab / Shift + Tab | Into the menubar: the item that last had focus (optional), else the first; out of it | Out of the menubar, closing every menu                                                                                                                                                       |
| Enter             | Parent item: opens its submenu, focus on its first item. Other items: activate       | Parent item: opens its submenu. Other items: activate and close the menus                                                                                                                    |
| Space             | As Enter (optional)                                                                  | Checkbox / radio items: toggle without closing (optional); other items as Enter (optional)                                                                                                   |
| Down Arrow        | Parent item: opens its submenu, focus on its first item                              | Next item, wrapping (optional)                                                                                                                                                               |
| Up Arrow          | Parent item: opens its submenu, focus on its last item (optional)                    | Previous item, wrapping (optional)                                                                                                                                                           |
| Right Arrow       | Next menubar item, wrapping (optional)                                               | Parent item: opens its submenu, focus on its first item. Other items: close the menus, focus the next menubar item, and (recommended) open its submenu without moving focus into it          |
| Left Arrow        | Previous menubar item, wrapping (optional)                                           | In a submenu of a menu: close it, focus its parent item. In a submenu of the menubar: close it, focus the previous menubar item, (recommended) open its submenu without moving focus into it |
| Home / End        | First / last item, if arrows don't wrap (the examples have both)                     | First / last item                                                                                                                                                                            |
| A character       | Next item whose name starts with it (optional)                                       | Same                                                                                                                                                                                         |
| Escape            | Closes an open submenu (the examples)                                                | Closes the menu that has focus; focus to its parent item                                                                                                                                     |

APG notes: disabled items are focusable but can't be activated; separators aren't focusable;
"…" after a label for items that open a dialog.

## Focus rules

- The menubar is one Tab stop (roving tabindex, as Tabs and Toolbar); it may remember the last
  item.
- Opening a submenu by key moves focus into it (first or last item); Right / Left from a submenu
  item with none opens the neighbor's submenu without moving focus into it (recommended).
- Escape and Left return focus to the parent item. Tab out closes every menu (focus is never left
  inside a hidden menu: CLAUDE.md 3.5).
- An item's action (opening a dialog) must run after its menus close and focus has moved to the
  menubar item, so a dialog restores focus to a visible element (section 5, Menu Button row).

## What Menu Button gives (menu-button.spec.md)

- `minnow-menu-item` (`type` normal / checkbox / radio, `checked`, `disabled`, `value`,
  `keyshortcuts`; host roles through `ElementInternals`; `start` / `end` slots; Enter and Space
  dispatch `click`) and `minnow-menu-group` (`label`): shared by design.
- In the menu button itself: the menu (a shadow `popover="manual"` with `role="menu"`, items
  slotted), the roving focus over items, type-ahead (`src/internal/type-ahead.ts`), the activation
  order (close, focus the button, then the item's `click`, then `minnow-select` from a one-time
  `window` listener), Tab out of a top-layer menu (focus the button, then let Tab run), and the
  anchored popup (`src/internal/anchored-popup.ts`: `showAnchored()`, `data-placement`
  `block-end` / `inline-end` and so on, applied by shadow styles to `[popover]` elements).
- Not there: submenus, link items, a horizontal menu, items that are themselves parents.

## Measured

- **A submenu inside its parent item spoils both names**: Chromium named the item "File File New
  Open recent Report" and its menu "File New Open recent Report" (name from content takes in the
  whole submenu). **As the item's next sibling** (APG's structure), the tree is clean: `menubar
"Editor"` › `menuitem "File"` (`hasPopup=menu`, `expanded`, `controls`) and `menu "File"` ›
  `menuitem "New"`, `menuitem "Open recent"` (parent) and `menu "Open recent"` › `menuitem
"Report"`; `menuitem "Edit"`. Names and links through `ariaLabelledByElements` and
  `ariaControlsElements` on the internals.
- **Nested `popover="manual"` menus** open together in all three engines; hiding a parent menu
  doesn't hide its open submenu, so closing must close the chain from the deepest up.
- **Keydown** from the deepest item bubbles through every menu to the menubar (`r1 › m2 › m1 ›
bar` in the sibling structure), in all three engines: one listener on the menubar can handle
  every key.
- **Tab from an item in an open top-layer menu** left focus nowhere (the body) in all three
  engines: as Menu Button found, focus the menubar item first, then let Tab run.
- `textContent` of a parent item in the sibling structure is just its label, so type-ahead can
  read it as Menu Button does.

## Flagged risks

| Source (section 5 row or "new")            | Difficulty                                                                                                                                                                                  | Mitigation (Stage 2 decides)                                                                                                                                                        | Status                                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| new: submenu structure                     | A submenu inside its parent item enters the item's and the menu's names (**measured**)                                                                                                      | The submenu is the parent item's next sibling (APG), as a new light-DOM menu element with the `menu` role on its host; the item and menu are linked by element reflection           | Done (decision A; CDP clean, Stage 4)                                                                        |
| new: a menu element                        | Menu Button's menu is a shadow element of the button; a submenu needs a menu that stands alone                                                                                              | A `minnow-menu` element (Stage 2): role `menu` through `ElementInternals`, `popover="manual"` on the host, anchored to its parent item; Menu Button could use it later for submenus | Done (`minnow-menu`, decision B; Stage 3–4)                                                                  |
| Anchored popups                            | `anchoredPopupStyles` style `[popover]` elements in a shadow root; a host popover needs them on `:host`; Firefox mirrors an RTL popover in an LTR page; WebKit ignores `position-try-order` | Placement `block-end` (aligned to the start) from the menubar, `inline-end` from a submenu item, through the same `data-placement` rules under `:host`; the known defects apply     | Done in Chromium and WebKit; Firefox right-to-left mirrors menus (known defect, asserted in a test, Stage 6) |
| new: nested popovers                       | Hiding a menu leaves its open submenu showing (**measured**)                                                                                                                                | Close the chain deepest first                                                                                                                                                       | Done (closed deepest first, at once; tested)                                                                 |
| Menu Button (activation, Tab, focus)       | An item's action runs while focus is on a menu about to hide; Tab from a top-layer menu goes nowhere (**measured** again)                                                                   | Menu Button's order (close, focus the menubar item, then `click`, then `minnow-select`) and its Tab rule, moved to a shared module                                                  | Done (`src/internal/menu-activation.ts`; Tab rule; tested)                                                   |
| Tabs / Toolbar (roving tabindex)           | One Tab stop across light-DOM item hosts                                                                                                                                                    | `src/internal/roving-tabindex.ts`; host-role items take `tabindex` themselves (`0` / `-1`), with no shadow host issue (section 5, All (roving over shadow hosts))                   | Done (`setRovingStop()` on the menubar's items; tested)                                                      |
| new: hover                                 | Hover opens a submenu only while another is open; focus follows hover in two cases; WCAG 1.4.13 for content shown on hover                                                                  | As the examples; a click is needed to open the first submenu; hover moves focus only within open menus                                                                              | Done (decision F; pointer tests)                                                                             |
| new: navigation menubars                   | APG cautions against menubars for site navigation; link items need the `menuitem` role on a link (Menu Button decision A left them out)                                                     | Stage 2: no link items (recommend a Disclosure navigation), or `href` on items                                                                                                      | Done (decision I: no link items; documented)                                                                 |
| All (child upgrade order, slotted content) | Items and menus inserted with the menubar upgrade later                                                                                                                                     | `customElements.upgrade(this)`; read children in `willUpdate`; a `MutationObserver` for items and menus that come and go                                                            | Done (`customElements.upgrade`, `MutationObserver`; tested)                                                  |
| All (testing)                              | CDP doesn't report `aria-posinset` / `aria-setsize`; `aria-haspopup` shows as `hasPopup`                                                                                                    | Assert the internals in the DOM; Stage 9 for announcements                                                                                                                          | Done (internals asserted; CDP in Stage 4; Stage 9 for announcements)                                         |
| Toolbar                                    | A menubar inside a toolbar, or a toolbar's controls in a menu, fight over arrows                                                                                                            | Unsupported, documented (as nested composites in Toolbar)                                                                                                                           | Done (documented as unsupported)                                                                             |
| Forced colors (Card row)                   | The focused item and the open parent item must stay visible                                                                                                                                 | System colors (Highlight for the focused item), `box-shadow: none` directly                                                                                                         | Done (Stage 6, tested)                                                                                       |

## Semantics placement decision (host roles, settled in Stage 2)

- No native element is a menubar or menu, so CLAUDE.md 3.3's second branch: roles and states on
  the hosts through `ElementInternals` (as `minnow-menu-item` already does): `menubar` on
  `minnow-menubar`, `menu` on each submenu element, the item roles on `minnow-menu-item`.
- Parent items link to their submenu with `ariaControlsElements`, and each submenu is labeled by
  its parent item with `ariaLabelledByElements` (siblings in the same tree, as Tabs' tab and panel).
- Nothing on any host as `role` / `aria-*` attributes.

## API (approved 2026-11-30)

Two new elements: `<minnow-menubar>` (class `MinnowMenubar`) and `<minnow-menu>` (class
`MinnowMenu`, decision B), with Menu Button's `<minnow-menu-item>` and `<minnow-menu-group>`. An
item opens a submenu when its next sibling is a `<minnow-menu>` (decision A).

```html
<minnow-menubar label="Editor">
  <minnow-menu-item>File</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item keyshortcuts="Control+N">New<span slot="end">Ctrl+N</span></minnow-menu-item>
    <minnow-menu-item>Open recent</minnow-menu-item>
    <minnow-menu>
      <minnow-menu-item>Report.pdf</minnow-menu-item>
      <minnow-menu-item>Budget.xlsx</minnow-menu-item>
    </minnow-menu>
    <hr />
    <minnow-menu-item>Export…</minnow-menu-item>
  </minnow-menu>
  <minnow-menu-item>View</minnow-menu-item>
  <minnow-menu>
    <minnow-menu-item type="checkbox" checked>Ruler</minnow-menu-item>
    <minnow-menu-group label="Zoom">
      <minnow-menu-item type="radio" checked>100%</minnow-menu-item>
      <minnow-menu-item type="radio">200%</minnow-menu-item>
    </minnow-menu-group>
  </minnow-menu>
  <minnow-menu-item>Help</minnow-menu-item>
</minnow-menubar>
```

### `<minnow-menubar>`

| Property      | Attribute     | Type                         | Default        | Reflects | Description                                                                                             |
| ------------- | ------------- | ---------------------------- | -------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| `label`       | `label`       | `string`                     | none           | No       | The menubar's name, when there's no visible label to point at (decision J)                              |
| `labelledby`  | `labelledby`  | `string`                     | none           | No       | The ID of a visible label in the menubar's tree; wins over `label`                                      |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Yes      | A row (submenus open below) or a column (submenus open to the side); swaps the arrow pairs (decision C) |

Read-only: `items` (the menubar's own items, in order). Methods: `focus()` (the item that last had
focus, else the first, decision K); `closeAll()` (closes every open menu, no events).

### `<minnow-menu>`

A menu that opens from the item just before it: from a menubar item, or from an item in another
menu (a submenu). It follows CLAUDE.md section 6's open contract (decision L).

| Property | Attribute | Type      | Default | Reflects | Description                                                                                        |
| -------- | --------- | --------- | ------- | -------- | -------------------------------------------------------------------------------------------------- |
| `open`   | `open`    | `boolean` | `false` | Yes      | Whether the menu shows. Opening it also opens the menus it sits in; closing it closes its submenus |
| `label`  | `label`   | `string`  | none    | No       | The menu's name when its parent item's text isn't enough (it is named by that item otherwise)      |

Methods: `show()`, `hide()`, `toggle(force?)` (no events, no focus move).

### `<minnow-menu-item>` (unchanged API)

As in Menu Button. When its next sibling is a `<minnow-menu>`, it's a parent item: it gains
`aria-haspopup="menu"`, `aria-expanded`, and `aria-controls` its menu (through its own
`ElementInternals`, set by the menubar), and shows a chevron (`part="submenu-indicator"`, new,
`aria-hidden`). A parent item opens its menu instead of firing `minnow-select` (decision H).

### Events

| Event                                  | On                | Detail                     | Cancelable                                                      | Fired when                                                                                  |
| -------------------------------------- | ----------------- | -------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `click` (native shape)                 | The item          | none                       | As native                                                       | The user activates an enabled item (pointer, Enter, Space), as in Menu Button               |
| `minnow-select`                        | `minnow-menubar`  | `{ item, value, checked }` | No                                                              | After an item that isn't a parent is activated, once its `checked` has changed (decision G) |
| `minnow-before-open` / `minnow-open`   | The `minnow-menu` | `{ open: true }`           | Yes / No                                                        | The user opens a menu (click, Enter, Space, an arrow key, hover while another is open)      |
| `minnow-before-close` / `minnow-close` | The `minnow-menu` | `{ open: false }`          | Yes, except when focus is leaving or an item was activated / No | The user closes a menu (Escape, Left, Right, activating an item, Tab, a click outside)      |

Order for an activated item (as Menu Button, decision G): every open menu closes (deepest first,
`minnow-before-close` / `minnow-close` on each, not cancelable), focus moves to the menubar item,
then the item's `click` reaches the page's listeners, then `minnow-select`.

### Slots

| Element          | Slot      | Purpose                                                                            |
| ---------------- | --------- | ---------------------------------------------------------------------------------- |
| `minnow-menubar` | (default) | `minnow-menu-item` elements, each optionally followed by its `minnow-menu`         |
| `minnow-menu`    | (default) | `minnow-menu-item`, `minnow-menu-group`, `<hr>`, and nested `minnow-menu` elements |

### Parts

| Element            | Part                | Element                                           |
| ------------------ | ------------------- | ------------------------------------------------- |
| `minnow-menubar`   | `base`              | The row (or column) of items                      |
| `minnow-menu`      | `base`              | The menu panel                                    |
| `minnow-menu-item` | `submenu-indicator` | The chevron of a parent item (new; `aria-hidden`) |

### Tokens

`<minnow-menu>` reads Menu Button's `--minnow-menu-*` tokens (background, border, radius, shadow,
padding, offset, maximum height, separator, and every `--minnow-menu-item-*` token), so a theme
for one covers both (decision M). New, for the bar, with semantic fallbacks:
`--minnow-menubar-bg` (`--minnow-color-surface`), `--minnow-menubar-gap` (`--minnow-space-1`),
`--minnow-menubar-padding` (`--minnow-space-1`), `--minnow-menubar-border-color`
(`--minnow-color-border`), `--minnow-menubar-border-width` (`--minnow-border-width`),
`--minnow-menubar-radius` (`--minnow-radius-box`), and `--minnow-menubar-item-bg-open` (an open
parent item, `--minnow-color-surface-hover`).

### Semantics

- `minnow-menubar`: `internals.role = 'menubar'`, `ariaOrientation = 'vertical'` only when
  vertical, the name from `label` or `labelledby` (element reflection).
- `minnow-menu`: `internals.role = 'menu'`, labeled by its parent item
  (`ariaLabelledByElements`) unless `label` is set (`ariaLabel`); `popover="manual"` on the host.
- Parent items: `ariaHasPopup = 'menu'`, `ariaExpanded`, `ariaControlsElements = [menu]` on the
  item's internals, through a package-internal hook on `minnow-menu-item` (as Card's
  `feedArticle`).
- Roving tabindex on the menubar's items (`0` on one, `-1` on the rest); every menu item
  `tabindex="-1"` (Menu Button's rule). Nothing on any host as `role` / `aria-*` attributes.

### Keyboard

As the Keyboard table above (APG), with these choices: arrows wrap and Home / End work everywhere
(decision D); Right / Left from a submenu item without a submenu go to the neighboring menubar
item and open its menu without moving focus into it (decision E); type-ahead in the menubar and
in menus (decision N); Space on a checkbox or radio item toggles without closing; Escape in the
menubar closes an open menu (nothing otherwise). Disabled items are focusable, can't be activated,
and a disabled parent item doesn't open its menu (decision O).

## Stage 3 results (2026-11-30)

- **Files:** `menubar.ts` (`MinnowMenubar`, registered as `minnow-menubar`; re-exports
  `MinnowMenu`; imports Menu Button's item and group so one import registers them all), `menu.ts`
  (`MinnowMenu`, registered as `minnow-menu`), `menubar.styles.ts` (host display and `[hidden]`;
  a menu is hidden until `open`), `menubar.test.ts` (one smoke test). Exported from `src/index.ts`
  (both classes and `MinnowMenubarOrientation`) and as `minnow/menubar` in `package.json`.
- **Classes:** every property in the API tables, typed, with JSDoc for the manifest (`@attr`,
  `@slot`, `@fires`, `@csspart`; `@cssprop` in Stage 6). Roles `menubar` and `menu` set through
  `ElementInternals` in module-level functions. `minnow-menu` uses the shared
  `OpenContractMixin` (`open`, `show()`, `hide()`, `toggle()`). `items` returns the menubar's own
  `minnow-menu-item` children; `closeAll()` hides every menu inside. Renders: `<div part="base">`
  around the default slot in both.
- **Checks:** `npm run typecheck`, ESLint clean; `npm run build` emits `dist/components/menubar/`;
  the manifest lists `minnow-menubar` (3 attributes, `minnow-select`) and `minnow-menu` (2
  attributes, the four open-contract events); the smoke test (both register and render, `items`
  skips menus, horizontal, a menu opens and `closeAll()` closes it) passes in Chromium, Firefox,
  and WebKit.

## Stage 4 results (2026-11-30)

- **Menubar:** role `menubar` (internals); name from `labelledby` (element reflection, the
  menubar's own tree) else `label`; `ariaOrientation = 'vertical'` only when vertical (as Toolbar).
- **Menu:** role `menu` (internals); `popover="manual"` on the host (set when it connects, unless
  the author set one); named by its parent item (`ariaLabelledByElements`), or by `label`
  (`ariaLabel`) when set. Its parent item is its previous sibling when that's a
  `minnow-menu-item` (decision A), found again on every update, when it connects (moved), and when
  the menubar's content changes (a `MutationObserver` on the menubar asks every menu to update).
- **Parent items:** a package-internal hook on `minnow-menu-item`, `[submenuLink]({ menu, open })`
  (as Card's `feedArticle`), sets `ariaHasPopup = 'menu'`, `ariaExpanded`, and
  `ariaControlsElements = [menu]` on the item's internals, and shows a chevron
  (`part="submenu-indicator"`, `aria-hidden`; documented with `@csspart` on the item). A menu that
  leaves, or whose previous sibling changes, gives the item back (`null`): no popup state.
- **Open chain** (decision L): opening a menu opens the menu it sits in first, then shows itself on
  the next update, so it stacks above it in the top layer (tested with `elementFromPoint`); closing
  a menu closes its submenus first, then hides it (a hidden popover leaves its submenus showing,
  Stage 1). `closeAll()` on the menubar hides every menu.
- **Chromium's tree (CDP):** `menubar "Editor"` (horizontal) › `menuitem "File"` (`hasPopup=menu`,
  `expanded=true`, `controls`) and `menu "File"` (vertical) › `menuitem "New"`, `menuitem "Open
recent"` (parent, expanded) and `menu "Open recent"` › `menuitem "Report.pdf"`, a `separator`
  (from `<hr>`), `menuitem "Export…"` (disabled); `menuitem "View"` (`hasPopup`, `expanded=false`;
  its closed menu isn't in the tree), `menuitem "Help"`; `menubar "Tools"` (vertical, from
  `labelledby`).
- **Checks:** typecheck, ESLint, Prettier clean; 16 Menubar tests (semantics 12, axe 3, smoke 1)
  pass in Chromium, Firefox, and WebKit; Menu Button's 67 tests still pass (the item gained the
  hook).

## Stage 5 results (2026-11-30)

- **Shared module** (decision G): `src/internal/menu-activation.ts` holds `itemLabel()`
  (type-ahead labels), `toggleItem()` (a checkbox item toggles; a radio item checks and unchecks
  the others in its group or menu), `dispatchSelect()`, and `selectAfterClick()` (`minnow-select`
  from a one-time `window` listener, after every page `click` listener). Amended 2026-12-05
  (menu-button.spec.md decision N): `chooseAfterClick()` replaces `selectAfterClick()`; the toggle
  and `minnow-select` wait for the page's listeners, a canceled click chooses nothing, and a
  stopped click is chosen just after it. Menu Button now uses it
  instead of its own copies; its 67 tests pass unchanged.
- **Menu** (`minnow-menu`): a package-internal `[menuControl](next, { cancelable, quiet })` for
  the menubar's user opens and closes (the open contract's events). The focus rule (CLAUDE.md
  3.5): a menu that closes with focus inside gives focus to its item, unless the close is quiet
  (a click outside or Tab). Anchored to its item with `showPopover({ source })`: below and aligned
  to the item's start from a horizontal menubar; to the inline end (`:state(side)`) from a menu
  item or a vertical menubar (decision C). Submenus close deepest first, at once.
- **Menubar keys** (one `keydown` listener on the menubar, which every item's key reaches):
  - Menubar items: Right / Left (swapped in right-to-left; Down / Up when vertical) move and wrap,
    Home / End; if a menu was open, the item reached opens its menu without focus moving into it
    (decision E); Down / Enter / Space open a parent item's menu on its first item, Up on its last
    (Right / Left when vertical); Enter / Space activate an item without a menu; Escape closes an
    open menu; type-ahead.
  - Menus: Down / Up move and wrap, Home / End; Right (the inline-forward key) on a parent item
    opens its submenu on its first item, on another item moves to the next menubar item (horizontal
    menubar); Left closes a submenu back to its item, or from a top-level menu moves to the previous
    menubar item; Enter / Space open a parent's submenu or activate; Space on a checkbox or radio
    item toggles without closing; Escape closes the menu back to its item (consumed, so a dialog
    stays open); type-ahead.
  - Tab: focus to the menubar item, every menu closes (not cancelable), Tab's default runs (Stage 1
    measured that Tab from a top-layer menu otherwise lands nowhere).
  - Keys with Control, Alt, or Meta are left alone; Shift only matters with Tab.
- **Activation** (decision G, as Menu Button): a capture `click` listener on the menubar: a
  disabled item's click is stopped; a parent item's click opens (or, on a menubar item, toggles)
  its menu and is otherwise left alone (decision H); another item toggles if checkable, then focus
  moves to its menubar item and every menu closes (not cancelable) before the item's own `click`
  listeners run, then `minnow-select` fires on the menubar. Enter and Space dispatch `click`.
- **Pointer** (decision F): a click on a menubar item toggles its menu; while a menu is open,
  hovering another menubar item moves focus there and opens its menu; hovering an item in an open
  menu focuses it, closes other submenus, and opens its own; a press outside closes every menu
  quietly; pressing a menu's padding, separator, or group label doesn't move focus.
- **Focus:** one Tab stop on the menubar item that last had focus (decision K); every menu item
  `tabindex="-1"`; focus leaving the menubar closes every menu (not cancelable); `focus()` focuses
  the stop.
- **Tests:** 29 added (keyboard 22, pointer 7), covering every row of the Keyboard table, the
  events (user actions only; a canceled `minnow-before-open`), the activation order, checkbox and
  radio items, disabled items, right-to-left, vertical, modifiers, and the focus rule.
- **Checks:** 45 Menubar tests pass in Chromium, Firefox, and WebKit (host-role items with
  `tabindex="0"` are Tab stops in WebKit, as Switch); the full suite passes (1621 in Chromium and
  WebKit, Firefox 1619 and the two drag skips); typecheck, ESLint, Prettier clean.

## Stage 6 results (2026-11-30)

- **Bar** (decision M): a wrapping row of items (a column when vertical) with
  `--minnow-menubar-*` tokens: `bg`, `gap`, `padding`, `border-color`, `border-width`, `radius`
  (the approved list), each with a semantic fallback; forced colors: border CanvasText, background
  Canvas.
- **Menus** reuse Menu Button's `--minnow-menu-*` tokens: the same panel (padding, border,
  corners, background, text, shadow), `<hr>` separators, `--minnow-menu-offset` from the item, and
  scrolling within `--minnow-menu-max-block-size` (default: the space available on its side).
  Anchoring (Stage 5) puts a menubar item's menu below it, start-aligned, and a submenu to its
  item's inline end, top-aligned. Forced colors: edges CanvasText, `box-shadow: none` set directly.
  Menus size to their content (no minimum width: no semantic size token fits, and a raw value isn't
  allowed).
- **Items** (Menu Button's styles, extended through two package-internal states):
  - `:state(expanded)`: an item whose menu is open keeps a background
    (`--minnow-menubar-item-bg-open`, the seventh token) while focus is in its menu; in forced
    colors, a CanvasText outline instead (backgrounds are forced).
  - `:state(in-row)` / `:state(in-bar)`, set by the menubar through a new hook,
    `[barPlacement]('row' | 'column' | null)` on `minnow-menu-item`: a menubar item in a row has its
    focus bar along its block end instead of its inline start, and its chevron points down.
  - The submenu chevron (`part="submenu-indicator"`) sits at the inline end, mirrored in
    right-to-left.
- **Found:** in Firefox, a right-to-left menubar's menus are mirrored to the wrong side (the File
  menu at x 0 instead of under File; its submenu at x −283, off-screen), the known Anchored popups
  defect (CLAUDE.md section 5, Firefox mirrors an RTL popover in an LTR page). Chromium and WebKit
  place them correctly. A test asserts the defect so a fix is noticed; docs (Stage 8) and Stage 9
  note it.
- **Screenshots** (light, dark, forced colors, right-to-left; Chromium, Firefox, WebKit;
  `shot-menubar.mjs`): a menubar with a menu and its submenu open, a shortcut hint, a separator, a
  disabled item, the open-item backgrounds, and the focused item's bar.
- **Checks:** 11 style tests added (the bar and its tokens, vertical, menus reading the menu
  tokens, both placements, right-to-left and the Firefox defect, the open-item background, the
  row focus bar and chevron, the mirrored chevron, separators, forced colors); 56 Menubar tests
  pass in Chromium, Firefox, and WebKit; Menu Button's 67 still pass.

## Stage 7 results (2026-11-30)

- **Added (18):** properties and edges (14: defaults and which attributes reflect; `toggle(force)`
  and the `open` attribute; `closeAll()` without events; `focus()`; hidden items left out;
  `minnow-select`'s detail; a stopped click stops `minnow-select` (since 2026-12-05: still chooses; a canceled click chooses nothing); a parent item's click fires none;
  focus leaving closes every menu; pressing a separator keeps focus; Escape inside a modal dialog
  closes the menu, not the dialog; a canceled `minnow-before-close` keeps the menu open on Escape;
  activation closes menus even when a listener cancels; a menu with no item before it still opens
  and takes `label`) and 4 axe runs (focus in an open submenu; checkbox and radio items in a group;
  right-to-left with a menu open; a disabled parent item).
- **Axe, every state and variant** (7 runs): all closed; a menu and its submenu open; vertical with
  `labelledby` and a disabled item; focus in a submenu; checkable items in a group; right-to-left;
  a disabled parent item.
- **Role/state table → tests:** Menubar and its name: "the menubar role on the host…",
  "labelledby names it…"; orientation: "aria-orientation: vertical…"; items: "parent items:
  haspopup…", the checkable and disabled tests; parent item: "parent items…", "opening a menu sets
  its item expanded…", "an item inserted before a menu becomes its parent"; submenu: "each menu has
  the menu role and is named by its parent item", "label names a menu…"; checked: "Space on a
  checkbox item…"; disabled: "disabled items are focusable but do nothing…"; groups and separators:
  "separators: an <hr>…", the axe run with a group; focus: "one Tab stop…".
- **Keyboard table → tests:** every row has a test in the keyboard block (Stage 5): Tab,
  Enter, Space, Down, Up, Right, Left, Home / End, a character, Escape, in the menubar and in menus,
  plus right-to-left, vertical, and modifiers.
- **Checks:** 74 Menubar tests pass in Chromium, Firefox, and WebKit. Full suite: 1650 in Chromium
  and WebKit, Firefox 1648 and the two drag skips, in three runs out of four. The first run had 118
  Firefox failures that didn't come back in the next three; its log wasn't kept, so the cause and
  the file are unknown (**verify** in the Stage 10 dry run's run).

## Stage 8 results (2026-11-30)

- **JSDoc:** both elements document every attribute, property, slot, event, part, and token
  (`@attr`, `@prop` where needed, `@slot`, `@fires`, `@csspart`, `@cssprop`; the menu lists the
  shared `--minnow-menu-*` tokens it reads); the item's new `submenu-indicator` part is on
  `minnow-menu-item`. The hooks (`menuControl`, `submenuLink`, `barPlacement`) are `@internal`.
- **`menubar.docs.md`:** usage (the next-sibling rule for menus), when to use a menubar rather than
  a Menu Button, a Toolbar, or a Disclosure of links, and 8 runnable examples (an editor menubar
  with shortcut hints and separators; submenus; checkbox and radio items; `minnow-select`; disabled;
  vertical; right-to-left; tokens). Then the keyboard table, the API for both elements and the
  shared items, tokens, accessibility notes, known limits (the Firefox right-to-left defect, no
  links, parent items don't act, submenus only in a menubar, no shortcut to the menubar), and
  do / don't.
- **Site:** an Actions entry after Toolbar in `site/src/data/components.mjs` (summary, keys,
  semantics), removed from the planned list; a line-art illustration (a bar with its first item
  open over a menu); the home page now says "Twenty-five built, eight planned". The docs server was
  restarted; the page renders, all 8 menubars find their items and menus with one Tab stop each,
  and File › Open recent opens its submenu beside it (no console errors).
- **Changeset:** `.changeset/menubar.md` (minor), noting the item's new part and the shared
  activation module.
- **Checks:** `npm run docs:build` builds 37 pages (only the existing warnings); ESLint and
  Prettier clean for Minnow's files.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 can't start (CLAUDE.md section
7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` twice, both 1650 in Chromium and WebKit, Firefox 1648 and the two native drag
tests skipped (with Stage 7's runs, five clean runs after the one unexplained Firefox run, which
didn't recur); `npm run typecheck` clean; `npm run lint` clean for Minnow's files (Prettier warns
only about the two `.impeccable/` design-tool files); `npm run build` succeeds;
`npm run docs:manifest` gives the same file twice.

| Checklist item (CLAUDE.md section 8)                                                | Status                    | Evidence or gap                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spec links the APG pattern; deviations listed with reasons                          | Met                       | APG Menu and Menubar pattern and both examples (Editor, Navigation); four deviations settled in Stage 2; flagged risks brought up to date                                                                                                                                                                                                                                |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met                       | No native menubar or menu: roles and states on the hosts through `ElementInternals` (section 3.3's second branch); parent items linked to their menus by element reflection; nothing on any host (tested). Chromium's tree via CDP matches APG's structure                                                                                                               |
| Every APG key is implemented and tested                                             | Met                       | Every row of the Keyboard table (Tab, Enter, Space, the four arrows in the bar and in menus, Home / End, type-ahead, Escape) with real key events in three engines, plus right-to-left, vertical, and modifiers                                                                                                                                                          |
| Focus is visible, never lost, and restored where required                           | Met                       | Focused items show the selected colors and a bar; Escape and Left return to the opening item; activation focuses the menubar item before the action; a menu closed in code with focus inside gives focus to its item; Tab closes menus first (tested)                                                                                                                    |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met                       | 7 axe runs in three engines (closed, open with a submenu, vertical with a disabled item, focus in a submenu, checkable items in a group, right-to-left, a disabled parent)                                                                                                                                                                                               |
| Screen reader results recorded for the full matrix                                  | **Open**                  | Stage 9: the plan and `demos/menubar-example.html` are ready; every result cell is empty. First record of how screen readers treat internals menubar and menu roles                                                                                                                                                                                                      |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met (with a known defect) | 7 `--minnow-menubar-*` tokens and Menu Button's `--minnow-menu-*`; parts documented (base on both, the item's new `submenu-indicator`); forced colors tested; RTL correct in Chromium and WebKit, **Firefox mirrors right-to-left menus** (the known Anchored popups defect, asserted in a test and documented); motion only the items' easing (0s under reduced motion) |
| Works in plain HTML with no framework; form behavior tested                         | Partly                    | Not form-associated (no value). The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                                                                               |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met                       | Both elements in `custom-elements.json`; 8 examples cover the editor menubar, submenus, checkable items, events, disabled, vertical, RTL, tokens                                                                                                                                                                                                                         |
| No breaking change without a changelog entry                                        | Met                       | New components; `.changeset/menubar.md` (minor), which also notes `minnow-menu-item`'s new part and Menu Button's shared activation module (Menu Button's 67 tests unchanged)                                                                                                                                                                                            |
| Section 5 updated with any new difficulty                                           | Met (fixed)               | Applied 2026-11-30 after the diff was approved: a Menubar row, Menubar in the Anchored popups row, the `minnow-menu` naming exception (section 2), and `minnow-menu` in the open contract list (section 6)                                                                                                                                                               |

**Also open for the reviewer to accept:** the package-internal hooks (`menuControl` on
`minnow-menu`; `submenuLink` and `barPlacement` on `minnow-menu-item`); the shared
`src/internal/menu-activation.ts` (Menu Button now uses it); menus sized to their content (no
minimum width, Stage 6); the Firefox right-to-left defect accepted as for Menu Button and Select.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`).
2. `demos/menubar-example.html` was generated on 2026-11-30 from the 8 examples
   in `menubar.docs.md`, in order, and loads the utility stylesheets the examples use. Each example
   has an `<h2>` label under the page's `<h1>`; a "Start here" field at the top and an "End here"
   field at the bottom give Tab fixed points. If the docs examples change, regenerate it the same
   way. The build agent couldn't serve this page (local servers are blocked for it), so open it
   once and check that the menubars render and their menus open; the same examples were checked on
   the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/menubar-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (the scenarios start from the examples' defaults).

### How to read "Expected"

The roles and states are set through `ElementInternals` on Minnow's own elements, so these results
are the first record of how screen readers treat them. A row passes when the menubar's name and
role are conveyed on entering it, each item's name, role, and state (has a submenu / collapsed /
expanded, checked, unavailable) are spoken, a menu's name (its item) is spoken when it opens, and
each change is spoken. Wording varies: "menu bar", "menu", "submenu", "menu item", "has popup",
"collapsed" / "expanded". Extra or wrong includes:

- an item's name that includes its menu's items (a structure problem; it was measured clean in
  Chromium)
- no announcement when a menu opens, or a menu named "menu" with no name
- the position read wrong ("2 of 5" counting the menus as items)
- focus lost (silence) after Escape, after activating an item, or after Tab
- reading mode (browse mode) unable to reach the items, or menus read while they're closed

### Scenarios (same for every pairing)

| #   | Element (example)                                                                 | Must convey                                                                                                                                        |
| --- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                                                  | "Editor", menu bar; "File", menu item, has popup / submenu, collapsed                                                                              |
| S2  | "default": Right Arrow twice; Left Arrow                                          | "Edit" (has popup), "Help" (no popup); "Edit"                                                                                                      |
| S3  | "default": Down Arrow                                                             | The "Edit" menu opens; "Undo", menu item, 1 of 5 (if read)                                                                                         |
| S4  | "default": Up Arrow ×2; Escape                                                    | "Paste", "Copy"; Escape: back on "Edit", collapsed                                                                                                 |
| S5  | "default": Left Arrow; Enter; Down Arrow; Enter                                   | "File"; its menu opens on "New", with the shortcut Ctrl+N (if read); "Open…"; activating closes the menu and focus is on "File"                    |
| S6  | "submenus": Tab in; Down Arrow; Down Arrow; Right Arrow                           | "File"; "New"; "Open recent", has submenu; the submenu opens on "Quarterly report.pdf"                                                             |
| S7  | "submenus": Left Arrow; Down Arrow; Right Arrow; Right Arrow                      | Back on "Open recent"; "Share", has submenu; its submenu on "Copy link"; Right: the menus close, "Help" (next menubar item)                        |
| S8  | "checkable": Tab in; Down Arrow; Space; Down ×2; Enter                            | "View"; "Ruler", checked; Space: "not checked" (the menu stays open); "50%" (in group "Zoom", if read), not checked; Enter checks it and closes    |
| S9  | "events": Tab in; Down Arrow; Down Arrow; Enter                                   | "Theme"; "Light", checked; "Dark", not checked; Enter: the menu closes, focus on "Theme" (the paragraph changes; it isn't announced)               |
| S10 | "disabled": Tab in; Down Arrow; Enter; Escape; Right Arrow; Down Arrow            | "Edit"; "Undo", unavailable / dimmed; Enter does nothing; Escape back on "Edit"; "Table", unavailable, has popup; Down opens nothing               |
| S11 | "vertical": Tab in; Down Arrow; Right Arrow                                       | "Tools", menu bar, vertical (if read); "Text"; its menu opens to the side on "Heading"                                                             |
| S12 | "rtl": Tab in; Left Arrow; Down Arrow                                             | "المحرر" (Arabic voice if installed); "تحرير" (Left is the next item here); its menu on "تراجع"                                                    |
| S13 | Type-ahead: in "default", focus "File"; H; then Home, Down Arrow (File's menu), E | "Help"; then, from File's menu, "Export as PDF…"                                                                                                   |
| S14 | Tab from "Start here" to "End here"                                               | One stop per menubar (on the item that last had focus, or its first), never into a menu; disabled items aren't Tab stops but are reached by arrows |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves into each menubar; NVDA should switch to focus mode on a menu item (if the arrow keys move the reading cursor instead, press `NVDA+Space` and note it). In browse mode, `H` moves to each example's heading. Note that Firefox places right-to-left menus on the wrong side (S12): record whether NVDA still reads them.

| #   | Steps                                                                                       | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the menubar                                                    |                     |        |
| S2  | `Right Arrow` twice; `Left Arrow`                                                           |                     |        |
| S3  | `Down Arrow`                                                                                |                     |        |
| S4  | `Up Arrow` twice; `Escape`                                                                  |                     |        |
| S5  | `Left Arrow`; `Enter`; `Down Arrow`; `Enter`                                                |                     |        |
| S6  | `Tab` to "Document"; `Down Arrow` twice; `Right Arrow`                                      |                     |        |
| S7  | `Left Arrow`; `Down Arrow`; `Right Arrow`; `Right Arrow`                                    |                     |        |
| S8  | `Tab` to "Viewer"; `Down Arrow`; `Space`; `Down Arrow` twice; `Enter`                       |                     |        |
| S9  | `Tab` to "App"; `Down Arrow` twice; `Enter`                                                 |                     |        |
| S10 | `Tab` to the disabled example; `Down Arrow`; `Enter`; `Escape`; `Right Arrow`; `Down Arrow` |                     |        |
| S11 | `Tab` to "Tools"; `Down Arrow`; `Right Arrow`                                               |                     |        |
| S12 | `Tab` to the Arabic menubar; `Left Arrow`; `Down Arrow`                                     |                     |        |
| S13 | Focus "File" in "Editor"; `H`; `Home`, `Down Arrow`; `E`                                    |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end                                     |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. The menubar's items are their own Tab stops (no Safari setting needed). `VO` = `Control+Option`. Use the plain arrow keys (not `VO+arrows`) for the menubar's keys; record whether VoiceOver says "menu bar", "menu", and "submenu".

| #   | Steps                                                                                        | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the menubar                                                     |                     |        |
| S2  | `Right Arrow` twice; `Left Arrow`                                                            |                     |        |
| S3  | `Down Arrow`                                                                                 |                     |        |
| S4  | `Up Arrow` twice; `Escape`                                                                   |                     |        |
| S5  | `Left Arrow`; `Return`; `Down Arrow`; `Return`                                               |                     |        |
| S6  | `Tab` to "Document"; `Down Arrow` twice; `Right Arrow`                                       |                     |        |
| S7  | `Left Arrow`; `Down Arrow`; `Right Arrow`; `Right Arrow`                                     |                     |        |
| S8  | `Tab` to "Viewer"; `Down Arrow`; `Space`; `Down Arrow` twice; `Return`                       |                     |        |
| S9  | `Tab` to "App"; `Down Arrow` twice; `Return`                                                 |                     |        |
| S10 | `Tab` to the disabled example; `Down Arrow`; `Return`; `Escape`; `Right Arrow`; `Down Arrow` |                     |        |
| S11 | `Tab` to "Tools"; `Down Arrow`; `Right Arrow`                                                |                     |        |
| S12 | `Tab` to the Arabic menubar; `Left Arrow`; `Down Arrow`                                      |                     |        |
| S13 | Focus "File" in "Editor"; `H`; `Home`, `Down Arrow`; `E`                                     |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end                                      |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate. A double-tap on a menubar item opens its menu (a click); record whether swiping reaches the open menu's items next, whether closed menus are skipped, and how VoiceOver announces items with submenus. S13 and S14 are "n/a".

| #   | Steps                                                                                                | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Editor" menubar's first item                                                           |                     |        |
| S2  | Swipe right through the menubar                                                                      |                     |        |
| S3  | Double-tap "Edit"; swipe into its menu                                                               |                     |        |
| S4  | Swipe to "Paste"; use the two-finger scrub (Escape)                                                  |                     |        |
| S5  | Double-tap "File"; double-tap "Open…"                                                                |                     |        |
| S6  | Double-tap "File" in "Document"; double-tap "Open recent"                                            |                     |        |
| S7  | Swipe through the submenu; double-tap "Share"                                                        |                     |        |
| S8  | Double-tap "View"; double-tap "Ruler"; double-tap "50%"                                              |                     |        |
| S9  | Double-tap "Theme"; double-tap "Dark"                                                                |                     |        |
| S10 | Double-tap "Edit" in the disabled example; double-tap "Undo" (nothing); double-tap "Table" (nothing) |                     |        |
| S11 | Swipe through "Tools"; double-tap "Text"                                                             |                     |        |
| S12 | Swipe through the Arabic menubar                                                                     |                     |        |
| S13 | n/a (keys)                                                                                           |                     |        |
| S14 | n/a on touch (record "n/a")                                                                          |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                           | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each menubar a bordered row of items with chevrons on items that open menus; menus as raised panels; separators and group labels; light and dark themes                                |        |      |         |                |              |
| Placement          | A menubar item's menu opens below it, aligned to its start; a submenu opens to the side of its item, aligned to its top; menus near the window's edge flip to fit                      |        |      |         |                |              |
| Keys               | Every row of the Keyboard table on the docs page, including wrapping, Home / End, and type-ahead                                                                                       |        |      |         |                |              |
| Pointer            | A click opens a menu and another closes it; with a menu open, hovering another menubar item switches menus; hovering a parent item in a menu opens its submenu; a click outside closes |        |      |         |                |              |
| Activation         | Choosing an item closes every menu and leaves focus on its menubar item; Space on a checkbox or radio item keeps the menu open                                                         |        |      |         |                |              |
| Focus ring         | The focused item has the selected background and a bar (along the bottom for menubar items, at the start in menus); an open item keeps a background                                    |        |      |         |                |              |
| Tab                | One stop per menubar; Tab from inside a menu closes the menus and moves on (Safari: no setting needed, the items are their own Tab stops)                                              |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The bar and menu edges visible, the focused item highlighted, an open item outlined. Others: "n/a"                        |        |      |         |                |              |
| RTL                | The Arabic example: items from the right, menus below their items, submenus to the left. **Firefox: known defect**, menus on the wrong side; record what happens                       |        |      |         |                |              |
| Touch              | iOS: tapping a menubar item opens its menu; tapping an item activates it; tapping a parent item opens its submenu. Others: "n/a"                                                       |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the bar wraps; menus stay on screen (they flip or scroll); no sideways scroll on the page                                |        |      |         |                |              |

Defects and workarounds: Firefox right-to-left menus on the wrong side (CLAUDE.md section 5,
Anchored popups; Stage 6). Others: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Where a submenu goes.** **As the next sibling of its parent item** (APG's structure; the
  cleanest names, measured). Alternative: a wrapper element, `<minnow-submenu label="File">`,
  holding the item text and the menu (a new element, and the label is an attribute, not markup).
  Not offered: the menu inside its item (measured: it enters the item's name).
- **B. The menu element.** **`<minnow-menu>`, with no parent name**, because Menu Button (submenus,
  later) and a future context menu would share it, like `minnow-option` (needs a CLAUDE.md
  section 2 naming exception, as `minnow-menu-item`). Alternative: `<minnow-menubar-menu>`.
- **C. Placement and orientation.** **A horizontal menubar opens menus below its items, aligned to
  their start; a vertical one, to the inline end; a submenu opens to the inline end of its item**;
  all follow the writing direction (Anchored popups row: Firefox mirrors an RTL popover in an LTR
  page). Alternative: no vertical menubar in this version.
- **D. Wrapping.** **Arrows wrap, and Home / End work, in the bar and in menus** (both examples).
- **E. Right / Left out of a submenu.** **Close it, move to the neighboring menubar item, and open
  that item's menu without moving focus into it** (APG's recommendation). Alternative: open it and
  move focus to its first item.
- **F. Pointer.** **As the examples**: a click on a menubar item opens or closes its menu; while a
  menu is open, hovering another menubar item moves focus there and opens its menu; hovering an
  item in an open menu focuses it and opens its submenu if it has one (closing others); a click
  outside closes every menu (focus stays where the click put it, as Menu Button decision G).
  Alternative: no hover behavior (clicks only).
- **G. Activation.** **As Menu Button**: close every menu, focus the menubar item, then the item's
  `click`, then `minnow-select` on the menubar; Space on a checkbox or radio item toggles without
  closing. Menu Button's activation code moves into a shared internal module both use.
- **H. Parent items.** **A parent item only opens its menu** (no `click` action, no
  `minnow-select`): APG asks authors to avoid items that both act and open a submenu. A menubar
  item without a menu is activated like any item.
- **I. Links.** **No link items** (Menu Button decision A): the docs send site navigation to a
  Disclosure. Alternative: an `href` on `minnow-menu-item` that navigates on activation.
- **J. Name and orientation.** **`label` or `labelledby` (as Toolbar), and `orientation`.**
- **K. Focus memory.** **Tab returns to the menubar item that last had focus** (optional in APG,
  both examples do it).
- **L. Open contract on each menu.** **`minnow-menu` follows section 6**: `open`, `show()`,
  `hide()`, `toggle()`; cancelable `minnow-before-open` / `minnow-before-close` and
  `minnow-open` / `minnow-close` on the menu for user actions; none for code. Opening a submenu in
  code opens its ancestors; closing a menu closes its submenus. Alternative: no `open` API on menus
  (only the menubar's `closeAll()`).
- **M. Tokens.** **Menus reuse Menu Button's `--minnow-menu-*` tokens; the bar gets
  `--minnow-menubar-*`.** Alternative: separate `--minnow-menubar-menu-*` tokens.
- **N. Type-ahead.** **In the menubar and in menus** (both examples), with `src/internal/type-ahead.ts`.
- **O. Disabled.** **Focusable, not activatable; a disabled parent item doesn't open its menu**
  (APG; Menu Button). No `disabled` on the menubar itself.
- **P. Submenus in Menu Button.** **Not in this version**: `<minnow-menu>` inside a menu button's
  menu is unsupported until Menu Button adopts it. Alternative: add it now (Menu Button's menu
  would have to change to host `<minnow-menu>` children).

## Amendment (2026-12-08): solid highlight, no bar

A focused item, in a menu or in the bar, is now a solid highlight in the action colors (`--minnow-menu-item-bg-focus` / `-fg-focus` fall back to
`--minnow-color-action-bg` / `-fg`): 5.5:1 against the surface in the light theme and 7.7:1 in
dark, so it meets 3:1 and isn't shown by color alone. The bar at the inline-start edge is removed
(requested by the maintainer), with Menu Button's `--minnow-menu-item-indicator-*` tokens, which were public tokens: a breaking change,
recorded in the changelog. Forced colors are unchanged (Highlight / HighlightText).
