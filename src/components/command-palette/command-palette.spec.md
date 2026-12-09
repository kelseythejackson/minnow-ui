# `minnow-command-palette` specification

**Status:** Stage 2 approved 2026-12-08 (Stage 1 decided **component**, decision A); Stage 2b drafted 2026-12-08 (`command-palette.visual.md`, Figma "Command Palette – spec mockup"), approved 2026-12-08 with amendments V1–V3; CLAUDE.md updated per decision N on 2026-12-08; Stage 3 (scaffold) done 2026-12-08; Stage 4 (semantics) done 2026-12-08 with amendment S1; Stage 5 (keyboard and focus) done 2026-12-08; Stage 6 (styling) done 2026-12-08; Stage 7 (tests) done 2026-12-08; Stage 8 (docs) done 2026-12-08; Stage 9 (cross-browser and screen readers) next
**Approval:** Kelsey Jackson, 2026-12-08, in chat: "Approve as drafted" (decisions A–N, each the
recommended option).

**Requested:** 2026-12-08 ("Command Palette"). Backlog row 46: "Combobox in a modal Dialog;
Stage 1 decides component or documented composition" (CLAUDE.md section 9, `docs/backlog.md`).

## Assumptions

- WCAG 2.2 AA; the last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3,
  shadow DOM (CLAUDE.md sections 2 and 3).
- Everything not listed here behaves as Dialog's approved decisions B, D, F, H, and K and
  Combobox's approved decisions C, J, and N say, and isn't re-argued.
- **Measured 2026-12-08:** one Playwright 1.65 probe in Chromium, Firefox, and WebKit (session
  scratchpad, `palette-probe.mjs`, not in the repository): a shadow `<input role="combobox">` in a
  shadow `<dialog>`, a shadow `role="listbox"` around a slot, and light-DOM items with the
  `option` role through their own `ElementInternals`. Results are quoted where used.
- **Not measured:** axe, Firefox's and WebKit's accessibility trees, any screen reader, the docs
  site. Items not measured are marked **verify**. Stage 9 cells are empty.

## Summary

