# Multi-Thumb Slider

`<minnow-multi-thumb-slider>` picks a range with two thumbs: a price from $100 to $250, a stay of
3 to 7 nights, ages 18 to 65. It implements the
[WAI-ARIA APG Slider (Multi-Thumb) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/)
with two native `<input type="range">` underneath, so screen readers and touch screen readers
adjust each thumb as they do any range. The thumbs never pass each other, each thumb's limits
follow the other, and the keys, words, and look work as in [Slider](/components/slider/).

Specification and design decisions: [`multi-thumb-slider.spec.md`](./multi-thumb-slider.spec.md).

## Usage

With a bundler:

```js
import 'minnow/multi-thumb-slider'; // registers <minnow-multi-thumb-slider>
```

```html
<minnow-multi-thumb-slider
  name="price"
  max="400"
  lower-value="100"
  upper-value="250"
  label="Price per night"
>
</minnow-multi-thumb-slider>
```

The range is 0 to 100 in steps of 1 unless you set `min`, `max`, and `step`. Without
`lower-value` and `upper-value`, the whole range is selected. Screen readers hear each thumb by
the label and its own word: "Price per night Minimum", "Price per night Maximum".

### Two thumbs or something else?

- **Multi-Thumb Slider** when people pick a range and see the result as they go (a filter).
- **Two number fields** when people know the exact numbers (a budget, a year range).
- **A Slider** when there's one value.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A price range

```html
<!-- example: default -->
<div class="mn-width--md">
  <minnow-multi-thumb-slider
    id="price-range"
    name="price"
    max="400"
    step="10"
    lower-value="100"
    upper-value="250"
    hint="Before taxes."
    label="Price per night"
  >
  </minnow-multi-thumb-slider>
</div>

<script>
  document.querySelector('#price-range').valueFormatter = (value) => `$${value}`;
</script>
```

The values show at the end of the label row. `valueFormatter` gives the words for each value,
read by screen readers instead of the number and shown in the row.

### Thumb words and a minimum gap

Each thumb's name is the label plus its word, "Minimum" and "Maximum" unless you set
`lower-label` and `upper-label`. `min-gap` keeps the values apart: here a stay is at least one
night.

```html
<!-- example: gap -->
<div class="mn-width--md">
  <minnow-multi-thumb-slider
    min="1"
    max="14"
    min-gap="1"
    lower-value="3"
    upper-value="7"
    lower-label="Check-in"
    upper-label="Check-out"
    hint="Nights from today."
    label="Stay"
  >
  </minnow-multi-thumb-slider>
</div>
```

### Reacting to changes

`input` fires as either value changes (each key, while dragging); `change` fires when the user
lets go or after a key. Read `lowerValue` and `upperValue`.

```html
<!-- example: events -->
<div class="mn-stack mn-width--md">
  <minnow-multi-thumb-slider
    id="age-range"
    min="18"
    max="90"
    lower-value="25"
    upper-value="40"
    label="Age"
  >
  </minnow-multi-thumb-slider>
  <p id="age-result" style="margin: 0">Showing people aged 25 to 40.</p>
</div>

<script>
  const ageRange = document.querySelector('#age-range');
  ageRange.addEventListener('input', () => {
    document.querySelector('#age-result').textContent =
      `Showing people aged ${ageRange.lowerValue} to ${ageRange.upperValue}.`;
  });
</script>
```

### In a form

Both values are submitted under `name`, low first (`price=100&price=250`). For two fields, set
`lower-name` and `upper-name`.

```html
<!-- example: form -->
<form class="mn-stack mn-width--md" id="filter-form">
  <minnow-multi-thumb-slider
    lower-name="min_price"
    upper-name="max_price"
    max="400"
    step="10"
    lower-value="50"
    upper-value="300"
    label="Price"
  >
  </minnow-multi-thumb-slider>
  <div class="mn-cluster">
    <minnow-button type="submit">Apply</minnow-button>
    <minnow-button type="reset">Reset</minnow-button>
  </div>
  <output id="filter-output"></output>
</form>

<script>
  document.querySelector('#filter-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new URLSearchParams(new FormData(event.target));
    document.querySelector('#filter-output').textContent = `Submitted: ${data}`;
  });
</script>
```

