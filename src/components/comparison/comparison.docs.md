# Comparison

`<minnow-comparison>` shows two versions of the same picture in one frame, with a divider people
move to see more of one and less of the other: a photo before and after editing, a room before
and after renovation, a map from two years, a design before and after a change. There is no
WAI-ARIA APG pattern for this widget; the divider follows the
[APG Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/). It is a native
`<input type="range">` over the whole frame, so a press anywhere moves the divider there, the keys
work as they do on a slider, and touch screen readers can adjust it.

Specification and design decisions: [`comparison.spec.md`](./comparison.spec.md).

```html
<!-- example: hero -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <div class="mn-stack mn-gap--1">
    <h3>Pontoon C, rebuilt</h3>
    <p class="mn-fg--subtle mn-text--sm">
      Drag the line, or use the arrow keys, to compare the pontoon before and after the 2026 works.
    </p>
  </div>
  <minnow-comparison before-label="2024" after-label="2026" position="40">
    <svg
      slot="before"
      role="img"
      aria-label="2024: the old pontoon, gray and broken in the middle"
      viewBox="0 0 320 180"
      width="1280"
      height="720"
    >
      <rect width="320" height="180" fill="#c9c9c4" />
      <rect y="110" width="320" height="70" fill="#7c8a90" />
      <rect x="20" y="100" width="280" height="14" fill="#8d8d86" />
      <rect x="150" y="100" width="30" height="14" fill="#7c8a90" />
    </svg>
    <svg
      slot="after"
      role="img"
      aria-label="2026: the rebuilt timber pontoon with three lamps"
      viewBox="0 0 320 180"
      width="1280"
      height="720"
    >
      <rect width="320" height="180" fill="#bfe3f5" />
      <rect y="110" width="320" height="70" fill="#3f7fa8" />
      <rect x="20" y="100" width="280" height="14" fill="#8a6a4a" />
      <rect x="60" y="72" width="3" height="28" fill="#333" />
      <circle cx="61" cy="70" r="5" fill="#f4c542" />
      <rect x="140" y="72" width="3" height="28" fill="#333" />
      <circle cx="141" cy="70" r="5" fill="#f4c542" />
      <rect x="220" y="72" width="3" height="28" fill="#333" />
      <circle cx="221" cy="70" r="5" fill="#f4c542" />
    </svg>
  </minnow-comparison>
</section>
```

## Usage

With a bundler:

```js
import 'minnow/comparison'; // registers <minnow-comparison>
```

```html
<minnow-comparison before-label="2019" after-label="2024">
  <img slot="before" src="garden-2019.jpg" alt="Before: the garden as bare soil, 2019" />
  <img slot="after" src="garden-2024.jpg" alt="After: the garden planted and in flower, 2024" />
</minnow-comparison>
```

The `before` version sets the frame's size and sits on the start side (the left in left-to-right
text, or the top when vertical); the `after` version is laid over it, stretched to the same box,
and shows from the divider to the end. Use two pictures of the same size, or the after version is
cropped to fit.

`position` is where the divider sits, in percent from the start edge, so it is also how much of
the before version shows: 0 shows only the after version, 100 only the before version, and 50 is
the default.

Screen readers hear "Comparison divider, slider, 2019 50%, 2024 50%": the divider's name, then
how much of each version shows, named by the captions. Give each picture alt text that says which
version it is.

### Comparison or something else?

- **Comparison** when the two versions line up exactly and the difference is in the details: the
  same photo edited, the same place in two years.
- **Two pictures side by side** (the [utility classes](/utilities/)) when people need to see both
  whole at once, or the pictures don't line up.
- **A diff** for text or code: a divider over text hides half of every line.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it. The examples draw
their pictures with inline SVG so they work without image files; with photos, use `<img>` as in
Usage.

## Examples

### Before and after, with captions

