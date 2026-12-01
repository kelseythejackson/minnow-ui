# `minnow-window-splitter` specification

**Status:** Stage 8 done 2026-11-30 (docs page, site entry, changeset; examples checked in the docs site); Stage 9 plan and test page (`window-splitter-example.html`) written 2026-11-30, manual results pending; Stage 10 dry run 2026-11-30 (one item open: Stage 9); section 5 updated 2026-11-30
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–L, each the
recommended option). Requested the same day ("build the window splitter"); backlog row 23, after
Spinbutton (22). It puts Slider's range model (`src/internal/range.ts`) on a focusable separator.

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit: a custom element with `ElementInternals` role `separator`, orientation, value, minimum,
maximum, value text, `ariaLabelledByElements` (a heading in the pane), and `ariaControlsElements`
(the pane), and a plain `<div role="separator" tabindex="0">` with the same as ARIA attributes.
Script: the session scratchpad (`sep-probe.mjs`).

## APG pattern link

- Pattern: [Window Splitter](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/) (read
  2026-11-30 in the browser; the fetch proxy blocks w3.org). The pattern says the task force "will
  not complete its review until a functional example ... is complete" (APG issue 129), and there
  is **no APG example** (issue 130): Minnow follows the pattern text alone.
- What it is: "a moveable separator between two sections, or panes, of a window that enables users
  to change the relative size of the panes". **Variable** (any position in a range) or **fixed**
  (toggles between two positions; no arrow keys).
- The value is the size of the **primary pane** (the one it names; "primary" says nothing about
  importance): at the minimum the primary pane is smallest; typically 0 to 100. Its name "matches
  the name of the primary pane" (a table of contents splitter is named "Table of Contents").
- Roles, states, properties: a focusable `separator` with `aria-valuenow`, `aria-valuemin`
  (typically 0), `aria-valuemax` (typically 100); named by `aria-labelledby` the primary pane's
  visible label, else `aria-label`; `aria-controls` the primary pane. (ARIA 1.1 makes a focusable
  separator a widget; its default `aria-orientation` is horizontal, so a splitter between side-by-
  side panes sets `vertical`.)
- Native element: **none**. `<hr>` is a static separator (Chromium: `separator`, no value,
  horizontal; **measured**).
- What a host-role separator does (**measured**): `ElementInternals` has `role`,
  `ariaValueNow`, `ariaOrientation`, `ariaControlsElements`, and `ariaLabelledByElements` in all
  three engines; with `tabindex="0"` the host takes focus. Chromium's tree (CDP):
  `separator "Table of contents"` (named from the heading by element reflection), value 30, min 0,
  max 100, `orientation="vertical"`, focusable. CDP shows no `aria-controls` target for the
  reflected element (it does for an ID reference) and no `aria-valuetext` (CLAUDE.md section 5,
  testing row): **verify** in Stage 9.
- No key or pointer behavior comes with the role: everything is script.

## Deviations (settled in Stage 2)

| Deviation                                                     | Reason                                                                                                                                               | Source / evidence           |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| No APG example to follow                                      | None exists; Minnow's behavior comes from the pattern text, with each choice recorded here                                                           | APG issues 129, 130         |
| A pointer alternative to dragging                             | WCAG 2.2 SC 2.5.7 (Dragging Movements, AA) needs a single-pointer way to do what dragging does; the pattern only lists keys                          | WCAG 2.5.7; Stage 2 decides |
| No Page Up / Page Down                                        | Not in the pattern; Home and End cover the ends, and `step` sets the arrow amount                                                                    | Decision F                  |
| The reported minimum is always 0                              | Enter can always collapse the primary pane, and APG's minimum is "where the primary pane has its minimum size"; `min` still bounds dragging and keys | Decision E; Stage 4         |
| A scrolling pane with nothing focusable becomes a Tab stop    | So its content can be scrolled from the keyboard (axe: scrollable-region-focusable); not part of the pattern                                         | Stage 8                     |
| No F6                                                         | Browsers use F6 for the address bar                                                                                                                  | Decision H                  |
| The focus ring sits inside the hit area, with no offset token | A pane's edge would clip a ring outside the 24px area                                                                                                | Stage 6                     |

## Roles, states, and properties

| Item        | Value(s)                                       | Set on (Stage 2) | Driven by                                  | APG requirement                  |
| ----------- | ---------------------------------------------- | ---------------- | ------------------------------------------ | -------------------------------- |
| Role        | `separator` (focusable, so a widget)           | the splitter     | constant                                   | "role separator"                 |
| Value       | the primary pane's size                        | the splitter     | a value property (range model)             | `aria-valuenow`                  |
| Minimum     | the smallest primary pane (often 0, collapsed) | the splitter     | `min`                                      | `aria-valuemin`                  |
| Maximum     | the largest primary pane                       | the splitter     | `max`                                      | `aria-valuemax`                  |
| Value text  | words ("30%", "250 pixels", "Collapsed")       | the splitter     | a formatter, as Slider (Stage 2)           | not in APG; ARIA allows it       |
| Orientation | `vertical` (panes side by side) / `horizontal` | the splitter     | an orientation property                    | implied by the keys              |
| Name        | the primary pane's name                        | the splitter     | labelled by the pane's heading, or a label | `aria-labelledby` / `aria-label` |
| Controls    | the primary pane                               | the splitter     | element reflection                         | `aria-controls`                  |
| Disabled    | not adjustable                                 | the splitter     | `disabled` (Stage 2)                       | not in APG                       |

