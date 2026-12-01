# Slider

`<minnow-slider>` picks a number from a range by dragging the thumb or with the arrow keys:
volume, brightness, a price limit. It implements the
[WAI-ARIA APG Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) with a native
`<input type="range">` underneath, so screen readers and touch screen readers can adjust it as
they do any range. Minnow adds Page Up and Page Down, the same arrow directions in every browser,
words for the value, a visible value, and a look that follows your tokens.

Specification and design decisions: [`slider.spec.md`](./slider.spec.md).

## Usage

With a bundler:

```js
import 'minnow/slider'; // registers <minnow-slider>
```

```html
<minnow-slider name="volume" value="40" label="Volume"> </minnow-slider>
```

The range is 0 to 100 in steps of 1 unless you set `min`, `max`, and `step`. Without `value`, the
slider starts in the middle, as a native range does.

### Slider or something else?

- **Slider** when the exact number matters less than where it sits in a range, and people can
  see the result (volume, zoom, a filter).
- **A number field** when people know the exact value they want (a quantity, a year).
- **Radio buttons or a select** when there are a handful of named choices.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A slider

```html
<!-- example: default -->
<div class="mn-width--md">
  <minnow-slider name="volume" value="40" label="Volume"> </minnow-slider>
</div>
```

The value shows at the end of the label row. Screen readers read the slider's own value, so the
visible one is hidden from them.

### Range and step

```html
<!-- example: range -->
<div class="mn-width--md">
  <minnow-slider name="zoom" min="50" max="200" step="10" value="100" label="Zoom (%)">
  </minnow-slider>
</div>
```

Arrow keys move one step; Page Up and Page Down move a tenth of the range (here 20), or
`page-step`; Home and End go to the ends.

### Words for the value

When a number alone isn't clear, give words. `value-text` sets fixed words; `valueFormatter` is a
function that builds them from the value, so they stay right as it changes. Either is read
instead of the number and shown as the value.

```html
<!-- example: value-text -->
<div class="mn-width--md">
  <minnow-slider
    id="rating-slider"
    name="rating"
    min="1"
    max="5"
    value="4"
    hint="1 is not at all, 5 is very likely."
    label="How likely are you to recommend us?"
  >
  </minnow-slider>
</div>

<script>
  document.querySelector('#rating-slider').valueFormatter = (value) => `${value} of 5`;
</script>
```

### Icons at the ends

The `start` and `end` slots hold an icon or word at each end. Hide decorative icons from screen
readers; what the ends mean belongs in the label or the hint.

```html
<!-- example: adornments -->
<div class="mn-width--md">
  <minnow-slider name="brightness" value="70" hide-value label="Brightness">
    <svg
      slot="start"
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
    >
      <circle cx="8" cy="8" r="2.5" />
    </svg>
    <svg
      slot="end"
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
    >
      <circle cx="8" cy="8" r="3" />
      <path
        d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"
      />
    </svg>
  </minnow-slider>
</div>
```

### Reacting to changes

`input` fires as the value changes (each key, and while dragging); `change` fires when the user
lets go or after a key.

```html
<!-- example: events -->
<div class="mn-stack mn-width--md">
  <minnow-slider id="font-slider" min="12" max="32" value="16" hide-value label="Text size">
  </minnow-slider>
  <p id="font-preview" style="margin: 0; font-size: 16px">The quick brown fox.</p>
</div>

<script>
  const fontSlider = document.querySelector('#font-slider');
  fontSlider.valueFormatter = (value) => `${value} pixels`;
  fontSlider.addEventListener('input', () => {
    document.querySelector('#font-preview').style.fontSize = `${fontSlider.value}px`;
  });
</script>
```

### Vertical

`orientation="vertical"` stands the slider up, with the minimum at the bottom. Up and Right
increase the value, Down and Left decrease it.

```html
<!-- example: vertical -->
<div class="mn-cluster mn-gap--8" role="group" aria-label="Equalizer">
  <minnow-slider orientation="vertical" min="-12" max="12" value="3" label="Bass"></minnow-slider>
  <minnow-slider orientation="vertical" min="-12" max="12" value="0" label="Mid"></minnow-slider>
  <minnow-slider
    orientation="vertical"
    min="-12"
    max="12"
    value="-2"
    label="Treble"
  ></minnow-slider>
</div>
```

### Disabled

```html
<!-- example: disabled -->
<div class="mn-width--md">
  <minnow-slider value="30" disabled hint="Turn on alarms to change this." label="Alarm volume">
  </minnow-slider>
</div>
```

