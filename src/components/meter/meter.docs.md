# Meter

`<minnow-meter>` shows a value within a known range, such as disk use, battery level, or a
password's strength. It implements the
[WAI-ARIA APG Meter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/) with a native
`<meter>` for screen readers, which read its name and value, and a drawn bar that looks the same in
every browser and follows your tokens.

Specification and design decisions: [`meter.spec.md`](./meter.spec.md).

## Usage

With a bundler:

```js
import 'minnow/meter'; // registers <minnow-meter>
```

```html
<minnow-meter value="0.6" label="Battery"> </minnow-meter>
```

Like the native `<meter>`, the range is 0 to 1 unless you set `min` and `max`; use `max="100"`
for percentages. Give it a visible label with the `label` attribute, or the `label` slot for
markup (the slot wins); `hide-label` hides it and keeps it as the name.

### Meter or something else?

- **Meter** suits a measurement within a range: storage used, signal strength, a score.
- **A progress bar** suits how far a task has got: an upload, a download, steps done. A meter
  shouldn't be used for progress.
- A count with no meaningful maximum (followers, visits) is a number, not a meter.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A meter

```html
<!-- example: default -->
<minnow-meter class="mn-max-width--md" value="0.6" label="Battery"> </minnow-meter>
```

### Words for the value

Screen readers usually read a meter's value as a percentage. When words say more, set
`value-text`: it's read instead of the percentage and shown next to the bar.

```html
<!-- example: value-text -->
<minnow-meter
  class="mn-max-width--md"
  value="72"
  max="100"
  value-text="72 GB of 100 GB used"
  label="Storage"
>
</minnow-meter>
```

### Good, fair, and poor

Like the native `<meter>`, `low`, `high`, and `optimum` divide the range into regions, and the
fill's color says how good the value is. Color alone isn't enough, so say it in `value-text` too.

```html
<!-- example: regions -->
<div class="mn-stack mn-max-width--md">
  <minnow-meter
    value="35"
    max="100"
    low="60"
    high="85"
    optimum="20"
    value-text="35 GB used"
    label="Storage (plenty left)"
  >
  </minnow-meter>
  <minnow-meter
    value="72"
    max="100"
    low="60"
    high="85"
    optimum="20"
    value-text="72 GB used, filling up"
    label="Storage (filling up)"
  >
  </minnow-meter>
  <minnow-meter
    value="92"
    max="100"
    low="60"
    high="85"
    optimum="20"
    value-text="92 GB used, almost full"
    label="Storage (almost full)"
  >
  </minnow-meter>
</div>
```

The region holding `optimum` is good; the one next to it fair; the far one poor. Here a low value
is best (`optimum="20"`); for a battery, set `optimum` high. Read the result from the `region`
property: `none`, `good`, `fair`, or `poor`.

### Without a visible label

Give the meter a `label` when the text around it already says what it measures.

```html
<!-- example: label -->
<p class="mn-max-width--md">
  Password strength
  <minnow-meter
    value="2"
    max="4"
    low="2"
    high="3"
    optimum="4"
    label="Password strength"
    value-text="Fair"
  ></minnow-meter>
</p>
```

### Updating the value

Set `value` (and `value-text`) as the measurement changes. Screen readers read the new value when
the user reaches the meter; it doesn't announce changes on its own. To announce a change that
matters, use an [Alert](/components/alert/).

```html
<!-- example: update -->
<minnow-meter
  class="mn-max-width--md"
  id="signal-meter"
  value="3"
  max="5"
  value-text="3 of 5 bars"
  label="Signal"
>
</minnow-meter>
<minnow-button id="signal-button">Move closer</minnow-button>

<script>
  const signalMeter = document.querySelector('#signal-meter');
  document.querySelector('#signal-button').addEventListener('click', () => {
    signalMeter.value = Math.min(signalMeter.value + 1, signalMeter.max);
    signalMeter.valueText = `${signalMeter.value} of ${signalMeter.max} bars`;
  });
</script>
```

### Right-to-left

The bar fills from the right.

```html
<!-- example: rtl -->
<div class="mn-max-width--md" dir="rtl" lang="ar">
  <minnow-meter value="0.4" value-text="٤٠٪" label="البطارية"> </minnow-meter>
</div>
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .thick-meter {
    --minnow-meter-block-size: 1rem;
    --minnow-meter-radius: 2px;
    --minnow-meter-fill: var(--minnow-color-blue-600);
  }
</style>
<minnow-meter
  class="thick-meter mn-max-width--md"
  value="0.45"
  value-text="45%"
  label="Upload quota"
>
</minnow-meter>
```

Keep each fill at 3:1 against the track, and the track's edge at 3:1 against the page. The
`fill-good`, `fill-fair`, and `fill-poor` parts let you style each region with `::part`.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property    | Attribute    | Type     | Default | Description                                                                                            |
| ----------- | ------------ | -------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `value`     | `value`      | `number` | `0`     | The value, clamped to `min`–`max`.                                                                     |
| `min`       | `min`        | `number` | `0`     | The lower bound.                                                                                       |
| `max`       | `max`        | `number` | `1`     | The upper bound. Set `100` for percentages.                                                            |
| `low`       | `low`        | `number` | none    | The top of the low region.                                                                             |
| `high`      | `high`       | `number` | none    | The bottom of the high region.                                                                         |
| `optimum`   | `optimum`    | `number` | none    | The best value; decides which region is good.                                                          |
| `label`     | `label`      | `string` | none    | Visible label as text; the `label` slot wins (markup). `hide-label` hides it and keeps it as the name. |
| `valueText` | `value-text` | `string` | none    | Words for the value, read and shown.                                                                   |
| `region`    | none         | `string` | `none`  | Read-only: `none`, `good`, `fair`, or `poor`.                                                          |

No methods and no events. The `label` slot holds a visible label that needs markup; it wins over `label`.

## Accessibility notes

- **A native `<meter>`** carries the role, name, and value, so screen readers that support meters
  read it; the drawn bar is hidden from them.
- **Name it** with `label` (or the `label` slot). Screen readers say "Battery, meter, 60%" or
  similar.
- **`value-text`** replaces the percentage with your words. Use it whenever the number alone
  isn't clear, and to say whether the value is good or bad.
- **Never focusable** and no keys: it's information, not a control.
- **Updates aren't announced.** Announce important changes with an Alert.
- **Windows Contrast themes:** the bar's edge and fill use the system text color.

## Known limits

- **Horizontal only**: no vertical or circular meters, and no segments.
- **Not a progress bar.**
- **Screen reader support for meters varies**: some read it like a progress bar, or read only the
  value. `value-text` helps everywhere.

## Do and don't

- **Do** label every meter, and use `value-text` for anything a percentage doesn't say.
- **Do** put the region into words ("almost full"), not just color.
- **Don't** use a meter for task progress.
- **Don't** update it many times a second; screen readers and people need a moment to read it.
