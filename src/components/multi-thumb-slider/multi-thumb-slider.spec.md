# `minnow-multi-thumb-slider` specification

**Status:** Stage 8 done 2026-11-30 (docs page, site entry, changeset; examples checked in the docs site); Stage 9 plan and test page (`multi-thumb-slider-example.html`) written 2026-11-30, manual results pending; Stage 10 dry run 2026-11-30 (one item open: Stage 9); section 5 updated 2026-11-30
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–L, each the
recommended option). Requested the same day ("build multi thumb slider"); backlog row 21, next
after Slider (20), which it builds on.

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit: two `<input type="range">` (0–100) stacked in one 400px box, `appearance: none`, the
inputs `pointer-events: none` and the thumbs (`::-webkit-slider-thumb`, `::-moz-range-thumb`)
`pointer-events: auto`, dragged with the mouse; plus a range with `min` equal to `max`, and one
whose `max` was lowered below its value and raised again. Scripts: the session scratchpad
(`multi-probe.mjs`, `multi-probe2.mjs`).

## APG pattern link

- Pattern: [Slider (Multi-Thumb)](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/)
  (read 2026-11-30 in the browser; the fetch proxy blocks w3.org). It "implements the Slider
  Pattern but includes two or more thumbs"; everything in `slider.spec.md` about one thumb
  applies to each thumb here.
- Example read: [Horizontal Multi-Thumb Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/examples/slider-multithumb/)
  (a hotel price range, $0–$400, thumbs at $100 and $250). What it shows:
  - two `role="slider"` thumbs, each `tabindex="0"`, each with its own `aria-label` that names
    the whole control ("Hotel Minimum Price in US dollars", "Hotel Maximum Price in US dollars");
    the visible heading above is not referenced, and there is no `group` role;
  - dependent bounds: the minimum thumb's `aria-valuemax` is the maximum thumb's value (250),
    and the maximum thumb's `aria-valuemin` is the minimum thumb's value (100); the thumbs never
    pass each other;
  - each value shown next to its thumb, moving with it, "so people with a small field of view
    (e.g., due to magnification) can easily see the value";
  - the focus ring drawn around the thumb and its value; strokes in `currentColor` for high
    contrast;
  - Page Up / Page Down move ten steps.
- The pattern's rules, beyond one slider's:
  - "When the range ... of another slider is dependent on the current value of a slider, the
    values of `aria-valuemin` or `aria-valuemax` of the dependent sliders are updated when the
    value changes."
  - "The tab order remains constant regardless of thumb value and visual position."
  - Thumbs that may pass each other (independent values) are allowed; thumbs that may not
    (a minimum and a maximum) are the common case.
- The same touch warning as Slider: touch screen readers may not adjust an ARIA slider.
- Native element: **none** for two thumbs. Each thumb can be a native `<input type="range">`,
  which brings the `slider` role, value, bounds, keys, dragging, and touch screen reader
  adjustment (Slider decision A).
- What two stacked native ranges do (**measured**, the same in all three engines):
  - With the inputs ignoring the pointer and only their thumbs taking it, either thumb can be
    dragged, including the one underneath.
  - Pressing the track away from a thumb does nothing: click-to-jump is lost.
  - Setting a range's `max` below its value clamps the value at once, with no `input` or `change`
    event. Raising `max` again: Chromium and Firefox keep the clamped value; WebKit restores the
    value from the `value` attribute (a divergence, harmless if Minnow always sets `value`).
  - A range with `min` equal to `max` holds its value; arrow keys, Home, and End change nothing
    and fire no events.
  - Chromium's tree (CDP) reports each range's `valuemin` and `valuemax` from its `min` and `max`
    attributes, so dependent bounds can be native attributes.
  - With each input's `min` / `max` set to the other thumb's value and each input sized to its
    own sub-range (the lower input from the track start to the upper thumb, the upper input from
    the lower thumb to the track end), a mouse at the position computed for the whole track gave
    exactly the expected value, and a thumb dragged past the other stopped at it (natively, with
    no flicker).
  - When the two thumbs hold the same value, the upper input's thumb is on top and is the one
    grabbed: dragging left moved nothing (its `min` is the lower value), dragging right moved it.

## Deviations (settled in Stage 2)