## Keyboard

All on the focused splitter.

| Key             | Action                                                                   | Provided natively? | Test    |
| --------------- | ------------------------------------------------------------------------ | ------------------ | ------- |
| Left Arrow      | Vertical splitter: moves it left                                         | No                 | Stage 5 |
| Right Arrow     | Vertical splitter: moves it right                                        | No                 | Stage 5 |
| Up Arrow        | Horizontal splitter: moves it up                                         | No                 | Stage 5 |
| Down Arrow      | Horizontal splitter: moves it down                                       | No                 | Stage 5 |
| Enter           | Collapses the primary pane; if collapsed, restores the previous position | No                 | Stage 5 |
| Home (optional) | The primary pane's smallest size (may collapse it)                       | No                 | Stage 5 |
| End (optional)  | The primary pane's largest size (may collapse the secondary pane)        | No                 | Stage 5 |
| F6 (optional)   | Cycles through the panes                                                 | No                 | Stage 2 |

The arrows move the splitter on screen, so whether a key grows or shrinks the primary pane depends
on which side it is on: with the primary pane at the left (or top), Right (Down) grows it; at the
right, Left grows it. In right-to-left, a primary pane at the inline start is on the right.
A fixed splitter has no arrow keys.

## Focus rules

- The splitter is one Tab stop between the panes' contents (in DOM order).
- Focus stays on the splitter while keys or the pointer move it; collapsing a pane that holds
  focus moves focus to the splitter (CLAUDE.md 3.5: focus never lost).
- Indicator: a `:focus-visible` ring around the splitter's hit area, 3:1.
- F6, if adopted (Stage 2), moves focus between the panes, not into them on a fixed order:
  **verify** what F6 does in browsers already (Firefox and Chrome use F6 to move to the address
  bar).

## Flagged risks

