# `minnow-feed` specification

**Status:** Stage 8 done 2026-11-30 (docs page, site entry, changeset; examples checked in the docs site); Stage 9 plan and test page (`feed-example.html`) written 2026-11-30, manual results pending; Stage 10 dry run 2026-11-30 (one item open: Stage 9); section 5 updated 2026-11-30
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–I, each the
recommended option, including the two Card additions in decision H). Requested the same day
("build the feed"); backlog row 27, built ahead of the rows before it, as Breadcrumb, Meter, and
Slider were.

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit.

## APG pattern link

- Pattern: [Feed](https://www.w3.org/WAI/ARIA/apg/patterns/feed/) (read 2026-11-30 in the
  browser; the fetch proxy blocks w3.org).
- Example read: [Infinite Scrolling Feed](https://www.w3.org/WAI/ARIA/apg/patterns/feed/examples/feed/)
  (restaurant reviews, loaded ten at a time; "intended to serve as a proposal").
- What a feed is (APG): "a section of a page that automatically loads new sections of content as
  the user scrolls", presented in `article` elements. It "is a structure, not a widget", so
  screen readers stay in reading mode. It sets a contract:
  - the page scrolls to the article that has DOM focus, and loads or removes articles based on
    which article has focus;
  - screen readers with a reading mode move DOM focus to the article under the reading cursor,
    and give keys for next / previous article and for leaving the feed.
- Native element: **none**. There is no feed element; `<article>` exists, but the feed role and
  the per-article position (`aria-posinset`, `aria-setsize`) need ARIA.
- The example's markup: the feed `div` is not focusable; each `article` has `tabindex="0"`
  ("includes it in the page Tab sequence"), `aria-labelledby` (the restaurant name),
  `aria-describedby` (the main content, not repeated controls such as "Bookmark"),
  `aria-posinset` from 1 (all renumbered when articles are added at the start), and
  `aria-setsize` set to the number loaded (or −1 when the total is unknown). The feed has
  `aria-busy="true"` while articles are added.

## Relationship to Card

Card already gives a card the `article` role, named by its first heading (`card.spec.md`), and
its spec says "Cards in an infinite stream belong in a feed". A feed of cards is the expected
use. Card's role and states live in its own `ElementInternals`, which Feed cannot reach, so
Feed needs a package-internal hook on its articles (as Breadcrumb has with
`setImpliedCurrent`) to set their position, set size, and focusability. Stage 2 decides whether
Feed's children are `<minnow-card article>` directly, a new `<minnow-feed-item>` around any
content, or both.

## Deviations

| Deviation                                                                                              | Reason                                                                                                                                                  | Source / evidence                                  |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Control + Home moves to the nearest focusable element before the feed, not the first element inside it | The pattern's wording ("before the feed") leaves the feed, as Control + End does; the example's choice keeps focus inside, which Page Up already covers | Decision G; Stage 5 tests                          |
| No nested feeds and no key for them (Alt + Page Down)                                                  | Optional in APG; nested feeds are a known limit for now                                                                                                 | Decision G; `feed.docs.md`, Known limits           |
| Articles are `<minnow-card>` only                                                                      | Card gives the heading-first structure, the article role, and the hook; other content goes in a card                                                    | Decision A; one console warning for other children |
| Set size is −1 until `complete` unless `total` is set                                                  | The example sets the loaded count, which reads as "3 of 3" while more are coming; the pattern allows −1 for an unknown total                            | Decision C; Stage 4 and 7 tests                    |
| Scrolling asks for more only after the reader has scrolled                                             | A feed whose end is in view when the page loads would otherwise fire `minnow-load` with no user action (CLAUDE.md 6)                                    | Stage 5: "not on page load" test                   |
| A "Load more" button after the feed is recommended in the docs                                         | Not in APG; gives keyboard, switch, and touch users a way to choose when more loads and to reach what follows                                           | Decision B; docs loading example                   |

## Roles, states, and properties

| Item                | Value(s)                                   | Set on                                | Driven by                                                                 | APG requirement                                         |
| ------------------- | ------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------- |
| Feed role           | `feed`                                     | feed host, `ElementInternals`         | always                                                                    | "role feed"                                             |
| Feed name           | the visible title, or a label              | feed host                             | a title by element reflection (`ariaLabelledByElements`), or `aria-label` | `aria-labelledby` / `aria-label`                        |
| Busy                | `true` while articles are added or removed | feed host                             | a `busy` state the author (or a load method) sets                         | `aria-busy` during multi-step updates; false afterwards |
| Article role        | `article`                                  | each article host, `ElementInternals` | always (Card: when `article` is set)                                      | "role article"; all content inside an article           |
| Article name        | a distinguishing label (its heading)       | each article                          | `ariaLabelledByElements` to its heading (Card does this already)          | `aria-labelledby`                                       |
| Article description | its main content                           | each article                          | `ariaDescribedByElements` (Stage 2: which content)                        | "optional but strongly recommended"                     |
| Position            | 1, 2, 3, …                                 | each article                          | the feed numbers its articles in order, renumbering on any change         | `aria-posinset` from 1                                  |
| Set size            | the number loaded, or −1                   | each article                          | the feed: loaded count, or −1 when the total is unknown (Stage 2)         | `aria-setsize`                                          |
| Focusable           | `tabindex="0"` (as the example)            | each article host                     | the feed                                                                  | articles take DOM focus (the contract)                  |

**Measured:** `role`, `ariaBusy`, `ariaPosInSet`, `ariaSetSize`, `ariaLabelledByElements`, and
`ariaDescribedByElements` exist on `ElementInternals` in all three engines. Chromium's tree via
CDP shows a host-role `feed` named by its title and host-role `article`s named by their
heading, described by their text, and focusable. CDP reports neither `aria-posinset` nor
`aria-setsize`, even set as plain attributes on a `div` (like `aria-current` and
`aria-valuetext`, CLAUDE.md section 5): assert them through the internals and confirm in
Stage 9.

## Keyboard

APG: the feed role has no established conventions, so these are recommended, and "providing
easily discoverable keyboard interface documentation is especially important". All apply while
focus is inside the feed.

| Key            | Action                                                                                                           | Provided natively? | Test    |
| -------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------ | ------- |
| Page Down      | Move focus to the next article                                                                                   | No                 | Stage 5 |
| Page Up        | Move focus to the previous article                                                                               | No                 | Stage 5 |
| Control + End  | Move focus to the first focusable element after the feed                                                         | No                 | Stage 5 |
| Control + Home | Move focus to the first focusable element before the feed (the example: the first focusable element in the feed) | No                 | Stage 5 |

Notes from APG: a widget inside an article that uses these keys keeps them (the feed doesn't
take them back); nested feeds are reached with Tab, or a key such as Alt + Page Down
(optional, Stage 2).

## Focus rules

- Focusable: each article (`tabindex="0"`), plus whatever is inside it. The feed itself is not
  focusable.
- Page Down / Page Up move focus to an article and scroll it into view (the page's half of the
  contract).
- Loading: when focus reaches the last loaded articles (or the user scrolls near the end), the
  feed asks for more; focus never moves because articles were added.
- Removal: if articles are removed (a feed that unloads old ones) while one has focus, focus
  moves to the nearest remaining article (documented target).
- Indicator: a `:focus-visible` ring around the focused article, 3:1.

## Flagged risks

| Source (section 5 row or "new")          | Difficulty                                                                                                                                                                                              | Mitigation                                                                                                                                                     | Status                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| All                                      | IDREFs can't cross shadow roots                                                                                                                                                                         | Titles and article content are light DOM: names and descriptions by element reflection in the same tree (no IDs needed)                                        | Done                    |
| All (testing)                            | CDP doesn't report `aria-posinset` / `aria-setsize` (**measured**)                                                                                                                                      | Assert the internals values; confirm in Stage 9                                                                                                                | Done (Stage 9 confirms) |
| All (child upgrade order)                | Children inserted with the parent upgrade later                                                                                                                                                         | `customElements.upgrade(this)` in `connectedCallback` (Tabs, Accordion)                                                                                        | Done                    |
| All (slotted content)                    | `slotchange` after the first render                                                                                                                                                                     | Read children in `willUpdate`; `slotchange` only requests an update                                                                                            | Done                    |
| Card                                     | Card's role and states are in its own `ElementInternals`                                                                                                                                                | A package-internal symbol hook on the article (Breadcrumb's `setImpliedCurrent` is the model)                                                                  | Done                    |
| new: screen reader support               | The feed contract depends on screen readers moving DOM focus with the reading cursor and offering feed keys; support varies (JAWS has feed commands; NVDA and VoiceOver support is unclear, **verify**) | Articles are plain `article`s in reading order, so a feed still reads as a list of articles without feed support; Stage 9 records what each screen reader does | Verify                  |
| new: infinite scroll and the page footer | Content after an endlessly loading feed can't be reached by scrolling                                                                                                                                   | Control + End; and Stage 2: a "Load more" button or a stop condition so the end is reachable (WCAG 2.1.1 and 2.4.1 thinking)                                   | Done (decision B)       |
| new: many articles                       | Hundreds of focusable articles: Tab passes through each                                                                                                                                                 | APG accepts `tabindex="0"`; Stage 2 weighs `tabindex="-1"` with Page Down / Page Up as the way through                                                         | Decided (D)             |
| new: aria-busy left true                 | APG: "extremely important that aria-busy is set to false"                                                                                                                                               | Busy only inside a method that always clears it (`finally`), or a state the feed clears when the update is applied                                             | Done                    |
| new: scrolling and reduced motion        | Page Down scrolls the next article into view                                                                                                                                                            | `scrollIntoView({ block: 'nearest' })`; no smooth scrolling under reduced motion                                                                               | Done                    |

