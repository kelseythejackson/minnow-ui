# `minnow-menu-button` specification

**Status:** Stage 8 done (docs page with nine runnable examples; on the docs site); Stage 9 next
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all eleven Reviewer
decisions, A–K, as recommended.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Menu Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)
  (fetched 2026-11-29). Everything after the menu opens defers to the
  [Menu and Menubar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) (fetched
  2026-11-29), which says menus opened from a menu button "behave the same" as menus opened from
  a menubar, except where noted.
- Examples read (both "last updated 20 Jan 2026", fetched 2026-11-29; both marked not for
  production):
  - [Actions Menu Button, `element.focus()`](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/examples/menu-button-actions/):
    items have `tabindex="-1"` and are focused by script; Enter activates, closes, and focuses
    the button; arrows wrap; Home / End; A–Z type-ahead. Space isn't listed as a menu key.
  - [Navigation Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/examples/menu-button-links/):
    `role="menuitem"` on `<a>` elements, `role="none"` on their `li`s.
  - Both label the menu with `aria-labelledby` pointing at the button, and the button has
    `aria-haspopup="true"`, `aria-expanded`, and `aria-controls`. Neither page describes a
    click outside the menu.
- Native element: none. HTML has no menu button; `<select>` is for choosing a value, and the
  `<menu>` element is only a list. Invoker commands (`commandfor`) with `popover` can show a
  popup from a button, but provide no menu roles or keys. **verify** whether any engine ships a
  native menu element by Stage 3.
- CLAUDE.md section 5, Menu Button row: roving focus across slotted items, and
  `activeElement` retargeting. Items are light-DOM hosts; the controller resolves the deep
  active element (`deepActiveElement()` in `src/internal/roving-tabindex.ts`, built for this).

### What the pattern says

| Topic                 | APG                                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button role           | `button` with `aria-haspopup` `menu` or `true`; `aria-expanded` `true` while the menu shows, `false` otherwise; `aria-controls` the menu is optional                |
| Menu                  | `menu`, named by `aria-labelledby` the button (or `aria-label`); `aria-orientation` defaults to vertical                                                            |
| Items                 | `menuitem`, `menuitemcheckbox`, `menuitemradio`; `aria-checked` on the last two; `aria-disabled` when disabled. Disabled items are focusable but can't be activated |
| Groups and separators | `separator` between groups, not focusable; radio items are grouped (in `group` elements or between separators)                                                      |
| Submenus              | A parent `menuitem` with `aria-haspopup` and `aria-expanded`; Right opens, Left closes                                                                              |
| Focus                 | Either `aria-activedescendant` on the menu, or `tabindex="-1"` on every item with script focus. Tab doesn't move between items; it leaves the menu and closes it    |
| Avoid                 | Items that both act and open a submenu                                                                                                                              |

## Section 5 rows that apply

| Row                                                   | What it means here                                                                                                                                                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Menu Button                                           | Items are light-DOM hosts; focus is resolved with `deepActiveElement()`                                                                                                                                                         |
| All (IDREFs cannot cross shadow boundaries)           | The button and the menu are in the same shadow root, so `aria-labelledby` and `aria-controls` are plain IDs; items are slotted into the menu, which ARIA follows through the flat tree, as Tabs' tablist does with slotted tabs |
| Button, button-based widgets (WebKit Tab order)       | Safari leaves the trigger button out of the Tab order by default; tests compare with a native button in the same engine                                                                                                         |
| Anchored popups                                       | The menu is a `popover="manual"` shown with `showAnchored()`; the three recorded engine defects apply (Firefox RTL mirroring, clipped anchors, `position-try-order` in WebKit)                                                  |
| Select (Escape inside a modal dialog; with a tooltip) | Escape is consumed only while the menu is open; a tooltip on the button takes the first Escape                                                                                                                                  |
| Open-state components (Select: focus leaving)         | Closing because focus leaves (Tab, a click elsewhere) is not cancelable                                                                                                                                                         |
| Description controller                                | The button is the `[ariaTarget]()`, so a `<minnow-tooltip>` can describe an icon-only menu button                                                                                                                               |
| Host-role controls (Switch)                           | Items have host roles through `ElementInternals`; a WebKit focus difference on host-role elements may apply (**verify**, Stage 5)                                                                                               |
| Checkbox, Switch (keyboard activation as `click`)     | Enter and Space on an item dispatch `click` on it, as Switch does, so per-item `click` listeners work for keyboard users                                                                                                        |

## Deviations

| Decision                                                                                        | Reason                                                                                                                                                                                        | Source                                |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| No submenus in this version; Right and Left do nothing                                          | Decision A. Submenus come with Menubar (backlog row 25), which needs them anyway; the APG says Right does nothing in a menu-button menu without submenus                                      | APG; backlog                          |
| No link items in this version                                                                   | Decision A. Site navigation is better served by a disclosure with a list of links; a link item would need the `menuitem` role on a shadow `<a>`, which breaks the browser's link context menu | APG Navigation Disclosure; decision A |
| Arrow keys wrap, and Home / End also work                                                       | The APG makes wrapping optional and describes Home / End "if wrapping is not supported"; its own examples do both. Minnow follows the examples                                                | APG examples                          |
| Clicking an item closes the menu, for checkbox and radio items too; Space on them doesn't close | Decision E. The APG describes keys only. Closing on click matches platform menus; Space keeps the APG's "toggle without closing"                                                              | Platform menus                        |
| A click outside closes the menu; focus stays where the click put it                             | Decision G. Neither example describes it; it's how platform menus and Select behave                                                                                                           | Select decision K                     |

## Roles, states, and properties

| Item           | Value(s)                                           | Set on                                                               | Driven by                      | Requirement   |
| -------------- | -------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------ | ------------- |
| Button role    | `button` (native)                                  | Shadow `<button part="base">`                                        | Native                         | APG           |
| Has popup      | `aria-haspopup="menu"`                             | Shadow button                                                        | Always                         | APG           |
| Expanded       | `aria-expanded="true"` / `"false"`                 | Shadow button                                                        | `open`                         | APG           |
| Controls       | `aria-controls="menu"`                             | Shadow button (same tree)                                            | Always                         | APG, optional |
| Button name    | The `button` slot's text, or `label`               | Shadow button: its content, or `aria-label`                          | Author                         | APG           |
| Menu role      | `menu`                                             | Shadow `<div part="menu" popover="manual">`                          | Always                         | APG           |
| Menu name      | The button's name                                  | `aria-labelledby="button"` on the menu (same tree)                   | Always                         | APG           |
| Item role      | `menuitem`, `menuitemcheckbox`, or `menuitemradio` | Each `<minnow-menu-item>` host, through `ElementInternals`           | The item's `type` (decision C) | APG           |
| Checked        | `aria-checked` `true` / `false`                    | Checkbox and radio item hosts (`internals.ariaChecked`)              | The item's `checked`           | APG           |
| Disabled       | `aria-disabled="true"`; still focusable            | Item host (`internals.ariaDisabled`)                                 | The item's `disabled`          | APG           |
| Item name      | The item's text content, without the `end` hint    | Item host (name from content); the hint's wrapper is `aria-hidden`   | Author; decision L             | APG           |
| Key shortcut   | `aria-keyshortcuts`                                | Item host (`internals.ariaKeyShortcuts`)                             | The item's `keyshortcuts`      | ARIA          |
| Group          | `group`, named by its `label`                      | `<minnow-menu-group>` host (`internals.role`, `internals.ariaLabel`) | Author (decision D)            | APG           |
| Separator      | `separator` (native `<hr>`)                        | A slotted `<hr>`                                                     | Author                         | APG; native   |
| Host semantics | No `role` / `aria-*` attributes on any host        | All three elements                                                   | CLAUDE.md 3.3                  |               |

