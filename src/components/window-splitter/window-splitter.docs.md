# Window Splitter

`<minnow-window-splitter>` puts two panes side by side, or one above the other, with a splitter
between them that people move to resize them: a table of contents beside a chapter, a file list
above an editor, an inspector beside a canvas. It implements the
[WAI-ARIA APG Window Splitter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/):
the splitter is a focusable separator whose value is the size of the primary pane, moved with the
arrow keys or by dragging, and Enter collapses and restores the primary pane.

Specification and design decisions: [`window-splitter.spec.md`](./window-splitter.spec.md).

```html
<!-- example: hero -->
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 16rem; overflow: hidden">
  <minnow-window-splitter labelledby="hero-folders" value="30" min="20" max="50">
    <nav
      slot="primary"
      aria-labelledby="hero-folders"
      class="mn-stack mn-gap--2"
      style="padding: 1rem"
    >
      <h3 id="hero-folders">Folders</h3>
      <a href="#" class="mn-split" aria-current="page"><span>Inbox</span><span>4</span></a>
      <a href="#" class="mn-split"><span>Bookings</span><span>12</span></a>
      <a href="#">Invoices</a>
      <a href="#">Harbour notices</a>
    </nav>
    <article slot="secondary" class="mn-stack mn-gap--2" style="padding: 1rem">
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="GH"></minnow-avatar>
        <span>Grace Hopper</span>
        <span class="mn-fg--subtle mn-text--sm">Today, 09:12</span>
      </div>
      <h3>Lamp posts on pontoon C</h3>
      <p>
        The night watch reports that all six lamps on pontoon C are working again. Thanks to
        everyone who reported them.
      </p>
    </article>
  </minnow-window-splitter>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/window-splitter'; // registers <minnow-window-splitter>
```

```html
<div style="block-size: 20rem">
  <minnow-window-splitter labelledby="toc-title" value="30">
    <nav slot="primary"><h2 id="toc-title">Contents</h2></nav>
    <article slot="secondary">…</article>
  </minnow-window-splitter>
</div>
```

The splitter fills its container, so give the container a height. The `primary` pane is the one
the value sizes and Enter collapses; the `secondary` pane takes the rest. The value is the
primary pane's share of the length, in percent.

Name the splitter after the primary pane: point `labelledby` at the pane's heading, or set `label`
when it has none. Screen readers hear "Contents, separator, 30".

### Window splitter or something else?

- **Window splitter** when people choose how much room each of two panes gets, and the choice
  lasts while they work: navigation beside content, a list above a detail view.
- **A [Disclosure](/components/disclosure/)** when a section only needs to be shown or hidden.
- **CSS layout** (the [utility classes](/utilities/)) when the sizes don't need to change.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Contents beside a chapter

```html
<!-- example: default -->
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 16rem; overflow: hidden">
  <minnow-window-splitter labelledby="chapters-title" value="30" min="15" max="60">
    <nav
      slot="primary"
      aria-labelledby="chapters-title"
      class="mn-stack mn-gap--2"
      style="padding: 1rem"
    >
      <h3 id="chapters-title" style="margin: 0">Contents</h3>
      <a href="#">1. Beginnings</a>
      <a href="#">2. The river</a>
      <a href="#">3. Home</a>
    </nav>
    <article slot="secondary" class="mn-max-width--measure" style="padding: 1rem">
      <h3 style="margin-block-start: 0">1. Beginnings</h3>
      <p>
        Drag the line, or tab to it and use the arrow keys. Enter, or a click on the line, collapses
        the contents; do it again to bring them back.
      </p>
    </article>
  </minnow-window-splitter>
</div>
```

`min` and `max` keep the primary pane between 15% and 60% while it's resized; Enter can still
collapse it completely.

### Stacked panes

`orientation="horizontal"` puts one pane above the other: the splitter is a horizontal line, moved
with Up and Down.

