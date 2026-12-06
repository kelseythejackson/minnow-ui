# Random Content

`<minnow-random-content>` shows one of its children, chosen at random each time the page loads,
or several of them with `count`. The other children stay in your markup, untouched, but aren't
shown: screen readers, the Tab key, and find-in-page never reach them. With `autoplay` it moves to
another choice on a timer, and your page provides the button that pauses it. Newly shown items can
fade in. The element draws nothing of its own: the items lay out as if they were the children of
its parent.

There is no WAI-ARIA APG pattern for random content. Rotation follows the timing rules of the
[APG Carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/): it pauses for
keyboard focus and the mouse, and starts paused for people who prefer reduced motion.

Specification and design decisions: [`random-content.spec.md`](./random-content.spec.md).

## Usage

With a bundler:

```js
import 'minnow/random-content'; // registers <minnow-random-content>
```

```html
<minnow-random-content>
  <p>Tip: press Tab to move between links.</p>
  <p>Tip: Shift + Tab moves back.</p>
  <p>Tip: Space scrolls the page down.</p>
</minnow-random-content>
```

Every element child is an item, except `<template>`, `<script>`, and `<style>`; text between them
is ignored. Load the module early, in the page's `<head>`, so the choice is made before the items
are drawn.

### Random Content or something else?

- **Random Content** for supplementary content that may vary: a tip, a quote, a testimonial, a
  promotion, a few logos from a larger set. The page must make sense whichever item shows.
- **[Carousel](/components/carousel/)** for a sequence people step through themselves, with
  previous and next buttons.
- **Neither** for navigation, controls, or anything people need to find again: show it always.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A tip that varies between visits

Reload the page to see another tip. Each item keeps its own semantics; this aside names itself
with its heading.

```html
<!-- example: default -->
<aside
  aria-labelledby="tip-heading"
  class="mn-stack mn-border mn-rounded--md"
  style="padding: 1rem 1.5rem"
>
  <h3 id="tip-heading">Did you know?</h3>
  <minnow-random-content>
    <p>Press Tab to move to the next link or button, and Shift + Tab to move back.</p>
    <p>Space scrolls the page down; Shift + Space scrolls it up.</p>
    <p>Control + F (Command + F on a Mac) finds words on the page.</p>
    <p>Control + plus (Command + plus) zooms in; Control + 0 resets the zoom.</p>
  </minnow-random-content>
</aside>
```

### Several at once

`count` shows that many items, kept in document order. The element has no box of its own, so the
items lay out in its parent: here a cluster.

```html
<!-- example: count -->
<ul
  class="mn-cluster mn-gap--2"
  style="list-style: none; padding: 0; margin: 0"
  aria-label="Featured makers"
>
  <minnow-random-content count="3">
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 1rem">Fern Pottery</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 1rem">Larch Joinery</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 1rem">Moss Textiles</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 1rem">Birch Bindery</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 1rem">Alder Glass</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 1rem">Rowan Leather</li>
  </minnow-random-content>
</ul>
```

The list still reads as a list of three: the element adds no role, and the unshown items aren't in
the list at all.

### A word in a sentence

The chosen item sits in the text like any other inline element. Keep `autoplay` off here: a
sentence that changes while someone reads it is hard to follow.

```html
<!-- example: inline -->
<p>
  Today's featured color is
  <minnow-random-content
    ><strong>teal</strong><strong>coral</strong><strong>ochre</strong></minnow-random-content
  >.
</p>
```

### Modes

`mode` decides how the next set is chosen:

- `unique` (the default): at random, never the same set twice in a row.
- `random`: at random; the same set may come again.
- `sequence`: the first items first, then the next ones in document order, wrapping. Use it for a
  stable first paint, or when the server decides.

Your own button can show another set with `next()`. Without `autoplay`, a polite `role="status"`
container that your page owns, present before the change, makes screen readers read the new item.

```html
<!-- example: sequence -->
<div class="mn-stack mn-gap--2">
  <div role="status" class="mn-border mn-rounded--md" style="padding: 1rem 1.5rem">
    <minnow-random-content id="facts" mode="sequence">
      <p style="margin: 0">Octopuses have three hearts.</p>
      <p style="margin: 0">A group of flamingos is called a flamboyance.</p>
      <p style="margin: 0">Honey found in ancient tombs can still be eaten.</p>
    </minnow-random-content>
  </div>
  <minnow-button id="facts-next">Show another fact</minnow-button>
</div>
<script>
  document.querySelector('#facts-next').addEventListener('click', () => {
    document.querySelector('#facts').next();
  });
</script>
```