```html
<!-- example: default -->
<minnow-comparison before-label="Sketch" after-label="Painted">
  <svg
    slot="before"
    role="img"
    aria-label="Before: a pencil sketch of a hillside with a tree and the sun"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#f2f2ef" />
    <path
      d="M0 130 Q80 90 160 120 T320 110 V180 H0Z"
      fill="none"
      stroke="#4a4a48"
      stroke-width="2"
    />
    <circle cx="250" cy="45" r="18" fill="none" stroke="#4a4a48" stroke-width="2" />
    <circle cx="90" cy="96" r="14" fill="none" stroke="#4a4a48" stroke-width="2" />
    <path d="M90 110 V124" stroke="#4a4a48" stroke-width="2" />
  </svg>
  <svg
    slot="after"
    role="img"
    aria-label="After: the same hillside painted, green grass, a dark green tree, a yellow sun"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#bfe3f5" />
    <path d="M0 130 Q80 90 160 120 T320 110 V180 H0Z" fill="#5a9e4b" />
    <circle cx="250" cy="45" r="18" fill="#f4c542" />
    <circle cx="90" cy="96" r="14" fill="#2f6b2a" />
    <path d="M90 110 V124" stroke="#6b4a2b" stroke-width="4" />
  </svg>
</minnow-comparison>
```

Drag the divider, press anywhere in the picture, or tab to it and use the arrow keys. A caption
fades out while its side shows less than 10%.

### Captions with markup

The `before-label` and `after-label` slots take markup and win over the attributes. Their text is
also what screen readers hear for the value.

```html
<!-- example: caption-slots -->
<minnow-comparison position="35">
  <span slot="before-label">Original <small>(2019)</small></span>
  <span slot="after-label">Restored <small>(2024)</small></span>
  <svg
    slot="before"
    role="img"
    aria-label="Before: a faded gray photo of a hillside"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#c9c9c4" />
    <path d="M0 130 Q80 90 160 120 T320 110 V180 H0Z" fill="#9c9c96" />
    <circle cx="250" cy="45" r="18" fill="#e1e1dc" />
  </svg>
  <svg
    slot="after"
    role="img"
    aria-label="After: the same photo restored in full color"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#bfe3f5" />
    <path d="M0 130 Q80 90 160 120 T320 110 V180 H0Z" fill="#5a9e4b" />
    <circle cx="250" cy="45" r="18" fill="#f4c542" />
  </svg>
</minnow-comparison>
```

### Stacked (vertical)

`orientation="vertical"` puts the before version on top and the divider across. Up and Down move
it up and down.

```html
<!-- example: vertical -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <h3>The harbour by night and day</h3>
  <minnow-comparison orientation="vertical" position="40" before-label="Night" after-label="Day">
    <svg
      slot="before"
      role="img"
      aria-label="Night: the harbour wall lit by three lamps under the moon"
      viewBox="0 0 320 180"
      width="1280"
      height="720"
    >
      <rect width="320" height="180" fill="#1e2a44" />
      <rect y="110" width="320" height="70" fill="#233a5a" />
      <rect x="0" y="96" width="320" height="14" fill="#3a3a44" />
      <circle cx="80" cy="80" r="6" fill="#f4c542" />
      <circle cx="160" cy="80" r="6" fill="#f4c542" />
      <circle cx="240" cy="80" r="6" fill="#f4c542" />
      <circle cx="270" cy="40" r="14" fill="#e8e8f0" />
    </svg>
    <svg
      slot="after"
      role="img"
      aria-label="Day: the harbour wall in sunshine, with a sailing boat"
      viewBox="0 0 320 180"
      width="1280"
      height="720"
    >
      <rect width="320" height="180" fill="#bfe3f5" />
      <rect y="110" width="320" height="70" fill="#3f7fa8" />
      <rect x="0" y="96" width="320" height="14" fill="#8a6a4a" />
      <circle cx="270" cy="40" r="18" fill="#f4c542" />
      <path d="M150 110h60l-10 12h-40z" fill="#ffffff" />
      <path d="M178 110v-40l22 36z" fill="#ffffff" />
    </svg>
  </minnow-comparison>
  <p class="mn-fg--subtle mn-text--sm">The new lights cover the whole channel.</p>
</section>
```

### A custom handle

The `handle` slot replaces the grip on the divider. It's decorative: put meaning in `label` or the
captions.