| Source (section 5 row or "new")       | Difficulty                                                                                                                                                                       | Mitigation                                                                                                                                                                                                               | Status                    |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| new: the component's shape            | A splitter sizes panes, so it either contains them (a split view, which edges toward a layout primitive, a CLAUDE.md non-goal) or sits between an author's panes and resizes one | Stage 2: (A) `<minnow-window-splitter>` holding two pane slots with its own separator; (B) a standalone separator element between the author's panes, controlling one by ID. Each changes placement, layout, and the API | Decided (B)               |
| new: no APG example                   | Untested ground; screen reader support for a focusable separator varies (**verify**)                                                                                             | Follow the pattern text; record each choice; Stage 9 records what each screen reader says (role, name, value)                                                                                                            | Verify                    |
| new: dragging (WCAG 2.5.7)            | Dragging is the main pointer interaction; a single-pointer alternative is required                                                                                               | Stage 2: e.g. clicking (not dragging) the splitter toggles collapse, or collapse buttons; keys are not enough for 2.5.7                                                                                                  | Done (J)                  |
| new: target size (WCAG 2.5.8)         | A splitter is drawn thin (1–4px)                                                                                                                                                 | A hit area of at least 24px across, with the thin line drawn inside it                                                                                                                                                   | Done                      |
| new: value units                      | Percent (APG's typical 0–100) is resolution-independent; pixels are what people set                                                                                              | Stage 2: percent of the container, with pane minimums in CSS units (`min-size`) converted at layout time                                                                                                                 | Decided (D)               |
| new: arrow direction vs value         | Arrows move the splitter on screen; the value is the primary pane's size; RTL flips the sides                                                                                    | Compute the direction from the primary pane's side and the writing direction; test all four combinations                                                                                                                 | Done                      |
| new: collapse and restore             | Enter needs the previous position; collapsing hides content that may hold focus                                                                                                  | Remember the last non-collapsed value; move focus to the splitter when it was inside the collapsed pane                                                                                                                  | Done                      |
| new: pointer dragging                 | Capturing the pointer, text selection during a drag, touch scrolling, iframes in a pane swallowing the pointer                                                                   | Pointer capture on the splitter; `touch-action: none` on it; `user-select: none` only while dragging; **verify** iframes                                                                                                 | Done (iframes: Stage 9)   |
| new: resizing feedback                | People need to know the new size while dragging; screen readers get `aria-valuenow`                                                                                              | Value text (formatter); events fire as it moves (Stage 2: `input` / `change`, or `minnow-resize`)                                                                                                                        | Done (G, I)               |
| Switch, host-role controls (WebKit)   | Safari's defaults and a host `tabindex`: WebKit focuses a `tabindex` host on click and keeps it in the Tab order, unlike native controls                                         | If the splitter is a host role (option B), same treatment as Switch: keep it focusable everywhere (WCAG 2.1.1) and document                                                                                              | n/a (shadow separator, B) |
| All (IDREFs) / description controller | `aria-controls` and `aria-labelledby` reach the panes                                                                                                                            | Element reflection (`ariaControlsElements`, `ariaLabelledByElements`), **measured** to name the separator in Chromium; the panes are in the splitter's tree or an ancestor tree                                          | Done                      |
| All (testing)                         | CDP shows neither `aria-valuetext` nor a reflected `aria-controls` target                                                                                                        | Assert the internals in tests; Stage 9 confirms                                                                                                                                                                          | Done (Stage 9 confirms)   |
| Forced colors (Card row)              | A drawn line must stay visible                                                                                                                                                   | System colors (`CanvasText` line, `Highlight` focus); `box-shadow: none` directly                                                                                                                                        | Done                      |
| Slider (range model)                  | Value, bounds, step, page step                                                                                                                                                   | `src/internal/range.ts` (`sanitize`, `rangeKeyDelta`, `defaultPageStep`)                                                                                                                                                 | Done                      |

## Semantics placement decision (option A chosen, decision B)

- No native element: the separator role and its states go through `ElementInternals` (CLAUDE.md
  3.3), **measured** to work in all three engines.
- Option A (a container with pane slots): the separator is a shadow element; it can't carry
  `ElementInternals` (only a host can), so its role and states would be ARIA attributes on a shadow
  `<div role="separator">`, with `ariaControlsElements` / `ariaLabelledByElements` pointing out to
  the slotted primary pane (allowed: a reference to an ancestor tree). This is CLAUDE.md 3.3's
  "composite widget" branch.
- Option B (a standalone splitter between the author's panes): the host is the separator, with its
  role and states on the host's `ElementInternals` (as Switch), and `ariaControlsElements` /
  `ariaLabelledByElements` to the author's pane and heading by ID.
- Either way: nothing on the host as attributes (`role` / `aria-*`).

## API (approved 2026-11-30)

Element `<minnow-window-splitter>`, class `MinnowWindowSplitter` (decision A): a container with
two panes and the splitter between them (decision B). Not form-associated (it has no form value).

```html
<minnow-window-splitter label="Table of contents" value="30">
  <nav slot="primary">…</nav>
  <article slot="secondary">…</article>
</minnow-window-splitter>
```

### Properties and attributes

| Property          | Attribute          | Type                                            | Default      | Reflects | Description                                                                                                                                          |
| ----------------- | ------------------ | ----------------------------------------------- | ------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`           | none               | `number`                                        | the default  | n/a      | The primary pane's size, in percent of the splitter's length (decision D); kept within `min`–`max`, or 0 while collapsed. Setting it fires no events |
| `defaultValue`    | `value`            | `number`                                        | `50`         | Yes      | The starting size                                                                                                                                    |
| `min`, `max`      | same               | `number`                                        | `0`, `100`   | Yes      | The primary pane's smallest and largest size, in percent                                                                                             |
| `step`            | `step`             | `number`                                        | `5`          | Yes      | How far an arrow key moves it, in percent (decision F)                                                                                               |
| `orientation`     | `orientation`      | `'vertical' \| 'horizontal'`                    | `'vertical'` | Yes      | The splitter's line: `vertical` between side-by-side panes, `horizontal` between stacked panes (ARIA's meaning, decision C)                          |
| `primaryPosition` | `primary-position` | `'start' \| 'end'`                              | `'start'`    | Yes      | Which side the primary pane is on: the inline start (left in LTR, right in RTL) or top, or the end (decision C)                                      |
| `collapsed`       | `collapsed`        | `boolean`                                       | `false`      | Yes      | The primary pane is collapsed (hidden and inert); the value is 0 (decision E)                                                                        |
| `fixed`           | `fixed`            | `boolean`                                       | `false`      | Yes      | A fixed splitter: only collapses and restores (Enter, a click); no arrows, Home, End, or dragging (APG)                                              |
| `label`           | `label`            | `string \| undefined`                           | none         | No       | The splitter's name when the primary pane has no heading to point at; an invisible name, like Feed's (CLAUDE.md section 6, Labels)                   |
| `labelledby`      | `labelledby`       | `string \| undefined`                           | none         | No       | The ID of the primary pane's visible heading, in the same tree; wins over `label` (APG: `aria-labelledby` when the pane has a visible label)         |
| `valueFormatter`  | none               | `(value: number, collapsed: boolean) => string` | none         | n/a      | Words for the value, read instead of the number ("30%", "Collapsed") (decision G)                                                                    |
| `disabled`        | `disabled`         | `boolean`                                       | `false`      | Yes      | The splitter can't be focused or moved; the panes keep their sizes                                                                                   |

Methods: `collapse()`, `expand()`, `toggle(force?)` (no events, as the open contract's methods).

Not in this version: F6 to move between panes (decision H), Page Up / Page Down, more than two
panes (nest splitters instead), sizes in pixels, remembering the size across visits (the author
stores `value` from the event).

### Events

| Event           | Detail                                  | Cancelable | Fired when                                                                                                         |
| --------------- | --------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `minnow-resize` | `{ value: number, collapsed: boolean }` | No         | The user moved the splitter (each key, each step of a drag, collapse, restore); `bubbles`, `composed` (decision I) |

None for changes in code.

### Slots

| Slot        | Purpose                                                       |
| ----------- | ------------------------------------------------------------- |
| `primary`   | The primary pane: the one the value sizes and Enter collapses |
| `secondary` | The other pane; it takes the remaining space                  |

### Parts

| Part        | Element  | Description                                              |
| ----------- | -------- | -------------------------------------------------------- |
| `base`      | `<div>`  | The grid: primary pane, splitter, secondary pane         |
| `primary`   | `<div>`  | Around the `primary` slot; scrolls its overflow          |
| `secondary` | `<div>`  | Around the `secondary` slot; scrolls its overflow        |
| `splitter`  | `<div>`  | The focusable separator: a hit area at least 24px across |
| `handle`    | `<span>` | The visible line (and grip) inside the hit area          |

### Tokens

| Component token                                                    | Semantic fallback          | Used for                                |
| ------------------------------------------------------------------ | -------------------------- | --------------------------------------- |
| `--minnow-window-splitter-size`                                    | `--minnow-target-size-min` | The hit area across the splitter (24px) |
| `--minnow-window-splitter-line-width`                              | `--minnow-border-width`    | The visible line                        |
| `--minnow-window-splitter-line-color`                              | `--minnow-color-border`    | The line (3:1 against the panes)        |
| `--minnow-window-splitter-line-color-hover`                        | `--minnow-color-action-bg` | The line while hovered or dragged       |
| `--minnow-window-splitter-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`    | The focus ring around the hit area      |

Forced colors: the line in `CanvasText`, `Highlight` on hover, focus, and drag. Motion: none (the
splitter follows keys and the pointer at once). RTL: logical sides throughout.

### Semantics (decision B)

- A shadow `<div part="splitter" role="separator" tabindex="0">` with `aria-orientation`,
  `aria-valuenow`, `aria-valuemin` (0 when the pane can collapse, else `min`), `aria-valuemax`,
  `aria-valuetext` (formatter), `aria-label` (`label`) or `ariaLabelledByElements` (the
  `labelledby` heading), `ariaControlsElements` (the slotted primary pane: a reference to an
  ancestor tree, allowed), and `aria-disabled` while disabled. This is CLAUDE.md 3.3's composite
  branch: the separator is a part of the widget, not its host.
- The host has no role. The panes keep the author's semantics (a `nav`, an `article`).

## Stage 3 results (2026-11-30)

- **Files:** `window-splitter.ts` (`MinnowWindowSplitter`, registered as
  `minnow-window-splitter`), `window-splitter.styles.ts` (host display and `[hidden]` only),
  `window-splitter.test.ts` (one smoke test). Exported from `src/index.ts` (with the orientation,
  primary position, and `MinnowResizeEventDetail` types) and as `minnow/window-splitter` in
  `package.json`.
- **Class:** every property in the API table, typed, with JSDoc for the manifest (`@attr`,
  `@slot`, `@fires`, `@csspart`; `@cssprop` comes with the tokens in Stage 6). `minnow-resize` is
  declared in `HTMLElementEventMap`. Not form-associated (a plain `LitElement`). The value model:
  `value` is the size set by the user or code, else the default, kept within `min`–`max` by the
  shared `sanitize()` (any step, so dragging lands anywhere), and 0 while collapsed;
  `collapse()`, `expand()`, `toggle(force?)` set `collapsed` without events. Render: an empty
  `<div part="base">`.
- **Checks:** `npm run typecheck` clean; ESLint clean; `npm run build` emits
  `dist/components/window-splitter/`; the smoke test (registers, renders, starts at 50%,
  vertical, primary at the start, not collapsed) passes in Chromium, Firefox, and WebKit.

## Stage 4 results (2026-11-30)

- **Rendered:** `<div part="base">` holding `<div part="primary">` (the `primary` slot),
  `<div part="splitter" role="separator" tabindex="0">` with its `<span part="handle"
aria-hidden="true">`, and `<div part="secondary">`, in reading order: the primary pane first when
  `primary-position` is `start`, last when `end`. The base carries `--_value` for Stage 6's layout.
- **Separator states:** `aria-orientation` from `orientation`; `aria-valuenow` the value (0 while
  collapsed); `aria-valuemin` always 0, since Enter can always collapse the primary pane (decision
  E), while `min` keeps the value from going lower otherwise; `aria-valuemax` `max`;
  `aria-valuetext` from `valueFormatter(value, collapsed)`; `aria-disabled` and no `tabindex`
  while disabled.
- **Name and controls (element reflection, out of the shadow root to the host's tree):**
  `ariaLabelledByElements` to the `labelledby` heading, looked up in the splitter's own tree, else
  `aria-label` from `label` (also when the ID isn't found); `ariaControlsElements` to the slotted
  primary pane, updated when the pane changes.
- **Collapsed:** the primary pane's wrapper is `hidden` and `inert`; `expand()` restores the last
  size.
- **Chromium tree (CDP):** `separator "Table of contents"` (from the pane's heading), value 30, min
  0, max 100, vertical, focusable, controls 1 node; with `label="Files"`, horizontal, primary at the
  end: `separator "Files"`, value 40; a collapsed and disabled splitter is a plain, unfocusable
  separator with no value (ARIA gives values only to a focusable separator). `aria-valuetext`
  isn't reported by CDP (asserted in the DOM).
- **Tests (19, passing in Chromium, Firefox, and WebKit):** the separator and reading order;
  value, minimum, maximum, orientation; the reported minimum of 0; names from `labelledby`, from
  `label`, and the fallback when the ID isn't found; controls, also after the pane changes; value
  text with the collapse; collapse hiding and making the pane inert, and `expand()` / `toggle()`;
  the primary pane at the end; disabled; no `role` or `aria-*` on the host; attribute fallbacks;
  the value kept within `min`–`max`, following the default until set; no events for changes in
  code; axe for four variants.

## Stage 5 results (2026-11-30)

One test per keyboard row, with real key events in Chromium, Firefox, and WebKit:

| Key                     | Tests                                                                                                                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Left / Right (vertical) | Move the splitter on screen: with the primary pane on the left, Right grows it; at the end (right), Left grows it; in right-to-left the start is the right, so Left grows a primary pane at the start; Up / Down do nothing and aren't taken |
| Up / Down (horizontal)  | Down grows a primary pane on top; at the bottom, Up grows it                                                                                                                                                                                 |
| Home / End              | `min` and `max`; keys stop there and fire nothing more                                                                                                                                                                                       |
| Enter                   | Collapses the primary pane (value 0) and restores the last size                                                                                                                                                                              |
| While collapsed         | The growing arrow expands the pane to `min` (or one step); the other does nothing                                                                                                                                                            |
| Fixed splitter          | Only Enter                                                                                                                                                                                                                                   |
| Tab                     | The splitter is one stop between the panes' contents; disabled, it isn't a stop and keys do nothing                                                                                                                                          |

Every change from a key fires `minnow-resize` with `{ value, collapsed }` (decision I); a key that
changes nothing fires nothing.

**Pointer (decision J), with the mouse in all three engines:** dragging moves the splitter with
the pointer (the primary pane is the value's share of the length left by the splitter, so a 100px
drag over 400px of travel is 25%), fires `minnow-resize` as it moves, and focuses the splitter;
a horizontal splitter with the primary pane at the bottom; dragging stops at `min` and `max`; a
click without a drag (3px or less) collapses, and another restores, the single-pointer alternative
WCAG 2.5.7 asks for; a fixed splitter doesn't drag and a press toggles; a disabled one ignores the
pointer; while dragging, the panes' text isn't selectable.

**Focus (CLAUDE.md 3.5):** collapsing, by key, click, or code, moves focus from inside the primary
pane to the splitter (checked before the render hides the pane).

**Layout (pulled forward from Stage 6, needed for the pointer):** a grid of the primary pane, the
splitter, and the secondary pane in named areas (so a hidden primary pane doesn't move the others);
the primary track is `(100% − splitter) × value / 100` of the length; the host fills its
container's block size and each pane scrolls its overflow.

**Found:** Safari's defaults leave links out of the Tab order, so the Tab test uses text fields
around the splitter (CLAUDE.md section 5, Button row).

**Totals:** 40 tests in the file; the full suite passes in Chromium, Firefox, and WebKit.

## Stage 6 results (2026-11-30)

- **Look:** the splitter is a 24px hit area (`--minnow-window-splitter-size`, WCAG 2.5.8) with a
  1px line drawn across its middle (`[part='handle']`, a border so forced colors keep it). The line
  takes the action color on hover (on devices that hover), while dragged, and while focused; the
  focus ring outlines the hit area from the inside, so a pane's edge doesn't clip it. Cursors:
  `col-resize`, `row-resize`, a pointer for a fixed splitter, the default while disabled, where the
  line takes the disabled color. No grip: the line, the cursor, and the focus ring show it.
- **Tokens:** `--minnow-window-splitter-{size,line-width,line-color,line-color-hover,fg-disabled,
focus-ring-color,focus-ring-width}`, each with a semantic fallback, documented with `@cssprop`.
  Departures from the drafted table: `fg-disabled` added (the disabled line), and no
  `focus-ring-offset`, since the ring sits inside the hit area by its own width.
- **Forced colors:** the line in CanvasText (Highlight when active), the ring Highlight, disabled
  GrayText; `forced-color-adjust: none` on the line, `box-shadow: none` set directly. **RTL:**
  logical properties throughout (the layout's rules are Stage 5's). **Motion:** none.
- **Contrast** (measured in the tests, light and dark): the line, the active line, and the focus
  ring at least 3:1 against the page.
- **Looked at** in Chromium, Firefox, and WebKit (Playwright screenshots, light and dark): both
  orientations, the line, and the focus ring with the active line after Tab; the engines draw it
  the same.
- **Tests (9 new, 49 in the file, passing in Chromium, Firefox, and WebKit):** the 24px hit area
  and the centred 1px line in both orientations; contrast in light and dark; the keyboard focus
  ring and active line; hover and drag colors; disabled; cursors; tokens; forced colors; axe in
  dark. The full suite passes.

## Stage 7 results (2026-11-30)

59 tests in `window-splitter.test.ts`, passing twice in Chromium, Firefox, and WebKit; the full
suite is 1408 in Chromium and WebKit (Firefox 1406 and the two native drag tests skipped in a
background tab).

| Spec row                | Tests                                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role                    | a focusable `separator` between the panes, in reading order (also with the primary pane at the end)                                                                               |
| Value, minimum, maximum | `aria-valuenow` / `-valuemin` (always 0) / `-valuemax`; within `min`–`max`; `min` above `max`; `min` / `max` changes re-clamp; attribute fallbacks; follows the default until set |
| Value text              | `valueFormatter(value, collapsed)`, also while collapsed                                                                                                                          |
| Orientation             | `aria-orientation` for both; the layout and keys for each                                                                                                                         |
| Name                    | `labelledby` (element reflection), `label`, the fallback when the ID isn't found, and changes to either                                                                           |
| Controls                | the slotted primary pane, also after it changes                                                                                                                                   |
| Disabled                | no Tab stop, `aria-disabled`, keys and pointer ignored, the disabled line                                                                                                         |
| Keyboard (each row)     | Stage 5 table, plus `step`                                                                                                                                                        |
| Pointer                 | Stage 5 list, plus a cancelled press doing nothing                                                                                                                                |
| Collapse and focus      | Enter, a click, and code; the pane hidden and inert; focus moved to the splitter only when it was in the pane; `collapsed` reflects                                               |
| Events                  | `minnow-resize` from the host, bubbling and composed, not cancelable, with `{ value, collapsed }`; none for changes in code                                                       |
| Nesting                 | keys on an inner splitter don't move the outer one                                                                                                                                |
| Styling                 | Stage 6                                                                                                                                                                           |
| axe                     | 6 variants: labelledby, label with horizontal and primary at the end, collapsed, disabled, dark, and a nested pair with a fixed splitter and a value formatter                    |

**Found and fixed:** `setPointerCapture()` throws for a pointer that isn't active (an event made by
script), which broke the press; the call is now guarded, and a drag still follows moves over the
splitter.

## Stage 8 results (2026-11-30)

- **JSDoc and manifest:** every public property, attribute, method, event, slot, part, and token
  is documented; `npm run docs:manifest` lists no undocumented members. Public beyond the API
  table, and in the docs' API section: `valueText` (the formatter's words).
- **Docs:** `window-splitter.docs.md` covers usage, "Window splitter or something else?", nine
  examples (contents beside a chapter with `min` / `max`, stacked panes, the primary pane at the
  end, a fixed splitter starting collapsed, value words and `minnow-resize`, nested splitters,
  disabled, right-to-left, theming), the keyboard table, the API, accessibility notes, known
  limits, and do/don't. The examples use the utility classes for borders, widths, and stacks.
- **Site:** listed under Content after Feed, with an illustration; removed from Planned; the home
  page counts twenty-two built, eleven planned. `npm run docs:build` succeeds.
- **Examples checked** on the docs site (Chromium, 1440px): all nine render at their values with
  their names (the primary pane 30% of the length left by the splitter, the end pane 35%, the
  nested pair); a key on the events example updated the line ("Sidebar: 30%") and the value text
  ("30 percent"); axe reports no violations in light or dark.
- **Found and fixed while checking:**
  - **A scrolling pane couldn't be scrolled from the keyboard** (axe: scrollable-region-focusable,
    on four narrow panes): a pane that overflows with nothing focusable inside now takes
    `tabindex="0"` and a focus ring, and loses it when it stops overflowing, gains a focusable
    element, or collapses (a `ResizeObserver` on the panes and their content). Five new tests;
    64 in the file, passing in three engines. Not in the approved API: a behavior, recorded here
    for the reviewer.
  - **Docs:** the example frames shrink their content to fit, so each example's box takes
    `mn-width--full`; the example `nav`s are named, so landmarks are unique.
- **Changeset:** `.changeset/window-splitter.md` (minor).

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` 1413 in Chromium and WebKit, Firefox 1411 and the two native drag tests
skipped (background tab); `npm run typecheck` clean; `npm run lint` clean for Minnow's files
(Prettier warns only about the two `.impeccable/` design-tool files); `npm run build` succeeds;
`npm run docs:manifest` gives the same file twice.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spec links the APG pattern; deviations listed with reasons                          | Met (fixed) | APG Window Splitter pattern (read 2026-11-30; no APG example exists). Five deviations from the build were added (Page keys left out, the minimum of 0, the scrolling-pane Tab stop, no F6, the ring inside the hit area); the flagged risks' statuses were brought up to date                                      |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | No native element: a shadow `<div role="separator" tabindex="0">` (CLAUDE.md 3.3's composite branch, decision B) with the value, range, orientation, value text, and disabled state; name and controls by element reflection out to the host's tree; nothing on the host (tested). Chromium's tree via CDP matches |
| Every APG key is implemented and tested                                             | Met         | Left / Right, Up / Down, Enter, Home, End with real key events in three engines, for both orientations, both primary positions, and right-to-left; F6 (optional) left out (decision H)                                                                                                                             |
| Focus is visible, never lost, and restored where required                           | Met         | A ring around the hit area; collapsing moves focus from the pane to the splitter; a scrolling pane with nothing focusable is a Tab stop with a ring (Stage 8)                                                                                                                                                      |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met (fixed) | 7 axe variants in three engines (four in a loop), including a scrolling pane of plain text; the nine docs examples in light and dark: no violations after the Stage 8 fixes                                                                                                                                        |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `window-splitter-example.html` are ready; every result cell is empty. With no APG example, these are the first record of how screen readers treat this separator                                                                                                                             |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 7 tokens with semantic fallbacks; 5 parts documented; forced colors tested; RTL by logical properties and the key rules; no motion                                                                                                                                                                                 |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not form-associated (no value to submit). The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                               |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json`; nine examples cover both orientations, the end position, fixed and collapsed, events with words, nesting, disabled, RTL, tokens                                                                                                                                       |
| No breaking change without a changelog entry                                        | Met         | New component; `.changeset/window-splitter.md` (minor)                                                                                                                                                                                                                                                             |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a Window Splitter row; All (scrolling regions) and All (pointer capture) rows; the docs example frame in the All (docs tooling) row                                                                                                                                |

**Also open for the reviewer to accept:** the scrolling-pane Tab stop (Stage 8), `valueText`
beyond the API table, and the departures in the token table (Stage 6).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `window-splitter-example.html` in the repository root was generated on 2026-11-30 from the nine
   examples in `window-splitter.docs.md`, in order, and loads the utility stylesheets the examples
   use. Each example has an `<h2>` label under the page's `<h1>`; a "Start here" field at the top
   and an "End here" field at the bottom give Tab fixed points. If the docs examples change,
   regenerate it the same way. The build agent couldn't serve this page (local servers are blocked
   for it), so open it once and check that the panes render; the same examples were checked on the
   docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/window-splitter-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (the scenarios start from the examples' values).

On a Mac keyboard, Home is `fn+Left Arrow` and End `fn+Right Arrow`.

### How to read "Expected"

There is no APG example of this pattern, so these results are the first evidence of how screen
readers treat a focusable separator. Record exactly what is spoken: the role may be "separator",
"splitter", "slider", or nothing. A row passes when the splitter's name (the primary pane's), a role
that says it can be moved or adjusted, and its value are conveyed, and each change is spoken.
Extra or wrong includes:

- no value spoken at all, or a value that doesn't change as the splitter moves
- the splitter read as plain text or skipped in reading mode
- a collapsed pane's content still read in reading mode
- a scrolling pane taking focus with nothing said about it (record what is said)

### Scenarios (same for every pairing)

| #   | Element (example)                                        | Must convey                                                                                                        |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| S1  | "default": Tab from "Start here" past the contents links | "Contents", separator (or the screen reader's word), 30; vertical if orientation is read                           |
| S2  | "default": Right Arrow twice, Left Arrow once            | Each change spoken: 35, 40, 35                                                                                     |
| S3  | "default": Home, then End                                | 15, then 60 (the `min` and `max`)                                                                                  |
| S4  | "default": Enter, then Enter                             | 0 (collapsed; the contents disappear), then 60 again                                                               |
| S5  | "horizontal": Tab to the splitter; Down Arrow            | "Files", separator, horizontal if read, 40; then 45 (the file list's pane may be a Tab stop first, as it scrolls)  |
| S6  | "end": Tab to the splitter; Left Arrow                   | "Inspector", 35; then 40 (Left makes the end pane bigger)                                                          |
| S7  | "fixed": Tab to the splitter; Right Arrow; Enter         | "Filters", 0; Right changes nothing; Enter: 30, and the filters appear                                             |
| S8  | "events": Tab to the splitter; Right Arrow               | "Sidebar", "25 percent"; then "30 percent" (the line below changes on screen; it isn't announced)                  |
| S9  | "nested": Tab through both splitters                     | "Navigation", 25; then "Preview", horizontal if read, 60                                                           |
| S10 | "disabled": reading mode to the splitter                 | "Sidebar", separator, unavailable/dimmed; not reachable by Tab                                                     |
| S11 | "rtl": Tab to the splitter; Left Arrow                   | "المحتويات" (Arabic voice if installed), 30; then 35 (the start is the right, so Left grows it)                    |
| S12 | Reading mode through "default" after S4's collapse       | The splitter between the panes; the collapsed contents aren't read                                                 |
| S13 | Tab from "Start here" to "End here"                      | Each enabled splitter once, between its panes' contents; scrolling panes with nothing focusable as their own stops |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves to each splitter (note whether NVDA
switches to focus mode on it); in browse mode, `H` moves to each example's heading. If an arrow key
in browse mode moves the reading cursor instead of the splitter, press `NVDA+Space` for focus mode
and repeat, and note it.

| #   | Steps                                                   | Actual announcement | Result |
| --- | ------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the splitter               |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                       |                     |        |
| S3  | `Home`, `End`                                           |                     |        |
| S4  | `Enter`, `Enter`                                        |                     |        |
| S5  | `Tab` to the "Files" splitter; `Down Arrow`             |                     |        |
| S6  | `Tab` to the "Inspector" splitter; `Left Arrow`         |                     |        |
| S7  | `Tab` to the "Filters" splitter; `Right Arrow`; `Enter` |                     |        |
| S8  | `Tab` to the "Sidebar" splitter; `Right Arrow`          |                     |        |
| S9  | `Tab` through the nested example                        |                     |        |
| S10 | Browse mode: `H` to "Example: disabled"; `Down Arrow`   |                     |        |
| S11 | `Tab` to the Arabic splitter; `Left Arrow`              |                     |        |
| S12 | Reload; S4's `Enter`; browse mode through "default"     |                     |        |
| S13 | Reload; click "Start here"; `Tab` repeatedly to the end |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row), so the panes' links are Tab
stops. `VO` = `Control+Option`; Home and End with `fn` as listed under "Test page".

| #   | Steps                                                     | Actual announcement | Result |
| --- | --------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab` to the splitter                 |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                         |                     |        |
| S3  | `fn+Left`, `fn+Right`                                     |                     |        |
| S4  | `Return`, `Return`                                        |                     |        |
| S5  | `Tab` to the "Files" splitter; `Down Arrow`               |                     |        |
| S6  | `Tab` to the "Inspector" splitter; `Left Arrow`           |                     |        |
| S7  | `Tab` to the "Filters" splitter; `Right Arrow`; `Return`  |                     |        |
| S8  | `Tab` to the "Sidebar" splitter; `Right Arrow`            |                     |        |
| S9  | `Tab` through the nested example                          |                     |        |
| S10 | `VO+Right Arrow` to the disabled splitter                 |                     |        |
| S11 | `Tab` to the Arabic splitter; `Left Arrow`                |                     |        |
| S12 | Reload; S4's `Return`; `VO+Right Arrow` through "default" |                     |        |
| S13 | Reload; click "Start here"; `Tab` repeatedly to the end   |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to
activate. Record whether VoiceOver offers a splitter as "adjustable" (swipe up and down moves it)
or not. A double-tap is a click, so it should collapse and restore the primary pane: that is the
touch screen reader's way to change it if it isn't adjustable. Keys are "n/a"; S13 is "n/a".

| #   | Steps                                                              | Actual announcement | Result |
| --- | ------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Swipe to the "Contents" splitter                                   |                     |        |
| S2  | Swipe up twice, down once (if adjustable; else "n/a")              |                     |        |
| S3  | n/a                                                                |                     |        |
| S4  | Double-tap the splitter; again                                     |                     |        |
| S5  | Swipe to the "Files" splitter                                      |                     |        |
| S6  | Swipe to the "Inspector" splitter                                  |                     |        |
| S7  | Swipe to the "Filters" splitter; double-tap                        |                     |        |
| S8  | Swipe to the "Sidebar" splitter; swipe up (if adjustable)          |                     |        |
| S9  | Swipe through the nested example                                   |                     |        |
| S10 | Swipe to the disabled splitter; double-tap (nothing should change) |                     |        |
| S11 | Swipe to the Arabic splitter                                       |                     |        |
| S12 | After S4's collapse, swipe through "default"                       |                     |        |
| S13 | n/a on touch (record "n/a")                                        |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                               | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Two panes at the example's sizes with a thin line between them; the line turns the action color on hover; light and dark themes                                            |        |      |         |                |              |
| Dragging           | Dragging the line resizes the panes smoothly and stops at `min` / `max` ("default": 15%–60%); no text gets selected while dragging; the `col-resize` / `row-resize` cursor |        |      |         |                |              |
| Click to collapse  | A click on the line (without moving) collapses the primary pane; another restores it; a fixed splitter does only this                                                      |        |      |         |                |              |
| Touch              | iOS: dragging the line with a finger resizes the panes and doesn't scroll the page; a tap collapses and restores. Others: "n/a"                                            |        |      |         |                |              |
| Keys               | The arrows move the line on screen; Home / End; Enter collapses and restores; in "end" and "rtl", Left grows the primary pane                                              |        |      |         |                |              |
| Focus ring         | Tab to a splitter: a ring around its 24px hit area, the line in the action color (Safari: with "Press Tab to highlight each item" on)                                      |        |      |         |                |              |
| Scrolling panes    | In "horizontal", the file list's pane scrolls; Tab reaches it (a ring), and the arrow keys scroll it                                                                       |        |      |         |                |              |
| Nested             | Both splitters move independently; keys on the inner one don't move the outer one                                                                                          |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. The line (CanvasText), its active color (Highlight), and the focus ring visible. Others: record "n/a"         |        |      |         |                |              |
| RTL                | The Arabic example: the primary pane on the right                                                                                                                          |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the panes keep their shares, the line stays 24px across, no sideways scroll on the page                      |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Element name.** **`<minnow-window-splitter>`**, the APG and backlog name. Alternative:
  `<minnow-split-view>`.
- **B. Shape.** **A container with `primary` and `secondary` slots and its own splitter**: it owns
  the sizes, the collapse, the direction rules, and RTL, the same way Tabs owns its panels. It is an
  interactive widget, not a layout primitive in CLAUDE.md's sense (no stack or grid of arbitrary
  children). Alternative: a standalone `<minnow-window-splitter for="pane-id">` placed between the
  author's panes, with the separator role on its host (as Switch); the author's layout then decides
  whether resizing works, and RTL and collapse need the author's CSS.
