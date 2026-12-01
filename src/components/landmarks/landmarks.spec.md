# Landmarks specification

**Status:** Dropped 2026-12-01 for a guide (decisions approved); the guide and site changes are done; CLAUDE.md diff applied 2026-12-01
**Approval:** Kelsey Jackson, 2026-12-01, in chat: "Approve as drafted" (decisions A–D, each the
recommended option).
**Requested:** 2026-12-01 ("build landmarks"). Backlog row 17: "Labelled landmark regions;
Breadcrumb's nav builds on it". CLAUDE.md section 1 makes Landmarks an exception to "don't
re-implement a native element", on one condition: **this Stage 1 must name the gap it fills over
the native elements, or the component is dropped.** The finding below is that **no component-sized
gap was found**: the native elements, a guide, and axe's rules cover it. Stage 2 decides.

Items marked **measured** were tested on 2026-12-01 with Playwright, in Chromium through CDP
(Firefox and WebKit: element support and element reflection only), on landmarks placed in and
around shadow roots (script: the session scratchpad, `landmark-probe.mjs`).

## APG pattern link

- Practice: [Landmark Regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/) (read
  2026-12-01; no last-updated date on the page), with its examples under
  [Landmarks](https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/) (copyright 2023).
- It is a practice, not a widget pattern: there is no keyboard interaction. Screen readers move
  between landmarks with their own commands, and landmarks are targets for skip links and browser
  extensions.
- **Principles:**
  - Put all perceivable content inside a landmark.
  - `banner`, `main`, `complementary`, and `contentinfo` should be top level.
  - A role used more than once needs a unique label for each, unless the instances have
    identical content and purpose (pagination above and below results, both "Search results").
    A role used once may not need a label.
  - Label from a visible heading with `aria-labelledby` when the area starts with one, else
    `aria-label`.
  - Don't put the role in the label: "Site", not "Site navigation" (read as "Site navigation
    navigation").
  - A modal dialog needs no landmark around it.

## What exists (measured, and in Minnow)

- **Every landmark role has a native element:**

| Role            | Element     | Conditions                                                           | How many                       | Label                    |
| --------------- | ----------- | -------------------------------------------------------------------- | ------------------------------ | ------------------------ |
| `banner`        | `<header>`  | Only when not inside `article`, `aside`, `main`, `nav`, or `section` | One per page (or per document) | Only if more than one    |
| `complementary` | `<aside>`   | Content that stays meaningful apart from the main content            | Any                            | Unique, if more than one |
| `contentinfo`   | `<footer>`  | As `banner`                                                          | One per page                   | Only if more than one    |
| `form`          | `<form>`    | Only when named; prefer `main` or `search` when one fits             | Any                            | Required, visible        |
| `main`          | `<main>`    |                                                                      | One per page                   | Only if more than one    |
| `navigation`    | `<nav>`     |                                                                      | Any                            | Unique, if more than one |
| `region`        | `<section>` | Only when named                                                      | Any                            | Required                 |
| `search`        | `<search>`  | (`<form role="search">` before it existed)                           | Any                            | Unique, if more than one |

- **Through shadow DOM (measured, Chromium):**
  - A `<header>` in a shadow root whose host sits in `<body>` is a `banner`, and a shadow
    `<footer>` there is `contentinfo`.
  - A `<header>` slotted through a custom element at body level is a `banner`.
  - A shadow `<header>` whose host is inside `<main>` is correctly scoped as a section header,
    not a banner: the scoping follows the flat tree.
  - A shadow `<nav>` named through `ariaLabelledByElements` by a heading slotted into it is
    `navigation "Site sections"` (element reflection set and read back in Firefox and WebKit too).
  - A `<section aria-label>` is a `region`; an unnamed `<section>` is no landmark.
- **`<search>`** is a known element in Chromium, Firefox, and WebKit (measured), so the search
  landmark needs no ARIA.