```html
<!-- example: handle -->
<style>
  .round-handle {
    --minnow-comparison-handle-size: var(--minnow-space-8);
  }
</style>
<minnow-comparison class="round-handle" before-label="A" after-label="B">
  <span slot="handle" aria-hidden="true">↔</span>
  <svg
    slot="before"
    role="img"
    aria-label="Option A: the hillside with a single tree"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#bfe3f5" />
    <path d="M0 130 Q80 90 160 120 T320 110 V180 H0Z" fill="#5a9e4b" />
    <circle cx="90" cy="96" r="14" fill="#2f6b2a" />
  </svg>
  <svg
    slot="after"
    role="img"
    aria-label="Option B: the hillside with three trees"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#bfe3f5" />
    <path d="M0 130 Q80 90 160 120 T320 110 V180 H0Z" fill="#5a9e4b" />
    <circle cx="90" cy="96" r="14" fill="#2f6b2a" />
    <circle cx="160" cy="104" r="12" fill="#2f6b2a" />
    <circle cx="230" cy="96" r="14" fill="#2f6b2a" />
  </svg>
</minnow-comparison>
```

### A name, words for the value, and listening for changes

`label` names the divider when "Comparison divider" doesn't say enough. `valueFormatter` gives
screen readers words of your own instead of the built-in "Before 50%, After 50%". `change` fires
after each key and when a drag or press ends; `input` fires while it moves. Read `position` in
either.

```html
<!-- example: events -->
<div class="mn-stack mn-gap--2 mn-width--full">
  <minnow-comparison
    id="tuned-comparison"
    label="Color correction"
    position="50"
    before-label="Original"
    after-label="Corrected"
  >
    <svg
      slot="before"
      role="img"
      aria-label="Original: a harbour photo with a blue cast"
      viewBox="0 0 320 180"
      width="1280"
      height="720"
    >
      <rect width="320" height="180" fill="#9fc4e8" />
      <rect y="110" width="320" height="70" fill="#2f5f9a" />
      <rect x="0" y="96" width="320" height="14" fill="#5a6a8a" />
      <circle cx="270" cy="40" r="18" fill="#cfe3d6" />
      <path d="M150 110h60l-10 12h-40z" fill="#ffffff" />
      <path d="M178 110v-40l22 36z" fill="#ffffff" />
    </svg>
    <svg
      slot="after"
      role="img"
      aria-label="Corrected: the same photo with natural color"
      viewBox="0 0 320 180"
      width="1280"
      height="720"
    >
      <rect width="320" height="180" fill="#bfe3f5" />
      <rect y="110" width="320" height="70" fill="#3f7fa8" />
      <rect x="0" y="96" width="320" height="14" fill="#8a6a4a" />
      <circle cx="270" cy="40" r="18" fill="#f4c542" />
      <path d="M150 110h60l-10 12h-40z" fill="#ffffff" />
      <path d="M178 110v-40l22 36z" fill="#ffffff" />
    </svg>
  </minnow-comparison>
  <div class="mn-split mn-align--center">
    <p id="tuned-position">Color correction: 50% shown</p>
    <minnow-button>Save this view</minnow-button>
  </div>
</div>

<script>
  const tuned = document.querySelector('#tuned-comparison');
  tuned.valueFormatter = (position) => `${position}% original, ${100 - position}% corrected`;
  tuned.addEventListener('change', () => {
    document.querySelector('#tuned-position').textContent =
      `Color correction: ${100 - tuned.position}% shown`;
  });
</script>
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .framed-comparison {
    --minnow-comparison-radius: var(--minnow-radius-lg);
    --minnow-comparison-divider-width: var(--minnow-scale-border-width-2);
    --minnow-comparison-handle-bg: var(--minnow-color-surface-inverse);
    --minnow-comparison-handle-fg: var(--minnow-color-text-inverse);
  }
</style>
<minnow-comparison class="framed-comparison" position="60">
  <svg
    slot="before"
    role="img"
    aria-label="Before: a pencil sketch of a hillside"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#f2f2ef" />
    <path
      d="M0 130 Q80 90 160 120 T320 110 V180 H0Z"
      fill="none"
      stroke="#4a4a48"
      stroke-width="2"
    />
  </svg>
  <svg
    slot="after"
    role="img"
    aria-label="After: the hillside painted"
    viewBox="0 0 320 180"
    width="1280"
    height="720"
  >
    <rect width="320" height="180" fill="#bfe3f5" />
    <path d="M0 130 Q80 90 160 120 T320 110 V180 H0Z" fill="#5a9e4b" />
  </svg>
</minnow-comparison>
```