- **C. Orientation and sides.** **`orientation` uses ARIA's meaning (the line's direction;
  `vertical` by default, panes side by side); `primary-position` `start` / `end`.** The arrows move
  the splitter on screen; whether that grows the primary pane follows from its side and the
  direction (Left grows a primary pane on the right). Alternative: `orientation` named for the
  panes' layout (`row` / `column`).
- **D. Units.** **Percent of the splitter's length, 0–100** (APG's typical range; resolution-
  independent, read as "30"). Alternative: pixels (what people set, but changes meaning with the
  window size).
- **E. Collapse.** **Enter and `collapsed` take the primary pane to 0, hidden and inert; Enter
  again (or `expand()`) restores the last position. Focus inside the pane moves to the splitter.**
  The minimum the splitter reports is 0 whenever it can collapse.
- **F. Step.** **5% per arrow key, Home and End to `min` and `max`; no Page keys** (not in the
  pattern). Alternative: 1% with Page Up / Page Down at 10%.
- **G. Value words.** **`valueFormatter(value, collapsed)`; without it the number is read as is.**
  Alternative: built-in "30 percent" / "Collapsed" words (English only).
- **H. F6.** **Not in this version**: browsers use F6 to move to the address bar, and a page
  taking it over surprises people. Alternative: F6 cycles the panes while focus is in the
  splitter or a pane.
- **I. Events.** **`minnow-resize` with `{ value, collapsed }` on every user change.** No native-
  shaped `input` / `change` (it isn't a form control; CLAUDE.md section 6). Alternative: separate
  `minnow-collapse` / `minnow-expand` events too.
- **J. Pointer (WCAG 2.5.7).** **Dragging moves it; a click without dragging collapses or
  restores**, the single-pointer alternative; the keys give every position. Alternative: small −/+
  buttons on the splitter for steps (precise without dragging, but adds controls to a thin line).
- **K. Fixed splitter.** **`fixed`: Enter and a click toggle collapse; no arrows, Home, End, or
  dragging** (APG: "a fixed size splitter omits implementation of the arrow keys").
- **L. Name.** **`labelledby` (the primary pane's heading ID) or `label`**, as Feed; both invisible
  names on the splitter, which has no label of its own.
