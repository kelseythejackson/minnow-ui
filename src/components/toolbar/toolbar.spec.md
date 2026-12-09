# `minnow-toolbar` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Amendment approved 2026-12-08:** the reference look and an expanding overflow (decisions L–S,
at the end), with `toolbar.visual.md`.
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–K, each the
recommended option). Requested the same day ("build the toolbar"); backlog row 25, after Radio
Group (24). It puts Tabs' roving tabindex (`src/internal/roving-tabindex.ts`) over other Minnow
controls (Button, Checkbox, Switch, Radio Group, Menu Button, Spinbutton, Select, Slider, Input)
and native ones.

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit, against the docs server's build: a `<div role="toolbar">` holding a `minnow-button`,
`minnow-checkbox`, `minnow-switch`, `minnow-radio-group`, `minnow-menu-button`,
`minnow-spinbutton`, `minnow-select`, `minnow-slider`, `minnow-input`, and a native link, each
with `tabindex="-1"`; then real Tab and arrow, Home, and End keys on each, recording which keys
reach the toolbar and whether the control canceled them. Script: the session scratchpad
(`toolbar-probe.mjs`).

## APG pattern link

- Pattern: [Toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) (read 2026-11-30 in the
  browser). "A container for grouping a set of controls, such as buttons, menubuttons, or
  checkboxes", one Tab stop, arrow keys between the controls. Use it only for 3 or more controls.
- Example: [Toolbar Example](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/examples/toolbar/)
  (read): an editor toolbar with toggle buttons (`aria-pressed`), a radio group of alignment
  buttons, Copy / Paste / Cut (`aria-disabled`, still focusable), a font menu button, a font-size
  spin button, a checkbox, and a link, in visual groups (`div.group`, no role). Roving tabindex:
  `tabindex="0"` on one item, `-1` on the rest; Tab returns to the control that last had focus.
- **APG's guidance on the arrow keys:**
  - Horizontal (the default): Left / Right move between controls; Up / Down can repeat them, or be
    left for controls that need them (a spin button, a menu button, a radio group).
  - Vertical: Up / Down move; Left / Right can repeat them or be left for controls (a horizontal
    slider).
  - "Avoid including controls whose operation requires the pair of arrow keys used for toolbar
    navigation. If unavoidable, include only one such control and make it the last element" (a text
    field last in a horizontal toolbar).
- **Radio group inside a toolbar** (the example): the radios are toolbar items like the buttons
  (Left / Right go through them one at a time); Up / Down move focus between the radios, wrapping,
  **without checking**; Enter or Space checks the focused radio. Left / Right aren't taken by the
  group.
- **Menu inside a toolbar** (the example): while a menu item has focus, Left / Right do nothing.
- Disabled controls: typically not focusable; where discoverability matters they may stay focusable
  (`aria-disabled`), as the example's Copy / Paste / Cut.
- An editor may offer a documented shortcut from its text area to its toolbar (optional; not a
  toolbar key).

## Deviations (settled in Stage 2)