- **axe-core 4.14 (Minnow's test dependency) already checks the authoring rules:**
  `landmark-one-main`, `landmark-no-duplicate-main`, `-banner`, and `-contentinfo`,
  `landmark-unique` (same role and name), `landmark-*-is-top-level` for the four top-level roles,
  `region` (content outside landmarks), and `bypass` / `skip-link` (a way past repeated content).
- **In Minnow already:**
  - Breadcrumb renders its own `<nav>` landmark, named "Breadcrumb" by its `label`.
  - The `mn-visually-hidden--focusable` utility makes a skip link that shows on focus.
  - Dialog and Alert Dialog are modal, so they need no landmark (APG).

## The gap over the native elements

| Candidate                                               | Does a native element or an existing tool cover it?                                                                                                                    |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The landmark roles                                      | Yes: every role has an element, including `<search>`, in all three engines                                                                                             |
| Landmarks inside components (Breadcrumb)                | Yes: native landmarks in shadow roots map and scope correctly (measured)                                                                                               |
| Naming a landmark from its visible heading              | Partly: `aria-labelledby` needs an `id` on the heading. A wrapper could add the `id` and the reference, but that writes into the author's markup to save one attribute |
| Warnings for duplicate, unnamed, or misplaced landmarks | Yes: axe's landmark rules, which Minnow's tests already run                                                                                                            |
| A skip link                                             | Yes: `mn-visually-hidden--focusable` and an `<a href="#main">`; a documented recipe is missing                                                                         |
| Teaching the rules                                      | No: the docs have no landmarks guide. This is documentation, not a component                                                                                           |

**Recommendation for Stage 2: drop the component** and close the backlog row with:

- a **Landmarks guide** in the docs site's Accessibility section: the table above, the naming
  rules, page and app layouts as plain HTML, how Minnow's own components fit (Breadcrumb's `nav`,
  modal dialogs), and running axe's landmark rules;
- a **skip-link recipe** built on `mn-visually-hidden--focusable`, in the utilities docs (a
  `mn-skip-link` class, if the recipe needs more than the existing utility).

## Roles, states, and properties

See the table under "What exists". A component would add none: every role and name is the native
element's, with `aria-labelledby` or `aria-label` from the author.

## Keyboard

None in APG. Screen readers provide landmark navigation (NVDA `D`, JAWS `R`, the VoiceOver rotor).
A skip link is an ordinary link: Tab to it, Enter to follow.

## Focus rules

- A skip link is the first Tab stop on the page, visible when focused, and moves focus to the
  target (`<main id="main" tabindex="-1">`, so browsers that don't move focus to a non-focusable
  target still do).

## Flagged risks

| Source (section 5 row or "new")                | Difficulty                                                                                                     | Mitigation (Stage 2 decides)                                                                                                                    |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| new: whether to build it (CLAUDE.md section 1) | No component-sized gap found                                                                                   | Decision A: drop it for a guide and a skip-link recipe, or name a gap this research missed                                                      |
| new: Firefox and WebKit trees                  | Landmark mapping and scoping through shadow roots is measured only in Chromium                                 | Stage 9 of Breadcrumb (its `nav`) checks it; a guide would note it until then                                                                   |
| All (IDREFs across shadow boundaries)          | A component's shadow landmark can't use `aria-labelledby` to reach a light-DOM heading by `id`                 | Element reflection (`ariaLabelledByElements`) from the shadow landmark to the slotted heading (measured), as a guide note for component authors |
| new: skip links in Safari                      | Following a same-page link may not move keyboard focus to a non-focusable target in every browser (**verify**) | `tabindex="-1"` on the target; check in Stage 9 or in the recipe's own test                                                                     |

## Semantics placement

Native elements exist for every role, so CLAUDE.md 3.3's first branch applies, and the author's
own elements are the landmarks. Nothing for a component to place.

## Questions for Stage 2

- A. Drop the component for a guide and a skip-link recipe, or build one (and if so, for which gap).
- B. If dropped: where the guide lives (the Accessibility section) and whether the skip link needs
  its own utility class or only the existing one.
- C. How the backlog, CLAUDE.md section 1 (which names Landmarks as an exception), and section 9
  record the decision.

## Reviewer decisions

Approved as drafted on 2026-12-01: each decision below is the recommended option (bold).

- **A. Drop the component.** **No `<minnow-landmark>` or similar element.** Every landmark role
  has a native element (including `<search>`), they map and scope correctly through shadow DOM
  (measured), and axe's landmark rules already catch the authoring mistakes. The one partial gap,
  naming a landmark from its heading, would mean writing an `id` into the author's markup to save
  one attribute.
  - Alternative: a thin wrapper that names a landmark from its first heading (`<minnow-region>`
    adding `aria-labelledby`), with the approval Table's and Link's writes needed.
