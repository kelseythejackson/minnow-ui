# Card

`<minnow-card>` groups a heading, an optional image, a description, and actions into one
consistent box. It is a plain container: you write the heading, the link, and the content, with
their own native semantics, and Card arranges them, keeps the heading first in reading order,
and themes them with Minnow's tokens. There is no WAI-ARIA APG card pattern; the heading link
follows the [APG Link pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/), and Card adds no
keyboard behavior of its own.

Specification and design decisions: [`card.spec.md`](./card.spec.md).

```html
<!-- example: hero -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <h3>Weekend trips by boat</h3>
  <div class="mn-grid mn-grid--cols-3 mn-gap--3">
    <minnow-card>
      <h4 slot="heading">A weekend in Penzance</h4>
      <img
        slot="media"
        alt=""
        width="400"
        height="200"
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200'%3E%3Crect width='400' height='200' fill='%23cfe0f0'/%3E%3Ccircle cx='300' cy='60' r='26' fill='%23f2c46d'/%3E%3Cpath d='M0 120q100-40 200 0v80H0z' fill='%235f8f6e'/%3E%3Crect y='136' width='400' height='64' fill='%234f7fa6'/%3E%3Cpath d='M220 136h60l-10 12h-40z' fill='%23ffffff'/%3E%3Cpath d='M248 136v-40l22 36z' fill='%23ffffff'/%3E%3C/svg%3E"
      />
      <p>Harbour walks, the lido, and fish by the quay.</p>
      <p class="mn-fg--subtle mn-text--sm">2 nights · from $240</p>
    </minnow-card>
    <minnow-card>
      <h4 slot="heading">Scilly in a day</h4>
      <img
        slot="media"
        alt=""
        width="400"
        height="200"
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200'%3E%3Crect width='400' height='200' fill='%23f6d7b0'/%3E%3Ccircle cx='300' cy='60' r='26' fill='%23f29a5b'/%3E%3Cpath d='M0 120q100-40 200 0v80H0z' fill='%237a9a6e'/%3E%3Crect y='136' width='400' height='64' fill='%234f7fa6'/%3E%3Cpath d='M220 136h60l-10 12h-40z' fill='%23ffffff'/%3E%3Cpath d='M248 136v-40l22 36z' fill='%23ffffff'/%3E%3C/svg%3E"
      />
      <p>Leave at dawn, back by the evening tide.</p>
      <p class="mn-fg--subtle mn-text--sm">Day trip · from $90</p>
    </minnow-card>
    <minnow-card>
      <h4 slot="heading">Falmouth by sail</h4>
      <img
        slot="media"
        alt=""
        width="400"
        height="200"
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200'%3E%3Crect width='400' height='200' fill='%23d9e6ee'/%3E%3Ccircle cx='300' cy='60' r='26' fill='%23f2c46d'/%3E%3Cpath d='M0 120q100-40 200 0v80H0z' fill='%236d8c5a'/%3E%3Crect y='136' width='400' height='64' fill='%233d6b8f'/%3E%3Cpath d='M220 136h60l-10 12h-40z' fill='%23ffffff'/%3E%3Cpath d='M248 136v-40l22 36z' fill='%23ffffff'/%3E%3C/svg%3E"
      />
      <p>A gentle passage along the Lizard coast.</p>
      <p class="mn-fg--subtle mn-text--sm">3 nights · from $380</p>
    </minnow-card>
  </div>
</section>
```

## Usage

With a bundler:

```js
import 'minnow/card'; // registers <minnow-card>
```

```html
<minnow-card>
  <h3 slot="heading"><a href="/guides/theming/">Theming guide</a></h3>
  <p>Change colors, corners, and spacing for every component at once.</p>
</minnow-card>
```

Put the heading in the `heading` slot, at the level that fits where the cards sit on the page;
the card logs a console warning if it has no heading. Put an image in `media`, buttons and
secondary links in `actions`, and everything else in the default slot.

### Card or plain markup?

A card is only worth it when you have several similar items to show side by side, such as
articles, products, or settings sections. For a single block of content, use plain HTML
(`<section>` with a heading). Use `<minnow-card>` when you want:

- the same structure every time: heading first for screen readers, image on top for sighted
  users, actions lined up at the bottom of a row;
- Minnow's tokens and parts for the surface, edge, corners, and spacing;
- an optional `article` role for self-contained items, named by the card's heading.

Card never makes the whole card a link or a button. To make the whole card clickable, use the
stretched-link recipe below, which keeps one real link in the heading.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### Heading and text

The smallest card: a heading and a description.

```html
<!-- example: default -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <h3>Help topics</h3>
  <div class="mn-grid mn-grid--cols-3 mn-gap--3">
    <minnow-card>
      <h4 slot="heading">Booking a berth</h4>
      <p>Dates, boat length, and what to bring.</p>
    </minnow-card>
    <minnow-card>
      <h4 slot="heading">Paying and refunds</h4>
      <p>Cards we take and how refunds work.</p>
    </minnow-card>
    <minnow-card>
      <h4 slot="heading">Arriving by night</h4>
      <p>Lights, the channel, and who to call.</p>
    </minnow-card>
  </div>
</section>
```

### With an image

The image sits at the top, edge to edge, but screen readers reach the heading first. Use
`alt=""` when the image only illustrates the heading.

```html
<!-- example: media -->
<section class="mn-grid mn-grid--cols-2 mn-gap--4 mn-align--center mn-width--full">
  <div class="mn-stack mn-gap--2">
    <h3>Our pontoons</h3>
    <p>Four pontoons, 120 berths, and a fuel dock at the harbour mouth.</p>
  </div>
  <minnow-card>
    <h4 slot="heading">Pontoon C</h4>
    <img
      slot="media"
      alt=""
      width="400"
      height="200"
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 200'%3E%3Crect width='400' height='200' fill='%23bcd6e6'/%3E%3Ccircle cx='300' cy='60' r='26' fill='%23f7e3a1'/%3E%3Cpath d='M0 120q100-40 200 0v80H0z' fill='%238aa37a'/%3E%3Crect y='136' width='400' height='64' fill='%2335688f'/%3E%3Cpath d='M220 136h60l-10 12h-40z' fill='%23ffffff'/%3E%3Cpath d='M248 136v-40l22 36z' fill='%23ffffff'/%3E%3C/svg%3E"
    />
    <p>Berths for boats up to 14 m, with shore power and water.</p>
  </minnow-card>
</section>
```

### With actions

Actions sit at the bottom, so cards of different lengths line up in a row.

```html
<!-- example: actions -->
<div class="mn-grid mn-grid--cols-3 mn-gap--4 mn-width--full">
  <section class="mn-stack mn-gap--2" style="grid-column: span 2">
    <span class="mn-fg--subtle mn-text--sm">Account · Notifications</span>
    <h3>Notifications</h3>
    <p>Choose what we send you.</p>
    <minnow-switch checked>Booking confirmations</minnow-switch>
    <minnow-switch>Berth openings near you</minnow-switch>
  </section>
  <minnow-card>
    <h4 slot="heading">Weekly harbour news</h4>
    <p>Berth openings, works, and events, every Monday.</p>
    <minnow-button slot="actions" variant="primary">Subscribe</minnow-button>
  </minnow-card>
</div>
```

### Whole card clickable

The stretched-link recipe makes the whole card follow its heading link, without wrapping
anything in a link. The link's `::after` covers the card (the card is `position: relative`), and
the body and actions are raised above it, so their text can be selected and their controls still
work. The focus ring goes around the whole card.