| Deviation                                                              | Reason                                                                                                               | Source / evidence                  |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Left / Right leave an Input at its edges (not in APG)                  | APG only says to avoid such controls or put one last; this keeps one Tab stop usable with a field anywhere           | Decision E                         |
| A Spinbutton's Left / Right are the toolbar's                          | A number field's caret can't be read, and its value is short                                                         | Decision E; **measured** (Stage 1) |
| Disabled controls aren't focusable                                     | APG allows either; natively disabled Minnow controls can't take focus                                                | Decision F                         |
| Tab into a radio group's last-focused radio lands on its checked radio | Native radio Tab order inside Radio Group's shadow root                                                              | Decision C                         |
| Keys with Shift are left alone (APG doesn't say)                       | Shift + arrow selects text in a field and moves a native radio; the toolbar leaves every modified key to the control | Stage 5                            |

## Roles, states, and properties

| Item           | Value(s)                                                                                               | Set on (Stage 2)             | Driven by                                                              | APG requirement                    |
| -------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------- | ---------------------------------------------------------------------- | ---------------------------------- |
| Role           | `toolbar`                                                                                              | the host (no native element) | constant                                                               | "role toolbar"                     |
| Name           | a visible label (`aria-labelledby`) or `aria-label`                                                    | the host                     | a `label` attribute, or `labelledby` an author element (as Tabs, Feed) | `aria-labelledby` / `aria-label`   |
| Orientation    | `aria-orientation="vertical"` when vertical; horizontal is the default                                 | the host                     | `orientation`                                                          | "aria-orientation set to vertical" |
| Items          | the controls inside, each keeping its own role, name, and state                                        | the controls                 | the controls themselves                                                | APG (example)                      |
| Roving stop    | one item in the Tab order (`tabindex="0"`, or none on a host that delegates), the rest `tabindex="-1"` | the items, managed by Minnow | the roving controller                                                  | APG (example; Practices: roving)   |
| Controls       | the element the toolbar acts on (optional; the example points at its text area)                        | the host                     | optional `controls` reference (**verify** whether worth adding)        | Not required                       |
| Host semantics | no `role` / `aria-*` attributes written on the host                                                    | the host                     | CLAUDE.md 3.3 (`ElementInternals`)                                     |                                    |

No native element has the toolbar role, so this is CLAUDE.md 3.3's second branch: the role,
name, and orientation go on the host through `ElementInternals` (as Tabs' `minnow-tab` and
Switch). **verify** in Stage 4 that Chromium exposes an internals `toolbar` with its orientation.

## Keyboard

Horizontal (the default):

| Key               | Action                                                                                            | Test                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Tab / Shift + Tab | Into the toolbar: the control that last had focus, else the first enabled one; out of it          | "Tab: into the first control…", "focus() goes to the stop…" |
| Right Arrow       | Next control (Left in right-to-left); wrapping is optional (the example wraps)                    | "Right and Left move … and wrap", "right-to-left…"          |
| Left Arrow        | Previous control (Right in right-to-left); wrapping optional                                      | "Right and Left move … and wrap", "right-to-left…"          |
| Home (optional)   | First control                                                                                     | "Home and End go to the first and last controls"            |
| End (optional)    | Last control                                                                                      | "Home and End go to the first and last controls"            |
| Up / Down Arrow   | Left to the focused control (a spin button, a menu button, a radio group), or repeat Left / Right | "horizontal: Up and Down are left alone", per-control tests |

Vertical: Down / Up move as Right / Left; Left / Right are left to the controls (a horizontal
slider) or repeat Up / Down.

Every other key belongs to the focused control (Space and Enter on buttons, the menu's keys, a
spin button's Page keys, Escape for a tooltip or a menu).

## Focus rules

- One Tab stop for the toolbar; it remembers the last focused control (the example does this;
  APG makes it optional).
- The arrows move focus only; they never activate a control (except a radio group's own
  behavior, which inside a toolbar also moves without checking).
- Focus is never lost: a focused control removed or disabled moves the stop to a neighbor
  (CLAUDE.md 3.5; disabled-while-focused follows the 3.5 exception).
- Disabled controls are skipped by the arrows unless they are focusable by design
  (`aria-disabled`).

## What Minnow's controls do in a roving set (measured)

- **A host with `tabindex="-1"` takes its whole shadow tree out of the Tab order**, whether it
  delegates focus (Button, Checkbox, Menu Button, Spinbutton, Select, Slider, Input) or not (Radio
  Group); `host.focus()` still reaches the right inner element (the button, the checkbox, the
  checked radio, the field). So roving works on the hosts, without reaching into shadow roots.
- **A host given `tabindex="0"` without `delegatesFocus` is focused itself**: Radio Group's host
  took focus instead of a radio. For such hosts the roving stop must be "no `tabindex`" (the inner
  radios then take part as usual), not `0`.
- **Switch rewrites its own `tabindex` to `0`** on every render and toggle (it manages its host's
  focusability), so a toolbar's `-1` doesn't stay. Switch needs a way to let a parent manage it.
- **Which keys each control already takes** (canceled when the keydown reaches the toolbar; same
  in all three engines):

  | Control     | Left | Right | Up  | Down | Home | End | Note                                                      |
  | ----------- | ---- | ----- | --- | ---- | ---- | --- | --------------------------------------------------------- |
  | Button      |      |       |     |      |      |     |                                                           |
  | Checkbox    |      |       |     |      |      |     |                                                           |
  | Switch      |      |       |     |      |      |     |                                                           |
  | Radio Group | ✓    | ✓     | ✓   | ✓    |      |     | its own arrows (moves and checks); needs a toolbar mode   |
  | Menu Button |      |       | ✓   | ✓    |      |     | opens the menu; inside the open menu, its own keys        |
  | Spinbutton  | *    | *     | *   | *    | *    | *   | native field: caret keys and Up / Down step, not canceled |
  | Select      |      |       | ✓   | ✓    | ✓    | ✓   | opens / moves in the list                                 |
  | Slider      | ✓    | ✓     |     |      |      |     | Up / Down not canceled but used by the native range       |
  | Input       | *    | *     |     |      | *    | *   | caret keys, used natively, not canceled                   |
  | Link        |      |       |     |      |      |     |                                                           |

  `*`: the native field uses the key without canceling it, so a toolbar can't tell from
  `defaultPrevented` that the key was used. A toolbar must know which items are text fields (by
  role or by element) rather than rely on `defaultPrevented` alone.

- **WebKit with Safari's defaults leaves buttons out of the Tab order** (a `minnow-button` with
  `tabindex="0"` was skipped by Tab), so a toolbar of buttons isn't a Tab stop there, as native
  buttons aren't (CLAUDE.md section 5, Button row).

## Flagged risks

| Source (section 5 row or "new")                               | Difficulty                                                                                                                                                          | Mitigation (Stage 2 decides)                                                                                                                                                               | Status                                                                                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Tabs (roving tabindex)                                        | Items are light-DOM hosts of other components; focus is retargeted to the outermost host                                                                            | `nextRovingIndex()`, `setRovingStop()` (needs the "no tabindex" stop for hosts without `delegatesFocus`), `deepActiveElement()`                                                            | Done (Stage 5: own roving over stops; `deepActiveElement()` reused; Radio Group's stop on its radios) |
| new: which elements are items                                 | Controls may sit in wrappers (APG's `div.group`), and the toolbar has to find them in the light DOM: Minnow hosts, native controls, links                           | Stage 2: items are focusable controls among the descendants (not inside another item), by a selector plus Minnow's hosts; or only children; or an explicit marker                          | Done (decision B; Stage 5, tested)                                                                    |
| new: Switch rewrites its `tabindex`                           | A parent's roving `-1` is overwritten (**measured**)                                                                                                                | A package-internal hook on Switch (as Breadcrumb's `setImpliedCurrent`, Card's `feedArticle`) so a toolbar manages its focusability                                                        | Done (toolbar hook; Stage 5, tested)                                                                  |
| new: Radio Group in a toolbar                                 | Radio Group takes all four arrows and checks as it moves (**measured**); APG wants Left / Right left to the toolbar and Up / Down to move without checking          | Radio Group decision H: a package-internal toolbar mode set by the toolbar. Whether the radios are toolbar items one by one (APG's example) or the group is one item is a Stage 2 decision | Done (decision C; toolbar mode; Stage 5, tested)                                                      |
| new: menus                                                    | Left / Right from an open menu's item would move toolbar focus (Menu Button doesn't cancel them)                                                                    | Ignore arrow keys that come from an open menu (or from any popup inside an item)                                                                                                           | Done (Menu Button and Select keep keys while open; tested)                                            |
| new: text fields and sliders                                  | Input and Spinbutton use Left / Right / Home / End without canceling them; Slider cancels Left / Right (**measured**)                                               | Leave the keys a text field or slider uses to it (APG: such a control last); document; Stage 2 decides whether Left at a field's start leaves the field                                    | Done (decision E; tested per control)                                                                 |
| Button, button-based widgets (WebKit)                         | Safari's defaults leave buttons out of the Tab order (**measured** with a `minnow-button` stop)                                                                     | Match native (as every Minnow button); tests compare with a native button; docs note the Safari setting                                                                                    | Done (Tab tests compare with a native button; docs note the Safari setting)                           |
| All (child upgrade order), All (slotted content)              | Items inserted with the toolbar upgrade later; `slotchange` runs after the first render                                                                             | `customElements.upgrade(this)` in `connectedCallback`; find items in `willUpdate` and a `MutationObserver` (items appear, disappear, or change `disabled`)                                 | Done (`customElements.upgrade`, `whenDefined`, `MutationObserver`; tested)                            |
| All (testing)                                                 | CDP and axe on an internals `toolbar` role                                                                                                                          | CDP in Stage 4; axe's `getRole` reads internals roles (section 5)                                                                                                                          | Done (CDP in Stage 4; axe 7 runs)                                                                     |
| Tooltip (Escape)                                              | Icon-only buttons with tooltips (APG's popup labels) need Escape for the tooltip                                                                                    | The toolbar takes no Escape                                                                                                                                                                | Done (the toolbar takes no Escape)                                                                    |
| new: disabled items                                           | Natively disabled Minnow controls can't take focus; APG allows focusable disabled controls                                                                          | Skip disabled items; authors who want them found use `aria-disabled` on a native button (no Minnow API for focusable-disabled yet)                                                         | Done (decision F: skipped; documented)                                                                |
| new: nested composites                                        | A toolbar inside a toolbar, or a Tabs / Feed inside one, would fight over arrows                                                                                    | Documented as unsupported; items inside another composite are not toolbar items                                                                                                            | Done (nested toolbars keep their own controls, tested; others documented as unsupported)              |
| new: a host losing `tabindex` while focus is inside (Stage 5) | Chromium drops focus to the body when `tabindex` is removed from a shadow host (no `delegatesFocus`) whose shadow content has focus (**measured** with Radio Group) | Radio Group's roving `tabindex` goes on its shadow radios; the toolbar never removes a host's `tabindex` while it's the stop                                                               | Done                                                                                                  |

## Semantics placement decision (host role, settled in Stage 2)

- The host is the toolbar: `internals.role = 'toolbar'`, `internals.ariaOrientation` when vertical,
  `internals.ariaLabel` from `label` or `ariaLabelledByElements` from `labelledby`. Its content is
  the default slot; no wrapper role.
- No shadow element carries ARIA; the items keep their own semantics.
- Nothing on the host as `role` / `aria-*` attributes.

## API (approved 2026-11-30)

`<minnow-toolbar>` (class `MinnowToolbar`), with no child element of its own (decision A): its
items are the controls inside it, native or Minnow, in wrappers or not (decision B).

```html
<minnow-toolbar label="Text formatting">
  <div class="mn-cluster">
    <minnow-button toggle>Bold</minnow-button>
    <minnow-button toggle>Italic</minnow-button>
  </div>
  <div role="separator"></div>
  <minnow-radio-group label="Alignment" hide-label orientation="horizontal">
    <minnow-radio value="left" checked>Left</minnow-radio>
    <minnow-radio value="center">Center</minnow-radio>
  </minnow-radio-group>
  <div role="separator"></div>
  <minnow-menu-button label="Font">…</minnow-menu-button>
  <minnow-spinbutton label="Size" hide-label value="14" min="8" max="40"></minnow-spinbutton>
</minnow-toolbar>
```

### Properties and attributes

| Property      | Attribute     | Type                         | Default        | Reflects | Description                                                                                                                 |
| ------------- | ------------- | ---------------------------- | -------------- | -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `label`       | `label`       | `string`                     | none           | No       | The toolbar's accessible name when there's no visible label to point at (decision H)                                        |
| `labelledby`  | `labelledby`  | `string`                     | none           | No       | The ID of a visible label in the toolbar's tree; names the toolbar by element reflection (as Tabs, Feed); wins over `label` |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Yes      | Which arrows move between controls, and the layout: a wrapping row or a column                                              |

Read-only: `items` (the controls the toolbar moves between, in order). Method: `focus()` goes to
the roving stop (the control that last had focus, else the first enabled one).

No `disabled` (disable the controls instead) and no form value: the toolbar only groups.

### Events

None. Each control fires its own events; the toolbar adds none.

### Slots

| Slot      | Purpose                                                                                |
| --------- | -------------------------------------------------------------------------------------- |
| (default) | The controls, directly or in wrappers; elements with `role="separator"` between groups |

### Parts

| Part   | Element | Description                        |
| ------ | ------- | ---------------------------------- |
| `base` | `<div>` | Around the slot: the row or column |

### Tokens

`--minnow-toolbar-gap` (between controls, `--minnow-space-2`), `--minnow-toolbar-padding`
(`--minnow-space-1`), `--minnow-toolbar-bg` (`--minnow-color-surface`),
`--minnow-toolbar-border-color` (`--minnow-color-border`), `--minnow-toolbar-border-width`
(`--minnow-border-width`), `--minnow-toolbar-radius` (`--minnow-radius-box`), and the slotted
separator's `--minnow-toolbar-separator-color` (`--minnow-color-border`) (decision K).

### Semantics

- The host is the toolbar: `internals.role = 'toolbar'`, `internals.ariaOrientation = 'vertical'`
  only when vertical, the name from `label` (`internals.ariaLabel`) or `labelledby`
  (`internals.ariaLabelledByElements`). Nothing on the host as `role` / `aria-*` attributes.
- The controls keep their own roles, names, and states.

### Keyboard (decisions C, D, E)

Horizontal (vertical: swap Left / Right for Up / Down):

| Key                | Action                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| Tab / Shift + Tab  | Into the toolbar: the control that last had focus, else the first enabled one (decision G); out of it         |
| Right / Left Arrow | The next / previous control, wrapping; swapped in right-to-left                                               |
| Home / End         | The first / last control                                                                                      |
| Up / Down Arrow    | Left to the focused control (a menu button opens, a spinbutton steps, a radio group moves between its radios) |

Per control (decision E):

| Control in the toolbar                            | Left / Right                                                                                                    | Up / Down                                                                              | Home / End                 |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------- |
| Buttons, checkboxes, switches, links, Copy Button | Toolbar                                                                                                         | Not handled                                                                            | Toolbar                    |
| Radio Group                                       | Toolbar, one radio at a time (decision C)                                                                       | The group: the next / previous radio, **not checked**, wrapping; Space or Enter checks | Toolbar                    |
| Menu Button                                       | Toolbar (closed); nothing while its menu is open                                                                | The menu button (opens the menu); the menu's own keys                                  | Toolbar (closed)           |
| Select                                            | Toolbar (closed); nothing while its list is open                                                                | The select                                                                             | The select                 |
| Spinbutton                                        | Toolbar                                                                                                         | The spinbutton (steps)                                                                 | The spinbutton (min / max) |
| Input                                             | The field, except at its edges: Left with the caret at the start (nothing selected) or Right at the end move on | Not handled                                                                            | The field                  |
| Slider                                            | The slider (adjusts)                                                                                            | The slider                                                                             | The slider                 |
| A native `<input>`, `<textarea>`, `<select>`      | As Input / Select                                                                                               |                                                                                        |                            |

In a vertical toolbar the same rules apply on the other axis: Up / Down are the toolbar's, and
Left / Right are left to the control (a slider adjusts; a radio group moves between its radios).

## Stage 3 results (2026-11-30)

- **Files:** `toolbar.ts` (`MinnowToolbar`, registered as `minnow-toolbar`), `toolbar.styles.ts`
  (host display and `[hidden]` only), `toolbar.test.ts` (one smoke test). Exported from
  `src/index.ts` (with `MinnowToolbarOrientation`) and as `minnow/toolbar` in `package.json`.
- **Class:** `label`, `labelledby`, and `orientation` (reflected), typed, with JSDoc for the
  manifest (`@attr`, `@slot`, `@csspart`; `@cssprop` comes with the tokens in Stage 6). The
  `toolbar` role is set through `ElementInternals` in a module-level function (CLAUDE.md section 5,
  docs tooling row). `items` returns an empty list until Stage 5. Not form-associated. Render:
  `<div part="base">` around the default slot.
- **Checks:** `npm run typecheck` clean; ESLint clean; `npm run build` emits
  `dist/components/toolbar/`; the manifest lists `minnow-toolbar` with its three attributes; the
  smoke test (registers, renders the base and slot, horizontal and reflected, no `role`
  attribute) passes in Chromium, Firefox, and WebKit.

## Stage 4 results (2026-11-30)

- **Role:** `toolbar` on the host through `ElementInternals` (set in the Stage 3 constructor).
- **Name:** `labelledby` resolves an ID in the toolbar's own tree (the document, or the shadow root
  it sits in) and links it by `internals.ariaLabelledByElements`; otherwise `label` is
  `internals.ariaLabel` (decision H). An ID that matches nothing falls back to `label`. As Feed,
  the label is looked up after each update, so it must exist when the toolbar renders (a label
  added later is found on the next update).
- **Orientation:** `internals.ariaOrientation = 'vertical'` only when vertical; horizontal is the
  role's default, so it's left unset.
- **Nothing else:** no `role` / `aria-*` attributes on the host, no ARIA in the shadow root; the
  controls keep their own semantics.
- **Chromium's tree (CDP):** `toolbar "Text formatting"` (horizontal) holding `button "Bold"`
  (pressed false), `button "Italic"`, `link "Help"`; `toolbar "Drawing tools"` from `labelledby`
  (the `label` ignored), vertical, holding `button "Pen"`, `separator`, `button "Erase"`; an
  unnamed toolbar has an empty name. The shadow `base` is a generic container, so the controls
  are the toolbar's descendants in the tree.
- **Found:** a `role="separator"` element has a horizontal orientation by default, which suits a
  vertical toolbar; in a horizontal toolbar the line is vertical, so the docs (Stage 8) tell
  authors to add `aria-orientation="vertical"` to separators there.
- **Checks:** typecheck, ESLint, Prettier clean; 12 tests (semantics 8, axe 3 variants, smoke 1)
  pass in Chromium, Firefox, and WebKit.

## Stage 5 results (2026-11-30)

- **Shared contract** (`src/internal/toolbar-item.ts`, decision I): a package-internal symbol
  `toolbarItem`. A control that needs more than its host's `tabindex` implements
  `[toolbarItem]({ orientation })` and returns a handle with optional `stops()` (where focus can
  rest), `keeps(key)` (whether it uses a toolbar key now), `setStop(isStop)` (its own way of being
  the Tab stop), and `leave()`. Also `caretAtEdge()` for text fields.
- **Items** (decision B): the toolbar's light-DOM descendants that are native focusable controls
  (links, buttons, inputs, selects, text areas, editable regions, `[tabindex]`), shadow hosts that
  delegate focus, or controls with the hook; not `role="separator"`, not inside another item (menu
  items, radios, label content), not inside a nested toolbar. Found again on every key, on focus,
  and when the content changes (a `MutationObserver` on `disabled`, `hidden`, `inert`, `href`,
  `type`, `contenteditable`, `role`, and children; and when a not-yet-defined control is defined).
- **Roving tabindex:** `0` on the stop's item, `-1` on the others (a shadow host with `-1` takes
  its shadow tree out of the Tab order, Stage 1). Each item's own `tabindex` is saved when it joins
  and restored when it leaves. The stop is the item that last had focus (decision G); when it
  leaves or turns disabled or hidden, the item now in its place, else the one before, else the
  first. A focused control that is removed passes focus to that item (CLAUDE.md 3.5). `focus()`
  focuses the stop.
- **Keys** (decisions D, E, J): the orientation's pair (Left / Right following the direction, or
  Up / Down) moves to the next or previous stop, wrapping; Home and End go to the first and last;
  canceled when handled. Keys with Shift, Control, Alt, or Meta are left alone. The focused item
  decides first: its hook's `keeps()`, or for controls without one, a key it already canceled
  (a custom widget) or a native control's own use (a text field's caret away from its edges, a
  range's Left / Right / Home / End, every key in a select, text area, or editable region; number
  fields, checkboxes, radios, and buttons use none).