- **B. What replaces it.**
  - **A Landmarks guide, `site/src/content/docs/accessibility/landmarks.mdx`, in the
    Accessibility sidebar after Keyboard and Screen readers.** Contents:
    - the role-to-element table (with the conditions, counts, and labels);
    - the naming rules, with right and wrong labels ("Site", not "Site navigation");
    - a page layout and an app layout as plain HTML (banner with the site nav and search, main,
      complementary, contentinfo; two navigations with distinct names);
    - skip links (below);
    - how Minnow's components fit: Breadcrumb's own `nav` (named "Breadcrumb", or `label`),
      modal dialogs needing no landmark, Card and Feed's `article`s inside `main`;
    - checking: the axe rules by name, and the screen reader landmark commands (NVDA `D`, JAWS `R`,
      the VoiceOver rotor).
    - The layouts are code blocks, not live examples: a live `<header>` or `<main>` inside the docs
      page would add landmarks to the page itself, which axe would rightly flag.
  - **Skip links: no new class.** The guide shows `mn-visually-hidden--focusable` (already in the
    utilities docs) with a target of `<main id="main" tabindex="-1">`, so focus moves to the main
    content in every browser. The utilities docs gain the same `tabindex="-1"` note.
- **C. Recording the decision.**
  - **This spec stays as the record** (status: dropped), in `src/components/landmarks/` as Link's
    and Table's specs are. The folder holds no code, so nothing is built or exported.
  - **`docs/backlog.md`:** the row becomes "Dropped 2026-12-01 (landmarks.spec.md); a guide
    instead".
  - **The docs site:** Landmarks leaves the planned list. With nothing planned, the home page's
    "N more planned" card and the "Planned" page and sidebar link are hidden (the card shows only
    when the list has entries; the page is generated only then), and the home page says
    "Thirty-two built, grouped by what they do."
  - **CLAUDE.md** (as a diff for approval in Stage 10, as usual): section 1's exceptions line notes
    that Landmarks was dropped at Stage 1 for a guide; section 9's row 17 says the same.
- **D. Stages for a guide.** **Stages 3–8 collapse into one docs change** (there is no element to
  scaffold, test, or style): write the guide, update the site and backlog, build the docs, and check
  the page in the browser with axe. Stage 9 has no screen reader matrix of its own; the guide's
  claims about shadow-DOM landmarks in Firefox and WebKit are checked in Breadcrumb's Stage 9
  pass. Stage 10 is the CLAUDE.md diff.

### API

None: no element, attributes, events, slots, parts, or tokens.

## Docs change results (decision D, 2026-12-01)

- **The guide:** `site/src/content/docs/accessibility/landmarks.mdx`, fourth in the Accessibility
  sidebar. It has:
  - the role-to-element table (conditions, how many, whether to name);
  - the naming rules, with right and wrong examples;
  - a page layout (skip link, banner with the site nav and `<search>`, main with a Breadcrumb,
    complementary, contentinfo with its own nav) and an app layout (Tree view in a named nav,
    Treegrid in main), as code blocks;
  - skip links with `mn-visually-hidden--focusable` and `<main id="main" tabindex="-1">`;
  - how Minnow's components fit (Breadcrumb's `nav`, modal dialogs, Card and Feed, shadow
    landmarks and `ariaLabelledByElements` for component authors);
  - checking with axe's rules by name and the screen reader landmark commands.
- **Utilities docs:** the skip-link example now notes the target's `tabindex="-1"` and links to the
  guide. No new class.
- **The site with nothing planned:**
  - Landmarks left the planned list, which is now empty.
  - The "Planned" sidebar entry, the `planned.mdx` page, and the home page's "N more planned" card
    appear only while the list has entries (`site/astro.config.mjs`,
    `site/scripts/sync-content.mjs`, `ComponentIndex.astro`), so they'll come back if something
    is planned later. The sync log names the planned list only when it writes it.
  - The home page says "Thirty-two built, grouped by what they do."
- **Also fixed:** the design-system guide still called Tabs, Dialog, Menu Button, and Combobox
  "planned"; it now points to the built components.
- **Checked:**
  - `npm run docs:build` builds 44 pages (the guide added, the Planned page gone), with only the
    existing warnings. ESLint and Prettier are clean for the changed files (`.astro` files aren't
    formatted by the repo's Prettier).
  - After restarting the docs server, the guide renders with its table and four code blocks, is
    linked in the sidebar, and axe (run in the page: WCAG 2 A and AA plus best practices) reports
    no violations. The home page has no planned card and says "Thirty-two built". This load's
    requests all returned 200.
- **Stage 9:** no screen reader matrix of its own (decision D). The guide's statement about
  shadow-DOM landmarks in Firefox and Safari is checked in Breadcrumb's Stage 9 pass.
- **Stage 10:** the CLAUDE.md diff (sections 1 and 9), drafted for approval:
  `landmarks-claude.diff` in the session scratchpad; applied 2026-12-01.