| Deviation                                                                                          | Reason                                                                                                                                             | Source / evidence                |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Two native `<input type="range">` instead of ARIA `slider`s                                        | CLAUDE.md 3.2; touch screen readers adjust a native range (the pattern's warning); keys, dragging, and bounds come from the platform, as in Slider | Slider decision A; **measured**  |
| Page Up / Page Down and the arrow direction handled by Minnow                                      | Same engine gaps as Slider (one step; RTL and vertical arrows differ)                                                                              | CLAUDE.md section 5, Slider row  |
| The track pressed away from a thumb moves the nearer thumb                                         | The stacked inputs lose native click-to-jump (**measured**); a single native range has it                                                          | **measured**                     |
| Two thumbs only, which never pass each other                                                       | The common case (a minimum and a maximum, APG's example); independent or three-plus thumbs have no request yet                                     | APG pattern text                 |
| Horizontal only                                                                                    | Decision H: no request, and the sub-range layout would need Slider's vertical engine fixes twice                                                   | Decision H; docs, Known limits   |
| A track press focuses the moved thumb in WebKit too, where a native range isn't focused by a click | So keys can follow a click in every engine; native thumb drags keep native focus                                                                   | Stage 5; Stage 9 checks it       |
| `change` passed on only after an `input`                                                           | Firefox fires a native `change` with no `input` on a key that changes nothing after a script set the value (measured); no other engine does        | Stage 5; Slider has the same fix |

## Roles, states, and properties

Per thumb, on its shadow `<input type="range">` (branch A, as Slider). Proposed group: see
"Semantics placement decision".

| Item             | Lower thumb                       | Upper thumb              | Driven by                                            | APG requirement                                                     |
| ---------------- | --------------------------------- | ------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------- |
| Role             | `slider` (native)                 | `slider` (native)        | native                                               | "role slider" on each thumb                                         |
| Value            | the low value                     | the high value           | two value properties (Stage 2)                       | `aria-valuenow`                                                     |
| Minimum          | the slider's `min`                | **the low value**        | native `min`, updated on every change                | `aria-valuemin`, dependent                                          |
| Maximum          | **the high value**                | the slider's `max`       | native `max`, updated on every change                | `aria-valuemax`, dependent                                          |
| Value text       | words for the low value           | words for the high value | a formatter (as Slider's `valueFormatter`)           | `aria-valuetext` when the number isn't clear                        |
| Name             | e.g. "Price, minimum"             | e.g. "Price, maximum"    | the label plus a per-thumb word (Stage 2)            | `aria-labelledby` / `aria-label` on each thumb                      |
| Orientation      | horizontal / vertical             | same                     | `orientation` (Stage 2: whether to support vertical) | `aria-orientation` when vertical                                    |
| Disabled         | disabled                          | disabled                 | `disabled`, a disabled fieldset                      | not in APG; native                                                  |
| Group (proposed) | the whole control, named by label |                          | Stage 2                                              | not required; related sliders in a named group (Slider docs advice) |

## Keyboard

Each thumb has Slider's keys (`slider.spec.md`, Keyboard); the same Minnow handling of Page Up /
Page Down and of Left / Right in RTL and vertical applies.

| Key               | Action (on the focused thumb)                                  | Provided natively?         | Test    |
| ----------------- | -------------------------------------------------------------- | -------------------------- | ------- |
| Right Arrow       | Increase one step (Slider's direction rule)                    | Yes, LTR horizontal        | Stage 5 |
| Up Arrow          | Increase one step                                              | Yes                        | Stage 5 |
| Left Arrow        | Decrease one step                                              | Yes, LTR horizontal        | Stage 5 |
| Down Arrow        | Decrease one step                                              | Yes                        | Stage 5 |
| Home              | Lower thumb: the slider's minimum; upper thumb: the low value  | Yes (its native `min`)     | Stage 5 |
| End               | Lower thumb: the high value; upper thumb: the slider's maximum | Yes (its native `max`)     | Stage 5 |
| Page Up           | Increase by the page step, stopping at the other thumb         | **No** (one step natively) | Stage 5 |
| Page Down         | Decrease by the page step, stopping at the other thumb         | **No**                     | Stage 5 |
| Tab / Shift + Tab | Lower thumb, then upper thumb, whatever their values           | Yes (DOM order)            | Stage 5 |

A key at a thumb's limit (the other thumb's value) changes nothing and fires nothing (native, as
the `min` = `max` measurement shows).

## Focus rules

- Two Tab stops: the lower thumb, then the upper thumb (APG: constant order). `delegatesFocus`
  sends `focus()` to the lower thumb.
- Pointer: pressing a thumb grabs it; pressing the track moves the nearer thumb there and focuses
  it (Minnow, since stacking loses this). When both thumbs hold the same value, the drag direction
  picks the thumb (left or down: the lower; right or up: the upper), because natively the top one
  is grabbed and may not be able to move (**measured**).
- Removal: nothing inside is removed while focused.
- Disabled while focused: native behavior (CLAUDE.md 3.5 exception).
- Indicator: `:focus-visible` ring around the focused thumb (APG: around the thumb and its
  value), 3:1.

## Flagged risks

| Source (section 5 row or "new")     | Difficulty                                                                                                                                     | Mitigation                                                                                                                                                                                                                                                             | Status                  |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Slider (whole row)                  | Page keys, arrow direction in RTL and vertical, engine pseudo-elements, the fill, Safari's Tab and click focus on a range                      | Reuse Slider's handling; move its key logic into a shared internal module (CLAUDE.md Stage 5: shared controllers, not one-off logic) and keep Slider's tests green                                                                                                     | Done                    |
| new: dependent bounds and geometry  | APG wants each thumb's bounds to follow the other's value; a native `min` / `max` change re-scales that input's track, so its thumb would jump | Size each input to its own sub-range (**measured**: exact, and a thumb stops at the other natively). Alternative: full-width inputs clamped in `input` handlers, with the full range exposed as bounds (an APG deviation, and a dragged thumb flickers past the other) | Done (Stage 5)          |
| new: thumb pointer hits             | Stacked inputs: only one can take a pointer at each point                                                                                      | Inputs ignore the pointer and thumbs take it (**measured** in three engines)                                                                                                                                                                                           | Done                    |
| new: click-to-jump lost             | Pressing the track away from a thumb does nothing (**measured**)                                                                               | A `pointerdown` on the track moves the nearer thumb there and starts dragging it                                                                                                                                                                                       | Done (decision I)       |
| new: equal values                   | Overlapping thumbs: the top one is grabbed and may not move the way the user drags (**measured**)                                              | Pick the thumb by the first movement's direction; Stage 5 tests both directions                                                                                                                                                                                        | Done (decision I)       |
| new: `max` lowered then raised      | WebKit restores the `value` attribute; Chromium and Firefox keep the clamped value (**measured**)                                              | Minnow sets each input's `value` property after every bounds change, so the attribute never decides                                                                                                                                                                    | Done                    |
| new: thumb names                    | Each thumb needs its own name, and a name that still makes sense when reached alone (APG's labels name the whole control)                      | Stage 2: the label plus a per-thumb word ("minimum", "maximum"), changeable for other languages and meanings                                                                                                                                                           | Done (decision C)       |
| new: two values in one form control | One form-associated host submits two values                                                                                                    | Stage 2: `setFormValue()` with a `FormData` (two named entries) or the same name twice, as `<select multiple>`; reset and restore both                                                                                                                                 | Done (decision E)       |
| new: minimum distance               | Some ranges need a gap (at least one night, at least $10)                                                                                      | Stage 2: optional; with it, each thumb's bound is the other's value minus or plus the gap                                                                                                                                                                              | Done (decision F)       |
| new: visible values                 | Two values to show; APG's example moves each with its thumb                                                                                    | Stage 2: the pair beside the label ("$100 – $250"), as Slider shows one value; hidden from screen readers                                                                                                                                                              | Done (decision G)       |
| new: vertical                       | Sub-range sizing on the block axis, with Slider's vertical track fix                                                                           | Stage 2: support it (Slider does) or leave it out of the first version                                                                                                                                                                                                 | Decided: later (H)      |
| new: touch screen readers           | APG's warning                                                                                                                                  | Native inputs; Stage 9 on iOS VoiceOver (swipe up and down on each thumb)                                                                                                                                                                                              | Verify                  |
| new: thumb target size              | WCAG 2.5.8: 24 × 24; two thumbs close together                                                                                                 | Thumbs at least 24px (Slider's token); when they overlap, the direction rule above decides                                                                                                                                                                             | Done                    |
| All (IDREFs)                        | Label and inputs must share a tree                                                                                                             | Label, group, and inputs in one shadow root                                                                                                                                                                                                                            | Done                    |
| All (testing)                       | CDP doesn't report `aria-valuetext`                                                                                                            | Assert the attribute in the DOM; confirm in Stage 9                                                                                                                                                                                                                    | Done (Stage 9 confirms) |
| All form-associated                 | `formDisabledCallback` before the first render                                                                                                 | `fieldset-disabled.ts` in `willUpdate`                                                                                                                                                                                                                                 | Done                    |
| Checkbox, Switch (events)           | `change` is not composed                                                                                                                       | Re-dispatch `change` on the host after either thumb's `change`; `input` passes through                                                                                                                                                                                 | Done                    |
| Description controller              | `<minnow-tooltip for>` on the slider                                                                                                           | `[descriptionTarget]()` returns the focused thumb's input, or the group (Stage 2)                                                                                                                                                                                      | Done (decision K)       |
| Forced colors (Card row)            | Engine and author shadows                                                                                                                      | As Slider: system colors, `box-shadow: none` set directly                                                                                                                                                                                                              | Done                    |

## Semantics placement decision (option 1 chosen, decision D)

- Branch: **A, native elements in the shadow root**, twice: two shadow
  `<input type="range">`, each carrying its own role, value, dependent bounds, value text, and
  name. Nothing on the host but what the group needs.
- Group: the two thumbs belong together, and screen readers announce a group's name when focus
  enters it. Options for Stage 2:
  1. A shadow `<fieldset>` with the `label` slot in its `<legend>` (native group; Native before
     ARIA), each thumb named only by its word ("Minimum").
  2. The group role on the host through `ElementInternals`, named by the label.
  3. No group (APG's example): each thumb's name carries the whole label ("Price, minimum").
     Recommended: 1, with each thumb's name still including the label (as option 3), because
     screen readers don't always announce a group when focus moves straight into it (**verify** in
     Stage 9).
- Description: the `hint` slot describes both thumbs (as Slider's hint).
- Cross-tree relationships: none.

## API (approved 2026-11-30)

Element `<minnow-multi-thumb-slider>`, class `MinnowMultiThumbSlider` (decision A), in
`src/components/multi-thumb-slider/`. Form-associated through `FormControlMixin(LitElement)`, with
`delegatesFocus` (focus goes to the lower thumb). Everything not listed here works as in
`<minnow-slider>`.

### Properties and attributes

| Property                                                          | Attribute                  | Type                                                   | Default              | Reflects | Native equivalent | Description                                                                                                     |
| ----------------------------------------------------------------- | -------------------------- | ------------------------------------------------------ | -------------------- | -------- | ----------------- | --------------------------------------------------------------------------------------------------------------- |
| `lowerValue`                                                      | none                       | `number`                                               | `defaultLowerValue`  | n/a      | none              | Live low value: in range, on a step, never above `upperValue − minGap`. Setting it fires no events (decision B) |
| `upperValue`                                                      | none                       | `number`                                               | `defaultUpperValue`  | n/a      | none              | Live high value, never below `lowerValue + minGap`                                                              |
| `defaultLowerValue`                                               | `lower-value`              | `number`                                               | `min`                | Yes      | none              | Starting low value, restored on form reset                                                                      |
| `defaultUpperValue`                                               | `upper-value`              | `number`                                               | `max`                | Yes      | none              | Starting high value, restored on form reset. Both defaults together select the whole range (decision B)         |
| `min`, `max`, `step`                                              | same                       | `number`                                               | `0`, `100`, `1`      | Yes      | `input.min` …     | As Slider                                                                                                       |
| `pageStep`                                                        | `page-step`                | `number \| undefined`                                  | a tenth of the range | No       | none              | As Slider; Page Up / Page Down stop at the other thumb                                                          |
| `minGap`                                                          | `min-gap`                  | `number`                                               | `0`                  | Yes      | none              | Smallest distance between the values, snapped to a whole number of steps (decision F). `0` lets the thumbs meet |
| `lowerLabel`                                                      | `lower-label`              | `string`                                               | `'Minimum'`          | No       | none              | The low thumb's own word, added to the label in its name ("Price Minimum") (decision C)                         |
| `upperLabel`                                                      | `upper-label`              | `string`                                               | `'Maximum'`          | No       | none              | The high thumb's own word                                                                                       |
| `valueFormatter`                                                  | none                       | `(value: number, thumb: 'lower' \| 'upper') => string` | none                 | n/a      | none              | Words for a value ("$100"); becomes that thumb's `aria-valuetext` and the visible value (decision G)            |
| `hideValue`                                                       | `hide-value`               | `boolean`                                              | `false`              | Yes      | none              | Hides the visible values                                                                                        |
| `label`                                                           | `label`                    | `string \| undefined`                                  | none                 | No       | none              | Name when there is no visible label: names the group and starts each thumb's name                               |
| `name`                                                            | `name`                     | `string`                                               | `''`                 | Yes      | `name`            | Submits both values under this name, low first (decision E)                                                     |
| `lowerName`, `upperName`                                          | `lower-name`, `upper-name` | `string \| undefined`                                  | none                 | No       | none              | Submit that value under its own name instead (`min_price`, `max_price`) (decision E)                            |
| `disabled`                                                        | `disabled`                 | `boolean`                                              | `false`              | Yes      | `disabled`        | Both thumbs; a disabled fieldset disables it                                                                    |
| `form`, `labels`, `validity`, `validationMessage`, `willValidate` | none                       | as native                                              |                      | n/a      | same              | From the shared mixin; always valid                                                                             |

Methods: `stepUp(thumb, n = 1)` and `stepDown(thumb, n = 1)` (`thumb` is `'lower'` or `'upper'`;
no events); `setValues(lower, upper)` sets both at once, so a new pair never clamps against the
old one (`[200, 300]` after `[0, 100]` would otherwise stop the low value at 100); `focus()` (the
lower thumb), `blur()`, `checkValidity()`, `reportValidity()`, `setCustomValidity()`.

Not in this version: vertical orientation (decision H), thumbs that pass each other, three or
more thumbs, tick marks, a value bubble on each thumb.

### Events

| Event                      | Detail    | Cancelable | Fired when                                                                                                     |
| -------------------------- | --------- | ---------- | -------------------------------------------------------------------------------------------------------------- |
| `input` (native)           | `Event`   | No         | Passes through from either thumb as its value changes; dispatched by Minnow for its own keys and track presses |
| `change`                   | `Event`   | No         | Re-dispatched on the host after either thumb's `change` (not composed)                                         |
| `focus`, `blur`, `keydown` | as native | as native  | Pass through or retarget                                                                                       |

A listener reads `lowerValue` and `upperValue`; which thumb moved isn't in the event (native
events carry no detail). No `minnow-` events; none for changes in code.

### Slots

| Slot    | Purpose                                    | Notes                                       |
| ------- | ------------------------------------------ | ------------------------------------------- |
| `label` | Visible label                              | Inside the shadow `<legend>` (decision D)   |
| `hint`  | Instructions or what the ends mean         | Describes both thumbs; hidden when empty    |
| `start` | Before the track (an icon for the low end) | As Slider: decorative content `aria-hidden` |
| `end`   | After the track                            | As Slider                                   |

### Parts

| Part             | Element                            | Description                                                                              |
| ---------------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `base`           | `<fieldset>`                       | Root: the group (decision D)                                                             |
| `label`          | `<legend>` around the `label` slot | Visible label                                                                            |
| `value`          | `<output aria-hidden="true">`      | The visible pair ("$100 – $250"), hidden from screen readers                             |
| `track`          | `<div>`                            | Row holding `start`, the rail and thumbs, and `end`                                      |
| `rail`           | `<div>`                            | The drawn track and the fill between the thumbs (the inputs' own tracks are transparent) |
| `lower`, `upper` | `<input type="range">`             | The two native sliders; thumbs drawn through engine pseudo-elements, as Slider           |
| `start` / `end`  | `<span>` around each slot          | Adornment areas; hidden when empty                                                       |
| `hint`           | `<div>` around the `hint` slot     | Hint text                                                                                |

### Tokens

Every Slider token has a `--minnow-multi-thumb-slider-*` twin with the same role (track size,
track background and border, fill, thumb size, background, border color and width, minimum
size, minimum inline size, gap, value and hint colors, disabled color, focus ring). Each falls
back to **Slider's token, then Slider's semantic fallback**, so theming Slider themes both
(decision L):

```css
--minnow-multi-thumb-slider-fill: var(--minnow-slider-fill, var(--minnow-color-action-bg));
```

Forced colors, RTL (the fill and the low thumb at the inline start), and motion (none) as Slider.

### Form behavior

- Value: a `FormData` passed to `setFormValue()`: two entries under `name` (low first), or under
  `lower-name` / `upper-name` when set; nothing while disabled or without any name. Restore
  state: `"low,high"`.
- Reset: `setValues(defaultLowerValue, defaultUpperValue)`. Restore: the saved pair, clamped,
  stepped, and ordered.
- Validity: always valid; `setCustomValidity()` works (anchored to the lower thumb).
- Disabled fieldset: `fieldset-disabled.ts`.

### Semantics (decision D)

- Shadow `<fieldset part="base">` with `<legend part="label">` around the `label` slot (or the
  `label` attribute's text): a native group named by the label.
- Each thumb: `aria-labelledby` pointing at the legend and at its own visually hidden word
  (`lowerLabel` / `upperLabel`), all in the shadow root: "Price Minimum". The thumb's native
  `min` / `max` carry the dependent bounds; `aria-valuetext` from `valueFormatter`.
- Both thumbs are described by the hint and by a `<minnow-tooltip>` on the slider (decision K).

## Stage 3 results (2026-11-30)

- **Files:** `multi-thumb-slider.ts` (`MinnowMultiThumbSlider`, registered as
  `minnow-multi-thumb-slider`), `multi-thumb-slider.styles.ts` (host display and `[hidden]`
  only), `multi-thumb-slider.test.ts` (one smoke test). Exported from `src/index.ts` (with the
  `MinnowMultiThumbSliderThumb` type) and as `minnow/multi-thumb-slider` in `package.json`.
- **Class:** every property in the API table, typed, with JSDoc for the manifest (`@attr`,
  `@slot`, `@fires`, `@csspart`; the `@cssprop` list comes with the tokens in Stage 6). The value
  model is in place, since the typed `lowerValue` / `upperValue` need it: each value is sanitized
  like a native range, the pair is ordered, `min-gap` is snapped up to whole steps (never wider
  than the range), setting one value clamps it against the other, and `setValues()` sets both
  first. `formValue()` builds the `FormData` (decision E) with the restore state `"low,high"`.
  Render: the empty `<fieldset part="base">`.
- **Shared code (decision J, first part):** Slider's two number-attribute converters
  (`numberOr`, `optionalNumber`) moved from `slider.ts` into `src/internal/range.ts`; Slider
  imports them from there. Its 59 tests still pass in all three engines.
- **Checks:** `npm run typecheck` clean; ESLint clean; `npm run build` emits
  `dist/components/multi-thumb-slider/`; the smoke test (registers, renders the group, starts
  with the whole range, 0–100) passes in Chromium, Firefox, and WebKit.

## Stage 4 results (2026-11-30)

- **Rendered:** a shadow `<fieldset part="base">` whose first child is `<legend part="label">`
  around the `label` slot (or the `label` attribute's text, visually hidden, which wins over the
  slot; the legend is hidden when there is neither); the visible pair in
  `<output part="value" aria-hidden="true">`; the track row with `start`, `<div part="rail">`
  holding the two `<input type="range">` (`part="lower"`, `part="upper"`), and `end`; the hint.
  The fieldset carries `--_lo` / `--_hi` (each value's place in the range) for Stage 6.
- **Names:** each thumb has `aria-labelledby="legend lower-word"` (or `upper-word`), two hidden
  spans in the same shadow root holding `lower-label` / `upper-label`, so the words are read only
  as part of the names (decision C).
- **Dependent bounds:** the low thumb's native `min` / `max` are `min` and the high value minus
  the gap; the high thumb's are the low value plus the gap and `max`. They follow every change.
- **Value text:** `valueFormatter(value, thumb)` → each thumb's `aria-valuetext` and the visible
  pair ("$100 – $250").
- **Descriptions (decision K):** the hint describes both thumbs. The description controller's
  hook may now return several elements: `resolveDescriptionTargets()` and
  `addDescriptionToAll()` are new, `addDescription()` / `resolveDescriptionTarget()` return the
  first (every existing caller is unchanged), and Tooltip keeps and releases every target.
- **Disabled:** both thumbs and the fieldset; a disabled ancestor fieldset too.
- **Events (needed for the values to follow the user):** a thumb's `input` updates its value;
  its `change` is re-dispatched on the host (as Slider). Keys come in Stage 5.
- **Chromium tree (CDP):** `group "Price"`, then `slider "Price Minimum"` (value 100, min 0,
  max 250, described "Per night") and `slider "Price Maximum"` (value 250, min 100, max 400);
  with `label="Nights"`, `min-gap="1"`, and the words "Check-in" / "Check-out": `group "Nights"`,
  `slider "Nights Check-in"` (max 13) and `slider "Nights Check-out"` (min 2); disabled: both
  sliders `disabled=true`. The visible values and the hidden words don't appear as text in the
  tree. `aria-valuetext` isn't reported by CDP (CLAUDE.md section 5): asserted in the DOM.
- **Tests (31 in the file, passing in Chromium, Firefox, and WebKit):** the group and legend;
  each thumb's name (slot, attribute, words, no label); hidden words; dependent bounds, with the
  gap and after `setValues()`; value text; the visible pair and `hide-value`; the hint and a
  tooltip describing both thumbs, and the tooltip letting go of both; disabled; no `role` or
  `aria-*` on the host; the value model (sanitizing and ordering, defaults, clamping against the
  other value, `setValues()`, the gap's snapping and repair, `stepUp` / `stepDown`); forms (both
  values under `name`, separate names, nothing without a name or while disabled, reset, restore);
  axe for five variants. Two new description-controller tests cover several targets; Tooltip's
  and Slider's tests still pass; the full suite is 1192 in Chromium and WebKit, Firefox 1191
  and the Slider drag test skipped (background tab).

## Stage 5 results (2026-11-30)

One test per keyboard row (real key events, Chromium, Firefox, and WebKit):

| Key                     | Tests                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Right / Up, Left / Down | One step on either thumb, `input` then `change` each; right-to-left: Right decreases, Left increases                                              |
| At the other thumb      | The thumb stops there; further keys change and fire nothing                                                                                       |
| Home / End              | The thumb's own bounds: the range's ends, or the other thumb's value                                                                              |
| Page Up / Page Down     | The page step (and `page-step`), stopping at the other thumb                                                                                      |
| Minimum gap             | Keys stop the gap short of the other thumb                                                                                                        |
| Modifier keys           | Left alone (not handled, not prevented)                                                                                                           |
| Tab / Shift + Tab       | The low thumb, then the high thumb, then on, even with the thumbs together; where the engine tabs to a range (Safari's defaults don't, as Slider) |

**Pointer (decision I), with the mouse in all three engines:** a thumb pressed on its own drags
natively (`input` as it moves, `change` once); pressing the track moves the nearer thumb there,
focuses it, and keeps dragging it (`change` once at the end); a thumb dragged toward the other
stops at it; with the thumbs together, dragging toward the minimum moves the low thumb and toward
the maximum the high one, including both at the top of the range; right-to-left; a disabled
slider ignores the pointer. `focus()` goes to the low thumb.

**Implementation:**

- **Shared key math (decision J):** `rangeKeyDelta()` in `src/internal/range.ts` gives the change
  for Page Up / Page Down and Left / Right (`null` for the native keys). Slider now uses it too.
  Each thumb's own native `min` / `max` stop it at the other thumb, so a key never passes it.
- **Geometry (pulled forward from Stage 6, needed for the pointer):** the inputs are stacked on
  `[part="rail"]`, each sized to its sub-range from `--_lo-max` / `--_up-min`; the inputs ignore
  the pointer and their thumbs take it. The rail draws the track and the fill; a focus ring is
  drawn around the focused thumb (not its whole input), and the focused input is raised.
- **Pointer:** a `pointerdown` on the rail that isn't on a lone thumb is handled by Minnow
  (`preventDefault()` stops the native drag in all three engines, tested by the thumbs-together
  cases): pointer capture, the value from the pointer's position (thumb size measured from a
  private element sized by the thumb token), the input's value set so it clamps and steps itself,
  and `input` / `change` fired on it as a native drag does.
- **Focus on a track press:** Minnow focuses the moved thumb in every engine. A native range in
  WebKit isn't focused by a click (CLAUDE.md section 5, Slider row), so this differs from native
  there; it is kept so keyboard adjustment can follow a click everywhere (Stage 9 checks it).

**Found and fixed (Slider too):** after Minnow sets a range's value (a Page key, or an arrow in
right-to-left), Firefox fires a native `change`, with no `input`, on the next key that changes
nothing (measured with a plain `<input type="range">`; Chromium and WebKit don't). Both
components now pass `change` on only after an `input`. New tests in both files.

**Test note:** Firefox doesn't drag a native range in a background tab (CLAUDE.md section 5,
testing row). In a full run the native thumb-drag test skips there, as Slider's does; both skip
only when the drag never commits (Slider's condition was widened from "no events": once in
three runs the background range fired `input` without moving far or committing). The file
alone, and with `--concurrency 1`, passes all 50 in Firefox.

**Totals:** 50 tests in the file; Slider 60; full suite 1212 in Chromium and WebKit, Firefox
1210 and the two drag tests skipped.

## Stage 6 results (2026-11-30)

- **Label row:** the visible values moved into the `<legend>`, at the end of the label's row (as
  Slider's header): the legend is a flex row holding the label and the `aria-hidden` output.
  With the `label` attribute, the legend holds that text visually hidden, so the values still
  show; the legend is hidden only with no label and `hide-value`. Names are unchanged (CDP:
  `group "Price"`, `slider "Price Minimum"`; `aria-hidden` content isn't part of a name). The
  `label` part's description now says it holds the values (no part added or renamed).
- **Tokens (decision L):** 17 `--minnow-multi-thumb-slider-*` tokens, each falling back to the
  matching Slider token, then Slider's semantic fallback; all documented with `@cssprop`. No raw
  values: the visually-hidden 1px is the technique, not a theme value (as Copy Button's status).
- **States:** focus (a ring around the focused thumb, drawn on its pseudo-element, the input
  raised), disabled (fill, edges, thumb edges, and text in the disabled color; default cursor),
  forced colors (system colors as Slider; the rail and inputs opt out of the adjustment and
  `box-shadow: none` is set directly, CLAUDE.md section 5, Card row). No hover or active styles,
  as Slider. No motion.
- **RTL:** the fill runs from the right and the low thumb starts there. **Reflow:** the rail keeps
  10rem in a shrink-to-fit row and fills the width otherwise.
- **Contrast** (from the tokens, measured in the tests in light and dark): fill on track and on the
  page, track edge, thumb edge on the page and on the thumb, at least 3:1; label, values, and hint
  at least 4.5:1; the focus ring 3:1. **Target size:** the rail is 24px tall, a 24 × 24 target around
  each thumb; thumbs that meet share one target and the drag direction picks (decision I).
- **Looked at** in Chromium (the browser pane), and in Firefox and WebKit (Playwright screenshots):
  label row, values, the thumb ring after a key, right-to-left, disabled; light and dark in
  Chromium. The ring is on an engine pseudo-element that `getComputedStyle()` can't read, so the
  test checks keyboard focus is `:focus-visible` and the input draws no ring of its own.
- **Tests (12 new, 62 in the file, passing in Chromium, Firefox, and WebKit):** contrast in light
  and dark; the values at the end of the label row; the 24px target and minimum width; each input's
  sub-range geometry and the fractions behind it; the focus ring's raise and focus-visible; disabled
  colors; right-to-left; tokens with Slider's as fallback; forced colors; axe in dark, right-to-left,
  and with adornments and hidden values. Two Stage 4 tests changed with the legend (the label
  attribute's hidden text; a legend that holds only the values).

## Stage 7 results (2026-11-30)

78 tests in `multi-thumb-slider.test.ts`, passing twice in Chromium, Firefox, and WebKit; the full
suite is 1240 in Chromium and WebKit (Firefox 1238 and the two native drag tests skipped in a
background tab).

| Spec row                     | Tests                                                                                                                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Group                        | fieldset and legend; named by the slot, the `label` attribute, or nothing; Chromium tree (Stage 4)                                                                                                                 |
| Role, value                  | two native ranges; values sanitized, ordered, defaults, `setValues()`, setters clamped, `stepUp` / `stepDown`, decimals                                                                                            |
| Minimum, maximum (dependent) | each thumb's native bounds after every change, with the gap, after `min` / `max` / `step` changes, and with `max` below `min`                                                                                      |
| Value text                   | `valueFormatter` → each thumb's `aria-valuetext` and the visible pair                                                                                                                                              |
| Name                         | label plus word for each thumb; `lower-label` / `upper-label`; hidden words                                                                                                                                        |
| Disabled                     | both thumbs and the group; an ancestor fieldset; colors; the pointer ignored                                                                                                                                       |
| Description                  | the hint (also added later) and a tooltip on both thumbs                                                                                                                                                           |
| Keyboard (each row)          | Stage 5 table, plus `input` composed / `change` not composed on the host, and no events for changes in code                                                                                                        |
| Pointer and focus            | Stage 5 list; `focus()`; an external `<label for>` focuses the low thumb where it focuses a native range                                                                                                           |
| Properties and attributes    | number attribute fallbacks; `lower-value` / `upper-value` reflect the defaults only; `min-gap` changes; `page-step` default and `0`                                                                                |
| Form                         | both values under `name`; separate names; nothing without a name or disabled; reset; restore (and a bad state); always valid; custom validity                                                                      |
| Styling                      | Stage 6                                                                                                                                                                                                            |
| axe                          | 11 variants: label slot, label attribute (also with a hint), hint and gap, thumbs together, disabled, dark, RTL, adornments with hidden values, custom words at the range's ends, a formatter with a focused thumb |

**Found:** WebKit doesn't focus a range from its `<label for>` (Safari's defaults, as clicks);
the test compares with a native range in the same engine (CLAUDE.md section 5, Button row).
Nothing else was found.

## Stage 8 results (2026-11-30)

- **JSDoc and manifest:** every public property, attribute, method, event, slot, part, and token
  is documented; `npm run docs:manifest` lists no undocumented members. Public beyond the API
  table, and documented in the docs' API section: `valueTextFor(thumb)`, `effectiveGap`, and
  `effectivePageStep` (Slider has `currentValueText` and `effectivePageStep`).
- **Docs:** `multi-thumb-slider.docs.md` covers usage, "Two thumbs or something else?", eight
  examples (a price range with a formatter and hint, thumb words and a gap, reacting to changes,
  in a form with separate names, icons at the ends, disabled, right-to-left, theming), the keyboard
  table and pointer notes, the API, accessibility notes, known limits, and do/don't.
- **Site:** listed under Form controls after Slider, with an illustration; removed from Planned;
  the home page counts twenty built, thirteen planned. `npm run docs:build` succeeds.
- **Examples checked** on the docs site (Chromium, 1440px): all eight render with the expected
  values ("$100 – $250"); Page Up on the age example's high thumb updated the result line; the form
  example submitted `min_price=50&max_price=300`; axe reports no violations in the examples in
  light or dark.
- **Changeset:** `.changeset/multi-thumb-slider.md` (minor), including Slider's Firefox `change`
  fix and the description controller's several targets.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` 1240 in Chromium and WebKit, Firefox 1238 and the two native drag tests
skipped (background tab); `npm run typecheck` clean; `npm run lint` clean for Minnow's files
(Prettier warns only about `.impeccable/config.json` and `.impeccable/hook.cache.json`, design-tool
files outside the library); `npm run build` succeeds; `npm run docs:manifest` gives the same file
twice.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met (fixed) | APG Slider (Multi-Thumb) pattern and the Horizontal Multi-Thumb example (read 2026-11-30). Three deviations found in the build were missing from the table and are added: horizontal only, focus on a track press in WebKit, `change` only after `input`. The flagged risks' statuses were brought up to date |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Branch A twice: two native ranges in a native `<fieldset>` named by its `<legend>`; `aria-labelledby` (label plus word, same shadow root) and `aria-valuetext` only with a formatter; dependent bounds through native `min` / `max`; nothing on the host (tested). Chromium's tree via CDP matches            |
| Every APG key is implemented and tested                                             | Met         | All eight slider keys on each thumb, with real key events in three engines; Tab order constant (APG); the shared `rangeKeyDelta()` with Slider                                                                                                                                                                |
| Focus is visible, never lost, and restored where required                           | Met         | A ring around the focused thumb, raised over the other; nothing is removed while focused; a track press focuses the thumb it moves; `focus()` goes to the low thumb                                                                                                                                           |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 11 axe variants in three engines; the eight docs examples in light and dark: no violations                                                                                                                                                                                                                    |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `multi-thumb-slider-example.html` are ready; every result cell is empty. The iOS swipe check decides whether each native range adjusts and stops at the other thumb                                                                                                                     |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 17 tokens, each through Slider's then a semantic token (decision L); the 1px visually-hidden technique as Copy Button's; ten parts documented; forced colors and RTL tested; no motion                                                                                                                        |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Form: both values, separate names, reset, restore, validity, decimals, disabled (Stage 7). The plain-HTML test page is run in Stage 9                                                                                                                                                                         |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json`; eight examples cover values with words, gap and words, events, forms, adornments with hidden values, disabled, RTL, tokens                                                                                                                                       |
| No breaking change without a changelog entry                                        | Met         | New component; Slider's Firefox `change` fix and the description controller's several targets are additions, in `.changeset/multi-thumb-slider.md` (minor)                                                                                                                                                    |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a new Multi-Thumb Slider row; Slider's Firefox `change`; two testing notes; the description controller's several targets                                                                                                                                      |

**Also open for the reviewer to accept:** three public read-only helpers beyond the API table
(`valueTextFor()`, `effectiveGap`, `effectivePageStep`; Stage 8).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `multi-thumb-slider-example.html` in the repository root was generated on 2026-11-30 from the
   eight examples in `multi-thumb-slider.docs.md`, in order. Each example has an `<h2>` label
   under the page's `<h1>`; a "Start here" field at the top and an "End here" field at the bottom
   give Tab fixed points. If the docs examples change, regenerate it the same way. The build agent
   couldn't serve this page (local servers are blocked for it), so open it once and check that the
   sliders render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/multi-thumb-slider-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (the scenarios start from the examples' values).

On a Mac keyboard, Page Up is `fn+Up Arrow`, Page Down `fn+Down Arrow`, Home `fn+Left Arrow`,
and End `fn+Right Arrow`.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Screen readers word sliders and
groups differently, so record exactly what is spoken. A row passes when each thumb's name (the
label and its word), its role, and its value (or the words for it) are conveyed, and each change
is spoken. Extra or wrong includes:

- the visible pair ("$100 – $250") read as text, or a value read twice
- "Minimum" or "Maximum" read on its own, outside a thumb's name
- a number read where words are given (`valueFormatter`: "$110", not "110")
- the "Mild" / "Hot" words at the ends read
- a key at a thumb's limit (the other thumb) announcing a change
- the group's name missing everywhere: note it; each thumb's name still carries the label

### Scenarios (same for every pairing)

| #   | Element (example)                                        | Must convey                                                                                                            |
| --- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here" to the low thumb        | Group "Price per night" (if groups are announced); "Price per night Minimum", slider, "$100"; hint "Before taxes."     |
| S2  | "default", low thumb: Right Arrow twice, Left Arrow once | Each change spoken: "$110", "$120", "$110"                                                                             |
| S3  | "default": Tab to the high thumb; Page Down; Home        | "Price per night Maximum", slider, "$250"; then "$210"; then "$110" (Home goes to the low thumb's value)               |
| S4  | "default": Shift + Tab to the low thumb; End; Right      | "$110" (unchanged; End goes to the high thumb's value, now $110); Right Arrow: nothing new (the thumbs meet)           |
| S5  | "gap": Tab to the low thumb; End                         | "Stay Check-in", slider, 3, hint "Nights from today."; End: 6 (one night short of the high thumb's 7)                  |
| S6  | "gap": Tab to the high thumb                             | "Stay Check-out", slider, 7                                                                                            |
| S7  | "events": Tab to "Age Maximum"; Up Arrow                 | "Age Maximum", slider, 40; then 41 (the result line below changes on screen; it isn't announced, as the docs say)      |
| S8  | "form": Tab through both thumbs, "Apply"                 | "Price Minimum" 50, "Price Maximum" 300, "Apply", button                                                               |
| S9  | "adornments": move to the low thumb                      | "Spice level Minimum", slider, 2; "Mild" and "Hot" not read; no visible values to read                                 |
| S10 | "disabled": move to the low thumb (reading mode)         | "Delivery window Minimum", slider, unavailable/dimmed, 20, hint "Pick a delivery date first."; not reachable by Tab    |
| S11 | "rtl": Tab to the low thumb; Right Arrow                 | "السعر الحد الأدنى" (Arabic voice if installed), 20; Right Arrow lowers it to 19                                       |
| S12 | "theming": Tab to the low thumb                          | "Target range Minimum", slider, 30                                                                                     |
| S13 | Reading mode through "default" (no Tab)                  | The group or its legend "Price per night" once; two sliders with their names and values; "Before taxes."; nothing else |
| S14 | Tab from "Start here" to "End here"                      | Two stops per enabled slider, low then high, plus "Apply" and "Reset"; none in "disabled"                              |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves to each thumb (NVDA switches to
focus mode on a slider); in browse mode, `H` moves to each example's heading.

| #   | Steps                                                                    | Actual announcement | Result |
| --- | ------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                                |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                                        |                     |        |
| S3  | `Tab`; `Page Down`; `Home`                                               |                     |        |
| S4  | `Shift+Tab`; `End`; `Right Arrow`                                        |                     |        |
| S5  | `Tab` to "Stay Check-in"; `End`                                          |                     |        |
| S6  | `Tab`                                                                    |                     |        |
| S7  | `Tab` to "Age Maximum"; `Up Arrow`                                       |                     |        |
| S8  | `Tab` through the form example to "Apply"                                |                     |        |
| S9  | `Tab` to "Spice level Minimum"                                           |                     |        |
| S10 | Browse mode: `H` to "Example: disabled"; `Down Arrow`                    |                     |        |
| S11 | `Tab` to the Arabic low thumb; `Right Arrow`                             |                     |        |
| S12 | `Tab` to "Target range Minimum"                                          |                     |        |
| S13 | Browse mode: `H` to "Example: default"; `Down Arrow` to the next heading |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to "End here"               |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row). `VO` = `Control+Option`. Keys
with `fn` as listed under "Test page".

| #   | Steps                                                        | Actual announcement | Result |
| --- | ------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                    |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                            |                     |        |
| S3  | `Tab`; `fn+Down`; `fn+Left`                                  |                     |        |
| S4  | `Shift+Tab`; `fn+Right`; `Right Arrow`                       |                     |        |
| S5  | `Tab` to "Stay Check-in"; `fn+Right`                         |                     |        |
| S6  | `Tab`                                                        |                     |        |
| S7  | `Tab` to "Age Maximum"; `Up Arrow`                           |                     |        |
| S8  | `Tab` through the form example to "Apply"                    |                     |        |
| S9  | `Tab` to "Spice level Minimum"                               |                     |        |
| S10 | `VO+Right Arrow` to "Delivery window Minimum"                |                     |        |
| S11 | `Tab` to the Arabic low thumb; `Right Arrow`                 |                     |        |
| S12 | `Tab` to "Target range Minimum"                              |                     |        |
| S13 | `VO+Right Arrow` from "Example: default" through the example |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to "End here"   |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move; on a thumb, swipe up
to increase and down to decrease (VoiceOver says "adjustable"). This is the check the APG pattern
warns about: each native range should adjust here, and stop at the other thumb. There is no Tab
or Page keys: S3's Page Down and Home, S4's End, S5's End, and S14 are "n/a"; swipe instead.

| #   | Steps                                                                        | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Price per night Minimum"                                           |                     |        |
| S2  | Swipe up twice, down once                                                    |                     |        |
| S3  | Swipe to the high thumb; swipe down once                                     |                     |        |
| S4  | On the low thumb, swipe up until it stops; once more (nothing should change) |                     |        |
| S5  | Swipe to "Stay Check-in"; swipe up until it stops (6)                        |                     |        |
| S6  | Swipe to "Stay Check-out"                                                    |                     |        |
| S7  | Swipe to "Age Maximum"; swipe up                                             |                     |        |
| S8  | Swipe through the form example to "Apply"                                    |                     |        |
| S9  | Swipe to "Spice level Minimum"                                               |                     |        |
| S10 | Swipe to "Delivery window Minimum"; swipe up (nothing should change)         |                     |        |
| S11 | Swipe to the Arabic low thumb; swipe up                                      |                     |        |
| S12 | Swipe to "Target range Minimum"                                              |                     |        |
| S13 | Swipe through "default" from its heading                                     |                     |        |
| S14 | n/a on touch (record "n/a")                                                  |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Label with the values at the row's end, a thin track with the fill between two round thumbs; the same as Slider at the same values; light and dark themes                   |        |      |         |                |              |
| Dragging           | Each thumb drags smoothly and stops at the other; the age example's result line follows while dragging                                                                      |        |      |         |                |              |
| Track press        | Pressing the track away from the thumbs moves the nearer thumb there and keeps dragging it; that thumb gets focus                                                           |        |      |         |                |              |
| Thumbs together    | In "default", press End on the low thumb so they meet; drag from there left (the low thumb moves) and right (the high thumb moves)                                          |        |      |         |                |              |
| Touch              | iOS: drag each thumb with a finger; tap the track; vertical swipes over the slider still scroll the page. Others: "n/a"                                                     |        |      |         |                |              |
| Keys               | Arrows one step, Page Up / Page Down a tenth (default: $40), Home / End to the thumb's own limits; a thumb never passes the other; the gap holds in "gap"                   |        |      |         |                |              |
| Focus ring         | A ring around the focused thumb only, drawn over the other thumb when they meet (Safari: with "Press Tab to highlight each item" on)                                        |        |      |         |                |              |
| Form               | "Apply" shows `Submitted: min_price=50&max_price=300` (after moving the thumbs, their values); "Reset" puts them back                                                       |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Track edge, fill, thumbs, and focus ring visible in system colors. Others: record "n/a"                        |        |      |         |                |              |
| RTL                | The Arabic slider's track runs from the right: the low thumb on the right, the fill between                                                                                 |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: sliders fill the width, never narrower than 10rem, thumbs still line up with their values, no sideways scroll |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Later changes (2026-11-30): a visible `label`

The `label` attribute is now the visible label, as plain text, instead of an invisible name
(CLAUDE.md section 6, Labels, approved 2026-11-30). It is the label slot's fallback content, so
the slot, for markup, wins when both are set, and either way the same element names the
control: the legend, which starts each thumb's name; `hide-label` hides the label text, not the visible values. `aria-label` is no longer set. The new `hide-label` attribute hides the label
visually and keeps it as the name. Tests changed and added for both; docs examples that meant an
invisible name now add `hide-label`. Chromium's tree (CDP) names the control from the fallback
text, and with `hide-label`.

## Later changes (2026-11-30): a `hint` attribute

A `hint` attribute gives the hint as plain text (CLAUDE.md section 6, Hints, approved
2026-11-30). It is the `hint` slot's fallback content, so the slot, for markup, wins when both are
set, and either way the same element is shown and describes both thumbs. Three tests: the attribute
shown and describing, the slot winning (and no hint with neither), and setting or clearing it
later.

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Element name.** **`<minnow-multi-thumb-slider>`**, the APG and backlog name.
  Alternative: `<minnow-range-slider>`, shorter and the common name for two non-crossing thumbs,
  but "range" is already the native slider's type.
- **B. Values.** **`lowerValue` / `upperValue` numbers, with `lower-value` / `upper-value`
  attributes as the defaults (as Slider's `value` / `defaultValue`), defaulting to the whole range,
  plus `setValues(lower, upper)`.** Alternative: one `value` array property (property-only, so no
  attribute for plain HTML).
- **C. Thumb names.** **Label plus a per-thumb word, `lower-label` / `upper-label`, default
  "Minimum" / "Maximum"** (changeable for other languages and meanings, "Check-in" / "Check-out").
  Alternative: the word alone, relying on the group being announced.
- **D. Group.** **A shadow `<fieldset>` with the label in its `<legend>`** (native group).
  Alternatives: the `group` role on the host through `ElementInternals`; no group (APG's example).
- **E. Form value.** **Both values under `name` (like `<select multiple>`), or `lower-name` /
  `upper-name` for separate fields.** Alternative: one entry, `"100,250"`, which servers must split.
- **F. Minimum gap.** **`min-gap`, default 0 (the thumbs may meet).** Alternative: always at least
  one step apart.
- **G. Visible values and words.** **One `valueFormatter(value, thumb)` for both the spoken and
  the shown values; the pair shown at the end of the label row ("$100 – $250"), `hide-value` to
  hide it.** No `value-text` attribute (two values). Alternative: values that move with each thumb,
  as APG's example (later, with Slider's bubble).
- **H. Vertical.** **Later.** No request, price and date ranges are horizontal, and sub-range
  sizing on the block axis would add Slider's vertical engine fixes twice. Alternative: now, as
  Slider has it.
- **I. Pointer.** **Pressing the track moves the nearer thumb there and keeps dragging it; when
  the thumbs meet, the first movement picks the thumb (left: the low one; right: the high one,
  mirrored in right-to-left).** Alternative: pressing the track does nothing (as the stacked
  inputs do natively).
- **J. Shared code.** **Move Slider's key handling (Page keys, arrow direction) and fill math into
  `src/internal/range.ts`, and switch Slider to it in this build**, with Slider's 59 tests as the
  check. Alternative: copy it, and share later.
- **K. Descriptions.** **The description controller's `[descriptionTarget]()` may return several
  elements; this slider returns both thumbs**, so a tooltip describes each one. Slider, Input,
  Button, Checkbox, and Select keep returning one. Alternative: describe only the group (screen
  readers may not read a group's description when focus moves to a thumb, **verify**).
- **L. Tokens.** **Fall back to Slider's tokens, then the semantic ones**, so one theme covers
  both. CLAUDE.md 4 asks for a semantic fallback, and the chain still ends in one. Alternative:
  semantic fallbacks only, themed separately.
