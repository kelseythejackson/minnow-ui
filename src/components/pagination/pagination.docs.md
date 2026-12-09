# Pagination

`<minnow-pagination>` lets people move between the pages of a long set of results: Previous, the
first and last pages, the pages near the current one with "…" for the gaps, and Next. It builds a
`<nav>` landmark named "Pagination" around a list of native links or buttons, marks the current
page with `aria-current="page"`, and names each page "Page 3" while showing "3". There is no
WAI-ARIA APG pagination pattern; its parts follow the
[Link](https://www.w3.org/WAI/ARIA/apg/patterns/link/) and
[Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) patterns.

Specification and design decisions: [`pagination.spec.md`](./pagination.spec.md).

```html
<!-- example: hero -->
<div class="mn-stack mn-gap--4 mn-width--full">
  <ul class="mn-grid mn-grid--cols-4 mn-gap--2 mn-reset-list" role="list">
    <li class="mn-stack mn-gap--1 mn-border mn-rounded--md" style="padding: 0.75rem">
      <span>Coastal shell</span>
      <span class="mn-fg--subtle mn-text--sm">$89</span>
    </li>
    <li class="mn-stack mn-gap--1 mn-border mn-rounded--md" style="padding: 0.75rem">
      <span>Harbour parka</span>
      <span class="mn-fg--subtle mn-text--sm">$140</span>
    </li>
    <li class="mn-stack mn-gap--1 mn-border mn-rounded--md" style="padding: 0.75rem">
      <span>Deck smock</span>
      <span class="mn-fg--subtle mn-text--sm">$65</span>
    </li>
    <li class="mn-stack mn-gap--1 mn-border mn-rounded--md" style="padding: 0.75rem">
      <span>Light shell</span>
      <span class="mn-fg--subtle mn-text--sm">$75</span>
    </li>
  </ul>
  <minnow-pagination label="Products" page="4" total-pages="20"></minnow-pagination>
  <section class="mn-stack mn-gap--2">
    <strong>Reviews</strong>
    <p>★★★★☆ “Kept me dry in a force 6.” · Sam Rivera</p>
    <minnow-pagination label="Reviews" compact page="2" total-pages="6"></minnow-pagination>
  </section>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/pagination'; // registers <minnow-pagination>
```

**Links**, for pages the server renders: give `href` a URL with `{page}` where the number goes.
Each page is a real link, and the next page load sets `page`.

```html
<minnow-pagination
  label="Search results"
  page="3"
  total-pages="20"
  href="/search?q=owls&page={page}"
>
  <a href="/search?q=owls&page=2">Previous</a>
  <a href="/search?q=owls&page=4">Next</a>
</minnow-pagination>
```

The two links inside are a fallback: they show until the script loads, and are all there is
without JavaScript. Once the element is defined they're hidden. Leave them out if you don't need
them.

**Buttons**, for results that change in place: leave out `href`. Choosing a page sets `page` and
fires `minnow-select`; load the page's results there.

```html
<minnow-pagination label="Orders" total-pages="12"></minnow-pagination>
<script type="module">
  const pages = document.querySelector('minnow-pagination');
  pages.addEventListener('minnow-select', (event) => loadOrders(event.detail.page));
</script>
```

Set `hrefFormatter` instead of `href` when a URL can't be written as a template:

```js
pages.hrefFormatter = (page) => (page === 1 ? '/blog/' : `/blog/page/${page}/`);
```

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

### Pagination or something else?

- **Pagination** when people move through numbered pages of results and may want to jump to one.
- **[Feed](/components/feed/)** for articles that load as people scroll.
- **[Carousel](/components/carousel/)** for slides shown one at a time.
- **[Breadcrumb](/components/breadcrumb/)** for the pages above this one.

## Examples

### Buttons: results that change in place

```html
<!-- example: buttons -->
<section
  class="mn-stack mn-gap--3 mn-border mn-rounded--md mn-width--full"
  style="padding: 1rem 1.25rem"
>
  <strong>Orders</strong>
  <ul class="mn-reset-list mn-stack mn-gap--2">
    <li class="mn-split mn-align--center">
      <span>Order 1042</span>
      <span class="mn-fg--subtle mn-text--sm">Sam Rivera</span>
      <span>$120.00</span>
    </li>
    <li class="mn-split mn-align--center">
      <span>Order 1041</span>
      <span class="mn-fg--subtle mn-text--sm">Ada Moreno</span>
      <span>$48.00</span>
    </li>
    <li class="mn-split mn-align--center">
      <span>Order 1040</span>
      <span class="mn-fg--subtle mn-text--sm">Grace Hopper</span>
      <span>$310.00</span>
    </li>
  </ul>
  <p id="orders-shown" class="mn-fg--subtle mn-text--sm">Showing orders 1 to 10 of 120</p>
  <minnow-pagination id="orders-pages" label="Orders" total-pages="12"></minnow-pagination>
</section>
<script>
  document.querySelector('#orders-pages').addEventListener('minnow-select', (event) => {
    const first = (event.detail.page - 1) * 10 + 1;
    document.querySelector('#orders-shown').textContent =
      `Showing orders ${first} to ${first + 9} of 120`;
  });
</script>
```

Focus stays on the control that was pressed, and a status says "Page 2 of 12" a moment later, so
screen reader users know the page changed. If the control disappears (Next on the last page),
focus moves to the current page.

### Which pages show

One page shows at each end and one on each side of the current page. `boundary-count` (1 to 5) and
`sibling-count` (0 to 5) change that. A gap of exactly one page shows the page instead of "…", and
the number of items stays the same as the current page moves, so the controls don't jump.

```html
<!-- example: range -->
<div class="mn-stack mn-width--full">
  <minnow-pagination label="Default" page="10" total-pages="40"></minnow-pagination>
  <minnow-pagination
    label="More pages around the current one"
    page="10"
    total-pages="40"
    sibling-count="2"
  ></minnow-pagination>
  <minnow-pagination
    label="Fewest items"
    page="10"
    total-pages="40"
    sibling-count="0"
  ></minnow-pagination>
</div>
```

### The first and last pages

On page 1 there's no Previous, and on the last page no Next, but their space is kept, so the page
numbers don't move. With fewer than two pages, nothing is shown at all.

```html
<!-- example: ends -->
<div class="mn-stack mn-width--full">
  <minnow-pagination label="First page" page="1" total-pages="20"></minnow-pagination>
  <minnow-pagination label="Last page" page="20" total-pages="20"></minnow-pagination>
  <minnow-pagination label="Few pages" page="2" total-pages="3"></minnow-pagination>
</div>
```

### Compact

`compact` always shows Previous, "Page 3 of 20", and Next. Without it, the compact layout is used
when the element is narrower than 33rem, whatever the screen size: in a sidebar, a card, or on a
phone.

```html
<!-- example: compact -->
<div class="mn-cluster mn-gap--4 mn-align--start mn-width--full">
  <section
    class="mn-stack mn-gap--3 mn-border mn-rounded--md"
    style="inline-size: 20rem; max-inline-size: 100%; padding: 1rem"
  >
    <strong>Messages</strong>
    <ul class="mn-reset-list mn-stack mn-gap--2">
      <li class="mn-stack mn-gap--1">
        <span>Grace Hopper</span>
        <span class="mn-fg--subtle mn-text--sm">Lamp posts on pontoon C</span>
      </li>
      <li class="mn-stack mn-gap--1">
        <span>Sam Rivera</span>
        <span class="mn-fg--subtle mn-text--sm">Invoice for berth B12</span>
      </li>
    </ul>
    <minnow-pagination label="Messages" compact page="3" total-pages="20"></minnow-pagination>
  </section>
  <div style="inline-size: 20rem; max-inline-size: 100%">
    <minnow-pagination label="In a narrow box" page="3" total-pages="20"></minnow-pagination>
  </div>
</div>
```

### Large numbers

Numbers are written for the page's language ("1,500"), and a row of long numbers wraps onto a
second line only when it has to.

```html
<!-- example: large -->
<div class="mn-width--full">
  <minnow-pagination label="Archive" page="1500" total-pages="3000"></minnow-pagination>
</div>
```

### Links: pages the server renders

```html
<!-- example: links -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <div class="mn-stack mn-gap--1">
    <strong>winter berth</strong>
    <span class="mn-fg--subtle mn-text--sm">Page 10 of 20 · 196 results</span>
  </div>
  <ul class="mn-reset-list mn-stack mn-gap--3">
    <li class="mn-stack mn-gap--1">
      <a href="#">Winter berthing rates</a>
      <span class="mn-fg--subtle mn-text--sm">harbourline.example/rates</span>
    </li>
    <li class="mn-stack mn-gap--1">
      <a href="#">Lifting out for the winter</a>
      <span class="mn-fg--subtle mn-text--sm">harbourline.example/lift-out</span>
    </li>
  </ul>
  <minnow-pagination
    label="Search results"
    page="10"
    total-pages="20"
    href="#search-page-{page}"
  ></minnow-pagination>
</section>
```

This example's links only change the address's `#`; on a real site, `href` is the page's URL
(`/search?q=owls&page={page}`). Previous and Next get `rel="prev"` and `rel="next"`. The current
page still links to itself.

### With a router

In a single-page app, cancel `minnow-before-select` and let the router go to `event.detail.href`.
Then set `page` yourself. Setting it in code fires nothing and announces nothing: show the new
results and say so as your router does for any page change.

```html
<!-- example: router -->
<div class="mn-width--full">
  <minnow-pagination
    id="article-pages"
    label="Articles"
    page="2"
    total-pages="8"
    href="#articles-{page}"
  ></minnow-pagination>
</div>
<script>
  {
    const pages = document.querySelector('#article-pages');
    pages.addEventListener('minnow-before-select', (event) => {
      event.preventDefault(); // the browser doesn't follow the link
      history.pushState(null, '', event.detail.href);
      pages.page = event.detail.page;
    });
  }
</script>
```

Modified clicks (Control, Command, Shift, or a middle click) are left alone in link mode, so
people can still open a page in a new tab.

### Your own words

`label` names the landmark: give each pagination on a page its own ("Search results", "Comments").
`previous-label` and `next-label` replace the names of Previous and Next. The `pageFormatter` and
`summaryFormatter` properties word each page's name and the "Page 3 of 20" text. To translate
every Minnow component at once, register a translation instead ([Localization](/localization/)).

```html
<!-- example: words -->
<div class="mn-width--full">
  <minnow-pagination
    id="comment-pages"
    label="Comments"
    page="2"
    total-pages="6"
    previous-label="Previous: older comments"
    next-label="Next: newer comments"
  ></minnow-pagination>
</div>
<script>
  {
    const pages = document.querySelector('#comment-pages');
    pages.pageFormatter = (page) => `Comments page ${page}`;
    pages.summaryFormatter = (page, total) => `Comments page ${page} of ${total}`;
  }
</script>
```

The names replace what screen readers hear; the visible "Previous", "Next", and numbers stay.
Keep the visible word at the start of the name, as here, so people using voice control can say
"Click Previous" (WCAG 2.5.3).

### Moving focus to the results

When choosing a page should take people to the new results, move focus there yourself and add
`quiet`, so the status doesn't speak over it.

```html
<!-- example: quiet -->
<section class="mn-stack mn-gap--3 mn-width--full">
  <h3 id="photos-heading" tabindex="-1">Photos, page 1</h3>
  <div class="mn-grid mn-grid--cols-4 mn-gap--2" aria-hidden="true">
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-info-bg)"
    ></div>
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-success-bg)"
    ></div>
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-warning-bg)"
    ></div>
    <div
      class="mn-rounded--md"
      style="block-size: 4rem; background: var(--minnow-color-border-subtle)"
    ></div>
  </div>
  <minnow-pagination id="photo-pages" label="Photos" total-pages="9" quiet></minnow-pagination>
</section>
<script>
  {
    const heading = document.querySelector('#photos-heading');
    document.querySelector('#photo-pages').addEventListener('minnow-select', (event) => {
      heading.textContent = `Photos, page ${event.detail.page}`;
      heading.focus();
    });
  }
</script>
```

### Theming

Set the `--minnow-pagination-*` tokens on the element, or use `::part()` for anything they don't
cover.

```html
<!-- example: theming -->
<style>
  .round-pages {
    --minnow-pagination-gap: var(--minnow-space-2);
    --minnow-pagination-item-radius: var(--minnow-radius-full);
    --minnow-pagination-current-bg: var(--minnow-color-text);
    --minnow-pagination-current-border-color: var(--minnow-color-text);
    --minnow-pagination-current-color: var(--minnow-color-surface);
  }
  .round-pages::part(previous),
  .round-pages::part(next) {
    text-decoration-line: underline;
  }
</style>
<div class="mn-width--full">
  <minnow-pagination
    class="round-pages"
    label="Themed"
    page="5"
    total-pages="12"
  ></minnow-pagination>
</div>
```

Keep page numbers at 4.5:1 against the page, the current page's text at 4.5:1 against its fill,
and the fill at 3:1 against the page. The current page is also shown by weight and an edge, so it
doesn't rely on color.

## Keyboard

The controls are ordinary links or buttons, so the keys are the browser's own:

| Key               | Action                                                                            |
| ----------------- | --------------------------------------------------------------------------------- |
| Tab / Shift + Tab | Moves through Previous, each page, and Next. The "…" and hidden ends aren't stops |
| Enter             | Follows the link, or chooses the page in button mode                              |
| Space             | Button mode only: chooses the page (links don't take Space)                       |

Safari doesn't move to links or buttons with Tab unless "Press Tab to highlight each item on a
webpage" is on (or Option + Tab is used); the controls behave as native ones do there.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property           | Attribute        | Type                                      | Default                | Description                                                                 |
| ------------------ | ---------------- | ----------------------------------------- | ---------------------- | --------------------------------------------------------------------------- |
| `page`             | `page`           | `number`                                  | `1`                    | The current page. Shown clamped to 1 to `total-pages`; button mode sets it. |
| `totalPages`       | `total-pages`    | `number`                                  | `0`                    | How many pages. Below 2, nothing is shown.                                  |
| `siblingCount`     | `sibling-count`  | `number`                                  | `1`                    | Pages on each side of the current one, 0 to 5.                              |
| `boundaryCount`    | `boundary-count` | `number`                                  | `1`                    | Pages at each end, 1 to 5.                                                  |
| `href`             | `href`           | `string`                                  | none                   | URL with `{page}`. Set: links. Not set: buttons.                            |
| `hrefFormatter`    | none             | `(page: number) => string`                | none                   | Builds each URL; wins over `href`.                                          |
| `label`            | `label`          | `string`                                  | locale: `pagination`   | The landmark's name.                                                        |
| `compact`          | `compact`        | `boolean`                                 | `false`                | Always the compact layout. Reflects.                                        |
| `previousLabel`    | `previous-label` | `string`                                  | locale: `previousPage` | Previous's name.                                                            |
| `nextLabel`        | `next-label`     | `string`                                  | locale: `nextPage`     | Next's name.                                                                |
| `pageFormatter`    | none             | `(page: string) => string`                | locale: `page`         | Each page's name, from its formatted number.                                |
| `summaryFormatter` | none             | `(page: string, total: string) => string` | locale: `pageOf`       | The compact text and the status.                                            |
| `quiet`            | `quiet`          | `boolean`                                 | `false`                | Button mode: no status after a page change.                                 |

Events: `minnow-before-select` (cancelable) and then `minnow-select`, both with
`detail: { page, previousPage, href }`, bubbling and composed, after a user's choice of another
page; never for the current page, a modified click, a canceled `click`, or `page` set in code.
No methods and no slots (light-DOM children are a no-script fallback). Parts: `base`, `list`,
`item`, `page`, `current`, `ellipsis`, `previous`, `next`, `icon`, `summary`, `status`. Custom
states: `:state(link)`, `:state(first)`, `:state(last)`.

## Accessibility notes

- **A navigation landmark** named "Pagination" (or `label`), so screen reader users can jump to it,
  around a list of pages: "list, 7 items". Give each pagination on a page its own `label`.
- **Each page is named "Page 3"** and shows "3", so it makes sense out of context, in a links list
  or a voice command. Previous and Next are named "Previous page" and "Next page".
- **The current page** is announced as "current page" (`aria-current="page"`), and shown by a
  fill, an edge, and bold text, not color alone. It stays a link or button, so there's no gap in
  the Tab order.
- **The "…" is hidden** from screen readers: the jump in page numbers already says pages are
  skipped.
- **Previous on the first page and Next on the last** aren't there for anyone: no dead control to
  Tab to, and no dimmed text below contrast. Their space is kept.
- **Changes in place are announced:** in button mode, a polite status says "Page 3 of 20" after
  the user chooses a page (not with `quiet`, and not in link mode, where the new page load is the
  feedback).
- **Focus is never lost:** if the control that had focus disappears, focus moves to the current
  page.
- **Targets** are at least 40×40 CSS px, with a focus ring 2px outside on keyboard focus.
- **Windows Contrast themes:** pages use the system button or link color, and the current page
  the system highlight.
- **Motion:** only the hover color eases, and not under reduced motion.

## Known limits

- **The links are rendered inside the element**, so they aren't in `document.links`, and they
  need JavaScript; give server-rendered pages a fallback Previous and Next as children. Link
  features you'd add to your own `<a>` (`target`, `download`, a router's link element) aren't
  available; use `minnow-before-select` for a router.
- **A link click whose propagation a page listener stopped** fires no events, because the browser
  is already following the link and it can't be canceled.
- **No "jump to page" field and no page-size picker:** put an [Input](/components/input/) or a
  [Select](/components/select/) next to it.
- **No disabled state:** with fewer than two pages it shows nothing; remove it while results load
  if choosing a page then would be wrong.
- **`page` set in code announces nothing:** your page says what changed.

## Do and don't

- **Do** name each pagination on a page, and put it below the results (and above too, for long
  pages).
- **Do** keep `total-pages` accurate; a page that doesn't exist is worse than fewer pages.
- **Do** move focus to the results (with `quiet`) when that's where people want to go next.
- **Don't** use it for steps in a process, slides, or tabs.
- **Don't** hide Previous and Next with CSS; on the ends they're already hidden.