### Icons at the ends

The `start` and `end` slots hold an icon or word at each end. Hide decorative icons from screen
readers.

```html
<!-- example: adornments -->
<div class="mn-width--md">
  <minnow-multi-thumb-slider
    max="10"
    lower-value="2"
    upper-value="8"
    hide-value
    label="Spice level"
  >
    <span slot="start" aria-hidden="true">Mild</span>
    <span slot="end" aria-hidden="true">Hot</span>
  </minnow-multi-thumb-slider>
</div>
```

With the values hidden, put what matters in a formatter or the label, since only screen readers
hear the numbers.

### Disabled

```html
<!-- example: disabled -->
<div class="mn-width--md">
  <minnow-multi-thumb-slider
    disabled
    lower-value="20"
    upper-value="60"
    hint="Pick a delivery date first."
    label="Delivery window"
  >
  </minnow-multi-thumb-slider>
</div>
```

### Right-to-left

The track runs from the right: the low thumb starts there, and Right Arrow moves a thumb right,
toward the minimum.

```html
<!-- example: rtl -->
<div class="mn-width--md" dir="rtl" lang="ar">
  <minnow-multi-thumb-slider
    lower-value="20"
    upper-value="60"
    lower-label="الحد الأدنى"
    upper-label="الحد الأقصى"
    label="السعر"
  >
  </minnow-multi-thumb-slider>
</div>
```

### Theming with tokens

Each `--minnow-multi-thumb-slider-*` token falls back to the matching `--minnow-slider-*` token,
so a theme for Slider covers both. Set the multi-thumb token to style this one alone.

```html
<!-- example: theming -->
<style>
  .chunky-range {
    --minnow-multi-thumb-slider-track-size: var(--minnow-space-2);
    --minnow-multi-thumb-slider-thumb-size: var(--minnow-target-size-min);
    --minnow-multi-thumb-slider-fill: var(--minnow-color-blue-600);
    --minnow-multi-thumb-slider-thumb-border-color: var(--minnow-color-blue-600);
  }
</style>
<div class="mn-width--md">
  <minnow-multi-thumb-slider
    class="chunky-range"
    lower-value="30"
    upper-value="80"
    label="Target range"
  >
  </minnow-multi-thumb-slider>
</div>
```

Keep the fill at 3:1 against the track and the thumbs' edges at 3:1 against the page.

## Keyboard

Each thumb is a Tab stop, the low thumb first, whatever the values.

| Key                     | Action                                                     |
| ----------------------- | ---------------------------------------------------------- |
| Right Arrow / Up Arrow  | Increases the focused thumb by one step                    |
| Left Arrow / Down Arrow | Decreases it by one step                                   |
| Page Up / Page Down     | Moves it by a tenth of the range, or `page-step`           |
| Home                    | Low thumb: the minimum. High thumb: the low thumb's value  |
| End                     | Low thumb: the high thumb's value. High thumb: the maximum |

A thumb stops at the other thumb (and at `min-gap` from it). In right-to-left, Left and Right
follow the track.