- **Hooks added:**
  - **Switch:** stops writing its own `tabindex="0"` while in a toolbar; the toolbar sets `0` or
    `-1`, and a disabled switch still has none. Leaving restores its own behavior.
  - **Radio Group** (decision C, Radio Group decision H): each enabled radio is a stop; in a
    toolbar, the toolbar's pair of arrows is only canceled by the group (a native radio would move
    and check) and handled by the toolbar; the other pair moves focus between the radios without
    checking, wrapping; Enter checks the focused radio (instead of submitting); Space checks
    natively. The roving `tabindex` goes on the radios (`-1` each, or none for the stop), never on
    the host: `0` on the host focuses the host (Stage 1), and **Chromium drops focus to the body
    when `tabindex` is removed from a host whose radio has focus** (measured: the retargeted active
    element, the host, stops being focusable). Leaving the toolbar restores its own keys.
  - **Menu Button:** keeps every key while its menu is open; in a vertical toolbar, Up and Down
    don't open it (they move on).
  - **Select:** keeps every key while open, and Home and End while closed (they open the list);
    in a vertical toolbar, Up and Down don't open it.
  - **Input:** keeps Home and End, and Left / Right unless the caret is at the edge it would leave
    through, with nothing selected.
  - **Spinbutton:** keeps Home and End; the toolbar's arrows move on (in a vertical toolbar Up and
    Down move on without stepping).
  - **Slider:** keeps Left, Right, Home, and End; in a vertical toolbar Up and Down move on.
  - Controls without a hook (Button, Checkbox, Copy Button, Disclosure, Multi-Thumb Slider) are
    roved by their host's `tabindex`; Multi-Thumb Slider keeps the keys it cancels.
