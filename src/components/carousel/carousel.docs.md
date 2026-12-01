# Carousel

`<minnow-carousel>` shows a set of slides one at a time, with previous and next buttons, an
optional row of dots to pick a slide, and optional automatic rotation with a button to stop and
start it. It implements the
[WAI-ARIA APG Carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/): a landmark
described as "carousel", slides described as "slide", rotation that stops for keyboard focus and
pauses for the mouse, and new slides announced while it isn't rotating.

Specification and design decisions: [`carousel.spec.md`](./carousel.spec.md).

## Usage

With a bundler:

```js
import 'minnow/carousel'; // registers <minnow-carousel> and <minnow-carousel-slide>
```

```html
<minnow-carousel label="Featured stories">
  <minnow-carousel-slide label="Spring sale">…</minnow-carousel-slide>
  <minnow-carousel-slide label="New in store">…</minnow-carousel-slide>
  <minnow-carousel-slide label="Free returns">…</minnow-carousel-slide>
</minnow-carousel>
```

Name the carousel with `label` (or point `labelledby` at a visible heading) and each slide with
`label`, or point the slide's `labelledby` at a heading inside it. Leave the words "carousel" and
"slide" out of the names: screen readers add them. A slide without a name is called "2 of 3".

### Carousel or something else?

A carousel hides most of its content, and many people never see past the first slide. Prefer
showing the content:

- **A grid of [Cards](/components/card/)** for a few items of equal weight.
- **[Tabs](/components/tabs/)** for a few panels people choose between, without rotation.
- **A carousel** for a short sequence that really needs one place on the page: a set of
  photographs, steps, or highlights.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Basic

Previous and next buttons; the carousel wraps from the last slide to the first.

```html
<!-- example: default -->
<minnow-carousel label="Getting started" class="mn-width--full">
  <minnow-carousel-slide labelledby="step-1">
    <div class="mn-stack mn-border mn-rounded--md" style="padding: 1.5rem">
      <h3 id="step-1">Create an account</h3>
      <p>It takes a minute, and you only need an email address.</p>
    </div>
  </minnow-carousel-slide>
  <minnow-carousel-slide labelledby="step-2">
    <div class="mn-stack mn-border mn-rounded--md" style="padding: 1.5rem">
      <h3 id="step-2">Invite your team</h3>
      <p>Send invitations from the settings page.</p>
    </div>
  </minnow-carousel-slide>
  <minnow-carousel-slide labelledby="step-3">
    <div class="mn-stack mn-border mn-rounded--md" style="padding: 1.5rem">
      <h3 id="step-3">Start your first project</h3>
      <p>Pick a template, or start from a blank page.</p>
    </div>
  </minnow-carousel-slide>
</minnow-carousel>
```

### Dots to pick a slide

`picker="tabs"` adds a row of dots after the buttons. They're one Tab stop: the arrow keys move
between them and show each slide.

```html
<!-- example: tabs -->
<minnow-carousel label="Gallery" picker="tabs" class="mn-width--full">
  <minnow-carousel-slide label="Harbour at dawn">
    <div class="mn-border mn-rounded--md" style="padding: 3rem 1.5rem; text-align: center">
      Harbour at dawn
    </div>
  </minnow-carousel-slide>
  <minnow-carousel-slide label="Market street">
    <div class="mn-border mn-rounded--md" style="padding: 3rem 1.5rem; text-align: center">
      Market street
    </div>
  </minnow-carousel-slide>
  <minnow-carousel-slide label="Lighthouse">
    <div class="mn-border mn-rounded--md" style="padding: 3rem 1.5rem; text-align: center">
      Lighthouse
    </div>
  </minnow-carousel-slide>
</minnow-carousel>
```

### Automatic rotation

`autoplay` rotates the slides every `interval` milliseconds (6000 by default, at least 2000) and
adds a button to stop and start it, first in the row. Rotation stops when keyboard focus enters the
carousel and stays stopped until someone presses that button; it pauses while the mouse is over the
carousel and while the page is hidden. It starts stopped for people who prefer reduced motion.

```html
<!-- example: autoplay -->
<minnow-carousel label="This week" autoplay picker="tabs" class="mn-width--full">
  <minnow-carousel-slide label="Spring sale">
    <div class="mn-border mn-rounded--md" style="padding: 2rem 1.5rem">
      <strong>Spring sale.</strong> 20% off garden tools until Sunday.
    </div>
  </minnow-carousel-slide>
  <minnow-carousel-slide label="New in store">
    <div class="mn-border mn-rounded--md" style="padding: 2rem 1.5rem">
      <strong>New in store.</strong> Hand-thrown mugs from local makers.
    </div>
  </minnow-carousel-slide>
  <minnow-carousel-slide label="Free returns">
    <div class="mn-border mn-rounded--md" style="padding: 2rem 1.5rem">
      <strong>Free returns.</strong> Thirty days, no questions asked.
    </div>
  </minnow-carousel-slide>
</minnow-carousel>
```