With a pointer, drag a thumb, or press the track to move the nearer thumb there. When the thumbs
meet, the direction you drag picks the thumb.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property                 | Attribute                  | Type       | Default           | Description                                                                                            |
| ------------------------ | -------------------------- | ---------- | ----------------- | ------------------------------------------------------------------------------------------------------ |
| `lowerValue`             | none                       | `number`   | the start         | The live low value, never above the high value minus the gap.                                          |
| `upperValue`             | none                       | `number`   | the start         | The live high value.                                                                                   |
| `defaultLowerValue`      | `lower-value`              | `number`   | `min`             | The starting low value, restored on form reset.                                                        |
| `defaultUpperValue`      | `upper-value`              | `number`   | `max`             | The starting high value, restored on form reset.                                                       |
| `min`, `max`, `step`     | same                       | `number`   | 0, 100, 1         | The range, and its steps.                                                                              |
| `pageStep`               | `page-step`                | `number`   | a tenth           | How far Page Up and Page Down move.                                                                    |
| `minGap`                 | `min-gap`                  | `number`   | `0`               | Smallest distance between the values, in whole steps.                                                  |
| `lowerLabel`             | `lower-label`              | `string`   | locale: `minimum` | The low thumb's word in its name.                                                                      |
| `upperLabel`             | `upper-label`              | `string`   | locale: `maximum` | The high thumb's word in its name.                                                                     |
| `valueFormatter`         | none                       | `function` | none              | `(value, thumb) => words`, read and shown.                                                             |
| `hideValue`              | `hide-value`               | `boolean`  | `false`           | Hides the visible values.                                                                              |
| `label`                  | `label`                    | `string`   | none              | Visible label as text; the `label` slot wins (markup). `hide-label` hides it and keeps it as the name. |
| `hint`                   | `hint`                     | `string`   | none              | Hint as text; the `hint` slot wins (markup). Describes the control.                                    |
| `name`                   | `name`                     | `string`   | `''`              | Submits both values under this name.                                                                   |
| `lowerName`, `upperName` | `lower-name`, `upper-name` | `string`   | none              | Submit each value under its own name instead.                                                          |
| `disabled`               | `disabled`                 | `boolean`  | `false`           | Can't be focused or changed; not submitted.                                                            |

Methods: `setValues(lower, upper)` (both at once, so a new pair isn't stopped by the old one),
`stepUp(thumb, n)`, `stepDown(thumb, n)` (`thumb` is `'lower'` or `'upper'`), `valueTextFor(thumb)`,
`checkValidity()`, `reportValidity()`, `setCustomValidity()`. Read-only: `effectiveGap`,
`effectivePageStep`. Events: `input` and `change`, shaped like a native range's. Slots: `label`,
`hint`, `start`, `end`.

## Accessibility notes

- **Two native ranges** are what assistive technology meets, in a group named by the label:
  each a slider with its own name, value, and limits. Each thumb's limits follow the other thumb
  (the low thumb's maximum is the high value), as APG asks, so a screen reader knows how far it
  can go.
- **Name it** with `label` or the `label` slot; `hide-label` hides the label but keeps it as the
  group's name and in each thumb's name. Change the thumbs'
  words with `lower-label` and `upper-label` when "Minimum" and "Maximum" don't fit, or for
  another language.
- **Give words** with `valueFormatter` whenever the number isn't clear on its own: currency,
  dates, units.
- **The visible values** are hidden from screen readers, which hear each thumb's value.
- **Touch screen readers** adjust each thumb as a native range (swipe up and down with VoiceOver
  on iPhone).
- **Safari's default settings** don't put a range in the Tab order (like buttons); people who
  rely on the keyboard turn on "Press Tab to highlight each item". A click on the track still
  focuses the thumb it moves.
- **Windows Contrast themes:** the track, fill, and thumbs use system colors.

## Known limits

- **Two thumbs**, which never pass each other. Three or more, or thumbs that cross, aren't
  supported.
- **Horizontal only**: no vertical orientation yet.
- **No tick marks** or labels along the track.
- **Changes made in code aren't announced**; screen readers read the new values when the user
  reaches the thumbs.

## Do and don't

- **Do** label the slider, and give each thumb a word that says what it sets.
- **Do** show the result of the change next to the slider (a count of results, a preview).
- **Do** use `min-gap` when the range can't be empty.
- **Don't** use it when people need exact numbers; use two number fields.
- **Don't** hide the values without words in the label or a formatter.