Changes you make in code (`next()`, `selectedIndex`) fire no event; `next()` returns the newly
shown items.

### Entrance animations

`animation` fades newly shown items in after a change: `fade`, or a fade that also moves in from
below (`fade-up`), above (`fade-down`), the start edge (`fade-start`), or the end edge
(`fade-end`). The first choice never animates, and nothing animates for people who prefer reduced
motion. Outgoing items disappear at once.

```html
<!-- example: animation -->
<div class="mn-stack mn-gap--3">
  <minnow-select id="anim-choice" label="Animation" value="fade-up">
    <minnow-option value="fade">fade</minnow-option>
    <minnow-option value="fade-up">fade-up</minnow-option>
    <minnow-option value="fade-down">fade-down</minnow-option>
    <minnow-option value="fade-start">fade-start</minnow-option>
    <minnow-option value="fade-end">fade-end</minnow-option>
    <minnow-option value="none">none</minnow-option>
  </minnow-select>
  <div class="mn-border mn-rounded--md" style="padding: 1rem 1.5rem; overflow: hidden">
    <minnow-random-content id="anim" animation="fade-up">
      <p style="margin: 0">“Simplicity is the ultimate sophistication.”</p>
      <p style="margin: 0">“Less, but better.”</p>
      <p style="margin: 0">“Make it work, make it right, make it fast.”</p>
    </minnow-random-content>
  </div>
  <minnow-button id="anim-next">Show another quote</minnow-button>
</div>
<script>
  {
    const quotes = document.querySelector('#anim');
    document.querySelector('#anim-choice').addEventListener('change', (event) => {
      quotes.animation = event.target.value;
    });
    document.querySelector('#anim-next').addEventListener('click', () => quotes.next());
  }
</script>
```

The fade starts from fully transparent and ends at the item's own opacity and position. Items
written inline (a word in a sentence) get the plain fade, because inline boxes can't move.

### Automatic rotation, with your pause button

`autoplay` moves to the next set every `interval` milliseconds (6000 by default, at least 2000).

**Your page must provide a visible button that pauses and resumes it** (WCAG 2.2.2). Put it right
next to the element, in the same order in your markup as on screen. These examples put it after,
below the items. Rotation also pauses while keyboard focus is inside the element, while the mouse
is over it, and while the page is hidden, and it starts paused for people who prefer reduced
motion. Those pauses don't replace the button: someone whose items hold nothing to focus still
needs it.

```html
<!-- example: autoplay -->
<div class="mn-stack mn-gap--2">
  <div class="mn-border mn-rounded--md" style="padding: 1rem 1.5rem; min-block-size: 3lh">
    <minnow-random-content id="news" autoplay mode="sequence" animation="fade">
      <p style="margin: 0"><strong>New:</strong> hand-thrown mugs from local makers.</p>
      <p style="margin: 0"><strong>This week:</strong> 20% off garden tools.</p>
      <p style="margin: 0"><strong>Always:</strong> free returns for thirty days.</p>
    </minnow-random-content>
  </div>
  <minnow-button id="news-toggle">Pause</minnow-button>
</div>
<script>
  {
    const news = document.querySelector('#news');
    const toggle = document.querySelector('#news-toggle');
    customElements.whenDefined('minnow-random-content').then(async () => {
      await news.updateComplete;
      // Starts "Play" for people who prefer reduced motion.
      let on = news.playing;
      toggle.textContent = on ? 'Pause' : 'Play';
      toggle.addEventListener('click', () => {
        on = !on;
        if (on) news.play();
        else news.pause();
        toggle.textContent = on ? 'Pause' : 'Play';
      });
    });
  }
</script>
```

The button's label follows its own clicks, not `playing`: `playing` also turns false while the
mouse or focus pauses rotation, and the label mustn't flip then. `play()` also overrides those
pauses until `pause()`. Name the button with a word for what it will do ("Pause", "Play"), in your
page's language.

Keep the items' heights similar, or reserve space as this example does (`min-block-size`), so the
page doesn't move on each change. Never wrap an `autoplay` element in a live region.

### Choosing a specific item

`selected-index` shows that item (and, with `count` above 1, the ones after it) instead of the
mode's choice. Use it when the server or a saved preference decides; setting `selectedIndex` from
code does the same, without an event.

