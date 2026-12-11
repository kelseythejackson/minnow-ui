# Progress

`<minnow-progress>` shows how far along a task is, such as an upload or a set of steps, or that
something is loading when nobody knows how long it will take. It's drawn as a bar or, with
`shape="ring"`, as a spinner. A native `<progress>` inside gives screen readers its name and
value, and the drawn indicator looks the same in every browser and follows your tokens. There's
no APG pattern for progress bars; it follows the ARIA
[`progressbar` role](https://www.w3.org/TR/wai-aria-1.2/#progressbar).

Specification and design decisions: [`progress.spec.md`](./progress.spec.md).

```html
<!-- example: hero -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <div class="mn-stack mn-gap--1">
      <strong>Pontoon C inspection</strong>
      <span class="mn-fg--subtle mn-text--sm">Uploading 10 photos</span>
    </div>
  </div>
  <minnow-progress value="0.6" label="Uploading photos"></minnow-progress>
  <minnow-progress value="3" max="10" value-text="3 of 10 files" label="Syncing"></minnow-progress>
  <minnow-progress label="Loading your files"></minnow-progress>
  <div class="mn-split mn-align--center">
    <div class="mn-cluster mn-gap--4">
      <minnow-progress shape="ring" label="Saving"></minnow-progress>
      <minnow-progress
        shape="ring"
        value="0.6"
        value-text="60%"
        label="Exporting"
      ></minnow-progress>
    </div>
    <minnow-button size="s">Cancel</minnow-button>
  </div>
</section>
```

## Usage

With a bundler:

```js
import 'minnow/progress'; // registers <minnow-progress>
```

```html
<minnow-progress value="0.3" label="Uploading photos"></minnow-progress>
```

Like the native `<progress>`, the range is 0 to 1 unless you set `max`; use `max="100"` for
percentages. Leave `value` out while you don't know how far along it is: the bar shows that
something is happening without an amount. Give it a visible label with the `label` attribute, or
the `label` slot for markup (the slot wins); `hide-label` hides it and keeps it as the name. With
no label at all it's named "Loading".

### Progress or something else?

- **Progress** suits how far along a task is (an upload, steps done), or a wait of unknown length.
- **A [meter](/components/meter/)** suits a measurement within a range: storage used, signal
  strength, a score.
- **A message** suits a wait that's over in a moment: a spinner that flashes for a quarter of a
  second is more distracting than none.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A progress bar

```html
<!-- example: default -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Add photos to “Pontoon C”</strong>
  <div class="mn-grid mn-grid--cols-4 mn-gap--2">
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-info-bg)"
      role="img"
      aria-label="Pontoon C from the slipway"
    ></div>
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-border-subtle)"
      aria-hidden="true"
    ></div>
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-border-subtle)"
      aria-hidden="true"
    ></div>
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-border-subtle)"
      aria-hidden="true"
    ></div>
  </div>
  <minnow-progress value="0.3" label="Uploading photos"></minnow-progress>
</section>
```

### Still loading

Leave out `value` when you can't say how far along it is. A segment sweeps along the bar; with
reduced motion turned on, it stays still and fades in and out instead.

```html
<!-- example: indeterminate -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Documents</strong>
  <minnow-progress label="Loading your files"></minnow-progress>
  <div class="mn-stack mn-gap--3" aria-hidden="true">
    <div
      class="mn-rounded--sm"
      style="block-size: 1rem; inline-size: 60%; background: var(--minnow-color-border-subtle)"
    ></div>
    <div
      class="mn-rounded--sm"
      style="block-size: 1rem; inline-size: 45%; background: var(--minnow-color-border-subtle)"
    ></div>
    <div
      class="mn-rounded--sm"
      style="block-size: 1rem; inline-size: 70%; background: var(--minnow-color-border-subtle)"
    ></div>
  </div>
</section>
```

### Words for the value

Screen readers usually read the value as a percentage. When words say more, set `value-text`:
it's read instead of the percentage and shown next to the bar.

```html
<!-- example: value-text -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Monthly reports</strong>
  <minnow-progress
    value="3"
    max="10"
    value-text="3 of 10 files"
    label="Uploading"
  ></minnow-progress>
  <ul class="mn-reset-list mn-stack mn-gap--2">
    <li class="mn-split mn-align--center">
      <span>November.pdf</span>
      <span class="mn-fg--subtle mn-text--sm">Uploaded</span>
    </li>
    <li class="mn-split mn-align--center">
      <span>December.pdf</span>
      <span class="mn-fg--subtle mn-text--sm">Uploading…</span>
    </li>
  </ul>
</section>
```

### A spinner

`shape="ring"` draws a ring instead of a bar, with the same meaning. Use `hide-label` when the
words around it already say what's happening; the label is still its name.

```html
<!-- example: ring -->
<div class="mn-stack mn-gap--3 mn-width--full">
  <div class="mn-cluster mn-align--center">
    <minnow-button>Save draft</minnow-button>
    <minnow-progress shape="ring" label="Saving"></minnow-progress>
    <minnow-progress shape="ring" label="Saving" hide-label></minnow-progress>
  </div>
  <section class="mn-split mn-align--center mn-border mn-rounded--md" style="padding: 1rem 1.25rem">
    <div class="mn-stack mn-gap--1">
      <strong>Export report</strong>
      <span class="mn-fg--subtle mn-text--sm">November occupancy</span>
    </div>
    <div class="mn-cluster mn-align--center">
      <minnow-progress shape="ring" value="0.6" value-text="60%" label="Syncing"></minnow-progress>
      <minnow-button size="s">Cancel</minnow-button>
    </div>
  </section>
</div>
```

### Updating the value, and saying when it's done

Set `value` (and `value-text`) as the task moves on, no more than a few times a second. Screen
readers read the current value when the user reaches the bar; some also report changes on their
own. While the content is loading, set `aria-busy="true"` on it, and point its `aria-describedby`
at the progress bar's `id` so the region is described by the label and value text ("Uploading, 3
of 10 files"). When the task ends, remove the progress bar, clear both attributes, and say so with
an [Alert](/components/alert/) (one inserted after the page loads is announced).

```html
<!-- example: update -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div class="mn-split mn-align--center">
    <div class="mn-stack mn-gap--1">
      <strong>Uploaded files</strong>
      <span class="mn-fg--subtle mn-text--sm">Berth paperwork</span>
    </div>
    <minnow-button id="upload-start">Upload files</minnow-button>
  </div>
  <section id="upload-list" class="mn-stack mn-gap--2" aria-label="Uploaded files">
    <minnow-progress id="upload-progress" value="0" max="10" label="Uploading" hidden>
    </minnow-progress>
    <ul class="mn-reset-list mn-stack mn-gap--2">
      <li class="mn-split mn-align--center">
        <span>insurance.pdf</span>
        <span class="mn-fg--subtle mn-text--sm">1.1 MB</span>
      </li>
      <li class="mn-split mn-align--center">
        <span>registration.pdf</span>
        <span class="mn-fg--subtle mn-text--sm">0.8 MB</span>
      </li>
    </ul>
  </section>
</section>

<script>
  const uploadProgress = document.querySelector('#upload-progress');
  const uploadList = document.querySelector('#upload-list');
  document.querySelector('#upload-start').addEventListener('click', () => {
    uploadProgress.value = 0;
    uploadProgress.valueText = '0 of 10 files';
    uploadProgress.hidden = false;
    uploadList.setAttribute('aria-busy', 'true');
    uploadList.setAttribute('aria-describedby', 'upload-progress');
    document.querySelector('#upload-done')?.remove();
    const timer = setInterval(() => {
      uploadProgress.value += 1;
      uploadProgress.valueText = `${uploadProgress.value} of 10 files`;
      if (uploadProgress.value >= 10) {
        clearInterval(timer);
        uploadProgress.hidden = true;
        uploadList.removeAttribute('aria-busy');
        uploadList.removeAttribute('aria-describedby');
        const done = document.createElement('minnow-alert');
        done.id = 'upload-done';
        done.variant = 'success';
        done.polite = true;
        done.textContent = 'Upload complete: 10 files.';
        uploadList.after(done);
      }
    }, 500);
  });
</script>
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .thick-progress {
    --minnow-progress-block-size: 1rem;
    --minnow-progress-radius: 2px;
    --minnow-progress-fill: var(--minnow-color-blue-600);
  }
  .big-ring {
    --minnow-progress-ring-size: 2.5rem;
    --minnow-progress-ring-width: 4px;
    --minnow-progress-duration: 2s;
  }
</style>
<div class="mn-stack">
  <minnow-progress class="thick-progress" value="0.45" value-text="45%" label="Backup">
  </minnow-progress>
  <minnow-progress class="big-ring" shape="ring" label="Preparing your report"></minnow-progress>
</div>
```

Keep the fill at 3:1 against the track, and the bar's edge at 3:1 against the page. Style the
indeterminate state with `:state(indeterminate)`, for example
`minnow-progress:state(indeterminate)::part(fill)`.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property        | Attribute    | Type              | Default | Description                                                                                            |
| --------------- | ------------ | ----------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `value`         | `value`      | `number`          | none    | How far along, from 0 to `max`. Leave it out while the amount is unknown.                              |
| `max`           | `max`        | `number`          | `1`     | The value when done. Set `100` for percentages.                                                        |
| `shape`         | `shape`      | `'bar' \| 'ring'` | `bar`   | A bar, or a ring (a spinner).                                                                          |
| `label`         | `label`      | `string`          | none    | Visible label as text; the `label` slot wins (markup). `hide-label` hides it and keeps it as the name. |
| `valueText`     | `value-text` | `string`          | none    | Words for the value, read and shown.                                                                   |
| `indeterminate` | none         | `boolean`         | `true`  | Read-only: whether `value` is unset.                                                                   |

No methods and no events. The `label` slot holds a visible label that needs markup; it wins over
`label`. Without a label, the name is "Loading", from the `loading` term in the
[locale registry](/localization/).

## Accessibility notes

- **A native `<progress>`** carries the role, name, and value, so screen readers read it as a
  progress bar; the drawn bar or ring is hidden from them.
- **Always named.** Screen readers say "Uploading photos, progress bar, 30%" or similar. Without a
  label, "Loading" (in the page's language, through the locale registry).
- **Indeterminate** means no value at all: screen readers say it's a progress bar, and nothing
  about how far along.
- **`value-text`** replaces the percentage with your words.
- **Never focusable** and no keys: it's information, not a control. When loading ends, decide
  where focus should go yourself; the progress bar never has it.
- **Changes aren't announced by Minnow.** Some screen readers report progress bar changes on their
  own (NVDA can beep or speak them). Announce the end with an Alert, and mark the loading region
  with `aria-busy` and an `aria-describedby` pointing at the progress bar.
- **Motion:** the loading animation follows the system's reduced-motion setting, and runs only
  while something is loading. Remove the progress bar when it's done, so nothing keeps moving.
- **Windows Contrast themes:** the bar's edge and fill, and the ring, use the system text color.

## Known limits

- **No buffered, segmented, stepped, or vertical bars**, and no paused or error states: pair the
  bar with an Alert to say what went wrong.
- **No value inside the ring**: it's sized like an icon; put the value in `value-text`, beside it.
- **Describing a region by the progress bar** reads its label and value text (measured in
  Chrome); a progress bar without `value-text` describes it by its label alone, with no amount.

## Do and don't

- **Do** label every progress bar that isn't simply "Loading".
- **Do** show a value when you know it; an honest "3 of 10 files" beats an endless sweep.
- **Do** remove it when the task ends, and say that it ended.
- **Don't** update it many times a second.
- **Don't** use it for a measurement such as storage used; that's a meter.
