# `minnow-pagination` specification

**Status:** Stage 2 approved 2026-12-08; Stage 2b approved 2026-12-08 (`pagination.visual.md`,
amendments V1–V4); Stage 3 done 2026-12-08 (scaffold); Stage 4 done 2026-12-08 (semantics); Stage 5 done 2026-12-08 (keyboard and focus); Stage 6 done 2026-12-08 (styling; amendments S1–S3 approved and applied); Stage 7 done 2026-12-08 (tests); Stage 8 done 2026-12-08 (docs); Stage 9 (cross-browser and screen readers) next
**Approval:** Kelsey Jackson, 2026-12-08, in chat ("Approve as drafted"): decisions A–J and
open questions 1–8, each as recommended.

Items marked **verify** were not confirmed by fetching a source or running code for this draft.
Nothing here was measured in a browser yet; the flagged risks say what Stage 4 measures.

## Assumptions

- WCAG 2.2 AA; the last 2 versions of Chrome, Edge, Firefox, and Safari (macOS and iOS); Lit 3.3
  with shadow DOM.
- Backlog row 44 (CLAUDE.md section 9): "Page links in a named nav with aria-current; after Link".
  Docs backlog row 40: soft dependencies on Link and Breadcrumb's `nav` pattern; Data Grid may
  reuse it (soft).
- No product requirements beyond the backlog row. The use cases below are assumed.

## Summary

