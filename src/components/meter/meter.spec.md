# `minnow-meter` specification

**Status:** Stage 8 done (docs page with seven runnable examples; on the docs site; two layout fixes); Stage 9 next
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all nine Reviewer
decisions, A–I, as recommended.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Meter Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/) (fetched
  2026-11-29): a graphical display of a numeric value within a defined range, such as a battery
  level or disk use. Not for progress (use a progress bar), and not for values with no meaningful
  maximum.
- Example read: [Meter Example](https://www.w3.org/WAI/ARIA/apg/patterns/meter/examples/meter/)
  ("Page last updated: 12 August 2025", fetched 2026-11-29): `div role="meter"` with
  `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and `aria-labelledby`; a CPU meter that
  updates every 5 seconds, with a button to pause updates. Its drawing code wasn't read.
- References: [MDN, `<meter>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meter)
  (last modified 24 April 2026) and [MDN, meter role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/meter_role)
  (last modified 21 August 2026), both fetched 2026-11-29. MDN recommends the native `<meter>`
  over `role="meter"`, since it's more widely supported by browsers and assistive technology.
- Native element: `<meter>` has the implicit `meter` role, is labelable, takes `value`, `min`
  (0), `max` (1), `low`, `high`, and `optimum`, and has been Baseline since March 2017.

### Why a component (CLAUDE.md section 1, native elements)

`<meter>` doesn't render consistently and can't be themed with tokens: each engine draws it
differently, and styling it needs engine-specific pseudo-elements (`::-webkit-meter-*`,
`::-moz-meter-bar`) with `appearance: none`. Minnow's meter keeps a native `<meter>` for the
semantics (decision B) and draws its own bar from tokens, with a visible label and an optional
value text, consistently in every engine and in forced colors.

### What the pattern says

| Topic      | APG and MDN                                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| Role       | `meter` (native `<meter>`, or `role="meter"`)                                                                           |
| Value      | `aria-valuenow` between `aria-valuemin` and `aria-valuemax`; native `value`, `min`, `max`                               |
| Value text | Screen readers often read the value as a percentage; set `aria-valuetext` when that isn't helpful ("6 hours remaining") |
| Name       | `aria-labelledby` a visible label, or `aria-label`; a native `<label for>` works                                        |
| Keyboard   | Not applicable                                                                                                          |
| Regions    | Native `low`, `high`, `optimum` let browsers color the bar by how good the value is (not announced)                     |

## Section 5 rows that apply

| Row                                     | What it means here                                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Select (naming through the shadow root) | An external `<label for>` doesn't name a shadow element; use a shadow `<label>` around a `label` slot, or `label` → `aria-label` |
| Forced colors                           | The track and fill must stay visible without background colors                                                                   |
| All (slotted content)                   | Read the `label` slot's content before each render                                                                               |

## Deviations