## Keyboard

| Key                   | Where                | Action                                                                                                     | Requirement          |
| --------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------- |
| Enter, Space          | Button               | Opens the menu and focuses the first item                                                                  | APG                  |
| Down Arrow            | Button               | Opens the menu and focuses the first item                                                                  | APG, optional (kept) |
| Up Arrow              | Button               | Opens the menu and focuses the last item                                                                   | APG, optional (kept) |
| Enter                 | Item                 | Activates the item (a checkbox item toggles, a radio item checks), closes the menu, and focuses the button | APG                  |
| Space                 | Checkbox, radio item | Toggles or checks it without closing                                                                       | APG, optional (kept) |
| Space                 | Plain item           | Activates it, closes the menu, and focuses the button                                                      | APG, optional (kept) |
| Down Arrow / Up Arrow | Item                 | Next / previous item, wrapping; disabled items included; separators and group labels skipped               | APG                  |
| Home / End            | Item                 | First / last item                                                                                          | APG                  |
| Printable characters  | Item                 | Next item whose label starts with the typed text (`TypeAhead`, Select's rules)                             | APG, optional (kept) |
| Escape                | Item                 | Closes the menu and focuses the button; consumed, so an enclosing dialog stays open                        | APG                  |
| Tab / Shift+Tab       | Item                 | Closes the menu (not cancelable) and lets focus move on from the button's position                         | APG                  |
| Right / Left Arrow    | Item                 | Nothing (no submenus; decision A)                                                                          | APG                  |

## Focus rules

- **Items** have `tabindex="-1"` and are focused by script (the APG's second option). Roving
  helpers: `nextRovingIndex()` with wrapping, `deepActiveElement()`. No `aria-activedescendant`:
  items are light-DOM hosts that can take real focus, which every screen reader follows.
- **On open**, the first item has focus (the last with Up Arrow), also when opened by a click,
  as in the APG example.
- **On close by Escape or activation**, focus returns to the button. This happens **before** the
  item's `click` listeners run (decision F), so an item that opens a dialog gets the button as
  its invoker, and focus returns there when the dialog closes.
- **On close by Tab**, focus moves to the next element after the button (or before, with
  Shift+Tab). **verify** in Stage 5: the menu is in the top layer, so the browser's sequential
  order from a focused item may not continue after the button; if it doesn't, Minnow moves focus
  to the button first and lets Tab continue from there.
- **On close by a click outside**, focus stays where the click put it.
- **Disabled menu button while open:** it closes, without events; focus follows CLAUDE.md 3.5's
  exception.
- **Indicator:** the button has Button's focus ring; items show a focused background plus an
  outline in forced colors.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                                        | Mitigation                                                                                                                                                              | Status     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Menu Button                     | Focus inside slotted items reports the outermost host as `document.activeElement`                                                                 | `deepActiveElement()`; items are the focus targets themselves (host `tabindex`), so the active element is usually the item                                              | Designed   |
| new                             | `menu` in a shadow root with `menuitem` hosts in the light DOM: do screen readers treat slotted hosts as the menu's items (set size, position)?   | Tabs proved the same structure for `tablist` / `tab` (Chromium via CDP). Stage 4 reads the tree via CDP; Stage 9 checks "1 of 4" announcements                          | **verify** |
| new                             | An item that opens a dialog: native `showModal()` records the focused item as the invoker, which is then hidden, so focus is lost on dialog close | Decision F: a capture `click` listener on the menu button closes the menu and focuses the button before the item's own listeners run. Stage 5 test with `minnow-dialog` | Designed   |
| new                             | Tab from an item in a top-layer popover: where does sequential focus go?                                                                          | Focus rules, "On close by Tab"; measured in Stage 5                                                                                                                     | **verify** |
| Anchored popups                 | Firefox RTL mirroring, clipped anchors, `position-try-order` in WebKit                                                                            | Inherited; tests assert the known defects, as Select's do                                                                                                               | Inherited  |
| Select                          | Escape inside a modal dialog; a tooltip on the button                                                                                             | Consume Escape only while open; the tooltip takes the first Escape (Select's tests, repeated here)                                                                      | Inherited  |
| Button (WebKit)                 | The trigger is skipped by Tab and not focused on click in Safari's defaults                                                                       | Match native; tests compare with a native button                                                                                                                        | Inherited  |
| Host-role controls (Switch)     | WebKit focus quirks on host-role elements                                                                                                         | Items are only focused by script, never by Tab, so the Switch quirks shouldn't apply; Stage 5 checks                                                                    | **verify** |
| new                             | Radio exclusivity across a group when items are separate hosts                                                                                    | `minnow-menu-button` unchecks the other radios in the same `minnow-menu-group` (or, with no group, in the menu) after a user check                                      | Designed   |
| Forced colors                   | The focused item's background disappears                                                                                                          | Focused item: `Highlight` background and `HighlightText` color (system colors as token values), plus an outline                                                         | Designed   |
| new                             | Touch: a long list in a short viewport                                                                                                            | The menu scrolls (`data-scroll` from the anchored popup), capped by `--minnow-popup-max-block-size`                                                                     | Designed   |

## Semantics placement decision

- **The trigger:** branch A. A native `<button part="base">` in the shadow root, with
  `aria-haspopup`, `aria-expanded`, and `aria-controls` on it. Its name comes from the `button`
  slot, or from `label` as `aria-label` for an icon-only button.
- **The menu:** branch C (a composite whose ARIA relationships stay in one tree). A shadow
  `<div role="menu" part="menu" popover="manual" aria-labelledby="button">`, with the items
  slotted into it.
- **Items and groups:** branch B. No native menu item element exists, so roles and states go
  on the hosts through `ElementInternals`: `menuitem` / `menuitemcheckbox` / `menuitemradio`,
  `ariaChecked`, `ariaDisabled`; `group` with `ariaLabel` for groups.
- **Separators:** native `<hr>` (implicit `separator` role), slotted.
- **No IDREF crosses a boundary:** the button and the menu share a shadow root, and items are
  children of the menu through the slot.

## API

### `minnow-menu-button`

| Property   | Attribute  | Type                      | Default     | Reflects | Native equivalent   | Description                                                         |
| ---------- | ---------- | ------------------------- | ----------- | -------- | ------------------- | ------------------------------------------------------------------- |
| `open`     | `open`     | `boolean`                 | `false`     | Yes      | none                | Open contract: whether the menu shows. Stays `false` while disabled |
| `disabled` | `disabled` | `boolean`                 | `false`     | Yes      | `button.disabled`   | Disables the button; closes the menu without events                 |
| `label`    | `label`    | `string \| undefined`     | `undefined` | No       | none (`aria-label`) | The button's name when it shows only an icon                        |
| `form`     | none       | `HTMLFormElement \| null` | n/a         | n/a      | `button.form`       | Read-only; form-associated with no value (decision M)               |
| `variant`  | `variant`  | `MinnowButtonVariant`     | `'default'` | Yes      | none                | Button's appearance values (decision O)                             |
| `size`     | `size`     | `MinnowButtonSize`        | `'m'`       | Yes      | none                | Button's sizes and aliases (decision O)                             |
| `pill`     | `pill`     | `boolean`                 | `false`     | Yes      | none                | Fully rounded ends (decision O)                                     |

Methods: `show()`, `hide()`, `toggle(force?)` (open contract; no events, no focus move).
`focus()` focuses the button.

Not included: submenus, link items, `placement`, a split button (an action plus a menu), context
menus (Shift+F10).

### `minnow-menu-item`

Shared by Menu Button now and Menubar later, so it has no parent name, like `minnow-option`
(decision B; needs a CLAUDE.md section 2 naming exception).

| Property       | Attribute      | Type                                | Default    | Reflects | Description                                                                                                                                            |
| -------------- | -------------- | ----------------------------------- | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `type`         | `type`         | `'normal' \| 'checkbox' \| 'radio'` | `'normal'` | Yes      | The role: `menuitem`, `menuitemcheckbox`, or `menuitemradio` (decision C)                                                                              |
| `checked`      | `checked`      | `boolean`                           | `false`    | Yes      | Checkbox and radio items only. Set by the user's activation; setting it in code fires nothing                                                          |
| `disabled`     | `disabled`     | `boolean`                           | `false`    | Yes      | Focusable but can't be activated (APG)                                                                                                                 |
| `value`        | `value`        | `string`                            | `''`       | No       | Identifies the item in `minnow-select`; defaults to nothing (authors can read the item instead)                                                        |
| `keyshortcuts` | `keyshortcuts` | `string`                            | `''`       | No       | The real shortcut, in `aria-keyshortcuts` syntax (`Control+R`), announced as the item's shortcut; empty leaves the `end` hint visual only (decision L) |

### `minnow-menu-group`

| Property | Attribute | Type     | Default | Description                                                                  |
| -------- | --------- | -------- | ------- | ---------------------------------------------------------------------------- |
| `label`  | `label`   | `string` | `''`    | The group's name (`aria-label`); also shown as a visible heading in the menu |

### Events

| Event                                  | On              | Detail                     | Cancelable                                                      | Fired when                                                                                         |
| -------------------------------------- | --------------- | -------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `click` (native shape)                 | The item        | none                       | As native                                                       | The user activates an enabled item by pointer or keyboard (Enter, Space). Never for disabled items |
| `minnow-select`                        | The menu button | `{ item, value, checked }` | No                                                              | After an item's activation, once its `checked` has changed (decision E)                            |
| `minnow-before-open` / `minnow-open`   | The menu button | `{ open: true }`           | Yes / No                                                        | The user opens the menu (click, Enter, Space, Down, Up)                                            |
| `minnow-before-close` / `minnow-close` | The menu button | `{ open: false }`          | Yes, except when focus is leaving or an item was activated / No | The user closes it: Escape, clicking the button, activating an item, Tab, a click outside          |

Order for an item activated with Enter or a click (decision F): `minnow-before-close`
(not cancelable), the menu hides and the button is focused, `minnow-close`, then the item's
`click` reaches the page's listeners, then, unless one of them canceled it, the item's `checked`
changes and `minnow-select` fires (decision N).

### Slots

| Element              | Slot      | Purpose                                                                                                                    |
| -------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `minnow-menu-button` | `button`  | The button's text (and an icon)                                                                                            |
| `minnow-menu-button` | (default) | The menu: `minnow-menu-item`, `minnow-menu-group`, and `<hr>`                                                              |
| `minnow-menu-item`   | (default) | The item's text                                                                                                            |
| `minnow-menu-item`   | `start`   | An icon before the text (checkbox and radio items show their check mark here instead)                                      |
| `minnow-menu-item`   | `end`     | A shortcut hint, such as "Ctrl+S". Shown but left out of the item's name; `keyshortcuts` announces a real one (decision L) |
| `minnow-menu-group`  | (default) | Its items                                                                                                                  |

### Parts

| Element              | Part        | Element                             |
| -------------------- | ----------- | ----------------------------------- |
| `minnow-menu-button` | `base`      | The `<button>`                      |
| `minnow-menu-button` | `indicator` | The down chevron in the button      |
| `minnow-menu-button` | `menu`      | The popover with `role="menu"`      |
| `minnow-menu-item`   | `base`      | The row                             |
| `minnow-menu-item`   | `check`     | The check mark (checkbox and radio) |
| `minnow-menu-item`   | `end`       | Wraps the `end` slot; `aria-hidden` |
| `minnow-menu-group`  | `base`      | The group                           |
| `minnow-menu-group`  | `label`     | The visible group heading           |

### Tokens

The button reuses Button's styles and tokens (`--minnow-button-*`), so a menu button looks like
a button (decision H). New component tokens, with semantic fallbacks:

| Component token                     | Semantic fallback               | Used for                                  |
| ----------------------------------- | ------------------------------- | ----------------------------------------- |
| `--minnow-menu-bg`                  | `--minnow-color-surface`        | Menu background                           |
| `--minnow-menu-fg`                  | `--minnow-color-text`           | Item text                                 |
| `--minnow-menu-radius`              | `--minnow-radius-popup`         | Menu corners                              |
| `--minnow-menu-shadow`              | `none` (amended 2026-12-05)     | Optional elevation; none in forced colors |
| `--minnow-menu-padding`             | `--minnow-space-1`              | Space around the items                    |
| `--minnow-menu-max-block-size`      | `--minnow-popup-max-block-size` | Tallest before it scrolls                 |
| `--minnow-menu-item-padding-block`  | `--minnow-space-2`              | Item padding                              |
| `--minnow-menu-item-padding-inline` | `--minnow-space-3`              | Item padding                              |
| `--minnow-menu-item-bg-focus`       | `--minnow-color-surface-hover`  | Focused item background                   |
| `--minnow-menu-item-fg-disabled`    | `--minnow-color-disabled-fg`    | Disabled item text                        |
| `--minnow-menu-separator-color`     | `--minnow-color-border-subtle`  | `<hr>` color                              |

- Items are at least `--minnow-target-size-min` tall.
- **Motion:** none; the menu opens instantly.
- **Forced colors:** a `CanvasText` border on the menu; the focused item uses `Highlight` /
  `HighlightText`.
- **RTL:** logical properties; the menu aligns to the button's inline start.

### Form behavior

- Form-associated: **no**. A menu button isn't a form control; its button is `type="button"`,
  so it never submits an enclosing form.

## Stage 3 results (2026-11-29)

- **Files:** `menu-button.ts`, `menu-item.ts`, `menu-group.ts`, `menu-button.styles.ts` (host
  display and `[hidden]` for each), and `menu-button.test.ts`.
- **Registration:** importing `menu-button.ts` registers all three elements, like Tabs.
  `src/index.ts` exports the classes and the `MinnowMenuItemType` and
  `MinnowMenuSelectEventDetail` types; `package.json` has a `./menu-button` export.
- **Classes:** the approved properties with their defaults and reflection. `MinnowMenuButton`
  takes `open`, `show()`, `hide()`, and `toggle()` from the open contract mixin. Renders are
  empty; JSDoc stubs list every slot, part, and event, and the manifest picks them up.
- **CLAUDE.md:** section 2 gained the naming exception for `minnow-menu-item` and
  `minnow-menu-group` (decision B), applied 2026-11-29 after the diff was approved.
- **Tests (2):** registration and defaults for all three, with nothing on any host; attributes
  read and reflected. Pass in Chromium, Firefox, and WebKit; typecheck, lint, and build pass.

## Stage 4 results (2026-11-29)

**Built:**

- **`minnow-menu-button`:** a shadow `<button part="base" id="button" type="button">` with
  `aria-haspopup="menu"`, `aria-expanded`, `aria-controls="menu"`, and `aria-label` from
  `label`; the `button` slot and an `aria-hidden` chevron (`part="indicator"`). A shadow
  `<div part="menu" id="menu" role="menu" aria-labelledby="button" popover="manual">` with the
  default slot, shown with `showAnchored()` (block end, start-aligned, scrolling) while `open`.
  `open` never stays true while `disabled`; disabling closes it without events. The button is
  the `[ariaTarget]()`.
- **`minnow-menu-item`:** role `menuitem` / `menuitemcheckbox` / `menuitemradio` from `type`
  (an unknown type is `menuitem`), `ariaChecked` for checkbox and radio items, `ariaDisabled`,
  all through `ElementInternals` from a module function. Checkbox and radio items render an
  `aria-hidden` check mark (`part="check"`) in place of the `start` slot.
- **`minnow-menu-group`:** role `group`, `ariaLabel` from `label`, and a visible heading
  (`part="label"`) hidden from screen readers so the name isn't read twice.

**Chromium's accessibility tree, via CDP** (generic, ignored, and text nodes omitted):

```text
--- closed
button "Actions"
button "More actions"                (label; icon only)

--- open
button "Actions" expanded=true controls="menu"
menu "Actions" orientation="vertical"
  menuitem "Rename Ctrl+R"
  menuitem "Share" disabled=true
  separator orientation="horizontal"  (a slotted <hr>)
  menuitemcheckbox "Word wrap" checked="true"
  group "Sort by"
    menuitemradio "Name" checked="true"
    menuitemradio "Date"
```

- The **verify** item "do slotted hosts count as the menu's items" holds in Chromium: the items
  are the menu's children, and the group nests its radios. Set size and position ("1 of 4") are
  a Stage 9 check.
- Items aren't focusable yet; Stage 5 gives them `tabindex="-1"`.

**Decided after Stage 4 (decision L, 2026-11-29, "Keep out of name"):** the `end` slot's
shortcut hint was part of the item's name ("Rename Ctrl+R"). The slot now sits in an
`aria-hidden` wrapper (`part="end"`), and a new `keyshortcuts` property sets
`internals.ariaKeyShortcuts` when the shortcut is real. Chromium's tree afterwards:
`menuitem "Rename"`; `menuitem "Save" keyshortcuts="Control+S"`. Firefox and WebKit naming is a
Stage 9 check. One test added; 14 in the file, passing in all three engines.

**Tests (11 new, 13 in the file):** the button's attributes and name; `label`; the menu's role,
name, link, and popover; showing while open with no events from code; open from markup and
never while disabled; item roles and states, and their updates (including an unknown type);
the check mark; group role and name; nothing on any host; axe closed, open, icon-only, and
disabled. All pass in Chromium, Firefox, and WebKit; the full suite is 750 in each engine.

## Stage 5 results (2026-11-29)

**Built** (`menu-button.ts`):

- **Button:** its native `click` (pointer, Enter, Space) opens the menu and focuses the first
  item, or closes it (cancelably) when open; Down / Up open on the first / last item; Escape
  closes a menu opened from code while focus is still on the button.
- **Menu keys** (on the menu, so they cover slotted items): Down / Up wrap and Home / End via
  `nextRovingIndex()`; type-ahead via `TypeAhead`, matching each item's label without its
  `start` / `end` adornments; Enter clicks the item; Space clicks it and, on a checkbox or radio
  item, keeps the menu open; Escape closes cancelably and is consumed; Tab focuses the button,
  closes not cancelably, and lets the browser move on; Right / Left do nothing.
- **Activation** (decisions E, F): a capture `click` listener on the host. A disabled item's
  click is stopped, like a disabled native control. Otherwise it closes (not cancelable) and
  focuses the button **before** the item's own listeners run. The choice waits for the page
  (decision N, amended 2026-12-05): from a one-time `window` listener, unless the click was
  canceled, it toggles a checkbox item, or checks a radio item and unchecks the others in its
  group (or the menu, with no group), then fires `minnow-select`.
- **Dismissal** (decision G): a capture `pointerdown` on the document while open closes the
  menu on a press outside, not cancelably, leaving focus where the press puts it; `focusout`
  to an element outside does the same. `mousedown` on the menu is prevented, so pressing a
  separator, group label, or padding keeps focus on the item.
- **Focus rule:** a close from any cause (including `hide()` from code) with focus on an item
  moves focus to the button, detected in `willUpdate` before the popover hides.
- Items get `tabindex="-1"` whenever the menu renders open, and are focused by script only.
- `focus()` on the menu button focuses its button.

**Measured (the spec's verify items):**

- **Tab from an item** in the top-layer menu: focusing the button first, then letting Tab's
  default run, moves focus to the element after the menu button (Shift+Tab: before it) in
  Chromium, Firefox, and WebKit. Tested.
- **WebKit host-role focus quirks** (Switch row): don't apply. Items are only focused by script,
  and every focus assertion passes in WebKit.
- **Space on a plain item** closes the menu and focuses the button; the Space key-up then lands
  on the button and does not reopen the menu, in all three engines. Tested.
- **Decision F with a real dialog:** an item whose `click` opens `<minnow-dialog>` hands focus
  to the dialog; closing it returns focus to the menu button. Tested.

**Changed from the draft:**

- `minnow-select` was first dispatched from a bubble listener on the host, which ran before page
  listeners added to the host itself, contradicting the documented order. It now fires from
  `window`. **Limit (for the docs):** a page listener that stops the click's propagation also
  stops `minnow-select`. (Superseded 2026-12-05 by decision N: a stopped click is chosen just
  after it.)
- The global `HTMLElementEventMap` already types `minnow-select` with Tabs' detail, so Menu
  Button's detail type is exported (`MinnowMenuSelectEventDetail`) but not added to the map,
  as Dialog does for `minnow-close`.

**Keyboard and focus test map (26 new tests, 39 in the file):**

| Row                     | Tests                                                                                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enter, Space (button)   | Enter opens…; Space opens…; a canceled `minnow-before-open`                                                                                                                                        |
| Down / Up (button)      | Down Arrow opens on the first item, Up Arrow on the last                                                                                                                                           |
| Enter (item)            | Enter activates an item…; Enter on a checkbox item toggles it and closes                                                                                                                           |
| Space (checkbox, radio) | Space toggles a checkbox item and checks a radio item without closing                                                                                                                              |
| Space (plain item)      | Space on a plain item activates it and closes, without reopening on key up                                                                                                                         |
| Down / Up (item)        | Down and Up move through items, wrapping, including disabled ones…                                                                                                                                 |
| Home / End              | Home and End go to the first and last item                                                                                                                                                         |
| Printable characters    | printable characters move to the next item starting with them…                                                                                                                                     |
| Escape                  | Escape closes, focuses the button, and is consumed; a canceled `minnow-before-close`; inside a modal dialog                                                                                        |
| Tab / Shift+Tab         | Tab closes (not cancelably) and moves on from the button; Shift+Tab moves back                                                                                                                     |
| Right / Left            | Right and Left do nothing                                                                                                                                                                          |
| Focus rules             | a click opens…; clicking an item…; a click outside…; pressing on a separator…; `hide()` with focus on an item…; decision F with a dialog; disabled does nothing; radio exclusivity without a group |

All pass twice in Chromium, Firefox, and WebKit; the full suite is 776 in each engine.

## Stage 6 results (2026-11-29)

**Styles** (`menu-button.styles.ts`):

- **Button:** Button's own stylesheet is applied first (decision H), so the button matches
  `<minnow-button>` and every `--minnow-button-*` token themes it (tested against a
  `minnow-button` in the same engine). The chevron (`part="indicator"`) flips while open.
- **Menu:** surface, subtle border, popup radius, raised shadow; below the button, aligned to
  its inline start, at least as wide (`data-match-anchor-width`, added in this stage).
- **Items:** at least 24px tall; a hover color; the focused item gets the selected colors plus an
  indicator bar at its inline start (Select's active-option style), drawn on `:focus` because
  items are focused by script for mouse and keyboard alike. Disabled items keep the disabled
  text color, also when focused. Checkbox and radio items reserve the check mark's box, so their
  labels align; the `end` hint sits at the inline end in the subtle color.
- **Groups:** the heading in the subtle color and the strong weight (there are no font-size
  tokens). **Separators:** a slotted `<hr>` becomes a one-line border.
- **Forced colors:** the menu gets a `CanvasText` border and `box-shadow: none` (set directly);
  the focused item uses `Highlight` / `HighlightText`, disabled items `GrayText`.
- **Motion:** item colors ease over the short duration, 0s under reduced motion; the menu opens
  instantly.

**Departures from the approved token table (for the reviewer):**

- **Menu height:** `--minnow-menu-max-block-size` defaults to the space available (`100dvh`,
  capped by the anchored popup to the room on screen), not `--minnow-popup-max-block-size`
  (20rem), which made a nine-item menu scroll in the browser check. Dialog made the same call.
- **Focused item:** `--minnow-menu-item-bg-focus` falls back to `--minnow-color-selected-bg`, not
  `--minnow-color-surface-hover`. The hover color is too close to the surface to be a focus
  indicator; the selected colors plus a bar at 3:1 or more are (tested).
- **More tokens than the table:** `--minnow-menu-border-color`, `--minnow-menu-offset`,
  `--minnow-menu-item-radius`, `--minnow-menu-item-bg-hover`, `--minnow-menu-item-fg-focus`,
  `--minnow-menu-item-indicator-color`, `--minnow-menu-item-indicator-width`,
  `--minnow-menu-item-hint-fg`, and `--minnow-menu-group-label-fg`, each with a semantic
  fallback and documented with `@cssprop`.
- The only values that aren't tokens are `100dvh` (a layout bound) and the chevron's
  `scaleY(-1)`.

**Checked in the browser pane** (dark and light): the button next to a plain `minnow-button`
matches; the focused item, the disabled item, the check marks, the separators, and the "Sort
by" heading read clearly; the nine-item menu shows in full.

**Tests (12 new, 51 in the file):** Button styles and tokens; the chevron; the menu's surface,
position, width, and token override; 4.5:1 item text, normal and focused, light and dark; the
focus colors and a bar at 3:1 or more; disabled dimming; 24px targets, the separator, the group
heading; label alignment and the hint at the inline end; the height default and its token; RTL
alignment and the bar at the inline start; reduced motion; forced colors. Two test fixes: the
separator test now presses the group heading (the 1px `<hr>`'s rounded center landed on the next
item), and the file registers `minnow-button` for the comparison. All pass twice in Chromium,
Firefox, and WebKit; the full suite is 788 in each engine.

## Stage 7 results (2026-11-29)

**Gaps found by mapping the spec to the tests, now covered (13 tests, 64 in the file):**

- `toggle()` / `toggle(force)` open and close silently, without moving focus.
- Escape on the button closes a menu opened in code.
- Open, close, and select events bubble and are composed; only the before-events are cancelable,
  and `minnow-before-close` isn't when an item is activated.
- `minnow-select`'s detail for a plain item: its id, `value: ''`, `checked: false`.
- The documented limit: a page listener that stops the click stops `minnow-select`, and the
  leftover window listener ignores the next click.
- Focus moved away in code closes the menu, not cancelably.
- An item added while open is reachable; a hidden item is skipped.
- `label` changes update the button's name.
- Checking a radio item in code changes only that item and fires nothing (code changes don't
  enforce exclusivity; for the docs).
- Removed while open, the menu leaves the top layer and outside presses no longer reach it;
  added back, it shows again.
- Inside another component's shadow root: keys, focus, and Escape work.
- A `<minnow-tooltip>` describes the button (`[ariaTarget]()`).
- axe in the dark theme, RTL, with hints and `keyshortcuts`, with an unnamed group, and inside a
  modal dialog.

No defects found.

**Test map:**

| Spec row                                   | Tests                                                                                                                      |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Button role, has popup, expanded, controls | renders a native button that has a menu popup…; shows the menu while open, with aria-expanded…                             |
| Button name                                | named by its slotted text; names an icon-only button by label; label changes                                               |
| Menu role and name                         | renders the menu in the same tree, named by and linked to the button                                                       |
| Item roles, checked, disabled              | gives items their roles and states…; updates item roles and states…; the check mark                                        |
| Item name and key shortcut (decision L)    | leaves the end hint out of the name, and announces keyshortcuts only when set                                              |
| Group, separator                           | gives groups the group role…; the separator line and group heading                                                         |
| Host semantics                             | puts nothing on any host; the scaffold tests                                                                               |
| Keyboard rows                              | the Stage 5 map, plus Escape on the button with a menu opened in code                                                      |
| Focus rules                                | the Stage 5 map, plus focus moved away in code; `toggle()` doesn't move focus                                              |
| Properties (`open`, `disabled`, `label`)   | approved defaults; reflection; opens from markup, never while disabled; `toggle()`; label changes                          |
| Item properties                            | defaults and reflection; `type` / `checked` / `disabled` updates; `value` and `checked` in `minnow-select`; `keyshortcuts` |
| Events                                     | event flags; the activation order; canceling open and close; `minnow-select` detail; stopped and canceled clicks           |
| Edge cases                                 | items added or hidden while open; code radio checks; removal while open; inside a shadow root; a tooltip                   |
| Styling (Stage 6)                          | the 12 styling tests                                                                                                       |
| axe                                        | closed, open, icon-only, disabled; dark, RTL, hints, unnamed group, inside a dialog                                        |

All pass three times in Chromium, Firefox, and WebKit; the full suite is 801 in each engine.

## Stage 8 results (2026-11-29)

- **JSDoc:** checked against the regenerated manifest; every public property, method, event,
  slot, part, and custom property of the three elements has a description. The 21 `@cssprop`
  tokens are documented on `minnow-menu-button`, where authors set them.
- **`menu-button.docs.md`:** usage; when to use a menu button (and links for navigation); nine
  runnable examples (actions, checkbox and radio items in a group, shortcut hints with a disabled
  item, icons, an icon-only button with a tooltip, an item that opens a dialog, RTL, tokens,
  parts); listening for choices; API tables for all three elements; accessibility notes; known
  limits (no submenus or links, a stopped click stops `minnow-select` (since changed, decision N), radio items checked in
  code); do and don't.
- **Site:** Menu Button joined the Actions group, with an illustration, and left the planned
  list; the home page says "Twelve built, twenty planned". `npm run docs:build` passes.
- **Checked in the browser pane:** every example renders; choosing "Duplicate" reports it and
  returns focus to the button; a radio choice unchecks the others; the dialog example focuses the
  dialog's Cancel and, on close, returns focus to the menu button; no console errors.
- **Corrected while checking:** the docs first said the menu opens below and flips only without
  room. The anchored popup's `position-try-order: most-block-size` (from Select's Stage 6) opens
  it on the side with more room, so a button low on the screen opens its menu above. The docs now
  say so. Whether a menu should prefer below when it fits is a possible follow-up for the shared
  popup, not changed here.

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | Menu Button and Menu and Menubar patterns and both examples linked (fetched 2026-11-29); five deviations with reasons and sources                                                                                                                                                                                                                                                               |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Native `<button>` (branch A); shadow `role="menu"` (branch C); items and groups with host roles through `ElementInternals` (branch B); `<hr>` separators. The only ARIA attributes are the button's `aria-haspopup` / `aria-expanded` / `aria-controls` / `aria-label` and the menu's role and `aria-labelledby`. Nothing on any host                                                           |
| Every APG key is implemented and tested                                             | Met         | All 12 rows of the keyboard table, with real key events in three engines (Stage 5 map). Right / Left are no-ops by decision A                                                                                                                                                                                                                                                                   |
| Focus is visible, never lost, and restored where required                           | Met (fixed) | Items: the selected colors and a bar at 3:1 (Stage 6). Restored to the button after Escape, a choice, `hide()`, and a dialog opened from an item (Stage 5). After the dry run: a test for the button's focus ring after a keyboard close, and a test plus a docs note for disabling while an item has focus (focus leaves the menu, as CLAUDE.md 3.5 allows; authors are told to move it first) |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 2 axe tests: closed, open, icon-only, disabled, dark, RTL, hints and `keyshortcuts`, an unnamed group, inside a dialog                                                                                                                                                                                                                                                                          |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and test page are ready; every result cell is empty                                                                                                                                                                                                                                                                                                                           |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | Only `100dvh` and the chevron's `scaleY(-1)` aren't tokens (recorded in Stage 6); the eight parts across three elements are on the generated page; forced colors under emulation (a real Contrast theme in Stage 9)                                                                                                                                                                             |
| Works in plain HTML with no framework; form behavior tested                         | Met (fixed) | Not form-associated. After the dry run: a test that the button never submits an enclosing form by click or Enter. The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                    |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met (fixed) | Regenerating changes nothing; every public item is described. After the dry run: a tenth example, a disabled menu button with a nearby reason; the Stage 9 test page was regenerated                                                                                                                                                                                                            |
| No breaking change without a changelog entry                                        | Met (fixed) | Nothing existing changed. After the dry run: `.changeset/menu-button.md` (minor), and the missing `.changeset/dialog.md` (minor)                                                                                                                                                                                                                                                                |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-29 after the diff was approved: the Menu Button row (focus before an item's action, `minnow-select` from `window`, Tab from a top-layer menu), the Anchored popups row (the side with more room; Menu Button's height default), and a new All (event typing) row                                                                                                                |

**Also open for the reviewer to accept:** the Stage 6 token-table departures (menu height,
focus colors, nine extra tokens); the shared popup's side choice (Stage 8).

## Fixes from the 2026-12-05 Button audit

Behavior fix, no API change: `variant` and `size` on `minnow-menu-button`, and `type` on
`minnow-menu-item`, no longer reflect their defaults (Lit's `useDefault`). A menu button no longer
gets `variant="default" size="m"`, a normal item no longer gets `type="normal"`, and an unknown
`variant` or `size` stays as the author wrote it (tested; CLAUDE.md section 5, reflected
properties).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `demos/menu-button-example.html` was generated on 2026-11-29 from every
   example in `menu-button.docs.md`, in order (regenerated 2026-11-29 after the dry run added the
   disabled example). Each example has an `<h2>` label under the page's
   `<h1>`. A "Start here" field at the top gives Tab a fixed starting point, and an "After the
   examples" field closes the page. If the docs examples change, regenerate it the same way. The
   build agent couldn't serve this page (local servers are blocked for it), so open it once and
   check that each menu opens; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/menu-button-example.html`.
4. Reload the page before each pairing, so checkbox and radio items start as written.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Exact wording differs between
screen readers and versions, so record what is actually spoken. A row passes when every item in
"Must convey" is announced and nothing extra or wrong is. Extra or wrong includes:

- the button announced without its popup ("menu button", "has popup", or similar) or its state
- an item read without its role, or a checkbox or radio item without its state
- a shortcut hint ("Ctrl+Z") read as part of an item's name
- the chevron, a check mark, or an icon read
- the group heading read twice ("Sort by, Sort by")
- the separator reached as a stop by the arrow keys
- focus left on the page body after the menu closes

Screen readers usually switch to focus mode (or "forms mode") when a menu opens. If one doesn't,
note it and switch by hand (NVDA: `NVDA+Space`).

### Scenarios (same for every pairing)

| #   | Element (example)                       | Must convey                                                                                                                                        |
| --- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "Actions" button: reach it              | Button "Actions"; menu button / has popup; collapsed                                                                                               |
| S2  | Open it (Enter)                         | Menu "Actions" (if the screen reader names menus); item "Rename", menu item; position "1 of 4" if reported. Expanded on the button if re-read      |
| S3  | Down Arrow through the items            | Rename, Duplicate, Archive, Delete, then wraps to Rename. The separator is never a stop                                                            |
| S4  | Enter on "Duplicate"                    | The menu closes; focus is on "Actions", collapsed. The status "Chose: duplicate" is announced if the screen reader speaks status changes (record)  |
| S5  | Escape from an open menu                | Closes; focus on "Actions", collapsed                                                                                                              |
| S6  | "View" menu: open, arrow through        | "Word wrap", checkbox (or menu item checkbox), checked; "Line numbers", not checked; entering the group: "Sort by" (group); "Name", radio, checked |
| S7  | Space on "Line numbers", then on "Size" | "Line numbers" becomes checked; the menu stays open. "Size" becomes checked; Name is no longer checked when you arrow back                         |
| S8  | "Edit" menu: arrow through              | "Undo" (no "Ctrl+Z" in its name); "Redo", unavailable / dimmed, still reached; Enter on Redo does nothing                                          |
| S9  | "Share" menu                            | "Copy link", "Email"; the icons are not read                                                                                                       |
| S10 | Icon-only button                        | Button "More actions", menu button; the tooltip's "More actions" as a description (may duplicate the name; record). The dots are not read          |
| S11 | "File" menu: choose "Delete…"           | The dialog "Delete file?" opens with focus on "Cancel". Close it: focus returns to "File", announced as the menu button                            |
| S12 | Arabic example                          | Button "إجراءات"; items in Arabic (Arabic voice if installed); Down Arrow still moves to the next item                                             |
| S13 | Type-ahead: open "Actions", type "a"    | Focus jumps to "Archive"                                                                                                                           |
| S14 | Tab from an open menu                   | The menu closes; focus moves to the next control after the button (the next example's button), never into the menu again                           |
| S15 | "Export" (disabled)                     | Tab skips it. In browse mode / with VO keys: button "Export", unavailable / dimmed; the reason below it is readable                                |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Click "Start here", then Tab to the example's
button.

| #   | Steps                                                                                                                                | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `Tab` to "Actions"                                                                                                                   |                     |        |
| S2  | `Enter`                                                                                                                              |                     |        |
| S3  | `Down Arrow` five times                                                                                                              |                     |        |
| S4  | Arrow to "Duplicate"; `Enter`                                                                                                        |                     |        |
| S5  | `Enter` to reopen; `Escape`                                                                                                          |                     |        |
| S6  | `Tab` to "View"; `Enter`; `Down Arrow` through all items                                                                             |                     |        |
| S7  | Arrow to "Line numbers"; `Space`; arrow to "Size"; `Space`; `Up Arrow`                                                               |                     |        |
| S8  | `Escape`; `Tab` to "Edit"; `Enter`; `Down Arrow`; `Enter`                                                                            |                     |        |
| S9  | `Tab` to "Share"; `Enter`; `Down Arrow`                                                                                              |                     |        |
| S10 | `Tab` to the icon-only button                                                                                                        |                     |        |
| S11 | `Tab` to "File"; `Enter`; `Down Arrow`; `Enter`; then `Escape`                                                                       |                     |        |
| S12 | `Tab` to "إجراءات"; `Enter`; `Down Arrow`                                                                                            |                     |        |
| S13 | Back on "Actions": `Enter`; type `a`                                                                                                 |                     |        |
| S14 | With "Actions" open: `Tab`                                                                                                           |                     |        |
| S15 | From the icon-only button, `Tab` (focus should land on "File", skipping "Export"); then `NVDA+Space` and `Up Arrow` back to "Export" |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings, Advanced,
turn on "Press Tab to highlight each item on a webpage", or Tab skips every button (CLAUDE.md
section 5, Button row). `VO` = `Control+Option`. In an open menu, the plain arrow keys move
between items; if they don't, turn Quick Nav off with `Left Arrow + Right Arrow`.

| #   | Steps                                                                                                                    | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `Tab` to "Actions"                                                                                                       |                     |        |
| S2  | `Return`                                                                                                                 |                     |        |
| S3  | `Down Arrow` five times                                                                                                  |                     |        |
| S4  | Arrow to "Duplicate"; `Return`                                                                                           |                     |        |
| S5  | `Return` to reopen; `Escape`                                                                                             |                     |        |
| S6  | `Tab` to "View"; `Return`; `Down Arrow` through all items                                                                |                     |        |
| S7  | Arrow to "Line numbers"; `Space`; arrow to "Size"; `Space`; `Up Arrow`                                                   |                     |        |
| S8  | `Escape`; `Tab` to "Edit"; `Return`; `Down Arrow`; `Return`                                                              |                     |        |
| S9  | `Tab` to "Share"; `Return`; `Down Arrow`                                                                                 |                     |        |
| S10 | `Tab` to the icon-only button                                                                                            |                     |        |
| S11 | `Tab` to "File"; `Return`; `Down Arrow`; `Return`; then `Escape`                                                         |                     |        |
| S12 | `Tab` to "إجراءات"; `Return`; `Down Arrow`                                                                               |                     |        |
| S13 | Back on "Actions": `Return`; type `a`                                                                                    |                     |        |
| S14 | With "Actions" open: `Tab`                                                                                               |                     |        |
| S15 | From the icon-only button, `Tab` (focus should land on "File", skipping "Export"); then `VO+Left Arrow` back to "Export" |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right to move; double-tap to activate.
There are no arrow keys, Tab, Escape, or type-ahead: S3 becomes swiping, S5 the two-finger
scrub, and S13 and S14 are "n/a".

| #   | Steps                                                        | Actual announcement | Result |
| --- | ------------------------------------------------------------ | ------------------- | ------ |
| S1  | Swipe to "Actions"                                           |                     |        |
| S2  | Double-tap                                                   |                     |        |
| S3  | Swipe right through the items, then past the last one        |                     |        |
| S4  | Swipe to "Duplicate"; double-tap                             |                     |        |
| S5  | Reopen; two-finger scrub                                     |                     |        |
| S6  | Swipe to "View"; double-tap; swipe through                   |                     |        |
| S7  | Double-tap "Line numbers"; reopen; double-tap "Size"; reopen |                     |        |
| S8  | Swipe to "Edit"; double-tap; swipe to "Redo"; double-tap     |                     |        |
| S9  | Swipe to "Share"; double-tap; swipe through                  |                     |        |
| S10 | Swipe to the icon-only button                                |                     |        |
| S11 | Swipe to "File"; double-tap; swipe to "Delete…"; double-tap  |                     |        |
| S12 | Swipe to "إجراءات"; double-tap; swipe through                |                     |        |
| S13 | n/a on touch (record "n/a")                                  |                     |        |
| S14 | n/a on touch (record "n/a")                                  |                     |        |
| S15 | Swipe to "Export"                                            |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                    | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each button looks like a Minnow button with a chevron that flips while open; menus have a border and shadow; separators, the "Sort by" heading, check marks, icons, and hints line up           |        |      |         |                |              |
| Placement          | Menus line up with the button's start edge and are at least as wide; a button near the bottom opens its menu above (the side with more room); a long menu scrolls only when the screen is short |        |      |         |                |              |
| Keyboard           | Enter, Space, Down, Up open; arrows wrap; Home / End; type-ahead; Enter chooses and closes; Space toggles checkbox and radio items without closing; Escape closes; Tab closes and moves on      |        |      |         |                |              |
| Focus              | The focused item shows the selected colors and a bar; after a choice or Escape, the button has a visible focus ring; a click outside leaves focus where you clicked                             |        |      |         |                |              |
| Pointer            | Clicking the button opens and closes; clicking an item chooses it; clicking a disabled item, the heading, or a separator does nothing; hover highlights items (on devices that hover)           |        |      |         |                |              |
| Dialog example     | "Delete…" opens the dialog; closing it returns focus to "File"                                                                                                                                  |        |      |         |                |              |
| Target size        | Each item is at least 24 CSS px tall; the icon-only button is at least 24×24 (DevTools box model)                                                                                               |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The menu has a visible border; the focused item uses the highlight color; disabled items are gray; check marks show. Others: "n/a" |        |      |         |                |              |
| RTL                | The Arabic example: the menu lines up with the button's right edge; the focus bar is on each item's right; Down Arrow still moves down                                                          |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: menus stay on screen, scroll when tall, and nothing is clipped; the page doesn't scroll sideways                                  |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: item colors change instantly; the menu never animates                                                                                                   |        |      |         |                |              |
| Touch              | Tapping the button opens the menu; tapping an item chooses it; tapping outside closes it; no hover color sticks                                                                                 |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Scope.**
  - **Recommended:** action items, checkbox items, and radio items, with groups and `<hr>`
    separators. No submenus (Menubar, backlog row 25, adds them) and no link items.
  - Alternative: action items only; checkbox and radio items later.
  - Alternative: add link items now (`href` on an item renders a shadow `<a>`).
- **B. Element names.**
  - **Recommended:** `minnow-menu-button`, `minnow-menu-item`, `minnow-menu-group`. The item and
    group are shared with Menubar, so they have no parent name, like `minnow-option`. CLAUDE.md
    section 2 gets a naming exception (shown as a diff first).
  - Alternative: `minnow-menu-button-item` and `minnow-menu-button-group`; Menubar gets its own.
- **C. Item kinds.**
  - **Recommended:** one `minnow-menu-item` with `type="normal" | "checkbox" | "radio"`.
  - Alternative: three elements (`minnow-menu-item`, `minnow-menu-item-checkbox`,
    `minnow-menu-item-radio`).
- **D. Radio groups.**
  - **Recommended:** `<minnow-menu-group label="…">` (role `group`) scopes radio exclusivity and
    names the set; radios outside any group form one set for the menu. The label also shows as
    a small heading.
  - Alternative: groups only by separators, with no group element.
- **E. Activation events and closing.**
  - **Recommended:** the item gets a native-shaped `click` (pointer and keyboard), and the menu
    button fires `minnow-select` with `{ item, value, checked }`, so authors can listen per item
    or once. Clicking any item closes the menu; Space on a checkbox or radio item toggles without
    closing.
  - Alternative: `minnow-select` only, no keyboard `click`.
  - Alternative: checkbox and radio items stay open on click too.
- **F. Focus before the action.**
  - **Recommended:** when an item is activated, the menu closes and the button is focused
    **before** the item's `click` listeners run (a capture listener on the menu button), so an
    action that opens a dialog returns focus to the button afterwards.
  - Alternative: close after the listeners run (the order of the APG example), which loses focus
    when an item opens a dialog.
- **G. Dismissal.**
  - **Recommended:** a click outside, or focus leaving (Tab), closes the menu without
    cancellation; Escape and clicking the button close it cancelably.
  - Alternative: only Escape and the button close it.
- **H. The trigger's look.**
  - **Recommended:** a native `<button>` styled with Button's styles and tokens, plus a chevron
    (`part="indicator"`), so it matches `minnow-button`.
  - Alternative: render a `minnow-button` inside, which would put the button in a nested shadow
    root and break the same-tree `aria-labelledby` from the menu.
- **I. Disabled items.**
  - **Recommended:** focusable and reached by the arrow keys and type-ahead (APG), announced as
    unavailable; activating does nothing.
  - Alternative: skip them, as Select skips disabled options.
- **J. Button content.**
  - **Recommended:** the button's text goes in the `button` slot and the items in the default
    slot, because menus usually have many items and each would otherwise need a `slot`.
  - Alternative: button text in the default slot and each item in `slot="item"`, as Tabs does
    with `slot="tab"`.
- **K. CLAUDE.md.**
  - **Recommended:** add the naming exception (section 2) and a Menu Button note in section 5
    only for what Stages 4–5 measure; each shown as a diff first.

**Found in Stage 4, decided on 2026-11-29 ("Keep out of name"):**

- **L. Shortcut hints and the item's name.**
  - **Approved:** the `end` hint is visual only, left out of the item's name; a `keyshortcuts`
    property announces the shortcut (`aria-keyshortcuts`) when the author says the key works.
  - Alternative: leave the hint in the name.

**Found in the component API audit, fixed on 2026-12-05 ("Yes, fix the bugs"):**

- **M. Form association.** The host is form-associated with no value, so a `<fieldset disabled>`
  disables it (computed in `willUpdate` with `src/internal/fieldset-disabled.ts`, CLAUDE.md
  section 5) and an external `<label for>` reaches it, as with a native `<button type="button">`.
  It never submits or resets its form; `form` is read-only. No `name`: nothing is submitted.
- **N. Click behavior** (Button's decision 10, through `src/internal/activation.ts`):
  - `el.click()` and a `<label for>` aimed at the host are forwarded to the inner button, so
    they open the menu.
  - The button opens or closes only if the page didn't cancel its `click`.
  - An item's choice (its `checked` change and `minnow-select`) waits until the page's listeners
    have seen the click, and a canceled click chooses nothing, as a canceled click leaves a
    native checkbox as it was. The menu still closes and focuses the button first (decision F).
    A stopped click is chosen just after it, so `checked` and `minnow-select` always agree.
    Shared with Menubar in `chooseAfterClick()` (`src/internal/menu-activation.ts`).

**Approved on 2026-12-05 ("Make variant, size and pill real attributes"):**

- **O. Button's appearance attributes.** The audit found that `variant`, `size`, and `pill`
  already styled the button through Button's styles (decision H), with no property, type, docs,
  or warning. They are now real properties with Button's values, converters, and reflection
  (button.spec.md decisions 9, 11, and 12), sharing `BUTTON_VARIANTS` and `BUTTON_SIZES` from
  `src/components/button/button-appearance.ts` (so importing them doesn't register
  `<minnow-button>`). They change only the button: the menu and its items look the same in
  every variant and size. The chevron follows the size's text size (12px at `xs` to 20px at
  `xl`); at `m` it keeps `--minnow-control-size`. Unknown values show the default and warn, naming
  `minnow-menu-button`. Recorded as an exception in CLAUDE.md section 6.

## Amendment (2026-12-08): solid highlight, no bar

The focused item is now a solid highlight in the action colors (`--minnow-menu-item-bg-focus` / `-fg-focus` fall back to
`--minnow-color-action-bg` / `-fg`): 5.5:1 against the surface in the light theme and 7.7:1 in
dark, so it meets 3:1 and isn't shown by color alone. The bar at the inline-start edge is removed
(requested by the maintainer), with `--minnow-menu-item-indicator-color` and `-width`, which were public tokens: a breaking change,
recorded in the changelog. A focused disabled item keeps the disabled text and shows a ring inside its edge in the focus color instead of the highlight. Forced colors are unchanged (Highlight / HighlightText).