|                 |                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Element         | `minnow-command-palette`; sub-elements `minnow-command-palette-item`, `minnow-command-palette-group`                                             |
| Class           | `MinnowCommandPalette` (`MinnowCommandPaletteItem`, `MinnowCommandPaletteGroup`)                                                                 |
| APG pattern     | [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) inside a [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| Native element  | none for the combobox part (`<input list>` can't be styled or extended; combobox.spec.md); `<dialog>` for the modal                              |
| Form-associated | No                                                                                                                                               |
| Open contract   | Yes, as Dialog (opened from code only)                                                                                                           |

**Purpose.** A modal search field over a list of commands: the person types a few letters, the
list narrows, and Enter runs the highlighted command. It gives keyboard users one place to reach
any action in an app, and lets everyone find an action by name instead of by where it lives.

**Use cases**

- An app-wide "go to" and "do" list (open a file, switch a theme, sign out), opened by a shortcut
  and a visible button.
- Jumping to a page or record by name, with results from a server.
- A searchable list of an editor's actions, each showing its own keyboard shortcut.

**Non-goals**

- A search field that submits to a results page: use Input with `type="search"` in a `<search>`
  landmark.
- Picking a value for a form: use Combobox (editable) or Select.
- A menu of a few actions from a button: use Menu Button.
- Fuzzy ranking or reordering of results (decision G).
- Nested pages of commands as built-in API (decision J; a docs recipe instead).

## Stage 1: component or documented composition

The backlog left this open. The composition `<minnow-dialog>` + `<minnow-combobox>` was checked
against what a palette needs, from the approved specs and the code:

| Need                                                                       | `<minnow-dialog>` + `<minnow-combobox>` (approved behavior)                                                                                             | Covered? |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| The list sits in the dialog, under the field, and the dialog grows with it | The list is a `popover="manual"` placed by `anchored-popup.ts` over the dialog, capped at the popup height (combobox.spec.md decisions A, R; from code) | No       |
| Every command shows as soon as it opens                                    | The list never opens on focus; it opens on typing or Down (decision H)                                                                                  | No       |
| Enter runs the highlighted command and the palette closes                  | Enter puts the option's text in the field and closes the list only (decisions D, E); the page would close the dialog from `minnow-select`               | Partly   |
| The first match is ready for Enter                                         | Yes, with `auto-select`                                                                                                                                 | Yes      |
| One Escape closes the palette                                              | Escape closes the list, then clears the text, then the dialog closes: up to three presses (decision F; tested in a modal `<dialog>`)                    | No       |
| Commands with an icon, a description, and a shortcut hint                  | `minnow-option` is text only (select.spec.md decision C)                                                                                                | No       |
| Not a form value                                                           | Combobox is form-associated and validates (`restrict`, `required`); harmless but noise                                                                  | Partly   |
| Results count announced                                                    | Yes (decision J)                                                                                                                                        | Yes      |
| Filtering by words and by hidden keywords                                  | Word-start filter, yes; keywords would need a custom `filter` reading data attributes                                                                   | Partly   |
| Empty and loading states                                                   | Neither                                                                                                                                                 | No       |

Four needs are missing and three are partial, and the missing ones change Combobox's approved
behavior (opening rules, Escape, Enter), so options on Combobox would make it two components in
one. **Finding: a component.** It reuses Dialog's base (as Alert Dialog and Drawer) and
Combobox's filter, status, and active-option code; it adds the inline list and rich items.

## APG pattern link

- Patterns:
  - [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), editable, listbox popup,
    "list autocomplete with automatic selection" (read for combobox.spec.md, 2026-11-30;
    examples last updated 2025-08-12).
  - [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) (dialog.spec.md).
- The APG has no command palette example. A palette is a combobox whose listbox popup is always
  shown while the dialog is open (`aria-expanded="true"` throughout), inside a modal dialog that
  the combobox's field opens into.
- Native element: none for the combobox (combobox.spec.md, measured 2026-11-30). `<dialog>` with
  `showModal()` for the modal, wrapped in the shadow root as Dialog.

## Deviations

| Deviation                                                                                                             | Reason                                                                                                                                                                                  | Source / evidence                                                                                   |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| The listbox is always expanded; Escape closes the dialog in one press instead of first closing the list               | The list is the dialog's content, not a popup over the page; closing only the list would leave an empty dialog. Combobox's "Escape clears" is optional in APG and left out (decision E) | APG Combobox keyboard table (Escape: "Dismisses the listbox if it is displayed"; clearing optional) |
| Enter runs a command instead of setting the field's value                                                             | The field is a search, not a value; APG's "accepts the focused option" becomes "chooses" it                                                                                             | Decision F                                                                                          |
| Alt + Down / Alt + Up do nothing                                                                                      | Optional in APG; they only open and close the list, which is always open                                                                                                                | APG Combobox keyboard table                                                                         |
| No Open button                                                                                                        | Optional in APG; it opens and closes the list, which is always open. Touch screen readers reach the options by swiping (decision C; **verify** in Stage 9)                              | combobox.spec.md decision I's reason                                                                |
| Options are light-DOM elements referenced with `ariaActiveDescendantElement`, not mirrored same-tree IDs (decision C) | Items hold icons and markup that mirroring can't copy                                                                                                                                   | Probe 2026-12-08 (measured, below)                                                                  |

## Roles, states, and properties

| Item               | Value(s)                                                                                                                             | Set on                                                                                           | Driven by                     | APG requirement                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------- | -------------------------------- |
| Dialog             | `dialog`, modal                                                                                                                      | Shadow `<dialog part="dialog">`, `showModal()`                                                   | `open`                        | Dialog                           |
| Dialog name        | `label`, else the `commandPalette` term ("Command palette")                                                                          | Shadow `<dialog aria-label>`                                                                     | `label` (decision D)          | Dialog: required                 |
| Combobox           | `combobox` on a native `<input type="text">`                                                                                         | Shadow `<input part="input">`                                                                    | always                        | Combobox: required               |
| Combobox name      | the dialog's name (`label` or the term); the placeholder is never the name                                                           | Shadow `<label>` (visually hidden unless `show-label`) with `for`                                | `label` / term                | Combobox: required               |
| Expanded           | `aria-expanded="true"`                                                                                                               | Input                                                                                            | always true while open        | Required                         |
| Popup              | `aria-controls` the listbox                                                                                                          | Input → shadow listbox (same tree, ID)                                                           | always                        | Required                         |
| Autocomplete       | `aria-autocomplete="list"`                                                                                                           | Input                                                                                            | always (no inline completion) | Required for list                |
| Active option      | `ariaActiveDescendantElement` = the active item host; DOM focus stays in the input                                                   | Input (element reflection, pointing at a light-DOM item: an ancestor tree)                       | arrows, typing (first match)  | Required                         |
| Listbox            | `listbox`, named like the combobox                                                                                                   | Shadow `<div part="listbox" role="listbox" aria-labelledby>` around the default slot             | always                        | Required                         |
| Option             | `option`                                                                                                                             | Each `minnow-command-palette-item` host, `internals.role`                                        | always                        | Required                         |
| Option name        | every visible part, comma-separated: the default slot, the `description` slot, the `end` slot ("Open file, Browse the disk, Ctrl O") | Item `internals.ariaLabel` (amendment S1)                                                        | content                       | Required                         |
| Option description | none: the description is part of the name (amendment S1), so it isn't read twice                                                     | —                                                                                                | —                             | Optional                         |
| Selected           | `aria-selected="true"` on the active item only                                                                                       | Item `internals.ariaSelected`                                                                    | active item                   | Required (APG examples)          |
| Disabled           | `aria-disabled="true"`                                                                                                               | Item `internals.ariaDisabled`; also through a disabled group                                     | `disabled`                    | Listbox                          |
| Shortcut           | `aria-keyshortcuts`                                                                                                                  | Item `internals.ariaKeyShortcuts`                                                                | `keyshortcuts` (decision K)   | Optional (ARIA 1.2)              |
| Group              | `group`, named by its heading                                                                                                        | `minnow-command-palette-group` host `internals.role`; name by `internals.ariaLabel` from `label` | `label`                       | Listbox (optional)               |
| Busy               | `aria-busy="true"` while `loading`                                                                                                   | Shadow listbox                                                                                   | `loading` (decision H)        | Not in APG; ARIA                 |
| Results status     | `role="status"`, polite                                                                                                              | Shadow `<div part="status">`, visually hidden                                                    | Combobox decision J's rule    | Not in APG (Combobox decision J) |
| Host semantics     | No `role` / `aria-*` attributes on any host                                                                                          | Hosts                                                                                            | CLAUDE.md 3.3                 |                                  |

## Keyboard

Focus is in the field the whole time the palette is open (`aria-activedescendant` model).

| Key                       | Action                                                                                                        | Provided natively? | Test                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------ | --------------------------------------------------- |
| Printable characters      | Type in the field; the list filters; the first enabled match becomes active (automatic selection)             | Typing: yes        | Real typing; active item after each key             |
| Down Arrow                | Next enabled item; wraps to the first                                                                         | No                 | Real Down, including the wrap and skipping disabled |
| Up Arrow                  | Previous enabled item; wraps to the last                                                                      | No                 | Real Up, as Down                                    |
| Enter                     | Chooses the active item (decision F); with nothing active (no matches), does nothing                          | No                 | Real Enter, with and without matches                |
| Escape                    | Closes the palette, as a user close (Dialog's native close request); focus returns to the invoker             | Native `cancel`    | Real Escape, with text and without                  |
| Tab / Shift + Tab         | Moves through the dialog's focusable elements (the field, then any footer content), wrapping; never leaves it | Native modal       | Real Tab from the field                             |
| Left / Right / Home / End | Move the caret (native); the active item stays (the list is a result set, not a value being edited)           | Yes                | Real keys: caret moves, active unchanged            |
| Backspace / Delete        | Edit the text (native); the list filters again and the first match becomes active                             | Yes                | Real keys                                           |
| Page Up / Page Down       | Not handled (APG Combobox has none); left to the field                                                        | —                  | `defaultPrevented` false                            |

No keys beyond APG's are added (CLAUDE.md 3.4). Ctrl + N / Ctrl + P and the like are left out
(Considered and left out).

## Focus rules

- **Focusable:** the shadow `<input>`; the items are never focused (`tabindex` unset, measured
  `-1` from `tabIndex` with no attribute in all three engines). Slotted `footer` content keeps its
  own focus.
- **On open:** the field, always (overrides Dialog's decision F order: `initialFocusSlots()` hook
  and an override of the initial-focus step), with its text selected if any.
- **On choosing an item:** the palette closes and focus returns to the invoker **before**
  `minnow-select` is dispatched, so a command that opens a dialog or moves focus keeps its own
  focus (Menu Button's rule, `menu-activation.ts`; decision F).
- **On close (Escape, close request, `hide()`):** focus returns to the invoker (Dialog's native
  restoration), or the body if it's gone; the docs tell authors to move it from `minnow-close`.
- **Items removed while active** (server results replaced): the first enabled match becomes
  active; focus never moves.
- **Indicator:** the field shows the text field's ring while focused; the active item is shown
  by background plus an inline-start bar (not color alone), as Combobox; forced colors use
  Highlight.
- **Pointer:** a click on an enabled item chooses it; `pointerdown` on the list is canceled so
  focus stays in the field (Combobox). Hover draws an outline and never moves the active item.

## Flagged risks

| Source (section 5 row or "new")                  | Difficulty                                                                                                                                                                                                                                                                                                                                                                 | Mitigation                                                                                                                                                                                                                                                                                                                                                                                               | Status            |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| All                                              | IDREFs can't cross shadow boundaries                                                                                                                                                                                                                                                                                                                                       | `aria-controls` and the labels stay in the shadow root; the active item (light DOM) is set with `ariaActiveDescendantElement`, which may point to an ancestor tree. **Measured:** the property exists, is set, and reads back in Chromium, Firefox, and WebKit; Chromium's tree shows `combobox "Commands" focused expanded activedescendant=[node]` (the target node's identity is **verify**, Stage 4) | Measured (partly) |
| new: option name from content                    | A light-DOM item with the `option` role is named from all its flat-tree text. **Measured (Chromium):** `option "Open file Browse the diskCtrl O"`: the parts run together. Named from the default slot alone, axe 4.14's `label-content-name-mismatch` (WCAG 2.5.3, ACT 2ee8b8) fails every item with a description or `end` hint (measured in all three engines, Stage 4) | The item sets `internals.ariaLabel` to its default slot's, description's, and `end` hint's text, comma-separated, refreshed on text and slot mutations (amendment S1); shortcut through `ariaKeyShortcuts`. axe accepts the comma-separated form (measured)                                                                                                                                              | Done (Stage 4)    |
| All (testing)                                    | CDP doesn't report some properties; axe sees internals roles only under the `internals` property names                                                                                                                                                                                                                                                                     | Store internals as `internals` (Icon's finding); assert `ariaKeyShortcuts` and `ariaDescription` on the internals object; Stage 9 confirms                                                                                                                                                                                                                                                               | Designed          |
| Combobox                                         | `aria-activedescendant` from a shadow input has uneven screen reader support, mobile in particular                                                                                                                                                                                                                                                                         | Combobox's extra Stage 9 matrix; touch users swipe through the always-shown list                                                                                                                                                                                                                                                                                                                         | **verify**        |
| Dialog, Drawer                                   | Built on `MinnowDialogBase`: naming, Escape's cancelability, focus return, toasts slot, modal layer                                                                                                                                                                                                                                                                        | Extend the base through its protected hooks, as Alert Dialog and Drawer; add an initial-focus hook if the base has none                                                                                                                                                                                                                                                                                  | Inherited         |
| Menu Button                                      | A command opening another dialog would have focus returned to an element about to be hidden                                                                                                                                                                                                                                                                                | Close and restore focus first, then dispatch `minnow-select` (decision F)                                                                                                                                                                                                                                                                                                                                | Designed          |
| Button, Copy Button, Menu Button (activation)    | An action run in the component's own `click` listener can't be canceled by the page                                                                                                                                                                                                                                                                                        | Clicks on an item run through `chooseAfterClick()` (`menu-activation.ts`): a canceled `click` on the item chooses nothing                                                                                                                                                                                                                                                                                | Designed          |
| Select (Escape)                                  | A `<minnow-tooltip>` or other Escape consumer inside                                                                                                                                                                                                                                                                                                                       | Escape is the dialog's native close request; nothing in the palette consumes it                                                                                                                                                                                                                                                                                                                          | Designed          |
| All (child upgrade order), All (slotted content) | Items inserted with the palette, or replaced on every keystroke from a server                                                                                                                                                                                                                                                                                              | `customElements.upgrade(this)` in `connectedCallback`; read items from light-DOM children in `willUpdate`; items notify the palette (Combobox's `OPTION_CHANGE_EVENT` pattern); options arriving while typing re-run the active-item rule                                                                                                                                                                | Designed          |
| new: filtering hides light-DOM items             | Filtered-out items must leave the accessibility tree and the active-item order; `hidden` on the author's elements would write into their markup                                                                                                                                                                                                                            | The palette sets a package-internal hidden state on each item (a custom state `:state(filtered)` with `display: none` in the item's `:host`), never an attribute (Random Content's "nothing written onto the items" rule); a group with no match hides itself the same way                                                                                                                               | Designed          |
| Combobox (status)                                | A live region must exist before its content changes; repeated text                                                                                                                                                                                                                                                                                                         | Combobox's status rule (rendered empty, cleared then set a frame later, 1s after typing stops); a `statusTick` test hook                                                                                                                                                                                                                                                                                 | Inherited         |
| Input                                            | Browser autofill's suggestion list covering the field; IME composition                                                                                                                                                                                                                                                                                                     | `autocomplete="off"` on the field; filtering waits for `compositionend`                                                                                                                                                                                                                                                                                                                                  | Designed          |
| All (scrolling regions)                          | The list scrolls with nothing focusable in it                                                                                                                                                                                                                                                                                                                              | Not a Tab stop: the field controls it and the active item scrolls into view (`scrollOptionIntoView`); axe's `scrollable-region-focusable` is checked in Stage 4 (**verify** that `aria-activedescendant` satisfies it)                                                                                                                                                                                   | **verify**        |
| Forced colors                                    | Active item and dialog edge; WebKit keeps token-supplied shadows                                                                                                                                                                                                                                                                                                           | Highlight / HighlightText with `forced-color-adjust: none` on the active row (Tree view's rule); `box-shadow: none` set directly                                                                                                                                                                                                                                                                         | Designed          |
| new: dialog height jumping                       | The list grows and shrinks as the person types, so a centered dialog jumps                                                                                                                                                                                                                                                                                                 | The dialog is placed at a fixed block-start offset (`--minnow-command-palette-offset-block-start`), not centered, and only its bottom edge moves                                                                                                                                                                                                                                                         | Designed          |
| All (event typing)                               | `minnow-select` is shared by Tabs, Menu Button, Carousel, Combobox, Tree view, Treegrid                                                                                                                                                                                                                                                                                    | Export the detail type only                                                                                                                                                                                                                                                                                                                                                                              | Designed          |

## Semantics placement decision

- **Branch:** composite in the shadow root (CLAUDE.md 3.3) for the dialog, field, listbox, and
  status; host role through `ElementInternals` for the items and groups, which stay light DOM.
- **Why:** the combobox, its `aria-controls` target, and its label must share a tree (shadow); the
  items hold author markup (icons, `<kbd>`) that mirroring can't copy, and element reflection lets
  the shadow input point at them (measured). This is the first component whose
  `aria-activedescendant` crosses from a shadow root into the light DOM; CLAUDE.md section 3.3's
  composite branch needs a line for it (decision C).
- **Accessible names:** the dialog and the combobox from `label` or the `commandPalette` term
  (decision D); the listbox from the same label; each item from its default slot's text; each
  group from its `label`.
- **Cross-tree relationships:**
  - input `aria-controls` → listbox: same shadow tree, ID.
  - input `<label for>`, listbox `aria-labelledby` → shadow label: same tree.
  - input `ariaActiveDescendantElement` → item host: light DOM (an ancestor tree), element
    reflection.
  - listbox ownership of items: through the slot (flat tree), as Tree view's group.

## API

```html
<minnow-command-palette id="palette" label="Commands">
  <minnow-command-palette-group label="Files">
    <minnow-command-palette-item value="open" keywords="browse load" keyshortcuts="Control+O">
      <minnow-icon slot="start" name="upload"></minnow-icon>
      Open file
      <span slot="description">Choose a file from your computer</span>
      <kbd slot="end">Ctrl O</kbd>
    </minnow-command-palette-item>
    <minnow-command-palette-item value="save">Save</minnow-command-palette-item>
  </minnow-command-palette-group>
  <minnow-command-palette-item value="theme">Switch theme</minnow-command-palette-item>
</minnow-command-palette>

<minnow-button onclick="palette.show()">Search commands</minnow-button>
```

### Properties and attributes: `minnow-command-palette`

From Dialog's base: `open`, `label` (here also the field's and list's name), `closeLabel` is
**not** used (no close button, decision E), `returnValue`, `show()`, `hide()`, `toggle()`,
`requestClose()`.

| Property           | Attribute     | Type                                                                   | Default                                                 | Reflects | Observed | Native equivalent    | Description                                                                                                           |
| ------------------ | ------------- | ---------------------------------------------------------------------- | ------------------------------------------------------- | -------- | -------- | -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `open`             | `open`        | `boolean`                                                              | `false`                                                 | Yes      | Yes      | `dialog.open`        | Open contract; opens modally                                                                                          |
| `label`            | `label`       | `string \| undefined`                                                  | `undefined` (the `commandPalette` term)                 | No       | Yes      | none                 | Names the dialog, the field, and the list (decision D)                                                                |
| `showLabel`        | `show-label`  | `boolean`                                                              | `false`                                                 | Yes      | Yes      | none                 | Shows the label above the field; hidden by default (decision D)                                                       |
| `placeholder`      | `placeholder` | `string \| undefined`                                                  | `undefined` (the `searchCommands` term)                 | No       | Yes      | `input.placeholder`  | The field's placeholder; never its name                                                                               |
| `query`            | `query`       | `string`                                                               | `''`                                                    | No       | Yes      | none (`input.value`) | The field's text. Setting it filters in code, with no events; cleared on each open unless `keep-query`                |
| `keepQuery`        | `keep-query`  | `boolean`                                                              | `false`                                                 | Yes      | Yes      | none                 | Keeps the text and active item between openings (decision I)                                                          |
| `loading`          | `loading`     | `boolean`                                                              | `false`                                                 | Yes      | Yes      | none                 | Results are on their way: `aria-busy` on the list, a progress line, and the `loading` term in the status (decision H) |
| `filter`           | —             | `((item: MinnowCommandPaletteItem, query: string) => boolean) \| null` | Combobox's word-start rule over the text and `keywords` | n/a      | n/a      | none                 | Replaces the filter; `null` shows the items as given, for server results (decision G)                                 |
| `resultsFormatter` | —             | `((count: number) => string) \| undefined`                             | `undefined` (the `results` term)                        | n/a      | n/a      | none                 | Status words: "1 result", "5 results", "No results" (decision H)                                                      |
| `items`            | —             | `MinnowCommandPaletteItem[]`                                           | read-only                                               | n/a      | n/a      | none                 | Every item, in order, groups included                                                                                 |
| `matchingItems`    | —             | `MinnowCommandPaletteItem[]`                                           | read-only                                               | n/a      | n/a      | none                 | Items shown for the current query                                                                                     |
| `activeItem`       | —             | `MinnowCommandPaletteItem \| null`                                     | read-only                                               | n/a      | n/a      | none                 | The highlighted item                                                                                                  |

### Properties and attributes: `minnow-command-palette-item`

| Property       | Attribute      | Type                  | Default     | Reflects | Observed | Native equivalent   | Description                                                                                |
| -------------- | -------------- | --------------------- | ----------- | -------- | -------- | ------------------- | ------------------------------------------------------------------------------------------ |
| `value`        | `value`        | `string`              | the text    | No       | Yes      | `option.value`      | Identifies the command in `minnow-select` and becomes the palette's `returnValue`          |
| `keywords`     | `keywords`     | `string`              | `''`        | No       | Yes      | none                | Space-separated extra words the filter matches (aliases); never shown or announced         |
| `keyshortcuts` | `keyshortcuts` | `string \| undefined` | `undefined` | No       | Yes      | `aria-keyshortcuts` | The command's own shortcut, in `aria-keyshortcuts` syntax; exposed, not bound (decision K) |
| `disabled`     | `disabled`     | `boolean`             | `false`     | Yes      | Yes      | `option.disabled`   | Shown, skipped by the arrows, never chosen (Combobox decision N)                           |

`minnow-command-palette-group`: `label` (`string`, the visible heading and the group's name) and
`disabled` (`boolean`, disables every item in it).

### Methods

| Method                           | Signature                  | Returns | Fires events? | Description                                                     |
| -------------------------------- | -------------------------- | ------- | ------------- | --------------------------------------------------------------- |
| `show()` / `hide()` / `toggle()` | as Dialog                  | `void`  | no            | Open contract                                                   |
| `requestClose(returnValue?)`     | as Dialog                  | `void`  | yes           | Closes as a user action (`minnow-before-close`, `minnow-close`) |
| `focus()`                        | `(options?: FocusOptions)` | `void`  | no            | Focuses the field while open                                    |

### Events

Native events that pass through: `input` from the field while typing (composed), `keydown`,
`click` on items.

| Event                 | Type / detail                                                          | Bubbles | Composed | Cancelable                                   | Fired when                                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------- | ------- | -------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-select`       | `CustomEvent<MinnowCommandPaletteSelectEventDetail>` `{ item, value }` | Yes     | Yes      | No                                           | The person chose an item (Enter or click), after the palette closed and focus returned; dispatched on the item, so it bubbles through the palette           |
| `minnow-before-close` | `{ open: false, returnValue }`                                         | Yes     | Yes      | Yes, except a non-cancelable Escape (Dialog) | Escape, `requestClose()`, or choosing an item (`returnValue` is the item's `value`). Canceling keeps the palette open, for multi-step commands (decision F) |
| `minnow-close`        | `{ open: false, returnValue }`                                         | Yes     | Yes      | No                                           | After it closed and focus was restored                                                                                                                      |
| `minnow-search`       | `CustomEvent<MinnowCommandPaletteSearchEventDetail>` `{ query }`       | Yes     | Yes      | No                                           | The person changed the text, after filtering; for pages that fetch results (decision G). Not during IME composition                                         |

```ts
export interface MinnowCommandPaletteSelectEventDetail {
  item: MinnowCommandPaletteItem;
  value: string;
}
export interface MinnowCommandPaletteSearchEventDetail {
  query: string;
}
declare global {
  interface HTMLElementEventMap {
    'minnow-search': CustomEvent<MinnowCommandPaletteSearchEventDetail>;
  }
}
// minnow-select: already declared by Tabs; export the detail type only.
```

`minnow-search` is new: native `input` already passes through, but it fires during composition
and before the palette has filtered; `minnow-search` carries the settled query.
`minnow-before-open` / `minnow-open` don't fire (opened from code, Dialog decision G).

### Slots

`minnow-command-palette`:

| Slot      | Expected content                                           | Fallback                            | Empty behavior                                    |
| --------- | ---------------------------------------------------------- | ----------------------------------- | ------------------------------------------------- |
| (default) | `minnow-command-palette-item` and `-group` elements only   | none                                | The empty state shows                             |
| `label`   | Markup for the label                                       | `label` attribute text, else term   | —                                                 |
| `start`   | A leading adornment in the field (a search icon)           | none                                | Hidden                                            |
| `empty`   | What to show when nothing matches                          | the `noResults` term ("No results") | Shown only when nothing matches and not `loading` |
| `footer`  | Hints or links under the list ("↑↓ to move, Enter to run") | none                                | Hidden                                            |
| `toasts`  | (package-internal, from Dialog's base)                     | —                                   | —                                                 |

`minnow-command-palette-item`: default (the name), `start` (an icon), `description` (secondary
text), `end` (a visible shortcut, usually `<kbd>`). `minnow-command-palette-group`: `label` slot
(heading markup; wins over the attribute) and default (items).

### Parts

| Part       | Element                   | Description                                                        |
| ---------- | ------------------------- | ------------------------------------------------------------------ |
| `dialog`   | `<dialog>`                | The modal box (Dialog's name; there is no `base` on Dialog either) |
| `base`     | `<div>` inside the dialog | Lays out the field, list, and footer                               |
| `label`    | `<label>`                 | The field's label (visually hidden by default)                     |
| `field`    | `<div>`                   | The bordered field box                                             |
| `start`    | `<span>`                  | Wraps the `start` slot                                             |
| `input`    | `<input role="combobox">` | The search field                                                   |
| `listbox`  | `<div role="listbox">`    | The scrolling list                                                 |
| `empty`    | `<div>`                   | Wraps the `empty` slot                                             |
| `progress` | `<div>`                   | The loading line                                                   |
| `footer`   | `<footer>`                | Wraps the `footer` slot                                            |
| `status`   | `<div role="status">`     | Visually hidden results status                                     |

Item parts: `base`, `start`, `label`, `description`, `end`. Group parts: `base`, `label`.

### Custom states and host selectors

| Selector                         | When it matches      | Use                                         |
| -------------------------------- | -------------------- | ------------------------------------------- |
| `:host([open])`                  | Open                 | `:root:has()` scroll lock recipe (Dialog H) |
| `:host([loading])`               | Loading              | Progress line                               |
| item `:state(active)`            | The highlighted item | Active styling                              |
| item `:state(filtered)`          | Hidden by the filter | `display: none` (internal)                  |
| item / group `:host([disabled])` | Disabled             | Disabled styling                            |

### Tokens

Dialog's box tokens are read through palette tokens, falling back to Dialog's then the semantic
token (Drawer sets its own; here a theme for Dialog should carry over, as Combobox's field reads
Input's): `--minnow-command-palette-bg`, `-fg`, `-radius`, `-shadow`, `-border-color`,
`-backdrop`. `-border-color` falls back to Dialog's, then to `--minnow-color-border` (amendment V1), not
Dialog's `transparent`. New:

| Component token                                                                                 | Semantic fallback                                 | Used for                                       | Forced-colors value                                    |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------ |
| `--minnow-command-palette-padding` (amendment V2)                                               | `--minnow-space-3`                                | Box padding around the field, list, and footer | —                                                      |
| `--minnow-command-palette-inline-size`                                                          | `--minnow-size-dialog` (32rem)                    | Width                                          | —                                                      |
| `--minnow-command-palette-offset-block-start`                                                   | `--minnow-space-8` (no larger space token exists) | Distance from the viewport top                 | —                                                      |
| `--minnow-command-palette-listbox-max-block-size`                                               | `--minnow-popup-max-block-size`                   | Tallest list before it scrolls                 | —                                                      |
| `--minnow-command-palette-field-*`                                                              | Input's field tokens (`--minnow-input-*`)         | Field look, as Combobox                        | Text field's                                           |
| `--minnow-command-palette-item-padding-*`                                                       | `--minnow-space-2` / `--minnow-space-3`           | Item spacing                                   | —                                                      |
| `--minnow-command-palette-item-bg-active`, `-fg-active`, `-indicator-color`, `-indicator-width` | Combobox's option tokens' semantic fallbacks      | Active item                                    | Highlight / HighlightText                              |
| `--minnow-command-palette-item-description-font-size` (and line height)                         | `--minnow-type-body-sm-*`                         | Description text                               | —                                                      |
| `--minnow-command-palette-item-description-fg` (amendment V3)                                   | `--minnow-color-text-subtle`                      | Description and `end` hint text                | CanvasText                                             |
| `--minnow-command-palette-group-label-fg`                                                       | `--minnow-color-text-subtle`                      | Group headings                                 | CanvasText                                             |
| `--minnow-command-palette-empty-fg`                                                             | `--minnow-color-text-subtle`                      | Empty state                                    | CanvasText                                             |
| `--minnow-command-palette-motion-duration`                                                      | `--minnow-motion-duration-loop`                   | Loading line                                   | — (opacity fade under reduced motion, Progress's rule) |

### Form behavior

- Form-associated: **no**. The palette has no value; `returnValue` mirrors Dialog's.
- Enter in the field never submits anything (no form owner in the shadow root; nothing to
  submit).

## Lifecycle and reactivity

- Shadow root open; no `delegatesFocus` (the base's focus handling; `focus()` overridden to the
  field).
- `connectedCallback`: `customElements.upgrade(this)` (items may be read on connect).
- Items notify the palette when their text, `value`, `keywords`, or `disabled` change (an
  internal bubbling event, as `minnow-option`); groups pass their items' notifications on.
- `willUpdate`: compute matching items and the active item from light-DOM children.
- `disconnectedCallback`: the status timer and any observer released; the dialog closes (base).

## Theming, right-to-left, and motion

- Theming: the tokens above and the parts; Dialog and Input themes carry over through fallbacks.
- Variants: none.
- Right-to-left: logical properties; the active bar at the inline start; `<kbd>` hints keep their
  own direction (authors write them).
- Reduced motion: the loading line fades instead of sliding (Progress's rule). Opening is instant,
  as Dialog.
- Forced colors: `CanvasText` dialog border, Highlight active row, `box-shadow: none` directly.

## Browser support and progressive enhancement

- Uses `<dialog>` + `showModal()`, `ElementInternals` roles and ARIA mixin, element reflection
  (`ariaActiveDescendantElement`, measured present in all three engines), custom states.
- Before definition: authors hide `minnow-command-palette:not(:defined)` (the no-JS recipe:
  `display: none`), since the items' text would otherwise lay out on the page.
- Without JavaScript: nothing; a palette is a shortcut, so the docs require every command to be
  reachable elsewhere in the page (WCAG 2.1.1 doesn't require it, but a palette alone hides
  actions from people who don't know it exists).

## Reviewer decisions

Approved as drafted on 2026-12-08: each decision below is the recommended option (bold).

- **A. Component or composition.** **A component** (the Stage 1 table). Alternative: a docs
  recipe of `<minnow-dialog>` + `<minnow-combobox auto-select>`, with its gaps documented (a
  popup list over the dialog, nothing shown until typing, three Escapes, text-only items).
- **B. Base.** **Extend `MinnowDialogBase`** (as Alert Dialog and Drawer), with an initial-focus
  hook that returns the field. Alternative: wrap a `<minnow-dialog>` in the shadow root (two
  hosts, two sets of tokens).
- **C. Items.** **Light-DOM `minnow-command-palette-item` hosts with the `option` role through
  their own internals, referenced by `ariaActiveDescendantElement`**, named by `internals.ariaLabel`
  from their default slot (measured: the reference works in all three engines; the name from
  content runs together, so it's set). CLAUDE.md 3.3's composite branch gains a line allowing an
  active descendant in the light DOM through element reflection. Alternative: mirror items into
  the shadow root as Combobox does, text only, with `icon` and `shortcut` attributes, which
  breaks "no props for content that could be markup". Item names amended by S1 (Stage 4). New sub-element names, not
  `minnow-option`: these items run commands and carry slots `minnow-option` doesn't have.
- **D. Naming.** **`label`, else the `commandPalette` term ("Command palette")**, naming the
  dialog, the field, and the list; the label is visually hidden unless `show-label`, and the
  placeholder (`searchCommands` term, "Search commands…") is never the name. Alternative: a
  required `label` with a warning, as Dialog.
- **E. Escape and close button.** **One Escape closes the palette; no built-in close button**
  (Escape and a backdrop click close it; the field is the only control). Backdrop click closes
  (light dismiss on, unlike Dialog: nothing is lost). Alternative: Combobox's first-Escape-clears;
  or keep Dialog's close button (APG "strongly recommends" a visible close; a backdrop click
  serves pointer users here, **reviewer's call**).
- **F. Choosing.** **Enter or a click on an enabled item: `minnow-before-close`
  (`returnValue` = item `value`, cancelable), close, focus returns, then `minnow-select` on the
  item.** Canceling `minnow-before-close` keeps it open (for a command that replaces the items,
  e.g. "Switch theme…" listing themes), and `minnow-select` still fires. A canceled `click` on
  the item chooses nothing (`chooseAfterClick()`). Alternative: fire `minnow-select` first and
  close after, which loses focus to a closing dialog when the command opens another one.
- **G. Filtering.** **Combobox's word-start rule (case- and accent-insensitive) over the item's
  name and `keywords`, keeping the author's order; `filter` replaces it; `filter = null` shows
  items as given, with `minnow-search` for fetching.** Groups with no match hide with their
  heading. Alternative: substring matching, or fuzzy ranking (reorders items, so the list jumps
  as the person types; left out).
- **H. Empty, loading, and status.** **`empty` slot (fallback `noResults` term), `loading`
  attribute (busy list, progress line, `loading` term), and Combobox's polite results status
  with a new `results` term.** Alternative: reuse the `suggestions` term ("5 suggestions").
- **I. Query on reopen.** **Cleared on every open**, with `keep-query` to keep it. Alternative:
  always kept.
- **J. Nested pages.** **Not built in.** The docs show a recipe: cancel `minnow-before-close`,
  swap the items, set `query = ''`, and handle Backspace on an empty field in the page.
  Alternative: a `page` API with breadcrumbs and Backspace-to-go-back (an extra key; later, if
  the recipe proves common).
- **K. Shortcuts.** **Items expose their shortcut (`keyshortcuts` → `aria-keyshortcuts`) and show
  it in the `end` slot, but the palette doesn't bind it.** The page owns its shortcuts.
  Alternative: register each item's shortcut on the document.
- **L. Opening shortcut.** **Not built in; the docs give a Ctrl / ⌘ + K recipe and require a
  visible button too.** A global key needs conflict handling (screen readers, browsers, the
  app) that belongs to the page. Alternative: a `hotkey` attribute, off by default, as Toast's
  (Toast's takes a bare key; this one would need modifier syntax).
- **M. New terms.** `commandPalette` ("Command palette"), `searchCommands` ("Search commands…"),
  `noResults` ("No results"), `results(count)` ("1 result" / "n results" / "No results"), added
  to `MinnowTranslationTerms`, English, and `docs/localization.spec.md`.
- **N. CLAUDE.md.** Section 9 row 46 resolved as a component; section 3.3 composite branch line
  (decision C); section 5 rows added only for what Stage 4 measures. Shown as a diff first.

## Visual amendments (Stage 2b)

Approved 2026-12-08, in chat: "Approve 1–3" (`command-palette.visual.md`, open items 1–3).

- **V1. Box edge by default.** `--minnow-command-palette-border-color` falls back to Dialog's, then to
  `--minnow-color-border`: in dark the box is 1.00:1 against the dimmed page, and the 1px line is
  4.15:1 (as Drawer's amendment V1).
- **V2. Box padding.** New `--minnow-command-palette-padding` → `--minnow-space-3` (12px) around the
  field, list, and footer.
- **V3. Description color.** New `--minnow-command-palette-item-description-fg` →
  `--minnow-color-text-subtle`, for the item's `description` and `end` parts.

## Semantics amendments (Stage 4)

Approved 2026-12-08, in chat: "Name every part".

- **S1. Item names (amends decision C).** An item's name is every visible part, in order,
  comma-separated: the default slot's text, the `description` slot's, then the `end` slot's
  ("Open file, Browse the disk, Ctrl O"). There is no separate description. Decision C named the
  item from its default slot alone, with the description in `internals.ariaDescription`; axe
  4.14's `label-content-name-mismatch` (WCAG 2.5.3 Label in Name, ACT rule 2ee8b8) failed every
  item with a description or a hint, in all three engines, so every page using the palette that
  way would fail an axe or ACT audit. Measured: `Open file` and `Open file, Browse the disk` fail;
  `Open file, Browse the disk, Ctrl O` passes, as does the same text with spaces or full stops.
  An icon in `start` (text or `aria-hidden`) doesn't count. Cost: a longer announcement, and
  "Ctrl O" may be heard twice where `aria-keyshortcuts` is read too. Alternative left: keep
  decision C and record axe's report as a deviation.

## Considered and left out

| Feature                                        | Why not                                                                                             |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Fuzzy matching and ranking                     | Reorders items as the person types; harder to predict; a `filter` function can't reorder, by design |
| Ctrl + N / Ctrl + P, Tab to move items         | Not in APG; Tab must keep moving focus in a modal dialog                                            |
| Inline completion (`aria-autocomplete="both"`) | Completes a value; a palette has no value                                                           |
| Built-in recent items                          | Storage is the page's; a "Recent" group of items covers it                                          |
| Non-modal or inline (in-page) palette          | That's Combobox with `completion="none"` or a filtered Listbox                                      |
| Virtualization                                 | As Combobox: a few hundred items; filter on the server beyond that                                  |
| Items as links (`href`)                        | An option can't be a link; `minnow-select` navigates (docs example)                                 |
| Highlighting matched text                      | Combobox decision K (later, with the CSS Custom Highlight API)                                      |

## Open questions for the reviewer

1. Component (A)? Recommendation: yes. Alternative: documented composition.
2. Light-DOM items through element reflection (C)? Recommendation: yes, with a Stage 4 gate:
   if Firefox's or WebKit's tree doesn't resolve the reference, fall back to mirroring.
3. Escape and no close button (E)? Recommendation: one Escape, light dismiss, no button.
   Alternative: keep Dialog's close button.
4. Close before `minnow-select` (F)? Recommendation: yes. Alternative: select first.
5. Opening shortcut (L)? Recommendation: docs recipe. Alternative: `hotkey` attribute.
6. The rest (B, D, G–K, M, N) as recommended.

## Spec readiness: 7/10

API complete and the riskiest relationship measured in three engines, but Firefox's and WebKit's
trees, the item name fix, and axe on light-DOM options are **verify** until Stage 4, and four
decisions need the reviewer.

## Build results

### Stage 3: scaffold (2026-12-08)

- Files: `command-palette.ts` (extends `MinnowDialogBase`), `command-palette-item.ts`,
  `command-palette-group.ts`, `command-palette.styles.ts` (empty), `command-palette.test.ts`
  (two smoke tests). Exported from `src/index.ts` and as `minnow/command-palette`.
- Passing: typecheck, lint, build, and the smoke tests in Chromium, Firefox, and WebKit. The
  manifest lists all three elements with the approved attributes, slots, parts, and events.
- `filter` reads `undefined` for the built-in rule, as Combobox's does; the spec's table says the
  default is the built-in rule, which this matches.
- The item's `value` is an accessor over the `value` attribute, falling back to the name, as
  `minnow-option`'s is, so it doesn't reflect a default.
- Carried to Stage 4:
  - The dialog base's `render()` puts its own handlers (`cancel`, `close`) on a private
    `<dialog>`, so the palette can't render its field and list without a protected hook in the
    base (proposed: `renderContent()` for what goes inside the `<dialog>`, and a `dialogLabel`
    getter for its name). That changes `dialog-base.ts`, so Dialog's, Alert Dialog's, and Drawer's
    tests run with it.
  - The base warns "this dialog has no name" for a palette with no `label`, though the palette is
    named by the `commandPalette` term (decision D). The `dialogLabel` hook fixes that.
  - The base's `close-label` and `no-close-button` attributes are inherited and listed in the
    manifest, but the palette has no close button (decision E). Stage 4 renders none, and the
    docs page leaves the two attributes out.
  - The four terms (decision M) are added with the naming in Stage 4.

### Stage 4: semantics (2026-12-08)

- **Dialog base:** two protected hooks in `dialog-base.ts`: `dialogName` (how the native dialog
  is named; default `label`, else the heading) and `renderContent()` (what goes inside the
  `<dialog>`, before the `toasts` slot; default Dialog's header, body, and footer). The palette
  keeps the base's `<dialog>`, its close handling, and the toasts slot. Dialog, Alert Dialog,
  Drawer, Toast, and localize tests pass unchanged in all three engines (247 each). The palette's
  dialog is labeled by its field's `<label>`, so the "no name" warning no longer fires.
- **Terms:** `commandPalette`, `searchCommands`, `noResults`, `results(count)` in the registry and
  `docs/localization.spec.md` (decision M).
- **Shadow structure:** `<dialog part="dialog" aria-labelledby="label" closedby="any">` holding
  `base` (label, field with `start` and the `role="combobox"` input, progress, the
  `role="listbox"` list around the default slot, empty, footer, and a `role="status"` region),
  then the toasts slot. No close button is rendered (decision E); `close-label` and
  `no-close-button` are inherited and do nothing.
- **Items and groups:** `option` and `group` roles through their own internals (set in module
  functions, docs tooling row). The palette tells each item, through a package-internal
  `paletteItemState` hook, whether it is active (`ariaSelected`, `:state(active)`), filtered
  (`:state(filtered)`, `display: none`), or disabled by its group (`ariaDisabled`,
  `:state(disabled)`); groups get `paletteGroupState`. One `MutationObserver` on the palette
  (subtree: children, text, and the attributes that matter) re-renders it; each item and group
  watches its own text for its name. This replaces the lifecycle section's per-item notification
  event with one observer, which also covers items inside groups.
- **Active item:** kept while it is an enabled match, else the first enabled match; the field's
  `ariaActiveDescendantElement` is set to it after each render.
- **Measured in Chromium (CDP):** `dialog "Commands" modal`; `combobox "Commands" focused
expanded autocomplete=list activedescendant` → `option "Open file, Browse the disk, Ctrl O"`
  (the light-DOM item: the target's identity, left **verify** in Stage 1, is confirmed);
  `listbox "Commands"` > `group "Files"` > options; `selected`, `disabled`, and `keyshortcuts` on
  the right options; `status` polite. No `role` / `aria-*` on any host.
- **Firefox and WebKit:** the same internals values and the field's
  `ariaActiveDescendantElement` set and read back (DOM-level); their accessibility trees can't be
  read automatically (CLAUDE.md section 5, All (testing)), so whether they resolve the reference
  into the light DOM is a Stage 9 check, with Combobox's extra screen reader matrix.
- **Found:** element reflection writes an empty `aria-activedescendant=""` content attribute on
  the field (HTML's reflection rule), so tests assert `''`, not absence. WebKit reads an unset
  `internals.ariaDescription` as `undefined`, Chromium and Firefox as `null`.
- **Tests:** 20 (scaffold, semantics, axe), passing in Chromium, Firefox, and WebKit; axe passes
  open (with and without `label`, `show-label`, `loading`, no items, right-to-left) and closed.

### Stage 5: keyboard and focus (2026-12-08)

- **Shared code:** Combobox's word-start match moved to `src/internal/word-match.ts`
  (`startsWithMatch`, re-exported from `combobox.ts` unchanged); clicks run through
  `actAfterClick()` (`activation.ts`); the active item scrolls with `scrollOptionIntoView()`
  (`listbox-model.ts`). The arrows wrap, so the palette steps its own list of enabled matches
  rather than `nextEnabledIndex()`, which stops at the ends.
- **Dialog base:** a third protected hook, `initialFocusTarget()`, focused ahead of Dialog
  decision F's search (decision B's initial-focus hook). The palette returns its field, with any
  kept text selected. Dialog, Alert Dialog, Drawer, Toast, and Combobox tests pass unchanged in
  all three engines (308 each).
- **Filtering (decision G):** the built-in rule matches the name or `keywords`; `filter`
  replaces it, `filter = null` shows the items as given; setting `query` filters with no events.
  Typing makes the first enabled match active, renders, then fires `minnow-search`; nothing
  happens while an IME composes, and `compositionend` filters once.
- **Choosing (decision F):** Enter or a click on an enabled item calls `requestClose(value)`
  (cancelable `minnow-before-close`), so the palette closes and focus returns before
  `minnow-select` is dispatched on the item; a canceled close keeps it open and still chooses.
  A canceled `click` chooses nothing; `el.click()` on an item chooses it. `pointerdown` on the
  list is canceled, so focus stays in the field.
- **Opening (decision I):** each opening clears the text and starts from the first enabled item,
  unless `keep-query`, which keeps both and selects the text.
- **Status:** Combobox's rule: cleared on each key, then a second after typing stops, "n
  results" (`resultsFormatter`, else the `results` term), or the `loading` term while loading;
  results that arrive when `loading` turns off are announced the same way. `statusTick` is the
  test hook.
- **Found:** in Firefox and WebKit on macOS, Home and End in a text field don't move the caret
  (the platform's behavior; Chromium moves it). The palette leaves both keys to the field in
  every engine, so the tests assert that they pass through and the active item stays.
- **Tests:** 44 in all (each keyboard table row with real keys, focus on open, `keep-query`,
  filtering, status, pointer), passing in Chromium, Firefox, and WebKit.

### Stage 6: styling (2026-12-08)

- **Tokens:** the 29 `@cssprop` tokens in the API table, each falling back to Dialog's
  (box, padding, gap, edge, shadow), Input's (the field, through the shared text field's
  `--_*` properties), or Combobox's option rules, then to the semantic token. Every value comes
  from tokens. The loading line's color is the private `--_line`; no token or part was added
  outside the approved API.
- **Matches the visual spec:** screenshots in Chromium, Firefox, and WebKit of light, dark,
  typing, loading, empty, hover, right-to-left, forced colors, 320px, a short viewport, and
  `show-label` all match `command-palette.visual.md`.
- **Difference from the visual spec:** an item's height follows the page's line height. It is
  34px at `line-height: normal` and 40px at the mockup's 1.5. Either way it is above the 24px
  minimum target (WCAG 2.5.8), which the tests check.
- **Forced colors:** the box edge is CanvasText; `box-shadow: none` is set directly on the
  dialog; the active row is Highlight / HighlightText with `forced-color-adjust: none` on the
  row (CLAUDE.md section 5, forced-colors row).
- **Motion:** the loading line slides over `--minnow-motion-duration-loop`; under reduced motion
  it fades in opacity instead (Progress's rule).
- **Right-to-left:** the active bar and the padding mirror through logical properties. The order
  of a `<kbd>` hint's keys and its ellipsis follow the author's markup, so the docs (Stage 8)
  advise `dir="ltr"` on shortcut hints.
- **Tests:** 16 styling tests: field, items, the active bar in both directions, descriptions,
  hover, groups, scrolling, empty, footer, loading and reduced motion, 320px, `show-label`,
  forced colors, and axe in dark, scrolling, loading, and right-to-left. All 60 tests pass in
  Chromium, Firefox, and WebKit. Dialog, Alert Dialog, Drawer, Toast, and Combobox still pass
  (308 each).

### Stage 7: tests (2026-12-08)

20 tests added, in five groups.

Properties and attributes:

- which properties reflect;
- attributes read into properties;
- removed attributes falling back like unset ones;
- `keywords` matching but never in the name;
- a changed `value`;
- a group's new label, and its `disabled` turned on and off;
- items added and removed while open.

Methods:

- `show()`, `hide()`, and `toggle(force)` firing nothing;
- `requestClose(value)`, canceled and not;
- `focus()`.

Events:

- `minnow-search`, `minnow-before-close`, `minnow-close`, and `minnow-select`: their `bubbles`, `composed`, and `cancelable` flags, and their detail;
- the field's native `input` passing through, once per key;
- nothing fired for changes made in code;
- no `minnow-search` when the text didn't change.

Slots, parts, and states:

- the `empty`, `start`, and `footer` slots;
- every documented part on its documented element;
- `:state(active)`, `:state(filtered)`, and `:state(disabled)`.

Lifecycle and axe:

- a pending status dropped on close and on removal;
- removed while open and put back;
- axe after typing, with a disabled group, with `start` and `footer` content, with a custom empty state, reopened with `keep-query`, and with an item active far down a scrolled list.

Found and fixed while testing (each new test fails without its fix):

- **`focus()`.** The Methods table says it focuses the field while open, but nothing implemented it. The palette now overrides `focus()`.
- **Empty `start` slot.** It was never hidden, so the field's gap pushed the text in by 8px. It is now hidden until filled, as in Input and Combobox.
- **Removed string attributes.** Removing a group's `label` set it to `null`, and naming the group threw. A removed `keywords` would have reached the filter as `null`. Both now use `useDefault: true`, as does the palette's `query`. `placeholder` and `keyshortcuts` read a removed attribute as `undefined` through Icon's converter (CLAUDE.md section 5, reflected properties).

80 tests, passing in Chromium, Firefox, and WebKit. Dialog, Alert Dialog, Drawer, Toast, and Combobox still pass (308 each). `check:types` passes after `build:types`.

Not form-associated, so there are no form tests (Form behavior).

Coverage of the spec's tables:

| Row                                                    | Tests                                                                                                                                                                  |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dialog, Dialog name                                    | "renders a modal dialog, named by the field's label"; "names the palette with the commandPalette term without label, and label slot markup wins"                       |
| Combobox, Combobox name, Expanded, Popup, Autocomplete | "renders a combobox field that controls the list and is labeled"                                                                                                       |
| Active option, Selected                                | "marks the first enabled item active: selected, the field's active descendant"; the keyboard tests                                                                     |
| Listbox                                                | "renders a listbox named like the field, holding the slotted items"                                                                                                    |
| Option, Option name, Option description, Shortcut      | "gives each item the option role and every visible part as its name"; "keeps item names current as their text and slots change"; "reads attributes into properties, …" |
| Disabled                                               | "marks disabled items, including through a disabled group"; "a group: a new label renames it; …"                                                                       |
| Group                                                  | "gives groups the group role, named by the label attribute or label slot"; "a group: …"                                                                                |
| Busy                                                   | "marks the list busy and shows the progress line while loading"                                                                                                        |
| Results status                                         | "renders a polite status region, …"; "announces the number of results …"; "says it is loading while loading"; "a pending status is dropped …"                          |
| Host semantics                                         | "writes no role or aria-* attributes on any host while open"; the scaffold tests                                                                                       |
| Printable characters                                   | "Printable characters: …"; "keys with a modifier and keys while an IME composes are left alone"                                                                        |
| Down Arrow, Up Arrow                                   | "Down Arrow: …"; "Up Arrow: …"                                                                                                                                         |
| Enter                                                  | "Enter: chooses the active item; …"; "Enter: with no matches, does nothing"; "Enter: a canceled minnow-before-close …"                                                 |
| Escape                                                 | "Escape: closes as a user action, …"                                                                                                                                   |
| Tab / Shift + Tab                                      | "Tab / Shift+Tab: …"                                                                                                                                                   |
| Left / Right / Home / End                              | "Left / Right / Home / End: …"                                                                                                                                         |
| Backspace / Delete                                     | "Backspace / Delete: …"; "typing that changes nothing in the text fires no minnow-search"                                                                              |
| Page Up / Page Down                                    | "Page Up / Page Down: …"                                                                                                                                               |

The Chromium tree was read through CDP in Stage 4. The Firefox and WebKit trees, and the announcements, are Stage 9 checks.

### Stage 8: documentation (2026-12-08)

- **Docs page:** `command-palette.docs.md` has these sections:
  - Usage, with a guide to choosing between this and Combobox or Menu Button.
  - Twelve examples:
    - default;
    - groups, icons, descriptions, and shortcuts;
    - Ctrl / ⌘ + K (decision L's recipe);
    - navigating to a page;
    - results from a server;
    - a custom filter;
    - steps (decision J's recipe);
    - `keep-query`;
    - a visible label, a `start` icon, and a footer;
    - Arabic, right-to-left;
    - theming with tokens;
    - theming with parts.
  - The scroll-lock and not-yet-defined CSS recipes.
  - Keyboard, accessibility notes, known limits, and do and don't.
  - The API sections for the palette, item, and group, which the docs site generates from the manifest.
- **Site:** moved from the planned list to the Overlays group in `site/src/data/components.mjs`, after Drawer. The illustration was already there. `docs:build` passes.
- **Checked on the built site:**
  - Every attribute, property, method, event, slot, part, and token of the three elements appears on the page.
  - All twelve examples were run in the docs preview, with no console errors.
- **JSDoc:**
  - `label` is redeclared with the palette's own description. The inherited one spoke of a heading.
  - A stale "Stages 5 and 6" note is removed from the class description.
  - A new `@omit` tag, read by a plugin in `custom-elements-manifest.config.js`, drops Dialog's `close-label` and `no-close-button`. They do nothing here (decision E), and they're no longer in the API table or the framework typings. `check:types` passes.
- **Found while running the examples:** `minnow-select` is dispatched on the item after the palette closes (decision F). A page that removes items in `minnow-close` therefore removes the chosen item before its event, and the event never reaches the page. The steps example resets when the palette opens instead, and the docs say so under the recipe and in Known limits.
- **Tests:** 80, passing in Chromium, Firefox, and WebKit. Dialog, Alert Dialog, Drawer, Toast, and Combobox still pass.

## Screen reader results

(Stage 9: filled in by a person running the matrix.)

## Cross-browser results

(Stage 9.)

## Amendment (2026-12-08): solid highlight, no bar

The active item is now a solid highlight in the action colors (`--minnow-command-palette-item-bg-active` / `-fg-active` fall back to
`--minnow-color-action-bg` / `-fg`): 5.5:1 against the surface in the light theme and 7.7:1 in
dark, so it meets 3:1 and isn't shown by color alone. The bar at the inline-start edge is removed
(requested by the maintainer), with `--minnow-command-palette-item-indicator-color` and `-width`, which were public tokens: a breaking change,
recorded in the changelog. A focused disabled item keeps the disabled text and shows a ring inside its edge in the focus color instead of the highlight. Forced colors are unchanged (Highlight / HighlightText).