```html
<!-- example: horizontal -->
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 18rem; overflow: hidden">
  <minnow-window-splitter label="Files" orientation="horizontal" value="40">
    <ul slot="primary" class="mn-reset-list mn-stack mn-gap--1" style="padding: 1rem">
      <li><strong>berths.html</strong></li>
      <li>tides.css</li>
      <li>booking.js</li>
    </ul>
    <pre slot="secondary" style="margin: 0; padding: 1rem">
&lt;h1&gt;Berths&lt;/h1&gt;
&lt;minnow-feed label="Free berths"&gt;
  &lt;minnow-card&gt;…&lt;/minnow-card&gt;
&lt;/minnow-feed&gt;</pre>
  </minnow-window-splitter>
</div>
```

### Primary pane at the end

`primary-position="end"` puts the primary pane on the inline end (the right, in left-to-right
text) or at the bottom: an inspector beside a canvas. The arrows still move the line on screen,
so Left makes an end pane bigger.

```html
<!-- example: end -->
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 16rem; overflow: hidden">
  <minnow-window-splitter labelledby="inspector-title" primary-position="end" value="35">
    <div slot="secondary" class="mn-stack mn-gap--2" style="padding: 1rem">
      <strong>Pontoon C</strong>
      <ul class="mn-grid mn-grid--cols-3 mn-gap--2 mn-reset-list" role="list">
        <li class="mn-border mn-rounded--md" style="padding: 0.5rem">C11</li>
        <li class="mn-border mn-border--strong mn-rounded--md" style="padding: 0.5rem">
          <strong>C12</strong>
        </li>
        <li class="mn-border mn-rounded--md" style="padding: 0.5rem">C13</li>
        <li class="mn-border mn-rounded--md" style="padding: 0.5rem">C14</li>
        <li class="mn-border mn-rounded--md" style="padding: 0.5rem">C15</li>
        <li class="mn-border mn-rounded--md" style="padding: 0.5rem">C16</li>
      </ul>
    </div>
    <aside slot="primary" class="mn-stack mn-gap--2" style="padding: 1rem">
      <h3 id="inspector-title">Inspector</h3>
      <strong>Berth C12</strong>
      <dl class="mn-stack mn-gap--1 mn-text--sm">
        <div class="mn-split">
          <dt>Length</dt>
          <dd>12 m</dd>
        </div>
        <div class="mn-split">
          <dt>Power</dt>
          <dd>16 A</dd>
        </div>
        <div class="mn-split">
          <dt>Status</dt>
          <dd>Booked</dd>
        </div>
      </dl>
    </aside>
  </minnow-window-splitter>
</div>
```

### A fixed splitter

`fixed` splitters only collapse and restore, with Enter or a click: there's no dragging and no
arrow keys. Start it collapsed with `collapsed`.

```html
<!-- example: fixed -->
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 14rem; overflow: hidden">
  <minnow-window-splitter label="Filters" fixed collapsed value="30">
    <div slot="primary" class="mn-stack mn-gap--2" style="padding: 1rem">
      <strong>Filters</strong>
      <minnow-checkbox checked>Shore power</minnow-checkbox>
      <minnow-checkbox>Water</minnow-checkbox>
    </div>
    <div slot="secondary" class="mn-stack mn-gap--2" style="padding: 1rem">
      <span class="mn-fg--subtle mn-text--sm">24 berths free tonight · filters hidden</span>
      <ul class="mn-reset-list mn-stack mn-gap--1">
        <li class="mn-split">
          <span>Berth B12</span><span class="mn-fg--subtle mn-text--sm">10 m · power</span>
        </li>
        <li class="mn-split">
          <span>Berth C12</span><span class="mn-fg--subtle mn-text--sm">12 m · power, water</span>
        </li>
        <li class="mn-split">
          <span>Berth D4</span><span class="mn-fg--subtle mn-text--sm">8 m</span>
        </li>
      </ul>
      <p class="mn-fg--subtle mn-text--sm">Select the line at the start to show the filters.</p>
    </div>
  </minnow-window-splitter>
</div>
```