### Reacting to changes

`minnow-select` fires when a different slide shows, with the slide, its index, and its `cause`:
`'user'` for the buttons and dots, `'rotation'` for automatic rotation. `minnow-toggle` fires when
someone presses the rotation button.

```html
<!-- example: events -->
<minnow-carousel id="tour" label="Tour" class="mn-width--full">
  <minnow-carousel-slide label="Welcome">
    <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">Welcome.</p>
  </minnow-carousel-slide>
  <minnow-carousel-slide label="Your dashboard">
    <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">Your dashboard.</p>
  </minnow-carousel-slide>
</minnow-carousel>
<p id="tour-status">Showing: Welcome</p>
<script>
  {
    const tour = document.querySelector('#tour');
    tour.addEventListener('minnow-select', (event) => {
      document.querySelector('#tour-status').textContent =
        `Showing: ${event.detail.slide.label} (${event.detail.cause})`;
    });
  }
</script>
```

### Not a landmark

A carousel is a named landmark (`region`) by default, as in APG's examples, so screen reader
users can jump to it. On a page with several carousels, use `group` so they don't crowd the
landmark list.

```html
<!-- example: group -->
<minnow-carousel label="Related products" group class="mn-width--full">
  <minnow-carousel-slide label="Watering can">
    <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">Watering can</p>
  </minnow-carousel-slide>
  <minnow-carousel-slide label="Trowel">
    <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">Trowel</p>
  </minnow-carousel-slide>
</minnow-carousel>
```

### Another language

Every word the carousel adds is an attribute, and `slideLabelFormatter` names unnamed slides.

```html
<!-- example: localized -->
<minnow-carousel
  id="es"
  lang="es"
  label="Destacados"
  role-description="carrusel"
  slide-role-description="diapositiva"
  previous-label="Diapositiva anterior"
  next-label="Diapositiva siguiente"
  start-label="Iniciar presentación automática"
  stop-label="Detener presentación automática"
  picker-label="Elegir diapositiva"
  picker="tabs"
  class="mn-width--full"
>
  <minnow-carousel-slide>
    <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">Uno</p>
  </minnow-carousel-slide>
  <minnow-carousel-slide>
    <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">Dos</p>
  </minnow-carousel-slide>
</minnow-carousel>
<script>
  customElements.whenDefined('minnow-carousel').then(() => {
    document.querySelector('#es').slideLabelFormatter = (n, total) => `${n} de ${total}`;
  });
</script>
```

### Right-to-left

The carousel follows the page or ancestor `dir`: the row starts at the right, the chevrons point
the other way, and in the dots Left moves to the next slide.

```html
<!-- example: rtl -->
<div dir="rtl" lang="ar" class="mn-width--full">
  <minnow-carousel
    label="معرض"
    picker="tabs"
    role-description="عرض شرائح"
    slide-role-description="شريحة"
  >
    <minnow-carousel-slide label="الميناء">
      <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">الميناء</p>
    </minnow-carousel-slide>
    <minnow-carousel-slide label="السوق">
      <p class="mn-border mn-rounded--md" style="padding: 1.5rem; margin: 0">السوق</p>
    </minnow-carousel-slide>
  </minnow-carousel>
</div>
```

### Theming with tokens

The buttons use Button's `--minnow-button-*` tokens; the dots and the fade have their own.

```html
<!-- example: theming-tokens -->
<style>
  .quiet-carousel {
    --minnow-button-bg: var(--minnow-color-surface);
    --minnow-button-fg: var(--minnow-color-text);
    --minnow-button-border-color: var(--minnow-color-border);
    --minnow-carousel-tab-color-selected: var(--minnow-color-text);
    --minnow-carousel-transition: 0s;
  }
</style>
<minnow-carousel class="quiet-carousel mn-width--full" label="Quotes" picker="tabs">
  <minnow-carousel-slide label="First quote">
    <blockquote style="margin: 0">“Small and sturdy.”</blockquote>
  </minnow-carousel-slide>
  <minnow-carousel-slide label="Second quote">
    <blockquote style="margin: 0">“Exactly what we needed.”</blockquote>
  </minnow-carousel-slide>
</minnow-carousel>
```

## Keyboard

| Key                       | Action                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| Tab / Shift + Tab         | Through the rotation button, previous, next, the dots (one stop), then the slide's content |
| Enter / Space on a button | Stops or starts rotation, or shows the previous / next slide; focus stays on the button    |
| Right / Left on the dots  | The next / previous slide, wrapping (swapped in right-to-left)                             |
| Home / End on the dots    | The first / last slide                                                                     |

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### `<minnow-carousel>`