```html
<!-- example: linked -->
<style>
  .linked-card [slot='heading'] a {
    color: inherit;
    text-decoration: none;
  }
  .linked-card [slot='heading'] a:hover {
    text-decoration: underline;
  }
  .linked-card [slot='heading'] a::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: var(--minnow-card-radius, var(--minnow-radius-popup));
  }
  .linked-card > :not([slot='heading'], [slot='media']) {
    position: relative;
    z-index: 1;
  }
  .linked-card:has([slot='heading'] a:hover) {
    --minnow-card-border-color: var(--minnow-card-border-color-hover, var(--minnow-color-border));
  }
  .linked-card [slot='heading'] a:focus-visible {
    outline: none;
  }
  .linked-card [slot='heading'] a:focus-visible::after {
    outline: var(--minnow-focus-ring-width) solid var(--minnow-focus-ring-color);
    outline-offset: var(--minnow-focus-ring-offset);
  }
</style>
<minnow-card class="linked-card">
  <h3 slot="heading"><a href="#theming">Theming guide</a></h3>
  <p>Change colors, corners, and spacing for every component at once.</p>
  <minnow-button slot="actions">Save for later</minnow-button>
</minnow-card>
```

### A list of cards

Put several cards in a list, so screen readers announce how many there are. The grid is your
CSS; the cards fill their cells and line up their actions.

```html
<!-- example: list -->
<style>
  .card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
    gap: 1rem;
    inline-size: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
<ul class="card-grid">
  <li>
    <minnow-card>
      <h3 slot="heading">Button</h3>
      <p>Runs an action or submits a form.</p>
    </minnow-card>
  </li>
  <li>
    <minnow-card>
      <h3 slot="heading">Switch</h3>
      <p>Turns a setting on or off right away.</p>
    </minnow-card>
  </li>
  <li>
    <minnow-card>
      <h3 slot="heading">Select</h3>
      <p>Lets people choose one option from a list that opens below the field.</p>
    </minnow-card>
  </li>
</ul>
```

### Article

Set `article` for self-contained items, such as a post or a product, that make sense on their
own. The card gets the `article` role, named by its heading. Leave it off for cards that are
just links to other pages. Cards inside a [Feed](/components/feed/) become articles on their own,
with their position, and take focus with a ring (`--minnow-card-focus-ring-*` tokens).

```html
<!-- example: article -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <h3>Harbour news</h3>
  <div class="mn-grid mn-grid--cols-2 mn-gap--3">
    <minnow-card article>
      <h4 slot="heading">Fuel dock reopens</h4>
      <p>New pumps and a longer pontoon for bigger boats.</p>
      <p class="mn-fg--subtle mn-text--sm"><time datetime="2026-11-28">28 November 2026</time></p>
    </minnow-card>
    <minnow-card article>
      <h4 slot="heading">Winter rates announced</h4>
      <p>Lower nightly prices from 1 November to 31 March.</p>
      <p class="mn-fg--subtle mn-text--sm"><time datetime="2026-11-14">14 November 2026</time></p>
    </minnow-card>
  </div>
</section>
```

### Theming with tokens

Component tokens change one card or all of them; the fallbacks are Minnow's semantic tokens.

```html
<!-- example: theming-tokens -->
<style>
  .raised-card {
    --minnow-card-border-color: transparent;
    --minnow-card-shadow: 0 1px 2px rgb(18 18 18 / 0.08), 0 6px 16px rgb(18 18 18 / 0.12);
    --minnow-card-radius: 1rem;
    --minnow-card-padding: 1.5rem 1.75rem;
  }
</style>
<minnow-card class="raised-card">
  <h3 slot="heading">Raised card</h3>
  <p>A shadow instead of an edge. In forced colors the shadow is removed and the edge returns.</p>
</minnow-card>
```

When you change colors, check that the text still has at least 4.5:1 against the card's
background.

### Theming with parts

Parts style what tokens don't cover.

```html
<!-- example: theming-parts -->
<style>
  .compact-card::part(media) {
    aspect-ratio: 3 / 1;
  }
  .compact-card::part(actions) {
    justify-content: flex-end;
  }
</style>
<minnow-card class="compact-card">
  <h3 slot="heading">Compact</h3>
  <img
    slot="media"
    alt=""
    width="400"
    height="200"
    style="block-size: 100%; object-fit: cover"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 2'%3E%3Crect width='4' height='2' fill='%23b4b4b4'/%3E%3C/svg%3E"
  />
  <p>A shorter image and actions on the end side.</p>
  <minnow-button slot="actions">Open</minnow-button>
</minnow-card>
```

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