### Words for the value and remembering it

`valueFormatter` gives screen readers words instead of the number. `minnow-resize` fires as the
user moves the splitter, collapses, or restores the pane, with `{ value, collapsed }` in its
detail: save it, and set `value` and `collapsed` again next time.

```html
<!-- example: events -->
<div class="mn-width--full mn-stack mn-gap--2">
  <div class="mn-width--full mn-border mn-rounded--md" style="block-size: 12rem; overflow: hidden">
    <minnow-window-splitter id="saved-splitter" label="Sidebar" value="25">
      <div slot="primary" style="padding: 1rem">Sidebar</div>
      <div slot="secondary" style="padding: 1rem">Main</div>
    </minnow-window-splitter>
  </div>
  <p id="saved-size" style="margin: 0">Sidebar: 25%</p>
</div>

<script>
  const savedSplitter = document.querySelector('#saved-splitter');
  savedSplitter.valueFormatter = (value, collapsed) =>
    collapsed ? 'Collapsed' : `${Math.round(value)} percent`;
  savedSplitter.addEventListener('minnow-resize', (event) => {
    const { value, collapsed } = event.detail;
    document.querySelector('#saved-size').textContent = collapsed
      ? 'Sidebar: collapsed'
      : `Sidebar: ${Math.round(value)}%`;
    // localStorage.setItem('sidebar', JSON.stringify(event.detail));
  });
</script>
```

### Nested splitters

A pane can hold another splitter, for three panes or more.

```html
<!-- example: nested -->
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 18rem; overflow: hidden">
  <minnow-window-splitter label="Pages" value="25">
    <nav slot="primary" aria-label="Pages" class="mn-stack mn-gap--2" style="padding: 1rem">
      <strong>Pages</strong>
      <a href="#">Home</a>
      <a href="#" aria-current="page">Berths</a>
      <a href="#">Weather</a>
    </nav>
    <minnow-window-splitter slot="secondary" label="Preview" orientation="horizontal" value="55">
      <div slot="primary" class="mn-stack mn-gap--2" style="padding: 1rem">
        <span class="mn-fg--subtle mn-text--sm">Editor</span>
        <pre style="margin: 0">
# Berths

24 berths free tonight.</pre>
      </div>
      <div slot="secondary" class="mn-stack mn-gap--2" style="padding: 1rem">
        <span class="mn-fg--subtle mn-text--sm">Preview</span>
        <strong class="mn-text--lg">Berths</strong>
        <p>24 berths free tonight.</p>
      </div>
    </minnow-window-splitter>
  </minnow-window-splitter>
</div>
```

### Disabled

```html
<!-- example: disabled -->
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 10rem; overflow: hidden">
  <minnow-window-splitter label="Sidebar" value="30" disabled>
    <div slot="primary" style="padding: 1rem">Sidebar</div>
    <div slot="secondary" style="padding: 1rem">The layout is locked while editing.</div>
  </minnow-window-splitter>
</div>
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .bold-splitter {
    --minnow-window-splitter-line-width: var(--minnow-scale-border-width-2);
    --minnow-window-splitter-line-color: var(--minnow-color-text-subtle);
    --minnow-window-splitter-size: var(--minnow-space-8);
  }
</style>
<div class="mn-width--full mn-border mn-rounded--md" style="block-size: 10rem; overflow: hidden">
  <minnow-window-splitter class="bold-splitter" label="Sidebar" value="30">
    <div slot="primary" style="padding: 1rem">Sidebar</div>
    <div slot="secondary" style="padding: 1rem">Main</div>
  </minnow-window-splitter>
</div>
```

Keep the line at 3:1 against the panes, and the hit area at least 24px across.

## Keyboard

The splitter is a Tab stop between the two panes' contents.

