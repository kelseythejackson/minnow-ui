# `minnow-disclosure` specification

**Status:** Stages 3–8 done 2026-11-12. Stage 9 script written; manual results pending (human
tester). Stage 10: checklist run, reviewer approval pending
**Approval:** Kelsey Jackson, 2026-11-12: decisions A–K approved as proposed, one at a time. The
open contract rules (E–I) now bind every open-state component. See "Reviewer decisions".

## APG pattern link

- Pattern: [Disclosure (Show/Hide) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)
  (fetched 2026-11-12)
- Examples read (page, live markup, script, and CSS of each, fetched 2026-11-12):
  - [Image Description](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-image-description/):
    `button type="button" aria-expanded aria-controls` followed by the controlled `div`;
    `disclosure-button.js` toggles `aria-expanded` and sets the content's `display`. The arrow
    is drawn with `currentcolor` and `forced-color-adjust: auto` for high contrast.
  - [FAQ](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-faq/): the
    same button and content pair per question, inside `ul` / `li`. A heading introduces the set.
  - [Card](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-card/): an
    `article` holds a rich summary (heading, links) and a short "Details" button named with
    `aria-labelledby` (heading + "Details"). The whole card is clickable by script, which focuses
    the button; clicks that select text or land on a link, control, or label do not toggle.
    Animation is suppressed for reduced motion and forced colors. Explains why rich content must
    not go inside the button: a cumbersome name, and `<button>` allows phrasing content only.
  - [Navigation Menu](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)
    and [with Top-Level Links](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation-hybrid/):
    disclosure buttons in a `nav` list. They add Escape (close the open dropdown and focus its
    button), closing when focus leaves the navigation, and optional arrow / Home / End keys
    between buttons and links. These belong to the navigation composite (Escape is needed there
    for WCAG 1.4.13), not to a single disclosure; see Deviations.
  - ARIA-AT candidate reports (unapproved, "lack consensus"; fetched 2026-11-12), must-have
    behaviours passed. FAQ: JAWS 2025.2 + Chrome 100%, NVDA 2025.2 + Chrome 96%, VoiceOver
    macOS 15.6 + Safari 87%. Navigation: JAWS + Chrome 98%, NVDA 2023.3 + Chrome 98%, VoiceOver
    macOS 13.7–14.7 + Safari 85–89%. All for `button[aria-expanded]`; none for
    `details` / `summary`, and none for NVDA + Firefox.
  - All examples say they are not production code.
- Product requirements: none provided. Beyond the pattern, this component establishes the
  **open contract** that docs/backlog.md assigns to it (used by Accordion, Dialog, Tooltip,
  Select, Menu Button, and Combobox) and is what Accordion composes.