## Semantics placement decision

- Branch: **B, roles and states through `ElementInternals`** (CLAUDE.md 3.3): no native element
  gives the feed role, position, or set size.
  - Feed host: `role="feed"`, its name, and `aria-busy`, through its own internals.
  - Each article: a light-DOM `<minnow-card>` (decision A). Feed sets the card's `article` role,
    position, set size, description, and `tabindex="0"` through a package-internal symbol hook
    on Card (`[feedArticle](state)`), as Breadcrumb sets `setImpliedCurrent` on its items. Card
    keeps owning its internals; nothing is set as an attribute except `tabindex`, which the
    platform needs on the element itself.
- Name: `label` → `ariaLabel` on the feed's internals, or `labelledby` (the ID of a heading
  outside the feed, in the same tree) → `ariaLabelledByElements`, as Tabs does. Not a slot: a
  feed may hold only articles (APG), so its title sits outside it.
- Article name and description: Card already names its article by its first heading; through
  the hook it also describes it by its body (the default slot's content), leaving out media and
  actions, as the APG example leaves out repeated buttons.
- Cross-tree relationships: none. Every reference is light DOM to light DOM by element
  reflection.

## API

### `minnow-feed` properties and attributes

| Property        | Attribute        | Type                  | Default | Reflects | Description                                                                                         |
| --------------- | ---------------- | --------------------- | ------- | -------- | --------------------------------------------------------------------------------------------------- |
| `label`         | `label`          | `string \| undefined` | none    | No       | The feed's name, when there is no visible title (decision F)                                        |
| `labelledby`    | `labelledby`     | `string \| undefined` | none    | No       | ID of the visible title outside the feed, in the same tree; wins over `label`                       |
| `total`         | `total`          | `number \| undefined` | none    | No       | The total number of articles, when known: each article's set size (decision C)                      |
| `complete`      | `complete`       | `boolean`             | `false` | Yes      | No more articles will load: no more `minnow-load` events, and the set size becomes the loaded count |
| `busy`          | `busy`           | `boolean`             | `false` | Yes      | Articles are being added or removed: `aria-busy` (decision E)                                       |
| `loadThreshold` | `load-threshold` | `number`              | `2`     | No       | `minnow-load` fires when focus or scrolling reaches this many articles from the end (decision B)    |
| `articles`      | none             | `MinnowCard[]`        | `[]`    | n/a      | Read-only: the cards, in order                                                                      |

Method: `update(change: () => void | Promise<void>): Promise<void>`: sets `busy`, runs the
change (append, remove), and clears `busy` when it finishes or throws (decision E).

### Events

| Event         | Detail               | Cancelable | Fired when                                                                                                                                           |
| ------------- | -------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-load` | `{ loaded: number }` | No         | Focus moves into, or scrolling reveals, an article within `load-threshold` of the end; not while `busy` or `complete`; once per new end (decision B) |

The feed doesn't fetch: the page listens for `minnow-load`, fetches, and appends cards
(through `update()`). It is a `minnow-` event with `bubbles` and `composed`, fired by user
action (focus, scrolling), never by code changes.

### Keyboard

As in the Keyboard table (decision G): Page Down / Page Up between articles, Control + End /
Control + Home to the first focusable element after / before the feed. A key that a widget
inside an article uses (a slider's Page Up, a text field) stays with that widget.

### Slots

| Slot      | Purpose                        | Notes                                                                                      |
| --------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| (default) | The articles: `<minnow-card>`s | Other children are ignored by the feed (not numbered) and warned about once in the console |

### Parts

| Part   | Element | Description                                      |
| ------ | ------- | ------------------------------------------------ |
| `base` | `<div>` | Stack of the articles, with the gap between them |

### Tokens

| Component token     | Semantic fallback  | Used for               |
| ------------------- | ------------------ | ---------------------- |
| `--minnow-feed-gap` | `--minnow-space-4` | Space between articles |

### Card change (non-breaking, decision H)

- A package-internal `[feedArticle](state | null)` hook: role `article` (even without the
  `article` attribute), `ariaPosInSet`, `ariaSetSize`, `ariaDescribedByElements` (the body),
  `tabindex="0"`; `null` restores the card's own state when it leaves a feed.
- A focus ring: `:host(:focus-visible)` outline from new tokens
  `--minnow-card-focus-ring-color` / `-width` / `-offset` (falling back to the focus-ring
  tokens), so a focused article shows where the reader is. A card is only focusable in a feed
  (or when an author adds `tabindex`).

### Form behavior

None.

## Stage 3 results (2026-11-30)

- `feed.ts`: every approved property, typed (`label`, `labelledby`, `total` as a number or
  undefined, `complete`, `busy`, `load-threshold`), the read-only `articles` (the card children,
  in order), the busy method, and the `feed` role set through internals in a module function
  (manifest rule, CLAUDE.md section 5). Exported from `minnow` and `minnow/feed`, with the
  `MinnowLoadEventDetail` type.
- **Departure for reviewer sign-off:** the approved `update(change)` method is named
  `updateArticles(change)`. `update()` is Lit's own render-lifecycle method on every Lit element,
  so the approved name can't be used without breaking rendering.
- Tests (4): defaults and no attributes on the host; attributes; `articles` skips non-card
  children; `updateArticles` sets `busy` during the change and clears it when the change
  finishes or throws.

## Stage 4 results (2026-11-30)

- **Card hook (decision H, part 1):** `card.ts` exports the package-internal `feedArticle`
  symbol. `card[feedArticle]({ posinset, setsize })` makes the card an article (even without
  `article`), sets `ariaPosInSet`, `ariaSetSize`, and `ariaDescribedByElements` (its body: the
  default slot's elements, not the heading, media, or actions), and `tabindex="0"` unless the
  author set one; `card[feedArticle](null)` gives everything back (its own `article` role stays,
  and only a `tabindex` the feed added is removed).
- **Feed:** role `feed`; named by the `labelledby` element (falling back to `label` when the ID
  isn't found); `aria-busy` from `busy`; every card numbered from 1 on each change (a
  `MutationObserver` on its children); set size from `total`, else the loaded count once
  `complete`, else −1; `customElements.upgrade(this)` in `connectedCallback`; one console
  warning per page for children that aren't cards.
- **Chromium tree (CDP):** `feed` "Restaurant reviews", busy; three `article`s named by their
  headings, described by their body text (the "Save" button left out), focusable. Position and
  set size aren't reported by CDP (Stage 1): the tests read them from the internals.
- **Tests (11 new, 15 in the file):** host role, name (`labelledby`, `label`, a missing ID),
  busy; each card's role, position, set size, name, description, and `tabindex`; set size with
  `complete` and `total`; renumbering after adding at the start and the end; a card leaving the
  feed (its own `article` and author `tabindex` kept); `updateArticles` clearing busy; the
  warning once per page; no `role` or `aria-*` attributes on any host; axe for two variants.
  Card's own tests still pass with the hook.

## Stage 5 results (2026-11-30)

One test per keyboard row, with real key events in Chromium, Firefox, and WebKit:

| Key             | Tests                                                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Page Down       | Next article, from the article or from a link inside it; on the last article, asks for more (`minnow-load`) and focus stays |
| Page Up         | Previous article; on the first, focus stays                                                                                 |
| Control + End   | The nearest focusable element after the feed, including a Minnow component (focus delegated inside it)                      |
| Control + Home  | The nearest focusable element before the feed                                                                               |
| Kept by widgets | A text field in an article keeps Page keys; a slider in an article (which handles them) keeps them                          |

Also: Tab reaches each article (then what is inside it).

**Loading:** `minnow-load` fires once when focus reaches the last `load-threshold` articles, with
the loaded count, and again only after more articles arrive; Page Down on the last article asks;
never while `busy` or once `complete`; not just because the end is in view when the page loads
(CLAUDE.md 6: user action only); when the user scrolls the end into view.

**Removed articles (decision I):** when the focused article is removed, focus moves to the
article now in its place, or the new last one.

**Implementation:** the keys are handled on the feed host (key events from the cards bubble to
it), skipped when an inner widget already handled the key or the target is a text field;
Control + End / Home find the nearest tabbable element outside the feed in document order
(counting hosts that delegate focus); loading on scroll uses an `IntersectionObserver` on the
last articles, armed by the first scroll, wheel, or touch move.

## Stage 6 results (2026-11-30)

- **Feed:** a stack of cards with `--minnow-feed-gap` (`--minnow-space-4`); nothing else to draw,
  each card's look is Card's. No motion: moving focus scrolls the next article into view at
  once, as focusing does.
- **Card focus ring (decision H, part 2):** `:host(:focus-visible)` draws an outline on the
  card's base, so it follows the corners, from `--minnow-card-focus-ring-color` / `-width` /
  `-offset` (falling back to the focus-ring tokens; 18.73:1 light, 17.33:1 dark against the
  surface, as every Minnow focus ring); Highlight in forced colors. A card outside a feed has no
  `tabindex`, so it never shows the ring unless an author makes it focusable.
- **Looked at** in the browser: clicking a card focuses it with the ring; Page Down moves the
  ring to the next card.
- **Tests (6 new, 38 in the file):** the gap; a card focused with the keyboard draws a 3:1 ring
  in light and dark; no ring unfocused or outside a feed; the ring tokens; forced colors; axe
  with a focused article in light and dark. Card's own tests still pass.
- **Tooling note (not Minnow):** the browser pane's key action needs `PageDown`; `Page_Down`
  sends an empty key.

## Stage 7 results (2026-11-30)

47 tests in `feed.test.ts`, passing twice in Chromium, Firefox, and WebKit; the full suite is
1159 in each engine (Firefox: 1158 and the Slider drag test skipped in a background tab).

| Spec row                        | Tests                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Feed role, name                 | role `feed`; `labelledby`, `label`, a missing ID, and changing either; Chromium tree (Stage 4)                                        |
| Busy                            | `busy` → `aria-busy`; `updateArticles` sets and always clears it                                                                      |
| Article role, name, description | each card: `article`, named by its heading, described by its body; Chromium tree                                                      |
| Position, set size              | 1…n, renumbered on additions at either end; −1, the loaded count when `complete`, `total`; cards upgraded after the feed are numbered |
| Focusable                       | `tabindex="0"` unless the author set one; given back when a card leaves                                                               |
| Keyboard (each row)             | Stage 5 table                                                                                                                         |
| `minnow-load`                   | composed, bubbling, not cancelable, `detail.loaded`; threshold; once per end; not while busy or complete; not on page load; on scroll |
| Removed articles                | focus to the article in its place, or the new last one                                                                                |
| Cards moving                    | to another feed (either creation order), and the feed removed and put back                                                            |
| Styling                         | Stage 6                                                                                                                               |
| axe                             | 7 variants: three cards, complete with a total and busy, a focused article in light and dark, an empty busy feed, right-to-left       |

**Found and fixed:** a card moved into a feed created earlier than the one it left lost its
article role: feeds hear about child changes in creation order, so the new feed numbered the
card first and the old one then released it. A feed now releases only cards that didn't move to
another feed.

## Stage 8 results (2026-11-30)

- **JSDoc and manifest:** every public property, attribute, method, event, slot, and token of
  `minnow-feed` is documented; the manifest lists no undocumented members. Card's new focus-ring
  tokens are documented in `card.ts`.
- **Docs:** `feed.docs.md` covers usage, "Feed or a list of cards?", examples (a feed, loading
  more, a known total, right-to-left, theming), the keyboard table, the API, accessibility notes,
  known limits, and do/don't. `card.docs.md` points to Feed from its Article section.
- **Site:** Feed is listed under Content after Card, with its illustration; the home page counts
  nineteen built, fourteen planned. `npm run docs:build` succeeds.
- **Examples checked** on the docs site (Chromium, 1440 px): all five render; the default example
  reports set size 3 (`complete`), the total example 120, the loading example −1 until complete.
  Focusing the last post asked for more (busy, status "Loading more posts…"); two "Load more"
  presses reached 8 posts, set `complete`, hid the button, and the status read "All posts
  loaded.". axe reports no violations in the examples in light or dark.
- **Found and fixed while writing the Stage 9 plan:** the loading example hid "Load more" while
  it had focus, dropping focus to the page (CLAUDE.md 3.5). The example now moves focus to the
  last article first; checked on the docs site (focus on "Post 8" after the last press).
- **Reviewer sign-off still needed:** `update()` was renamed `updateArticles()` (Stage 3), because
  `update()` is Lit's render method.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` 1159 in Chromium and WebKit, Firefox 1158 and the Slider drag test skipped
(background tab); `npm run typecheck` clean; `npm run lint` clean for Minnow's files (Prettier
warns about `.impeccable/config.json` and `.impeccable/hook.cache.json`, design-tool files outside
the library); `npm run build` succeeds; `npm run docs:manifest` regenerates `custom-elements.json`
identically.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met (fixed) | APG Feed pattern and the Infinite Scrolling Feed example (read 2026-11-30). The Deviations table still said "None yet" after Stage 2; it now lists six, each with its decision                                                                                                                                                                                                                                            |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | No native feed element: role `feed` and `aria-busy` on the host through `ElementInternals`; each card's `article` role, position, set size, and description in the card's own internals through the package-internal hook; names and descriptions by element reflection, no IDs; a test asserts no `role` or `aria-*` attributes on any host. Chromium's tree via CDP matches (position and set size not reported by CDP) |
| Every APG key is implemented and tested                                             | Met         | All four APG keys with real key events in three engines, plus widgets keeping their Page keys (Stage 5)                                                                                                                                                                                                                                                                                                                   |
| Focus is visible, never lost, and restored where required                           | Met (fixed) | A ring around the focused card (3:1, Highlight in forced colors); a removed focused article hands focus to its neighbour (tested). The docs loading example hid "Load more" while focused; fixed while writing the Stage 9 plan                                                                                                                                                                                           |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 7 axe variants in three engines (three cards; complete with a total and busy; focused article light and dark; empty busy feed; right-to-left); the five docs examples in light and dark: no violations                                                                                                                                                                                                                    |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `feed-example.html` are ready; every result cell is empty. This decides the "screen reader support" risk: what NVDA and VoiceOver do with a feed                                                                                                                                                                                                                                                    |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | `--minnow-feed-gap` and Card's three focus-ring tokens, each with a semantic fallback; the `base` part documented; forced colors and RTL tested; no motion (scrolling into view is instant)                                                                                                                                                                                                                               |
| Works in plain HTML with no framework; form behavior tested if applicable           | Partly      | Not form-associated (no value). The docs examples are plain HTML with a plain script; the plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                                                                          |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json`, including `updateArticles()` and `minnow-load`; examples for a complete feed, loading (busy, unknown size, complete), a known total, RTL, and tokens                                                                                                                                                                                                                         |
| No breaking change without a changelog entry                                        | Met         | New component; Card's hook is package-internal and its focus ring only shows on a focusable card; `.changeset/feed.md` (minor) covers both                                                                                                                                                                                                                                                                                |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a new Feed row, and CDP's missing position and set size in the All (testing) row                                                                                                                                                                                                                                                                                          |

**Also open for the reviewer to accept:** `updateArticles()` in place of the approved `update()`
(Stage 3: `update()` is Lit's render method).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `feed-example.html` in the repository root was generated on 2026-11-30 from the five examples
   in `feed.docs.md`, in order. Each example has an `<h2>` label under the page's `<h1>`; a
   "Start here" field at the top and an "End here" field at the bottom give Tab and Control +
   Home / End fixed points. In "total" and "theming", which have no feed title, the card
   headings are `<h3>` instead of `<h4>`, so the page's outline doesn't skip a level. If the docs
   examples change, regenerate it the same way. The build agent couldn't serve this page (local
   servers are blocked for it), so open it once and check that the feeds render; the same
   examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/feed-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing (the loading example only loads once).

On a Mac keyboard, Page Down is `fn+Down Arrow`, Page Up `fn+Up Arrow`, Control + End
`fn+Control+Right Arrow`, and Control + Home `fn+Control+Left Arrow`.

### Where Control + End and Control + Home land on this page

| From an article in | Control + End                           | Control + Home             |
| ------------------ | --------------------------------------- | -------------------------- |
| "default"          | "Post 1" (the loading feed's first)     | "Start here"               |
| "loading"          | "Load more" (once complete: "Result 1") | "Save" in "The Green Fork" |
| "total"            | the first Arabic article                | "Load more" (or "Post 8")  |
| "theming"          | "End here"                              | the second Arabic article  |

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Screen readers word feeds and
articles differently, and few announce the feed role at all, so record exactly what is spoken. A
row passes when the article's name (its heading) and role are conveyed, and the position where
the screen reader reads it. Extra or wrong includes:

- an article's position when the count is unknown read as "of −1" or "of 2" (the loading feed
  before it's complete has no set size)
- the article's body read twice (once as content, once as its description) on focus, beyond a
  screen reader's normal verbosity: note it, it isn't a failure on its own
- a focus move that isn't announced, or focus that lands on the page body

### Scenarios (same for every pairing)

| #   | Element (example)                                                   | Must convey                                                                                                       |
| --- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                                    | Feed "Restaurant reviews" (if the feed is announced); "Trattoria Nonna", article, 1 of 3; body as its description |
| S2  | "default": Page Down twice, Page Up                                 | Focus moves to "Pho Saigon" (2 of 3), "The Green Fork" (3 of 3), "Pho Saigon"; each announced                     |
| S3  | "default": on "Trattoria Nonna", Tab                                | "Save", button; Tab again: "Pho Saigon", article                                                                  |
| S4  | "default": on "Pho Saigon", Control + End; then Control + Home back | "Post 1", article (the next feed); from an article of "default", Control + Home: "Start here"                     |
| S5  | "loading": Tab to "Post 2"                                          | "Post 2", article, no "of" count; then the status "Loading more posts…"; "Post 3" and "Post 4" appear after it    |
| S6  | "loading": Page Down from "Post 2" to "Post 3"                      | "Post 3", article; still no count                                                                                 |
| S7  | "loading": Tab to "Load more"; press it until it goes away          | "Load more", button; then "All posts loaded."; focus moves to "Post 8", article, 8 of 8, and is announced         |
| S8  | "total": Tab to "Result 1"                                          | Feed "Search results" (if announced); "Result 1", article, 1 of 120                                               |
| S9  | "rtl": Tab to the first article; Page Down                          | "مطعم البحر" (Arabic voice if installed), article, 1 of 2; then "بيت الشاي", 2 of 2                               |
| S10 | "theming": Tab to "Build passed"; Control + End                     | "Build passed", article, 1 of 2 in "Notifications"; then "End here"                                               |
| S11 | Reading cursor through "default" (no Tab)                           | The feed and each article are entered and left in order; headings read; nothing skipped                           |
| S12 | Tab from "Start here" to "End here"                                 | Stops: each article, each "Save", "Load more" while shown; nothing else inside the feeds                          |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. NVDA stays in browse mode on an article, where
it may use Page Up / Page Down itself; if a Page key doesn't move focus, press `NVDA+Space` for
focus mode and repeat, and note which mode worked. `H` moves to each example's heading in browse
mode.

| #   | Steps                                                                    | Actual announcement | Result |
| --- | ------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                                |                     |        |
| S2  | `Page Down` twice, `Page Up`                                             |                     |        |
| S3  | `Shift+Tab` back to "Trattoria Nonna"; `Tab`, `Tab`                      |                     |        |
| S4  | On "Pho Saigon": `Control+End`; `Shift+Tab` to a review; `Control+Home`  |                     |        |
| S5  | `Tab` to "Post 2"; wait                                                  |                     |        |
| S6  | `Page Down`                                                              |                     |        |
| S7  | `Tab` to "Load more"; `Enter` until it goes away                         |                     |        |
| S8  | `Tab` to "Result 1"                                                      |                     |        |
| S9  | `Tab` to the first Arabic article; `Page Down`                           |                     |        |
| S10 | `Tab` to "Build passed"; `Control+End`                                   |                     |        |
| S11 | Browse mode: `H` to "Example: default"; `Down Arrow` to the next example |                     |        |
| S12 | Reload; click "Start here"; `Tab` repeatedly to "End here"               |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row). `VO` = `Control+Option`. The
Page and Control keys use `fn` as listed under "Test page".

| #   | Steps                                                                           | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                                       |                     |        |
| S2  | `fn+Down` twice, `fn+Up`                                                        |                     |        |
| S3  | `Shift+Tab` back to "Trattoria Nonna"; `Tab`, `Tab`                             |                     |        |
| S4  | On "Pho Saigon": `fn+Control+Right`; `Shift+Tab` to a review; `fn+Control+Left` |                     |        |
| S5  | `Tab` to "Post 2"; wait                                                         |                     |        |
| S6  | `fn+Down`                                                                       |                     |        |
| S7  | `Tab` to "Load more"; `Space` until it goes away                                |                     |        |
| S8  | `Tab` to "Result 1"                                                             |                     |        |
| S9  | `Tab` to the first Arabic article; `fn+Down`                                    |                     |        |
| S10 | `Tab` to "Build passed"; `fn+Control+Right`                                     |                     |        |
| S11 | `VO+Right Arrow` from "Example: default" through the feed                       |                     |        |
| S12 | Reload; click "Start here"; `Tab` repeatedly to "End here"                      |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to
activate. There are no keys: S2, S4, S6, S10's Control + End, and S12 are "n/a". The rotor may
offer "Articles"; note it if so. Loading here comes from scrolling: swiping onto "Post 2" scrolls
the page, and focus on it asks for more.

| #   | Steps                                                     | Actual announcement | Result |
| --- | --------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Trattoria Nonna"                                |                     |        |
| S2  | n/a                                                       |                     |        |
| S3  | Swipe right from "Trattoria Nonna" to "Save", then onward |                     |        |
| S4  | n/a                                                       |                     |        |
| S5  | Swipe to "Post 2"; wait                                   |                     |        |
| S6  | n/a                                                       |                     |        |
| S7  | Swipe to "Load more"; double-tap until it goes away       |                     |        |
| S8  | Swipe to "Result 1"                                       |                     |        |
| S9  | Swipe to the first Arabic article, then the next          |                     |        |
| S10 | Swipe to "Build passed" (Control + End: n/a)              |                     |        |
| S11 | Swipe through "default" from its heading                  |                     |        |
| S12 | n/a on touch (record "n/a")                               |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                 | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Cards stacked with an even gap; the compact theming feed has a smaller gap and padding; light and dark themes                                                |        |      |         |                |              |
| Focus ring         | Tabbing to an article draws a ring around the whole card (Safari: with "Press Tab to highlight each item" on); theming feed: blue ring                       |        |      |         |                |              |
| Page keys          | Page Down / Page Up move between articles and the page doesn't jump past them; from a "Save" button, Page Down goes to the next article                      |        |      |         |                |              |
| Control + End/Home | Land as in the table under "Test page"                                                                                                                       |        |      |         |                |              |
| Loading by focus   | Tab to "Post 2": two posts appear after a moment, the status shows then clears                                                                               |        |      |         |                |              |
| Loading by scroll  | Reload; scroll with the mouse wheel or a finger until "Post 2"'s end is on screen: more posts appear. Reloading without scrolling loads nothing              |        |      |         |                |              |
| Load more          | The button adds two posts each time; at 8 posts it goes away, "All posts loaded." shows, and focus is on "Post 8" (its ring visible) if the button had focus |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Card borders and the article focus ring (Highlight) visible. Others: record "n/a"               |        |      |         |                |              |
| RTL                | The Arabic feed's cards align to the right                                                                                                                   |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: cards fill the width, text wraps, nothing overflows sideways                                   |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Articles.** **`<minnow-card>` children only**, made articles by the feed. Other content
  goes in a card. Alternative: also a new `<minnow-feed-item>` for content that isn't a card.
- **B. Loading.** **A `minnow-load` event when focus or scrolling reaches `load-threshold`
  articles from the end, and `complete` when there are no more.** The docs pair it with a
  "Load more" button after the feed, so the page after it is always reachable. Alternative:
  a button only (no automatic loading).
- **C. Set size.** **`total` when set; otherwise the loaded count once `complete`; otherwise −1
  (unknown).** Alternative: always the loaded count, as the APG example does.
- **D. Article focus.** **`tabindex="0"`**, as the APG example: Tab reaches each article (and its
  links), Page Down / Page Up skip from article to article. Alternative: `tabindex="-1"`,
  reached only with Page keys and the screen reader.
- **E. Busy.** **A `busy` property and an `update()` method that sets and always clears it.**
  Alternative: the property only.
- **F. Name.** **`labelledby` (a visible heading before the feed) or `label`**, as Tabs. No slot,
  because a feed holds only articles.
- **G. Keys.** **APG's four; Control + Home goes before the feed (the pattern), not to the first
  element inside it (the example).** No nested-feed key (Alt + Page Down) for now.
- **H. Card changes.** **The package-internal hook and a focus ring on Card**, both additions.
- **I. Removed articles.** **If the focused article is removed, focus moves to the next one, or
  the previous one at the end** (CLAUDE.md 3.5). Alternative: leave focus to the page.