```html
<!-- example: selected-index -->
<minnow-random-content selected-index="2">
  <p>Good morning.</p>
  <p>Good afternoon.</p>
  <p>Good evening.</p>
</minnow-random-content>
```

### Reacting to the choice

`minnow-select` fires once for the first choice (`cause: 'initial'`), after it is drawn, and on
each automatic rotation step (`cause: 'rotation'`), with the newly shown `items` and the `index` of
the first. A listener added after the element is defined can miss the first one: read
`selectedItems` after `updateComplete` instead, as the second half of this script does.

```html
<!-- example: events -->
<minnow-random-content id="greeting">
  <p>Hello!</p>
  <p>Hi there!</p>
  <p>Welcome back!</p>
</minnow-random-content>
<p id="greeting-log">Waiting for the choice…</p>
<script>
  {
    const greeting = document.querySelector('#greeting');
    const log = document.querySelector('#greeting-log');
    let seen = false;
    greeting.addEventListener('minnow-select', (event) => {
      seen = true;
      const { items, index, cause } = event.detail;
      log.textContent = `${cause}: item ${index}, “${items[0].textContent}”`;
    });
    // For listeners added late (a framework mounting after the element is defined):
    customElements.whenDefined('minnow-random-content').then(async () => {
      await greeting.updateComplete;
      if (!seen) log.textContent = `Showing item ${greeting.selectedIndex}`;
    });
  }
</script>
```

### Before the script loads, and without JavaScript

Until the element is defined, the browser shows every item. This rule shows only the first one
then, and also when JavaScript doesn't run:

```html
<!-- example: no-js -->
<style>
  minnow-random-content:not(:defined) > :not(:first-child) {
    display: none;
  }
</style>
<minnow-random-content>
  <p>First item: shown before the script loads, and without JavaScript.</p>
  <p>Second item.</p>
  <p>Third item.</p>
</minnow-random-content>
```

Prefer this rule to the `mn-defined` utility here: `mn-defined` hides the items but still lays all
of them out, so the space jumps when the choice is made, and their images still start loading.

### With no items

The element shows nothing, and matches `:state(empty)`, which you can use to hide what surrounds
it. It chooses as soon as an item is added.

```html
<!-- example: empty -->
<style>
  .maybe-quote:has(minnow-random-content:state(empty)) {
    display: none;
  }
</style>
<p>The box below is hidden, because its element has no items.</p>
<blockquote class="maybe-quote mn-border mn-rounded--md" style="padding: 1rem 1.5rem">
  <minnow-random-content></minnow-random-content>
</blockquote>
```

### Right-to-left

`fade-start` and `fade-end` follow each item's direction: in right-to-left text, `fade-start`
comes in from the right.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar" class="mn-stack mn-gap--2">
  <div class="mn-border mn-rounded--md" style="padding: 1rem 1.5rem; overflow: hidden">
    <minnow-random-content id="rtl-tips" animation="fade-start" mode="sequence">
      <p style="margin: 0">اضغط Tab للانتقال إلى الرابط التالي.</p>
      <p style="margin: 0">اضغط مسافة لتمرير الصفحة إلى الأسفل.</p>
      <p style="margin: 0">اضغط Control + F للبحث في الصفحة.</p>
    </minnow-random-content>
  </div>
  <minnow-button id="rtl-next">نصيحة أخرى</minnow-button>
</div>
<script>
  document.querySelector('#rtl-next').addEventListener('click', () => {
    document.querySelector('#rtl-tips').next();
  });
</script>
```

### Theming with tokens

Three tokens shape the entrance animation: its duration, easing, and how far a directional fade
travels. Under reduced motion the duration falls back to 0s, which skips it.

```html
<!-- example: theming-tokens -->
<style>
  .slow-quotes {
    --minnow-random-content-animation-duration: 600ms;
    --minnow-random-content-animation-distance: var(--minnow-space-6);
    --minnow-random-content-animation-easing: cubic-bezier(0.2, 0.8, 0.2, 1);
  }
</style>
<div class="mn-stack mn-gap--2">
  <div class="mn-border mn-rounded--md" style="padding: 1rem 1.5rem; overflow: hidden">
    <minnow-random-content id="slow" class="slow-quotes" animation="fade-up" mode="sequence">
      <p style="margin: 0">“Well begun is half done.”</p>
      <p style="margin: 0">“Little by little, one travels far.”</p>
      <p style="margin: 0">“Measure twice, cut once.”</p>
    </minnow-random-content>
  </div>
  <minnow-button id="slow-next">Show another</minnow-button>
