# Breadcrumb

`<minnow-breadcrumb>` shows the trail of pages above the current one: Home › Docs › Breadcrumb.
It implements the
[WAI-ARIA APG Breadcrumb pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/) with
native elements: a `<nav>` landmark named "Breadcrumb" around an ordered list, one item per
crumb, so screen reader users can jump to it from their landmarks list and hear how many levels
there are. Separators are drawn, so they're never read out.

Specification and design decisions: [`breadcrumb.spec.md`](./breadcrumb.spec.md).

```html
<!-- example: hero -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div
    class="mn-split mn-align--center"
    style="padding-block-end: 0.75rem; border-block-end: 1px solid var(--minnow-color-border-subtle)"
  >
    <strong>Harbourline</strong>
    <ul class="mn-cluster mn-gap--4 mn-reset-list mn-text--sm" role="list">
      <li><a href="#">Berths</a></li>
      <li><a href="#">Services</a></li>
      <li><a href="#">Account</a></li>
    </ul>
  </div>
  <minnow-breadcrumb>
    <minnow-breadcrumb-item href="/">Home</minnow-breadcrumb-item>
    <minnow-breadcrumb-item href="#">Pontoon C</minnow-breadcrumb-item>
    <minnow-breadcrumb-item>Berth C12</minnow-breadcrumb-item>
  </minnow-breadcrumb>
  <div class="mn-stack mn-gap--1">
    <strong>Berth C12</strong>
    <span class="mn-fg--subtle mn-text--sm">12 m · shore power · near the showers</span>
  </div>
  <div class="mn-split mn-align--center">
    <strong>$120 a night</strong>
    <minnow-button variant="primary">Book this berth</minnow-button>
  </div>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/breadcrumb'; // registers <minnow-breadcrumb> and <minnow-breadcrumb-item>
```

```html
<minnow-breadcrumb>
  <minnow-breadcrumb-item href="/">Home</minnow-breadcrumb-item>
  <minnow-breadcrumb-item href="/docs/">Docs</minnow-breadcrumb-item>
  <minnow-breadcrumb-item href="/docs/breadcrumb/">Breadcrumb</minnow-breadcrumb-item>
</minnow-breadcrumb>
```

Put one `<minnow-breadcrumb-item>` per page in the trail, in order, ending with the current
page. An item with `href` renders a link; one without is plain text. The component puts each item
in its own list item. The current page is the item marked `current`, or else the last one: it
gets `aria-current="page"`.

Put the breadcrumb before the page's main heading, where people expect it.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A trail

```html
<!-- example: default -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div
    class="mn-split mn-align--center"
    style="padding-block-end: 0.75rem; border-block-end: 1px solid var(--minnow-color-border-subtle)"
  >
    <strong>Harbourline</strong>
    <ul class="mn-cluster mn-gap--4 mn-reset-list mn-text--sm" role="list">
      <li><a href="#">Berths</a></li>
      <li><a href="#">Services</a></li>
      <li><a href="#">Account</a></li>
    </ul>
  </div>
  <minnow-breadcrumb>
    <minnow-breadcrumb-item href="/">Home</minnow-breadcrumb-item>
    <minnow-breadcrumb-item href="/components/breadcrumb/">Fuel dock</minnow-breadcrumb-item>
  </minnow-breadcrumb>
  <div class="mn-stack mn-gap--1">
    <strong>Fuel dock</strong>
    <span class="mn-fg--subtle mn-text--sm">Open 07:00–19:00 · diesel and petrol</span>
  </div>
</div>
```

The last item, the current page, is marked `aria-current="page"`, so screen readers say "current
page", and it's shown in a subtler color.

### The current page as text

If the current page shouldn't be a link, leave out its `href`. It's still marked as the current
page.

```html
<!-- example: text -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div
    class="mn-split mn-align--center"
    style="padding-block-end: 0.75rem; border-block-end: 1px solid var(--minnow-color-border-subtle)"
  >
    <strong>Harbourline</strong>
    <ul class="mn-cluster mn-gap--4 mn-reset-list mn-text--sm" role="list">
      <li><a href="#">Shop</a></li>
      <li><a href="#">Account</a></li>
    </ul>
  </div>
  <minnow-breadcrumb>
    <minnow-breadcrumb-item href="/">Home</minnow-breadcrumb-item>
    <minnow-breadcrumb-item>Rain jackets</minnow-breadcrumb-item>
  </minnow-breadcrumb>
  <strong>Rain jackets</strong>
  <ul class="mn-grid mn-grid--cols-2 mn-gap--2 mn-reset-list" role="list">
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 0.75rem">Coastal shell</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 0.75rem">Harbour parka</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 0.75rem">Deck smock</li>
    <li class="mn-border mn-rounded--md" style="padding: 0.5rem 0.75rem">Light shell</li>
  </ul>
</div>
```

### Marking the current page

When the current page isn't the last item, for example a trail that ends with the section a
search result is in, add `current` to it. Then the last item isn't marked.