- **Tests:** 29 added (roving 13, with Minnow controls 16): items found at any depth and not
  inside others; one stop; Tab in and out with focus memory (where buttons are Tab stops; Safari's
  defaults skip them, as native); Right / Left wrapping; Home / End; right-to-left; horizontal
  leaves Up / Down uncanceled; vertical; modifiers; disabled skipped and a disabled stop moving
  on; `focus()`; a removed focused control; controls added and leaving (own `tabindex` back);
  separators; Switch; Radio Group (through each radio, Up / Down without checking, Space and Enter
  with `input` and `change`, the radios' roving `tabindex`, its own keys back outside); Menu Button
  (open menu keeps keys; vertical); Select (closed and open; vertical); Input's edges; Spinbutton
  (and vertical); Slider (and vertical); a native text field and checkbox.
- **Checks:** 41 Toolbar tests pass in Chromium, Firefox, and WebKit; the full suite passes (1553
  in Chromium and WebKit, Firefox 1551 and the two drag skips), so the hooks change nothing outside
  a toolbar; typecheck, ESLint, Prettier clean (Minnow's files).
- **For section 5 (Stage 10):** Chromium's focus fixup on a host losing `tabindex`, above.

## Stage 6 results (2026-11-30)

- **Tokens** (decision K), each with a semantic fallback, read once into `--_*` on `:host`:
  `gap` (`--minnow-space-2`), `padding` (`--minnow-space-1`), `bg` (`--minnow-color-surface`),
  `border-color` (`--minnow-color-border`), `border-width` (`--minnow-border-width`; also the
  separators' line), `radius` (`--minnow-radius-box`), `separator-color`
  (`--minnow-color-border`). All seven are the approved list; JSDoc `@cssprop` for each.
- **Look:** `base` is a wrapping flex row, items centered, with the gap, padding, border, corners,
  and background; vertical is a column whose items stretch (so a separator spans it). Controls keep
  their own sizes and focus rings; the container has no focus style.
- **Separators:** a `role="separator"` child is drawn as a line by its border (so forced colors
  keep it): a vertical line across the row in a horizontal toolbar, a horizontal one in a vertical
  toolbar. `::slotted()` reaches only the toolbar's children; a separator in a wrapper is the
  author's to style (docs, Stage 8).
- **Forced colors:** border and separators CanvasText, background Canvas; no `box-shadow`.
- **Motion:** none. **RTL:** logical properties; the row starts at the right.
- **Screenshots** (light, dark, forced colors; Chromium, Firefox, WebKit; `shot-toolbar.mjs`): a
  toolbar of Buttons, a Radio Group, a Menu Button, a Spinbutton, and a Checkbox wraps when it runs
  out of room; separators draw; the focus ring of the focused control shows; a vertical toolbar
  with a disabled button; right-to-left.
- **Checks:** 8 style tests added (row, gap, padding, border, corners; own tokens; separator line
  and its color; vertical; right-to-left; no motion; `[hidden]`; forced colors); 49 tests pass in
  Chromium, Firefox, and WebKit.

## Stage 7 results (2026-11-30)

- **Added (15):** properties and edges (11: defaults, only `orientation` reflects; a new `label`
  renames it; no events of its own and keydown still reaches the page; hidden and `inert` controls
  skipped; a disabled fieldset inside; one control or none; a nested toolbar keeps its own controls;
  changing orientation rejoins controls with the new keys; leaving the page gives every control its
  own `tabindex` back; Space and Enter still activate the focused control; Tab back in lands on a
  radio group's checked radio, deviation C, where radios are Tab stops) and 4 axe runs (every kind
  of Minnow control together; a disabled control and right-to-left; a control focused from the
  keyboard; a radio focused but not checked).
- **Axe, every state and variant** (7 runs): Minnow buttons with `label`; `labelledby` with native
  controls and a separator; vertical and grouped; every kind of Minnow control; disabled and
  right-to-left; keyboard focus; a focused, unchecked radio.
- **Role/state table → tests:** Role: "the toolbar role on the host…". Name: "label names it…",
  "labelledby names it by element reflection…", "labelledby resolves in the toolbar's own tree…",
  "no name without label or labelledby", "changing label renames it". Orientation: "aria-orientation:
  vertical only when vertical…". Items: "items: every control at any depth…", "a nested toolbar…",
  "hidden and inert controls are skipped", "the controls keep their own semantics…". Roving stop:
  "one stop…", "Tab: into the first control…", the Radio Group tabindex test. Controls: not added
  (decision H). Host semantics: "no role or aria-* attributes on the host".
- **Keyboard table → tests:** the Test column of the Keyboard section (Stage 5), plus the
  per-control tests (Stage 5) and the vertical, modifier, and nested tests.
- **Checks:** 64 Toolbar tests pass in Chromium, Firefox, and WebKit; full suite 1576 in Chromium
  and WebKit, Firefox 1574 and the two drag skips; typecheck, ESLint, Prettier clean.

## Stage 8 results (2026-11-30)

- **JSDoc:** every attribute, the slot, the part, and the seven tokens (`@attr`, `@slot`,
  `@csspart`, `@cssprop`); `items` and `focus()` documented on the class. The hooks on the other
  components are marked `@internal`.
- **`toolbar.docs.md`:** usage, when to use a toolbar rather than a plain row, a Menu Button, or
  Tabs, and 9 runnable examples: toggle buttons; groups and separators; an editor toolbar (radio
  group, menu button, spinbutton, switch); `labelledby`; vertical with a slider; a search field
  last; disabled; right-to-left; tokens. Then the keyboard tables (the toolbar's keys, and the keys
  each control keeps), the API, accessibility notes, known limits, and do / don't.
- **Radio Group docs:** a "In a Toolbar" note (Stage 5) links to the new page.
- **Site:** an Actions entry after Menu Button in `site/src/data/components.mjs` (summary, keys,
  semantics), removed from the planned list; a line-art illustration (a bar with a focused
  control); the home page now says "Twenty-four built, nine planned". The docs server was
  restarted; the page renders, and all 9 toolbars find their controls with one `tabindex="0"`
  stop each (Radio Group's radios hold it in the editor example).
- **Changeset:** `.changeset/toolbar.md` (minor), noting the package-internal hooks.
- **Checks:** `npm run docs:build` builds 36 pages (only the existing warnings); ESLint and
  Prettier clean for Minnow's files.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 can't start (CLAUDE.md section
7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` 1576 in Chromium and WebKit, Firefox 1574 and the two native drag tests
skipped (background tab); `npm run typecheck` clean; `npm run lint` clean for Minnow's files
(Prettier warns only about the two `.impeccable/` design-tool files); `npm run build` succeeds;
`npm run docs:manifest` gives the same file twice, and lists none of the package-internal hooks.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met (fixed) | APG Toolbar pattern and its example. A fifth deviation from the build was added (keys with Shift left alone); the flagged risks' statuses were brought up to date, and the Chromium focus finding added as a risk                                                    |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | No native toolbar element: role, name, and vertical orientation on the host through `ElementInternals` (section 3.3's second branch); no ARIA in the shadow root; nothing on the host (tested). Chromium's tree via CDP matches                                      |
| Every APG key is implemented and tested                                             | Met         | Tab (with focus memory), Left / Right (wrapping, right-to-left), Home / End, vertical Up / Down, with real key events in three engines; each control's own keys tested inside a toolbar (Radio Group, Menu Button, Select, Input, Spinbutton, Slider, native fields) |
| Focus is visible, never lost, and restored where required                           | Met         | Each control's own ring; one stop that remembers the last control; a stop that's removed, disabled, or hidden moves to its neighbor, and a removed focused control passes focus there (tested)                                                                       |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 7 axe runs in three engines: `label` and `labelledby`, native controls with a separator, vertical and grouped, every kind of Minnow control, disabled and right-to-left, keyboard focus, a focused unchecked radio                                                   |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `demos/toolbar-example.html` are ready; every result cell is empty. Open question: which mode each screen reader uses inside a toolbar                                                                                                         |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 7 tokens with semantic fallbacks; one part; forced colors and RTL tested; no motion                                                                                                                                                                                  |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not form-associated (each control keeps its own form behavior, tested in their files). The plain-HTML test page is run in Stage 9                                                                                                                                    |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json`; 9 examples cover toggles, groups and separators, every kind of control, `labelledby`, vertical, a text field last, disabled, RTL, tokens                                                                                |
| No breaking change without a changelog entry                                        | Met         | New component; `.changeset/toolbar.md` (minor). The hooks on seven components are package-internal and change nothing outside a toolbar (their tests pass unchanged)                                                                                                 |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a Toolbar row, and an All (roving over shadow hosts) row with the Chromium focus finding                                                                                                                             |

**Also open for the reviewer to accept:** the package-internal `toolbarItem` contract
(`src/internal/toolbar-item.ts`) and its hooks in Switch, Radio Group, Menu Button, Select, Input,
Spinbutton, and Slider (Stage 5); the five deviations; Radio Group's toolbar mode, which also
changes its spec and docs.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`).
2. `demos/toolbar-example.html` was generated on 2026-11-30 from the 9 examples
   in `toolbar.docs.md`, in order, and loads the utility stylesheets the examples use. Each example
   has an `<h2>` label under the page's `<h1>`; a "Start here" field at the top and an "End here"
   field at the bottom give Tab fixed points. If the docs examples change, regenerate it the same
   way. The build agent couldn't serve this page (local servers are blocked for it), so open it once
   and check that the toolbars render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/toolbar-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (the scenarios start from the examples' defaults).

### How to read "Expected"

The toolbar adds a role, a name, and the arrow keys; every control keeps its own role and state.
A row passes when the toolbar's name and role are conveyed on entering it (as "toolbar", or
"tool bar"), the focused control's name, role, and state are spoken on each arrow key, and nothing
is announced twice. Extra or wrong includes:

- the toolbar's name repeated on every arrow key
- a control skipped by the arrows, or one reached twice
- the screen reader's own arrow keys (reading mode) stolen, or the toolbar's keys not working in
  focus / forms mode (note which mode each screen reader uses on a toolbar)
- "vertical" missing on the vertical toolbar (if the screen reader reads orientation at all)
- a radio checked by an arrow key inside the toolbar (only Space or Enter should check)

### Scenarios (same for every pairing)

| #   | Element (example)                                                 | Must convey                                                                                                                              |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                                  | "Text formatting", toolbar; "Bold", toggle button, not pressed                                                                           |
| S2  | "default": Right Arrow three times, then once more                | "Italic", "Underline", "Strikethrough" (each a toggle button, not pressed); then "Bold" (it wraps)                                       |
| S3  | "default": Space; End; Home                                       | "pressed"; "Strikethrough"; "Bold", pressed                                                                                              |
| S4  | "groups": Tab in; Right Arrow through the toolbar                 | "Document", toolbar; Undo, Redo, Bold, Italic, Copy in turn; the separators aren't stops (a screen reader may read them in reading mode) |
| S5  | "editor": Tab in; Right Arrow to the alignment radios             | "Left", radio button, checked, 1 of 3 (the group "Alignment" named on entering it, if read)                                              |
| S6  | "editor": Down Arrow; Down Arrow; Space                           | "Center", not checked; "Right", not checked; then "checked" (only Space checks)                                                          |
| S7  | "editor": Right Arrow to the font menu; Down Arrow; Escape        | "Font", menu button, collapsed; the menu opens on "Sans-serif", checked; back on "Font"                                                  |
| S8  | "editor": Right Arrow to the font size; Up Arrow; Right Arrow     | "Font size", spin button, 14; 15; then "Spell check", switch, off                                                                        |
| S9  | "labelledby": Tab in                                              | "Selected rows", toolbar (the heading's text); "Archive", button                                                                         |
| S10 | "vertical": Tab in; Down Arrow three times; Right Arrow           | "Drawing tools", toolbar, vertical (if read); Pen, Highlighter, Eraser, then "Stroke width", slider, 3; Right: 4                         |
| S11 | "search-last": Right Arrow to the field; type "ab"; Left Arrow ×3 | "Search messages", edit text / search field; the caret moves left twice, then focus goes to "Archive"                                    |
| S12 | "disabled": Tab in; Right Arrow                                   | "Cut"; then "Copy" ("Paste" skipped); in reading mode, "Paste" is read as unavailable / dimmed                                           |
| S13 | "rtl": Tab in; Left Arrow                                         | "التنسيق", toolbar (Arabic voice if installed); "عريض"; Left: "مائل" (Left is the next control here)                                     |
| S14 | Tab from "Start here" to "End here"                               | One stop per toolbar (each on the control that last had focus, or its first); the disabled "Paste" never                                 |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves into each toolbar; note whether NVDA switches to focus mode on its controls (the arrow keys need focus mode; press `NVDA+Space` if they move the reading cursor instead, and note it). In browse mode, `H` moves to each example's heading.

| #   | Steps                                                                       | Actual announcement | Result |
| --- | --------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the toolbar                                    |                     |        |
| S2  | `Right Arrow` three times, then once more                                   |                     |        |
| S3  | `Space`; `End`; `Home`                                                      |                     |        |
| S4  | `Tab` to "Document"; `Right Arrow` through it                               |                     |        |
| S5  | `Tab` to "Editor"; `Right Arrow` to the radios                              |                     |        |
| S6  | `Down Arrow`; `Down Arrow`; `Space`                                         |                     |        |
| S7  | `Right Arrow` to the font menu; `Down Arrow`; `Escape`                      |                     |        |
| S8  | `Right Arrow` to the font size; `Up Arrow`; `Right Arrow`                   |                     |        |
| S9  | `Tab` to "Selected rows"                                                    |                     |        |
| S10 | `Tab` to "Drawing tools"; `Down Arrow` ×3; `Right Arrow`                    |                     |        |
| S11 | `Tab` to "Messages"; `Right Arrow` to the field; type "ab"; `Left Arrow` ×3 |                     |        |
| S12 | `Tab` to "Clipboard"; `Right Arrow`; then browse mode through it            |                     |        |
| S13 | `Tab` to the Arabic toolbar; `Left Arrow`                                   |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end                     |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to highlight each item on a webpage" (CLAUDE.md section 5, Button row), or toolbars of buttons aren't Tab stops. `VO` = `Control+Option`; Home and End are `fn+Left Arrow` and `fn+Right Arrow`. Use the plain arrow keys (not `VO+arrows`) for the toolbar's keys.

| #   | Steps                                                                       | Actual announcement | Result |
| --- | --------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the toolbar                                    |                     |        |
| S2  | `Right Arrow` three times, then once more                                   |                     |        |
| S3  | `Space`; `End`; `Home`                                                      |                     |        |
| S4  | `Tab` to "Document"; `Right Arrow` through it                               |                     |        |
| S5  | `Tab` to "Editor"; `Right Arrow` to the radios                              |                     |        |
| S6  | `Down Arrow`; `Down Arrow`; `Space`                                         |                     |        |
| S7  | `Right Arrow` to the font menu; `Down Arrow`; `Escape`                      |                     |        |
| S8  | `Right Arrow` to the font size; `Up Arrow`; `Right Arrow`                   |                     |        |
| S9  | `Tab` to "Selected rows"                                                    |                     |        |
| S10 | `Tab` to "Drawing tools"; `Down Arrow` ×3; `Right Arrow`                    |                     |        |
| S11 | `Tab` to "Messages"; `Right Arrow` to the field; type "ab"; `Left Arrow` ×3 |                     |        |
| S12 | `Tab` to "Clipboard"; `Right Arrow`; then `VO+Right Arrow` through it       |                     |        |
| S13 | `Tab` to the Arabic toolbar; `Left Arrow`                                   |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end                     |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate. A touch screen reader moves through every control, so the toolbar's keys don't apply; check that each control is reached once with its name, role, and state, and that the toolbar's name is read on entering it. S14 is "n/a".

| #   | Steps                                                 | Actual announcement | Result |
| --- | ----------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Text formatting" toolbar's first button |                     |        |
| S2  | Swipe right through the toolbar                       |                     |        |
| S3  | Double-tap "Bold"                                     |                     |        |
| S4  | Swipe through "Document"                              |                     |        |
| S5  | Swipe to the alignment radios                         |                     |        |
| S6  | Double-tap "Center"                                   |                     |        |
| S7  | Double-tap "Font"; double-tap "Serif"                 |                     |        |
| S8  | Swipe to the font size; swipe up (if adjustable)      |                     |        |
| S9  | Swipe to "Selected rows" toolbar                      |                     |        |
| S10 | Swipe through "Drawing tools"; swipe up on the slider |                     |        |
| S11 | Swipe to the search field; double-tap; type "ab"      |                     |        |
| S12 | Swipe through "Clipboard"                             |                     |        |
| S13 | Swipe through the Arabic toolbar                      |                     |        |
| S14 | n/a on touch (record "n/a")                           |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                 | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each toolbar a bordered row of controls that wraps when narrow (a column in "vertical"); separators drawn as lines; light and dark themes                                                    |        |      |         |                |              |
| Tab                | One stop per toolbar; Tab back in lands on the control that last had focus (Safari: with "Press Tab to highlight each item" on, or toolbars of buttons aren't Tab stops)                     |        |      |         |                |              |
| Arrows             | Left / Right move and wrap; Home / End; "vertical" uses Up / Down; in "rtl", Left goes to the next control; the page doesn't scroll                                                          |        |      |         |                |              |
| Controls' own keys | "editor": Up / Down in the radios don't check; the menu opens with Down and keeps its keys while open; the spinbutton steps with Up / Down; "vertical": the slider adjusts with Left / Right |        |      |         |                |              |
| Text field         | "search-last": Left and Right move the caret, and leave the field only at the start or end of the text; Home and End stay in the field                                                       |        |      |         |                |              |
| Focus ring         | Each focused control shows its own ring; the toolbar itself has none                                                                                                                         |        |      |         |                |              |
| Pointer and touch  | Clicking or tapping a control works as outside a toolbar, and it becomes the Tab stop                                                                                                        |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The border and separators visible; each control as outside a toolbar. Others: "n/a"                                             |        |      |         |                |              |
| RTL                | The Arabic example starts at the right                                                                                                                                                       |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the rows wrap, no sideways scroll on the page                                                                                  |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Elements.** **`<minnow-toolbar>` only**: the controls are ordinary elements; groups are any
  wrapper (with the layout utilities), and separators are `role="separator"` elements. Alternative:
  a `<minnow-toolbar-group>` element for visual groups.
- **B. Which elements are items.** **Every focusable control inside the toolbar, at any depth,
  that isn't inside another item**: native buttons, links, inputs, selects, and text areas, elements
  with a `tabindex`, and Minnow's controls (each marked by a package-internal hook, decision I).
  Menu items, a radio group's radios, and slotted label content belong to their control. Found
  again when the content changes. Alternatives: only the toolbar's children (no wrappers); or an
  explicit marker attribute on each item.
- **C. Radio Group.** **Each radio is a toolbar stop, as in APG's example**: Left / Right go
  through the radios one at a time and on out of the group; Up / Down move between the radios
  without checking; Space or Enter checks. The toolbar turns Radio Group's package-internal toolbar
  mode on (Radio Group decision H). Tab back into the toolbar lands on the group's checked radio
  when the last focus was in the group (native radio Tab order). Alternative: the group is one
  stop: Left / Right enter it at the checked radio and leave it at the next press.
- **D. Arrows.** **The orientation's pair moves between controls, wrapping; Home / End go to the
  ends; the other pair is left to the controls** (not repeated). APG allows either; leaving it
  keeps a spinbutton, menu button, and radio group usable. Alternative: the other pair repeats the
  moving pair on controls that don't use it.
- **E. Controls that use the moving keys.** **As the per-control table**: an Input keeps its caret
  keys but Left / Right move on at its edges (the input's `selectionStart`); a Spinbutton gives Left
  / Right to the toolbar (a number field's caret can't be read, and its value is short) and keeps
  Up / Down / Home / End / Page keys; a Slider keeps its keys (docs: put it last, or use a vertical
  toolbar); an open menu or list keeps every key. Alternative: text fields keep Left / Right
  entirely (APG's "make it the last element").
- **F. Disabled controls.** **Skipped by the arrows** (natively disabled controls can't take
  focus); an author who wants a disabled control found uses `aria-disabled` on a native button.
  No Minnow focusable-disabled option yet.
- **G. Focus memory.** **Tab returns to the control that last had focus** (the example); if it was
  removed or disabled, its nearest neighbor. Alternative: always the first control.
- **H. Name.** **`label` (invisible name) or `labelledby` (a visible label's ID)**, as Tabs and
  Feed; a toolbar has no visible label of its own (CLAUDE.md section 6, Labels: components that
  name something without a label of their own keep `label` as an invisible name). No `controls`
  property (optional in APG, little screen reader use); an author can add it later.
- **I. How controls take part.** **A package-internal symbol, `toolbarItem`, on the Minnow
  controls that need it** (as Card's `feedArticle`): Switch stops writing its own `tabindex` while
  a toolbar manages it; Radio Group switches to its toolbar mode and lists its radios; Menu Button
  and Select say when their popup is open; Input reports whether the caret is at an edge. Controls
  without the hook are roved by their host's `tabindex`. Alternative: the toolbar inspects each
  component's internals directly (no hook; couples the toolbar to their shadow DOM).
- **J. Wrapping.** **On** (the example wraps), with no option to turn it off. Alternative: a
  `no-wrap` attribute.
- **K. Look.** **A wrapping row (a column when vertical) with a gap, a light border and padding;
  `role="separator"` children drawn as a line across the row**, all from `--minnow-toolbar-*`
  tokens. No focus style on the container (each control shows its own ring). Alternative: no
  border or padding by default (a bare row).

## Amendment (approved 2026-12-08): the reference look and an expanding overflow

**Status:** approved 2026-12-08 by Kelsey Jackson, in chat: "Approve L–S" (each the recommended
option). Requested 2026-12-08 in chat
with a screenshot of a word-processor toolbar ("it should resemble and behave like the attached
screen shot"); four iterations were drawn on the Figma page "Toolbar – spec mockup" (Minnow UI
file), and the maintainer chose A, "as the reference". Visual spec: `toolbar.visual.md`.

What the reference shows:

- A flat band (a light fill, no border) holding quiet buttons: a label with its icon after it, no
  fill until hovered.
- Groups separated by short, light vertical lines.
- Fields (a text field, a select) keep their own borders.
- One row by default. At its inline end, a chevron button shows the controls that didn't fit as
  more rows inside the same band, pushing the content below down; pressed again, it hides them.

Two parts, which can be approved separately: the look (L–O) and the overflow (P–S).

### API additions

| Property    | Attribute    | Type                 | Default  | Reflects | Description                                                                                                                                            |
| ----------- | ------------ | -------------------- | -------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `overflow`  | `overflow`   | `'wrap' \| 'expand'` | `'wrap'` | Yes      | `wrap`: today's behavior, every control on as many rows as it needs. `expand`: one row; what doesn't fit waits behind a toggle at the row's inline end |
| `open`      | `open`       | `boolean`            | `false`  | Yes      | With `overflow="expand"`, whether the overflow rows show (the open contract, CLAUDE.md section 6)                                                      |
| `moreLabel` | `more-label` | `string`             | none     | No       | The toggle's name; reads `undefined` until set, else the locale's `moreControls` term, "More controls" (CLAUDE.md section 6, Built-in text)            |

Methods: `show()`, `hide()`, `toggle(force?)` (no events, as every open-state component).
Read-only: `overflowing` (whether any control is in the overflow; the toggle shows only then).

Events (open contract): cancelable `minnow-before-open` / `minnow-before-close`, then
`minnow-open` / `minnow-close`, all `detail: { open }`, only when the user presses the toggle.

Parts: `row` (the first row and the toggle), `toggle` (the toggle's native `<button>`), `overflow`
(the container of the overflow rows). `base` stays the band.

Tokens (new, each with a semantic fallback): `--minnow-toolbar-toggle-bg-open`
(`--minnow-color-border-subtle`, the toggle while open).

Locale term (new): `moreControls`, "More controls".

### Semantics (overflow)

- The toggle is a native `<button>` in the toolbar's shadow root, with `aria-expanded` and
  `aria-controls` pointing at the `overflow` container in the same shadow tree (no reflection
  needed), named by `more-label` or the `moreControls` term. Its chevron is `aria-hidden`
  (`chevron-down` closed, `chevron-up` open, from `src/internal/icons.ts`).
- The overflow container is `hidden` while closed, so the controls in it leave the Tab order, the
  arrow order, and the accessibility tree.
- The toggle is a toolbar stop: the roving set is the first row's controls, the toggle, then the
  overflow's controls when open. This is the visual reading order.
- Nothing is written onto the author's elements. Which row each child shows in is decided by
  manual slot assignment into two slots (`row` and `overflow`), as Tree view and Random Content do.

### Keyboard (overflow)

| Key                         | Action                                                                           |
| --------------------------- | -------------------------------------------------------------------------------- |
| Right / Left Arrow          | Through the first row, then the toggle, then the overflow when open; wrapping    |
| Home / End                  | The first / last control that shows (End is the toggle while closed)             |
| Enter / Space on the toggle | Opens or closes the overflow; focus stays on the toggle                          |
| Escape                      | Not handled (the overflow isn't a popup; Escape stays with the page or a dialog) |

Focus: closing the overflow with focus inside it moves focus to the toggle (the open contract's
documented target).

### Reviewer decisions (approved 2026-12-08)

Look:

- **L. Default look.** **The reference's look becomes the toolbar's default**: a flat band in
  `--minnow-color-surface-raised` (#f3f4f4 light, #1d2120 dark) with no border, the
  `--minnow-radius-box` corners, padding 4px block / 8px inline, and a 4px gap. This amends
  decision K; the token names don't change, only their defaults, so it's a visual change recorded
  in the changelog, not a breaking one. Alternative: keep today's bordered row and offer the
  reference as a recipe.
- **M. Quiet buttons inside a toolbar.** _Extended 2026-12-08 to Copy Button_ (Kelsey Jackson, in
  chat: "Yes, make it quiet"): no fill or edge at rest, 40px tall, and its icon drawn after the
  label, so "Copy link" matches the Buttons beside it.
  **A Minnow Button or Menu Button with no `variant`
  inside a toolbar takes a quiet look**: no fill or border at rest, the hover background
  (`--minnow-color-surface-hover`) on hover, text in `--minnow-color-text`, and the icon in
  `--minnow-color-text-subtle`. Done through the existing package-internal `toolbarItem` hook
  (decision I), which sets a custom state the button's own styles read. A button with an explicit
  `variant` (a primary "Publish") keeps it. Alternatives: (b) a new `variant="tertiary"` on Button
  that authors put on every toolbar button, explicit but repetitive, and the default toolbar would
  still look like today's; (c) the toolbar sets `--minnow-button-*` tokens on itself, which would
  also flatten a primary button inside it.
- **N. Pressed toggles.** **A pressed toggle in the quiet look is the solid action color**
  (`--minnow-color-action-bg` with `--minnow-color-action-fg` text): 5.0:1 against the band in
  light, 7.7:1 in dark, matching the solid highlight adopted for menus on 2026-12-08. This needs a
  new Button token, `--minnow-button-fg-pressed` (falling back to the tone's text color), because
  Button has no pressed text color today: a Button amendment, minor. Alternative: Button's own
  pressed look (the pressed fill with an inner ring) unchanged.
- **O. Separators.** **Lighter and shorter**: `--minnow-toolbar-separator-color` falls back to
  `--minnow-color-border-subtle` (was `--minnow-color-border`), and the line stops 8px short of
  the band's edges (24px tall beside a 40px control). Separators are decorative: they mark groups,
  and screen readers announce `role="separator"`, so no contrast minimum applies.

Overflow:

- **P. Turning it on.** **`overflow="expand"`, opt-in**; the default stays `wrap` (decision J),
  so existing toolbars don't change behavior. Alternative: `expand` by default.
- **Q. What moves.** **Whole children of the toolbar, from the end**: a group (a wrapper) moves as
  one, never split, and a separator moves with the group after it. The toolbar measures with a
  `ResizeObserver` after each layout, keeping room for the toggle, and moves the last children to
  the overflow until the row fits. The page doesn't choose. Alternative: a `priority` attribute on
  children, a later addition if asked for.
- **R. Focused control moving into a closed overflow.** **It stays in the row until it loses
  focus**, then moves (a resize while someone is typing in the font-size field mustn't take the
  field away). Alternative: focus moves to the toggle.
- **S. Vertical toolbars.** **`overflow="expand"` applies only to horizontal toolbars**; a
  vertical toolbar always wraps into a column (a tool rail has the height it needs). Documented,
  with a console warning once per page when both are set.

### Risks (overflow)

- A `ResizeObserver` loop: moving children changes the row's width, which fires the observer
  again. Measure once per frame and stop when nothing moved. A test covers a width at the boundary.
- Fields measured before their component upgrades have no width yet. Re-measure on each child's
  `updateComplete` (CLAUDE.md section 5, child upgrade order).
- Manual slot assignment drops children that aren't assigned. Every child is assigned to one of
  the two slots, including text and separators.
- Screen readers announce the toggle as "More controls, collapsed, button". Whether hidden
  controls are found through a screen reader's virtual cursor (they shouldn't be, since `hidden`)
  is checked in Stage 9.
