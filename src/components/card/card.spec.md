# `minnow-card` specification

**Status:** Stage 8 done (docs page with 9 examples and the click recipe; manifest regenerated); Stage 9 next
**Approval:** Kelsey Jackson, 2026-11-29, in chat. First approval ("Approve as drafted") covered a
card that rendered its own heading and link; revised the same day to a plain container ("1. a
plain container, 2. dev warning, earlier"), with the follow-up choices: warn when there is no
heading, a docs recipe for whole-card clicks, and Card next in the backlog. The CLAUDE.md changes
that admit Card were revised to match (section 1 exception, section 3.1 allowance, section 5 row,
section 9 row 5).

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: **none.** The [APG patterns index](https://www.w3.org/WAI/ARIA/apg/patterns/) lists 30
  patterns, and none is a card (fetched 2026-11-29). A card is not a widget with its own role,
  states, or keyboard model; it is a group of ordinary content.
- Related APG guidance that a card must follow instead:
  - [Link pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/): use a native `<a href>`.
  - [Feed pattern](https://www.w3.org/WAI/ARIA/apg/patterns/feed/): a scrolling list of
    `article`s that loads more as the user reads. Cards in an infinite stream belong in a feed;
    Card does not implement one (out of scope, Deviations).
  - [Structural roles](https://www.w3.org/WAI/ARIA/apg/practices/structural-roles/) and
    [Landmark regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/): `article`,
    `list`, `heading`. **verify** (index read, pages not opened).
  - [Providing accessible names](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/):
    a link's name comes from its content, so it should be short. **verify** (not opened).
- Native element: none for the card as a whole. Its parts are native: `<a href>`, `<h1>`–`<h6>`,
  `<img>`, `<article>` (when the author wants one), and `<ul>`/`<li>` for a set of cards (author
  markup, outside the card).
- What the native elements already do: `<a href>` gives the link role, Enter to follow, the
  browser's link context menu, middle-click and modifier-click to open in a new tab, and visited
  styling. Headings give heading navigation in screen readers.

### Prior art

Read 2026-11-29. None of the three documents keyboard, focus, screen reader, or heading
behavior for its card.

| Library     | Card is                                                                         | Whole card clickable                                                          | Problem with that approach                                                                                                                                                                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Semantic UI | A CSS class convention                                                          | "Link Card": an `<a>` around all the contents                                 | The link's name is all the card's text, read every time. No buttons or other links can go inside it (HTML content model of `<a>`: no interactive descendants).                                                                                                                                           |
| MUI         | `Card` on `Paper`, plus `CardHeader`, `CardMedia`, `CardContent`, `CardActions` | `CardActionArea`, built on `ButtonBase` (a `<button>` by default, **verify**) | A `button`'s children are presentational in ARIA, so a heading inside it stops being a heading; a button is the wrong role for navigation; a heading is not phrasing content, so it is invalid inside `<button>`. MUI's docs say secondary actions must stand outside the area "to avoid event overlap". |
| Web Awesome | `<wa-card>`, a custom element with slots and CSS parts; no role stated          | Not offered                                                                   | None: accessibility is left to the content. Closest to Minnow's model.                                                                                                                                                                                                                                   |

Community technique the docs recipe follows: a single link in the card's heading whose click
area is stretched over the card with a pseudo-element, while other controls sit above it (Heydon
Pickering, [Inclusive Components: Cards](https://inclusive-components.design/cards/); Adrian
Roselli, [Block Links, Cards, Clickable Regions](https://adrianroselli.com/2020/02/block-links-cards-clickable-regions-etc.html)).
**verify**: both cited from memory, not re-read for this draft.

## Deviations

No APG pattern, so these are decisions about what Card does not do.

| Decision                                           | Reason                                                                                                                                                                          | Source / evidence                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| No role on the host by default                     | Most cards are not self-contained articles; a role would add noise to every card in a list. `article` is opt-in (API, `article`)                                                | ARIA in HTML: `article` is for self-contained compositions **verify** |
| Not a feed                                         | Feed is a separate pattern with its own keyboard model (Page Up / Page Down between articles); it belongs to a list of cards, not to one card                                   | APG Feed pattern                                                      |
| No link or click behavior of its own               | The author's heading and link are light DOM, so the stretched click area is author CSS from a docs recipe; shadow styles could not reach the link anyway (Flagged risks, row 2) | Reviewer decision 1                                                   |
| Never a button, never wraps its contents in a link | See Prior art: the link name becomes all the text, headings are flattened, and nested controls become invalid. The docs say so; Card does not detect it                         | HTML content models of `<a>` and `<button>`; ARIA `button` role       |
| No keyboard behavior of its own                    | Nothing in a card needs keys beyond Tab and the native behavior of links and buttons (CLAUDE.md 3.4: no extras without a reason)                                                |                                                                       |
| Card does not lay cards out                        | Grids of cards are author CSS; layout primitives stay a non-goal (CLAUDE.md section 1)                                                                                          |                                                                       |

## Roles, states, and properties

| Item           | Value(s)                                        | Set on                                                    | Driven by (property / condition)                                      | Requirement                     |
| -------------- | ----------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------- |
| Host role      | none (generic); `article` when `article` is set | Host, `internals.role`                                    | `article` property                                                    | ARIA in HTML (`article`)        |
| Host name      | none; with `article`, the card's first heading  | Host, `internals.ariaLabelledByElements` = [that heading] | `article`; the heading is found again when the card's children change | Names the article **verify**    |
| Heading        | the author's `h1`–`h6`, any level               | Light DOM, `heading` slot                                 | Author markup; a console warning, once per page, when a card has none | HTML headings                   |
| Link           | the author's `<a href>`, usually in the heading | Light DOM                                                 | Author markup                                                         | APG Link pattern (native `<a>`) |
| Media          | the author's `<img>` / `<picture>` / `<video>`  | Light DOM, `media` slot                                   | Author `alt`; docs say `alt=""` when it repeats the title             | WCAG 1.1.1                      |
| Actions        | the author's buttons and links                  | Light DOM, `actions` slot                                 | Author markup                                                         | Native semantics                |
| Host semantics | role only through `ElementInternals`            | Host                                                      | Never as `role` / `aria-*` attributes (CLAUDE.md 3.3)                 |                                 |

## Keyboard

No APG keyboard table. Everything focusable is the author's light-DOM content, so the rows below
are native behavior that Card must not break.

| Key                          | Action                                                     | Provided natively? | Test                                                                                                  |
| ---------------------------- | ---------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------- |
| Tab / Shift+Tab              | Heading link, then body links, then actions, in slot order | Yes                | Same order as the same markup written without Card, in the same engine (Safari's defaults skip links) |
| Enter (on the heading link)  | Follows the link                                           | Yes (`<a href>`)   | A real Enter fires the link's `click` (default prevented in the test, so the page stays)              |
| Enter / Space (on an action) | Activates that action only, not the heading link           | Yes                | The action's own `click` fires once; the heading link's does not                                      |

## Focus rules

- Focusable elements: only the author's links and controls. The host is never focusable
  (no `tabindex`, no `delegatesFocus`).
- Indicator: each link and control keeps its own focus ring. The docs recipe adds a ring around
  the whole card when its heading link has `:focus-visible` (author CSS, `:has()`).
- On removal: a card removed while focus is inside it is the author's case (list item deleted);
  the docs tell authors to move focus to the next card or the list heading.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                                                   | Mitigation                                                                                                                                                                                          | Status         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| All                             | IDREFs cannot cross shadow boundaries                                                                                                                        | The article's name points at the author's heading, which is light DOM: the same tree as the host, so element reflection is allowed                                                                  | Designed       |
| new (CLAUDE.md section 5, Card) | `::slotted()` selects only top-level slotted elements, so shadow styles cannot put the stretched pseudo-element on a link inside an author's slotted heading | Card stays a plain container. The docs give the stretched-link recipe as author CSS, which can reach the light-DOM link; `:host` is `position: relative`, so the recipe's `::after` covers the card | Decided (1)    |
| new                             | The recipe's stretched area covers everything under it: body text cannot be selected, and links in the body cannot be clicked                                | The recipe raises the body and actions above the stretched area, so only the heading, media, and empty space follow the link. Stage 9 checks pointer and touch                                      | Docs recipe    |
| new                             | A card title that is not a heading leaves the card out of the page outline                                                                                   | A console warning, once per page, when a card's content has no `h1`–`h6` (decision 2). Docs explain how to choose the level                                                                         | Decided (2)    |
| new                             | Screen readers announce a link inside a heading in different orders, and some read the title twice                                                           | The recipe puts the link inside the heading (the common pattern). Stage 9 records each pairing                                                                                                      | **verify**     |
| new                             | A heading link and a "Read more" action to the same place duplicate the target and the Tab stop                                                              | Docs: one link per destination; actions are for other destinations or commands                                                                                                                      | Docs           |
| Open-state components           | Not applicable: Card has no open state                                                                                                                       |                                                                                                                                                                                                     | n/a            |
| Forced colors                   | Hover and elevation shown by shadow disappear; WebKit keeps an author's `box-shadow` under emulated forced colors                                            | The edge becomes `CanvasText` through `--minnow-card-border-color`; `box-shadow: none` is set directly on `base` in forced colors, so no token can bring it back; focus rings are `outline`s        | Done (Stage 6) |

## Semantics placement decision

- Branch: B for the optional host role (`article` via `ElementInternals`). Everything else is the
  author's native markup in the light DOM; the shadow root holds only layout wrappers and slots.
- Why: a plain container keeps the author's own heading level, link, and text, with all their
  native behavior.
- Accessible name sources: with `article`, the host is named by the card's first `h1`–`h6`
  through `internals.ariaLabelledByElements`.
- Cross-tree relationships: host → heading, both in the host's tree (light DOM).

## API

### Properties and attributes

| Property  | Attribute | Type      | Default | Reflects | Native equivalent | Description                                                                                                 |
| --------- | --------- | --------- | ------- | -------- | ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `article` | `article` | `boolean` | `false` | yes      | `<article>`       | Gives the host the `article` role, named by its first heading. For self-contained content: posts, products. |

### Events

None. Native events from the author's content pass through.

### Slots

| Slot      | Purpose                                   | Notes                                                         |
| --------- | ----------------------------------------- | ------------------------------------------------------------- |
| `heading` | The card's heading, usually with its link | An `h1`–`h6` at the level that fits the page                  |
| `media`   | Image, picture, or video                  | Can be shown first visually (Stage 6); read after the heading |
| (default) | Body: description, metadata               |                                                               |
| `actions` | Secondary buttons and links               |                                                               |

### Parts

| Part      | Element | Description                   |
| --------- | ------- | ----------------------------- |
| `base`    | `div`   | The card's box                |
| `heading` | `div`   | Wrapper of the `heading` slot |
| `media`   | `div`   | Wrapper of the `media` slot   |
| `body`    | `div`   | Wrapper of the default slot   |
| `actions` | `div`   | Wrapper of the `actions` slot |

### Tokens

| Component token                    | Semantic fallback              | Used for                                                                          |
| ---------------------------------- | ------------------------------ | --------------------------------------------------------------------------------- |
| `--minnow-card-bg`                 | `--minnow-color-surface`       | Background                                                                        |
| `--minnow-card-fg`                 | `--minnow-color-text`          | Text                                                                              |
| `--minnow-card-border-width`       | `--minnow-border-width`        | Edge width (added in Stage 6, like every other component's `-border-width` token) |
| `--minnow-card-border-color`       | `--minnow-color-border-subtle` | Edge; `CanvasText` in forced colors                                               |
| `--minnow-card-border-color-hover` | `--minnow-color-border`        | Edge on hover (used by the docs recipe)                                           |
| `--minnow-card-radius`             | `--minnow-radius-popup`        | Corners                                                                           |
| `--minnow-card-padding`            | `--minnow-space-6`             | Inner spacing                                                                     |
| `--minnow-card-gap`                | `--minnow-space-3`             | Space between sections                                                            |
| `--minnow-card-shadow`             | none                           | Optional elevation                                                                |

The whole-card focus ring belongs to the docs recipe and uses `--minnow-focus-ring-*` directly.

### Form behavior

- Form-associated: no. A card has no value and does not submit.

## Stage 4 results (2026-11-29, plain container)

**The article is named by element reflection.** `internals.ariaLabelledByElements` points at the
card's first `h1`–`h6` (or `[role="heading"]`), found again by a `MutationObserver` when the
card's children change. The heading is light DOM, the same tree as the host, so the reference is
allowed (CLAUDE.md section 5 limits references to the same tree or an ancestor tree).

**No dev/production split exists in Minnow,** so the missing-heading warning is a `console.warn`
logged once per page: the first card with content but no heading, checked a task after its
content settles (after parsing, while the document is loading), so a card whose image arrives
before its heading is not reported. Empty cards are not reported.

**Chromium's accessibility tree, via CDP** (`Accessibility.getFullAXTree`; Playwright's Chromium,
cards inside a `<ul>` on the docs site; generic and ignored nodes omitted):

```text
list
  listitem
    heading "Theming guide" level=2
      link "Theming guide"
    paragraph "Body text."
    button "Save for later"
  listitem
    heading "No link" level=3
    paragraph "Plain."
  listitem
    article "A post"
      heading "A post" level=2
        link "A post"
      paragraph "Post body."
```

The card adds nothing to the tree except the optional named article. Firefox and WebKit trees are
checked in Stage 9 (CLAUDE.md section 5, "All (testing)").

## Stage 5 results (2026-11-29)

Every keyboard row has a test with real key events, passing in Chromium, Firefox, and WebKit
(`card.test.ts`, "keyboard and focus"):

- **Tab / Shift+Tab:** the stops through a card with media, a body link, a heading link, and an
  action (slotted in a scrambled source order) equal the stops through the same markup written
  without Card, in each engine. In Chromium and Firefox that is heading link, body link, action.
  WebKit's default settings skip links, so it is checked against native only.
- **Enter on the heading link:** its `click` fires once.
- **Enter and Space on an action:** the action's `click` fires once each; the heading link's never.
- **Host:** never focusable (no `tabindex`, `delegatesFocus` false); a card with no links or
  controls adds no Tab stop.

One test-timing note: WebKit can run the missing-heading check after two macrotasks, so the
warning test waits for it (up to 1 s) and then 100 ms more to catch a second warning.

## Stage 6 results (2026-11-29)

**Layout.** A column of heading, media, body, and actions. Media is first visually (`order: -1`)
and bleeds to the card's inner edges, with its top corners at the card's radius minus the border;
in the DOM it stays after the heading. Actions sit at the bottom (`margin-block-start: auto`), and
`base` fills the host's height, so cards in a grid row line up. Empty sections are `hidden` (a
default slot with only white space counts as empty) and take no gap. The author's heading keeps
its level and size; only its margins are reset.

**Tokens.** Every value is a component token with a semantic fallback; the only literal is
`none` for the default shadow. `--minnow-card-border-width` was added (the API listed widths for
every other component's edges). Defaults measured: white surface, `#121212` text, `#d6d6d6` edge
at 1px, 10px corners, 24px padding, 12px gap, no shadow.

**Contrast.** Text on the card uses the semantic text-on-surface pair (18.73:1 light, 17.33:1
dark). The card's edge (`border-subtle`, about 1.5:1 on white) is decorative grouping, not a
control boundary, so WCAG 1.4.11 does not apply; with the docs recipe the whole-card focus ring
uses `--minnow-focus-ring-*` (18.73:1). Card has no pointer targets of its own.

**States.** Card itself has none. The docs recipe adds hover (edge darkens to
`--minnow-card-border-color-hover`) and a focus ring around the whole card when the heading link
has `:focus-visible`; both checked in Chromium in the docs site.

**Docs recipe verified with real clicks** in all three engines: with the recipe as an author
stylesheet, a click on the media or the padding follows the heading link, and a click on an
action or on body text does not. `:host { position: relative }` is the only thing the recipe
needs from Card; nothing in the shadow root is positioned or clips.

**Forced colors:** the edge is `CanvasText` and the shadow is gone in all three engines. WebKit,
under emulation, kept an author's shadow when it was set through the token, so the shadow is now
removed directly (CLAUDE.md section 5, new row).

**RTL:** logical properties only; media bleeds to both edges and actions start on the right.
**Reduced motion:** no transitions or animations. **Reflow:** at 320 CSS px wide (400% zoom of a
1280px window) cards stack at full width with no horizontal scrolling; at 640px (200%) they
reflow to the column count that fits. **Dark theme:** follows `data-minnow-theme` through the
semantic tokens.

**Docs site fix found here:** `site.css` gave every content `h2` a 2.75rem top margin, which
reached headings inside examples; it now skips `.not-content`, as Starlight's own rules do.

**Automated tests** (`card.test.ts`, 24, passing in Chromium, Firefox, and WebKit): token
fallbacks and overrides, empty sections, media placement and bleed, actions at the bottom, RTL,
reduced motion, forced colors, and the recipe's click areas.

## Stage 7 results (2026-11-29)

32 tests in `card.test.ts`, passing in Chromium, Firefox, and WebKit on five consecutive runs.
Card has no form behavior (not form-associated), so there are no form tests.

| Spec row                     | Tests                                                                                                                                                                               |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host role                    | "Host role: none by default; article …"; "reads the article attribute and reflects the property"                                                                                    |
| Host name                    | "Host role: … named by its first heading"; "Host name: follows the heading when the content changes"; "Host name: keeps following the heading after the card is moved"              |
| Heading                      | "Structure: heading, media, body, and actions slots …"; "Heading: an element with role=heading counts, and so does a heading in the body"; "warns once per page …"                  |
| Link                         | "Link: only the author's link; the card never wraps its content in a link or button"; "Enter on the heading link follows it"; docs recipe click tests                               |
| Media                        | "Media: slotted images, pictures, and video are shown and add no Tab stop"; "shows media first and edge to edge …"; axe (alt text)                                                  |
| Actions                      | "Enter and Space on an action activate only that action …"; "keeps actions at the bottom of a tall card"; recipe "a click on an action … does not follow the link"                  |
| Host semantics               | "Host semantics: no role or aria-* attributes on the host"; "Plain container: renders no heading, link, or control of its own"; "The host is never focusable"                       |
| Tab / Shift+Tab              | "Tab / Shift+Tab: heading link, body links, then actions, in slot order, like native markup"; "A card without links or controls adds no Tab stop"                                   |
| Enter (on the heading link)  | "Enter on the heading link follows it (its click fires)"                                                                                                                            |
| Enter / Space (on an action) | "Enter and Space on an action activate only that action, not the heading link"                                                                                                      |
| Property `article`           | "reads the article attribute and reflects the property"; host role and name tests                                                                                                   |
| Events (none of its own)     | "Events: none of its own; native events from the content pass through the host"                                                                                                     |
| axe, every state and variant | "passes axe in every variant": empty, heading only, linked with the docs recipe (media, body link, action), and article; each in the light theme, the dark theme, and right-to-left |

Untested by design: the missing-heading check's delay for content that arrives in pieces (an
image before its heading). The warning is once per page, so a second scenario in the same page
cannot be observed; the delay is covered by code review and the Stage 4 notes.

## Stage 8 results (2026-11-29)

- `card.docs.md`: usage, "Card or plain markup?", nine runnable examples (heading and text,
  image, actions, whole card clickable with the stretched-link recipe, a list of cards in a grid,
  article, right-to-left, tokens, parts), the API, accessibility notes, known limits, and do and
  don't.
- JSDoc complete; `custom-elements.json` regenerated. All 19 public items (1 attribute, 4 slots,
  5 parts, 9 tokens) appear on the generated docs page (checked against the built HTML).
- Docs site: Card is a built component in a new "Content" sidebar group, with its facts strip and
  Contract section; removed from Planned. Its screen reader rows read "No test plan yet" until
  Stage 9 writes per-pairing scenario tables in this spec.
- Changeset: `.changeset/card.md` (minor: new component and `minnow/card` export).

## Screen reader results

Stage 9. Scenarios to plan: a list of linked cards using the docs recipe (heading navigation,
link list, Tab through); a card with actions; a card with `article`; a card with a body link; a
card without a link.

| Scenario     | NVDA + Firefox | VoiceOver + Safari (macOS) | Mobile: VoiceOver iOS |
| ------------ | -------------- | -------------------------- | --------------------- |
| Name         |                |                            |                       |
| Role         |                |                            |                       |
| State        | n/a            | n/a                        | n/a                   |
| State change | n/a            | n/a                        | n/a                   |

## Reviewer decisions

Revised 2026-11-29 (Approval, above). These replace the first approval's decisions.

1. **Plain container.** The author writes the heading and link; Card provides slots, parts,
   tokens, and the optional `article` role. Whole-card clicks are a CSS recipe in the docs, not
   Card behavior. (First approval: Card rendered the heading and link around a `title` slot.)
2. **A console warning when a card has no heading,** once per page. The `heading-level`,
   `href`, `target`, `rel`, and `download` properties are gone with the rendered heading and link.
3. **Backlog: row 5, next to build,** before Accordion. Card depends only on tokens and Button.