Keep the line in contrast with its edge color (3:1), so one of the two shows on any picture, and
the grip at least 24px.

## Keyboard

The divider is one Tab stop.

| Key                      | Action                                                                    |
| ------------------------ | ------------------------------------------------------------------------- |
| Left Arrow / Right Arrow | Moves the divider left or right by 1, in either text direction            |
| Up Arrow / Down Arrow    | Stacked: moves the divider up or down by 1. Side by side: +1 and −1       |
| Home                     | Position 0: the divider at the start edge (only the after version shows)  |
| End                      | Position 100: the divider at the end edge (only the before version shows) |
| Page Up / Page Down      | +10 and −10                                                               |

With a pointer, drag the divider, or press anywhere in the picture to move it there.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property         | Attribute      | Type       | Default        | Description                                                                       |
| ---------------- | -------------- | ---------- | -------------- | --------------------------------------------------------------------------------- |
| `position`       | `position`     | `number`   | `50`           | Where the divider sits, in percent from the start edge (0–100, whole numbers).    |
| `orientation`    | `orientation`  | `string`   | `'horizontal'` | `horizontal` (side by side) or `vertical` (stacked, before on top).               |
| `beforeLabel`    | `before-label` | `string`   | none           | The before caption; the `before-label` slot wins.                                 |
| `afterLabel`     | `after-label`  | `string`   | none           | The after caption; the `after-label` slot wins.                                   |
| `label`          | `label`        | `string`   | none           | The divider's name. Default: "Comparison divider" (the `comparisonDivider` term). |
| `valueFormatter` | none           | `function` | none           | `(position) => words`, read instead of "Before 50%, After 50%".                   |

Events: `input` while the divider moves, `change` after each key and when a drag or press ends
(both plain `Event`s, as a native range's; none for changes in code). Slots: `before`, `after`,
`before-label`, `after-label`, `handle`. Parts: `base`, `before`, `after`, `before-label`,
`after-label`, `divider`, `handle`, `input`.

## Accessibility notes

- **The divider is a native slider** over the whole frame: screen readers announce its name, the
  slider role, and how much of each version shows ("2019 60%, 2024 40%"), and touch screen readers
  can adjust it (swipe up and down in VoiceOver on iOS).
- **Both versions stay in the accessibility tree**, whatever the divider hides. Give each one alt
  text that names the version ("Before: …", "After: …"); the captions don't replace it.
- **A press anywhere moves the divider** (WCAG 2.5.7's single-pointer alternative to dragging),
  and the whole picture is the target (2.5.8).
- **The focus ring is on the grip**, two-tone so it shows on any picture.
- **The arrows move the divider the way they point**, in right-to-left text and when stacked.
- **Windows Contrast themes:** the line, grip, captions, and focus ring use system colors.

## Known limits

- **Pictures only, in practice:** the divider covers the frame, so links, buttons, and video
  controls inside a version can't be clicked. Use images, `<picture>`, SVG, or video without
  controls.
- **Two versions per comparison**, and the before version sets the size.
- **Whole-number positions** from 0 to 100; no `min`, `max`, or `step`.
- **No Shift + Arrow** for bigger steps: use Page Up and Page Down, as on a slider.
- **Safari's default settings** leave the divider out of the Tab order, as they do every range
  control; Safari's "Press Tab to highlight each item" setting puts it back.

## Do and don't

- **Do** give each version alt text that says which version it is.
- **Do** use two pictures of the same size and framing, so the divider shows the change and
  nothing else.
- **Do** set captions when "Before" and "After" don't say enough (a year, a setting, a name).
- **Don't** put links or controls in the versions: they can't be reached with a pointer.
- **Don't** use it for text or code; show a diff instead.