### Properties and attributes

| Property  | Attribute | Type      | Default | Description                                                              |
| --------- | --------- | --------- | ------- | ------------------------------------------------------------------------ |
| `article` | `article` | `boolean` | `false` | Gives the card the `article` role, named by its first heading. Reflects. |

### Events

None of its own. Native events from the content (`click`, `focus`, `keydown`, and so on) pass
through.

### Slots

| Slot      | Description                                                               |
| --------- | ------------------------------------------------------------------------- |
| `heading` | The card's heading (`h1`–`h6`), usually containing its link.              |
| `media`   | An image, picture, or video, shown at the top and read after the heading. |
| (default) | The body: description and metadata.                                       |
| `actions` | Secondary buttons and links, at the bottom.                               |

### Parts

| Part      | Description                    |
| --------- | ------------------------------ |
| `base`    | The card's box.                |
| `heading` | Wrapper of the `heading` slot. |
| `media`   | Wrapper of the `media` slot.   |
| `body`    | Wrapper of the default slot.   |
| `actions` | Wrapper of the `actions` slot. |

### CSS custom properties

| Token                              | Falls back to                  |
| ---------------------------------- | ------------------------------ |
| `--minnow-card-bg`                 | `--minnow-color-surface`       |
| `--minnow-card-fg`                 | `--minnow-color-text`          |
| `--minnow-card-border-width`       | `--minnow-border-width`        |
| `--minnow-card-border-color`       | `--minnow-color-border-subtle` |
| `--minnow-card-border-color-hover` | `--minnow-color-border`        |
| `--minnow-card-radius`             | `--minnow-radius-popup`        |
| `--minnow-card-padding`            | `--minnow-space-6`             |
| `--minnow-card-gap`                | `--minnow-space-3`             |
| `--minnow-card-shadow`             | `none`                         |

## Accessibility notes

- **The heading is yours, and it matters.** Screen reader users move between cards by heading,
  so give every card one, at the level that fits the page (an `h3` under a section's `h2`). The
  card logs a console warning, once per page, when a card has no heading.
- **Reading order is heading, image, body, actions,** whatever order you write them in and
  wherever the image appears visually.
- **One link per destination.** Put the card's link in the heading, so its name is the heading
  text. Don't add a "Read more" action to the same place: it repeats the link and adds a Tab stop.
- **Never wrap a card in a link or a button.** A link's name becomes all the card's text, and a
  button hides the heading from screen readers. Use the stretched-link recipe instead.
- **Images:** use `alt=""` when the image only illustrates the heading; write alt text only when
  it adds information.
- **Lists:** put a set of cards in a `<ul>` with each card in an `<li>`, so screen readers say how
  many there are.
- **`article`** is for self-contained items. With it, screen readers can move by article and
  announce its name. Don't set it on cards that are only links to other pages.
- **Removing a card:** if focus is inside a card you remove (for example after "Delete"), move
  focus to the next card or the list's heading first.
- **Safari:** with default settings Safari leaves links out of the Tab order, as it does on any
  page; keyboard users who turn on "Press Tab to highlight each item" reach them as usual.
- **Forced colors** (e.g. Windows Contrast themes): the card's edge uses the text color and any
  shadow is removed, so the card's shape stays visible.

## Known limits

- **Whole-card clicks are a recipe, not a feature.** Card can't stretch your link from inside
  its shadow root (styles there can't reach elements nested in slotted content), so the recipe
  is CSS you add.
- **With the recipe, only the heading, image, and empty space follow the link.** Body text and
  actions sit above the link's area on purpose, so text can be selected and controls work.
- **No layout.** Card doesn't arrange cards; use CSS grid or flexbox on their container.

## Do and don't

- **Do** give every card a heading at the right level.
- **Do** use the stretched-link recipe for a whole-card click.
- **Do** put cards in a list when there are several.
- **Don't** wrap a card in `<a>` or `<button>`, or give it `tabindex`.
- **Don't** add a link and an action that go to the same place.
- **Don't** set `article` on cards that only link elsewhere.
