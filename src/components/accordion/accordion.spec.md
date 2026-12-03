# `minnow-accordion` specification

**Status:** Stage 8 done; Stage 9 test plan written (screen reader and cross-browser tables below), waiting for the manual runs
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all six Reviewer
decisions, A–F, as recommended. Decision A was then changed the same day, at Kelsey Jackson's
request ("go with `accordion-item`"): items are `<minnow-accordion-item>`, so CLAUDE.md needs no
naming exception.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Accordion Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) (fetched
  2026-11-29; the page shows no date).
- Example read: [Accordion Example](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/examples/accordion/)
  ("Page last updated: 20 January 2026", fetched 2026-11-29). A form in three sections
  (Personal Information, Billing Address, Shipping Address).
  - **Headers:** `h3`, each holding one `button` with `aria-expanded` and `aria-controls`.
    The page explains level 3: it fits under the section's level-2 heading.
  - **Panels:** `div role="region"` with `aria-labelledby` pointing at the header button.
  - **Keyboard table:** Space or Enter, Tab, and Shift+Tab only.
  - **Not found in the fetched text:** the example's HTML source (it is on CodePen), whether
    several panels can be open at once, and whether any header uses `aria-disabled`.
    **verify** by opening the CodePen before Stage 4.
  - The page warns that the example is not production code.
- **Composes Disclosure** (CLAUDE.md section 9; `disclosure.spec.md`, "Accordion readiness",
  decision J). Each accordion section is a disclosure: a button that shows and hides a panel,
  following Minnow's open contract (CLAUDE.md section 6).
