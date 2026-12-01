# `minnow-slider` specification

**Status:** Stage 8 done 2026-11-30; Stage 9 plan and test page ready (`slider-example.html`), manual pass next
**Approval:** Kelsey Jackson, 2026-11-29, in chat: "Approve as drafted" (decisions A–K, each the
recommended option). Requested the same day ("build the slider"); backlog row 20, built ahead
of Link (16) and Landmarks (17), as Breadcrumb and Meter were.

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-29 with Playwright in Chromium, Firefox, and
WebKit (a form-associated test element with a shadow `<input type="range" min="0" max="100"
step="5" value="50">` and `delegatesFocus`).

## APG pattern link

- Pattern: [Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) (read 2026-11-29 in the
  browser; the fetch proxy blocks w3.org).
- Examples listed: [Color Viewer](https://www.w3.org/WAI/ARIA/apg/patterns/slider/examples/slider-color-viewer/)
  (read), [Vertical Temperature](https://www.w3.org/WAI/ARIA/apg/patterns/slider/examples/slider-temperature/),
  [Rating](https://www.w3.org/WAI/ARIA/apg/patterns/slider/examples/slider-rating/), and
  [Media Seek](https://www.w3.org/WAI/ARIA/apg/patterns/slider/examples/slider-seek/) (the
  last three not opened: **verify**; they demonstrate `aria-orientation` and `aria-valuetext`).
- The pattern's warning, quoted: "Some users of touch-based assistive technologies may
  experience difficulty utilizing widgets that implement this slider pattern". Touch screen
  readers change an ARIA slider only if they synthesize key events; a native range input is
  adjusted by the platform (swipe up and down in VoiceOver on iOS **verify**, Stage 9).
- What the Color Viewer example adds: the value shown above the thumb "makes it easier for users
  with low vision to see the current value while dragging"; the focus ring is drawn around the
  thumb and the value; related sliders sit in a labelled `group`; strokes use `currentColor` so
  they stay visible in high contrast.
- Native element: `<input type="range">`.
- What the native element already does (**measured** unless noted): the `slider` role with
  value, minimum, maximum, and orientation (Chromium's tree via CDP: `orientation=vertical` for a
  vertical range); arrow keys, Home, and End; `step` snapping; `input` then `change` on every key;
  pointer dragging and click-to-jump on the track (**verify** per engine, Stage 5); form value,
  reset, and constraint validation (a range is never invalid: its value is always clamped and
  stepped); vertical layout with `writing-mode: vertical-lr`.
- Where browsers diverge (**measured**):
  - **Page Up / Page Down** move one step in Chromium, Firefox, and WebKit; APG's optional keys
    move "an amount larger than the step change".
  - **Right-to-left:** Right Arrow decreases the value in Chromium and Firefox (the track runs
    right to left) and increases it in WebKit.
  - **Vertical** (`writing-mode: vertical-lr; direction: rtl`, minimum at the bottom): Up and
    Down are the same everywhere; Right Arrow increases in Chromium and decreases in Firefox and
    WebKit.
  - **Look:** the track, fill, and thumb are drawn by engine pseudo-elements
    (`::-webkit-slider-thumb`, `::-moz-range-thumb`, `::-moz-range-progress`); only Firefox has
    a fill pseudo-element (**verify** current support).
  - `aria-valuetext` on a native range: not readable through CDP (CLAUDE.md section 5, testing
    row); whether screen readers read it is a Stage 9 check.

## Deviations

| Deviation                                                              | Reason                                                                                                                                                           | Source / evidence                         |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| A native `<input type="range">` instead of an ARIA `slider` on a `div` | CLAUDE.md 3.2 (native before ARIA); touch screen readers adjust a native range without synthesized keys (the pattern's own warning); form behavior for free      | APG warning; **verify** on iOS in Stage 9 |
| Page Up / Page Down implemented by Minnow                              | Native moves one step; APG's optional keys move further. Implemented so every engine matches (larger step: Stage 2 decision)                                     | **measured**                              |
| Arrow direction made the same in every engine for RTL and vertical     | Engines disagree (above). Proposed: Up and Right always increase, Down and Left always decrease, as APG lists them, whatever the direction; to settle in Stage 2 | **measured**; APG note on reversing keys  |
| No multi-thumb range                                                   | Multi-Thumb Slider is its own backlog item (21)                                                                                                                  | CLAUDE.md section 9                       |

## Roles, states, and properties

All on the shadow `<input type="range">` (branch A). Nothing on the host.

| Item             | Value(s)                  | Set on       | Driven by                                                                          | APG requirement                              |
| ---------------- | ------------------------- | ------------ | ---------------------------------------------------------------------------------- | -------------------------------------------- |
| Role             | `slider`                  | shadow input | native                                                                             | "role slider"                                |
| Value            | current value             | shadow input | `value` (clamped, stepped)                                                         | `aria-valuenow` (native)                     |
| Minimum, maximum | `min`, `max`              | shadow input | `min`, `max`                                                                       | `aria-valuemin`, `aria-valuemax` (native)    |
| Value text       | words for the value       | shadow input | a value-text property or callback (Stage 2)                                        | `aria-valuetext` when the number isn't clear |
| Name             | the label                 | shadow input | a shadow `<label for>` around a `label` slot, or `aria-label`                      | `aria-labelledby` / `aria-label`             |
| Orientation      | `horizontal` / `vertical` | shadow input | an `orientation` property, through `writing-mode` (exposed natively, **measured**) | `aria-orientation` when vertical             |
| Disabled         | disabled                  | shadow input | `disabled`, a disabled fieldset                                                    | not in APG; native                           |

## Keyboard

| Key                  | Action                      | Provided natively?                                            | Test    |
| -------------------- | --------------------------- | ------------------------------------------------------------- | ------- |
| Right Arrow          | Increase by one step        | Yes, LTR horizontal; differs in RTL and vertical (Deviations) | Stage 5 |
| Up Arrow             | Increase by one step        | Yes                                                           | Stage 5 |
| Left Arrow           | Decrease by one step        | Yes, LTR horizontal; differs in RTL and vertical              | Stage 5 |
| Down Arrow           | Decrease by one step        | Yes                                                           | Stage 5 |
| Home                 | Set to the minimum          | Yes                                                           | Stage 5 |
| End                  | Set to the maximum          | Yes                                                           | Stage 5 |
| Page Up (optional)   | Increase by a larger amount | **No**: one step in every engine (**measured**)               | Stage 5 |
| Page Down (optional) | Decrease by a larger amount | **No**: one step in every engine (**measured**)               | Stage 5 |

Every key fires `input` then `change` (native, **measured**); a key at the end of the range
changes nothing and fires nothing **verify**.

## Focus rules

- Focusable element: the shadow input (the thumb, as APG says), through `delegatesFocus`. One
  Tab stop.
- Pointer: pressing the track moves the thumb there and focuses the slider (native **verify**
  per engine).
- Removal: nothing inside is removed while focused.
- Disabled while focused: native behavior (CLAUDE.md 3.5 exception).
- Indicator: `:focus-visible` ring around the thumb (APG example: around the thumb and the
  value), 3:1.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                               | Mitigation                                                                                                                                             | Status  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| All                             | IDREFs can't cross the shadow boundary                                                                                                   | Label and input in the same shadow root (as Input); external descriptions through the description controller hook                                      | Planned |
| All (testing)                   | CDP doesn't report `aria-valuetext`                                                                                                      | Assert the attribute in the DOM; confirm announcements in Stage 9                                                                                      | Planned |
| Checkbox (label association)    | An external `<label for>` focuses but does not name                                                                                      | `label` slot or `label` attribute                                                                                                                      | Planned |
| Checkbox, Switch (events)       | `change` is not composed                                                                                                                 | Re-dispatch `change` on the host; `input` passes through                                                                                               | Planned |
| All form-associated             | `formDisabledCallback` before the first render                                                                                           | `fieldset-disabled.ts` in `willUpdate`                                                                                                                 | Planned |
| Meter (drawn bar width)         | A drawn track has no intrinsic width in a shrink-to-fit container                                                                        | A minimum inline size token, as Meter                                                                                                                  | Planned |
| Forced colors (Card row)        | Engine and author shadows                                                                                                                | Track, fill, and thumb drawn with system colors; `box-shadow: none` set directly                                                                       | Planned |
| new: engine pseudo-elements     | Styling a native range needs `::-webkit-slider-thumb` / `::-moz-range-thumb` and a fill that only Firefox can draw with a pseudo-element | `appearance: none` on the input; the fill drawn from a custom property holding the value's percentage (both engines' tracks), thumb by pseudo-elements | Planned |
| new: Page Up / Page Down        | One step natively                                                                                                                        | Handle the two keys: prevent the native step, move by the larger amount, fire `input` and `change` like native                                         | Planned |
| new: arrow direction            | Engines disagree in RTL and vertical                                                                                                     | Handle Left and Right in RTL and vertical so they match the decided rule; Up / Down left native                                                        | Planned |
| new: touch screen readers       | APG warns that ARIA sliders may not be adjustable with touch AT                                                                          | Native input; Stage 9 on iOS VoiceOver (swipe up/down) and, if possible, TalkBack                                                                      | Verify  |
| new: thumb target size          | WCAG 2.5.8: 24 × 24                                                                                                                      | Thumb at least 24px, or the whole track height a 24px target                                                                                           | Planned |
| new: value display              | The APG example shows the value next to the thumb for low vision                                                                         | Stage 2: an optional visible value (text, from the same value text), never the only way to know the value                                              | Open    |
| Description controller          | `<minnow-tooltip for>` on the slider                                                                                                     | `[descriptionTarget]()` returns the shadow input                                                                                                       | Planned |

## Semantics placement decision

- Branch: **A, a native element in the shadow root** (CLAUDE.md 3.3): a shadow
  `<input type="range">` carries the role, value, range, orientation, value text, and name.
  Nothing on the host. The host is form-associated with `delegatesFocus`.
- Why: native semantics and platform adjustment for touch screen readers (Deviations), native
  keys and pointer dragging; Minnow adds Page Up / Page Down, consistent arrow direction, the
  value text, and the look.
- Accessible name, in order of precedence (as Input, Select, Meter):
  1. `label` attribute → `aria-label` on the input.
  2. The `label` slot, inside a shadow `<label for>`.
- Description: the `hint` slot's shadow wrapper, by element reflection, kept before any tooltip
  description (as Input).
- Cross-tree relationships: none; a tooltip reaches the input through `[descriptionTarget]()`.

## API

### Properties and attributes

| Property                                                          | Attribute     | Type                         | Default                                                       | Reflects | Native equivalent       | Description                                                                                                                              |
| ----------------------------------------------------------------- | ------------- | ---------------------------- | ------------------------------------------------------------- | -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                                                           | none          | `number`                     | `defaultValue`                                                | n/a      | `input.valueAsNumber`   | Live value, clamped to `min`–`max` and snapped to `step` (native rules). Setting it fires no events. A number, not a string (decision B) |
| `defaultValue`                                                    | `value`       | `number`                     | midpoint                                                      | Yes      | `input.defaultValue`    | Starting value, restored on form reset. Without it, the midpoint of the range, as native                                                 |
| `min`                                                             | `min`         | `number`                     | `0`                                                           | Yes      | `input.min`             |                                                                                                                                          |
| `max`                                                             | `max`         | `number`                     | `100`                                                         | Yes      | `input.max`             | Native default                                                                                                                           |
| `step`                                                            | `step`        | `number`                     | `1`                                                           | Yes      | `input.step`            | Values are `min` plus a whole number of steps                                                                                            |
| `pageStep`                                                        | `page-step`   | `number \| undefined`        | a tenth of the range, at least one step, a multiple of `step` | No       | none                    | How far Page Up / Page Down move (decision C)                                                                                            |
| `orientation`                                                     | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'`                                                | Yes      | `writing-mode`          | Vertical: the minimum at the bottom (decision H)                                                                                         |
| `valueText`                                                       | `value-text`  | `string \| undefined`        | none                                                          | No       | none (`aria-valuetext`) | Words for the current value, read instead of the number and shown as the visible value (decision E)                                      |
| `valueFormatter`                                                  | none          | `(value: number) => string`  | none                                                          | n/a      | none                    | Builds the value text from the value ("3 of 5 stars"); used when `value-text` isn't set, so it stays right as the value changes (E)      |
| `hideValue`                                                       | `hide-value`  | `boolean`                    | `false`                                                       | Yes      | none                    | Hides the visible value (decision F)                                                                                                     |
| `label`                                                           | `label`       | `string \| undefined`        | none                                                          | No       | none (`aria-label`)     | Name when there is no visible label                                                                                                      |
| `name`, `disabled`                                                | same          | as mixin                     |                                                               | Yes      | same                    | From the shared mixin; a disabled fieldset disables it                                                                                   |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none          | as native                    |                                                               | n/a      | same                    | From the shared mixin. A range is never invalid (its value is always in range), so there is no `required`                                |

Methods: `stepUp(n = 1)` and `stepDown(n = 1)` (native names; no events), `checkValidity()`,
`reportValidity()`, `setCustomValidity()`. `focus()` and `blur()` through `delegatesFocus`.

Not in this version: tick marks and tick labels (decision G), `list` / `<datalist>`, two
thumbs (Multi-Thumb Slider), a value bubble on the thumb (decision F).

### Events

| Event                      | Detail    | Cancelable | Fired when                                                                                                                                                         |
| -------------------------- | --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `input` (native)           | `Event`   | No         | Passes through from the inner input while the value changes (each key, while dragging); dispatched on the host for Page Up / Page Down and Minnow's arrow handling |
| `change`                   | `Event`   | No         | Re-dispatched on the host after the inner `change` (not composed): after each key, and when a drag ends                                                            |
| `focus`, `blur`, `keydown` | as native | as native  | Pass through or retarget                                                                                                                                           |

No `minnow-` events; none for changes in code.

### Slots

| Slot    | Purpose                                             | Notes                                                                                       |
| ------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `label` | Visible label                                       | Inside the shadow `<label for>`                                                             |
| `hint`  | Instructions or what the ends mean                  | Describes the slider; hidden when empty                                                     |
| `start` | Before the track (an icon for the low end, "Quiet") | Decorative content must be `aria-hidden`; meaning belongs in the label, hint, or value text |
| `end`   | After the track (an icon for the high end, "Loud")  | As `start`                                                                                  |

### Parts

| Part            | Element                           | Description                                                                                                               |
| --------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `base`          | `<div>`                           | Root                                                                                                                      |
| `label`         | `<label>` around the `label` slot | Visible label                                                                                                             |
| `value`         | `<output aria-hidden="true">`     | The visible value (text, or the number); hidden from screen readers, which read the input's value                         |
| `track`         | `<div>`                           | Row holding `start`, the input, and `end`                                                                                 |
| `input`         | `<input type="range">`            | The native slider; its track, fill, and thumb are drawn with tokens through engine pseudo-elements, so they are not parts |
| `start` / `end` | `<span>` around each slot         | Adornment areas; hidden when empty                                                                                        |
| `hint`          | `<div>` around the `hint` slot    | Hint text                                                                                                                 |

### Tokens

| Component token                                           | Semantic fallback                                                                   | Used for                                                            |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `--minnow-slider-track-size`                              | `--minnow-space-1`                                                                  | Track thickness                                                     |
| `--minnow-slider-track-bg`                                | `--minnow-color-surface-hover`                                                      | Unfilled track                                                      |
| `--minnow-slider-track-border-color`                      | `--minnow-color-border`                                                             | Track edge (3:1 against the page)                                   |
| `--minnow-slider-fill`                                    | `--minnow-color-action-bg`                                                          | Filled part, from the minimum to the thumb (3:1 against the track)  |
| `--minnow-slider-thumb-size`                              | `--minnow-control-size`                                                             | Thumb diameter                                                      |
| `--minnow-slider-thumb-bg`                                | `--minnow-color-surface`                                                            | Thumb                                                               |
| `--minnow-slider-thumb-border-color`                      | `--minnow-color-action-bg`                                                          | Thumb edge (3:1)                                                    |
| `--minnow-slider-thumb-border-width`                      | `--minnow-scale-border-width-2` (global: no semantic 2px border exists; decision K) | Thumb edge width (2px, so the thumb's edge reads at its small size) |
| `--minnow-slider-min-size`                                | `--minnow-target-size-min`                                                          | The input's block size: a 24px target around the thumb              |
| `--minnow-slider-min-inline-size`                         | `--minnow-size-meter`                                                               | Shortest horizontal track (Meter row)                               |
| `--minnow-slider-vertical-block-size`                     | `--minnow-size-meter`                                                               | Vertical track length                                               |
| `--minnow-slider-gap`                                     | `--minnow-space-2`                                                                  | Between label row, track row, hint; between adornments and track    |
| `--minnow-slider-value-fg`                                | `--minnow-color-text`                                                               | Visible value                                                       |
| `--minnow-slider-hint-fg`                                 | `--minnow-color-text-subtle`                                                        | Hint and adornments                                                 |
| `--minnow-slider-fg-disabled`                             | `--minnow-color-disabled-fg`                                                        | Disabled track edge, fill, thumb edge, text                         |
| `--minnow-slider-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`                                                             | Focus ring around the thumb                                         |

Forced colors: track edge `ButtonText`, fill and thumb `Highlight` (`CanvasText` thumb edge),
disabled `GrayText`, focus ring `Highlight`; `forced-color-adjust: none` only on the input, with
every color from the system palette (Meter row). RTL: the fill grows from the inline start.
Motion: none (the thumb follows the pointer and keys at once).

### Form behavior

- Form-associated through `FormControlMixin(LitElement)`.
- Value: `{ value: String(value), state }`; nothing while disabled or without `name`.
- Reset: `value = defaultValue`. Restore: the saved value, clamped and stepped.
- Validity: always valid; `setCustomValidity()` still works (the shared mixin).
- Disabled fieldset: `fieldset-disabled.ts`.

## Stage 3 results (2026-11-29)

- `src/internal/range.ts`: the range value model the backlog assigns to Slider (reused by
  Multi-Thumb Slider, Spinbutton, Window Splitter): `normalizeBounds` (native defaults: min 0,
  max 100, step 1, max never below min), `sanitize` (clamp, snap to `min + n × step` with the
  nearer step winning and a tie going up, step back under `max`, no floating-point noise),
  `defaultValue` (the midpoint, snapped), `defaultPageStep` (decision C), `fraction` (for the
  fill). A test sets a native `<input type="range">` to 30 values across five ranges and checks
  the model gives the same value in all three engines.
- `slider.ts`: every approved property, typed: numbers for `min`, `max`, `step`, `value`; the
  `value` attribute as `defaultValue` (undefined = the midpoint); `page-step`, `orientation`,
  `value-text`, `valueFormatter` (property only), `hide-value`, `label`; `effectivePageStep`;
  `delegatesFocus`; an empty render. Exported from `minnow` and `minnow/slider`.

## Stage 4 results (2026-11-29)

- **Chromium tree (CDP):** `slider` named "Volume" (label slot) with the hint as its
  description; "Zoom" (`label`) with value 120, min 50, max 200; "Temperature" vertical with
  value 72; "Disabled" disabled. The visible value adds no node (it is `aria-hidden`).
  `aria-valuetext` isn't reported by CDP (section 5): the attribute is asserted in the DOM, and
  announcements are a Stage 9 check.
- **Tests (17 new, 24 in the file):** min, max, step, and value on the native range, kept
  clamped and stepped; name from the slot or `label`; `value-text` and `valueFormatter` set
  `aria-valuetext` and the visible value, and the formatter follows the value; no
  `aria-valuetext` without text; the visible value `aria-hidden` and `hide-value`; vertical
  sets `aria-orientation` and the writing mode; hint then a tooltip in the description;
  disabled and a disabled fieldset; nothing on the host; `stepUp` / `stepDown` without events;
  axe for six variants.
- **Departure from the approved parts (for reviewer sign-off):** a `header` part, the row that
  holds the label and the visible value (every structural shadow element gets a part, CLAUDE.md
  4). The fill's position is a private custom property (`--_fill`) on the input, read by the
  Stage 6 styles.

## Stage 5 results (2026-11-29)

One test per keyboard row, with real key events in Chromium, Firefox, and WebKit:

| Key                 | Tests                                                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Right / Up          | Increase one step; each fires `input` then `change` (not composed)                                                                |
| Left / Down         | Decrease one step, same events                                                                                                    |
| Home / End          | The minimum and maximum                                                                                                           |
| Page Up / Page Down | A tenth of the range by default (0–100: 10); `page-step` sets it, snapped to the step                                             |
| Direction           | Right-to-left: Right decreases, Left increases; vertical: Up and Right increase, Down and Left decrease; the same in every engine |

Also: at the end of the range keys change nothing and fire nothing; a page listener that
cancels a key keeps the value; disabled ignores keys; one Tab stop on the thumb; a press near
the end of the track moves there, focuses it as a native range does, and fires one `change`;
dragging fires `input` as it moves and one `change` at the end.

Implementation: Page Up, Page Down, Left, and Right are handled by Minnow (the native default
is prevented); it sets the native input and fires the native input's `input` and `change`, so
every listener sees the same events as for a native key. Up, Down, Home, End, and pointer
dragging stay native.

**Firefox (test runner):** Firefox doesn't move a native range by dragging in a tab that isn't
the foreground tab. In a full `npm test` run the runner puts test files in side-by-side tabs, so
the drag test's pointer events arrive but the range doesn't move (measured 2026-11-29: passes
alone and with `--concurrency 1`). The test skips only that case (Firefox, pointer events
delivered, no `input`), with a console warning; the full suite shows "1 skipped" in Firefox.
Candidate for the CLAUDE.md section 5 testing row at Stage 10.

**WebKit:** with Safari's default settings a native range is not a Tab stop and is not focused
by a click (like a button, CLAUDE.md section 5, Button row); Slider matches it, and the tests
compare with a native range in the same engine.

## Stage 6 results (2026-11-30)

Contrast, measured in the browser on the docs site's surface (minimum in brackets):

| Pair                                 | Light | Dark  |
| ------------------------------------ | ----- | ----- |
| Fill on the unfilled track [3]       | 15.71 | 13.28 |
| Fill on the page [3]                 | 18.73 | 17.33 |
| Track edge on the page [3]           | 5.02  | 5.64  |
| Thumb edge on the page and thumb [3] | 18.73 | 17.33 |
| Focus ring on the page [3]           | 18.73 | 17.33 |

- **Drawing:** the native input with `appearance: none`; track and thumb through
  `::-webkit-slider-*` and `::-moz-range-*`; the fill a gradient on the track that stops at the
  thumb's centre (`thumb/2 + (100% − thumb) × --_fill`), running to the left in right-to-left
  and upward when vertical. Screenshots in Chromium, Firefox, and WebKit match: horizontal at
  0, 30, and 100; right-to-left; disabled; focused; vertical at 0, 70, and 100.
- **Found and fixed:** Chromium put a vertical track at the left edge of its 24px box, and a
  thumb-centring rule written for the wrong axis moved the thumb off it. In a vertical writing
  mode the block axis is horizontal, so the horizontal rule already applies; the track is
  centred with a block-start margin.
- **Tests (9 new, 45 in the file):** the contrast pairs above in both themes, plus label, value,
  and hint text at 4.5:1; the input 24px tall and at least 10rem wide in a shrink-to-fit row; the
  fill's place follows the value; the focus ring; disabled colors; vertical size (24 × 160) and
  fill direction; right-to-left fill direction; token overrides; forced colors (Highlight fill,
  ButtonText edge, `forced-color-adjust: none` on the input where the property exists).
- **Testing notes:** the test file now loads the tokens for every test (sizes come from tokens,
  so without them the thumb has no size and pointer tests miss); WebKit has no
  `forced-color-adjust` (computed `''`).
- **Not automated:** 200% zoom, Windows Contrast themes on real hardware, and touch: Stage 9.

## Stage 7 results (2026-11-30)

59 tests in `slider.test.ts`, passing twice in Chromium, Firefox, and WebKit (the drag test is
skipped in Firefox only when it runs in a background tab, Stage 5); the full suite is 1112 in
each engine.

| Spec row               | Tests                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Role, value, min, max  | native range with each; Chromium tree (Stage 4); value kept in range when `min` / `max` change, `max` below `min` as native                                              |
| Value text             | `value-text` and `valueFormatter` → `aria-valuetext` and the visible value; none without text; kept after a move                                                         |
| Name                   | `label` slot through `<label for>`; `label` → `aria-label`; an external `<label for>` focuses where a native range does                                                  |
| Orientation            | vertical: `aria-orientation`, writing mode, size, fill direction                                                                                                         |
| Disabled               | attribute and fieldset; no keys; not submitted; disabled colors                                                                                                          |
| Description            | hint, then a tooltip; the description target is the native input                                                                                                         |
| Keyboard (each row)    | Stage 5 table                                                                                                                                                            |
| Properties and methods | defaults, attributes as numbers, fallbacks; `stepUp` / `stepDown`; `checkValidity`, `setCustomValidity`                                                                  |
| Events                 | `input` then `change` per key; drag; none for changes in code                                                                                                            |
| Form                   | `name=value` (the midpoint by default; decimals without noise); nothing without a name or disabled; reset to the attribute or the midpoint; restore, clamped and stepped |
| axe                    | 9 variants: label slot and attribute, value text and hint, vertical, disabled, adornments, dark, right-to-left, a labelled group of three with formatters                |

**Found and fixed:** `setCustomValidity()` had no effect, because Slider gave the shared form
code no field to validate (the mixin skips validity without one). Slider now returns its inner
range from `validationTarget()`, so a custom message blocks submission, as the API table says.

## Stage 8 results (2026-11-30)

- `slider.docs.md`: usage, "Slider or something else?", nine examples (a slider; range and
  step; words for the value with `valueFormatter`; icons at the ends; reacting to `input`;
  vertical sliders in a labelled group; disabled; right-to-left; tokens), the API summary,
  accessibility notes, known limits, and do and don't.
- Docs site: the Slider page under Form controls with its keys and semantics from
  `components.mjs`, a new `slider` drawing, and Slider removed from Planned (fifteen planned;
  the home page says eighteen built). All nine examples render; axe on them reports no
  violations in light or dark; the events example resizes its preview text and the formatter
  follows the value ("28 pixels").
- JSDoc: every public item is in `custom-elements.json` (11 attributes, 2 events, 4 slots,
  9 parts, 18 custom properties).
- `.changeset/slider.md` (minor).

## Later changes (2026-11-30, during the Multi-Thumb Slider build)

- **Shared code:** the number-attribute converters and the key rules (`rangeKeyDelta()`) moved
  into `src/internal/range.ts`, shared with Multi-Thumb Slider (its decision J). No behavior
  change; Slider's tests pass.
- **Fixed:** after Minnow set the value (Page Up / Page Down, or an arrow in right-to-left),
  Firefox fired a native `change`, with no `input`, on the next key that changed nothing (at an
  end of the range). Slider passes `change` on only after an `input` now; a new keyboard test
  covers it (60 tests).
- **Test:** the Firefox background-tab drag skip now applies when the drag never commits (it
  once fired `input` without committing).

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | APG Slider pattern and the Color Viewer example (read in the browser, 2026-11-30; three other examples listed, **verify**); four deviations with reasons (native range, Page keys, arrow direction, one thumb) |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Branch A: a native range in the shadow root; `aria-valuetext` only with words, `aria-orientation` only when vertical, `aria-label` only with `label`; nothing on the host. Chromium's tree via CDP matches     |
| Every APG key is implemented and tested                                             | Met         | All eight APG keys, with real key events in three engines; Page Up / Page Down and Left / Right implemented by Minnow so every engine agrees (Stage 5)                                                         |
| Focus is visible, never lost, and restored where required                           | Met         | A ring around the slider on `:focus-visible`; one Tab stop where a native range is one (Safari's defaults leave it out, like buttons); nothing is removed while focused                                        |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 9 axe tests (label slot and attribute, value text and hint, vertical, disabled, adornments, dark, RTL, a labelled group with formatters); axe on the nine docs examples in light and dark: no violations       |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `slider-example.html` are ready; every result cell is empty. The iOS swipe check decides whether the native choice did its job (APG warning)                                             |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | Tokens throughout; the thumb edge falls back to the global `--minnow-scale-border-width-2` (decision K). Nine parts and 18 tokens documented; forced colors, RTL, vertical tested; no motion                   |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Form behavior: submit, reset, restore, decimals, custom validity (Stage 7). The plain-HTML test page is run in Stage 9                                                                                         |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json` (regenerates identically); nine examples cover range and step, value text, adornments, events, vertical, disabled, RTL, tokens                                     |
| No breaking change without a changelog entry                                        | Met         | New component; `.changeset/slider.md` (minor), including the shared range model                                                                                                                                |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a new Slider row and three notes in the All (testing) row                                                                                                      |

**Also open for the reviewer to accept:** the `header` part (Stage 4).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `slider-example.html` in the repository root was generated on 2026-11-30 from the nine
   examples in `slider.docs.md`, in order. Each example has an `<h2>` label under the page's
   `<h1>`, and a "Start here" field at the top gives Tab a fixed starting point. If the docs
   examples change, regenerate it the same way. The build agent couldn't serve this page (local
   servers are blocked for it), so open it once and check that the sliders render; the same
   examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/slider-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Screen readers word sliders
differently ("slider", "adjustable", "track bar"), so record exactly what is spoken. A row passes
when the name, the role, and the value (or the words for it) are conveyed, and each change is
spoken. Extra or wrong includes:

- the value read twice (the slider's value and the visible value)
- a number read where words are given (`value-text`, `valueFormatter`)
- the icons at the ends read
- a key that changes nothing (at an end) announcing a change

### Scenarios (same for every pairing)

| #   | Element (example)                                    | Must convey                                                                                                       |
| --- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| S1  | "default": move to the slider                        | "Volume", slider, 40 (or 40%); the visible "40" not read again                                                    |
| S2  | "default": Right Arrow twice, Left Arrow once        | Each change spoken: 41, 42, 41                                                                                    |
| S3  | "range": Page Up, Page Down, End, Home               | "Zoom (%)", 100; then 120, 100, 200, 50                                                                           |
| S4  | "value-text": move to it; Up Arrow                   | "How likely are you to recommend us?", slider, "4 of 5", hint "1 is not at all, 5 is very likely."; then "5 of 5" |
| S5  | "value-text": at 5, Up Arrow again                   | Nothing new is announced, or the same "5 of 5" (no change)                                                        |
| S6  | "adornments": move to it                             | "Brightness", slider, 70; the sun icons are not read                                                              |
| S7  | "events": move to it; Up Arrow                       | "Text size", slider, "16 pixels"; then "17 pixels"                                                                |
| S8  | "vertical": move into the group; to "Bass"; Up Arrow | Group "Equalizer"; "Bass", slider, vertical (if the screen reader says orientation), 3; then 4                    |
| S9  | "disabled": move to it                               | "Alarm volume", slider, unavailable/dimmed, 30, hint "Turn on alarms to change this."; not reachable by Tab       |
| S10 | "rtl": move to it; Right Arrow                       | "مستوى الصوت" (Arabic voice if installed), "٣٠٪"; Right Arrow lowers the value                                    |
| S11 | "theming": move to it                                | "Progress goal", slider, 65                                                                                       |
| S12 | Tab from "Start here" through the page               | One stop per enabled slider (on Safari, only with "Press Tab to highlight each item" on)                          |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves to each slider (NVDA switches to
focus mode on a slider); in browse mode, `H` moves to each example's heading.

| #   | Steps                                                      | Actual announcement | Result |
| --- | ---------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                  |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                          |                     |        |
| S3  | `Tab` to "Zoom (%)"; `Page Up`, `Page Down`, `End`, `Home` |                     |        |
| S4  | `Tab` to the rating slider; `Up Arrow`                     |                     |        |
| S5  | `Up Arrow` again                                           |                     |        |
| S6  | `Tab` to "Brightness"                                      |                     |        |
| S7  | `Tab` to "Text size"; `Up Arrow`                           |                     |        |
| S8  | `Tab` to "Bass"; `Up Arrow`                                |                     |        |
| S9  | Browse mode: `H` to "Example: disabled"; `Down Arrow`      |                     |        |
| S10 | `Tab` to the Arabic slider; `Right Arrow`                  |                     |        |
| S11 | `Tab` to "Progress goal"                                   |                     |        |
| S12 | Click "Start here"; `Tab` repeatedly to the end            |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row). `VO` = `Control+Option`;
VoiceOver adjusts a slider with `VO+Up Arrow` / `VO+Down Arrow` when interacting, or the plain
arrow keys once it is focused.

| #   | Steps                                                      | Actual announcement | Result |
| --- | ---------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                  |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                          |                     |        |
| S3  | `Tab` to "Zoom (%)"; `Page Up`, `Page Down`, `End`, `Home` |                     |        |
| S4  | `Tab` to the rating slider; `Up Arrow`                     |                     |        |
| S5  | `Up Arrow` again                                           |                     |        |
| S6  | `Tab` to "Brightness"                                      |                     |        |
| S7  | `Tab` to "Text size"; `Up Arrow`                           |                     |        |
| S8  | `Tab` to "Bass"; `Up Arrow`                                |                     |        |
| S9  | `VO+Right Arrow` to "Alarm volume"                         |                     |        |
| S10 | `Tab` to the Arabic slider; `Right Arrow`                  |                     |        |
| S11 | `Tab` to "Progress goal"                                   |                     |        |
| S12 | Click "Start here"; `Tab` repeatedly to the end            |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move; on a slider, swipe
up to increase and down to decrease (VoiceOver says "adjustable"). This is the check the APG
pattern warns about for ARIA sliders: a native range should adjust here. There is no Tab: S3's
Page keys and S12 are "n/a".

| #   | Steps                                                     | Actual announcement | Result |
| --- | --------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Volume"                                         |                     |        |
| S2  | Swipe up twice, down once                                 |                     |        |
| S3  | Swipe to "Zoom (%)"; swipe up and down (Page keys: "n/a") |                     |        |
| S4  | Swipe to the rating slider; swipe up                      |                     |        |
| S5  | Swipe up again                                            |                     |        |
| S6  | Swipe to "Brightness"                                     |                     |        |
| S7  | Swipe to "Text size"; swipe up                            |                     |        |
| S8  | Swipe to "Bass"; swipe up                                 |                     |        |
| S9  | Swipe to "Alarm volume"; swipe up (nothing should change) |                     |        |
| S10 | Swipe to the Arabic slider; swipe up                      |                     |        |
| S11 | Swipe to "Progress goal"                                  |                     |        |
| S12 | n/a on touch (record "n/a")                               |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                        | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each slider: label and value above, a thin track with the fill up to a round thumb; the same in every browser; light and dark themes                |        |      |         |                |              |
| Pointer            | Dragging the thumb moves it smoothly and updates the value; pressing on the track jumps there; the text-size preview follows while dragging         |        |      |         |                |              |
| Touch              | iOS: dragging the thumb with a finger works; the page doesn't scroll sideways while dragging. Others: "n/a"                                         |        |      |         |                |              |
| Keys               | Arrows one step, Page Up / Page Down a tenth (Zoom: 20), Home / End to the ends                                                                     |        |      |         |                |              |
| Direction          | Arabic slider: Right Arrow lowers the value, Left raises it. Vertical sliders: Up and Right raise, Down and Left lower                              |        |      |         |                |              |
| Focus ring         | Tabbing to a slider draws a ring around it (Safari: with "Press Tab to highlight each item" on)                                                     |        |      |         |                |              |
| Vertical           | The equalizer stands up, minimum at the bottom, fill from the bottom to the thumb                                                                   |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Track edge, fill, thumb, and focus ring visible in system colors. Others: record "n/a" |        |      |         |                |              |
| RTL                | The Arabic slider's fill grows from the right                                                                                                       |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: sliders fill the width, never narrower than 10rem, nothing overflows sideways         |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Later changes (2026-11-30): a visible `label`

The `label` attribute is now the visible label, as plain text, instead of an invisible name
(CLAUDE.md section 6, Labels, approved 2026-11-30). It is the label slot's fallback content, so
the slot, for markup, wins when both are set, and either way the same element names the
control: the shadow `<label for>`; `hide-label` hides the label, not the visible value. `aria-label` is no longer set. The new `hide-label` attribute hides the label
visually and keeps it as the name. Tests changed and added for both; docs examples that meant an
invisible name now add `hide-label`. Chromium's tree (CDP) names the control from the fallback
text, and with `hide-label`.

## Later changes (2026-11-30): a `hint` attribute

A `hint` attribute gives the hint as plain text (CLAUDE.md section 6, Hints, approved
2026-11-30). It is the `hint` slot's fallback content, so the slot, for markup, wins when both are
set, and either way the same element is shown and describes the slider. Three tests: the attribute
shown and describing, the slot winning (and no hint with neither), and setting or clearing it
later.

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Name.** **`label` slot, or `label` attribute (which wins)**, as Input and Select.
- **B. Value type.** **Numbers** for `value`, `min`, `max`, `step` (a slider's value is a number;
  native `value` is a string, `valueAsNumber` the number). Alternative: strings, as native.
- **C. Page Up / Page Down.** **`page-step`, default a tenth of the range rounded to a whole
  number of steps (at least one)**: 0–100 by 1 moves 10. Alternative: always ten steps.
- **D. Arrow direction.** **Up always increases and Down decreases; Left and Right follow the
  track: in right-to-left, Right decreases (the thumb moves right, toward the minimum); in
  vertical, Right increases.** Matches Chromium (and Firefox in RTL); Minnow fixes WebKit (RTL)
  and Firefox and WebKit (vertical). Alternative: APG's table literally (Right always
  increases), which moves the thumb against the arrow in RTL.
- **E. Value text.** **`value-text` for fixed words, and a `valueFormatter` function property
  for words that follow the value**; either becomes `aria-valuetext` and the visible value.
  Alternative: `value-text` only, updated by the author on every `input`.
- **F. Visible value.** **Shown by default at the inline end of the label row (as Meter),
  `hide-value` to hide it**; hidden from screen readers. Alternative: hidden by default; or a
  bubble on the thumb (later).
- **G. Tick marks.** **Later.**
- **H. Vertical.** **Now, with `orientation="vertical"`** (native `writing-mode`; the minimum at
  the bottom). Alternative: later.
- **I. Adornments and hint.** **`start`, `end`, and `hint` slots**, as Input. Alternative: label
  only.
- **J. Events.** **Native `input` passes through; `change` re-dispatched on the host; Minnow's
  own key handling fires both, like native.** No `minnow-` events.
- **K. Thumb edge width.** **Fall back to the global `--minnow-scale-border-width-2`** (CLAUDE.md
  4 asks for a semantic fallback; none exists for a 2px edge). Alternative: add a semantic
  `--minnow-border-width-strong` token for this and later components.