| Key                      | Action                                                                  |
| ------------------------ | ----------------------------------------------------------------------- |
| Left Arrow / Right Arrow | Moves a vertical splitter (side-by-side panes) left or right, by `step` |
| Up Arrow / Down Arrow    | Moves a horizontal splitter (stacked panes) up or down, by `step`       |
| Home                     | The primary pane's smallest size (`min`)                                |
| End                      | The primary pane's largest size (`max`)                                 |
| Enter                    | Collapses the primary pane; again, restores its last size               |

A fixed splitter has only Enter. With a pointer, drag the splitter, or click it without dragging
to collapse and restore the primary pane.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property          | Attribute          | Type       | Default      | Description                                                |
| ----------------- | ------------------ | ---------- | ------------ | ---------------------------------------------------------- |
| `value`           | none               | `number`   | the default  | The primary pane's size, in percent; 0 while collapsed.    |
| `defaultValue`    | `value`            | `number`   | `50`         | The starting size.                                         |
| `min`, `max`      | same               | `number`   | `0`, `100`   | The primary pane's smallest and largest size, in percent.  |
| `step`            | `step`             | `number`   | `5`          | How far an arrow key moves it, in percent.                 |
| `orientation`     | `orientation`      | `string`   | `'vertical'` | `vertical` (side by side) or `horizontal` (stacked).       |
| `primaryPosition` | `primary-position` | `string`   | `'start'`    | `start` or `end`: where the primary pane is.               |
| `collapsed`       | `collapsed`        | `boolean`  | `false`      | The primary pane is collapsed.                             |
| `fixed`           | `fixed`            | `boolean`  | `false`      | Only collapses and restores.                               |
| `labelledby`      | `labelledby`       | `string`   | none         | The ID of the primary pane's heading; names the splitter.  |
| `label`           | `label`            | `string`   | none         | The splitter's name when there's no heading to point at.   |
| `valueFormatter`  | none               | `function` | none         | `(value, collapsed) => words`, read instead of the number. |
| `disabled`        | `disabled`         | `boolean`  | `false`      | Can't be focused or moved.                                 |

Methods: `collapse()`, `expand()`, `toggle(force?)` (no events). Read-only: `valueText`. Event:
`minnow-resize` with `{ value, collapsed }`, on every change the user makes. Slots: `primary`,
`secondary`.

## Accessibility notes

- **The splitter is a focusable separator** with a value (the primary pane's size), a minimum of 0
  (it can always collapse), and a maximum. Screen readers announce it as a separator, a splitter,
  or a slider, depending on the screen reader.
- **Name it after the primary pane** with `labelledby` (its heading) or `label`, as APG asks: the
  splitter then says which pane it resizes.
- **Collapsed panes are hidden and inert.** If focus was inside, it moves to the splitter, so it's
  never lost.
- **Dragging has a click alternative:** a click without dragging collapses and restores the pane
  (WCAG 2.5.7), and the keys reach every size.
- **The hit area is 24px across** (WCAG 2.5.8), however thin the line looks.
- **Windows Contrast themes:** the line and focus ring use system colors.

## Known limits

- **Two panes per splitter**: nest splitters for more.
- **Sizes in percent**, not pixels; a pane's minimum in pixels needs your own CSS on the pane.
- **No F6** to move between panes (browsers use it for the address bar).
- **Sizes aren't remembered**: save `minnow-resize`'s detail yourself.
- **Screen reader support for splitters varies**; APG has no example of this pattern yet.

## Do and don't

- **Do** give the container a height, and name the splitter after the primary pane.
- **Do** set `min` and `max` so neither pane gets too small to use.
- **Do** remember the size people choose, if your app has a place to keep it.
- **Don't** use a splitter for content that only needs to be shown or hidden; use a disclosure.
- **Don't** put a splitter inside a scrolling page section without a fixed height: it fills its
  container.
