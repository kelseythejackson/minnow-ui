# `minnow-tabs` specification

**Status:** Stage 8 done; Stage 9 test plan written (screen reader and cross-browser tables below), waiting for the manual runs
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all eight Reviewer
decisions, A–H, as recommended.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) (fetched 2026-11-29;
  the page shows no date).
- Examples read (fetched 2026-11-29; their HTML source is only on CodePen and was not in the
  fetched text, so structure comes from each page's attribute table):
  - [Tabs with Automatic Activation](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-automatic/)
    (updated 12 August 2025):
    - Markup: a `div` tablist labelled with `aria-labelledby`, and `button` tabs with
      `aria-selected`, `aria-controls`, and `tabindex="-1"` when unselected.
    - Panels: `div`s with `aria-labelledby` and `tabindex="0"`.
    - Keys: arrows and Home / End move focus and activate; arrows wrap.
  - [Tabs with Manual Activation](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-manual/)
    (updated 20 January 2026):
    - Markup: the same, except the panels have no `tabindex`, because each panel's first element
      is a focusable link. The page advises making all panels focusable if any panel's first
      element is not.
    - Keys: arrows and Home / End move focus only; Enter or Space activates.
- Native element: none. HTML has no tabs element. A set of `<details name>` is an exclusive
  disclosure group, not tabs: no tablist, no arrow keys, no selected state.
- Composes nothing; establishes the **roving tabindex controller** (`src/internal/`) that Menu
  Button will reuse (`docs/backlog.md`), and the first element-reflection links between
  light-DOM hosts (CLAUDE.md section 5, "Tabs, Accordion").

### What the pattern says

| Topic                 | APG                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tablist               | Role `tablist`, containing the tabs. Labelled with `aria-labelledby` (a visible label) or `aria-label`. `aria-orientation="vertical"` when vertical (default horizontal) |
| Tab                   | Role `tab`, inside the tablist ("contained within"; direct child not stated). `aria-selected` `true` on the active tab, `false` on the rest. `aria-controls` its panel   |
| Tab with a popup menu | `aria-haspopup="menu"` or `true`                                                                                                                                         |
| Tabpanel              | Role `tabpanel`, `aria-labelledby` its tab. `tabindex="0"` when it has no focusable elements or its first element with content isn't focusable                           |
| Tab                   | Into the tablist: the active tab. Out of it: the next element in the page's Tab sequence, which is the panel unless the panel's first meaningful content is focusable    |
| Left / Right Arrow    | Previous / next tab, **wrapping**; optionally activates it. A horizontal tablist doesn't handle Up / Down, so the page still scrolls                                     |
| Up / Down Arrow       | With `aria-orientation="vertical"`, Down acts as Right and Up as Left                                                                                                    |
| Home / End            | Optional: first / last tab; optionally activates it                                                                                                                      |
| Space / Enter         | Activates the focused tab if focus didn't already activate it                                                                                                            |
| Shift+F10             | Only for a tab with a popup menu                                                                                                                                         |
| Delete                | Optional, only if tabs can be deleted: delete the tab and panel; focus the following tab, else the preceding one                                                         |
| Automatic vs manual   | Automatic (activate on focus) is recommended when panels show **without noticeable latency**, typically when their content is already in the page; otherwise manual      |

### Section 5 rows that apply

- **Tabs, Accordion:** the tab and panel are light-DOM sibling hosts with host roles. The parent
  links them with `internals.ariaControlsElements` / `ariaLabelledByElements`, with no IDs.
- **All:** IDREFs can't cross shadow boundaries, so the tablist's label needs a string prop or
  element reflection.
- **All (testing):**
  - axe passes a host-role control that has no name, so names get their own tests.
  - Chromium's tree is read via CDP; Firefox and WebKit trees are Stage 9 checks.
  - Keyboard modality needs a real `Tab` from a temporary element.
  - Custom states are asserted with `:state()`.
- **Host-role controls (Switch):**
  - WebKit keeps focus on a host whose `tabindex` is removed.
  - WebKit focuses a `tabindex` host on click, and keeps it in the Tab order, unlike Safari's
    defaults for native controls.
- **Menu Button:** roving focus across slotted items; resolve the deep active element.
- **Docs tooling:** roles are set in a module-level function, so the manifest doesn't list a
  `role` field.

## Deviations

| Decision                                                                | Reason                                                                                                                                                                                                                          | Source                              |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| No Delete key and no closable tabs                                      | Optional in the APG and only "if deletion is allowed". Closable tabs need their own close button, confirmation, and focus design; they can be added later without a breaking change                                             | APG keyboard (Delete optional)      |
| No `aria-haspopup` / Shift+F10                                          | Only for tabs with popup menus, which Minnow doesn't offer                                                                                                                                                                      | APG                                 |
| Panels always get `tabindex="0"`                                        | The APG asks for it when a panel's first content isn't focusable, and advises consistency across panels. Detecting "first meaningful content" reliably isn't possible, so every panel is focusable, as in the automatic example | APG note 4; manual example          |
| Arrow keys follow reading direction: in RTL, Left moves to the next tab | Decision F. The APG describes LTR only. Mirroring keeps "next" pointing the way the tabs read                                                                                                                                   | **verify** against APG RTL guidance |
| Unselected panels are not found by find-in-page                         | Decision G. A `hidden="until-found"` panel stays in Chromium's tree, so it would be exposed as an empty tabpanel (measured for regions in Accordion, 2026-11-29). Panels use `display: none`                                    | accordion.spec.md, region fix       |

## Roles, states, and properties

| Item            | Value(s)                                                                                      | Set on                                                                                 | Driven by                                                                                                           | Requirement                                                       |
| --------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Tablist         | role `tablist`                                                                                | Shadow `<div part="tablist" role="tablist">` in `minnow-tabs`, wrapping the `tab` slot | Always. The host also holds the panels, so it can't be the tablist (a tablist owns only tabs)                       | APG                                                               |
| Tablist name    | `aria-label` from `label`, or `aria-labelledby` an author element                             | The shadow tablist                                                                     | `label`, or `labelledby` (an ID in the host's tree, linked by element reflection, shadow → outer tree) (decision D) | APG                                                               |
| Orientation     | `aria-orientation="vertical"` only when vertical                                              | The shadow tablist                                                                     | `orientation`                                                                                                       | APG                                                               |
| Tab             | role `tab`                                                                                    | `minnow-tab` host, `internals.role`                                                    | Always                                                                                                              | APG                                                               |
| Tab name        | Its text content; or `label` → `internals.ariaLabel`                                          | `minnow-tab` host                                                                      | Author                                                                                                              | APG                                                               |
| Selected        | `aria-selected` `true` / `false`                                                              | `minnow-tab`, `internals.ariaSelected`                                                 | `selected` (decision B)                                                                                             | APG                                                               |
| Controls        | its panel                                                                                     | `minnow-tab`, `internals.ariaControlsElements`                                         | Pairing (decision C)                                                                                                | APG; section 5                                                    |
| Disabled tab    | `aria-disabled="true"`; still focusable by arrows; can't be selected                          | `minnow-tab`, `internals.ariaDisabled`                                                 | `disabled` (decision E)                                                                                             | APG Practices (focusable disabled items in composites) **verify** |
| Roving tabindex | `tabindex="0"` on one tab (the selected one when the tablist isn't focused), `-1` on the rest | `minnow-tab` hosts, managed by Minnow, as Switch manages its host `tabindex`           | Roving controller                                                                                                   | APG                                                               |
| Tabpanel        | role `tabpanel`; `tabindex="0"`                                                               | `minnow-tab-panel` host, `internals.role`; host `tabindex` managed by Minnow           | Always                                                                                                              | APG                                                               |
| Panel name      | its tab                                                                                       | `minnow-tab-panel`, `internals.ariaLabelledByElements`                                 | Pairing                                                                                                             | APG; section 5                                                    |
| Hidden panels   | Not rendered (`display: none`), so out of the tree and Tab order                              | `minnow-tab-panel` host, through a custom state                                        | The paired tab's `selected`                                                                                         | APG                                                               |
| Host semantics  | No `role` / `aria-*` attributes on any host                                                   | All hosts                                                                              | CLAUDE.md 3.3                                                                                                       |                                                                   |

All element references are between light-DOM siblings (tab ↔ panel), or from the shadow tablist
outward to an author's label, so every reference stays in one tree or points to an ancestor tree.

## Keyboard

| Key                       | Action                                                                                                       | Activation (decision A)                   | Test                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ------------------------------- |
| Tab                       | Into the tablist: the selected tab. Out of it: the selected panel (`tabindex="0"`), then the panel's content | n/a                                       | Real Tab, compared stop by stop |
| Shift+Tab                 | The reverse                                                                                                  | n/a                                       | Real Shift+Tab                  |
| Right Arrow (Left in RTL) | Next tab, wrapping from last to first; skips nothing (disabled tabs are focusable)                           | Automatic: also selects (unless disabled) | Real key; wrap; RTL             |
| Left Arrow (Right in RTL) | Previous tab, wrapping from first to last                                                                    | Same                                      | Same                            |
| Down / Up Arrow           | Vertical only: next / previous, wrapping. Horizontal: not handled, so the page scrolls                       | Same                                      | Vertical and horizontal         |
| Home / End                | First / last tab                                                                                             | Same                                      | Real key                        |
| Enter / Space             | Selects the focused tab (manual; in automatic it's already selected). Not on a disabled tab                  | Manual                                    | Real key; Space doesn't scroll  |

## Focus rules

- **One Tab stop for the tablist.** The selected tab has `tabindex="0"`, the rest `-1`. When focus
  leaves the tablist, the roving stop returns to the selected tab, so Tab back in lands on it
  (APG). That matters in manual mode, where focus can sit on an unselected tab.
- **Panels** are always in the Tab order (`tabindex="0"`) while shown; hidden panels are not
  rendered.
- **Selecting from code** doesn't move focus.
- **Removing tabs:**
  - Removing the selected tab selects the following tab, else the preceding one.
  - If the removed tab had focus, focus moves to the newly selected tab (the APG's Delete rule).
  - Removing the last tab leaves no tabs; the docs tell authors to move focus first, as Card's
    docs do for removed cards.
- **Disabling the focused tab** keeps focus on it (it stays focusable; decision E), unlike
  Switch, whose host leaves the Tab order when disabled.
- **Indicator:** a `:focus-visible` ring on the tab host, at 3:1 or more.
- **WebKit:** a `tabindex` host is focused on click and stays in the Tab order (section 5,
  host-role controls). The tablist is still one stop, so this matches Safari's own behavior for
  focusable composites. Recorded per engine in Stage 5.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                                                           | Mitigation                                                                                                                                                                                                                                                                                                                             | Status                                                                                      |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Tabs, Accordion                 | `aria-controls` / `aria-labelledby` between tab and panel hosts, through `ElementInternals` element reflection (supported in all three engines, measured in Stage 4) | Light-DOM siblings, linked by the parent; Card already set `internals.ariaLabelledByElements` to a light-DOM heading and Chromium's tree showed it. Stage 4 reads Chromium's tree; Firefox and WebKit support of the `ElementInternals` element-array properties is **verify** (Stage 4 tests the properties exist; Stage 9 the trees) | Measured (Stage 4): supported in all three engines; Chromium tree confirmed; others Stage 9 |
| new                             | A shadow `role="tablist"` whose tabs are slotted light-DOM hosts: the accessibility tree must follow the flat tree for the tabs to be the tablist's children         | Stage 4 reads Chromium's tree via CDP; Stage 9 the others                                                                                                                                                                                                                                                                              | Chromium confirmed (Stage 4, CDP); Firefox and WebKit in Stage 9                            |
| All (testing)                   | axe passes a nameless host-role control                                                                                                                              | Tests assert every tab's name and every panel's label link directly, not only with axe                                                                                                                                                                                                                                                 | Done (Stages 4, 7): names and links asserted directly                                       |
| new                             | Roving tabindex across light-DOM hosts slotted into a shadow tablist; the deep active element                                                                        | A shared controller in `src/internal/roving-tabindex.ts`, which resolves the deep active element (section 5, Menu Button row), so Menu Button can reuse it                                                                                                                                                                             | Done (Stage 4: `src/internal/roving-tabindex.ts`, 6 unit tests)                             |
| Host-role controls (Switch)     | WebKit focus behavior for `tabindex` hosts                                                                                                                           | Tests compare with the engine's behavior; documented                                                                                                                                                                                                                                                                                   | Done (tested, Stage 5)                                                                      |
| new                             | Pairing tabs with panels when authors add, remove, or reorder them                                                                                                   | Decision C; a `MutationObserver` on the parent re-pairs and re-links, as Accordion re-applies its settings                                                                                                                                                                                                                             | Done (tested, Stages 4, 7)                                                                  |
| new                             | Automatic activation with heavy panels                                                                                                                               | The APG's own advice: automatic only when panels show without latency. Panels are always in the page here, so automatic is the default; manual is an attribute away (decision A). Docs explain when to switch                                                                                                                          | Done (docs, Stage 8)                                                                        |
| new                             | RTL arrow direction                                                                                                                                                  | Decision F; tested                                                                                                                                                                                                                                                                                                                     | Done (tested, Stage 5)                                                                      |
| Docs tooling                    | `x.role =` in a constructor shows up in the manifest                                                                                                                 | Module-level role functions, as Switch and Card                                                                                                                                                                                                                                                                                        | Done (Stage 4)                                                                              |

## Semantics placement decision

- **Tablist:** a shadow `div` in `minnow-tabs` with `role="tablist"`, around the `tab` slot.
  This is section 3.3's composite-widget branch: the widget's ARIA element in the shadow root.
  The host can't be the tablist, because it also holds the panels.
- **Tabs and panels:** host roles through `ElementInternals` (`tab`, `tabpanel`). HTML has no
  native tab, and a native `<button>` inside a `tab` would nest one interactive role in another.
  This is the "no native element" branch, as Switch.
- **Links:** set by the parent on its children's internals (`ariaControlsElements`,
  `ariaLabelledByElements`), so no ID ever crosses a boundary (section 5).
- **Names:**
  - A tab is named by its content, or `label`.
  - A panel is named by its tab, through `ariaLabelledByElements`.
  - The tablist is named by `label` (`aria-label`), or `labelledby` (element reflection to an
    author element, such as a visible heading). A console warning, once per page, when it has
    neither, as Card warns about a missing heading.

## API

### `minnow-tabs`

| Property        | Attribute     | Type                         | Default        | Reflects | Description                                                                                    |
| --------------- | ------------- | ---------------------------- | -------------- | -------- | ---------------------------------------------------------------------------------------------- |
| `activation`    | `activation`  | `'automatic' \| 'manual'`    | `'automatic'`  | Yes      | Whether arrow keys also select (decision A)                                                    |
| `orientation`   | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Yes      | Arrow keys and layout; sets `aria-orientation` when vertical                                   |
| `label`         | `label`       | `string \| undefined`        | `undefined`    | No       | The tablist's accessible name (decision D)                                                     |
| `labelledby`    | `labelledby`  | `string \| undefined`        | `undefined`    | No       | ID of a visible element in the same tree that names the tablist (decision D)                   |
| `selectedIndex` | none          | `number`                     | read-only      | n/a      | Index of the selected tab, or -1. Read-only: select by setting a tab's `selected` (decision B) |

Slots: `tab` (the `<minnow-tab>`s, in order) and the default slot (the `<minnow-tab-panel>`s, in
the same order). Parts: `base`, `tablist`, `panels`.

### `minnow-tab`

| Property   | Attribute  | Type                  | Default     | Reflects | Description                                                                 |
| ---------- | ---------- | --------------------- | ----------- | -------- | --------------------------------------------------------------------------- |
| `selected` | `selected` | `boolean`             | `false`     | Yes      | Whether this tab is selected. Setting it in code selects without events (B) |
| `disabled` | `disabled` | `boolean`             | `false`     | Yes      | Can be focused but not selected (decision E)                                |
| `label`    | `label`    | `string \| undefined` | `undefined` | No       | Accessible name for an icon-only tab                                        |

Slot: default (the label), plus `start` / `end` for icons and counts (CLAUDE.md section 6).
Part: `base`.

### `minnow-tab-panel`

No properties. Slot: default (the content). Part: `base`.

### Events (decision B)

| Event                  | Detail                              | Cancelable | Fired when                                                                                                                                                       |
| ---------------------- | ----------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-before-select` | `{ tab: MinnowTab, index: number }` | Yes        | A user action is about to select a tab: a click, Enter / Space, or an arrow / Home / End in automatic mode. Cancelling keeps the current tab (focus still moves) |
| `minnow-select`        | `{ tab: MinnowTab, index: number }` | No         | After the selection has rendered: the new tab is selected and its panel shown                                                                                    |

Both bubble and are composed, and fire on `minnow-tabs`. Setting `selected` in code fires
nothing (CLAUDE.md section 6).

Since 2026-12-05 (decision I), a click selects only once it has reached the page's listeners,
and only if none cancelled it; a stopped click selects nothing. A `keydown` a page cancelled, or
one with a modifier (Shift included), is left alone.

### Tokens

| Component token                 | Semantic fallback                               | Used for                                                                |
| ------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------- |
| `--minnow-tabs-gap`             | `--minnow-space-1`                              | Space between tabs                                                      |
| `--minnow-tabs-bg`              | `--minnow-color-surface-raised`                 | The track behind the tabs (added 2026-12-02)                            |
| `--minnow-tabs-padding`         | `--minnow-space-1`                              | Space between the track's edge and the tabs (added 2026-12-02)          |
| `--minnow-tabs-radius`          | `--minnow-tab-radius` + `--minnow-tabs-padding` | The track's corners, concentric with the tabs (added 2026-12-02)        |
| `--minnow-tabs-border-width`    | `--minnow-border-width`                         | The track's edge (was the baseline until 2026-12-02)                    |
| `--minnow-tabs-border-color`    | `--minnow-color-border-subtle`                  | The track's edge; `CanvasText` in forced colors                         |
| `--minnow-tab-fg`               | `--minnow-color-text-subtle`                    | Unselected tab text                                                     |
| `--minnow-tab-fg-selected`      | `--minnow-color-text`                           | Selected tab text                                                       |
| `--minnow-tab-bg-hover`         | `--minnow-color-surface-hover`                  | Unselected tab background on hover                                      |
| `--minnow-tab-bg-selected`      | `--minnow-color-surface-key`                    | The selected tab's key (added 2026-12-02)                               |
| `--minnow-tab-shadow-selected`  | `--minnow-shadow-control`                       | The selected tab's key shadow (added 2026-12-02)                        |
| `--minnow-tab-indicator-color`  | `--minnow-color-border`                         | The selected tab's edge, 3:1 on the track; `Highlight` in forced colors |
| `--minnow-tab-indicator-width`  | `--minnow-border-width`                         | Every tab's edge width (transparent unless selected)                    |
| `--minnow-tab-padding-block`    | `--minnow-space-0`                              | Tab block padding                                                       |
| `--minnow-tab-padding-inline`   | `--minnow-space-3`                              | Tab inline padding                                                      |
| `--minnow-tab-radius`           | `--minnow-radius-control`                       | Tab corners (all four)                                                  |
| `--minnow-tab-fg-disabled`      | `--minnow-color-disabled-fg`                    | Disabled tab text                                                       |
| `--minnow-tab-min-size`         | `--minnow-target-size-min`                      | 24×24 CSS px minimum target                                             |
| `--minnow-tab-focus-ring-color` | `--minnow-focus-ring-color`                     | Focus outline color                                                     |
| `--minnow-tab-panel-padding`    | `--minnow-space-4`                              | Panel padding                                                           |

- **Selected state:** shown by a raised key with a 3:1 edge and stronger text, not color alone;
  in forced colors, the edge is 2px `Highlight` (until 2026-12-02 an indicator bar; see the
  Stage 6 amendment).
- **Motion:** colors ease over the short motion token (0s under reduced motion). The indicator
  doesn't slide.
- **RTL:** logical properties; the tab order follows reading direction.

### Form behavior

- Form-associated: **no**. Fields inside panels belong to the page's form, including fields in
  hidden panels, which are still submitted. The docs note it.

## Stage 3 results (2026-11-29)

- **`tabs.ts`:**
  - `MinnowTabs` with `activation` (`'automatic'`, reflects), `orientation` (`'horizontal'`,
    reflects), `label`, `labelledby`, and a read-only `selectedIndex` (-1 until Stage 4 selects
    a default).
  - JSDoc for its slots (`tab`, default) and parts (`base`, `tablist`, `panels`).
  - It imports both sub-elements, so one import registers all three.
- **`tab.ts`:** `MinnowTab` with `selected` and `disabled` (both reflect) and `label`; JSDoc for
  its default, `start`, and `end` slots and `base` part.
- **`tab-panel.ts`:** `MinnowTabPanel`, with no properties.
- **`tabs.styles.ts`:** each host's `display` and `[hidden]` only. Renders are empty; roles,
  links, and the roving controller arrive in Stage 4.
- **Package:** the `minnow/tabs` export; the three classes and the `MinnowTabsActivation` and
  `MinnowTabsOrientation` types are exported from `src/index.ts`. The manifest lists exactly the
  approved attributes, slots, parts, and public fields for each element.
- **Smoke tests (2):** registration of all three, the approved defaults, attribute parsing and
  reflection, `selectedIndex`, and no `role` / `aria-*` attributes on any host. They pass in
  Chromium, Firefox, and WebKit; the full suite is 620 in each engine. Typecheck, build, and lint
  pass for the new files.

## Stage 4 results (2026-11-29)

**Measured first (the two "verify" risks):**

- **Element reflection on `ElementInternals`:** `ariaControlsElements`, `ariaLabelledByElements`,
  and `ariaSelected` exist on `ElementInternals.prototype` in Chromium, Firefox, and WebKit, and an
  element array set on a host's internals reads back (a temporary probe test, since deleted).
- **A shadow `role="tablist"` around slotted tab hosts:** Chromium's tree follows the flat tree,
  so the tabs are the tablist's children (CDP below). Firefox and WebKit trees are Stage 9 checks.

**Chromium's accessibility tree, via CDP** (Playwright's Chromium on the docs dev server;
generic, ignored, and text nodes omitted):

```text
main
  heading "Product details"
  tablist "Product details" orientation=horizontal labelledby=Product details
    tab "Overview" focusable=true selected=true controls=(its panel)
    tab "Reviews" disabled=true focusable=true selected=false
    tab "Shipping" focusable=true selected=false        (icon only; named by label)
  tabpanel "Overview" focusable=true labelledby=Overview
    paragraph
  tablist "Settings" orientation=vertical
    tab "General" focusable=true selected=false
    tab "Privacy" focusable=true selected=true controls=(its panel)
  tabpanel "Privacy" focusable=true labelledby=Privacy
```

Tab stops: `0,-1,-1` and `-1,0` (one per tablist). The unselected tabs' `controls` relation is
not exposed because their panels are `display: none`, which is expected.

**Built:**

- **`src/internal/roving-tabindex.ts`** (new, for Menu Button too):
  - `nextRovingIndex()`: arrows by orientation and reading direction, Home / End, and wrapping;
    -1 for keys it doesn't handle.
  - `setRovingStop()`: exactly one `tabindex="0"`.
  - `deepActiveElement()`.
  - 6 unit tests.
- **`minnow-tab`:**
  - Role `tab` through `ElementInternals`, set in a module function.
  - `aria-selected`, `aria-disabled`, and `aria-label` (from `label`) on its internals, plus the
    `:state(selected)` and `:state(disabled)` custom states.
  - Renders `<span part="base">` with the `start`, default, and `end` slots.
- **`minnow-tab-panel`:**
  - Role `tabpanel`.
  - While shown: `:state(selected)` and Minnow-managed `tabindex="0"`. Hidden:
    `display: none`, and no `tabindex`.
- **`minnow-tabs`:**
  - A shadow `<div part="tablist" role="tablist">` named by `aria-label` (`label`) or
    `ariaLabelledByElements` (`labelledby`, resolved in the host's tree), with
    `aria-orientation` only when vertical.
  - Pairing by order (decision C), with `ariaControlsElements` on tabs and
    `ariaLabelledByElements` on panels.
  - Exactly one selected tab (decision B): the one just selected in code or markup; else the
    first marked; else, after the selected tab is removed, the following enabled tab, then the
    preceding one; else the first enabled tab.
  - The roving Tab stop; selection events from a click (keyboard in Stage 5); a
    `MutationObserver` for added, removed, and reordered children and for tabs' `selected` and
    `disabled`; once-per-page warnings for a missing tablist name and a tab/panel count mismatch.
- **Package-internal links:** `linkPanel`, `linkTab`, `showPanel`, and `applyTabState` are
  symbol-keyed methods, so each element's internals stay private and the manifest lists only the
  approved API. `applyTabState` sets a tab's states right away, so `minnow-select` listeners see
  them (Lit's `performUpdate()` is protected).
- **Behavior beyond the approved API (for the reviewer):** a `<minnow-tab>` left out of the `tab`
  slot is given `slot="tab"`. Otherwise it would render among the panels and outside the
  tablist.

**Tests (23 new, 25 in the file, plus 6 for the controller):**

- **Semantics:** the tablist and its `label` / `labelledby` name; `aria-orientation`; every
  tab's and panel's role, selected and disabled states, `label` name, and links (asserted directly,
  because of axe's blind spot for host roles); only the selected panel shown, and in the Tab
  order; one Tab stop; nothing on any host.
- **Selection:** the default and multiple-marked rules; code selection silent; a click firing
  `minnow-before-select` then `minnow-select` after rendering; cancelling; a disabled tab;
  clicking the selected tab; automatic `slot="tab"`; removed selected tabs, and focus following a
  removed focused tab; re-pairing after a reorder; both warnings, once each.
- **axe:** horizontal and vertical, disabled and icon-only tabs, and a labelling heading.

All pass in Chromium, Firefox, and WebKit; the full suite is 645 in each engine.

## Stage 5 results (2026-11-29)

No new component code: Stage 4's keyboard handling and roving controller cover every row. Stage
5 adds 8 tests (33 in the file) with real key events (`sendKeys`). They pass in Chromium,
Firefox, and WebKit, twice in a row; the full suite is 657 in each engine.

| Keyboard row / focus rule            | Test                                                                                                                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Right / Left (automatic)             | Move focus and select, wrapping both ways; `minnow-before-select` then `minnow-select`; the Tab stop follows                                                                                       |
| RTL                                  | Left moves to the next tab, Right to the previous (decision F)                                                                                                                                     |
| Up / Down                            | Horizontal: not handled, default not prevented (the page scrolls). Vertical: Down / Up move and wrap; Left / Right ignored                                                                         |
| Home / End                           | First / last tab                                                                                                                                                                                   |
| Manual activation                    | Arrows move focus only, with no events; Enter selects                                                                                                                                              |
| Space                                | Selects; its default (scrolling) is cancelled. The test asserts `defaultPrevented`, because showing another panel changes the layout and Chromium's scroll anchoring then moves the page by itself |
| Disabled tab                         | Arrows reach it without selecting; Enter does nothing; the next arrow selects past it                                                                                                              |
| Cancelled `minnow-before-select`     | Focus still moves; the selection stays                                                                                                                                                             |
| Tab / Shift+Tab                      | In at the selected tab, then the panel (`tabindex="0"`), then its content, and the reverse                                                                                                         |
| Manual mode, leaving and coming back | After arrowing to an unselected tab and leaving, Tab back in lands on the selected tab; one Tab stop                                                                                               |
| Code selection / `focus()`           | Selecting in code never moves focus; `host.focus()` focuses the tab                                                                                                                                |

What the Tab comparison saw:

- **Chromium and Firefox:** selected tab, panel, the panel's link, and back in reverse.
- **WebKit:** selected tab and panel, which Minnow keeps in the Tab order through `tabindex`
  (section 5, host-role controls), then not the link, which Safari's defaults skip, as for a
  native link. The test compares the link with a native link in the same engine.

## Stage 6 results (2026-11-29)

**Styles** (`tabs.styles.ts`): every value is a token with its semantic fallback. Logical
properties only; no raw px, hex, or percentage values.

- **Selected state:** a bar (`--minnow-tab-indicator-width`, the 3px `--minnow-indicator-width`)
  plus the text changing from `--minnow-color-text-subtle` to `--minnow-color-text`. Never color
  alone, and no weight change, so a tab's width doesn't jump when selected (tested).
- **The bar is a border, not a `box-shadow`.** Forced colors removes shadows (CLAUDE.md section
  5, Forced colors row), and borders follow logical sides.
- **Horizontal:** the tablist has a `--minnow-tabs-border-*` baseline. Each tab's bar sits on its
  block-end edge, overlapping the baseline (a negative margin of the baseline's width). The top
  corners are rounded.
- **Vertical:** the tablist is a column beside the panels, with the baseline on its inline-end
  edge. The bars face the panels, and the inline-start corners are rounded.
- **Switching sides:** `minnow-tabs` switches between these through private custom properties
  on its slotted tabs (`--_minnow-tab-indicator-block`, `--_minnow-tab-indicator-inline`, and
  `--_minnow-tab-radius-*`; Select's `--_minnow-` convention).
- **Panels:** `--minnow-tab-panel-padding`, and a `:focus-visible` ring drawn inside (they are
  in the Tab order).

| State         | Light (Ink)                                        | Dark (Ink)                      | How it differs                                |
| ------------- | -------------------------------------------------- | ------------------------------- | --------------------------------------------- |
| Unselected    | `#525252` on `#ffffff`, 7.81:1                     | `#b4b4b4` on `#121212`, 9.04:1  | n/a                                           |
| Selected      | `#121212`, 18.73:1, and the bar                    | `#f6f6f6`, 17.33:1, and the bar | Bar and text color; width unchanged           |
| Hover         | `--minnow-color-surface-hover` background          | Same token                      | Background (devices that hover; not disabled) |
| Focus-visible | 2px ring, 18.73:1                                  | 17.33:1                         | Outline on tabs; inside the panel's edge      |
| Disabled      | `--minnow-color-disabled-fg`, `not-allowed` cursor | Same token                      | Text color; no hover                          |

### Stage 6 amendment (2026-12-02): segmented look

The default style moved to "Loft" (`docs/decisions.md`, follow-ups), whose tabs are a segmented
control. This replaces the bar and baseline above; token names are unchanged, and the bar and
baseline tokens now style the selected tab's edge and the track's edge.

- **Track:** the tablist is as wide as its tabs (`fit-content`, capped at 100%), with
  `--minnow-tabs-bg` (`--minnow-color-surface-raised`), a `--minnow-tabs-border-*` edge, and
  `--minnow-tabs-padding`. Its radius is the tabs' radius plus the padding, so the corners are
  concentric.
- **Selected tab:** a raised key: `--minnow-color-surface-key`, the key shadow
  (`--minnow-shadow-control`), and an edge in `--minnow-color-border`, which meets 3:1 against the
  track (light 3.14:1 on `#f3f4f4`; dark 3.74:1 on `#1d2120`, amended 2026-12-05 for the Loft border), so selection isn't color alone.
  Text still changes from `--minnow-color-text-subtle` to `--minnow-color-text`.
- **No shift:** every tab has the same edge width, transparent unless selected, and weight doesn't
  change, so selecting a tab moves nothing (tested).
- **Hover:** unselected tabs only; the selected key keeps its background.
- **Vertical:** the same track as a column; no side-specific rules, so the private
  `--_minnow-tab-indicator-*` and `--_minnow-tab-radius-*` properties are gone.
- **Forced colors:** the shadow is removed directly (CLAUDE.md section 5, Forced colors row);
  every tab's edge becomes 2px (`--minnow-border-width-strong`) and the selected one
  `Highlight`. Stage 9 should re-check this on a real Windows Contrast theme.
- **Height:** the track's minimum block size is `--minnow-size-control-min` (40px, the height of
  a button or text field) and the tabs stretch to fill it, so tab block padding drops to
  `--minnow-space-0`.

**Checked:**

- **Forced colors:** the baseline becomes `CanvasText`, the bar `Highlight`, and disabled text
  `GrayText`, all as token values. Tested under emulation; a real Contrast theme is Stage 9.
- **RTL:** in the browser pane with Arabic labels, the tabs start from the right. Tested for
  vertical too: the bar and baseline move to the left.
- **Reduced motion:** no transition. The bar never slides. Tested.
- **200% zoom:** in the browser pane (CSS `zoom: 2`), the tabs, bar, and panel scale, and the
  tablist wraps.
- **Browser pane:** horizontal, dark (with a keyboard focus ring), vertical, RTL, and zoomed
  examples all rendered as intended.

**Tests (12 new, 45 in the file):**

- the bar and stronger text, and no width change
- 4.5:1 for both text states in light and dark
- the baseline under a horizontal tablist with the bar over it
- the vertical inline-end bar, mirrored in RTL
- tokens winning
- the 24×24 minimum
- hover on enabled tabs only, and the disabled color and cursor
- focus rings on tabs and panels at 3:1 or more
- `[hidden]`, and reduced motion
- forced colors

All pass in Chromium, Firefox, and WebKit; the full suite is 669 in each engine.

## Stage 7 results (2026-11-29)

Stage 7 adds 10 tests (55 in the file, plus 6 for `roving-tabindex.ts`). The file passes in
Chromium, Firefox, and WebKit on two runs in a row; the full suite is 679 in each engine. No
component code changed.

- **axe and the dark theme:** an axe failure in the dark-theme variant came from the test
  fixture. The wrapper set dark-theme text colors on the white test page. Tabs, like text, paint
  no background, so the fixture now gives the wrapper the dark surface and text color a dark
  page has. Stage 8's docs will say that tabs and panels inherit the page's background and text
  color.
- **Known limit, for the docs:** `labelledby` is resolved when it or the tabs change. An element
  added to the page later, with that ID, isn't picked up until then.

**Role, state, and property table → tests**

| Row             | Tests                                                                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tablist         | Shadow `role="tablist"` around the `tab` slot, holding every tab                                                                                            |
| Tablist name    | `label` → `aria-label`; `labelledby` → element reflection, winning over `label`; a missing ID falls back to `label`; set in code; one warning when nameless |
| Orientation     | `aria-orientation` only when vertical, also when changed in code                                                                                            |
| Tab             | Role `tab`; named by content (asserted directly), or `label` over content; `start` and `end` slots                                                          |
| Selected        | `aria-selected` on every tab; `:state(selected)`; exactly one selected, with every rule (default, multiple marked, code, removal, disabled-but-selected)    |
| Controls        | `ariaControlsElements` to its panel; re-paired after a reorder; extra tabs unlinked; one count warning                                                      |
| Disabled tab    | `aria-disabled`; `:state(disabled)`; focusable but not selectable by click, Enter, or arrows                                                                |
| Roving tabindex | One stop: the selected tab, or the focused tab while in the tablist; back to the selected tab on leaving                                                    |
| Tabpanel        | Role `tabpanel`; `tabindex="0"` while shown; named by its tab; hidden panels not rendered                                                                   |
| Host semantics  | No `role` / `aria-*` on any host                                                                                                                            |

**Keyboard table → tests:** every row; see Stage 5.

**API → tests**

| Item                         | Tests                                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `activation`                 | Default; attribute; reflects; changed in code takes effect                                                  |
| `orientation`                | Default; attribute; reflects; changed in code changes the keys and `aria-orientation`                       |
| `label`, `labelledby`        | Above                                                                                                       |
| `selectedIndex`              | Default 0, after code, after a click, -1 with no tabs                                                       |
| `selected`, `disabled` (tab) | Attribute; reflects; code selection silent; disabling the selected tab                                      |
| `minnow-before-select`       | Detail `{ tab, index }`; bubbles; composed; cancelable; cancelling keeps the tab (click and arrows)         |
| `minnow-select`              | After rendering; not cancelable; not for code, for the selected tab, or for a disabled tab                  |
| Slots and parts              | `tab` and default slots; automatic `slot="tab"`; tab `start` / `end`; parts styled through tokens (Stage 6) |
| Nested tabs                  | Each coordinates and handles keys for its own tabs only                                                     |
| Lifecycle                    | Removed and added again; tabs and panels added, removed, reordered                                          |
| Forms                        | Fields in hidden panels are still in the form's data                                                        |

**axe, every state and variant:** horizontal, vertical, disabled and icon-only tabs, a labelling
heading, the dark theme, right to left, manual activation, and nested tabs.

## Stage 8 results (2026-11-29)

- **`tabs.docs.md`:**
  - Usage, and "Tabs or Accordion?".
  - Nine runnable examples: tabs, named by a heading (with a preselected tab), manual
    activation, vertical, a disabled tab with its explanation, icons and counts (including an
    icon-only tab), RTL, tokens, and parts.
  - Listening for changes (script).
  - Hand-written API summaries for all three elements, accessibility notes, known limits, and do
    and don't. The notes cover the Stage 7 items: tabs inherit the page's background and text
    color; fields in hidden panels are still submitted; and `labelledby` is read when it or the
    tabs change.
- **Docs generator:** `## API`, `## API: minnow-tab`, and `## API: minnow-tab-panel` are all
  generated from the manifest, using the sub-element support added for Accordion.
- **JSDoc and manifest:** regenerated. Every public property, attribute, event, slot, part, and
  token of the three elements is described. All 33 public items (14 for `minnow-tabs`, 17 for
  `minnow-tab`, 2 for `minnow-tab-panel`) appear on the built page; all 9 examples render live.
  The package-internal symbols (`linkPanel`, `linkTab`, `showPanel`, `applyTabState`) stay out of
  the manifest.
- **Site:**
  - Tabs is in "Show and hide" after Accordion, with its facts panel, Contract section (keys and
    semantics in `components.mjs`), and a drawing (a selected tab over a panel).
  - It is removed from Planned, and the home page says "Ten built, three planned".
  - `.changeset/tabs.md` (minor).
- **Checked in the browser pane** (after restarting the dev server, which only reads
  `components.mjs` at startup):
  - The sidebar shows Tabs, and Planned shows 3.
  - Clicking "Reviews" in the first example selects it.
  - axe reports nothing from Tabs, only Starlight's two known items.
  - The disabled example's note first rendered beside the tabs, because the example frame lays
    out its top-level children in a row. It is wrapped in one `div` now, so the note sits under
    the tabs.

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | APG Tabs and both examples linked (fetched 2026-11-29); five deviations with reasons and sources                                                                                                                                                                             |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Shadow `role="tablist"` (section 3.3's composite-widget branch; HTML has no tablist). Tabs and panels have host roles through `ElementInternals`. The only ARIA attributes are the tablist's role, `aria-label`, and `aria-orientation` (vertical only). Nothing on any host |
| Every APG key is implemented and tested                                             | Met         | Arrows (both orientations, RTL), Home / End, Enter / Space, Tab / Shift+Tab, with real key events in three engines (Stage 5). Delete and Shift+F10 are deviations                                                                                                            |
| Focus is visible, never lost, and restored where required                           | Met (fixed) | Rings on tabs and panels (Stage 6); one Tab stop restored on leaving; focus follows a removed focused tab; the docs cover removing the last tab. A focused tab disabled in place keeps focus and its Tab stop, and the arrows still work (test added after the dry run)      |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 3 axe tests: horizontal, vertical, disabled, icon-only, labelled by a heading, dark, RTL, manual, nested                                                                                                                                                                     |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and test page are ready; every result cell is empty                                                                                                                                                                                                        |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | No raw px, hex, or percentage values; the five parts across three elements are documented; forced colors under emulation (real Contrast theme in Stage 9)                                                                                                                    |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Fields in hidden panels stay in the form's data (Stage 7). The plain-HTML test page is run in Stage 9                                                                                                                                                                        |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Regenerating changes nothing; all 33 public items on the page; 9 examples cover default, preselected, manual, vertical, disabled, adornments and icon-only, RTL, themed                                                                                                      |
| No breaking change without a changelog entry                                        | Met         | `.changeset/tabs.md` (minor); nothing existing changed                                                                                                                                                                                                                       |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Added to CLAUDE.md section 5 after the dry run, with approval (decision H): the scroll-anchoring testing note in the All (testing) row, and the element-reflection measurement in the Tabs, Accordion row                                                                    |

**Also open for the review:**

- **For the reviewer to accept:**
  - the automatic `slot="tab"` for a tab placed elsewhere (Stage 4)
  - the `labelledby` timing limit (Stage 7)
- **Flagged risks table:** updated after the dry run. Each row names the stage that built and
  tested it; the two former **verify** rows record the Stage 4 measurements and leave Firefox and
  WebKit to Stage 9.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `tabs-example.html` in the repository root was generated on 2026-11-29 from every example in
   `tabs.docs.md`, in order. Each example has an `<h2>` label under the page's `<h1>`, and a
   "Start here" field at the top gives Tab a fixed starting point. If the docs examples change,
   regenerate it the same way.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/tabs-example.html`.
4. Reload the page before each pairing, so every example starts with its default tab.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Exact wording differs between
screen readers and versions, so record what is actually spoken. A row passes when every item in
"Must convey" is announced and nothing extra or wrong is. Extra or wrong includes:

- a tab read as a button or link
- the tabs not announced as being inside a tablist
- a hidden panel's content being read
- an icon being read
- a panel with no name

Screen readers usually switch to focus mode (or "forms mode") on a tab. If one doesn't, note it
and switch by hand (NVDA: `NVDA+Space`) before using the arrow keys.

### Scenarios (same for every pairing)

| #   | Element (example)                           | Must convey                                                                                                                          |
| --- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | Tab from "Start here" into "Tabs"           | Tablist "Product details"; tab "Overview"; selected; 1 of 3. One Tab press reaches it                                                |
| S2  | Right Arrow                                 | Tab "Specs"; selected; 2 of 3. The shown panel changes (reading on gives "Weight 280 g…")                                            |
| S3  | Right Arrow twice more                      | "Reviews", then wraps to "Overview"; each announced as selected                                                                      |
| S4  | Home, then End                              | "Overview" (1 of 3), then "Reviews" (3 of 3)                                                                                         |
| S5  | Tab out of the tablist                      | The panel: tabpanel named by its tab (for example "Reviews"); then its content. Hidden panels are never reached                      |
| S6  | Shift+Tab back                              | Returns to the selected tab, not the first one                                                                                       |
| S7  | "Named by a heading" example, Tab into it   | Tablist named "Choose a plan" (the visible heading); tab "Yearly", selected, 2 of 2                                                  |
| S8  | "Manual activation", Right Arrow then Enter | After Right: "Weekly", not selected (or no "selected"). After Enter: selected, and the panel changes. Space also selects             |
| S9  | "Vertical", Down Arrow                      | Tablist "Settings", vertical if the screen reader reports orientation; "Privacy", selected. Up returns                               |
| S10 | "Disabled tab", arrow to "Invoice"          | Tab "Invoice"; unavailable / dimmed; not selected. Enter does nothing. The note below the tabs is reachable by reading               |
| S11 | "Icons and counts"                          | First tab named "Inbox (3)" (the count included, the icon not read); second tab named "Starred" (icon-only, named by its label)      |
| S12 | "Right-to-left"                             | Arabic names (in Arabic, if an Arabic voice is installed); Left Arrow moves to the next tab, "المواصفات"                             |
| S13 | Browse mode / virtual cursor through "Tabs" | Reads the tablist and its three tabs with their states, then only the selected panel's content; the other panels' text is never read |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Start each row from the field or tab named.

| #   | Steps                                                                                | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; press `Tab`                                                      |                     |        |
| S2  | Press `Right Arrow`; then `NVDA+Down Arrow` (say all) briefly, or `Tab` to the panel |                     |        |
| S3  | Back on the tabs, press `Right Arrow` twice                                          |                     |        |
| S4  | Press `Home`, then `End`                                                             |                     |        |
| S5  | Press `Tab`, then `Tab` again                                                        |                     |        |
| S6  | Press `Shift+Tab` until back on the tabs                                             |                     |        |
| S7  | `Tab` into "Named by a heading"                                                      |                     |        |
| S8  | `Tab` into "Manual activation"; `Right Arrow`; `Enter`; `Right Arrow`; `Space`       |                     |        |
| S9  | `Tab` into "Vertical"; `Down Arrow`; `Up Arrow`                                      |                     |        |
| S10 | `Tab` into "Disabled tab"; `Right Arrow` twice; `Enter`                              |                     |        |
| S11 | `Tab` into "Icons and counts"; `Right Arrow`                                         |                     |        |
| S12 | `Tab` into "Right-to-left"; `Left Arrow`                                             |                     |        |
| S13 | `NVDA+Space` to browse mode; arrow down through "Tabs" from its `h2`                 |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage" for the `Tab` steps.
`VO` = `Control+Option`. When focus is on a tab, the plain arrow keys move between tabs (Quick
Nav off); if they don't, turn Quick Nav off with `Left Arrow + Right Arrow`.

| #   | Steps                                                                           | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; press `Tab`                                                 |                     |        |
| S2  | Press `Right Arrow`; `VO+Right Arrow` into the panel                            |                     |        |
| S3  | Back on the tabs, `Right Arrow` twice                                           |                     |        |
| S4  | `Home`, then `End` (`Fn+Left` / `Fn+Right` on laptop keyboards)                 |                     |        |
| S5  | `Tab`, then `Tab` again                                                         |                     |        |
| S6  | `Shift+Tab` until back on the tabs                                              |                     |        |
| S7  | `Tab` into "Named by a heading"                                                 |                     |        |
| S8  | `Tab` into "Manual activation"; `Right Arrow`; `Return`; `Right Arrow`; `Space` |                     |        |
| S9  | `Tab` into "Vertical"; `Down Arrow`; `Up Arrow`                                 |                     |        |
| S10 | `Tab` into "Disabled tab"; `Right Arrow` twice; `Return`                        |                     |        |
| S11 | `Tab` into "Icons and counts"; `Right Arrow`                                    |                     |        |
| S12 | `Tab` into "Right-to-left"; `Left Arrow`                                        |                     |        |
| S13 | `VO+Right Arrow` through "Tabs" from its `h2`                                   |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right to move; double-tap to select a
tab. There are no arrow keys, so S3, S4, S6, S8's arrows, and S12's arrows become swipes and
double-taps.

| #   | Steps                                                          | Actual announcement | Result |
| --- | -------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe right from the "Tabs" heading to the first tab           |                     |        |
| S2  | Swipe right to "Specs"; double-tap; swipe right into the panel |                     |        |
| S3  | Double-tap "Reviews"                                           |                     |        |
| S4  | n/a on touch (record "n/a")                                    |                     |        |
| S5  | Swipe right past the tabs                                      |                     |        |
| S6  | n/a on touch (record "n/a")                                    |                     |        |
| S7  | Swipe to "Named by a heading"'s tabs                           |                     |        |
| S8  | Swipe to "Weekly" in "Manual activation"; double-tap           |                     |        |
| S9  | Swipe through "Vertical"'s tabs; double-tap "Privacy"          |                     |        |
| S10 | Swipe to "Invoice"; double-tap                                 |                     |        |
| S11 | Swipe through "Icons and counts"' tabs                         |                     |        |
| S12 | Swipe through "Right-to-left"'s tabs                           |                     |        |
| S13 | Swipe right through "Tabs" from its heading                    |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                | How to check                                                                                                                                                                                                   | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states | Every example renders: a baseline under the tabs, a bar under the selected tab with darker text, lighter unselected tabs; the vertical example has the bar on the tab's panel side; disabled tabs read lighter |        |      |         |                |              |
| Keyboard             | Arrows move (and select, except in Manual activation), wrapping at the ends; Home / End; Enter and Space select in manual mode; Space doesn't scroll; Up / Down scroll the page in a horizontal set            |        |      |         |                |              |
| Tab order            | One Tab stop per tablist, at the selected tab; then the panel; then its links. Safari skips links unless its Tab setting is on                                                                                 |        |      |         |                |              |
| Focus visible        | Keyboard focus shows a ring on the tab and, after Tab, on the panel. Mouse clicks don't leave a ring on the tab                                                                                                |        |      |         |                |              |
| Selection            | Clicking a tab selects it and shows its panel; clicking a disabled tab does nothing; the selected tab doesn't change width                                                                                     |        |      |         |                |              |
| Target size          | Each tab, including the icon-only "Starred", is at least 24×24 CSS px (DevTools box model)                                                                                                                     |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. The baseline is visible; the selected tab's bar uses the highlight color; disabled text is gray. Others: record "n/a"                             |        |      |         |                |              |
| RTL                  | The Arabic example: tabs start on the right; Left Arrow moves to the next tab                                                                                                                                  |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px: tabs wrap onto more lines, nothing is clipped, and the page doesn't scroll sideways; the vertical example stays usable                           |        |      |         |                |              |
| Reduced motion       | Turn on the OS "reduce motion" setting: tab colors change instantly (they ease over 120ms otherwise); the bar never slides                                                                                     |        |      |         |                |              |
| Touch                | Tapping a tab selects it and doesn't leave a hover color behind                                                                                                                                                |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Found later (2026-11-29, slotchange audit)

Markup inserted in one go (`innerHTML`, a framework's template) connects `<minnow-tabs>` before
its children are upgraded, so the `sync()` in `connectedCallback` found no tabs (they weren't
`MinnowTab` instances yet) and `selectedIndex` read right after the insertion was -1 until
`slotchange`. The first paint was already right. Fixed: `connectedCallback` calls
`customElements.upgrade(this)` before syncing. Test: "minnow-tabs inserted and painted"
(synchronous `selectedIndex`, the tab stop, and the shown panel in the first frame).

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Activation.**
  - **Recommended:** an `activation` attribute, default `automatic`. The APG recommends automatic
    when panels show without latency, and Minnow's panels are always in the page.
  - `manual` is there for panels that load or render slowly.
  - Alternative: manual by default.
- **B. Selection API and events.**
  - **Recommended:**
    - `selected` on `<minnow-tab>` (reflects; markup-friendly: `<minnow-tab selected>`) as the
      source of truth, plus a read-only `selectedIndex` on `<minnow-tabs>`.
    - Events, for user actions only: cancelable `minnow-before-select`, then `minnow-select`
      after rendering, mirroring the open contract.
    - With no tab marked `selected`, the first enabled tab is selected.
  - Alternative: a writable `selected-index` / `value` on `<minnow-tabs>` as the only selection
    API.
- **C. Pairing tabs with panels.**
  - **Recommended:** by order, the nth tab with the nth panel. Re-pairing happens when tabs or
    panels are added, removed, or reordered. Extra tabs or panels without a partner are left
    unlinked, with a console warning, once per page.
  - Alternative: explicit pairing, such as `<minnow-tab panel="shipping">` with
    `<minnow-tab-panel name="shipping">`, which survives reordering but adds a name to keep in
    sync.
- **D. Naming the tablist.**
  - **Recommended:** `label` (an `aria-label` string), or `labelledby` (the ID of a visible
    element in the same tree, linked by element reflection). A console warning, once per page,
    when neither is set.
  - Alternative: `label` only.
- **E. Disabled tabs.**
  - **Recommended:** `disabled` on `<minnow-tab>`. The tab stays focusable with the arrows (so
    people discover it), but can't be selected, and is shown as disabled with `aria-disabled`.
    Automatic activation skips selecting it.
  - Alternative: disabled tabs are skipped by the arrows.
- **F. RTL arrows.**
  - **Recommended:** follow reading direction, so in RTL Left moves to the next tab.
  - Alternative: Right always moves to the next tab, as in the APG's LTR text.
- **G. Hidden panels and find-in-page.**
  - **Recommended:** unselected panels are `display: none`, so find-in-page can't see them. The
    alternative would expose empty tabpanels in Chromium's tree (measured for Accordion's
    regions).
  - Alternative: `hidden="until-found"`, where a match selects its tab, with the empty-panel
    exposure to solve first.
- **H. Order and CLAUDE.md.**
  - **Recommended:** keep Tabs at backlog row 8.
  - The section 2 naming already lists `minnow-tab` and `minnow-tab-panel`, so no change.
  - Add a section 5 row only for what Stage 4 measures (for example, support for element
    reflection on `ElementInternals` per engine).
  - Show CLAUDE.md edits as a diff first.
- **I. Click veto, keys, and unknown values (2026-12-05, API audit; bug fixes, no new API).**
  - A tab click selects through `actAfterClick()` (`src/internal/activation.ts`), as Button
    acts: `preventDefault()` on the click, by a listener on the tab or the document, cancels the
    selection, and tab `click` listeners read `selected` before it changes. A click stopped on
    the tab never reaches the tabs' listener, so it selects nothing (unlike Button, whose action
    belongs to the clicked element); documented in Known limits.
  - `keydown`: a key whose default was already prevented is left alone, and so are keys with
    Shift as well as Alt, Control, or Meta (CLAUDE.md section 5, Toolbar row).
  - `orientation` and `activation` go through `variantConverter()` (`TABS_ORIENTATIONS`,
    `TABS_ACTIVATIONS`, exported): an unknown attribute value reads as the default and warns once
    per page. Measured before: `orientation="Vertical"` gave vertical keys on a horizontal row
    with no `aria-orientation`. A value set in code still bypasses the converter, so the keys
    treat anything but `vertical` as horizontal, as the styles and `aria-orientation` do.