- Native element: none for the accordion as a whole.
  - `<details name="…">` groups make an exclusive accordion natively. They can't put the button
    inside a heading (`summary` can't be inside a heading), and `name` groups only work within
    one tree.
  - Disclosure's spec already compared the two and chose a shadow `<button aria-expanded>`
    (`disclosure.spec.md`, decisions A and B). Accordion inherits that.
  - The Accordion docs will say when native `<details name>` is enough: no headings needed and
    no Minnow styling.

### What the pattern says

| Topic                   | APG                                                                                                                                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Header                  | A `button`, and the **only element** inside an element with role `heading` and an `aria-level` that fits the page's outline. Other always-visible controls go beside the heading, not in it                                          |
| `aria-expanded`         | On the button: `true` when the panel is visible, `false` when not                                                                                                                                                                    |
| `aria-controls`         | On the button: the ID of the panel                                                                                                                                                                                                   |
| `aria-disabled`         | `true` on the button **only** when its panel is visible and the accordion doesn't allow collapsing it                                                                                                                                |
| `region` panels         | Optional: role `region` with `aria-labelledby` the header button. Avoid it when it would multiply landmarks, for example with more than about 6 panels open at once. Most helpful when panels contain headings or a nested accordion |
| Enter / Space           | On a collapsed header: expand. If only one panel may be open, the open one collapses. On an expanded header: collapse, if the implementation allows collapsing                                                                       |
| Tab / Shift+Tab         | Next / previous focusable element; everything in the accordion is in the page Tab sequence                                                                                                                                           |
| Arrow keys, Home, End   | **Not listed** in the current pattern or the example. (Earlier versions listed Down/Up and Home/End as optional; the current page doesn't.)                                                                                          |
| Single or multiple open | Either; the pattern only describes the "only one open" variant's behavior                                                                                                                                                            |

### What Disclosure already provides

From `disclosure.ts`, `disclosure.spec.md`, and `open-contract.ts`:

- A shadow `<button part="button" type="button" aria-expanded aria-controls="content">`, and
  the content container `<div part="content" id="content" hidden="until-found">` in the same
  shadow root. So `aria-controls` is a same-tree ID with no element reflection (CLAUDE.md
  section 5, "Tabs, Accordion").
- The open contract:
  - `open` (reflects), and `show()` / `hide()` / `toggle()`.
  - Cancelable `minnow-before-open` / `minnow-before-close`, then `minnow-open` /
    `minnow-close`, for user actions only.
  - Focus moves to the button when its content closes with focus inside.
- Find-in-page reveals closed content (`beforematch` opens it, as a user action).
- What Disclosure lacks for Accordion, planned as additive (decision J):
  - a heading around the button, with a level
  - an optional `region` role on the content container
  - a package-internal hook for an `aria-disabled` header (decision K)

## Deviations

| Decision                                                                  | Reason                                                                                                                                                                                                                          | Source                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| No arrow-key, Home, or End navigation between headers                     | The current pattern and example list none; CLAUDE.md 3.4 forbids extras without a reason. Tab reaches every header                                                                                                              | APG keyboard section and example |
| The heading is a shadow `div role="heading" aria-level`, not an `h1`–`h6` | The button must be inside the heading and the button is in Disclosure's shadow root, so the heading must be there too. `role="heading"` with `aria-level` is the form the APG allows. An author `h3` can't wrap a shadow button | APG roles section; decision B    |
| No "keep one panel open" mode (`aria-disabled` header) in this version    | Decision E. An always-open accordion leaves a focusable button that does nothing, which confuses users. It can be added later without a breaking change                                                                         | APG `aria-disabled` note         |
| `region` panels are opt-in, not automatic                                 | Decision D. The APG makes them optional and warns about landmark proliferation; whether panels hold headings is the author's knowledge                                                                                          | APG region note                  |
| Exclusivity is enforced for code changes too, without events              | Decision C. Matches native `<details name>`: opening one in a group closes the others, whoever opened it. Events still fire for user actions only (CLAUDE.md section 6)                                                         | HTML `details` `name`            |

## Roles, states, and properties

| Item                  | Value(s)                                                                                    | Set on                                                            | Driven by                                                                                       | Requirement                                |
| --------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Accordion host        | none (generic)                                                                              | `minnow-accordion` host                                           | Never a role; the APG gives the container none                                                  | APG                                        |
| Item                  | Each direct `<minnow-accordion-item>` child (a `MinnowDisclosure` subclass)                 | Light DOM                                                         | Author markup (decision A)                                                                      | n/a                                        |
| Heading               | role `heading`, `aria-level` 1–6                                                            | New shadow `<div part="heading">` around each disclosure's button | Disclosure's new `headingLevel`, set by the accordion from its own `heading-level` (decision B) | APG: button inside a heading               |
| Header button         | `button`; `aria-expanded`; `aria-controls="content"`                                        | Disclosure's shadow `<button part="button">`                      | `open`                                                                                          | APG                                        |
| Button name           | The disclosure's `summary` slot, or its `label`                                             | Shadow `<button>`                                                 | Author                                                                                          | APG                                        |
| Only child of heading | The heading holds the button and nothing else                                               | Shadow                                                            | Template                                                                                        | APG                                        |
| Panel                 | The disclosure's content container; `hidden="until-found"` when closed                      | Disclosure's shadow `<div part="content" id="content">`           | `open`                                                                                          | APG `aria-controls` target                 |
| Region (opt-in)       | A native `<section>` named by `aria-labelledby` the button (role `region`), only while open | The same shadow content container; an unnamed `div` while closed  | Disclosure's new `region`, set by the accordion from its own `regions` (decision D)             | APG (optional)                             |
| `aria-disabled`       | Not used in this version                                                                    | n/a                                                               | Decision E                                                                                      | APG: only for a non-collapsible open panel |
| Host semantics        | No `role` / `aria-*` attributes on either host                                              | Hosts                                                             | CLAUDE.md 3.3                                                                                   |                                            |

All IDREFs (`aria-controls`, the region's `aria-labelledby`) stay inside one disclosure's
shadow root.

## Keyboard

| Key             | Action                                                                                                             | Provided by                                                   | Test                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Enter           | On a closed header: opens it (and, in an `exclusive` accordion, closes the open one). On an open header: closes it | Disclosure (native button); Accordion for the exclusive close | Real Enter on each header; events per decision C                                                            |
| Space           | Same as Enter; the page doesn't scroll                                                                             | Same                                                          | Real Space; same checks                                                                                     |
| Tab / Shift+Tab | Moves through the headers and any focusable content of open panels, in document order                              | Native                                                        | Tab order equals the same markup's order, compared with native buttons in the same engine (Safari defaults) |

## Focus rules

- Each header is the disclosure's shadow button; the accordion host is never focusable.
- Activating a header keeps focus on it.
- **Exclusive close:** opening one header closes the other open panel. Focus is on the header
  just activated, never inside the panel that closes, so nothing moves. If code closes a panel
  with focus inside, Disclosure's open contract rule 5 moves focus to that panel's header.
- Removing an item with focus inside is the author's case. The docs tell authors to move focus
  first, as Card's docs do.
- Indicator: Disclosure's `:focus-visible` ring on `[part='button']`.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                  | Mitigation                                                                                                                                                                                            | Status     |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Tabs, Accordion                 | `aria-controls` / `aria-labelledby` between header and panel                                                                | Both in each disclosure's shadow root (Disclosure decision C); the region's `aria-labelledby` is a same-tree ID too                                                                                   | Designed   |
| new                             | A shadow heading around a shadow button: whether every screen reader lists it in heading navigation, with the button's name | Stage 4 reads Chromium's tree via CDP (heading, level, button inside); Stage 9 records heading navigation (`H`, rotor) in each pairing                                                                | **verify** |
| new                             | Nested accordions: events from an inner accordion's disclosures bubble through the outer one                                | Coordinate direct children only: ignore events whose target's parent isn't this accordion                                                                                                             | Designed   |
| new                             | An exclusive accordion where code opens two items, or the page loads with two `open`                                        | Watch the children's reflected `open` attribute; the last one opened wins. On first render with several open, the first in document order stays open (as native `details name` does, **verify**)      | Designed   |
| new                             | The sibling closed by an exclusive open: does it fire events?                                                               | Decision C                                                                                                                                                                                            | Decision   |
| new                             | Find-in-page in an exclusive accordion opens the matching item and must close the open one                                  | `beforematch` already opens through the open contract (a user action), so the exclusive close follows the same path. Firefox is testable; Chromium and WebKit are Stage 9 (section 5, Disclosure row) | Designed   |
| new                             | `region` on many panels multiplies landmarks                                                                                | Opt-in (decision D); the docs give the APG's "about 6" guidance                                                                                                                                       | Docs       |
| Open-state components           | Lit renders asynchronously; the open contract flushes renders before events                                                 | Disclosure's `requestOpen()`. The exclusive close runs from the opening item's `minnow-before-open` / `minnow-open`, synchronously                                                                    | Inherited  |
| Button, button-based widgets    | WebKit leaves buttons out of the Tab order by default                                                                       | As Disclosure: tests compare with native buttons in the same engine                                                                                                                                   | Inherited  |
| Card (heading warnings)         | Missing heading levels harm the outline                                                                                     | `heading-level` defaults to 3 (decision B); the docs explain how to choose it                                                                                                                         | Decision   |

## Semantics placement decision

- **Branch: A, native elements in shadow roots**, inherited from Disclosure. The accordion
  host is a plain layout and coordination element with no role.
- **The heading** is a shadow `div role="heading" aria-level` wrapping the button. The
  alternative is a native `<h1>`–`<h6>` in the shadow root, picked from the level. The APG
  allows either.
  - The `div` keeps one element whatever the level, and lets the level change without
    re-rendering a different tag.
  - A native `hN` would be simpler for the tree. **verify** in Stage 4 which the engines expose
    better. If the native tag is no worse, use it (it's native-before-ARIA, CLAUDE.md 3.2), and
    record the choice.
- **Names:** each header button is named by its disclosure's `summary` slot, or `label`. The
  heading's name comes from its content, the button. The region, when on, is named by
  `aria-labelledby` pointing at the button.
- **Cross-tree relationships:** none. Everything is inside each disclosure's shadow root.

## API

### `minnow-accordion` properties and attributes

| Property        | Attribute        | Type                         | Default | Reflects | Native equivalent       | Description                                                                                                                                           |
| --------------- | ---------------- | ---------------------------- | ------- | -------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `headingLevel`  | `heading-level`  | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `3`     | No       | none                    | The heading level of every header. Pick the level that fits where the accordion sits in the page outline (decision B)                                 |
| `exclusive`     | `exclusive`      | `boolean`                    | `false` | Yes      | `<details name>` groups | Only one panel open at a time: opening one closes the other (decision C)                                                                              |
| `regions`       | `regions`        | `boolean`                    | `false` | Yes      | none                    | Makes every open panel a region landmark (a native `<section>`), named by its header. For panels that hold headings or nested accordions (decision D) |
| `iconPlacement` | `icon-placement` | `'end' \| 'start'`           | `'end'` | No       | none                    | Where every header's icon sits; an item's own value wins (amendment: icon placement, 2026-12-02)                                                      |

No methods: authors open and close items through each item's `open`, `show()`, `hide()`,
and `toggle()`. Not included: an "always one open" mode (decision E), `disabled` items
(Disclosure has none, decision K there), arrow keys, and expand-all or collapse-all.

### `minnow-accordion-item` (decision A)

`MinnowAccordionItem` extends `MinnowDisclosure` and registers as `minnow-accordion-item`
(CLAUDE.md section 2: `minnow-<parent>-<child>`). It has everything Disclosure has:

- the `summary` and default slots
- `label`, `open`, `show()`, `hide()`, and `toggle()`
- the open contract's events
- find-in-page reveal
- Disclosure's parts and `--minnow-disclosure-*` tokens: it is a disclosure, so it is themed as
  one, and there are no `--minnow-accordion-item-*` tokens
- the two additions below

What differs from a standalone disclosure:

- its heading level comes from its accordion (decision B)
- it takes part in its accordion's exclusive mode (decision C) and regions (decision D)
- the docs describe it on the Accordion page, not as a component of its own

Outside an accordion it behaves exactly like a `<minnow-disclosure>`, with no heading unless
`heading-level` is set. The docs say to use `<minnow-disclosure>` there.

### `minnow-disclosure` additions (additive; Disclosure decision J; inherited by items)

| Property        | Attribute        | Type                                      | Default     | Reflects | Description                                                                                                                  |
| --------------- | ---------------- | ----------------------------------------- | ----------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `headingLevel`  | `heading-level`  | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| undefined` | `undefined` | No       | Wraps the button in a heading of this level. Set by an accordion on its items; also usable on a standalone disclosure        |
| `region`        | `region`         | `boolean`                                 | `false`     | Yes      | While open, the content container is a native `<section>` landmark named by the button                                       |
| `iconPlacement` | `icon-placement` | `'end' \| 'start' \| undefined`           | `undefined` | Yes      | The icon before the summary (unset or `start`) or after it (`end`). Set by an accordion on its items (amendment, 2026-12-02) |

A new token, `--minnow-disclosure-button-inline-size` (default `auto`), sets the button's
width (added in Stage 6). A new part, `heading`, is the heading wrapper. It is rendered only when `headingLevel` is set.
An accordion applies its `heading-level` and `regions` to its direct `<minnow-accordion-item>`
children. An item's own attribute, if the author wrote one, wins (decision B).

### Events

Accordion fires no events of its own. Each item fires the open contract's events, and
they bubble through the accordion (`minnow-before-open`, `minnow-open`, `minnow-before-close`,
`minnow-close`, all with `detail: { open }`).

- **Exclusive close (decision C, recommended):** the item that closes because another opened
  fires `minnow-close`, since a user action caused it. It fires no `minnow-before-close`: the
  user's open can already be cancelled at the opening item's `minnow-before-open`.
- Code changes fire nothing, including the exclusive close they cause.

### Slots

| Slot      | Purpose                                       | Notes                                                                      |
| --------- | --------------------------------------------- | -------------------------------------------------------------------------- |
| (default) | The items: `<minnow-accordion-item>` elements | Other children render but aren't coordinated; the docs say not to use them |

### Parts

| Part   | Element | Description                                  |
| ------ | ------- | -------------------------------------------- |
| `base` | `div`   | Wraps the items; draws the dividers and edge |

Items keep Disclosure's parts (`base`, `heading`, `button`, `icon`, `summary`, `content`).

### Tokens

| Component token                   | Semantic fallback              | Used for                                         |
| --------------------------------- | ------------------------------ | ------------------------------------------------ |
| `--minnow-accordion-border-width` | `--minnow-border-width`        | Edge and dividers                                |
| `--minnow-accordion-border-color` | `--minnow-color-border-subtle` | Edge and dividers; `CanvasText` in forced colors |
| `--minnow-accordion-radius`       | `--minnow-radius-box`          | Outer corners                                    |
| `--minnow-accordion-bg`           | `--minnow-color-surface`       | Background                                       |

The headers and panels use Disclosure's tokens. The accordion sets defaults on its slotted
items from its own stylesheet (`::slotted(minnow-accordion-item) { --minnow-disclosure-…: … }`),
so an author's value on an item or the page still wins.

- **Look:** a bordered box with a divider between items, and full-width headers. (Corrected in
  Stage 6: a button sizes to its content, so Disclosure gains `--minnow-disclosure-button-inline-size`,
  which the accordion sets to `100%`.)
- **Motion:** none of its own. Opening and closing animate through Disclosure (disclosure.spec.md,
  amendment M1–M7, 2026-12-01).
- **Forced colors:** dividers become `CanvasText`.
- **RTL:** logical properties.

### Form behavior

- Form-associated: **no**. Controls inside panels belong to the page's form as usual. The APG
  example is a form split into sections, and the docs will show one.

## Stage 3 results (2026-11-29)

- **`accordion.ts`:**
  - `MinnowAccordion` with `headingLevel` (default 3), `exclusive`, and `regions` (both
    reflect).
  - JSDoc for its slot, part, and four tokens.
  - An empty render; coordination and the `base` part arrive in Stage 4.
- **`accordion-item.ts`:** `MinnowAccordionItem extends MinnowDisclosure`, registered as
  `minnow-accordion-item` (decision A), with no members of its own yet. `accordion.ts` imports
  it, so one import registers both.
- **`accordion.styles.ts`:** only the host's `display` and `[hidden]`.
- **Disclosure** gains `headingLevel` (`heading-level`, 1–6, unset by default) and `region`
  (reflects), plus the exported `MinnowHeadingLevel` type. They are typed but not rendered yet;
  the heading and region arrive in Stage 4. Its existing tests still pass.
- **Package:** the `minnow/accordion` export, and `MinnowAccordion`, `MinnowAccordionItem`, and
  `MinnowHeadingLevel` exported from `src/index.ts`. The manifest shows `minnow-accordion-item`
  inheriting `open`, `label`, `heading-level`, and `region` from `MinnowDisclosure`.
- **Smoke tests (3):** both registrations and the item being a `MinnowDisclosure`, the approved
  defaults, attribute parsing and reflection, nothing on the accordion host, and Disclosure's new
  properties. They pass in Chromium, Firefox, and WebKit; the full suite is 568 in each engine.
  Typecheck, build, and lint pass.

## Stage 4 results (2026-11-29)

**Native heading chosen (decision B's open question).** In Chromium (CDP
`Accessibility.getFullAXTree`), a shadow `<h3>` around the button and a shadow
`div role="heading" aria-level="3"` gave the same tree: `heading "…" level=3` containing the
`button`. CLAUDE.md 3.2 (native before ARIA) therefore picks the native tag. Disclosure renders
`<hN part="heading">` from `headingLevel` through `lit/static-html.js`. Only the six tags in a
fixed map ever reach `unsafeStatic`; an invalid level (such as 7) renders no heading. A reset
keeps the heading from changing the button's look (`margin: 0`, `font: inherit`).

**Disclosure changes (additive):**

- The button has `id="button"`.
- With `region`, the content container gets `role="region"` and `aria-labelledby="button"`. Both
  IDs are in the same shadow root.
- The measurement also showed that a region whose `aria-labelledby` resolves to nothing is not
  exposed as a region, so the ID is needed.
- _Superseded after the Stage 10 dry run (see "Region panels: native section, only while
  open"): the region is now a native `<section>`, and only while open._

**Accordion coordination:**

- **Heading level:** applied to each direct `<minnow-accordion-item>` without its own
  `heading-level` attribute. The property doesn't reflect, so an author's attribute is never
  confused with the accordion's.
- **Regions:** `regions` turns on `region` for items that lack it, and the accordion remembers
  which ones (a `WeakSet`). Turning `regions` off undoes only its own, so an author's `region`
  stays.
- **Watching for changes:** a `MutationObserver` (child list, plus `open`, `heading-level`, and
  `region`, with old values) re-applies these to items added later and enforces exclusivity for
  code changes. The item that code just opened wins; otherwise the first open item in document
  order stays open.
- **User opens (decision C):** the item closed by a user's open fires `minnow-close` and no
  before-event, from a package-internal `closeForSibling()` on the item.
  `open-contract.ts` now exports its `dispatchOpenEvent` helper for this.
- **Event order:** listeners hear the opened item's `minnow-open` before the other item's
  `minnow-close`. A first version closed the sibling from the accordion's own `minnow-open`
  listener, which ran first and put the close in the middle of the open. Now the item tells its
  parent through a package-internal symbol hook (`siblingOpened`) after its own `requestOpen()`
  has finished. That also covers find-in-page reveals, and avoids a circular import.
- **Nested accordions:** only direct children are coordinated.

**Differs from native `<details name>` (for the reviewer):** when an open item is inserted
before an already-open item in an exclusive accordion, the inserted one stays open and the other
closes, because the first in document order wins. Native closes the inserted one. Rare, and only
on insertion.

**Chromium's accessibility tree, via CDP** (Playwright's Chromium on the docs dev server;
generic, ignored, and text nodes omitted; a closed button's `expanded=false` hidden by the
filter):

```text
main
  heading "Help" level=2
  heading "Shipping" level=3
    button "Shipping" focusable=true expanded=true
  paragraph
  heading "Returns" level=3
    button "Returns" focusable=true
  heading "Billing" level=2                (heading-level="2", regions)
    button "Billing" focusable=true expanded=true
  region "Billing"
    heading "Card" level=3                 (the author's heading inside the panel)
    paragraph
```

Firefox and WebKit trees are Stage 9 checks.

**Tests (16 new, 19 in the file):**

- **Headings:** a native `h3` with the button as its only element; the button's state,
  controls, and name; `heading-level` applied, followed, and overridden per item; items added
  later; no heading on a plain disclosure; an invalid level ignored.
- **Regions:** opt-in, named by the button, and an author's `region` kept.
- **Hosts:** nothing on either.
- **Exclusive mode:** several open when not exclusive; a user's open closes the other, with the
  event order above; a cancelled open leaves it; closing the only open item; code changes,
  silently, with the newest winning; first open kept from markup and when `exclusive` turns on;
  nested accordions; focus moves to the closed item's button when code closes it with focus
  inside.
- **axe:** closed, open, exclusive, regions, and nested.

All pass in Chromium, Firefox, and WebKit; the full suite is 584 in each engine, and
Disclosure's 50 tests still pass.

## Stage 5 results (2026-11-29)

No new code: Disclosure's native button provides Enter and Space, and Stage 4's coordination
keeps focus in place. Stage 5 adds 9 tests (28 in the file), with real key events (`sendKeys`).
They pass in Chromium, Firefox, and WebKit, twice in a row; the full suite is 593 in each engine.

| Keyboard row / focus rule              | Test                                                                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enter                                  | Opens a closed header, closes an open one, focus stays on the header, events in order; in an exclusive accordion it closes the open item and focus stays |
| Space                                  | The same two tests, plus no page scroll                                                                                                                  |
| Tab / Shift+Tab                        | The accordion's stops equal the same structure in native HTML (`h3 > button` plus panels), in the same engine, forward and back                          |
| Closed panels                          | Their links are skipped by Tab                                                                                                                           |
| The host is never focusable            | `tabIndex` is -1; `focus()` lands on the header button                                                                                                   |
| Exclusive close never moves focus      | With focus moved from inside an open panel to another header, Enter opens it and closes the first; focus stays on the header pressed                     |
| Code close with focus inside (Stage 4) | Focus moves to the closed item's header button (Disclosure's rule 5)                                                                                     |

What the Tab comparison saw:

- **Chromium and Firefox:** Shipping, Returns, the open panel's Policy link, Warranty, for both
  the native markup and the accordion.
- **WebKit:** no stops for either. Safari's defaults skip buttons and links, so there the test
  shows parity with native only. Safari with "Press Tab to highlight each item" turned on is a
  Stage 9 manual check.

## Stage 6 results (2026-11-29)

**Styles** (`accordion.styles.ts`): every value is a `--minnow-accordion-*` token with its
semantic fallback, or a Disclosure token set on the items. Logical properties only.

- **The box:** an edge, `--minnow-radius-box` corners, and the surface background.
- **Dividers:** `::slotted(minnow-accordion-item:not(:first-child))` draws an edge above every
  item but the first.
- **Item defaults** (`::slotted(minnow-accordion-item)`, set as Disclosure tokens, so a value on
  an item or the page wins; tested):
  - full-width headers
  - `--minnow-space-3` / `--minnow-space-4` padding, and `--minnow-space-4` panel padding
  - square corners (`--minnow-radius-none`)
  - a focus ring drawn inside the button
- **Outer corners:** the first header, and the last while closed, take the box's inner radius,
  through the private `--_minnow-accordion-inner-radius` (Select's `--_minnow-` convention). So
  the hover color stays inside the rounded corners without clipping the panels, which would hurt
  reflow.
- **Focus ring:** a negative offset (`-(ring width + ring offset)`) keeps the ring inside the
  header, so the box's edge and the neighboring items never cover it.

**Correction to Stage 2:** the spec said Disclosure's button "already fills its row". It doesn't:
a `<button>` sizes to its content even as a flex container (measured: 117px in a 782px item).
Disclosure gains one additive token, `--minnow-disclosure-button-inline-size` (default `auto`, so
standalone disclosures don't change), which the accordion sets to `100%`.

| State         | Light (Ink)                                               | Dark (Ink) | How it differs                                               |
| ------------- | --------------------------------------------------------- | ---------- | ------------------------------------------------------------ |
| Header, rest  | `--minnow-color-text` on the surface, 18.73:1             | 17.33:1    | n/a                                                          |
| Header, hover | Disclosure's `--minnow-color-surface-hover`               | Same token | Background, inside the box's corners                         |
| Focus-visible | 2px ring inside the header, 18.73:1 against the box       | 17.33:1    | Outline; the UA ring is removed only where this one is drawn |
| Open / closed | Disclosure's icon: down when open, inline-end when closed | Same       | Icon direction, not color                                    |

**Checked:**

- **Forced colors:** the edge and dividers become `CanvasText`, as token values. Headers get
  `ButtonText` / `ButtonFace` from the native button (Disclosure). Tested under emulation; a
  real Windows Contrast theme is a Stage 9 row.
- **RTL:** checked in the browser pane with Arabic text. The icon is on the right and points
  left when closed (Disclosure's RTL path), and the dividers are unchanged. Tested.
- **Reduced motion:** no transition (Disclosure's hover color and, since 2026-12-01, its opening
  and closing ease over motion tokens, 0s under reduce). Tested in Disclosure.
- **200% zoom:** checked in the browser pane (CSS `zoom: 2`). Everything scales and nothing
  clips.

**Values that aren't tokens (for the reviewer):** `100%` for the header width, a layout keyword
rather than a theme value, as `auto` is its default. Every color, size, space, radius, and
duration is a token.

**Tests (12 new, 40 in the file):**

- the box, and component tokens winning
- dividers
- header padding, full width, the 24px minimum, and an item's own value winning
- outer corners, closed and open
- the heading not changing the header's look
- 4.5:1 in the light and dark themes
- the focus ring inside the header at 3:1 or more
- RTL icon position
- `[hidden]`
- reduced motion
- forced colors

All pass in Chromium, Firefox, and WebKit, as do Disclosure's 50; the full suite is 605 in each
engine.

## Stage 7 results (2026-11-29)

Stage 7 adds 11 tests (51 in the file). The file passes in Chromium, Firefox, and WebKit on two
runs in a row.

- **Full suite:** one run had a single Firefox failure; three more runs were clean (616 in every
  engine). The failure's output wasn't captured. It is the second time an intermittent Firefox
  failure has appeared once (the first was in the copy button's Stage 7), so it may predate
  Accordion.
- **Fix found by the mapping:** an invalid accordion `heading-level` (such as 9) was passed to
  every item, and Disclosure then rendered no heading. That silently dropped the headings the APG
  requires. The accordion now falls back to 3; a plain disclosure still renders no heading for
  an invalid level.

**Role, state, and property table → tests**

| Row             | Tests                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accordion host  | No role, `aria-*`, or `tabindex` on either host; never focusable                                                                                  |
| Item            | Direct `<minnow-accordion-item>` children only; other children render but aren't coordinated; an item outside an accordion acts like a disclosure |
| Heading         | Native `h3` by default with the button as its only element; levels applied, followed, and overridden; invalid falls back to 3; items added later  |
| Header button   | `aria-expanded`, `aria-controls`, `id`; named by the summary; `label` on a standalone disclosure                                                  |
| Panel           | Closed panels skipped by Tab; `hidden="until-found"` reveal via `beforematch`                                                                     |
| Region          | Opt-in, named by the button, an author's own kept; on a standalone disclosure                                                                     |
| `aria-disabled` | Not used (decision E)                                                                                                                             |

**Keyboard table → tests:** Enter and Space (open, close, exclusive close, focus stays, no
scroll) and Tab / Shift+Tab (equal to native markup in each engine); see Stage 5.

**API → tests**

| Item             | Tests                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `headingLevel`   | Default 3, attribute, property, invalid values, an item's own wins                                                                        |
| `exclusive`      | Reflects; user opens close the other with events; cancelled opens; code, methods, markup, and turning it on are silent; nested accordions |
| `regions`        | Reflects; opt-in; undoes only its own                                                                                                     |
| Code changes     | Setting the accordion's properties fires nothing                                                                                          |
| Item events      | Bubble through the accordion in order; the sibling's `minnow-close` has `{ open: false }`, bubbles, composed, not cancelable              |
| Item methods     | `show()`, `toggle()`, `hide()` in an exclusive accordion, silent                                                                          |
| Find-in-page     | A reveal in an exclusive accordion opens the match and closes the other, with events                                                      |
| Lifecycle        | Items and the accordion removed and added again keep working                                                                              |
| Parts and tokens | `base`; four tokens win over fallbacks; item defaults overridable (Stage 6)                                                               |
| Forms            | A control inside a panel is in the page form's data                                                                                       |

**axe, every state and variant:** closed, open, exclusive, regions, nested, the dark theme,
right to left, heading levels 2–4, a standalone disclosure with a heading and region, and an item
outside an accordion.

## Stage 8 results (2026-11-29)

- **`accordion.docs.md`:**
  - Usage, and "Accordion, Disclosure, or `<details>`?".
  - Ten runnable examples: sections, open from the start, one open at a time, heading level,
    region panels, the APG's form in sections, nested, RTL, tokens, and parts.
  - Listening for changes (script).
  - Both APIs, accessibility notes, known limits (including the insertion difference from
    native), and do and don't.
- **Docs generator:** a section headed `## API: minnow-<tag>` is now generated from that tag's
  manifest entry, as `## API` already was, so a page can document a sub-element.
  `minnow-accordion-item`'s API is generated this way.
- **JSDoc and manifest:** regenerated. All 9 public items of `minnow-accordion` and all 30 of
  `minnow-accordion-item` (inherited from Disclosure) appear on the built page; all 10 examples
  render live. Package-internal API (`closeForSibling`, the `siblingOpened` hook) stays out of the
  manifest.
- **Disclosure:**
  - `disclosure.docs.md` documents `heading-level`, `region`, the `heading` part, and the width
    token, with a new "As a section heading" example. Its old advice to "wait for Accordion" is
    replaced.
  - `disclosure.spec.md` records the additions.
  - All 30 of its API items appear on its page.
- **Site:**
  - Accordion is in "Show and hide" after Disclosure, with its facts panel, Contract section, and
    a drawing (a box with a closed, an open, and a closed section).
  - It is removed from Planned, and the home page says "Nine built, four planned".
  - `.changeset/accordion.md` (minor) covers Accordion and the Disclosure additions.
- **Checked in the browser pane:**
  - On the live page, opening "Pay by bank transfer" closed "Pay by card", with `minnow-open`
    then `minnow-close`, and the headers are `h3`.
  - axe reports nothing from the accordion, only Starlight's two known items: its header search
    button, and duplicate region names on code blocks.
- **Found and fixed site-wide:** at a narrow width the Accordion page scrolled sideways by about
  1.5px. A table cell with an unbreakable value (the `1 | 2 | … | 6` type) pushed its table past
  the edge, and long token names put other pages at the same risk. Code in table cells now wraps
  anywhere (`site.css`), and the Accordion, Disclosure, Copy Button, and Select pages fit their
  width exactly.

## Region panels: native section, only while open (2026-11-29)

Changed at Kelsey Jackson's request ("Yes, switch it") after the Stage 10 dry run found the gap.

- **Native element:** with `region`, the content container is a `<section>` named by
  `aria-labelledby="button"` instead of `div role="region"`. A named `section` is a region
  landmark, so CLAUDE.md 3.2 (native before ARIA) prefers it, as it did the heading. Disclosure
  renders the tag through `lit/static-html.js`, from a fixed `div` / `section` pair.
- **Only while open (a bug found while measuring this change):** Chromium exposed a _closed_
  region panel as an empty landmark, such as `region "Delivery"` with nothing in it. A named
  `hidden="until-found"` container stays in the tree, whether it is a `div role="region"` or a
  `section`; only plain `hidden` removes it (measured via CDP). The bug dated from Stage 4,
  whose tree check only had an open panel.
  - A closed panel is now an unnamed `div`, so landmark lists show only panels someone can read.
  - Find-in-page still works: the closed `div` keeps `hidden="until-found"`, and a reveal turns
    it into the named `section`.
- **Chromium's tree now** (CDP):

```text
heading "Billing" level=2
  button "Billing" expanded=true
region "Billing"                 (open, section)
  heading "Card" level=3
  paragraph
heading "Delivery" level=2
  button "Delivery" expanded=false   (closed: no region)
```

After a find-in-page reveal of Delivery: `button "Delivery" expanded=true`, then
`region "Delivery"` with its paragraph.

- **Tests:**
  - Open region panels are `section`s with no `role` attribute, named by the button.
  - Closed panels are unnamed `div`s, and opening one turns it into a `section`.
  - Turning `regions` on and off keeps the open content rendered and its links focusable (a new
    test).
  - Accordion and Disclosure: 102 tests pass in all three engines.

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status                        | Evidence or gap                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met                           | APG Accordion and its example linked (fetched 2026-11-29); five deviations with reasons and sources                                                                                                                                                                         |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met (fixed)                   | Native `<button>` inside a native `<hN>`, both in the item's shadow root; nothing on either host. The opt-in region was `div role="region"`; it is now a native `<section>` named by the button, and only while open (see "Region panels: native section, only while open") |
| Every APG key is implemented and tested                                             | Met                           | Enter, Space, Tab / Shift+Tab with real key events in three engines; no arrow keys, as the current APG pattern (Stage 5)                                                                                                                                                    |
| Focus is visible, never lost, and restored where required                           | Met                           | Inset ring at 3:1 or more (Stage 6); focus stays on the activated header; code closing a panel with focus inside moves focus to its header (Stages 4, 5); the docs tell authors to move focus before removing a section                                                     |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met                           | 3 axe tests: closed, open, exclusive, regions, nested, dark, RTL, heading levels 2–4, standalone disclosure and item                                                                                                                                                        |
| Screen reader results recorded for the full matrix                                  | **Open**                      | Stage 9: the plan is written; every result cell is empty                                                                                                                                                                                                                    |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met, with a reviewer question | Every design value is a token; `base` and the items' six parts documented on the page. Forced colors under emulation only (real Contrast theme in Stage 9). Reviewer to confirm `100%` for the header width (Stage 6)                                                       |
| Works in plain HTML with no framework; form behavior tested                         | Partly                        | A panel's field is in the page form's data (Stage 7). The examples are plain markup and render on the docs site; the plain-HTML test page is run in Stage 9                                                                                                                 |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met                           | All 39 public items of both tags on the page; 10 examples cover closed, open, exclusive, levels, regions, form, nested, RTL, themed. Tooling note below                                                                                                                     |
| No breaking change without a changelog entry                                        | Met                           | `.changeset/accordion.md` (minor). Disclosure's additions are optional, and its render is unchanged unless `heading-level` or `region` is set; the new `id="button"` is inside the shadow root                                                                              |
| Section 5 updated with any new difficulty                                           | Met                           | Nothing new is a shadow DOM or cross-browser difficulty: the "Tabs, Accordion" row already describes the same-tree IDs and optional region. The button width (Stage 6) and event order (Stage 4) are recorded in this spec                                                  |

**Also open for the review:**

- **For the reviewer to accept:**
  - decision A changed to `<minnow-accordion-item>`
  - native headings, from the Stage 4 measurement
  - the insertion difference from native `<details name>` (Stage 4)
  - `100%` for the header width
  - the new Disclosure token `--minnow-disclosure-button-inline-size`
- **Flagged risks table:** seven rows still say "Designed", "Decision", or "Docs" although they
  are now built and tested. The **verify** row (headings through a shadow root in every screen
  reader) waits for Stage 9.
- **Disclosure's decision K hook** (an `aria-disabled` header) is still unbuilt, by Accordion
  decision E.
- **Tooling:** regenerating `custom-elements.json` is not deterministic. The analyzer sometimes
  tags `minnow-accordion-item`'s inherited members with `inheritedFrom`, and sometimes doesn't,
  depending on module order (the copy button's dry run saw module order change too). The content
  the docs use is the same, but the file churns between runs.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `accordion-example.html` in the repository root was generated on 2026-11-29 from every example
   in `accordion.docs.md`, in order. Each example has an `<h2>` label under the page's `<h1>`, so
   the outline is valid. If the docs examples change, regenerate it the same way, or build
   it by hand from the "Use in plain HTML" page in Get started.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/accordion-example.html`.
4. Reload the page before each pairing, so every section starts in its default state.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Exact wording differs between
screen readers and versions, so record what is actually spoken. A row passes when every item in
"Must convey" is announced and nothing extra or wrong is. Extra or wrong includes:

- the icon being read
- a header heard as two items (a heading and then, separately, a button with the same name),
  where the screen reader normally reads a button inside a heading as one
- content of a closed section being read
- an unnamed region

### Scenarios (same for every pairing)

| #   | Element (example)                                                | Must convey                                                                                                                                                                                    |
| --- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "Shipping" (Sections), reached by heading navigation             | Heading, level 3; button "Shipping"; collapsed. The icon is not read                                                                                                                           |
| S2  | "Shipping", activate                                             | "Expanded" is announced; focus stays on the header; reading on reaches "Orders ship in 2–3 working days…"                                                                                      |
| S3  | "Shipping", activate again                                       | "Collapsed" is announced; reading on skips the content and reaches "Returns"                                                                                                                   |
| S4  | Closed section's content (Sections, "Warranty")                  | In browse mode / with the virtual cursor, "Two years on every product." is not reachable while "Warranty" is collapsed                                                                         |
| S5  | Headings list / rotor                                            | Every accordion header appears once, at its level (3, or 4 in Nested), named by its summary. "Frequently asked questions" is level 2                                                           |
| S6  | "What's new" (Open from the start)                               | Heading level 3; button; expanded                                                                                                                                                              |
| S7  | "Pay by bank transfer" (One open at a time), activate            | "Expanded"; then move back to "Pay by card": collapsed. Only one of the three is expanded                                                                                                      |
| S8  | "Billing address" (Region panels)                                | Heading level 3, button, expanded; the panel is a region named "Billing address" (in the landmarks list too); the heading "Street" (level 4) is inside it                                      |
| S9  | "Shipping address" (A form in sections)                          | While collapsed, Tab from "Email" goes to the "Shipping address" header, not to "Street". Activate it; Tab then reaches "Street" and "City", labelled                                          |
| S10 | "Password" (Nested)                                              | Heading level 4; button; collapsed. Inside the open "Account" section                                                                                                                          |
| S11 | Arabic headers (Right-to-left)                                   | Names "الشحن" and "الإرجاع" (in Arabic, if an Arabic voice is installed); "الشحن" expanded                                                                                                     |
| S12 | Find in page ("Two years", Sections)                             | With "Warranty" collapsed, the browser's find (Ctrl+F / Cmd+F) for "Two years" opens it and shows the match; returning to the header announces expanded. Record if the browser doesn't find it |
| S13 | Keyboard only, no screen reader commands: `Tab` through Sections | Each header is one stop; Enter and Space toggle it; no arrow keys are needed or used                                                                                                           |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode. `H` moves by heading,
`3` / `4` by heading level, `D` by landmark; `Enter` or `Space` on a button activates it.

| #   | Steps                                                                                      | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Press `3` until "Shipping"                                                                 |                     |        |
| S2  | Press `Enter`; press `NVDA+Tab`; arrow down                                                |                     |        |
| S3  | Back on "Shipping", press `Enter`; arrow down                                              |                     |        |
| S4  | Arrow down past "Warranty" while it is collapsed                                           |                     |        |
| S5  | Press `NVDA+F7`, choose "Headings"                                                         |                     |        |
| S6  | Press `3` to "What's new"                                                                  |                     |        |
| S7  | Press `3` to "Pay by bank transfer"; `Enter`; `Shift+3` to "Pay by card"                   |                     |        |
| S8  | Press `3` to "Billing address"; `D` to the region; arrow into it                           |                     |        |
| S9  | `Tab` from "Email"; then `Enter` on "Shipping address"; `Tab` twice                        |                     |        |
| S10 | Press `4` to "Password"                                                                    |                     |        |
| S11 | Press `3` to the Arabic headers                                                            |                     |        |
| S12 | `Ctrl+F`, type "Two years", `Enter`, `Escape`; press `Shift+3` to "Warranty"               |                     |        |
| S13 | Turn NVDA off (or use focus mode); `Tab` through Sections; `Enter` and `Space` on a header |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage" for the `Tab` steps (Safari
skips buttons on `Tab` by default; `Option+Tab` also works). `VO` = `Control+Option`;
`VO+Cmd+H` moves to the next heading.

| #   | Steps                                                                               | Actual announcement | Result |
| --- | ----------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Cmd+H` until "Shipping"                                                         |                     |        |
| S2  | `VO+Space`; `VO+F3` to describe it; `VO+Right Arrow`                                |                     |        |
| S3  | Back on "Shipping", `VO+Space`; `VO+Right Arrow`                                    |                     |        |
| S4  | `VO+Right Arrow` past "Warranty" while it is collapsed                              |                     |        |
| S5  | `VO+U`, rotate to "Headings"                                                        |                     |        |
| S6  | `VO+Cmd+H` to "What's new"                                                          |                     |        |
| S7  | `VO+Cmd+H` to "Pay by bank transfer"; `VO+Space`; `VO+Shift+Cmd+H` to "Pay by card" |                     |        |
| S8  | `VO+Cmd+H` to "Billing address"; `VO+U`, rotate to "Landmarks"                      |                     |        |
| S9  | `Tab` from "Email"; `VO+Space` on "Shipping address"; `Tab` twice                   |                     |        |
| S10 | `VO+Cmd+H` to "Password"                                                            |                     |        |
| S11 | `VO+Cmd+H` to the Arabic headers                                                    |                     |        |
| S12 | `Cmd+F`, type "Two years", `Return`, `Escape`; `VO+Shift+Cmd+H` to "Warranty"       |                     |        |
| S13 | Turn VoiceOver off; `Tab` through Sections; `Return` and `Space` on a header        |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari
(use the computer's LAN address instead of `localhost`). Set the rotor to "Headings" to swipe
by heading.

| #   | Steps                                                                     | Actual announcement | Result |
| --- | ------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Rotor "Headings"; swipe down until "Shipping"                             |                     |        |
| S2  | Double-tap; swipe right                                                   |                     |        |
| S3  | Swipe back to "Shipping"; double-tap; swipe right                         |                     |        |
| S4  | Swipe right past "Warranty" while it is collapsed                         |                     |        |
| S5  | Rotor "Headings"; swipe down through every heading                        |                     |        |
| S6  | Swipe to "What's new"                                                     |                     |        |
| S7  | Double-tap "Pay by bank transfer"; swipe back to "Pay by card"            |                     |        |
| S8  | Swipe to "Billing address"; rotor "Landmarks"                             |                     |        |
| S9  | Double-tap "Shipping address"; swipe to "Street" and "City"               |                     |        |
| S10 | Rotor "Headings" to "Password"                                            |                     |        |
| S11 | Swipe to the Arabic headers                                               |                     |        |
| S12 | Safari's "Find on Page" (Share menu) for "Two years"; swipe to "Warranty" |                     |        |
| S13 | n/a on touch (record "n/a")                                               |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                | How to check                                                                                                                                                                                                                                                                                                                        | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states | Every example renders: a box with dividers, full-width headers, icons at the end of each header (at the start in the icon-placement and nested examples), closed icons pointing to inline-end and open ones down; hover (pointer devices) colors the whole header, staying inside the rounded corners of the first and last headers |        |      |         |                |              |
| Keyboard             | Enter and Space open and close each header; Space doesn't scroll the page; no other keys do anything                                                                                                                                                                                                                                |        |      |         |                |              |
| Tab order            | `Tab` reaches each header once and the content of open sections, skipping closed ones. Compare with a native `<button>` (Safari skips both unless its Tab setting is on)                                                                                                                                                            |        |      |         |                |              |
| Focus visible        | Keyboard focus shows a ring inside the header, never cut off by the box edge or a neighbor. Mouse clicks don't leave a ring                                                                                                                                                                                                         |        |      |         |                |              |
| One open at a time   | In "One open at a time", opening any section closes the open one                                                                                                                                                                                                                                                                    |        |      |         |                |              |
| Find in page         | With "Warranty" closed in "Sections", find "Two years": the section opens and the match shows. Record where it doesn't (known: Safari partial, CLAUDE.md section 5 Disclosure row)                                                                                                                                                  |        |      |         |                |              |
| Forms                | "A form in sections": fill a field in a closed section after opening it; submitting doesn't reload the page (the example cancels it)                                                                                                                                                                                                |        |      |         |                |              |
| Target size          | Each header is at least 24 CSS px tall (DevTools box model)                                                                                                                                                                                                                                                                         |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. The box edge and dividers are visible; headers use button colors; the icon's direction still shows the state. Others: record "n/a"                                                                                                                                     |        |      |         |                |              |
| RTL                  | The Arabic example: icons at the left end of each header, pointing left when closed and down when open; text right-aligned                                                                                                                                                                                                          |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px: headers wrap their text, nothing is clipped, and the page doesn't scroll sideways                                                                                                                                                                                     |        |      |         |                |              |
| Reduced motion       | Turn on the OS "reduce motion" setting: the header hover color changes instantly (it eases over 120ms otherwise), and items open and close instantly (they slide or fade over 200ms otherwise)                                                                                                                                      |        |      |         |                |              |
| Touch                | Tapping a header opens and closes it and doesn't leave a hover color behind                                                                                                                                                                                                                                                         |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Found later (2026-11-29, slotchange audit)

Markup inserted in one go connects `<minnow-accordion>` before its items are upgraded, so the
first `syncItems()` found none: right after the insertion, `exclusive` hadn't closed the extra
open item and `heading-level` hadn't reached the items. Fixed: `connectedCallback` calls
`customElements.upgrade(this)` first. Test: "minnow-accordion read right after insertion".

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Items are `<minnow-accordion-item>` elements.** _Changed 2026-11-29 by Kelsey Jackson
  from the drafted recommendation._
  - **Chosen:** a `minnow-accordion-item` that extends `MinnowDisclosure`. It follows CLAUDE.md
    section 2's naming rule, so no exception is needed. It inherits Disclosure's API, parts, and
    tokens rather than duplicating them, and the Accordion docs page documents it.
  - Drafted recommendation, not taken: plain `<minnow-disclosure>` items, with a CLAUDE.md
    naming exception like `minnow-option`'s.
- **B. Heading level.**
  - **Recommended:** `heading-level` on the accordion, default `3` as in the APG example,
    applied to every item. An item's own `heading-level` wins.
  - Alternative: no default, so authors must set it, with a console warning and level 3 as
    the fallback (like Card's heading warning).
  - Also: use a native `hN` instead of `div role="heading"` if Stage 4 shows it's no worse.
- **C. Exclusive mode and its events.**
  - **Recommended:** an `exclusive` attribute, default off, because several panels open at
    once is easier for most users.
  - When on, opening one item closes the open one, for code changes too, as native
    `<details name>` does. The item closed by a user's open fires `minnow-close` but no
    before-event. Code changes fire nothing.
  - Alternative: the closed sibling fires nothing (Disclosure decision J's first sketch), so
    listeners never hear that it closed.
- **D. Region panels.**
  - **Recommended:** opt-in. `regions` on the accordion, `region` on a single disclosure. The
    APG makes them optional and warns about landmark proliferation.
  - Alternative: on by default, as in the APG example.
- **E. "Always one open" (`aria-disabled` header).**
  - **Recommended:** not in this version. It can be added later without a breaking change, and
    Disclosure's decision K hook stays unused until then.
  - Alternative: a `require-open` attribute that keeps one panel open and marks its header
    `aria-disabled="true"`.
- **F. Order and CLAUDE.md.**
  - **Recommended:** keep Accordion at backlog row 7.
  - No section 2 naming note: decision A now follows the naming rule.
  - Add a section 5 row only when Stage 4 measures something new.
  - Show these CLAUDE.md edits as a diff before making them.

## Amendment: icon placement (approved 2026-12-02)

**Approval:** Kelsey Jackson, 2026-12-02, "Approve as drafted" (P1–P7 as proposed).

Requested by Kelsey Jackson on 2026-12-02, after the Figma structure explorations (page
"Accordion – structure explorations"): "The expand/collapse icon should appear at the end of
each header by default. Set `icon-placement="start"` to move it to the beginning, a common
pattern for sidebars and tree style navigation." Today every header draws Disclosure's `icon`
part at the start, before the summary, and the approved API has no way to move it. This amends
the API.

| #   | Question               | Proposed                                                                                                                                                                                                                                                                                                                  | Alternative                                                                                                                                               |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | Attribute              | **`icon-placement`** (`iconPlacement`), values **`end` \| `start`**, logical, so `end` is the left in right-to-left. Reflects, because the styles read it (`:host([icon-placement='end'])`, CLAUDE.md section 6). Its own attribute, not a `variant` value: placement is its own axis (section 6, one attribute per axis) | `icon-position`; or physical `left` \| `right` (would not mirror)                                                                                         |
| P2  | Where it lives         | **On the accordion, applied to its direct items**, as `heading-level` is (decision B): an item's own `icon-placement`, if the author wrote one, wins. Also on `minnow-disclosure` (inherited by items), so a standalone disclosure can use it                                                                             | Accordion only, with no attribute on items or disclosures                                                                                                 |
| P3  | Defaults               | **Accordion: `end`. Standalone disclosure: `start`, unchanged.** A full-width accordion header reads title first, then the state at the edge. A disclosure button sizes to its content, so the icon at its start stays next to the text, like a native `<details>` marker, and the docs site's "Code" bars don't change   | `end` for both, which changes every standalone disclosure too; or keep `start` for both, which doesn't do what was asked                                  |
| P4  | Icon shapes at the end | **Unchanged:** closed points to inline-end, open points down, in both placements. One rule for the state, no new paths, and the Stage 9 scripts' wording still holds                                                                                                                                                      | At the end: down when closed and up when open, a common pattern for end chevrons. Needs a fourth path and per-placement rules                             |
| P5  | How it's drawn         | **CSS only.** The `icon` part keeps its place in the shadow DOM (it is `aria-hidden`, so order isn't read); `:host([icon-placement='end'])` gives it `order: 1` and the `summary` part `flex: 1`, so the icon sits at the button's end however short the title is. Logical properties throughout, so it mirrors in RTL    | Render the icon before or after the summary from the template (two DOM orders to test)                                                                    |
| P6  | Unknown values         | **Read as the default and warn once per page per element**, as `variant` does. `src/internal/variant.ts`'s warning helper is generalised to name the attribute                                                                                                                                                            | Ignore silently                                                                                                                                           |
| P7  | Changelog              | **Minor (`0.x`), with a note:** every existing accordion moves its icon to the end. Authors who want the current look set `icon-placement="start"`. CLAUDE.md section 8 asks for a changelog entry for a visible change to the API's behavior                                                                             | Default `start` for one release with a console note, then `end` (section 6's two-step rule for renaming values; not needed for a new attribute's default) |

Also, if approved:

- **Stage 4 to 6:** no new role, state, or key. The icon stays `aria-hidden` and the button's
  name is unchanged, so axe and the CDP name checks hold. Focus ring, 44px target, hover, and
  forced colors are unchanged; the icon's direction still shows the state.
- **Tests (all three engines):** the default `end` and `start` on the accordion and on an item;
  an item's own value winning; a standalone disclosure keeping `start`; the icon's inline
  position against the button's edges, in LTR and RTL; the unknown-value warning; the attribute
  reflecting.
- **Docs:** the attribute in the API tables (accordion and disclosure); the Nested example and a
  sidebar-style example use `icon-placement="start"`; a do and don't line: start for sidebars and
  tree-style navigation, where carets line up in a column, end for content sections.
- **Spec updates:** this spec's API table and the Disclosure spec's "Accordion additions" list
  gain the attribute. The Stage 9 Cross-browser rows ("Rendering and states", "RTL") say icons
  at the end of each header (the left in Arabic).
- **`.changeset` entry:** minor, with the default change spelled out.
- **CLAUDE.md:** nothing, unless the build measures an engine difference, in which case a
  section 5 row is drafted as a diff first.
- **Later, not in this amendment:** an `end` slot for status text outside the button's name
  (structure explorations 03 and 06) would sit between the summary and an end icon.

### Build results (2026-12-02)

Built as approved, P1–P7, with these details:

- **Accordion host:** `iconPlacement` doesn't reflect there (P1's reason, styling, applies to the
  items only), so no attribute is written on the accordion, as with `heading-level`.
- **Disclosure stays unset until set** (CLAUDE.md section 5, "reflected properties"): an unset
  `iconPlacement` reads `undefined` and writes nothing, and styles match only
  `:host([icon-placement='end'])`, so unset, `start`, and unknown values all draw the icon at the
  start.
- **Author or accordion:** the accordion remembers the value it wrote on each item. An item
  attribute that is a known value and differs from it is the author's and wins; removing it hands
  the item back. An unknown item value counts as unset: the accordion replaces it and warns,
  because the item never renders it.
- **Warnings:** `warnUnknownVariant()` and `variantConverter()` in `src/internal/variant.ts` take
  the attribute's name (default `variant`), counted per element and attribute. `ICON_PLACEMENTS`
  and `MinnowIconPlacement` live there; the type is exported from `minnow`.
- **Tests** (`accordion.test.ts`, `variant.test.ts`): the default end, start, and RTL positions
  measured against the button's padding edges; a standalone disclosure at start and at end; item
  attributes from markup, set later, and removed; items added later; the accordion changing;
  unknown values on the accordion, a disclosure, and an item; axe at both placements. Accordion,
  Disclosure, and variant tests pass in Chromium, Firefox, and WebKit (127, 126 + 1 skipped as
  before, 127).
- **Docs:** an "Icon at the start" example, the Nested example at `start`, API rows on both pages,
  and a do line. The Stage 9 Cross-browser rows above say where the icons sit.
- **CLAUDE.md:** nothing new measured.