### Right-to-left

The fill grows from the right. Right Arrow moves the thumb right, toward the minimum.

```html
<!-- example: rtl -->
<div class="mn-width--md" dir="rtl" lang="ar">
  <minnow-slider value="30" value-text="٣٠٪" label="مستوى الصوت"> </minnow-slider>
</div>
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .chunky-slider {
    --minnow-slider-track-size: var(--minnow-space-2);
    --minnow-slider-thumb-size: var(--minnow-target-size-min);
    --minnow-slider-fill: var(--minnow-color-blue-600);
    --minnow-slider-thumb-border-color: var(--minnow-color-blue-600);
  }
</style>
<div class="mn-width--md">
  <minnow-slider class="chunky-slider" value="65" label="Progress goal"> </minnow-slider>
</div>
```

Keep the fill at 3:1 against the unfilled track and the thumb's edge at 3:1 against the page.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property         | Attribute     | Type       | Default        | Description                                                                                            |
| ---------------- | ------------- | ---------- | -------------- | ------------------------------------------------------------------------------------------------------ |
| `value`          | none          | `number`   | the start      | The live value, kept in range and on a step.                                                           |
| `defaultValue`   | `value`       | `number`   | the midpoint   | The starting value, restored on form reset.                                                            |
| `min`            | `min`         | `number`   | `0`            | The lowest value.                                                                                      |
| `max`            | `max`         | `number`   | `100`          | The highest value.                                                                                     |
| `step`           | `step`        | `number`   | `1`            | Values are `min` plus whole steps.                                                                     |
| `pageStep`       | `page-step`   | `number`   | a tenth        | How far Page Up and Page Down move.                                                                    |
| `orientation`    | `orientation` | `string`   | `'horizontal'` | `horizontal` or `vertical`.                                                                            |
| `valueText`      | `value-text`  | `string`   | none           | Words for the value, read and shown.                                                                   |
| `valueFormatter` | none          | `function` | none           | Builds the words from the value.                                                                       |
| `hideValue`      | `hide-value`  | `boolean`  | `false`        | Hides the visible value.                                                                               |
| `label`          | `label`       | `string`   | none           | Visible label as text; the `label` slot wins (markup). `hide-label` hides it and keeps it as the name. |
| `hint`           | `hint`        | `string`   | none           | Hint as text; the `hint` slot wins (markup). Describes the control.                                    |
| `name`           | `name`        | `string`   | `''`           | Form field name.                                                                                       |
| `disabled`       | `disabled`    | `boolean`  | `false`        | Can't be focused or changed; not submitted.                                                            |

Methods: `stepUp(n)`, `stepDown(n)`, `checkValidity()`, `reportValidity()`,
`setCustomValidity()`. Events: `input` and `change`, shaped like a native range's. Slots:
`label`, `hint`, `start`, `end`.

## Accessibility notes

- **A native range** underneath is what assistive technology meets: a slider with its name,
  value, minimum, and maximum. Touch screen readers adjust it as they would any range (swipe up
  and down with VoiceOver on iPhone).
- **Name it** with `label` or the `label` slot; `hide-label` hides the label but keeps the name.
  Put related
  sliders in a group with a name (`role="group"` and `aria-label`), as in the vertical example.
- **Give words** (`value-text` or `valueFormatter`) whenever the number isn't clear on its own:
  units, ratings, times.
- **Keys:** arrows move one step, Page Up and Page Down a tenth of the range, Home and End to the
  ends. Up always increases; Left and Right follow the direction of the track.
- **The visible value** is hidden from screen readers, which already hear the value.
- **Safari's default settings** don't put a range in the Tab order (like buttons); people who
  rely on the keyboard turn on "Press Tab to highlight each item".
- **Windows Contrast themes:** the track, fill, and thumb use system colors.

## Known limits

- **One thumb**: for a range with a low and a high end, a multi-thumb slider will follow.
- **No tick marks** or labels along the track yet.
- **Updates aren't announced**: screen readers read the new value as the user changes it, but
  changes made in code are read only when the user reaches the slider.

## Do and don't

- **Do** label every slider, and say what the ends mean when it isn't obvious.
- **Do** show the result of the change (a preview, a number) next to the slider.
- **Don't** use a slider when people need an exact value; use a number field.
- **Don't** use a slider for a handful of named choices; use radio buttons or a select.