- Native element: `<details>` with `<summary>`. HTML Standard
  [4.11.1 `details`](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element),
  [4.11.2 `summary`](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-summary-element),
  [6.9.2 find-in-page](https://html.spec.whatwg.org/multipage/interaction.html#interaction-with-details-and-hidden=until-found),
  [15.5.5 rendering](https://html.spec.whatwg.org/multipage/rendering.html#the-details-and-summary-elements);
  [HTML-AAM](https://w3c.github.io/html-aam/) 3.5.31, 3.5.124, 3.6.101 (all fetched
  2026-11-12).
- What the native element already does:
  - Semantics: `details` maps to role `group`. `summary` (the first `summary` child) has **no
    ARIA role**; each platform maps it directly: MSAA push button with expanded / collapsed
    states, UIA Button with the ExpandCollapse pattern, ATK toggle button, and macOS
    `AXDisclosureTriangle` ("disclosure triangle"). `open` sets the expanded state on the
    summary. Any other `summary` is generic.
  - Keyboard and activation: the summary is focusable and its activation behaviour toggles the
    parent's `open` attribute; there is no script. The content model of `summary` is phrasing
    content, optionally with heading content.
  - `open` attribute: reflects the state; the user agent sets or removes it when the user
    toggles.
  - `toggle` event: a `ToggleEvent` (`oldState`, `newState`) fired from a **queued task**
    after any change to `open`, including changes by script; several changes in a row coalesce
    into one event; not cancelable.
  - `name` attribute: details with the same non-empty `name` **in the same tree** form an
    exclusive group (an exclusive accordion): opening one closes the others. The spec warns
    authors to consider whether exclusivity helps users.
  - Find-in-page: closed details let find-in-page search their content, and the browser opens
    the details to reveal a match ("ancestor revealing algorithm"), without author script.
  - Rendering: an internal shadow tree with a summary slot and a content slot; the content
    slot is `content-visibility: hidden` when closed and matches `::details-content`.
- Platform support (MDN browser-compat-data 8.1.9, 2026-11-12): `details` / `summary` everywhere;
  `name` Chrome 120, Firefox 130, Safari 17.2; `::details-content` Chrome 131, Firefox 143,
  Safari 18.4; `ToggleEvent` Chrome 114, Firefox 120, Safari 17; `hidden="until-found"` Chrome
  102, Firefox 148, Safari 26.2 **partial** (does not scroll to the match, webkit.org/b/304174);
  `beforematch` Chrome 102, Firefox 139, Safari 26.2; `interpolate-size` (animating to
  `height: auto`) Chrome only. All except `interpolate-size` are in the last two versions of
  every target (Chrome/Edge 156–157, Firefox 159–160, Safari 27.1–27.2).
- Where browsers and screen readers diverge:
  - The summary's role differs by platform, so screen readers announce it differently:
    VoiceOver says "disclosure triangle"; Windows screen readers get a button with expanded /
    collapsed. The APG pattern specifies role `button`.
  - The disclosure marker is a `list-item` marker (`list-style: disclosure-closed`), styled with
    `::marker`; older WebKit used `::-webkit-details-marker`. **Verify** current styling parity
    in Stage 6 if decision B picks `details`.
  - A heading inside `summary` is allowed by HTML, but it puts a heading inside a button-like
    control, the reverse of the APG Accordion structure (a button inside a heading). How screen
    readers expose it: **verify** in Stage 9 if decision B picks `details`.
  - Find-in-page and `hidden="until-found"` across a shadow boundary (content slotted into a
    shadow container): **verify** in Stage 5 for whichever approach decision B picks.

### Should Minnow build this? (CLAUDE.md section 1 non-goals)

The non-goal is "re-implementing a native element that already behaves consistently and needs
no extra features". `<details>` is robust and needs no script, but it does not behave
consistently for assistive technology (no ARIA role; "disclosure triangle" on macOS versus a
button elsewhere, while the APG specifies a button), and it lacks three things Minnow needs:

1. **The open contract.** Six later components need the same `open` property, events, and
   rules. Native `toggle` is asynchronous, fires for script changes, and is not cancelable, so
   it cannot be that contract under CLAUDE.md section 6 (events on user action only).
2. **Accordion's structure.** The APG Accordion puts the button inside a heading. `summary`
   cannot sit inside a heading; a heading inside `summary` inverts the structure.
3. **Minnow's styling contract**: tokens, parts, forced-colors marker, focus ring, target size,
   like the other components.

Decision A (approved): build it. The docs page will say plainly that a native `<details>`
is a good choice when none of the above matters.

## Deviations

| Deviation                                                                                                                      | Reason                                                                                                                                                                                                                                            | Source / evidence                                               |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| No Escape key and no arrow-key navigation between disclosures.                                                                 | Those are in the two navigation-menu examples only, for the navigation composite (several disclosures in a `nav`, with WCAG 1.4.13 needs). The pattern's keyboard section has Enter and Space only. A navigation component would add them on top. | Pattern Keyboard Interaction; navigation examples.              |
| `aria-controls` is always set (the pattern makes it optional).                                                                 | The controlled container is in the same shadow tree as the button (decision C), so the reference is cheap and always valid; all five examples set it.                                                                                             | Pattern: "Optionally ... aria-controls"; every example sets it. |
| Closed content uses `hidden="until-found"` so find-in-page can reveal it (decision D), not `display: none` as in the examples. | Keeps the find-in-page behaviour a native `<details>` has. Safari's support is partial (no scroll to the match).                                                                                                                                  | HTML 6.9.2; MDN browser-compat-data 8.1.9.                      |
| The card example's "click anywhere on the card" is not built in.                                                               | It needs author-specific rules (which clicks to ignore). Authors can call `toggle()` (decision H) from their own click handler; documented.                                                                                                       | Card example.                                                   |

## Roles, states, and properties

Decision B (approved): a native `<button>` in the shadow root.

| Item               | Value(s)                             | Set on                                                   | Driven by (property / condition)                                                        | APG requirement                                                     |
| ------------------ | ------------------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Role               | `button`                             | Shadow `<button part="button" type="button">` (implicit) | Always                                                                                  | The element that shows and hides the content has role `button`      |
| Accessible name    | Text                                 | Shadow `<button>`                                        | `summary` slot content inside the button; `label` → `aria-label` on the button when set | Button name (the pattern does not specify further)                  |
| Expanded           | `aria-expanded` `"true"` / `"false"` | Shadow `<button>`                                        | `open` property                                                                         | `true` when the content is visible, `false` when hidden             |
| Controls           | `aria-controls="content"`            | Shadow `<button>`                                        | Always; the target is the shadow content container (decision C)                         | Optional: refers to the element containing all shown/hidden content |
| Content visibility | `hidden="until-found"` when closed   | Shadow `<div part="content" id="content">`               | `open` property (decision D)                                                            | The content is hidden when collapsed                                |
| Marker             | `aria-hidden="true"`                 | Shadow `<span part="icon">` inside the button            | Always                                                                                  | Examples: the arrow is decorative                                   |
| Host semantics     | none (generic)                       | Host                                                     | Never: no `role` or `aria-*` on the host (CLAUDE.md 3.3)                                | n/a                                                                 |

The content container has no role (the pattern gives it none). Accordion may add `region`
(decision J).

## Keyboard

| Key   | Action                                                                      | Provided natively? | Test                                                                    |
| ----- | --------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------- |
| Tab   | Moves focus to the button; then into the content when open                  | Yes                | Tab order compared with a native `<button>` in the same engine (Safari) |
| Enter | Activates the button: toggles `open`; fires `minnow-open` or `minnow-close` | Activation: yes    | Real Enter press: closed → open → closed; events fire once each         |
| Space | Same as Enter                                                               | Activation: yes    | Real Space press, same; the page does not scroll                        |

No other keys (Deviations).

## Focus rules

- Focusable element: the shadow `<button>`. The host uses `delegatesFocus: true` and has no
  `tabindex`.
- On activation: focus stays on the button.
- Content: focusable content inside is reachable by Tab only while open (closed content is not
  rendered).
- **Closing with focus inside the content** (open contract rule 5): if focus is inside the
  content when the disclosure closes (for example Accordion closes it, or code sets
  `open = false`), focus moves to the button, the documented target (CLAUDE.md 3.5).
- Find-in-page: revealing a match opens the disclosure; focus is not moved (the browser
  scrolls to the match).
- Indicator: `:focus-visible` outline on `[part='button']`, at least 3:1 against the surface.
- WebKit: buttons are left out of Safari's default Tab order and not focused on click; the
  button behaves exactly like a native `<button>` there (CLAUDE.md section 5, "Button,
  button-based widgets").

## Flagged risks

| Source (section 5 row or "new")                                  | Difficulty                                                                                                                                                                   | Mitigation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Status                                         |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| All                                                              | IDREFs cannot cross shadow boundaries                                                                                                                                        | Button and content container are in the same shadow root, so `aria-controls` is a plain ID (decision C). The name comes from the `summary` slot inside the button, or `label`. An author's `aria-label` / `aria-labelledby` on the host is not forwarded                                                                                                                                                                                                                                                     | Designed                                       |
| All (testing)                                                    | The accessibility tree cannot be checked automatically                                                                                                                       | DOM-level tests and axe (the button is native, so axe sees its role and state); Chromium tree via CDP; Firefox and WebKit in Stage 9                                                                                                                                                                                                                                                                                                                                                                         | Known                                          |
| Tabs, Accordion                                                  | `aria-controls` / `aria-labelledby` between header and panel. The row says the Accordion header `<button>` references a **light-DOM panel** by element reflection            | Decision C: the content is slotted into a **shadow** container next to the button, so the reference stays in one tree and needs no reflection. If approved, the section 5 row's Accordion sentence is updated at Stage 10 (diff first)                                                                                                                                                                                                                                                                       | Decided (C); section 5 row updated 2026-11-12  |
| Button, button-based widgets                                     | WebKit leaves buttons out of the Tab order and does not focus them on click or label                                                                                         | Match native `<button>`; tests compare with a native button                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Designed                                       |
| New                                                              | Native `toggle` (if decision B picks `details`) is asynchronous and fires for script changes, so the open contract cannot reuse it                                           | Minnow dispatches its own events (open contract rule 2)                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Designed                                       |
| New                                                              | Find-in-page and `hidden="until-found"` through a shadow boundary; Safari's support is partial (does not scroll to the match)                                                | Decision D. Measured in Stage 5 (2026-11-12) with `window.find()`, the only scriptable find: Firefox reveals native `<details>`, `hidden="until-found"`, and `minnow-disclosure` (its `beforematch` fires on the shadow content container and opens it with the open-contract events). Chromium and WebKit reveal none of them through `window.find()`, native included, so real find-in-page (Ctrl+F / Cmd+F) there is a Stage 9 manual check. A test asserts parity with native `<details>` in each engine | Firefox verified; Chromium and WebKit: Stage 9 |
| New                                                              | Closing with focus inside the content would drop focus to `<body>`                                                                                                           | Open contract rule 5: move focus to the button                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Designed                                       |
| New                                                              | The open contract is used by six components, so a rule that fits Disclosure but not a modal dialog, a hover tooltip, or a select listbox would force a breaking change later | Each rule below says how it applies to all three, and flags misfits                                                                                                                                                                                                                                                                                                                                                                                                                                          | Decided (E–I)                                  |
| Checkbox, Switch, Select, Combobox, Dialog, Tooltip, Menu Button | n/a                                                                                                                                                                          | Not this pattern; Dialog, Tooltip, Select, and Menu Button follow the open contract                                                                                                                                                                                                                                                                                                                                                                                                                          | n/a                                            |

The Disclosure, open-state, and docs-tooling rows were added to CLAUDE.md section 5 and the open
contract to section 6 on 2026-11-12 (Stage 10, diffs approved by Kelsey Jackson).

## Semantics placement decision

- Branch: **A, a native `<button>` in the shadow root, with `aria-expanded` and
  `aria-controls`** (decision B, approved). A native element provides the button role, focus,
  and Enter / Space; ARIA adds only the state HTML cannot express on a button (CLAUDE.md 3.2).

  | Criterion                       | Native `<button aria-expanded>` (default)                                  | Wrap a native `<details>` / `<summary>` in the shadow root                                              |
  | ------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
  | Role announced                  | `button` + expanded, as the APG specifies, on every platform               | No ARIA role: button on Windows, toggle button on Linux, "disclosure triangle" on macOS                 |
  | Screen reader data              | ARIA-AT: 87–100% must-have (FAQ example)                                   | None                                                                                                    |
  | Script                          | Minnow toggles `open` on click                                             | Native toggle; Minnow syncs `open` from the `toggle` event (asynchronous) and dispatches its own events |
  | Find-in-page                    | `hidden="until-found"` + `beforematch` (decision D); Safari partial        | Native, but whether it reaches content slotted through a shadow `details`: verify                       |
  | Accordion (button in a heading) | A heading wrapper around the shadow button is straightforward (decision J) | Not possible: `summary` cannot be inside a heading                                                      |
  | Exclusive groups                | Coordinated by Accordion                                                   | Native `name`, but only within one tree: details in different shadow roots cannot share a group         |
  | Styling                         | Minnow's button styling, `icon` part                                       | `::marker` / `list-style` marker; `::details-content`                                                   |
  | Forced colors                   | Native button gets system colors; the icon uses `currentColor`             | Native; marker colors follow text                                                                       |

- Accessible name: `label` property → `aria-label` on the button (replaces the content name);
  else the `summary` slot content inside the button. Rich content belongs in the default slot,
  not the summary (the card example's warning).
- Cross-tree relationships: none. `aria-controls` is a same-tree ID (decision C).

## Open contract (rules for every component with an `open` state)

Established here for Accordion, Dialog, Tooltip, Select, Menu Button, and Combobox. All six rules
were approved 2026-11-12 as written (decisions E–I); later components follow them, and the
misfits below are documented in those components' specs. Each rule
lists how it applies to a modal dialog, a hover tooltip, and a select listbox. **Misfit**
marks a rule that does not fit one of them as stated.

1. **`open` property and attribute** (decision E). `open: boolean`, attribute `open`,
   default `false`, **reflects** (native `details`, `dialog`, and popovers reflect it, and
   `:host([open])` styles state). Setting it in code opens or closes without events (rule 3).
   - Dialog: `open = true` must equal `showModal()` (modal), not the native `open` attribute,
     which shows a non-modal dialog without a top layer. The component maps it.
   - Tooltip: fits.
   - Select: fits (select.spec.md already uses it).
2. **`minnow-open` and `minnow-close` events** (decision F). `CustomEvent`, bubbles,
   composed, not cancelable, `detail: { open: boolean }` (state in detail, CLAUDE.md 6).
   Fired **after** the state has been applied and rendered (the content is visible and
   `aria-expanded` is updated), so listeners can measure or focus the content. Synchronous with
   the user action that caused it (not queued like native `toggle`).
   - Dialog: fired after `showModal()` and initial focus; `minnow-close` after `close()` and
     focus restoration. Fits.
   - Tooltip: fired after it is shown; hover with a delay counts as the user action. Fits.
   - Select: fits (listbox shown, active option set).
3. **User action only** (decision F). The events fire for user actions (pointer, keyboard,
   find-in-page reveal, light dismiss, Escape) and **never** for `open` set in code or the
   methods in rule 6 (CLAUDE.md 6). Native `toggle` fires for both; Minnow does not re-emit it.
   - Dialog: Escape and a close button are user actions; `hide()` after a save is not.
     **Misfit to watch**: code that wants "closed for any reason" must track its own calls.
     Whether Dialog also passes the native `dialog` `close` event through is for Dialog's
     Stage 1 (not checked here).
   - Tooltip: fits. Select: fits.
4. **Cancelable `minnow-before-open` / `minnow-before-close`** (decision G). `CustomEvent`,
   bubbles, composed, **cancelable**, `detail: { open: boolean }` (the state about to be
   applied), fired synchronously **before** the state changes, for user actions only;
   `preventDefault()` keeps the current state and skips `minnow-open` / `minnow-close`.
   - Dialog: "unsaved changes" confirmation. **Misfit**: a close request from Escape or the
     platform's back gesture is a native `cancel` event, and browsers may make it
     non-cancelable: the close watcher's `cancel` is cancelable only when `canPreventClose`, which
     depends on the page's history-action activation (HTML 6.10, read 2026-11-12), so
     `minnow-before-close` cannot always be honoured for Escape. Dialog must document this.
   - Tooltip: fits (rarely used). Select: fits.
5. **Focus on close.** If focus is inside the content when it closes, move it to the
   documented target: the disclosure's button; the invoker for overlays (CLAUDE.md 3.5).
   - Dialog: restore to the invoker. Tooltip: focus is never inside. Select: focus stays on the
     combobox. Fits.
6. **Methods `show()`, `hide()`, `toggle(force?: boolean): boolean`** (decision H). Equal to
   setting `open` (no events, rule 3); `toggle` returns the new state, like
   `togglePopover()`.
   - Dialog: `show()` opens **modally**. **Misfit with native names**: native `dialog.show()`
     is non-modal and `showModal()` is modal; Minnow's Dialog would make `show()` modal and
     not offer a non-modal mode, so the docs must say so.
   - Tooltip, Select: fit.

## Accordion readiness (decision J)

What Accordion (backlog 7) needs from Disclosure, and whether the API allows it without a
breaking change:

| Need                                                                          | Plan                                                                                                                                                                                           | Breaking later?                     |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Header button inside a heading, with a level                                  | Add an optional `heading-level` property (1–6, default none) when Accordion is built; Disclosure renders `<div part="heading" role="heading" aria-level>` around the button in the shadow root | No (new optional property and part) |
| Coordinate siblings (one open at a time)                                      | Accordion listens for `minnow-before-open` / `minnow-open` from its children and sets `open = false` on the others (no events, rule 3)                                                         | No                                  |
| Style the header button                                                       | `button` part, public now                                                                                                                                                                      | No                                  |
| Panel `region` labelled by the header                                         | Optional in the APG. A `region` role on the shadow content container with `aria-labelledby` to the button, both in one tree; added by Accordion if needed                                      | No                                  |
| Header that cannot collapse its open panel (`aria-disabled`, still focusable) | A package-internal hook on Disclosure, not a public `disabled` (decision K)                                                                                                                    | No                                  |

## Accordion additions (2026-11-29, accordion.spec.md)

Built as decision J planned, all additive:

- **`headingLevel`** (`heading-level`, 1–6, unset by default): wraps the button in a native
  `<hN part="heading">`. A native heading measured the same as `role="heading"` in Chromium, so
  CLAUDE.md 3.2 picks the native tag. An invalid level renders no heading.
- **`region`** (reflects): while open, the content container is a native `<section>` named by
  `aria-labelledby="button"`, a region landmark. Closed, it stays an unnamed `div`, because
  Chromium exposes a named `hidden="until-found"` container as an empty region. The button now
  has `id="button"`.
- **The `heading` part** and the **`--minnow-disclosure-button-inline-size`** token (default
  `auto`; an accordion sets `100%`).
- **`dispatchOpenEvent`** in `src/internal/open-contract.ts` is now exported, package-internal,
  for Accordion's exclusive close.
- Decision K's `aria-disabled` hook is not built: Accordion has no "always one open" mode yet
  (accordion.spec.md decision E).
- Tests are in `accordion.test.ts`: headings, levels, regions, and a standalone disclosure.
  Disclosure's own 50 tests pass unchanged.
- **`iconPlacement`** (`icon-placement`, `end` | `start`, unset by default, reflects; added
  2026-12-02, accordion.spec.md "Amendment: icon placement"): unset or `start` draws the icon
  before the summary, as before; `end` moves it after the summary with CSS `order`. An accordion
  sets `end` on its items unless told otherwise.

## API

### Properties and attributes

| Property | Attribute | Type                  | Default     | Reflects | Native equivalent           | Description                                                  |
| -------- | --------- | --------------------- | ----------- | -------- | --------------------------- | ------------------------------------------------------------ |
| `open`   | `open`    | `boolean`             | `false`     | Yes      | `details.open`              | Whether the content is shown. Open contract rule 1           |
| `label`  | `label`   | `string \| undefined` | `undefined` | No       | none (maps to `aria-label`) | Accessible name of the button when the summary is not enough |

Methods (decision H): `show()`, `hide()`, `toggle(force?)`.

Not included: `disabled` (decision K), `name` grouping (Accordion coordinates; decision J),
`heading-level` (added with Accordion), animation.

### Events

| Event                                        | Detail type         | Cancelable | Fired when                                                                             |
| -------------------------------------------- | ------------------- | ---------- | -------------------------------------------------------------------------------------- |
| `minnow-before-open` / `minnow-before-close` | `{ open: boolean }` | Yes        | Decision G. Before a user action opens / closes it; cancelling keeps the current state |
| `minnow-open` / `minnow-close`               | `{ open: boolean }` | No         | Decision F. After a user action opened / closed it and the change has rendered         |
| `click`, `focus`, `blur`, `keydown` (native) | n/a                 | n/a        | Pass through from the shadow button; not re-emitted                                    |

No events for `open` set in code or for the methods (rule 3).

### Slots

| Slot            | Purpose                      | Notes                                                                                                   |
| --------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| `summary`       | The button's label           | Inside the shadow `<button>`: phrasing content only (no headings, links, or controls). Names the button |
| (default)       | The content shown and hidden | Inside the shadow content container. Any content                                                        |
| `start` / `end` | Not provided                 | The `icon` part is the marker; can be added later without a breaking change                             |

### Parts

| Part      | Element                                        | Description                                                                   |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `base`    | `<div>`                                        | Root; wraps the button and the content                                        |
| `button`  | `<button type="button">`                       | The disclosure button; carries the focus outline                              |
| `icon`    | `<span aria-hidden="true">` with an inline SVG | The marker: points to inline-end when closed, down when open (mirrors in RTL) |
| `summary` | `<span>` wrapping the `summary` slot           | Button label container                                                        |
| `content` | `<div id="content">` wrapping the default slot | The controlled container                                                      |

### Tokens

| Component token                         | Semantic fallback              | Used for                                               |
| --------------------------------------- | ------------------------------ | ------------------------------------------------------ |
| `--minnow-disclosure-fg`                | `--minnow-color-text`          | Button text and icon                                   |
| `--minnow-disclosure-bg`                | none (`transparent`)           | Button background                                      |
| `--minnow-disclosure-bg-hover`          | `--minnow-color-surface-hover` | Button background on hover                             |
| `--minnow-disclosure-radius`            | `--minnow-radius-button`       | Button corners                                         |
| `--minnow-disclosure-font-weight`       | `--minnow-font-weight-strong`  | Summary weight                                         |
| `--minnow-disclosure-padding-block`     | `--minnow-space-2`             | Button block padding                                   |
| `--minnow-disclosure-padding-inline`    | `--minnow-space-2`             | Button inline padding                                  |
| `--minnow-disclosure-gap`               | `--minnow-space-2`             | Space between icon and summary                         |
| `--minnow-disclosure-icon-size`         | `--minnow-control-size`        | Icon size                                              |
| `--minnow-disclosure-content-padding`   | `--minnow-space-2`             | Content padding (block and inline)                     |
| `--minnow-disclosure-min-size`          | `--minnow-target-size-min`     | Minimum block size of the button (24×24 CSS px target) |
| `--minnow-disclosure-focus-ring-color`  | `--minnow-focus-ring-color`    | Focus outline colour                                   |
| `--minnow-disclosure-focus-ring-width`  | `--minnow-focus-ring-width`    | Focus outline width                                    |
| `--minnow-disclosure-focus-ring-offset` | `--minnow-focus-ring-offset`   | Focus outline offset                                   |

No new semantic tokens. State styling: `:host([open])`. Forced colors: the native button
gets `ButtonText` / `ButtonFace`; the icon uses `currentColor` with `forced-color-adjust: auto`
(APG example note). The open state is shown by the icon's direction, not by colour. RTL: logical
properties; the closed icon points to inline-end (left in RTL). Motion: only the button's hover
background eases (0s under `prefers-reduced-motion: reduce`); opening and closing are not
animated, and any animation added later is removed under reduced motion and forced colors (card
example).

### Form behavior

- Form-associated: **no**. A disclosure has no value and no submit behaviour (CLAUDE.md 6).
  Controls inside the content belong to the page's form as usual (slotted light DOM).

## Reviewer decisions

Recorded 2026-11-12, one decision at a time: Kelsey Jackson approved the proposed default (in
bold) for every decision, A–K. Follow-ups outside this spec, each shown as a diff before
editing: the CLAUDE.md section 5 "Tabs, Accordion" row (decision C) and rows for the "New"
flagged risks (Stage 10); docs/backlog.md (open contract established); later specs (Dialog,
Tooltip, Select, Menu Button, Combobox) cite the open contract and document their misfits.

- **A. Build it at all.** _Approved: default._ **Build it**, for the open contract, Accordion's structure, and
  Minnow's styling contract (see "Should Minnow build this?"); the docs recommend native
  `<details>` when none of those matter. Alternative: do not build Disclosure; establish the open
  contract in Dialog or Tooltip, and let Accordion wrap native `<details>`.
- **B. Placement.** _Approved: default._ **A native `<button aria-expanded>` in the shadow root** (APG role on every
  platform, ARIA-AT data, room for Accordion's heading). Alternative: wrap a native
  `<details>` / `<summary>` in the shadow root (no script for toggling, native find-in-page, but
  no ARIA role, "disclosure triangle" on macOS, and no heading-wrapped button for Accordion).
- **C. Where the content lives.** _Approved: default._ **Slotted into a shadow content container next to the button;
  `aria-controls` is a same-tree ID.** This changes the section 5 "Tabs, Accordion" row's
  description (light-DOM panel by element reflection); the row is updated at Stage 10 (diff
  first). Alternative: the author's light-DOM content element is the controlled element,
  referenced with `ariaControlsElements` as section 5 describes.
- **D. Find-in-page.** _Approved: default._ **Closed content uses `hidden="until-found"`; `beforematch` opens the
  disclosure and counts as a user action (events fire).** Alternative: plain `hidden`
  (find-in-page cannot see closed content).
- **E. Contract rule 1: `open` reflects.** _Approved: default._ **Yes**, as native `details` / `dialog` / popovers.
  Alternative: property only, with `:state(open)` for styling.
- **F. Contract rules 2–3: `minnow-open` / `minnow-close`.** _Approved: default._ **`detail: { open }`, fired after
  rendering, user action only.** Alternative: fire for every change, including code, like
  native `toggle` (conflicts with CLAUDE.md 6, which would need an exception).
- **G. Contract rule 4: cancelable before-events.** _Approved: default._ **Define and implement
  `minnow-before-open` / `minnow-before-close` now**, so Accordion and Dialog inherit a tested
  contract (with Dialog's Escape misfit documented). Alternative: define the names now, and
  implement them first in Dialog.
- **H. Contract rule 6: methods.** _Approved: default._ **`show()`, `hide()`, `toggle(force?)` on every
  open-contract component**, equal to setting `open` (no events). Alternative: `open` property
  only; components add methods when needed.
- **I. Contract rule 5: focus on close.** _Approved: default._ **Move focus to the documented target when focus is
  inside the content as it closes** (the button for Disclosure). Alternative: leave focus where
  the browser puts it and document that authors move it.
- **J. Accordion readiness.** _Approved: default._ **Ship the `button` part now; add `heading-level`, the heading
  part, and an optional `region` role when Accordion is built** (all additive). Alternative:
  add `heading-level` now.
- **K. Disabled.** _Approved: default._ **No public `disabled`** (the pattern and native `details` have none);
  Accordion gets a package-internal hook for its `aria-disabled` header. Alternative: a public
  `disabled` that disables the native button (removes it from the Tab order, unlike Accordion's
  focusable `aria-disabled` header).

## Amendment: opening and closing animation (approved 2026-12-01)

**Approval:** Kelsey Jackson, 2026-12-01, "Approve as drafted" (M1–M7 as proposed).

Requested by Kelsey Jackson on 2026-12-01 ("make the disclosure component animate too"), after
the docs site's "Code" bars were animated in `site.css`. The approved API listed animation as
"Not included", so this amends it. APG's Card example animates, and turns the animation off
under reduced motion and forced colors. That is the rule this spec already set for any
animation added later ("API", Tokens).

| #   | Question         | Proposed                                                                                                                                                                                                                                                                                                                                                                                              | Alternative                                                                                                                                           |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | On by default?   | **Yes.** Every disclosure and accordion animates. Authors turn it off by setting the duration token to `0s`. There's no attribute: motion is styling, and tokens are the theming route (CLAUDE.md section 4)                                                                                                                                                                                          | Off by default, with an `animated` attribute (a new behavior attribute)                                                                               |
| M2  | What moves       | **The content's height (0 to `auto`) and its opacity.** The icon still switches at once, because its three drawn arrows are separate paths, not one rotated shape                                                                                                                                                                                                                                     | Opacity only; or also rotate the icon, which means redrawing it as one path (the `icon` part looks the same)                                          |
| M3  | Tokens           | **`--minnow-disclosure-motion-duration`**, falling back to `--minnow-motion-duration-medium` (200ms), and **`--minnow-disclosure-motion-easing`**, falling back to `--minnow-motion-easing`. No new semantic tokens. The global duration is 0s under `prefers-reduced-motion: reduce`, and the component also sets 0s there itself                                                                    | One token (duration only)                                                                                                                             |
| M4  | Browsers         | **Progressive.** Height to and from `auto` needs `interpolate-size` (Chromium only, Stage 1 platform notes). Elsewhere the content only fades, if a discrete `content-visibility` transition works there; if not, it opens at once. Stage 7 measures each engine and records what it finds                                                                                                            | Animate height with JavaScript (measure, then set pixels): ruled out, because no component waits for `transitionend` (tokens.css)                     |
| M5  | Events and focus | **Unchanged.** `minnow-open` / `minnow-close` still fire once the change has rendered, which is when the animation starts, not when it ends; the docs say so. Closing with focus inside still moves focus to the button first (`willUpdate`). While it closes, the content stays visible for the animation, but it is already `hidden="until-found"`: out of the accessibility tree and not focusable | Fire the after-events at `transitionend` (breaks the open contract's timing for every component)                                                      |
| M6  | `region` content | **Opening animates (`@starting-style`); closing with `region` is instant.** On close the container is replaced (a `<section>` becomes an unnamed `<div>`, so that an empty region doesn't clutter the landmarks list), and a new element has nothing to animate from. Accordion items use `region` only when set                                                                                      | Always render a `<div part="content">` with the `<section>` inside it. The `content` part would no longer be the section: a breaking change to a part |
| M7  | Forced colors    | **No animation** (`transition: none`), as APG's Card example                                                                                                                                                                                                                                                                                                                                          | Keep it                                                                                                                                               |

Also, if approved:

- Accordion's spec and styles notes ("Opening isn't animated") are updated. Accordion has no
  motion of its own and gets this through Disclosure.
- The docs site's own rule for the "Code" bars in `site.css` is removed, because the component
  then does it.
- Tests (all three engines): the token values, `0s` under emulated reduced motion, no transition
  in forced colors, and the height partway through opening and closing where `interpolate-size`
  exists. The existing open-contract, focus, and find-in-page tests stay as they are.
- Docs: the two tokens, a "Motion" note, and how to turn it off.
- `.changeset` entry (minor: a new feature and new tokens). The Stage 9 reduced-motion rows for
  Disclosure and Accordion change from "never animated" to "instant under reduce; animated
  otherwise".
- CLAUDE.md: probably nothing. The `region` close is a choice, not an engine difficulty. If
  Stage 7 finds an engine defect, a section 5 row is drafted as a diff first.

### Build results (2026-12-01)

- Styles (`disclosure.styles.ts`): the content's opacity, padding, height, and
  `content-visibility` transition over `--_motion` (the duration token, else
  `--minnow-motion-duration-medium`) with `transition-behavior: allow-discrete`. The height part
  sits in `@supports (interpolate-size: allow-keywords)`, with `overflow: clip` and an
  `overflow-clip-margin` of the focus ring's width plus offset, so slotted controls keep their
  rings. Reduced motion sets `--_motion: 0s`; forced colors sets `transition: none`.
- M6 as built: `@starting-style` applies only to a `<section>` with `data-enter`, which the
  template sets when a region opens after the first render. Without it, an accordion with
  `regions` and an item open at load faded in, and axe's contrast check failed on the half-faded
  text (found in Accordion's axe test).
- Measured: Chromium slides the height (0 to `auto`) and fades; Firefox and WebKit fade, and
  their discrete `content-visibility` transition keeps closing content drawn until the end.
  Events, focus, and find-in-page tests pass unchanged.
- Tests (8 new or changed, three engines): the token values and fallbacks, the fade in every
  engine, closing content drawn while already `hidden="until-found"`, the height partway where
  `interpolate-size` exists (skipped in Firefox and WebKit), a region opened by the user animating
  and one open at load not, `minnow-open` before the animation ends, forced colors with no
  transition, and reduced motion.
- Found: in WebKit, once earlier tests in the file have run, the component's reduced-motion rule
  computed 2s although `matchMedia` reported reduce; alone, the same test computes 0s (cause
  unverified). The test reads the rule from the stylesheet in every engine and the computed value
  in Chromium and Firefox; Safari's reduced motion is a Stage 9 check (row updated).
- A transition needs a computed starting style: a test that clicks in the same task as inserting
  the element sees no transition. Tests read the content's style first; a user can't click before
  the first style pass.
- The docs site's own "Code" bar animation (`site.css`) was removed; the component animates it.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-12 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. Create `disclosure-example.html` in the repository root from the "Plain HTML setup" page in
   `disclosure.docs.md`, and paste **all** examples from that file into `<main>`, in order.
3. After the last example, also paste this snippet (test page only: Escape inside its content
   closes it from script, so scenario S10 can check where focus goes):

   ```html
   <minnow-disclosure id="focus-test" open>
     <span slot="summary">Session options</span>
     <p><a href="#extend" id="extend">Extend session</a></p>
   </minnow-disclosure>
   <script>
     document.querySelector('#focus-test').addEventListener('keydown', (event) => {
       if (event.key === 'Escape') event.currentTarget.hide();
     });
   </script>
   ```

4. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/disclosure-example.html`.
5. Reload the page before each pairing so every disclosure starts from its default state.

### How to read "Expected"

"Must convey" lists the name, role, and state the screen reader has to communicate. Exact
wording differs ("collapsed" / "expanded", "closed" / "open"), so record what is actually
spoken. A row passes when every item in "Must convey" is announced, and nothing extra or wrong
is: for example the marker graphic, the button read twice, or **any text from closed content**.
Closed content must not be reachable at all: not by the virtual cursor, not by swiping, not by
heading or link lists.

### Scenarios (same for every pairing)

| #   | Element (example)                                       | Must convey                                                                                                                                                                         |
| --- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "Shipping details" (closed)                             | Name "Shipping details"; role button; state collapsed. Reading on with the virtual cursor (or swiping) goes straight to the next disclosure; "Orders ship…" is **not** read.        |
| S2  | S1, activate                                            | The change to expanded is announced. Reading on now reaches "Orders ship within two business days…".                                                                                |
| S3  | S1, activate again                                      | The change to collapsed is announced. Reading on no longer reaches the content.                                                                                                     |
| S4  | "Return policy" (open by default)                       | Name; role button; state expanded; the content is read after it.                                                                                                                    |
| S5  | "Show all", then each FAQ button                        | After "Show all", both FAQ buttons are expanded and their answers are readable. After "Hide all", both are collapsed and their answers are not reachable.                           |
| S6  | "Draft reply": type text, then try to close             | Activating the button with text in the reply leaves it expanded (state does not change); "Send or clear…" appears (read it; it is not a live region).                               |
| S7  | "Order #1042" (rich content), closed                    | Name "Order #1042" (the emphasis does not split it into two items); collapsed. The "Items" heading, the list, the table, and the receipt link are **not** in any list or reachable. |
| S8  | "Order #1042", open                                     | Expanded. The "Items" heading, the two-item list, the "Totals" table, and the link are readable and navigable as usual.                                                             |
| S9  | Arabic disclosure (RTL)                                 | Name "تفاصيل الشحن" (if an Arabic voice is installed); role button; collapsed.                                                                                                      |
| S10 | "Session options": focus "Extend session", press Escape | The disclosure closes; focus lands on the "Session options" button, and the screen reader announces it (name, button, collapsed). Focus is not lost to the page.                    |
| S11 | Buttons / form controls list                            | Every disclosure button appears once with the names above; no button appears for the marker; collapsed disclosures' links and headings are absent.                                  |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode. `B` jumps to the next
button; `Down Arrow` reads on; `Insert` is the NVDA key.

| #   | Steps                                                                                                    | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Press `B` to "Shipping details"; then `Down Arrow` to read on                                            |                     |        |
| S2  | Press `Enter` on the button; then `Down Arrow`                                                           |                     |        |
| S3  | `Up Arrow` back to the button; press `Space`; then `Down Arrow`                                          |                     |        |
| S4  | Press `B` to "Return policy"; `Down Arrow`                                                               |                     |        |
| S5  | `B` to "Show all", `Enter`; `B` through the FAQ buttons, `Down Arrow` after each; repeat with "Hide all" |                     |        |
| S6  | `Tab` into the reply box, type "hi"; `Shift+Tab` to "Draft reply", `Enter`                               |                     |        |
| S7  | `B` to "Order #1042"; press `H` to look for the "Items" heading; `Insert+F7` links list                  |                     |        |
| S8  | `Enter` on "Order #1042"; `H` to "Items"; `L` to the list; `T` to the table; `K` to the link             |                     |        |
| S9  | `B` to the Arabic disclosure                                                                             |                     |        |
| S10 | `Tab` to "Extend session"; press `Escape` (in focus mode); listen                                        |                     |        |
| S11 | `Insert+F7`, choose "Buttons" (or "Form fields")                                                         |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage" for the `Tab` steps (Safari
skips buttons on `Tab` by default; `Option+Tab` also works). `VO` = `Control+Option`.

| #   | Steps                                                                                | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `VO+Right Arrow` to "Shipping details"; keep pressing `VO+Right Arrow`               |                     |        |
| S2  | `VO+Space`; then `VO+Right Arrow`                                                    |                     |        |
| S3  | `VO+Left Arrow` back; `VO+Space`; then `VO+Right Arrow`                              |                     |        |
| S4  | `VO+Right Arrow` to "Return policy" and on into its content                          |                     |        |
| S5  | `VO+Space` on "Show all"; move through the FAQ; repeat with "Hide all"               |                     |        |
| S6  | Type "hi" in the reply box; `VO+Space` on "Draft reply"                              |                     |        |
| S7  | On "Order #1042" (closed): `VO+U`, check the Headings and Links rotors               |                     |        |
| S8  | `VO+Space` on "Order #1042"; `VO+Right Arrow` through the heading, list, table, link |                     |        |
| S9  | `VO+Right Arrow` to the Arabic disclosure                                            |                     |        |
| S10 | `Tab` to "Extend session"; press `Escape`; listen                                    |                     |        |
| S11 | `VO+U`, rotate to "Form Controls" (buttons)                                          |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right / left moves between items;
double-tap activates.

| #   | Steps                                                                               | Actual announcement | Result |
| --- | ----------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe right to "Shipping details"; keep swiping right                               |                     |        |
| S2  | Double-tap; swipe right                                                             |                     |        |
| S3  | Swipe left back to the button; double-tap; swipe right                              |                     |        |
| S4  | Swipe right to "Return policy" and on into its content                              |                     |        |
| S5  | Double-tap "Show all"; swipe through the FAQ; repeat with "Hide all"                |                     |        |
| S6  | Type "hi" in the reply box; double-tap "Draft reply"                                |                     |        |
| S7  | On "Order #1042" (closed): rotor to Headings, then Links; swipe down                |                     |        |
| S8  | Double-tap "Order #1042"; swipe right through its content                           |                     |        |
| S9  | Swipe right to the Arabic disclosure                                                |                     |        |
| S10 | Not applicable on touch (needs Escape); record "n/a" unless a keyboard is connected |                     |        |
| S11 | Rotor to "Buttons"; swipe down through it                                           |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                | How to check                                                                                                                                                                                                                               | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states | Every example renders. Closed: marker points right (left in RTL), no space below the button. Open: marker points down, content below with padding. The state is clear without color (marker direction).                                    |        |      |         |                |              |
| Pointer              | Clicking each button toggles once. "Show all" / "Hide all" change both FAQ items. With text in the reply box, the draft disclosure stays open.                                                                                             |        |      |         |                |              |
| Keyboard             | Focus each button; `Enter` and `Space` toggle; `Space` does not scroll the page.                                                                                                                                                           |        |      |         |                |              |
| Tab order            | `Tab` from the top: links and fields inside closed content are skipped; inside open content they follow the button in DOM order. Compare with a native `<button>` (Safari skips buttons and links unless its Tab setting is on).           |        |      |         |                |              |
| Focus on close       | In "Session options", `Tab` to "Extend session", press `Escape`: focus moves to the "Session options" button (visible focus ring), not to the page.                                                                                        |        |      |         |                |              |
| Focus visible        | Keyboard focus shows a clear outline around each button, including the themed ones. Mouse clicks do not leave an outline.                                                                                                                  |        |      |         |                |              |
| Hover                | On pointer devices the button background tints on hover.                                                                                                                                                                                   |        |      |         |                |              |
| Target size          | Each button is at least 24×24 CSS px (DevTools box model on `part="button"`).                                                                                                                                                              |        |      |         |                |              |
| Find-in-page         | Reload. With "Shipping details" closed, use the browser's find (`Ctrl+F` / `Cmd+F`) for "two business days": the disclosure opens and the match is shown. Record per browser (Safari: support is partial, it may not scroll to the match). |        |      |         |                |              |
| Forced colors        | Windows: Settings, Accessibility, Contrast themes, pick one. Buttons use system button colors; the marker is visible and still points the right way in both states. Safari: record "n/a" if no forced-colors mode.                         |        |      |         |                |              |
| RTL                  | The Arabic example: marker at the right of the text, pointing left when closed and down when open; focus outline intact.                                                                                                                   |        |      |         |                |              |
| 200% zoom / reflow   | Zoom to 200%, and separately narrow the window to 320 CSS px wide: summaries wrap, content reflows, no horizontal scrolling caused by a disclosure.                                                                                        |        |      |         |                |              |
| Reduced motion       | Turn on the OS "reduce motion" setting: opening and closing are instant. With it off, they slide (Chromium) or fade (Firefox, Safari) over 200ms; check Safari with it on, since WebKit under test emulation was inconclusive              |        |      |         |                |              |
| Touch                | On touch devices, tapping a button toggles once, and no hover tint is left behind.                                                                                                                                                         |        |      |         |                |              |

Defects and workarounds: <list, or "none">