|                 |                                                                                                                                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Element         | `minnow-pagination` (no sub-elements)                                                                                                                                                                                                           |
| Class           | `MinnowPagination`                                                                                                                                                                                                                              |
| APG pattern     | None: parts follow [Link](https://www.w3.org/WAI/ARIA/apg/patterns/link/) and the [navigation landmark](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/); [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) in button mode |
| Native element  | None for pagination; it composes `<nav>`, `<ul>`, `<li>`, `<a href>` (or `<button>`)                                                                                                                                                            |
| Form-associated | No                                                                                                                                                                                                                                              |
| Open contract   | No                                                                                                                                                                                                                                              |

**Purpose.** Lets people move between the pages of a long set of results: previous and next, the
first and last page, and the pages near the current one, with the pages in between shortened to
an ellipsis. Each page is a link to its URL (link mode) or a button that changes the page in place
(button mode).

**Use cases**

- Search results or an article archive rendered on the server: `?page=3` links that work with the
  browser's history, open in a new tab, and can be bookmarked.
- A table or list paged in the page's own script (client-side data, an API with page numbers):
  buttons and an event.
- A single-page app with real URLs: links, with the router taking over the click.

**Non-goals**

- Fetching or slicing data. The component shows and changes a page number; the page loads the
  results.
- "Showing 1–10 of 200" text and a page-size picker. They sit next to the component, written with
  the page's own text and a `minnow-select` (see "Considered and left out").
- Infinite scrolling and "Load more". Feed covers the first; a button covers the second.
- Cursor pagination with no known number of pages (see "Considered and left out").

### The gap it fills (CLAUDE.md section 1)

Pagination isn't a native element re-implemented: there is no pagination element. What the
component adds over hand-written `<nav>` markup is what authors get wrong or rebuild each time:

| Need                      | By hand                                                                   | The component                                                                         |
| ------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Which pages to show       | An algorithm for the first, last, nearby pages, and ellipses; off-by-ones | One tested rule, with a fixed number of items so the controls don't jump (decision C) |
| Names                     | "3" read alone, out of context                                            | "Page 3", "Previous page", "Next page", localized (decision E)                        |
| The current page          | `aria-current="page"` often forgotten, or the current page shown by color | Always marked, and shown by more than color (decision F)                              |
| First and last page       | Dead "Previous" links, or controls that move as they appear               | A defined rule for the ends (decision G)                                              |
| Focus in button mode      | Focus dropped when the focused button is re-rendered or removed           | Kept, with a documented target (Focus rules)                                          |
| Announcing in button mode | Nothing said when the page changes in place                               | A polite status (decision H)                                                          |
| Narrow screens            | Nine 40px controls overflow a 320px screen                                | A compact layout below a container width (decision I)                                 |

## APG pattern link

- Pattern: none. The [APG patterns index](https://www.w3.org/WAI/ARIA/apg/patterns/) has no
  pagination pattern (read 2026-12-08).
- Patterns its parts follow:
  - [Link pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/): native `<a href>`, Enter
    follows it, no extra keys.
  - [Landmark regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/): a `navigation`
    landmark, named when more than one is on the page. `landmarks.spec.md` already records the
    rule that two paginations with the same purpose (above and below results) may share a name.
  - [Breadcrumb pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/): its
    `aria-current="page"` on the current item, inside a named `nav` around a list.
  - [Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/), in button mode.
- Native elements: `<nav>`, `<ul>`, `<li>`, `<a href>`, `<button>`. Each gives its role, keys, and
  focus with no ARIA.
- What the component does not do: no arrow keys or roving tabindex (each page is a Tab stop, as
  in any list of links); no first and last buttons (page 1 and the last page are always shown,
  decision C); no jump-to-page field.

## Deviations

There is no pattern to deviate from. Choices that differ from common hand-written markup:

| Choice                                                                                   | Reason                                                                                                                                        | Source / evidence                       |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Links rendered in the shadow root, not written by the author                             | Decision B. Which pages appear changes with the current page, so the component must make the items; an author's own `<a>`s can't be shortened | Link's Model W needs fixed author links |
| Previous and Next are outside the list                                                   | The list then holds only pages, so "list, 7 items" counts pages                                                                               | Decision D                              |
| The ellipsis is hidden from screen readers                                               | Decision D. The jump in page numbers ("Page 1", "Page 4") already says pages are skipped; "dot dot dot" is noise                              | **verify** in Stage 9                   |
| Previous on the first page and Next on the last keep their space but are hidden from all | Decision G. No dead Tab stop or dimmed text below contrast, and the other controls don't move                                                 |                                         |

## Roles, states, and properties

| Item                       | Value(s)                                                    | Set on                                                                 | Driven by                                 | Requirement                             |
| -------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------- | --------------------------------------- |
| Landmark                   | `navigation` (native)                                       | Shadow `<nav part="base">`                                             | Rendered while `total-pages` is 2 or more | Landmark regions                        |
| Landmark name              | "Pagination" (locale term `pagination`)                     | Shadow `<nav aria-label>`                                              | `label`, else the term                    | Needed when there are several           |
| List                       | `list` / `listitem` (native)                                | Shadow `<ul part="list">`, one `<li part="item">` per page or ellipsis | The pages to show (decision C)            | Breadcrumb example                      |
| Page item                  | `link` (link mode) or `button` (button mode), native        | Shadow `<a part="page" href>` / `<button part="page" type="button">`   | `href` or `hrefFormatter` set → link mode | Link / Button pattern                   |
| Page name                  | "Page 3" (term `page`), visible text "3"                    | Visually hidden text inside the item; the visible number `aria-hidden` | `pageFormatter`, else the term            | WCAG 2.5.3 (visible "3" is in the name) |
| Current page               | `aria-current="page"`                                       | The current page's shadow `<a>` / `<button>`                           | `page`                                    | Breadcrumb pattern; ARIA 1.2            |
| Previous, Next             | `link` / `button`; names "Previous page", "Next page"       | Shadow `<a part="previous">` / `<a part="next">` (or buttons)          | `page`; terms `previousPage`, `nextPage`  | Link / Button pattern                   |
| Link relations             | `rel="prev"` / `rel="next"` on Previous and Next links      | The shadow `<a part="previous">` / `<a part="next">`                   | Link mode                                 | HTML link types                         |
| Previous, Next at the ends | Not rendered as controls (space kept, `visibility: hidden`) | The same parts                                                         | `page` is 1 / `page` is `total-pages`     | Decision G                              |
| Ellipsis                   | None (hidden)                                               | `<li part="ellipsis" aria-hidden="true">`                              | Skipped pages (decision C)                | Decision D                              |
| Status (button mode)       | `status`, polite: "Page 3 of 20" after a user change        | Shadow `<div role="status" part="status">`                             | Decision H                                | WCAG 4.1.3                              |
| Compact text               | "Page 3 of 20" (term `pageOf`)                              | Shadow `<span part="summary">`, shown only in the compact layout       | Decision I                                |                                         |
| Host semantics             | No role; no `role` / `aria-*` attributes                    | Host                                                                   | CLAUDE.md 3.3                             |                                         |

## Keyboard

The parts follow the Link and Button patterns; the component adds no keys.

| Key               | Action                                                     | Provided natively? | Test                                                                       |
| ----------------- | ---------------------------------------------------------- | ------------------ | -------------------------------------------------------------------------- |
| Tab / Shift + Tab | Moves through Previous, each page, and Next, in that order | Yes                | Tab order matches the same links outside the component, in the same engine |
| Enter             | Link mode: follows the link. Button mode: shows that page  | Yes (activation)   | Enter on page 4 → `minnow-before-select`, then navigation or `page` = 4    |
| Space             | Button mode only: shows that page (links don't take Space) | Yes                | Space on a page button                                                     |
| Shift + F10       | Link mode: the browser's link menu                         | Yes                | Stage 9 (can't be automated)                                               |

## Focus rules

- Focusable elements: each shadow `<a>` or `<button>` (Previous, the pages, Next). The host
  isn't focusable and doesn't use `delegatesFocus`, so `el.focus()` does nothing, as for a `<nav>`
  (**open question 6**).
- Tab order: Previous, the pages in order, Next. The ellipsis and hidden end controls take no Tab
  stop.
- Link mode: following a link is navigation; the browser moves focus. When a router cancels
  `minnow-before-select` and sets `page` in code, the rule below applies.
- When `page` changes (button mode, or code) and the focused control is still rendered, focus
  stays on it: items are keyed by page number, so the "Page 5" button stays the same element when
  it moves along the row.
- When the focused control stops being rendered (Next on reaching the last page, or a page number
  that scrolls out of the shown range), focus moves to the current page's item. Detected in
  `willUpdate` before the render, focused in `updated` (the open-state components rule in
  CLAUDE.md section 5).
- Indicator: `:focus-visible` ring from `--minnow-pagination-focus-ring-*`, 3:1 against the
  page, and separated from the current page's fill (the same colour) by its offset, which stays at
  least 1px (amendment V3).

## Flagged risks

| Source (section 5 row or "new")                  | Difficulty                                                                                                                   | Mitigation                                                                                                                                                                                           | Status   |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| All (IDREFs across shadow boundaries)            | None used: every name is text inside its own element, the status is self-contained                                           | No references                                                                                                                                                                                        | Designed |
| All (testing)                                    | CDP doesn't report `aria-current`                                                                                            | Assert the attribute in the DOM; confirm "current page" in Stage 9                                                                                                                                   | Known    |
| Link (shadow links)                              | Shadow `<a>`s aren't in `document.links` and aren't links without JavaScript (measured for Link and Breadcrumb)              | Decision B: accepted; the author's light-DOM children are a no-script fallback that the defined element hides                                                                                        | Accepted |
| Button (Safari defaults)                         | Safari's defaults leave links (Option + Tab) and buttons out of the Tab order                                                | Match native; tests compare with native links and buttons in the same engine; docs note the setting                                                                                                  | Known    |
| Button, Copy Button, Menu Button (activation)    | In button mode, an action run in the button's own `click` listener can't be cancelled by the page's `click.preventDefault()` | Run the change through `actAfterClick()` (`src/internal/activation.ts`), as Tabs does                                                                                                                | Designed |
| new: link-mode cancel                            | A router must stop navigation and know which page was chosen; the click's target is the shadow `<a>`                         | `minnow-before-select` fires from the link's `click` (unmodified, primary button only) with `{ page, href }`; cancelling it calls `preventDefault()` on the click. A cancelled `click` fires nothing | Designed |
| new: modified clicks                             | Ctrl / Command / Shift + click and middle click open new tabs or windows                                                     | No events and no cancel for them: the browser does its default                                                                                                                                       | Designed |
| Copy Button (live regions)                       | A status in a shadow root may not be announced by every screen reader; the same text twice may be read once                  | Render the empty `role="status"` from the start; clear, then set one frame later; confirm in Stage 9                                                                                                 | Known    |
| new: focus on re-render                          | Keyed items keep focus as they move; a removed item drops focus to `<body>`                                                  | `repeat()` keyed by page number; the focus rule above                                                                                                                                                | Designed |
| All (inline-size containers)                     | A host that is its own size container collapses to 0 in a shrink-to-fit parent                                               | `min-inline-size: min(var(--minnow-pagination-min-inline-size, …), 100%)`; tested in a centred flex column, as File Upload                                                                           | Designed |
| new: long page numbers                           | Four-digit page numbers widen the items, so the full layout may overflow above the compact breakpoint                        | Items size to content (`min-inline-size` from a token); the list wraps as a last resort, so nothing overflows (WCAG 1.4.10)                                                                          | Designed |
| Badge (RTL text direction)                       | "Page 3 of 20" built from a term in one language on a page in another direction                                              | `LocalizeController.termDirection()` for built-in terms, the page's direction for formatter text, as Badge                                                                                           | Designed |
| new: numbers by locale                           | Page numbers in Arabic or Persian pages                                                                                      | `Intl.NumberFormat(lang)` for visible numbers and names, as Badge                                                                                                                                    | Designed |
| Forced colors                                    | The current page must not be shown by fill alone; WebKit keeps a token-supplied `box-shadow`                                 | Current page: a border and strong weight as well as the fill; `Highlight` / `HighlightText` in forced colors; `box-shadow: none` set directly                                                        | Designed |
| Forced colors (Tree view row)                    | Chromium paints a Canvas backplate behind text on an author's `Highlight` background                                         | `forced-color-adjust: none` on the current item, tested where the property exists                                                                                                                    | Designed |
| All (event typing)                               | `minnow-before-select` / `minnow-select` are already declared by Tabs                                                        | Export `MinnowPaginationSelectEventDetail` only; tests cast through `unknown`                                                                                                                        | Designed |
| All (reflected properties)                       | `page` and the counts have numeric defaults                                                                                  | Not reflected; `useDefault: true` where a default exists, so no attribute is written                                                                                                                 | Designed |
| All (slotted content), All (child upgrade order) | Not applicable: no slots are rendered and no children are read                                                               | n/a                                                                                                                                                                                                  | n/a      |

## Semantics placement decision

- **Branch A, native elements in the shadow root** (CLAUDE.md 3.3, first branch), as Breadcrumb.
  The flat tree is navigation → (Previous) → list → listitem → link or button → (Next).
- Why not wrap the author's links (Link's Model W): the items depend on the current page and the
  total, so they can't be written once by the author.
- Accessible names: the landmark from `label` or the `pagination` term (`aria-label` on the shadow
  `<nav>`); each control from text inside it (visually hidden full name, `aria-hidden` visible
  number or label). No `aria-label` on the items, so translation tools and copy-paste see the text
  (**verify**: whether visually hidden text in a shadow root is found by browser translation).
- Cross-tree relationships: none.

## API

```html
<!-- Link mode: server-rendered results -->
<minnow-pagination
  label="Search results"
  page="3"
  total-pages="20"
  href="/search?q=owls&page={page}"
>
  <a href="/search?q=owls&page=2">Previous</a>
  <a href="/search?q=owls&page=4">Next</a>
</minnow-pagination>

<!-- Button mode: no href -->
<minnow-pagination label="Orders" total-pages="12"></minnow-pagination>
<script type="module">
  const pages = document.querySelector('minnow-pagination');
  pages.addEventListener('minnow-select', (e) => loadOrders(e.detail.page));
</script>
```

### Properties and attributes

| Property           | Attribute        | Type                                      | Default     | Reflects | Observed | Native equivalent | Description                                                                                                                          |
| ------------------ | ---------------- | ----------------------------------------- | ----------- | -------- | -------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `page`             | `page`           | `number`                                  | `1`         | No       | Yes      | —                 | The current page, 1-based. Shown clamped to 1…`totalPages`; the property keeps what was set. Button mode changes it on a user choice |
| `totalPages`       | `total-pages`    | `number`                                  | `0`         | No       | Yes      | —                 | How many pages. Below 2, nothing is rendered (no landmark)                                                                           |
| `siblingCount`     | `sibling-count`  | `number`                                  | `1`         | No       | Yes      | —                 | Pages shown on each side of the current one (decision C). Clamped to 0…5                                                             |
| `boundaryCount`    | `boundary-count` | `number`                                  | `1`         | No       | Yes      | —                 | Pages always shown at each end (decision C). Clamped to 1…5                                                                          |
| `href`             | `href`           | `string \| undefined`                     | `undefined` | No       | Yes      | `<a href>`        | URL template; `{page}` is replaced with the page number. Set → link mode (decision B)                                                |
| `hrefFormatter`    | —                | `(page: number) => string`                | `undefined` | —        | —        | —                 | Builds each page's URL; wins over `href`. Set → link mode. For URLs a template can't express (page 1 without `?page=1`)              |
| `label`            | `label`          | `string \| undefined`                     | `undefined` | No       | Yes      | `aria-label`      | The landmark's name; else the `pagination` term ("Pagination")                                                                       |
| `compact`          | `compact`        | `boolean`                                 | `false`     | Yes      | Yes      | —                 | Always use the compact layout: Previous, "Page 3 of 20", Next (decision I). Reflects for styling                                     |
| `previousLabel`    | `previous-label` | `string \| undefined`                     | `undefined` | No       | Yes      | —                 | Previous's name; else the `previousPage` term ("Previous page"). Visible text is the `previous` term ("Previous")                    |
| `nextLabel`        | `next-label`     | `string \| undefined`                     | `undefined` | No       | Yes      | —                 | Next's name; else the `nextPage` term ("Next page")                                                                                  |
| `pageFormatter`    | —                | `(page: string) => string`                | `undefined` | —        | —        | —                 | Each page's name from its formatted number; else the `page` term ("Page 3")                                                          |
| `summaryFormatter` | —                | `(page: string, total: string) => string` | `undefined` | —        | —        | —                 | The compact text and the status; else the `pageOf` term ("Page 3 of 20")                                                             |
| `quiet`            | `quiet`          | `boolean`                                 | `false`     | No       | Yes      | —                 | Button mode: no status after a page change, for pages that move focus to the results themselves (decision H)                         |

`href` without `{page}` warns once per page and uses the same URL for every item. A `page` that
isn't a whole number, or is outside 1…`totalPages`, is shown clamped (rounded down), with no
warning, and the property keeps the author's value.

### Methods

| Method | Signature | Returns | Fires events? | Description                                                                               |
| ------ | --------- | ------- | ------------- | ----------------------------------------------------------------------------------------- |
| None   |           |         |               | `page` is set directly. `focus()` is the inherited `HTMLElement` method (open question 6) |

### Events

Native events that pass through: `click`, `focus`, `blur`, `keydown` from the shadow links and
buttons (composed). Not re-emitted.

| Event                  | Type / detail                                    | Bubbles | Composed | Cancelable | Fired when                                                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------ | ------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-before-select` | `CustomEvent<MinnowPaginationSelectEventDetail>` | Yes     | Yes      | Yes        | The user chose a page other than the current one (Previous, Next, or a page), before anything changes. Link mode: cancelling stops the navigation (a router takes over). Button mode: cancelling keeps `page` |
| `minnow-select`        | `CustomEvent<MinnowPaginationSelectEventDetail>` | Yes     | Yes      | No         | Button mode: `page` changed and rendered. Link mode: just before the browser follows the link (nothing on the page has changed; the next page load sets `page`)                                               |

Neither fires for the current page, for a modified or middle click, for a cancelled `click`, or
when `page` is set in code. Order on a user choice: `click` (page listeners) → `minnow-before-select`
→ change → `minnow-select`, as Tabs.

```ts
export interface MinnowPaginationSelectEventDetail {
  /** The page chosen. */
  page: number;
  /** The page before the choice. */
  previousPage: number;
  /** The chosen page's URL in link mode; `undefined` in button mode. */
  href: string | undefined;
}
// `minnow-before-select` and `minnow-select` are declared in HTMLElementEventMap by Tabs:
// export the detail type only (CLAUDE.md section 5, All (event typing)).
```

### Slots

| Slot | Expected content                | Fallback | Empty behavior |
| ---- | ------------------------------- | -------- | -------------- |
| None | The shadow root renders no slot | —        | —              |

Light-DOM children aren't shown once the element is defined. Before it is (or without
JavaScript), they show as written: authors may put plain Previous and Next links there as a
no-script fallback (decision B). The docs pair this with the `mn-defined` utility.

### Parts

| Part       | Element               | Description                                                            |
| ---------- | --------------------- | ---------------------------------------------------------------------- |
| `base`     | `<nav>`               | The landmark                                                           |
| `list`     | `<ul>`                | The page list                                                          |
| `item`     | `<li>`                | Each page's list item                                                  |
| `page`     | `<a>` / `<button>`    | Each page; the current one also has `current` (`::part(page current)`) |
| `current`  | `<a>` / `<button>`    | The current page (with `page`)                                         |
| `ellipsis` | `<li>`                | Skipped pages; hidden from screen readers                              |
| `previous` | `<a>` / `<button>`    | Previous                                                               |
| `next`     | `<a>` / `<button>`    | Next                                                                   |
| `icon`     | `<svg>`               | The chevrons in Previous and Next (mirrored in right-to-left)          |
| `summary`  | `<span>`              | "Page 3 of 20" in the compact layout                                   |
| `status`   | `<div role="status">` | The visually hidden status (button mode)                               |

### Custom states and host selectors

| Selector           | When it matches        | Use                              |
| ------------------ | ---------------------- | -------------------------------- |
| `:host([compact])` | `compact` is set       | Force the compact layout         |
| `:state(link)`     | Link mode              | Styling links differently (rare) |
| `:state(first)`    | `page` is 1            | Previous is hidden               |
| `:state(last)`     | `page` is `totalPages` | Next is hidden                   |

### Tokens

| Component token                                               | Semantic fallback                                                  | Used for                                                                                       | Forced-colors value                   |
| ------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------- |
| `--minnow-pagination-gap`                                     | `--minnow-space-1`                                                 | Space between items                                                                            | —                                     |
| `--minnow-pagination-item-size`                               | `--minnow-size-control-min` (40px)                                 | Items' minimum block and inline size                                                           | —                                     |
| `--minnow-pagination-item-padding-inline`                     | `--minnow-space-2`                                                 | Item padding (long numbers, Previous, Next)                                                    | —                                     |
| `--minnow-pagination-item-radius`                             | `--minnow-radius-control`                                          | Item corners                                                                                   | —                                     |
| `--minnow-pagination-item-color`                              | `--minnow-color-text`                                              | Item text                                                                                      | `LinkText` (link mode) / `ButtonText` |
| `--minnow-pagination-item-bg`                                 | none (`transparent`; open question 7)                              | Item fill at rest                                                                              | `Canvas` / `ButtonFace`               |
| `--minnow-pagination-item-bg-hover`                           | `--minnow-color-surface-hover`                                     | Hovered item                                                                                   | —                                     |
| `--minnow-pagination-current-bg`                              | `--minnow-color-action-bg`                                         | Current page fill                                                                              | `Highlight`                           |
| `--minnow-pagination-current-bg-hover`                        | `--minnow-color-action-bg-hover`                                   | Hovered current page (amendment V4)                                                            | —                                     |
| `--minnow-pagination-current-bg-pressed`                      | `--minnow-color-action-bg-pressed`                                 | Pressed current page (amendment V4)                                                            | —                                     |
| `--minnow-pagination-current-color`                           | `--minnow-color-action-fg`                                         | Current page text                                                                              | `HighlightText`                       |
| `--minnow-pagination-current-border-color`                    | `--minnow-color-action-bg`                                         | Current page border (a non-color cue with weight)                                              | `HighlightText`                       |
| `--minnow-pagination-current-font-weight`                     | `--minnow-font-weight-strong`                                      | Current page weight                                                                            | —                                     |
| `--minnow-pagination-ellipsis-color`                          | `--minnow-color-text-subtle`                                       | The ellipsis                                                                                   | `CanvasText`                          |
| `--minnow-pagination-min-inline-size`                         | `--minnow-size-pagination` (new global token, 20rem; amendment S2) | Narrowest width in a shrink-to-fit parent                                                      | —                                     |
| `--minnow-pagination-focus-ring-color` / `-width` / `-offset` | `--minnow-focus-ring-*`                                            | Keyboard focus                                                                                 | `CanvasText`                          |
| `--minnow-pagination-motion-duration`                         | `--minnow-motion-duration-short`                                   | Hover color ease (0s under reduced motion)                                                     | —                                     |
| `--minnow-pagination-line-height`                             | `--minnow-type-label-md-line-height`                               | Item text line height, so a page's tall body line height doesn't grow the items (amendment V2) | —                                     |
| `--minnow-pagination-font-weight`                             | `--minnow-type-label-md-font-weight`                               | Item text weight (amendment V2)                                                                | —                                     |

Type: item text inherits the page's font (CLAUDE.md section 4); the compact summary reads
`--minnow-pagination-summary-font-size` → `--minnow-type-label-md-font-size` (and line height),
and its colour `--minnow-pagination-summary-color` → `--minnow-color-text-subtle` (amendment S3).
Exact fallbacks are settled in Stage 2b.

### Form behavior

- Not form-associated: it has no value to submit. A page that submits the page number (a search
  form) uses link mode with the query in `href`, or a hidden field set from `minnow-select`.

## Reviewer decisions (approved 2026-12-08)

- **A. Build it as a component.** It composes native elements and fills the gaps in "The gap it
  fills"; it's no layout primitive and no native re-implementation.
  - Alternative: a docs guide with copy-paste markup and a page-range function. Rejected: the
    range rule, names, focus, and status are the value, and a guide leaves each to the author.
- **B. Items rendered in the shadow root (Branch A), with two modes.** `href` or `hrefFormatter`
  set → links; neither → buttons. Light-DOM children are a no-script fallback, hidden once defined.
  - Cost: shadow links aren't in `document.links` (Link's measurement) and the generated links
    need JavaScript. Server-rendered pages keep a working Previous and Next through the fallback.
  - Alternative 1: wrap author-written `<a>`s (Link's Model W) and only mark the current one. It
    can't shorten the range, which is the main reason to build it.
  - Alternative 2: separate elements for links and buttons. Rejected: the rules are the same.
- **C. Which pages show.** Always `boundary-count` pages at each end and `sibling-count` on each
  side of the current page; a gap of exactly one page shows that page instead of an ellipsis; the
  number of items stays fixed (`2 × boundary + 2 × sibling + 3`, 7 by default) once the total
  exceeds it, so controls don't jump as the page changes. Example, 20 pages: page 1 →
  `1 2 3 4 5 … 20`; page 10 → `1 … 9 10 11 … 20`; page 20 → `1 … 16 17 18 19 20`.
  - Alternative: a fixed window with first and last buttons. Rejected: first and last pages as
    numbers are clearer and need no extra names.
- **D. Structure.** `<nav>` → Previous, `<ul>` of pages, Next. The ellipsis is an `<li>` hidden
  from screen readers, so the list's count is the number of page links plus nothing for gaps
  (**verify**: whether NVDA counts an `aria-hidden` list item in "list of n items"; Stage 9).
  - Alternative: the ellipsis read as "More pages" (visually hidden text). Worth choosing if
    Stage 9 finds the jump in numbers isn't clear enough.
- **E. Names.** Pages: visible number, name "Page 3" (term `page`). Previous and Next: visible
  "Previous" and "Next" with a chevron, names "Previous page" and "Next page". New locale terms:
  `pagination`, `page`, `previous`, `next`, `previousPage`, `nextPage`, `pageOf`. Numbers through
  `Intl.NumberFormat` in the locale's language.
- **F. Current page.** `aria-current="page"` on the current item, which stays a link (to its own
  URL) or a button; activating it fires nothing. Shown by fill, border, and weight.
  - Alternative: the current page as plain text, not a link. Rejected: a missing Tab stop in the
    middle of the row is confusing, and the current page is commonly still a link.
- **G. The ends.** On page 1, Previous isn't a control (no link, no button, `visibility: hidden`,
  so its space stays and Next doesn't move); the same for Next on the last page.
  - Alternative 1: shown disabled (a dimmed `<button disabled>` or an `<a>` without `href`). It's
    read as "dimmed" or not found at all, and dimmed text falls below contrast.
  - Alternative 2: removed with no space kept. The page numbers move when Previous appears.
- **H. Status in button mode.** A polite `role="status"` says "Page 3 of 20" (term `pageOf`) a
  frame after a user change, because focus stays on Next while the current page changes
  elsewhere and nothing else is announced. Not in link mode (the next page load is the feedback).
  `quiet` turns it off (open question 4).
- **I. Narrow screens.** Below a 33rem container width (amendments V1 and S1; drafted as 30rem) (as File Upload's query on its host), the
  list is hidden (`display: none`) and the summary "Page 3 of 20" shows between Previous and Next;
  `compact` forces it at any width. Both layouts are rendered and CSS shows one, so no script
  measures anything and screen readers meet only the shown one.
- **J. Names, parts, tokens.** `minnow-pagination` / `MinnowPagination`, the parts and tokens
  above, one new global size token `--minnow-size-pagination`.

## Amendments from the visual spec (approved 2026-12-08)

`pagination.visual.md` open items 1–4, approved in chat ("Approve 1–4"), and Stage 6 open items
S1–S3, approved in chat ("Approve S1–S3").

| #   | Amendment                                                                                                                                                                                      | Why                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| V1  | The compact breakpoint is 32rem, not 30rem (decision I, open question 5).                                                                                                                      | The default full row measures 480px (30rem) exactly, so three-digit pages would wrap just above 30rem |
| V2  | Item text takes `--minnow-pagination-line-height` → `--minnow-type-label-md-line-height` (1.25) and `--minnow-pagination-font-weight` → `--minnow-type-label-md-font-weight` (500), as Button. | The docs site's 1.65 line height made 40px items 46px (CLAUDE.md section 5, "Button (sizes)")         |
| V3  | The focus ring is 3:1 against the page and separated from the current page's fill by its offset (at least 1px); Focus rules reworded.                                                          | The ring and the current fill share a colour (1:1)                                                    |
| V4  | `--minnow-pagination-current-bg-hover` → `--minnow-color-action-bg-hover` and `--minnow-pagination-current-bg-pressed` → `--minnow-color-action-bg-pressed`.                                   | A theme that changes the current fill can change its hover and pressed fills too                      |
| S1  | The compact breakpoint is 33rem, not 32rem (amends V1).                                                                                                                                        | A row of three-digit pages measured 516px, more than 32rem (Stage 6)                                  |
| S2  | `--minnow-size-pagination` is 20rem (`--minnow-scale-size-320`), not 16rem.                                                                                                                    | The compact row measured 264px, wider than 16rem, so it wrapped in a shrink-to-fit parent (Stage 6)   |
| S3  | New token `--minnow-pagination-summary-color` → `--minnow-color-text-subtle`.                                                                                                                  | The summary read the semantic token directly; a theme can now change it as it does the ellipsis       |

## Lifecycle and reactivity

- Shadow root: open; `delegatesFocus`: no (several stops, none the main one; open question 6).
- Constructor: `attachInternals()` (for custom states) and the `LocalizeController`; no reads.
- `connectedCallback`: nothing beyond Lit's. No children are read.
- `disconnectedCallback`: the status's pending frame cancelled. No window or document listeners.
- Attribute changes: the shown range is derived in `willUpdate` from `page`, `totalPages`,
  `siblingCount`, `boundaryCount`; focus-loss is detected there too.
- Children added or removed: ignored (fallback only).

## Theming, right-to-left, and motion

- Theming surface: the tokens above for color, spacing, size, radius, focus, and motion; parts for
  anything else.
- Variants: none in this version. A `variant` from the container vocabulary (`outlined` items) can
  be added later as a minor change.
- Right-to-left: logical properties; Previous at the inline start, its chevron (`chevron-start`)
  mirrored by the icon set's `MIRRORED_ICONS`; numbers keep their own order. "Page 3 of 20"
  takes the term's language direction (Badge's rule).
- Reduced motion: only the hover color eases; 0s under reduced motion.
- Forced colors: `LinkText` / `ButtonText` items; the current page in `Highlight` /
  `HighlightText` with a border, `forced-color-adjust: none` on it; `box-shadow: none` directly.

## Browser support and progressive enhancement

- Platform features: custom states (`:state()`), container queries, `Intl.NumberFormat`; all in
  the supported browsers (the library already relies on each).
- Before definition: the author's fallback children show (plain links); `mn-defined` hides them
  if the author prefers no flash.
- Without JavaScript: only the fallback children.
- Engine differences: Safari's Tab-order defaults for links and buttons (matched, documented).

## Considered and left out

| Feature                                  | Why not                                                                                                                                  |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| First and last buttons                   | Page 1 and the last page are always shown as numbers (decision C)                                                                        |
| Page-size picker                         | A separate control with its own label; Select does it, placed by the page next to the pagination                                         |
| "Showing 1–10 of 200" text               | The page knows the item counts and wording; a docs example shows it in a live region when the content changes                            |
| Go-to-page field                         | Rarely used, adds a form control and validation; Spinbutton plus a button covers it in the docs if asked for                             |
| Unknown total (cursor APIs, "Next" only) | Needs a different API (`has-next` instead of `total-pages`). Can be added later without breaking: `total-pages` absent and a new boolean |
| Arrow keys / roving tabindex             | Links in a list are Tab stops everywhere else; arrow keys would be an undocumented extra (CLAUDE.md 3.4)                                 |
| `size` attribute                         | Not in the shared vocabulary (Input decision H); `--minnow-pagination-item-size` covers it                                               |
| Ellipsis as a button that jumps          | It looks like text, has no clear target, and adds a hard-to-name control                                                                 |

## Open questions for the reviewer (resolved 2026-12-08: each as recommended)

1. **Link and button modes in one element (decision B).** Recommendation: yes, chosen by `href`
   / `hrefFormatter`. Alternative: links only, with routers cancelling `minnow-before-select`
   (button-only uses would then point at fake URLs).
2. **Previous and Next at the ends (decision G).** Recommendation: hidden with space kept.
   Alternative: disabled and shown.
3. **The ellipsis (decision D).** Recommendation: hidden from screen readers. Alternative: read as
   "More pages".
4. **Status in button mode (decision H).** Recommendation: on by default, with a `quiet`
   boolean to turn it off for pages that move focus to the results heading themselves (which
   announces the change). Alternative: off by default, with `announce` to turn it on.
5. **Compact breakpoint (decision I).** Recommendation: 30rem, a literal in the container query
   (container queries can't read custom properties), as File Upload. Alternative: compact only
   when `compact` is set, and the list wraps otherwise.
6. **`el.focus()`.** Recommendation: leave it as the base `HTMLElement` method (does nothing),
   as Breadcrumb. Alternative: override it to focus the current page, for pages that move focus
   to the pagination after loading results.
7. **Item fill at rest.** Recommendation: none (transparent), with a fill on hover; the current
   page alone is filled. Alternative: outlined items (a border on every page), which reads more as
   buttons.
8. **Visible "Previous" / "Next" text.** Recommendation: shown at every width, since icon-only
   arrows are less clear. Alternative: icon-only in the compact layout to save room.

## Spec readiness: 8/10

Every section is filled and the API is complete; what is left is a few **verify** items for
Stage 9 (how a hidden list item is counted, and translation of hidden text) and the reviewer's
choices on decisions B, D, G, H, and I.

## Stage 3 results (2026-12-08)

- **Files:** `pagination.ts`, `pagination.styles.ts` (host `display: block` and `[hidden]`), and
  `pagination.test.ts`.
- **Exports:** `src/index.ts` exports `MinnowPagination` and the types
  `MinnowPaginationSelectEventDetail`, `MinnowPaginationHrefFormatter`,
  `MinnowPaginationPageFormatter`, and `MinnowPaginationSummaryFormatter`; `package.json` has a
  `./pagination` export.
- **Class:** every property in the approved API (with amendments V1–V4), typed, with an empty
  render. `page`, `total-pages`, `sibling-count`, and `boundary-count` use `useDefault: true`, so
  their defaults write no attributes and an author's `page="03"` stays as typed; `href`, `label`,
  `previous-label`, and `next-label` read a removed attribute as `undefined` (Icon's converter);
  only `compact` reflects. No internals yet: Stage 4 attaches them for the custom states.
- **JSDoc:** 10 attributes, both events with their detail type, 11 parts, and 22 custom
  properties; the regenerated manifest lists them all (its diff adds only Pagination's two
  modules).
- **Token:** `--minnow-size-pagination` (16rem, `--minnow-scale-size-256`) added to
  `tokens.css`, for `--minnow-pagination-min-inline-size`.
- **Tests (4):** registration and defaults with nothing written on the host; attributes read,
  not reflected; removed strings read as `undefined`; only `compact` reflects. Pass in Chromium,
  Firefox, and WebKit; typecheck and build pass; ESLint and Prettier pass on every changed file
  (the full `npm run lint` stops on `.impeccable/hook.cache.json`, a local, git-excluded cache
  outside this work).

## Stage 4 results (2026-12-08)

- **Render:** a shadow `<nav part="base">` named by `label` or the `pagination` term, holding
  Previous, `<ul part="list">`, `<span part="summary">`, Next, and (button mode only) an empty
  `<div role="status" part="status">`. Pages are `<li part="item">` around `<a part="page">`
  (link mode) or `<button part="page" type="button">`, keyed by page number with `repeat()`;
  the current one adds `part="page current"` and `aria-current="page"`. Gaps are
  `<li part="item ellipsis" aria-hidden="true">`. Nothing is written on the host.
- **Names:** a visually hidden "Page 3" and an `aria-hidden` visible "3" (no `aria-label`);
  "Previous page" / "Next page" (or `previous-label` / `next-label`) with visible "Previous" /
  "Next" and a decorative chevron (`iconTemplate`, mirrored by `:host(:dir(rtl))`). Numbers
  through `Intl.NumberFormat` in the element's language (Badge's fallback). Seven terms added to
  `localize.ts` and the term table in `docs/localization.spec.md`: `pagination`, `page`,
  `previous`, `next`, `previousPage`, `nextPage`, `pageOf`.
- **Links:** `hrefFormatter(page)`, else `href` with every `{page}` replaced; Previous and Next
  links have `rel="prev"` / `rel="next"`; the current page links to its own URL. An `href` with no
  `{page}` warns once per page.
- **Ends (decision G):** Previous on page 1 and Next on the last page are a `<span>` with the same
  part and content, `visibility: hidden`: not a control, out of the tree, space kept.
- **Range (decision C):** `pageRange()` in `src/internal/page-range.ts`. `page` is clamped to
  1…`total-pages` and rounded down (the property keeps what was set); `sibling-count` to 0–5,
  `boundary-count` to 1–5; `NaN` reads as the default; below 2 pages nothing renders. Checked
  exhaustively outside the suite (every page, totals 1–60, every count: fixed length, sorted,
  required pages present, each ellipsis covering 2+ pages), and in the suite for three count
  pairs and totals 2–24.
- **States:** `:state(link)`, `:state(first)`, `:state(last)` through `internals.states`.
- **Layouts (decision I):** both rendered; the summary is `display: none` in the full layout and
  the list in the compact one (`:host([compact])` or `@container minnow-pagination (inline-size <
32rem)`), so only the shown one is in the tree. The host is its own size container with
  `min-inline-size: min(--minnow-pagination-min-inline-size → --minnow-size-pagination, 100%)`.
  The built-in summary takes its term's direction; a `summaryFormatter`'s text the page's.
- **Chromium tree (CDP, measured):** `navigation "Pagination"` → `list` → `listitem` →
  `button "Page 1"` …; `link "Previous page"` / `link "Next page"` in link mode; the placeholders
  and gaps are absent, so `1 … 9 10 11 … 20` is a list of five items; the compact layout reads
  `button "Previous page"`, text "Page 4 of 9", `button "Next page"`; the status is
  `status [live="polite" atomic=true]`. `aria-current` isn't reported by CDP (CLAUDE.md section 5,
  All (testing)): asserted in the DOM, confirmed in Stage 9.
- **Firefox and WebKit:** Playwright's `ariaSnapshot` (computed by Playwright, not the engine)
  gives the same names, roles, and structure; their real trees are a Stage 9 check.
- **axe:** no violations in Chromium, Firefox, and WebKit (first, middle with links, last, short,
  compact, narrow container, right-to-left).
- **Tests (20):** the 4 scaffold tests and 16 for semantics: nothing below two pages; landmark,
  order, and name; page names and WCAG 2.5.3; `aria-current`; buttons and links, `href`,
  `hrefFormatter`, `rel`; Previous and Next names and icons; the hidden ends and `:state(first)` /
  `:state(last)`; hidden gaps; decision C's examples; clamping; the range properties; number
  formatting; the two layouts and the summary formatter; the status in button mode only; the
  `href` warning; axe. Pass in all three engines; typecheck, ESLint, Prettier, build, and the
  manifest pass.
- **Left for Stage 5:** selecting a page (`minnow-before-select`, `minnow-select`,
  `actAfterClick()`, modified clicks), filling the status, and focus when the focused control
  disappears.

## Stage 5 results (2026-12-08)

- **Choosing a page:** one `click` listener on the `<nav>`; each control carries `data-page`.
  A click on the current page, a modified click (Control, Meta, Shift, Alt) or a non-primary
  button chooses nothing; otherwise the choice runs through `actAfterClick()` (Button's rule),
  so page `click` listeners run first and a cancelled `click` chooses nothing. Then:
  - **Button mode:** cancelable `minnow-before-select`; if not cancelled, `page` is set, the
    render is flushed with `performUpdate()`, and `minnow-select` fires once it has rendered.
    A click whose propagation a page stopped still chooses, just after dispatch, as natively.
  - **Link mode:** cancelable `minnow-before-select`; cancelling it calls `preventDefault()` on
    the click, so the browser doesn't follow the link (a router takes over). Otherwise
    `minnow-select` fires and the browser follows the link; `page` isn't changed (the next page
    load sets it). A stopped click settles after the browser has started following the link,
    which can no longer be cancelled, so it chooses nothing, as a native link (added to
    CLAUDE.md section 5, Button click row).
  - Detail `{ page, previousPage, href }`; `href` is the link's URL in link mode, `undefined` in
    button mode. Setting `page` in code fires nothing.
- **Status (decision H):** after a user change in button mode, the status is emptied and filled
  a frame later with the summary text ("Page 4 of 20", or `summaryFormatter`'s), so the same text
  twice is still announced (Copy Button's rule). `quiet` and link mode announce nothing. A `page`
  set in code clears an earlier status, so a stale "Page 4 of 20" isn't left for screen readers to
  find. The pending frame is cancelled on disconnect.
- **Focus:** the focused control is noted in `willUpdate`; if the render removed it (Next on
  reaching the last page, Previous on reaching page 1, a page leaving the shown range, a change of
  mode), `updated` focuses the current page. Pages are keyed by number, so a page that stays in
  the range keeps its element and its focus. Nothing is focused when focus wasn't inside. The host
  isn't focusable (`el.focus()` does nothing, open question 6).
- **Keyboard:** no keys of its own (the parts follow the Link and Button patterns). Tests use real
  key presses: Tab and Shift + Tab give the same order as the same native controls (Previous,
  pages, Next) in the same engine; Enter and Space on a page button; Enter on a link follows it
  (a hash URL in the test) and, with `minnow-before-select` cancelled, doesn't.
- **WebKit:** with Safari's defaults neither the component's links and buttons nor the native
  reference controls are Tab stops in Playwright's WebKit, so the Tab test passes there without
  showing the order. Option + Tab and the "Press Tab to highlight each item" setting are Stage 9
  checks.
- **Tests (35):** 20 from Stages 3–4 and 15 for Stage 5: Tab order; Enter and Space; Enter on a
  link and its cancellation; cancelling in button mode; current page, cancelled click, and
  modified clicks choose nothing; a stopped click still chooses; page `click` listeners run
  first; nothing fires for code; the status, its repeat, its clearing, and its formatter;
  `quiet`; focus when Next and Previous stop being controls; focus when the focused page leaves
  the range; focus kept on a page that stays, and not taken when it was elsewhere; the host
  isn't focusable. Pass in Chromium, Firefox, and WebKit (three runs); typecheck, ESLint,
  Prettier, build, and the manifest pass.

## Stage 6 results (2026-12-08)

- **Styles:** every value from a component token with a semantic fallback, as listed in Tokens
  (amendments V2 and V4 included); the only literal values are the visually hidden rule's (Badge's)
  and the icon's `1em`. Items are at least 40 × 40 with no fill at rest, label line height and
  weight, tabular digits, and the control radius; hover and press add the hover surface (hover
  only under `@media (hover: hover)`); the current page has the action fill, a 1px edge in
  `--minnow-pagination-current-border-color`, strong weight, and its own hover and pressed fills.
  Only the current page has an edge (a transparent edge on every item made the row 7.5px wider and
  outlined every item in forced colors, which the visual spec doesn't draw). Placeholders share
  the controls' box. The compact summary is label-sized, subtle text.
- **Focus:** `:focus-visible` ring from `--minnow-pagination-focus-ring-*`, 2px outside; no
  ring after a pointer click (Chromium, Firefox; WebKit doesn't focus a clicked button, as Safari).
- **Measured** (Chromium, Firefox, WebKit, page line height 1.65 and 2): every item 40px tall;
  Previous 100px, Next 70.5px, the default full row 483.5px (the visual spec estimated 98.3,
  69.7, and 480 from canvas widths); three-digit items 46px (estimated 44.3); the compact row
  264px (estimated 271). Light and dark colours match visual spec 2.1; computed contrast in tests
  matches 6.1 (page text ≥ 4.5:1, current text ≥ 4.5:1, current fill ≥ 3:1, ellipsis and summary
  ≥ 4.5:1, ring ≥ 3:1).
- **Forced colors (Chromium emulation, screenshots):** pages `ButtonText` (link mode `LinkText`),
  current page `Highlight` / `HighlightText` with a `HighlightText` edge and
  `forced-color-adjust: none`, ring and ellipsis `CanvasText`. A real Windows Contrast theme is a
  Stage 9 check.
- **Right-to-left:** Previous at the right, both chevrons flipped (`scaleX(-1)`), pages running
  right to left. **Reduced motion:** colour transitions 0.12s, 0s under reduced motion (the
  motion token). **Reflow and zoom:** compact below 32rem (at 200% zoom on a 1280px screen the
  row is 640 CSS px, full); four-digit pages show compact at 320px with nothing overflowing.
- **Tests (45):** 35 from Stages 3–5 and 10 for styling: item sizes under `line-height: 2`;
  placeholder size; contrast in both themes and the non-colour cues; the focus ring on keyboard
  focus only; hover fills; right-to-left; reduced motion; forced colors (tokens, system colours,
  `forced-color-adjust` where supported, `LinkText` in link mode); the 32rem switch, the minimum
  width in a centred column, and no overflow at 320px; axe in both themes. Pass in all three
  engines (three runs); typecheck, ESLint, Prettier, build, and the manifest pass.

- **Amendments S1–S3 applied (2026-12-08):** the container query is `inline-size < 33rem`;
  `--minnow-size-pagination` is `--minnow-scale-size-320` (20rem); the summary reads
  `--minnow-pagination-summary-color` (JSDoc `@cssprop` added, manifest regenerated). Measured
  after: "998 of 999" stays on one line at 33rem, and the compact row stays on one line in a
  centred column (320px). Tests (45) updated and extended for each.

### Open items from Stage 6 (approved 2026-12-08 as amendments S1–S3)

| #   | Finding                                                                                                                                                                                                     | Recommendation                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | A row whose shown pages all have three digits ("998 of 999": 1 … 995 996 997 998 999) is 516px, so at 32rem to 32.25rem it wraps onto two lines. Mixed rows ("100 of 250", 504px; "500 of 999", 510px) fit. | Compact breakpoint 33rem (528px), amending V1. Alternative: keep 32rem and accept the wrap, which the visual spec already allows as a last resort.          |
| S2  | `--minnow-size-pagination` (16rem, 256px) is narrower than the compact row (264px), so in a shrink-to-fit parent (a centred flex column) Next wraps under Previous.                                         | `--minnow-scale-size-320` (20rem), the next scale step. Alternative: 16rem, with docs telling authors to give the element a width in shrink-to-fit layouts. |
| S3  | No summary colour token was approved; the summary reads `--minnow-color-text-subtle` directly (visual spec 2.1), and `::part(summary)` restyles it.                                                         | Add `--minnow-pagination-summary-color` → `--minnow-color-text-subtle`, matching `-summary-font-size`. Alternative: leave it to `::part(summary)`.          |

## Stage 7 results (2026-12-08)

60 tests in `pagination.test.ts`, in five groups (scaffold, semantics, keyboard and focus,
styling, API coverage), pass in Chromium, Firefox, and WebKit (three runs in a row). Fourteen were
added in this stage to close the gaps below. The full suite (`npm test`, 55 files, about
2,970 tests per engine) passes in Firefox and WebKit; in Chromium one Toast test failed in the
full run ("the close button is at least 24×24…": 23.99994px measured against 24) and passed in
three runs of Toast alone. Toast reads none of the files this work changed (`--minnow-size-
pagination`, the new locale terms), so it is a sub-pixel flake in that test, not a regression;
it is left for Toast.

### Role and state table → tests

| Row                        | Test(s)                                                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Landmark                   | "is a named navigation landmark…"; "renders nothing below two pages"                                                   |
| Landmark name              | "is a named navigation landmark…" (term, then `label`); "leaves the landmark unnamed when label is empty"; translation |
| List                       | "is a named navigation landmark…" (`ul`, order); "hides each gap from screen readers"                                  |
| Page item                  | "uses buttons without href, and links with href or hrefFormatter"; "lets hrefFormatter win over href"                  |
| Page name                  | "names pages "Page n" and shows only the number" (WCAG 2.5.3, `pageFormatter`); number formatting; translation         |
| Current page               | "marks the current page with aria-current and the current part"; Chromium tree via CDP (Stage 4)                       |
| Previous, Next             | "names Previous and Next…" (terms, `previous-label`, `next-label`, icons); translation                                 |
| Link relations             | "uses buttons without href, and links…" (`rel="prev"` / `"next"`)                                                      |
| Previous, Next at the ends | "keeps Previous on page 1 and Next on the last page as hidden placeholders"; placeholder size (styling)                |
| Ellipsis                   | "hides each gap from screen readers"                                                                                   |
| Status (button mode)       | "renders an empty polite status in button mode only"; "announces "Page n of total"…"; "quiet announces nothing"        |
| Compact text               | "shows the summary only in the compact layout"; the 33rem switch; the summary's direction                              |
| Host semantics             | "registers…" and "is a named navigation landmark…" (no `role` / `aria-*`); "keeps the host free… through changes"      |

### Keyboard table → tests

| Key               | Test(s)                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------- |
| Tab / Shift + Tab | "Tab and Shift + Tab move as through the same native controls" (button and link modes)        |
| Enter             | "Enter on a page button chooses it…"; "Enter on a link: select, then the browser follows it…" |
| Space             | "Space on a page button chooses it"; "Space on a link chooses nothing"                        |
| Shift + F10       | Stage 9 (the browser's link menu can't be automated)                                          |

### Properties, events, parts, tokens → tests

- **Properties:** every property's default and attribute ("registers…", "reads its attributes…",
  "reads a removed string attribute as undefined", "reflects compact only"); `page`,
  `totalPages`, `siblingCount`, `boundaryCount` through decision C's examples, clamping, and the
  range check; `href` and `hrefFormatter` (links, precedence, the `{page}` warning); `label`;
  `compact`; `previousLabel` / `nextLabel`; `pageFormatter`; `summaryFormatter` (summary and
  status); `quiet`.
- **Events:** order and detail in both modes, cancellation in both modes, what chooses nothing
  (current page, cancelled, modified, and middle clicks, code), a stopped click, page listeners
  first, and the flags (bubbling and composed; only `minnow-before-select` cancelable;
  `CustomEvent`).
- **Focus rules:** focus kept on a page that stays; moved to the current page when Next or
  Previous stops being a control, when the focused page leaves the range, and when the mode
  changes; not taken when it was elsewhere; the host isn't focusable.
- **Parts:** all 11 present and no others; `::part()` styling from outside.
- **Tokens:** every documented custom property applied (sizes, padding, radius, colours, fills,
  edge, weights, line height, summary size and colour, motion, focus ring, hover, pressed, and the
  minimum width capped at the container).
- **States:** `:state(link)`, `:state(first)`, `:state(last)`.
- **Lifecycle:** a pending status dropped on disconnect.
- **Localization:** a registered translation for every term; the summary's direction from its
  term's language.
- **axe:** first, middle, last, two pages, links, compact, narrow, right-to-left, wide counts,
  four-digit pages, after a user change with focus on the current page and the status filled,
  and both themes. One axe failure while writing these was the current page measured mid-fade
  (3.43:1): the test sets motion to 0s, as CLAUDE.md section 5 says.
- **Form behavior:** not form-associated; nothing to test.

### Engine notes

- WebKit: Tab passes over links and buttons with Safari's defaults, so the Tab-order test passes
  there without showing the order (Stage 9); a click doesn't focus a button, so the "no ring after
  a click" check has nothing to inspect there.
- `aria-current` isn't reported by CDP: asserted in the DOM.

## Stage 8 results (2026-12-08)

- **`pagination.docs.md`:** usage (links with a no-script fallback, buttons, `hrefFormatter`),
  "Pagination or something else?", and 12 examples: buttons, links, a router, which pages show,
  the first and last pages, compact (attribute and narrow box), large numbers, your own words
  (`label`, `previous-label`, `next-label`, `pageFormatter`, `summaryFormatter`), moving focus
  with `quiet`, right-to-left, and theming (tokens and `::part()`). Then Keyboard, API,
  Accessibility notes, Known limits, and Do and don't. Each example is plain HTML with unique IDs
  and block-scoped scripts; full-row examples take the full width (`mn-width--full`), since the
  site's example frame shrinks its content. The "words" example keeps the visible word first in
  each name (WCAG 2.5.3).
- **JSDoc and manifest:** 10 attributes, 3 property-only formatters, both events with their detail
  type, 11 parts, and 23 custom properties (with `--minnow-pagination-summary-color`, amendment
  S3); `custom-elements.json` regenerated.
- **Docs site:** Pagination moved from `planned` to the component list in
  `site/src/data/components.mjs` (Navigation group; pattern, native elements, keys, semantics);
  the existing illustration is used. `npm run docs:build` passes (its warnings are the ones every
  build prints). On the built page (`/components/pagination/`): all 16 elements in the examples
  render in the intended layout (full, compact, and narrow), the generated API, Events, Parts, and
  CSS custom properties sections list every public item, the buttons, router, quiet, and words
  examples behave as described when used, and the console shows no errors.
- **Framework typings:** `npm run build:types` includes Pagination's element, formatter, and event
  detail types. `npm run check:types` fails on one line unrelated to Pagination: Avatar's
  `referrerPolicy` type (`ReferrerPolicy`, a DOM global) is imported from the package index by the
  generated `elements.d.ts`. Left for Avatar's typings.

## Screen reader results

(Stage 9: filled in by a person running the matrix.)

## Cross-browser results

(Stage 9.)