| Property                                                               | Attribute                                    | Type                    | Default                     | Description                                            |
| ---------------------------------------------------------------------- | -------------------------------------------- | ----------------------- | --------------------------- | ------------------------------------------------------ |
| `label`                                                                | `label`                                      | `string`                | none                        | The carousel's name, without the word "carousel".      |
| `labelledby`                                                           | `labelledby`                                 | `string`                | none                        | The ID of a visible label; wins over `label`.          |
| `index`                                                                | `index`                                      | `number`                | `0`                         | The shown slide (0-based); setting it fires no events. |
| `autoplay`                                                             | `autoplay`                                   | `boolean`               | `false`                     | Rotates automatically, with a stop / start button.     |
| `interval`                                                             | `interval`                                   | `number`                | `6000`                      | Milliseconds per slide while rotating (at least 2000). |
| `picker`                                                               | `picker`                                     | `'none' \| 'tabs'`      | `'none'`                    | Dots for choosing a slide.                             |
| `group`                                                                | `group`                                      | `boolean`               | `false`                     | Not a landmark: the `group` role instead of `region`.  |
| `playing`                                                              | none                                         | `boolean`               | n/a                         | Read-only: rotating right now.                         |
| `slides`                                                               | none                                         | `MinnowCarouselSlide[]` | n/a                         | Read-only: the slides.                                 |
| `roleDescription`, `slideRoleDescription`                              | `role-description`, `slide-role-description` | `string`                | locale: `carousel`, `slide` | The words for "carousel" and "slide".                  |
| `previousLabel`, `nextLabel`, `startLabel`, `stopLabel`, `pickerLabel` | `previous-label`, …                          | `string`                | locale terms                | The controls' names.                                   |
| `slideLabelFormatter`                                                  | none                                         | `(n, total) => string`  | locale: `slideOf`           | Names slides that have no `label`.                     |

Methods: `next()`, `previous()`, `goTo(index)` (wrapping, no events), `play()`, `pause()` (as the
rotation button, no events).

Events: `minnow-select` (`{ slide, index, cause }`), `minnow-toggle` (`{ pressed }`).

Parts: `base`, `controls`, `rotation`, `previous`, `next`, `picker`, `tab`, `slides`.

### `<minnow-carousel-slide>`

`label`, `labelledby` (a heading inside the slide). Part: `base`.

### Tokens

| Token                                  | Falls back to                     |
| -------------------------------------- | --------------------------------- |
| `--minnow-carousel-gap`                | `--minnow-space-2`                |
| `--minnow-carousel-tab-size`           | `--minnow-space-3`                |
| `--minnow-carousel-tab-color`          | `--minnow-color-border`           |
| `--minnow-carousel-tab-color-selected` | `--minnow-color-action-bg`        |
| `--minnow-carousel-transition`         | `--minnow-motion-duration-medium` |
| `--minnow-button-*`                    | As in Button (the three buttons)  |

## Accessibility notes

- **Roles:** the carousel is a named `region` (or `group`) described as "carousel"; each slide a
  `group` described as "slide" (a `tabpanel` with dots), named by its label or "2 of 3".
- **Only the shown slide is on the page:** the others are hidden, so screen readers and the Tab
  key never reach a slide that isn't visible.
- **Announcements:** while the carousel isn't rotating, a newly shown slide is announced (a polite
  live region); while it rotates, nothing is announced, so it doesn't interrupt.
- **Rotation control** (WCAG 2.2.2): the stop / start button comes first and is named for what it
  will do. Focus inside the carousel stops rotation for good, until the button; the mouse only
  pauses it.
- **Buttons don't move focus**, so people can press next again and again.
- **Targets** are at least 24 × 24 CSS px, dots included.
- **Windows Contrast themes:** the buttons keep their edges, and the selected dot uses Highlight.

## Known limits

- **One slide at a time**; no peeking at the next slide.
- **No swiping** on touch screens: use the buttons or dots.
- **No buttons-per-slide picker** (APG's "grouped" style, a Tab stop per slide); the dots are one
  stop.
- **Slide announcements** in a shadow root's live region are confirmed per screen reader in
  testing; they may be read in full.

## Do and don't

- **Do** prefer showing content over hiding it in a carousel.
- **Do** name the carousel and each slide, without "carousel" or "slide".
- **Do** keep `autoplay` off unless rotation really helps, and give each slide time to read.
- **Don't** put essential information only in a slide people may never see.
- **Don't** shorten `interval` for long slides; people need time to read them.