```html
<!-- example: authored-current -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <div
    class="mn-split mn-align--center"
    style="padding-block-end: 0.75rem; border-block-end: 1px solid var(--minnow-color-border-subtle)"
  >
    <strong>Harbourline</strong>
    <ul class="mn-cluster mn-gap--4 mn-reset-list mn-text--sm" role="list">
      <li><a href="#">Guides</a></li>
      <li><a href="#">Support</a></li>
    </ul>
  </div>
  <minnow-breadcrumb>
    <minnow-breadcrumb-item href="/">Home</minnow-breadcrumb-item>
    <minnow-breadcrumb-item href="/guides/" current>Guides</minnow-breadcrumb-item>
    <minnow-breadcrumb-item href="/guides/#theming">Theming</minnow-breadcrumb-item>
  </minnow-breadcrumb>
  <p class="mn-fg--subtle mn-text--sm">
    Theming is a section of this page; Guides is the page you are on.
  </p>
</div>
```

### Translating the name

The landmark is named "Breadcrumb" in English. Set `label` to tell two breadcrumbs apart on one
page, or to translate one. To translate every Minnow component at once, register a translation (see [Translating Minnow](/localization/)); `label` changes one element.

```html
<!-- example: label -->
<minnow-breadcrumb label="Fil d’Ariane">
  <minnow-breadcrumb-item href="/fr/">Accueil</minnow-breadcrumb-item>
  <minnow-breadcrumb-item href="/fr/docs/">Documentation</minnow-breadcrumb-item>
  <minnow-breadcrumb-item href="/fr/docs/breadcrumb/">Fil d’Ariane</minnow-breadcrumb-item>
</minnow-breadcrumb>
```

### Long trails

The trail wraps onto more lines when there isn't room; each separator stays with the crumb after
it.

```html
<!-- example: wrap -->
<div
  class="mn-stack mn-gap--3 mn-border mn-rounded--md"
  style="inline-size: 20rem; max-inline-size: 100%; padding: 1rem"
>
  <strong>Harbourline</strong>
  <minnow-breadcrumb>
    <minnow-breadcrumb-item href="/">Home</minnow-breadcrumb-item>
    <minnow-breadcrumb-item href="/accessibility/">Accessibility</minnow-breadcrumb-item>
    <minnow-breadcrumb-item href="/accessibility/keyboard/">Keyboard map</minnow-breadcrumb-item>
    <minnow-breadcrumb-item href="/accessibility/keyboard/exceptions/"
      >Exceptions</minnow-breadcrumb-item
    >
  </minnow-breadcrumb>
  <p class="mn-fg--subtle mn-text--sm">Keys that work differently on this site.</p>
</div>
```

### Theming with tokens

```html
<!-- example: theming -->
<style>
  .roomy-breadcrumb {
    --minnow-breadcrumb-gap: 0.75rem;
    --minnow-breadcrumb-separator-color: var(--minnow-color-border);
  }
</style>
<minnow-breadcrumb class="roomy-breadcrumb">
  <minnow-breadcrumb-item href="/">Home</minnow-breadcrumb-item>
  <minnow-breadcrumb-item href="/blog/">Blog</minnow-breadcrumb-item>
  <minnow-breadcrumb-item>Release notes</minnow-breadcrumb-item>
</minnow-breadcrumb>
```

Links use the text color, an underline on hover, and a focus ring. Restyle them with the tokens
above, set on `minnow-breadcrumb`, or with `::part(link)` and `::part(text)` on the items. Keep
links and the current page at 4.5:1 against the background.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property | Attribute | Type     | Default              | Description                                                         |
| -------- | --------- | -------- | -------------------- | ------------------------------------------------------------------- |
| `label`  | `label`   | `string` | locale: `breadcrumb` | The landmark's name, to translate it or tell two breadcrumbs apart. |

No methods and no events. Children: `<minnow-breadcrumb-item>` elements, in order; other
children aren't shown. The component sets `slot="crumb-<n>"` on each item to place it in its list
item.

## API: minnow-breadcrumb-item

| Property  | Attribute | Type      | Default | Description                                                                   |
| --------- | --------- | --------- | ------- | ----------------------------------------------------------------------------- |
| `href`    | `href`    | `string`  | none    | The page's URL. Without it, the crumb is text.                                |
| `current` | `current` | `boolean` | `false` | This crumb is the current page. With none marked, the last item is. Reflects. |

The item's text is its default slot, and names the link.

## Accessibility notes

- **A navigation landmark named "Breadcrumb"**, so screen reader users can jump to it, and an
  ordered list, so they hear "list, 3 items".
- **The current page** is announced as "current page" (from `aria-current="page"`): the item
  marked `current`, or else the last item.
- **Separators are drawn shapes**, not characters, so they're never read and never in the way.
- **No keys of its own:** the links are ordinary links in the Tab order. Safari's default
  settings leave links out of the Tab order; that's the browser's setting.
- **Each link is at least 24×24 CSS px**, and shows a focus ring when reached by keyboard.
- **Windows Contrast themes:** links use the system link color and separators the text color.

## Known limits

- **The link is rendered by the item**, inside its shadow root, so link features an `<a>` of your
  own would have aren't available: `target`, `download`, `rel`, and framework router links (a
  router's own link element). Navigation is an ordinary page load.
- **Only `<minnow-breadcrumb-item>` children are crumbs**; anything else inside isn't shown.
- **No collapsing** of long trails into a "…" menu; they wrap instead.

## Do and don't

- **Do** put it before the main heading, and keep crumb names short and the same as the pages'
  titles.
- **Do** use a different `label` for each breadcrumb when a page has two.
- **Don't** use a breadcrumb as the site's main navigation, or for steps in a process.
- **Don't** add separator characters to the items' text; they'd be read out.
