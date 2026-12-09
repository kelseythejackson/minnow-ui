# Feed

`<minnow-feed>` is a stream of articles that loads more as people read: reviews, posts, search
results. It implements the
[WAI-ARIA APG Feed pattern](https://www.w3.org/WAI/ARIA/apg/patterns/feed/): each
`<minnow-card>` inside becomes an article with its position, screen readers can move from
article to article, and keyboard users get Page Down and Page Up between articles and Control +
End to jump past the feed. The feed doesn't fetch anything: it tells you when the reader is near
the end, and you append the next cards.

Specification and design decisions: [`feed.spec.md`](./feed.spec.md).

```html
<!-- example: hero -->
<div class="mn-stack mn-width--full">
  <h3 id="hero-feed-title">Community posts</h3>
  <minnow-feed labelledby="hero-feed-title" complete>
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="GH"></minnow-avatar>
        <span>Grace Hopper</span>
        <span class="mn-fg--subtle mn-text--sm">2 h</span>
      </div>
      <h4 slot="heading">Our first catch from the new pontoon</h4>
      <p>Two mackerel and a lot of seaweed. The new lights make night fishing easy.</p>
    </minnow-card>
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="SR"></minnow-avatar>
        <span>Sam Rivera</span>
        <span class="mn-fg--subtle mn-text--sm">Yesterday</span>
      </div>
      <h4 slot="heading">Lost and found: blue boat hook</h4>
      <p>Left on pontoon C near berth 12. It is in the harbour office.</p>
    </minnow-card>
  </minnow-feed>
  <p class="mn-fg--subtle mn-text--sm">You’re all caught up.</p>
</div>
```

## Usage

With a bundler:

```js
import 'minnow/feed'; // registers <minnow-feed> and <minnow-card>
```

```html
<h2 id="reviews-title">Restaurant reviews</h2>
<minnow-feed labelledby="reviews-title">
  <minnow-card>
    <h3 slot="heading">Trattoria Nonna</h3>
    <p>Crisp crust, slow service, worth the wait.</p>
  </minnow-card>
  <!-- more cards -->
</minnow-feed>
```

Put the feed's title before it and point `labelledby` at it: a feed holds only articles, so the
title can't go inside. Every child is a `<minnow-card>` with a heading; the feed makes each one an
article, numbers it, and describes it by its body.

### Feed or a list of cards?

- **Feed** when articles keep loading as people read, or the list is long enough that moving
  article by article matters.
- **A list** (`<ul>` of cards) for a fixed, short set, such as three related products. It needs no
  keys of its own.

### Plain HTML setup

Every example on this page runs in plain HTML. Set up a test page once, as described in
[Get started](/get-started/#use-in-plain-html), then paste an example into it.

## Examples

### A feed

```html
<!-- example: default -->
<div class="mn-stack mn-width--full">
  <h3 id="feed-default-title">Reviews of Penzance Harbour</h3>
  <minnow-feed labelledby="feed-default-title" complete>
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="AM"></minnow-avatar>
        <span>Ada Moreno</span>
        <span class="mn-fg--subtle mn-text--sm">3 December</span>
      </div>
      <h4 slot="heading">Friendly and well run</h4>
      <p aria-label="5 out of 5 stars">★★★★★</p>
      <p>Helpful staff on the radio, and clean showers.</p>
    </minnow-card>
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="KT"></minnow-avatar>
        <span>Kai Tanaka</span>
        <span class="mn-fg--subtle mn-text--sm">28 November</span>
      </div>
      <h4 slot="heading">Busy in August</h4>
      <p aria-label="4 out of 5 stars">★★★★☆</p>
      <p>Book early; the visitor pontoon fills by noon.</p>
    </minnow-card>
  </minnow-feed>
</div>
```

Press Tab to reach the first review, then Page Down and Page Up to move between them. `complete`
says nothing more will load, so each article reads as "1 of 3".

### Loading more

Listen for `minnow-load`, fetch, and append the new cards inside `updateArticles()`, which marks
the feed busy while they arrive (so screen readers wait for the whole batch) and always clears it.
Set `complete` when there's nothing left. Give people a "Load more" button after the feed too, so
the page after it can always be reached.

```html
<!-- example: loading -->
<div class="mn-stack mn-width--full">
  <h3 id="feed-loading-title">Latest posts</h3>
  <minnow-feed id="post-feed" labelledby="feed-loading-title" load-threshold="1">
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="GH"></minnow-avatar>
        <span>Grace Hopper</span>
        <span class="mn-fg--subtle mn-text--sm">2 h</span>
      </div>
      <h4 slot="heading">Lamp posts fixed on pontoon C</h4>
      <p>The night watch says all six are working again.</p>
    </minnow-card>
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="SR"></minnow-avatar>
        <span>Sam Rivera</span>
        <span class="mn-fg--subtle mn-text--sm">5 h</span>
      </div>
      <h4 slot="heading">Crane bookings open</h4>
      <p>Book a winter lift-out from the harbour office.</p>
    </minnow-card>
  </minnow-feed>
  <p id="post-status" role="status" class="mn-fg--subtle mn-text--sm"></p>
  <div><minnow-button id="post-more">Load more</minnow-button></div>
</div>

<script>
  const postFeed = document.querySelector('#post-feed');
  const postStatus = document.querySelector('#post-status');
  const postMore = document.querySelector('#post-more');
  const morePosts = [
    [
      'AM',
      'Ada Moreno',
      'Yesterday',
      'Visitor pontoon full on Saturday',
      'Raft up on the outer wall.',
    ],
    ['KT', 'Kai Tanaka', 'Yesterday', 'Fuel dock hours', 'Open 07:00 to 19:00 all winter.'],
    ['GH', 'Grace Hopper', '2 days', 'Seal in the inner basin', 'Please keep dogs on a lead.'],
    ['SR', 'Sam Rivera', '3 days', 'New showers open', 'By the harbour office, code at the desk.'],
  ];

  async function loadPosts() {
    if (postFeed.busy || postFeed.complete) return;
    postStatus.textContent = 'Loading more posts…';
    await postFeed.updateArticles(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600)); // a stand-in for fetch()
      for (const [initials, name, when, title, text] of morePosts.splice(0, 2)) {
        const card = document.createElement('minnow-card');
        card.innerHTML = `
          <div class="mn-cluster mn-gap--2 mn-align--center">
            <minnow-avatar initials="${initials}"></minnow-avatar>
            <span>${name}</span>
            <span class="mn-fg--subtle mn-text--sm">${when}</span>
          </div>
          <h4 slot="heading">${title}</h4>
          <p>${text}</p>`;
        postFeed.append(card);
      }
    });
    postFeed.complete = morePosts.length === 0;
    postStatus.textContent = postFeed.complete ? 'All posts loaded.' : '';
    if (postFeed.complete && document.activeElement === postMore) {
      postFeed.articles.at(-1).focus(); // don't lose focus when the button goes away
    }
    postMore.hidden = postFeed.complete;
  }

  postFeed.addEventListener('minnow-load', loadPosts);
  postMore.addEventListener('click', loadPosts);
</script>
```

The feed asks for more when focus reaches the last `load-threshold` articles, when Page Down is
pressed on the last one, or when the reader scrolls the end into view. It asks once per end, never
while busy, and never once complete. The status line outside the feed tells everyone that more
is coming. When the button goes away while it has focus, focus moves to the last article, so it
isn't lost.

### A known total

When you know how many articles there are, set `total`, and each article reads as "4 of 120"
even before they've all loaded. Without it, the count is unknown until `complete`.

```html
<!-- example: total -->
<div class="mn-stack mn-width--full">
  <minnow-input
    type="search"
    label="Search the harbour"
    hide-label
    value="winter berth"
  ></minnow-input>
  <p class="mn-fg--subtle mn-text--sm">120 results</p>
  <minnow-feed label="Search results" total="120">
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="HO"></minnow-avatar>
        <span>Harbour office</span>
        <span class="mn-fg--subtle mn-text--sm">Guide</span>
      </div>
      <h4 slot="heading">Winter berthing rates</h4>
      <p>Lower nightly prices from 1 November to 31 March.</p>
    </minnow-card>
    <minnow-card>
      <div class="mn-cluster mn-gap--2 mn-align--center">
        <minnow-avatar initials="HO"></minnow-avatar>
        <span>Harbour office</span>
        <span class="mn-fg--subtle mn-text--sm">Guide</span>
      </div>
      <h4 slot="heading">Lifting out for the winter</h4>
      <p>Book the crane two weeks ahead.</p>
    </minnow-card>
  </minnow-feed>
</div>
```

### Theming with tokens

The feed sets the space between articles; each article's look, including its focus ring, comes
from Card's tokens.

```html
<!-- example: theming -->
<style>
  .compact-feed {
    --minnow-feed-gap: var(--minnow-space-2);
    --minnow-card-padding: var(--minnow-space-4);
    --minnow-card-focus-ring-color: var(--minnow-color-blue-600);
  }
</style>
<div>
  <minnow-feed class="compact-feed" label="Notifications" complete>
    <minnow-card
      ><h4 slot="heading">Build passed</h4>
      <p>main, 2 minutes ago.</p></minnow-card
    >
    <minnow-card
      ><h4 slot="heading">New comment</h4>
      <p>On "Feed docs", 5 minutes ago.</p></minnow-card
    >
  </minnow-feed>
</div>
```

Keep the focus ring at 3:1 against the page.

## Keyboard

The feed pattern has no long-standing convention, so tell people about these keys near the feed
(APG recommends it).

| Key            | Action                                                     |
| -------------- | ---------------------------------------------------------- |
| Tab            | Reaches each article, then the links and buttons inside it |
| Page Down      | Moves focus to the next article                            |
| Page Up        | Moves focus to the previous article                        |
| Control + End  | Moves focus to the first thing after the feed              |
| Control + Home | Moves focus to the last thing before the feed              |

A text field or slider inside an article keeps Page Up and Page Down for itself.

## API

The Custom Elements Manifest (`custom-elements.json`, from `npm run docs:manifest`) is the
complete reference. Summary:

| Property        | Attribute        | Type           | Default | Description                                                     |
| --------------- | ---------------- | -------------- | ------- | --------------------------------------------------------------- |
| `labelledby`    | `labelledby`     | `string`       | none    | ID of the visible title before the feed.                        |
| `label`         | `label`          | `string`       | none    | Name when there is no visible title.                            |
| `total`         | `total`          | `number`       | none    | The total number of articles, when known.                       |
| `complete`      | `complete`       | `boolean`      | `false` | No more articles will load.                                     |
| `busy`          | `busy`           | `boolean`      | `false` | Articles are being added or removed.                            |
| `loadThreshold` | `load-threshold` | `number`       | `2`     | How near the end focus or scrolling must be to ask for more.    |
| `articles`      | none             | `MinnowCard[]` | `[]`    | Read-only: the cards, in order.                                 |
| `setSize`       | none             | `number`       | `-1`    | Read-only: each article's set size (`total`, the count, or −1). |

Method: `updateArticles(change)` runs your change with `busy` set and always clears it. Event:
`minnow-load` (`detail: { loaded }`), fired by the reader's focus, keys, or scrolling near the end.
Slot: the cards.

## Accessibility notes

- **Each card is an article**, named by its heading, described by its body, and numbered
  ("article 3 of 12"). Screen readers with feed support (JAWS, for example) move article by
  article; others read the articles in order.
- **Busy while loading**: `updateArticles()` sets `aria-busy` so screen readers read the new
  articles once they've all arrived, then clears it, even if your fetch fails.
- **Loading isn't announced by the feed**: add a status message near it, as in the loading
  example.
- **The end is always reachable**: Control + End jumps past the feed, and a "Load more" button
  after it gives keyboard and switch users a way to choose when more loads.
- **Focus never drops**: if the focused article is removed, focus moves to the one in its place.
- **Each article is a Tab stop**, as in APG's example, with a visible focus ring.

## Known limits

- **Cards only**: put other content in a `<minnow-card>`. Other children aren't numbered and get
  one console warning.
- **No nested feeds** (comments inside a post as their own feed) yet.
- **No unloading** of old articles; for very long feeds, remove them yourself (focus is kept).
- **Screen reader support for feeds varies**; the articles still read in order where it's missing.

## Do and don't

- **Do** give the feed a visible title and point `labelledby` at it.
- **Do** set `complete` when nothing more will load, and offer a "Load more" button.
- **Do** tell people about Page Down, Page Up, and Control + End near the feed.
- **Don't** put a page footer people need right after an endless feed without a way past it.
- **Don't** use a feed for a short, fixed set; use a list of cards.