</div>
<script>
  document.querySelector('#slow-next').addEventListener('click', () => {
    document.querySelector('#slow').next();
  });
</script>
```

To give the element a box of its own (a flex row for `count` above 1), set `display` on it:
`minnow-random-content { display: flex; gap: var(--minnow-space-2); }`.

## Keyboard

Random Content has no keys of its own. The shown items' links, buttons, and fields keep theirs,
and Tab moves only through the shown items.

| Key               | Action                                                          |
| ----------------- | --------------------------------------------------------------- |
| Tab / Shift + Tab | Through the shown items' controls; the unshown ones are skipped |

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property        | Attribute        | Type                                                                         | Default       | Description                                                              |
| --------------- | ---------------- | ---------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------ |
| `count`         | `count`          | `number`                                                                     | `1`           | How many items show at once, in document order.                          |
| `mode`          | `mode`           | `'unique' \| 'random' \| 'sequence'`                                         | `'unique'`    | How the next set is chosen.                                              |
| `autoplay`      | `autoplay`       | `boolean`                                                                    | `false`       | Moves on every `interval`; your page provides the pause button.          |
| `interval`      | `interval`       | `number`                                                                     | `6000`        | Milliseconds per set while rotating (at least 2000).                     |
| `animation`     | `animation`      | `'none' \| 'fade' \| 'fade-up' \| 'fade-down' \| 'fade-start' \| 'fade-end'` | `'none'`      | How newly shown items enter after a change.                              |
| `selectedIndex` | `selected-index` | `number`                                                                     | chosen        | The first shown item's index; setting it shows that item, with no event. |
| `playing`       | none             | `boolean`                                                                    | n/a           | Read-only: rotating right now.                                           |
| `selectedItems` | none             | `Element[]`                                                                  | n/a           | Read-only: the shown items.                                              |
| `items`         | none             | `Element[]`                                                                  | n/a           | Read-only: every item.                                                   |
| `random`        | none             | `() => number`                                                               | `Math.random` | The function used to choose, for seeded tests and screenshots.           |

Methods: `next()` (shows the next set, returns the new items, no event), `play()`, `pause()` (for
your pause button, no events).

Events: `minnow-select` (`{ items, index, cause }`, `cause` `'initial'` or `'rotation'`).

Part: `base` (`display: contents`). Custom states: `:state(empty)`, `:state(playing)`,
`:state(entering)`.

## Accessibility notes

- **No role of its own:** the element adds nothing to the accessibility tree. Each item carries
  its own semantics (a heading, a `<blockquote>`, a `<figure>`); give image-only items their own
  text alternative.
- **Unshown items are gone, not hidden:** they aren't in the accessibility tree, the Tab order, or
  find-in-page.
- **Pause button** (WCAG 2.2.2): with `autoplay`, your page must provide one, next to the element,
  in the same order in the markup as on screen. Rotation pauses for keyboard focus and the mouse,
  and starts paused under reduced motion, but those don't replace the button.
- **Focus is kept:** if a change from code (`next()`, `selectedIndex`, removing the shown item)
  hides the focused item, focus moves to the first control in the new item, or to the new item
  itself until it loses focus.
- **Announcements:** none of its own. Without `autoplay`, a polite status region your page owns
  can announce a change your button makes.
- **Motion:** entrance animations are skipped under reduced motion.

## Known limits

- **Unshown items are still in their form:** their fields are submitted, and a `required` empty
  field there makes the form invalid where nobody can see it. Don't put form controls in items.
- **Unshown items still load** eager images, and before the element is defined, their lazy images
  too in Chrome and Firefox. Use `loading="lazy"` on item images, load the module early, and don't
  put autoplaying media or iframes in items.
- **No ID references into items** from outside (`aria-describedby`, `<label for>`): an unshown
  target gives nothing.
- **No exit animation:** outgoing items disappear at once.
- **No swiping, previous / next, or picker:** that's [Carousel](/components/carousel/).

## Do and don't

- **Do** make every item interchangeable: the page must make sense whichever one shows.
- **Do** provide a visible pause button next to every `autoplay` element.
- **Do** keep item heights similar, or reserve space, so the page doesn't shift.
- **Do** add the `:not(:defined)` rule, so only the first item shows before the script loads.
- **Don't** use it for navigation, controls, or anything people need to find again.
- **Don't** put essential information in an item people may never see.
- **Don't** put form controls, autoplaying media, or iframes in items.
- **Don't** wrap an `autoplay` element in a live region.
