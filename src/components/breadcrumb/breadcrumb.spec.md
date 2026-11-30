# `minnow-breadcrumb` specification

**Status:** Stages 1–8 done, revised 2026-11-29 for `minnow-breadcrumb-item` children; Stage 9 next
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all eight Reviewer
decisions, A–H, as recommended.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Breadcrumb Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/) (fetched
  2026-11-29; no date on the page): a list of links to the parent pages of the current page, in
  hierarchical order, usually placed before the main content.
- Example read: [Breadcrumb Example](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/examples/breadcrumb/)
  ("Page last updated: 22 October 2024", fetched 2026-11-29): `nav aria-label="Breadcrumb"`
  around an ordered list; separators "added via CSS" so they aren't announced (a skewed border
  on each link); `aria-current="page"` on the last link. The rendered list shows the last item as
  text, so whether it is a link there is unconfirmed (**verify**: the source wasn't read).
- Reference: [MDN, aria-current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current)
  (fetched 2026-11-29; last modified 16 November 2026): `page` is the value for breadcrumbs;
  mark only one element in a set as current.
- Native elements: `<nav>`, `<ol>`, `<li>`, and `<a>` already provide every role. There is no
  breadcrumb element. What a component adds is the structure (landmark, label, list), the current
  page marked consistently, and separators that are visible but never read.
- CLAUDE.md section 1: Breadcrumb isn't a re-implemented native element; it composes several.
  The backlog's Link and Landmarks rows (15, 16) are soft dependencies and aren't built; nothing
  here waits on them.

### What the pattern says

| Topic        | APG and MDN                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------- |
| Landmark     | A navigation landmark (`nav`), labelled with `aria-label` or `aria-labelledby`                     |
| Structure    | An ordered list of links (the example)                                                             |
| Current page | `aria-current="page"` on the link to the current page; optional when the current item isn't a link |
| Keyboard     | Not applicable: links are in the Tab order as usual                                                |
| Separators   | Not in the pattern; the example draws them with CSS so they aren't announced                       |

## Revision (2026-11-29): crumbs are `<minnow-breadcrumb-item>`

After Stage 8, the reviewer asked for item children ("the children should be breadcrumb-item")
and chose items that render their own link (over items that wrap an author's `<a>`, or both).
Decisions B, C, F, and H below are revised; the sections from here to "API" describe the revised
design. The Stage 3–8 results further down record the first design (the author's own `<a>`
children); the "Revision results" section after them records the rework.

## Section 5 rows that apply

| Row                                   | What it means here                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| All (child upgrade order)             | The parent reads its items with `instanceof` after `customElements.upgrade(this)` in `connectedCallback` |
| All (slotted content)                 | Items are assigned to slots from the light-DOM children before each render, not only on `slotchange`     |
| Button, button-based widgets (WebKit) | Safari's defaults leave links out of the Tab order; that's the browser's setting, not the component's    |

## Deviations

| Decision                                                  | Reason                                                                                                                                    | Source      |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| The last item is the current page unless one is marked    | Decision C. Almost every breadcrumb ends with the current page; marking it saves a step authors forget                                    | APG         |
| Separators drawn as shapes, not characters                | Decision E. Generated text (`content: "/"`) is read by some screen readers; a drawn shape never is                                        | APG example |
| No collapsing of long trails ("…" menu) in this version   | Decision G. It needs a Menu Button inside and a rule for which crumbs to hide; wrapping onto more lines works                             | Scope       |
| Links are rendered by the item, not written by the author | Decision B (revised). Simpler markup; the cost is the link features an author's own `<a>` would have (`target`, `download`, router links) | Reviewer    |

## Roles, states, and properties

| Item           | Value(s)                                       | Set on                                                                         | Driven by                                  | Requirement |
| -------------- | ---------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------ | ----------- |
| Landmark       | `navigation` (native)                          | `minnow-breadcrumb`'s shadow `<nav part="base">`                               | Always                                     | APG         |
| Landmark name  | "Breadcrumb" by default                        | Shadow `<nav aria-label>`                                                      | `label` (decision D)                       | APG         |
| List           | `list` / `listitem` (native)                   | Shadow `<ol part="list">` and one `<li part="item">` per item                  | The `minnow-breadcrumb-item` children      | APG example |
| Link           | `link` (native)                                | `minnow-breadcrumb-item`'s shadow `<a part="link" href>`, named by its content | `href`                                     | APG         |
| Text crumb     | Text                                           | The item's shadow `<span part="text">` (no `href`)                             | No `href`                                  | APG         |
| Current page   | `aria-current="page"`                          | The item's shadow `<a>` or `<span>`                                            | `current`, else the last item (decision C) | APG         |
| Separators     | None (decorative)                              | Drawn in the parent's shadow `<li>` with CSS, not text                         | Decision E                                 | APG example |
| Host semantics | No `role` / `aria-*` attributes on either host | Hosts                                                                          | CLAUDE.md 3.3                              |             |

## Keyboard

Not applicable: each item's link is an ordinary link in the Tab order. The component adds no
keys and no Tab stops.

## Focus rules

- The component never moves focus. Item links have the focus ring in decision F.

## Flagged risks

| Source                                           | Difficulty                                                                                                       | Mitigation                                                                                               | Status     |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------- |
| new                                              | A link in the item's shadow root, inside a shadow `<li>` of the parent: still nav → list → listitem → link?      | CDP via Chromium after the rework; Stage 9 for announcements                                             | **verify** |
| new                                              | The component writes `slot` attributes on the items (one named slot per item)                                    | Same as Tabs writing `slot="tab"`; documented                                                            | Designed   |
| All (child upgrade order), All (slotted content) | Items read too late on insertion                                                                                 | `customElements.upgrade(this)` and slot assignment before each render; first-paint and synchronous tests | Designed   |
| new                                              | Link features lost with a shadow `<a>` (`target`, `download`, router links, the link's context menu on the host) | Documented as known limits; the browser's context menu still works on the shadow link itself             | Accepted   |
| new                                              | Separators in RTL and forced colors                                                                              | Logical properties and a turn that mirrors; drawn with a token color, so forced colors recolor it        | Designed   |

## Semantics placement decision

- **Branch A, native elements in shadow roots:** the parent renders `<nav aria-label>` → `<ol>` →
  one `<li>` per item, each holding a named slot; each `minnow-breadcrumb-item` renders an
  `<a href>` (or a `<span>` without `href`) around its slotted text. The flat tree is
  navigation → list → listitem → (item) → link.
- `aria-current="page"` goes on the item's shadow `<a>` or `<span>`; nothing on either host. The
  parent tells the last item it's current through a package-internal symbol, not an attribute.
- No IDREFs.

## API

### `minnow-breadcrumb`

| Property | Attribute | Type     | Default        | Reflects | Description                                                                                        |
| -------- | --------- | -------- | -------------- | -------- | -------------------------------------------------------------------------------------------------- |
| `label`  | `label`   | `string` | `'Breadcrumb'` | No       | The landmark's name (`aria-label` on the `nav`). For translation, or to tell two breadcrumbs apart |

No methods, no events. Children: `<minnow-breadcrumb-item>` elements, in order; other children
aren't shown.

### `minnow-breadcrumb-item`

| Property  | Attribute | Type                  | Default     | Reflects | Description                                                                                |
| --------- | --------- | --------------------- | ----------- | -------- | ------------------------------------------------------------------------------------------ |
| `href`    | `href`    | `string \| undefined` | `undefined` | No       | The page's URL. Without it, the crumb is text                                              |
| `current` | `current` | `boolean`             | `false`     | Yes      | This crumb is the current page (`aria-current="page"`). With none marked, the last item is |

### Slots

| Element                  | Slot      | Purpose                                                                                  |
| ------------------------ | --------- | ---------------------------------------------------------------------------------------- |
| `minnow-breadcrumb`      | (default) | The `minnow-breadcrumb-item`s. Each is moved into its own list item (`slot="crumb-<n>"`) |
| `minnow-breadcrumb-item` | (default) | The crumb's text. Names the link                                                         |

### Parts

| Element                  | Part        | Element  | Description                                                                       |
| ------------------------ | ----------- | -------- | --------------------------------------------------------------------------------- |
| `minnow-breadcrumb`      | `base`      | `<nav>`  | The landmark                                                                      |
| `minnow-breadcrumb`      | `list`      | `<ol>`   | The list                                                                          |
| `minnow-breadcrumb`      | `item`      | `<li>`   | Each crumb's list item                                                            |
| `minnow-breadcrumb`      | `separator` | `<span>` | The drawn separator before each crumb after the first; hidden from screen readers |
| `minnow-breadcrumb-item` | `link`      | `<a>`    | The link, when there's an `href`                                                  |
| `minnow-breadcrumb-item` | `text`      | `<span>` | The text, when there's no `href`                                                  |

### Tokens

| Component token                        | Semantic fallback            | Used for                    |
| -------------------------------------- | ---------------------------- | --------------------------- |
| `--minnow-breadcrumb-gap`              | `--minnow-space-2`           | Space around each separator |
| `--minnow-breadcrumb-separator-size`   | `--minnow-space-2`           | The chevron's box           |
| `--minnow-breadcrumb-separator-color`  | `--minnow-color-text-subtle` | The separator               |
| `--minnow-breadcrumb-link-color`       | `--minnow-color-text`        | Links (decision F)          |
| `--minnow-breadcrumb-current-color`    | `--minnow-color-text-subtle` | The current page            |
| `--minnow-breadcrumb-focus-ring-color` | `--minnow-focus-ring-color`  | Link focus ring             |

Set on `minnow-breadcrumb`, they reach the items by inheritance.

- **Wrapping:** the list wraps onto more lines on narrow screens; separators stay with the
  crumb they precede.
- **Forced colors:** links take `LinkText`, the current page and the separator `CanvasText`.
- **RTL:** the separator points the other way.

### Form behavior

- Not form-associated.

## Stage 3 results (2026-11-29)

- **Files:** `breadcrumb.ts`, `breadcrumb.styles.ts` (host display and `[hidden]`), and
  `breadcrumb.test.ts`.
- **Exports:** `src/index.ts` exports `MinnowBreadcrumb`; `package.json` has a `./breadcrumb`
  export.
- **Class:** `label` (`'Breadcrumb'`, not reflected); an empty render. JSDoc stubs list the
  default slot and four parts, and the manifest picks them up.
- **Tests (2):** registration and defaults, nothing on the host; the `label` attribute read and
  not reflected. Pass in Chromium, Firefox, and WebKit; typecheck, lint, and build pass.

## Stage 4 results (2026-11-29)

**Built** (`breadcrumb.ts`):

- **Structure:** a shadow `<nav part="base" aria-label>` → `<ol part="list">` → one
  `<li part="item">` per crumb, each with a named slot `crumb-<n>`; a `<span part="separator"
aria-hidden="true">` (empty) before every crumb after the first.
- **Slot assignment (decision B):** in `willUpdate`, before every render, each child element
  that isn't in some other named slot gets `slot="crumb-<n>"` in order, and the item count is set
  from them. A `MutationObserver` (children, `slot`, `href`, `aria-current`) asks for a render;
  the component's own attribute writes are taken out of its queue, so they don't loop.
- **The current page (decision C):** when the last crumb is an `<a href>` and no other crumb has
  `aria-current`, it gets `aria-current="page"`. The component remembers which link it marked and
  only ever removes that mark (when the trail changes or an author marks another crumb). A
  plain-text last crumb gets nothing.

**Chromium's accessibility tree, via CDP** (generic and marker nodes omitted):

```text
navigation "Breadcrumb"
  list
    listitem level=1
      link "Home"
    listitem level=1
      link "Docs"
    listitem level=1
      link "Breadcrumb"
navigation "Steps"            (label="Steps"; a plain-text current page)
  list
    listitem level=1
      link "Start"
    listitem level=1
      StaticText "Review"
```

- The **verify** item holds in Chromium: the slotted links are links inside list items inside the
  named landmark. The separators aren't in the tree.
- CDP's accessibility domain doesn't report `aria-current` at all (checked against a plain
  `<a aria-current="page">` outside the component: neither shows it). The attribute is tested in
  the DOM; that screen readers announce "current page" is a Stage 9 check.

**Tests (10 new, 12 in the file):** the landmark, list, items, and slot order; `label`; the mark
on the last link only; an author's `aria-current` winning and a text crumb getting none; the mark
moving with the trail and never removing an author's; separators hidden and empty; a child in
another named slot left alone; crumbs assigned before the first paint; nothing on the host; axe
with links, a text current page, an authored `aria-current`, and one crumb. All pass in
Chromium, Firefox, and WebKit.

## Stage 5 results (2026-11-29)

The APG lists no keyboard interaction for a breadcrumb, so there is nothing to build; this
stage tests that the component changes nothing about how the links behave.

| Rule                                      | Test                                                                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Links are in the Tab order as links are   | Tab visits the crumbs as it visits the same links outside the component, in the same engine (Safari's defaults skip links) |
| No Tab stop for text crumbs or separators | the same test: the text crumb never appears                                                                                |
| Never moves focus                         | changing the trail (adding, removing, relabeling) leaves focus on the focused link                                         |

2 new tests, 14 in the file, passing twice in Chromium, Firefox, and WebKit.

## Stage 6 results (2026-11-29)

**Styles** (`breadcrumb.styles.ts`):

- **List:** a wrapping flex row with no markers or indent; each item is the separator then the
  crumb, so a separator stays with the crumb after it when the trail wraps.
- **Separator (decision E):** a small square (`--minnow-breadcrumb-separator-size`) with its
  block-start and inline-end borders, rotated 45°: a chevron pointing toward the inline end, in
  the subtle text color. In RTL the logical borders land on the other side and `:host(:dir(rtl))`
  turns it the other way. No text and no generated content.
- **Links (decision F):** through `::slotted(a)`: the text color, no underline until hover (on
  devices that hover), a focus ring on `:focus-visible`, and at least the minimum target size
  (24×24). The current page, a link with `aria-current` or a text crumb, is in the subtle color.
  An author's own CSS for the links wins over `::slotted`.
- **Forced colors:** the separator in `CanvasText`, links in `LinkText`, the current page in
  `CanvasText`. **Motion:** link color eases; 0s under reduced motion.
- A raw `text-underline-offset: 0.2em` from the first draft was removed (tokens only).

**Checked in the browser pane:** chevrons point right in English and left in Arabic; a text
crumb and the current link are subtler than the links; a narrow trail wraps, with each separator
leading its crumb on the new line.

**Tests (8 new, 22 in the file):** the chevron's borders, rotation, color, and no generated
text; RTL borders and turn; link and current colors at 4.5:1 or more in light and dark; the
current link's color and an author's CSS winning; 24×24 targets; a focus ring after keyboard use;
wrapping without overflow; forced colors. All pass three times in Chromium, Firefox, and WebKit.

## Stage 7 results (2026-11-29)

**Gaps found by mapping the spec to the tests, now covered (8 tests, 30 in the file):**

- `label` changes rename the landmark; an empty `label` leaves it unnamed.
- An empty breadcrumb renders an empty list; adding a crumb fills it and marks it current.
- Reordering crumbs reorders the items and moves the mark to the new last link.
- A last crumb that loses its `href` loses the mark.
- Removed, changed, and added back, it re-reads its crumbs.
- Inside another component's shadow root.
- Two breadcrumbs on a page each keep their own name and mark.
- axe in the dark theme, RTL, wrapped, and with two breadcrumbs.

**One defect found and fixed:** crumbs added while the breadcrumb was detached weren't picked up
when it was added back: its `MutationObserver` is off while disconnected, and nothing re-read the
children on reconnect. `connectedCallback` now requests a render, which re-reads them.

**Test map:**

| Spec row                   | Tests                                                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Landmark and name          | renders a nav landmark named "Breadcrumb"…; names the landmark by label; label changes; two breadcrumbs                       |
| List and items             | one item per crumb; an empty breadcrumb; reordering; a child in another named slot; before the first paint                    |
| Crumbs (author's elements) | slot order; removal and re-adding; inside a shadow root                                                                       |
| Current page (decision C)  | the last link only; an author's wins; a text crumb; the mark moving and never removing an author's; reordering; losing `href` |
| Separators                 | hidden and empty, none before the first crumb; drawn chevron, RTL (Stage 6)                                                   |
| Host semantics, focus      | nothing on the host; Tab parity with plain links; focus never moves (Stage 5)                                                 |
| Styling (Stage 6)          | the 8 styling tests                                                                                                           |
| axe                        | links, text current page, authored `aria-current`, one crumb; dark, RTL, wrapped, two breadcrumbs                             |

All pass three times in Chromium, Firefox, and WebKit.

## Stage 8 results (2026-11-29)

- **JSDoc:** `label`, the slot, four parts, and six custom properties are described; the
  manifest was regenerated at the end of the stage and is current.
- **Found: the manifest analyzer's module order varies between runs.** A fresh
  `npm run docs:manifest` gave a file that differed from the one `docs:build` had just written;
  sorted, the two were identical. The "stale manifest" findings in Alert's and Alert Dialog's dry
  runs were judged the same way, so they may have been this, and both records now say so.
  `custom-elements-manifest.config.js` now sorts modules by path; four runs in a row give the
  same file, and the docs build still passes.
- **`breadcrumb.docs.md`:** usage (your own links, why they stay links, where to put it); seven
  runnable examples (a trail, the current page as text, marking the current page yourself,
  translating the name, a long trail wrapping, RTL, theming); the API and what the component
  writes on your crumbs; accessibility notes; known limits; do and don't. Framework router links
  are covered in the usage text; a plain-HTML example can't show one.
- **Site:** a new "Navigation" sidebar group (Breadcrumb now; Link, Landmarks, and Menubar
  later) between Feedback and Content; Breadcrumb left the planned list; the home page says
  "Fifteen built, seventeen planned". `npm run docs:build` passes.
- **Changeset:** `.changeset/breadcrumb.md` (minor), which also records the Tabs and Accordion
  fixes from the slotchange audit.
- **Checked in the browser pane:** every example renders its items and marks the right crumb
  (the last link; nothing on a text crumb; the author's own mark kept); the Navigation group shows
  in the sidebar. The only console errors were the three stale "minnow-dialog already defined"
  entries from Stage 3's hot reloads (unchanged timestamps).

## Revision results (2026-11-29): `minnow-breadcrumb-item`

Stages 3–8 were redone for item children (decisions B, C, F, H revised; see "Revision" near the
top).

- **Built:**
  - `breadcrumb-item.ts` (`MinnowBreadcrumbItem`): `href` and `current` (reflects). It renders
    `<a part="link" href>` around its slot, or `<span part="text">` without `href`, with
    `aria-current="page"` when `current` or when the parent implies it (a package-internal symbol,
    `setImpliedCurrent`).
  - `breadcrumb.ts`: the parent reads only `minnow-breadcrumb-item` children (after
    `customElements.upgrade(this)`), assigns each a `crumb-<n>` slot and tells the last item it's
    current when none is marked, all in `willUpdate`. It no longer writes `aria-current` on any
    element of the author's.
  - `breadcrumb.styles.ts`: `breadcrumbStyles` (list, separators, forced-color tokens) and
    `breadcrumbItemStyles` (the link, its hover, focus ring, 24×24 target, the current color).
    Tokens set on the breadcrumb reach the items by inheritance.
  - `src/index.ts` exports `MinnowBreadcrumbItem`.
- **Chromium's tree via CDP:** unchanged from the first design: navigation "Breadcrumb" → list →
  listitem → link, and a text crumb as text in its list item; the item hosts add no nodes.
- **Tests:** the file was rewritten for items: 33 tests (the earlier coverage, plus an item
  switching between link and text, tokens reaching the items, a lone item outside a breadcrumb,
  and non-item children not shown). All pass three times in Chromium, Firefox, and WebKit; the
  full suite passes.
- **Docs and site:** every example uses items; "Marking the current page" uses `current`; an
  "API: minnow-breadcrumb-item" section; known limits now name the link features a rendered link
  doesn't have (`target`, `download`, `rel`, router links). The site entry and the changeset say
  "item". `npm run docs:build` passes; the manifest lists both elements.
- **Checked in the browser pane:** each example renders its items, links, and text, and marks
  the right crumb (the last item, the item marked `current`, a text current page).

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, on the item-based design, to find gaps before
the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | APG Breadcrumb and its example, plus MDN's `aria-current` (fetched 2026-11-29); four deviations, including the revised item-rendered link                                                                                                                                                  |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Native `nav` / `ol` / `li` in the parent and `a` (or text) in each item (branch A); the only ARIA is the `nav`'s `aria-label`, `aria-current` on the item's own shadow element, and `aria-hidden` separators. Nothing on either host. Chromium's tree: navigation → list → listitem → link |
| Every APG key is implemented and tested                                             | Met         | The APG lists none; Tab parity with plain links in each engine, and focus never moving, are tested                                                                                                                                                                                         |
| Focus is visible, never lost, and restored where required                           | Met         | A focus ring on each link after keyboard use (tested); nothing the component does moves focus (tested)                                                                                                                                                                                     |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 2 axe tests: links, a text current page, a marked current, one item; dark, RTL, wrapped, two breadcrumbs                                                                                                                                                                                   |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and test page are ready; every result cell is empty                                                                                                                                                                                                                      |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met (fixed) | Tokens throughout, except the chevron's `rotate(±45deg)` (a shape, like Menu Button's chevron flip; for the reviewer). Six parts across two elements documented. Forced colors and RTL tested; after the dry run, a reduced-motion test (link color changes are instant)                   |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not a form control. The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                             |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item described; the manifest regenerates byte for byte (now that modules are sorted); seven examples cover links, a text current page, a marked current page, `label`, wrapping, RTL, and tokens                                                                              |
| No breaking change without a changelog entry                                        | Met         | `.changeset/breadcrumb.md` (minor), updated for items, also records the Tabs and Accordion fixes                                                                                                                                                                                           |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-29 after the diff was approved: the All (docs tooling) row (the analyzer's varying module order, now sorted) and the All (testing) row (CDP doesn't report `aria-current`)                                                                                                 |

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `breadcrumb-example.html` in the repository root was generated on 2026-11-29 from every
   example in `breadcrumb.docs.md` (the item-based design), in order. Each example has an `<h2>`
   label under the page's `<h1>`, and a "Start here" field at the top gives Tab a fixed starting
   point. If the docs examples change, regenerate it the same way. The build agent couldn't serve
   this page (local servers are blocked for it), so open it once and check that the trails
   render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/breadcrumb-example.html`. The links point at paths that don't exist on
   this server; don't follow them.
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Record what is actually spoken.
A row passes when every item in "Must convey" is announced and nothing extra or wrong is. Extra
or wrong includes:

- a separator read (as "greater than", "slash", "image", or anything else)
- the trail not announced as a list, or without its number of items
- "current page" on a crumb other than the expected one, or on none
- the landmark missing from the landmarks list, or unnamed
- a Tab stop on a text crumb

### Scenarios (same for every pairing)

| #   | Element (example)                    | Must convey                                                                                                            |
| --- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| S1  | Landmarks list                       | Seven navigation landmarks: "Breadcrumb" (five of them), "Fil d’Ariane", and "مسار التنقل"                             |
| S2  | "default": reading cursor through it | Navigation "Breadcrumb"; list, 3 items; link "Home"; link "Components"; link "Breadcrumb", current page. No separators |
| S3  | "default": Tab through it            | Link "Home"; link "Components"; link "Breadcrumb", current page                                                        |
| S4  | "text": reading cursor               | List, 3 items; links "Home", "Shop"; "Rain jackets" as text, current page if the screen reader reports it on text      |
| S5  | "text": Tab through it               | "Home", "Shop", then on past the trail: "Rain jackets" is never a Tab stop                                             |
| S6  | "authored-current": reading cursor   | "Guides" is the current page; "Theming" (the last item) is not                                                         |
| S7  | "label": landmark                    | Navigation "Fil d’Ariane"; its three links                                                                             |
| S8  | "wrap": reading cursor               | List, 4 items, in order, although they wrap onto more lines; "Exceptions", current page                                |
| S9  | "rtl": reading cursor                | Navigation "مسار التنقل" (Arabic voice if installed); list, 3 items; the last link current page                        |
| S10 | "theming": reading cursor            | List, 3 items; "Release notes" as text, current page if reported                                                       |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox.

| #   | Steps                                                           | Actual announcement | Result |
| --- | --------------------------------------------------------------- | ------------------- | ------ |
| S1  | `NVDA+F7`, Landmarks                                            |                     |        |
| S2  | Browse mode: `D` to the first landmark; `Down Arrow` through it |                     |        |
| S3  | Click "Start here"; `Tab` three times                           |                     |        |
| S4  | `D` to the second landmark; `Down Arrow` through it             |                     |        |
| S5  | Focus mode; `Tab` from "Shop"                                   |                     |        |
| S6  | `D` to the third landmark; `Down Arrow` through it              |                     |        |
| S7  | `D` to the fourth landmark                                      |                     |        |
| S8  | `D` to the fifth landmark; `Down Arrow` through it              |                     |        |
| S9  | `D` to the sixth landmark; `Down Arrow` through it              |                     |        |
| S10 | `D` to the seventh landmark; `Down Arrow` through it            |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings, Advanced,
turn on "Press Tab to highlight each item on a webpage", or Tab skips every link (CLAUDE.md
section 5, Button row). `VO` = `Control+Option`.

| #   | Steps                                                      | Actual announcement | Result |
| --- | ---------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+U`, Landmarks                                          |                     |        |
| S2  | Rotor to the first landmark; `VO+Right Arrow` through it   |                     |        |
| S3  | Click "Start here"; `Tab` three times                      |                     |        |
| S4  | Rotor to the second landmark; `VO+Right Arrow` through it  |                     |        |
| S5  | `Tab` from "Shop"                                          |                     |        |
| S6  | Rotor to the third landmark; `VO+Right Arrow` through it   |                     |        |
| S7  | Rotor to the fourth landmark                               |                     |        |
| S8  | Rotor to the fifth landmark; `VO+Right Arrow` through it   |                     |        |
| S9  | Rotor to the sixth landmark; `VO+Right Arrow` through it   |                     |        |
| S10 | Rotor to the seventh landmark; `VO+Right Arrow` through it |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Use the rotor (two-finger twist) set to
Landmarks, then swipe right through each trail. There is no Tab: S3 and S5 are "n/a".

| #   | Steps                                     | Actual announcement | Result |
| --- | ----------------------------------------- | ------------------- | ------ |
| S1  | Rotor: Landmarks; swipe down through them |                     |        |
| S2  | First landmark; swipe right through it    |                     |        |
| S3  | n/a on touch (record "n/a")               |                     |        |
| S4  | Second landmark; swipe right through it   |                     |        |
| S5  | n/a on touch (record "n/a")               |                     |        |
| S6  | Third landmark; swipe right through it    |                     |        |
| S7  | Fourth landmark                           |                     |        |
| S8  | Fifth landmark; swipe right through it    |                     |        |
| S9  | Sixth landmark; swipe right through it    |                     |        |
| S10 | Seventh landmark; swipe right through it  |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each trail is a row of links with small chevrons between them; the current page is subtler; light and dark themes (the page follows the system)             |        |      |         |                |              |
| Links              | Hovering a link underlines it; clicking navigates (the target won't exist here); text crumbs aren't clickable                                               |        |      |         |                |              |
| Focus              | Keyboard focus shows a ring on each link; Tab never stops on a text crumb or a separator                                                                    |        |      |         |                |              |
| Target size        | Each link is at least 24×24 CSS px, including one-letter ones (DevTools box model)                                                                          |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Links in the link color, chevrons and the current page in the text color. Others: record "n/a" |        |      |         |                |              |
| RTL                | The Arabic trail starts on the right; chevrons point left                                                                                                   |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: trails wrap, each chevron stays before its crumb, nothing is clipped or scrolls sideways      |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: link color changes are instant                                                                                      |        |      |         |                |              |
| Touch              | Tapping a link navigates; no hover underline sticks after a tap                                                                                             |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Scope.**
  - **Recommended:** a landmark, an ordered list, separators, and the current page marked. No
    collapsing, no dropdowns in crumbs.
- **B. How crumbs are written.** _Revised 2026-11-29 at the reviewer's request._
  - **Approved:** `<minnow-breadcrumb-item href="…">Text</minnow-breadcrumb-item>` children; the
    item renders its own `<a>` (or text without `href`). The parent still sets
    `slot="crumb-<n>"` on each item to put it in its own `<li>`.
  - Earlier approved option, replaced: the author's own `<a>` elements as children.
  - Alternatives offered and declined: items that wrap an author's `<a>`; both.
- **C. The current page.** _Revised with B._
  - **Approved:** `current` on an item marks it (`aria-current="page"` on its link or text);
    with no item marked, the last item is current. The parent tells the last item through a
    package-internal symbol; it never writes an attribute.
- **D. Landmark name.**
  - **Recommended:** `label`, default "Breadcrumb" (the APG example's name), for translation.
  - Alternative: no default; a console warning when unnamed.
- **E. Separators.**
  - **Recommended:** a chevron drawn with CSS borders (no text, no image) in a shadow
    `<span part="separator" aria-hidden="true">`, mirrored in RTL, colored by a token. Not
    configurable as text, which would risk being read.
  - Alternative: a configurable character through `content: var(...) / ""` (alt text syntax),
    relying on every engine honoring the empty alternative.
- **F. Link styling.** _Revised with B._
  - **Approved:** the item styles its own shadow link: the link color token, an underline on
    hover, a focus ring, a 24×24 minimum target; the current page in the subtle color. Theming
    is through the tokens and the `link` / `text` parts, since the link is in a shadow root.
- **G. Long trails.**
  - **Recommended:** wrap onto more lines; no collapsing in this version.
  - Alternative: collapse middle crumbs into a "…" Menu Button.
- **H. Name and files.** _Revised with B._
  - **Approved:** `minnow-breadcrumb` and `minnow-breadcrumb-item` in `src/components/breadcrumb/`
    (`breadcrumb.ts`, `breadcrumb-item.ts`); importing `breadcrumb.ts` registers both.