| Decision                                                             | Reason                                                                                                              | Source             |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------ |
| A native `<meter>` for semantics, visually hidden; a drawn bar shown | Decision B. Native semantics (MDN's advice) with consistent, themeable visuals                                      | MDN; CLAUDE.md 3.2 |
| The value's region (good, fair, poor) is shown by color **and** text | Decision E. Native meters show it by color only; Minnow's value text carries it too, so color isn't the only cue    | WCAG 1.4.1         |
| No live announcements when the value changes                         | Decision G. A meter that updates often would talk over the user; authors announce changes that matter with an Alert | APG example        |

## Roles, states, and properties

| Item           | Value(s)                                             | Set on                                                                           | Driven by                 | Requirement |
| -------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------- | ----------- |
| Role           | `meter` (native)                                     | Shadow `<meter part="native">`, visually hidden                                  | Always                    | APG; MDN    |
| Value, range   | `value`, `min`, `max` (and `low`, `high`, `optimum`) | The shadow `<meter>`'s attributes                                                | The properties            | APG         |
| Value text     | `aria-valuetext`                                     | The shadow `<meter>`                                                             | `value-text` (decision D) | APG         |
| Name           | The `label` slot's text, or `label`                  | Shadow `<label>` around the `label` slot wrapping the `<meter>`, or `aria-label` | Decision C                | APG         |
| Bar            | Decorative                                           | Shadow `<div part="track">` / `<div part="fill">`, `aria-hidden`                 | The value and region      |             |
| Host semantics | No `role` / `aria-*` attributes on the host          | Host                                                                             | CLAUDE.md 3.3             |             |

## Keyboard

Not applicable. The meter isn't focusable.

## Focus rules

- Never focusable; never moves focus.

## Flagged risks

| Source        | Difficulty                                                                                   | Mitigation                                                                                                                 | Status     |
| ------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------- |
| new           | A visually hidden native `<meter>`: is it still in the tree, with its value and name?        | Hidden with the usual clip technique, not `display: none`; Stage 4 reads Chromium's tree via CDP                           | **verify** |
| new           | `aria-valuetext` on a native `<meter>`: allowed and exposed?                                 | ARIA in HTML allows global and value attributes on `meter` (**verify**); Stage 4 via CDP; Stage 9 for announcements        | **verify** |
| Select        | Naming across the shadow boundary                                                            | A shadow `<label>` wraps both the `label` slot and the `<meter>` (implicit association, same tree); `label` → `aria-label` | Designed   |
| new           | The region shown by color alone (WCAG 1.4.1)                                                 | Decision E: the region is also in the value text when the author asks for it; the docs require words for any meaning       | Designed   |
| new           | Screen reader support for `meter` varies (some read it as a progress bar, or only its value) | Native element (best support); Stage 9 records each pairing                                                                | **verify** |
| Forced colors | Fill and track colors vanish                                                                 | Track border `CanvasText`, fill `CanvasText` (or `Highlight`), set as token values                                         | Designed   |

## Semantics placement decision

- **Branch A, a native element in the shadow root:** `<meter>`, visually hidden but in the
  accessibility tree, with the value attributes and `aria-valuetext`.
- **Name (changed in Stage 4):** `aria-labelledby="label"` on the `<meter>`, pointing at the shadow
  `<span part="label" id="label">` around the `label` slot (same tree, as Select does); `label`
  sets `aria-label` instead when there's no visible label. The draft's `<label>` wrapping the
  `<meter>` was dropped: by the accessible-name rules, an embedded range control inside its own
  label adds its value to its name, which other engines may do even where Chromium doesn't.
- **The visible bar** is drawn by `aria-hidden` shadow elements.
- No IDREFs cross a boundary.

## API

| Property    | Attribute    | Type                  | Default     | Reflects | Native equivalent   | Description                                                                              |
| ----------- | ------------ | --------------------- | ----------- | -------- | ------------------- | ---------------------------------------------------------------------------------------- |
| `value`     | `value`      | `number`              | `0`         | No       | `meter.value`       | The value, clamped to `min`–`max`                                                        |
| `min`       | `min`        | `number`              | `0`         | No       | `meter.min`         | The lower bound                                                                          |
| `max`       | `max`        | `number`              | `1`         | No       | `meter.max`         | The upper bound (native default 1; set 100 for percentages)                              |
| `low`       | `low`        | `number \| undefined` | `undefined` | No       | `meter.low`         | The top of the low region                                                                |
| `high`      | `high`       | `number \| undefined` | `undefined` | No       | `meter.high`        | The bottom of the high region                                                            |
| `optimum`   | `optimum`    | `number \| undefined` | `undefined` | No       | `meter.optimum`     | The best value; with `low` / `high`, decides which region is good (decision E)           |
| `label`     | `label`      | `string \| undefined` | `undefined` | No       | none (`aria-label`) | The name when there is no visible label                                                  |
| `valueText` | `value-text` | `string \| undefined` | `undefined` | No       | `aria-valuetext`    | Words for the value, read instead of a percentage and shown next to the bar (decision D) |

No methods, no events. Read-only: none (the value is set by the author).

### Slots

| Slot    | Purpose                                          |
| ------- | ------------------------------------------------ |
| `label` | The visible label above the bar. Names the meter |

### Parts

| Part    | Element   | Description                                                                                                       |
| ------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| `base`  | `<label>` | Wraps the label, the bar, and the value text                                                                      |
| `label` | `<span>`  | Wraps the `label` slot; hidden when empty                                                                         |
| `track` | `<div>`   | The bar's background                                                                                              |
| `fill`  | `<div>`   | The filled part; its width is the value's share of the range                                                      |
| `value` | `<span>`  | The visible value text (when `value-text` is set); hidden from screen readers, which get it from `aria-valuetext` |

### Tokens

| Component token               | Semantic fallback               | Used for                          |
| ----------------------------- | ------------------------------- | --------------------------------- |
| `--minnow-meter-track-bg`     | `--minnow-color-surface-hover`  | Track                             |
| `--minnow-meter-track-border` | `--minnow-color-border`         | Track edge (3:1 against the page) |
| `--minnow-meter-fill`         | `--minnow-color-text`           | Fill when no region applies       |
| `--minnow-meter-fill-good`    | `--minnow-color-success-border` | Fill in the optimum region        |
| `--minnow-meter-fill-fair`    | `--minnow-color-warning-border` | Fill in the suboptimum region     |
| `--minnow-meter-fill-poor`    | `--minnow-color-danger-border`  | Fill in the even-less-good region |
| `--minnow-meter-block-size`   | `--minnow-space-2`              | Bar thickness                     |
| `--minnow-meter-radius`       | `--minnow-radius-full`          | Bar corners                       |
| `--minnow-meter-gap`          | `--minnow-space-1`              | Label to bar, bar to value text   |

- The fill uses the tone tokens from Alert, at 3:1 against the track (non-text contrast).
- **Forced colors:** a `CanvasText` track border and fill.
- **RTL:** the fill grows from the inline start (the right).
- **Motion:** the fill's width eases on change, 0s under reduced motion.

### Form behavior

- Not form-associated (`<meter>` isn't a form control).

## Stage 3 results (2026-11-29)

- **Files:** `meter.ts`, `meter.styles.ts` (host display and `[hidden]`), and `meter.test.ts`.
- **Exports:** `src/index.ts` exports `MinnowMeter`; `package.json` has a `./meter` export.
- **Class:** `value` (0), `min` (0), `max` (1), `low`, `high`, `optimum`, `label`, and
  `valueText` (attribute `value-text`); numbers converted from attributes; none reflect. An empty
  render; JSDoc stubs list the slot and five parts.
- **Tests (2):** registration and the native defaults, nothing on the host; attributes read as
  numbers and text, not reflected. Pass in Chromium, Firefox, and WebKit; typecheck, lint, and
  build pass.

## Stage 4 results (2026-11-29)

**Built** (`meter.ts`):

- A shadow `<div part="base">` with the label wrapper (`<span part="label" id="label">`, hidden
  when the slot is empty), the native `<meter part="native">`, the drawn
  `<div part="track" aria-hidden="true">` with `<div part="fill">` (its inline size is the
  value's share of the range), and, with `value-text`, `<span part="value" aria-hidden="true">`.
- The `<meter>` gets `value`, `min`, `max`, and the optional `low`, `high`, `optimum`; its range
  follows the native rules (the value clamped; `max` below `min` raised to `min`), so the drawn
  fill and the native value agree. `aria-valuetext` from `value-text`.
- **Visually hidden, not removed:** Copy Button's technique (absolute, 1px, `clip-path`), plus
  `appearance: none` and no margin, padding, or border: WebKit's native meter appearance kept it
  larger than 1px until then (found by the test).
- **Name, changed from the draft:** `aria-labelledby` the label slot's wrapper, not a `<label>`
  around the meter (see "Semantics placement decision").
- The `label` slot is read from the children before each render (CLAUDE.md section 5).

**Chromium's accessibility tree, via CDP:**

```text
StaticText "Battery"                                        (the visible label)
meter "Battery" value=0.6 valuemin=0 valuemax=1             (named by the label slot)
meter "Disk" value=72 valuemin=0 valuemax=100               (label, value-text set)
```

- The **verify** item "a visually hidden native `<meter>` stays in the tree with its name and
  value" holds in Chromium. The drawn bar and the visible value text aren't in the tree.
- **`aria-valuetext` can't be checked via CDP:** its `valuetext` property is empty for this meter,
  a plain `<meter aria-valuetext>`, a `div role="meter"`, and even a `div role="progressbar"`, all
  with `aria-valuetext` set. So CDP doesn't report it (like `aria-current`, CLAUDE.md section 5,
  All (testing)); the attribute is tested in the DOM, and whether screen readers read it is a
  Stage 9 check. A plain `<label>` around a native `<meter>` didn't add the value to its name in
  Chromium.

**Tests (9 new, 11 in the file):** the native meter's value, range, and regions; clamping and
an inverted range; naming by the slot or by `label`; `value-text` as `aria-valuetext` and shown
but hidden; the fill's share; hidden but in the tree; updates; never focusable, nothing on the
host; axe with a slotted label, `label`, value text, and regions. All pass twice in Chromium,
Firefox, and WebKit.

## Stage 5 results (2026-11-29)

The APG lists no keyboard interaction for a meter, so there is nothing to build; this stage
tests the focus rules.

| Rule               | Test                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| Never focusable    | not a Tab stop: Tab moves from the field before it to the field after it; never focusable (Stage 4) |
| Never moves focus  | changing `value`, `value-text`, and `max` leaves focus where it was                                 |
| No keys of its own | arrow keys, Home, End, and Page Up pressed elsewhere change nothing                                 |

3 new tests, 14 in the file, passing twice in Chromium, Firefox, and WebKit.

## Stage 6 results (2026-11-29)

**Regions (decision E):** a read-only `region` getter (`'none' | 'good' | 'fair' | 'poor'`,
type `MinnowMeterRegion`) follows the HTML meter rules: `low` and `high` clamped into the range,
`optimum` defaulting to the middle; the region holding `optimum` is good, the next fair, the far
one poor; with `optimum` between `low` and `high`, either end is fair. With none of `low`,
`high`, or `optimum`, the region is `none` and the fill is neutral, where a native meter would
draw it as good. The fill's part names add `fill-good`, `fill-fair`, or `fill-poor`.

**Additions to the approved API (for the reviewer):** the `region` getter and the three
`fill-*` part names, so authors can read and theme the region; both are documented in the JSDoc.

**Styles** (`meter.styles.ts`):

- A grid: the label on its own row; the track and the value text side by side below it.
- **Track:** the surface-hover background, a border in the border color (3:1 against the page),
  full radius, `--minnow-meter-block-size` thick.
- **Fill:** the text color with no region; Alert's tone border tokens for good, fair, and poor.
  Its inline size eases with the motion tokens.
- **Forced colors:** the track edge and the fill in `CanvasText`; the fill opts out of the
  forced-colors adjustment (`forced-color-adjust: none`) so its background is still painted.
- **RTL:** the fill grows from the inline start, the right.

**Checked in the browser pane** (light and dark): neutral, good, fair, and poor fills are
distinct; the value text sits after each bar; the Arabic meter fills from the right. With
different value texts, stacked meters have different bar lengths (the text takes its own width);
authors can set a width.

**Tests (11 new, 25 in the file):** five region tests (none; optimum low, high, and in the
middle; the part name); the fill colors; 3:1 fill against track and track against page in light
and dark; the fill's share; label above, value text after, RTL; reduced motion; forced colors.
All pass three times in Chromium, Firefox, and WebKit; the full suite is 934 in each engine.

## Stage 7 results (2026-11-29)

**Gaps found by mapping the spec to the tests, now covered (6 tests, 31 in the file):**

- Invalid numbers: `value="abc"` reads as 0, and an invalid `min` / `max` falls back to the
  defaults, as the native meter does; the fill is empty.
- `low` and `high` outside the range are clamped into it for the region.
- A label added later shows and names the meter (`label`, when set, still wins); removed, it
  hides.
- The region, part name, and fill follow value changes.
- Inside another component's shadow root.
- axe in the dark theme, RTL, and with every region.

**One defect found and fixed:** a label added after the first render never showed: the label
slot's content was only read before a render, and nothing asked for one. The slot's
`slotchange` now requests a render (the dialog base does the same).

**Test map:**

| Spec row              | Tests                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| Role, value, range    | renders a native meter with the value, range, and regions; clamps and raises max; invalid numbers      |
| Value text            | `value-text` sets `aria-valuetext` and is shown, hidden; updates                                       |
| Name                  | named by the label slot or by `label`; a label added later; inside a shadow root                       |
| Bar                   | the fill's share; hidden from screen readers; follows value changes                                    |
| Regions (decision E)  | the five region tests; clamped `low` / `high`; the fill colors                                         |
| Host semantics, focus | never focusable, nothing on the host; not a Tab stop; focus never moves; keys change nothing (Stage 5) |
| Styling (Stage 6)     | the 6 styling tests                                                                                    |
| axe                   | slotted label, `label`, value text, regions; dark, RTL, every region                                   |

All pass three times in Chromium, Firefox, and WebKit.

## Stage 8 results (2026-11-29)

- **JSDoc:** every property (including the read-only `region`), the slot, eight parts, and ten
  custom properties are described; the manifest regenerates byte for byte.
- **`meter.docs.md`:** usage (the native defaults; `max="100"` for percentages); meter, progress
  bar, or a number; seven runnable examples (a meter, value text, the three regions, a `label`
  without a visible label, updating the value from a button, RTL, tokens); the API; accessibility
  notes; known limits; do and don't.
- **Site:** Meter joined the Feedback group, with an illustration, and left the planned list; the
  home page says "Sixteen built, sixteen planned". `npm run docs:build` passes.
- **Changeset:** `.changeset/meter.md` (minor).

**Two layout defects found on the docs page, fixed and tested:**

1. **A long value text squeezed the bar** to almost nothing ("72 GB used, filling up"). The value
   text's column is now `fit-content(40%)`, so it wraps instead.
2. **A meter in a shrink-to-fit container collapsed to its label's width:** a drawn bar has no
   width of its own (a native `<meter>` has one built in). The track now has a minimum width,
   `--minnow-meter-min-inline-size`, falling back to a new semantic `--minnow-size-meter`
   (`--minnow-scale-size-160`, 10rem, also new). Tests: a long value text keeps the bar at 55% or
   more of the width; in a flex row, the bar is at least `--minnow-size-meter` wide.

**Departures from the approved spec (for the reviewer):** decision H said no new semantic tokens;
`--minnow-size-meter` and the global `--minnow-scale-size-160` were added for fix 2 (recorded in
`docs/theming.md`). `fit-content(40%)` is a layout proportion, not a theme value.

**Checked in the browser pane:** every example renders with the expected value, range, region,
and name; the update button moves the value, `aria-valuetext`, and the fill together; after the
fixes, the region example's bars are equal and the long texts wrap beside them.

**Tests (2 new, 33 in the file).** All pass twice in Chromium, Firefox, and WebKit; the full
suite is 942 in each engine.

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | APG Meter and its example, plus MDN's `<meter>` and meter role (fetched 2026-11-29); three deviations; why a component over the native element (CLAUDE.md section 1)                                                                                        |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | A native `<meter>` in the shadow root (branch A), visually hidden; `aria-labelledby` (same tree) or `aria-label`, and `aria-valuetext`; the drawn bar and value text `aria-hidden`. Nothing on the host. Chromium's tree: meter with name, value, and range |
| Every APG key is implemented and tested                                             | Met         | The APG lists none; never a Tab stop, never moves focus, keys change nothing (Stage 5)                                                                                                                                                                      |
| Focus is visible, never lost, and restored where required                           | Met         | Never focusable; nothing can lose focus                                                                                                                                                                                                                     |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 2 axe tests: slotted label, `label`, value text, regions; dark, RTL, every region                                                                                                                                                                           |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and test page are ready; every result cell is empty                                                                                                                                                                                       |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | Tokens throughout, except the visually-hidden 1px box (Copy Button's technique) and the value column's `fit-content(40%)` (a layout proportion), both recorded. Eight parts documented. Forced colors, RTL, and reduced motion tested                       |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not a form control. The plain-HTML test page is run in Stage 9                                                                                                                                                                                              |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item described; the manifest regenerates byte for byte; seven examples cover no region, all three regions, value text, `label`, an update, RTL, and tokens                                                                                     |
| No breaking change without a changelog entry                                        | Met         | `.changeset/meter.md` (minor), including the new `--minnow-size-meter` token; `docs/theming.md` lists it                                                                                                                                                    |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-29 after the diff was approved: the All (testing) row (CDP doesn't report `aria-valuetext`), a new All (visually hidden native controls) row, and a new Meter row                                                                           |

**Also open for the reviewer to accept:** the departures from the approved spec: the naming
change (`aria-labelledby`, Stage 4), the `region` getter and `fill-*` parts (Stage 6), and the new
size tokens (Stage 8).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `meter-example.html` in the repository root was generated on 2026-11-29 from every example in
   `meter.docs.md`, in order. Each example has an `<h2>` label under the page's `<h1>`, and a
   "Start here" field at the top gives Tab a fixed starting point. If the docs examples change,
   regenerate it the same way. The build agent couldn't serve this page (local servers are
   blocked for it), so open it once and check that the meters render; the same examples were
   checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/meter-example.html`.
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Screen readers differ most for
meters, so record exactly what is spoken, including the role word ("meter", "level indicator",
"progress bar", or none) and how the value is read. A row passes when the name and the value (or
the value text) are conveyed and nothing extra or wrong is. Extra or wrong includes:

- the meter read twice (the hidden native meter and the drawn bar)
- the value text read twice (from `aria-valuetext` and from the visible text)
- a percentage read where `value-text` is set
- the meter reached by Tab

### Scenarios (same for every pairing)

| #   | Element (example)                                           | Must convey                                                                                               |
| --- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| S1  | "default": reading cursor                                   | The label "Battery", then the meter named "Battery" with its value (60%, or 0.6); read once               |
| S2  | "value-text": reading cursor                                | Meter "Storage", value "72 GB of 100 GB used" (not "72%"); the visible text is not read a second time     |
| S3  | "regions": reading cursor                                   | Three meters, each with its value text: "35 GB used", "72 GB used, filling up", "92 GB used, almost full" |
| S4  | "label": reading cursor                                     | The paragraph text "Password strength", then the meter "Password strength", value "Fair"                  |
| S5  | "update": activate "Move closer", then go back to the meter | The meter "Signal" now reads "4 of 5 bars". The change isn't announced on its own (expected)              |
| S6  | "rtl": reading cursor                                       | Meter "البطارية" (Arabic voice if installed), value "٤٠٪"                                                 |
| S7  | "theming": reading cursor                                   | Meter "Upload quota", value "45%"                                                                         |
| S8  | Tab from "Start here" through the page                      | Tab reaches only the "Move closer" button; never a meter                                                  |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Browse mode: `H` to each example's heading,
then `Down Arrow`.

| #   | Steps                                                                        | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `H` to "Example: default"; `Down Arrow` through it                           |                     |        |
| S2  | `H` to "Example: value-text"; `Down Arrow` through it                        |                     |        |
| S3  | `H` to "Example: regions"; `Down Arrow` through it                           |                     |        |
| S4  | `H` to "Example: label"; `Down Arrow` through it                             |                     |        |
| S5  | `Tab` to "Move closer"; `Enter`; `Shift+Tab` back or `Up Arrow` to the meter |                     |        |
| S6  | `H` to "Example: rtl"; `Down Arrow` through it                               |                     |        |
| S7  | `H` to "Example: theming"; `Down Arrow` through it                           |                     |        |
| S8  | Click "Start here"; `Tab` repeatedly to the end                              |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`.
`VO+Command+H` moves to the next heading. For S5 and S8, turn on Safari's "Press Tab to highlight
each item on a webpage" (CLAUDE.md section 5, Button row).

| #   | Steps                                                             | Actual announcement | Result |
| --- | ----------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Command+H` to "Example: default"; `VO+Right Arrow` through it |                     |        |
| S2  | Next heading; `VO+Right Arrow` through it                         |                     |        |
| S3  | Next heading; `VO+Right Arrow` through it                         |                     |        |
| S4  | Next heading; `VO+Right Arrow` through it                         |                     |        |
| S5  | `Tab` to "Move closer"; `Return`; `VO+Left Arrow` to the meter    |                     |        |
| S6  | Next heading; `VO+Right Arrow` through it                         |                     |        |
| S7  | Next heading; `VO+Right Arrow` through it                         |                     |        |
| S8  | Click "Start here"; `Tab` repeatedly to the end                   |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right through each example; double-tap
to activate. There is no Tab: S8 is "n/a".

| #   | Steps                                             | Actual announcement | Result |
| --- | ------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe through "Example: default"                  |                     |        |
| S2  | Swipe through "Example: value-text"               |                     |        |
| S3  | Swipe through "Example: regions"                  |                     |        |
| S4  | Swipe through "Example: label"                    |                     |        |
| S5  | Double-tap "Move closer"; swipe left to the meter |                     |        |
| S6  | Swipe through "Example: rtl"                      |                     |        |
| S7  | Swipe through "Example: theming"                  |                     |        |
| S8  | n/a on touch (record "n/a")                       |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                  | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each meter is a rounded bar with a border, filled to its value; the label above, the value text after; looks the same in every browser; light and dark themes |        |      |         |                |              |
| Regions            | The three storage meters fill green, amber, and red; the plain meters fill in the text color                                                                  |        |      |         |                |              |
| No native meter    | No second, browser-drawn meter is visible anywhere (the native one is hidden)                                                                                 |        |      |         |                |              |
| Update             | "Move closer" fills the Signal meter further (eased, unless reduced motion is on) and changes its text                                                        |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Each bar has a visible edge and fill. Others: record "n/a"                                       |        |      |         |                |              |
| RTL                | The Arabic meter fills from the right                                                                                                                         |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: bars stay at least 10rem wide or fill the space, value text wraps, nothing overflows sideways   |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: "Move closer" changes the fill instantly                                                                              |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Later changes (2026-11-30): a visible `label`

The `label` attribute is now the visible label, as plain text, instead of an invisible name
(CLAUDE.md section 6, Labels, approved 2026-11-30). It is the label slot's fallback content, so
the slot, for markup, wins when both are set, and either way the same element names the
control: the label span the native `<meter>` references with `aria-labelledby`. `aria-label` is no longer set. The new `hide-label` attribute hides the label
visually and keeps it as the name. Tests changed and added for both; docs examples that meant an
invisible name now add `hide-label`. Chromium's tree (CDP) names the control from the fallback
text, and with `hide-label`.

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Scope.**
  - **Recommended:** a horizontal meter with a label, an optional value text, and region colors.
    No vertical or circular meters, no segmented bars, no progress bar (its own pattern).
- **B. Semantics.**
  - **Recommended:** a native `<meter>` in the shadow root, visually hidden, with a drawn bar
    shown instead (`aria-hidden`). Native support, consistent looks.
  - Alternative: style the native `<meter>` itself with engine-specific pseudo-elements.
  - Alternative: `role="meter"` on the host through `ElementInternals`, which MDN advises
    against.
- **C. Naming.**
  - **Recommended:** a `label` slot inside a shadow `<label>` that also contains the `<meter>`
    (it names it by containment); `label` → `aria-label` for meters without a visible label. A
    once-per-page console warning with neither.
  - Alternative: `label` only.
- **D. Value text.**
  - **Recommended:** `value-text` sets `aria-valuetext` and is also shown after the bar, so what
    people hear and see match. Without it, nothing is shown, and screen readers read the value.
  - Alternative: a separate `value` slot for visible text, with `value-text` only for screen
    readers.
- **E. Regions.**
  - **Recommended:** follow the native rules for `low`, `high`, and `optimum` (good, fair, poor)
    and color the fill with the tone tokens. Since color alone can't carry meaning, the docs say
    to put the region in `value-text` ("92% used, almost full").
  - Alternative: one fill color always; no regions.
- **F. Defaults.**
  - **Recommended:** mirror the native defaults (`min` 0, `max` 1), so `<minnow-meter value="0.6">`
    behaves like `<meter value="0.6">`; the docs show `max="100"` for percentages.
  - Alternative: `max` defaults to 100.
- **G. Updates.**
  - **Recommended:** no live announcements; screen readers read the new value when the user
    reaches the meter. The docs show announcing important changes with an Alert.
  - Alternative: a `live` option that announces changes politely.
- **H. Tokens.**
  - **Recommended:** the component tokens above, falling back to existing semantic tokens
    (including Alert's tone tokens); no new semantic tokens.
- **I. Name and files.**
  - **Recommended:** `minnow-meter` in `src/components/meter/`; one element.
