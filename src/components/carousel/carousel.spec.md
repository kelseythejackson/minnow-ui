# `minnow-carousel` specification

**Status:** Stage 8 done 2026-11-30 (documentation); Stage 9 plan and test page written 2026-11-30, manual pass pending (human tester)
**Approval:** Kelsey Jackson, 2026-11-30, in chat: "Approve as drafted" (decisions A–N, each the
recommended option). Requested the same day ("build the carousel"); backlog row 28, after Feed
(27) and Menubar (26). It combines Button (the rotation, previous, and next controls), Tabs (the
slide picker in the tabbed style), and Alert's live-region rules (slide changes announced when
the carousel isn't rotating).

Items marked **verify** were not confirmed by fetching the source or testing for this draft.
Items marked **measured** were tested on 2026-11-30 with Playwright in Chromium, Firefox, and
WebKit: support for the CSS carousel features (`::scroll-marker`, `::scroll-button()`,
`scroll-marker-group`, `interactivity: inert`, `scroll-initial-target`), scroll snapping, the
`scrollend` event, and `ElementInternals.ariaRoleDescription`; the Tab order past a hidden slide;
and, in Chromium through CDP, a custom element with the internals role `region`, role description
"carousel", and a name, holding a shadow rotation button and a shadow `aria-live="polite"`
`aria-atomic="false"` container around the slotted slides. Script: the session scratchpad
(`carousel-probe.mjs`).

## APG pattern link

- Pattern: [Carousel (Slide Show or Image Rotator)](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)
  (read 2026-11-30 in the browser). A carousel shows one slide (or a few) at a time from a set;
  previous and next controls rotate them. Rotation control is "an essential aspect": a carousel
  that rotates automatically has a button to stop and start it, stops when keyboard focus enters
  it (and doesn't restart unless the user asks), and stops while the mouse hovers over it.
- Examples (read):
  - [Auto-Rotating Image Carousel with Buttons](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/examples/carousel-1-prev-next/):
    rotation, previous, and next buttons before the slides; slides are `group` with
    `aria-roledescription="slide"`, named "1 of 6"; the slides' container is a live region, `off`
    while rotating and `polite` otherwise.
  - [Auto-Rotating Image Carousel with Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/examples/carousel-2-tablist/):
    the slide picker is a tablist (one Tab stop, the Tabs pattern's keys); slides are `tabpanel`.
  - Both: rotation starts paused when the user prefers reduced motion; hover pauses it, and it
    resumes when the mouse leaves; the rotation button is always visible, first in the reading
    order, and labelled by what it will do ("Stop automatic slide show" / "Start automatic slide
    show"), with no pressed state; once the user starts rotation with the button, focus and hover
    no longer pause it until the button stops it; an option turns automatic rotation off entirely
    (no rotation button). Previous, next, and the rotation button don't move focus when used.
  - **The examples differ on focus:** the buttons example resumes rotation when keyboard focus
    leaves the carousel; the tabs example (and the pattern's text) resumes only when the user
    presses the rotation button.
- Three styles of carousel:
  - **Basic:** rotation, previous, and next controls; no picker.
  - **Tabbed:** basic plus a tablist picker (one Tab stop); slides are `tabpanel`s without a role
    description.
  - **Grouped:** basic plus a `group` of picker buttons, one Tab stop each ("the least friendly
    for keyboard users"); each button named like its slide.

## Deviations (settled in Stage 2)

| Deviation                                                               | Reason                                                                                                                                       | Source / evidence                                      |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| No grouped picker (a button per slide)                                  | APG calls it "the least friendly for keyboard users"; tabs give the same choice in one Tab stop                                              | Decision C                                             |
| Rotation stays stopped after focus leaves, until the rotation button    | The pattern's text and the tabs example; the buttons example restarts when focus leaves                                                      | Decision D                                             |
| No swipe and no scroll-snap track                                       | Only the shown slide is rendered, so hidden slides are out of the accessibility tree and Tab order as APG asks; touch users have the buttons | Decision E                                             |
| `minnow-select` also fires for automatic rotation (`cause: 'rotation'`) | Rotation is the carousel's own action, not a code change; pages can follow what is shown                                                     | Decision G (section 6 says events fire on user action) |
| A tabpanel slide is named like its tab, not labelled by it              | Its tab is in the carousel's shadow root, which a light-DOM slide can't reference                                                            | Semantics (CLAUDE.md 3.3, IDREFs)                      |

## Roles, states, and properties

| Item                   | Value(s)                                                                                                                      | APG requirement                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Carousel               | role `region` (a landmark) or `group`, with `aria-roledescription="carousel"` (localized by the author)                       | Required; region vs group by the page's information architecture                 |
| Carousel name          | `aria-labelledby` a visible label, else `aria-label`, without the word "carousel"                                             | Required                                                                         |
| Rotation control       | a native button (recommended), named by what it will do ("Stop / Start automatic slide show"); no pressed state               | Required when it rotates automatically; first in the Tab order and reading order |
| Previous / next        | native buttons, named "Previous slide" / "Next slide"                                                                         | Required                                                                         |
| Slide (basic, grouped) | role `group`, `aria-roledescription="slide"`, named by a visible label or `aria-label`; "3 of 10" when there's no unique name | Required                                                                         |
| Slide (tabbed)         | role `tabpanel` (no role description), labelled by its tab                                                                    | Tabs pattern                                                                     |
| Slides' container      | `aria-live` `off` while rotating, `polite` while not; `aria-atomic="false"`                                                   | Optional; both examples                                                          |
| Picker (tabbed)        | `tablist` named "Choose slide to display" (or similar); each `tab` named like its slide ("Slide 3", or its name)              | Tabs pattern                                                                     |
| Picker (grouped)       | `group` named like the tablist; each button named like its slide                                                              | APG                                                                              |
| Hidden slides          | not in the accessibility tree or the Tab order (not merely off-screen)                                                        | "Incorrectly hidden" slides confuse screen reader users                          |

## Keyboard

| Key                        | Action                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Tab / Shift + Tab          | Through the carousel's controls and the shown slide's content, in page order (no scripting); the rotation control first |
| Enter / Space              | On a button: rotation toggles, previous / next show the other slide; focus stays on the button                          |
| Tabs pattern keys (tabbed) | Left / Right (wrapping), Home / End on the picker; the tab shows its slide                                              |

No other keys: the carousel adds none of its own (no arrow keys on the slides).

## Rotation rules (APG)

- Rotation pauses when keyboard focus enters the carousel, and while the mouse hovers over it.
- It restarts after hover ends; after focus, only when the user presses the rotation button (the
  pattern and the tabs example; the buttons example restarts when focus leaves).
- Pressing the rotation button to start overrides focus and hover until it is pressed again.
- It starts paused when the user prefers reduced motion.
- WCAG 2.2.2 (Pause, Stop, Hide): content that moves automatically for more than 5 seconds needs a
  way to pause it; the rotation button is that way.

## What exists (measured, and in Minnow)

- **CSS carousels aren't cross-browser** (**measured**): `::scroll-marker`, `::scroll-button()`,
  `scroll-marker-group`, `interactivity: inert`, and `scroll-initial-target` are supported in
  Chromium only. Scroll snapping and the `scrollend` event work in all three engines. So a
  CSS-only carousel isn't an option; a scroll-snap track (swipeable on touch) is.
- **`ElementInternals.ariaRoleDescription`** exists in all three engines (**measured**), so the
  carousel's role description can sit on its host. Chromium's tree: `region "Featured"` with
  role description "carousel" (**measured**).
- **A shadow live region around slotted slides:** Chromium exposes the shadow container as
  `live=polite`, `atomic=false`, `relevant=additions text` (**measured**); whether a slide shown
  inside it is announced is a Stage 9 check (Alert found inserted content needs care).
- **Hidden slides** (`hidden`): their links leave the Tab order in Chromium and Firefox
  (**measured**; WebKit's defaults leave links out of the Tab order anyway).
- **Minnow parts to reuse:** Button (the controls; Copy Button's icon-only pattern with a `label`),
  Tabs (`minnow-tabs` / `minnow-tab` / `minnow-tab-panel`, and `roving-tabindex.ts`), Alert's
  live-region rules (a region must exist before its content changes), the description controller
  for tooltips on icon-only buttons, Feed's card-role hook pattern (`feedArticle`) for giving
  slotted children a role.

## Focus rules

- Previous / next / rotation don't move focus (APG).
- Focus is never lost: if focus is inside a slide that is hidden by rotation or a button, focus
  must move (CLAUDE.md 3.5). Rotation stops when focus enters, so only the previous / next / picker
  controls can hide a focused slide, and they are outside it; a slide removed while focused still
  needs a target (the next control, **verify** in Stage 2).

## Flagged risks

| Source (section 5 row or "new")            | Difficulty                                                                                                                                                       | Mitigation (Stage 2 decides)                                                                                                         | Status                                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| new: slides' roles                         | Slides are the author's light-DOM elements; their `group` / `tabpanel` role, role description, and name must come from the carousel without attributes on them   | A slide element (`minnow-carousel-slide`, internals roles) or a package-internal hook as Feed's `feedArticle` on Card; Stage 2       | Done (`minnow-carousel-slide` with the `slideState` hook, decision A; tested, CDP)                 |
| Alert (live regions)                       | A live region must exist before its content changes; `off` while rotating, `polite` otherwise; announcing a whole slide may be long                              | A shadow container that is always there, its `aria-live` switched with rotation; Stage 9 records what is read                        | Done in the DOM (always-present shadow container, off / polite; tested); announcement: Stage 9     |
| new: CSS carousel features                 | Chromium-only (**measured**)                                                                                                                                     | Not used; a script-driven carousel (hidden slides), optionally a scroll-snap track for swiping; Stage 2                              | Done (not used; decision E)                                                                        |
| new: off-screen slides                     | A scroll-snap track keeps every slide rendered: off-screen slides stay in the accessibility tree and Tab order unless made `inert` / hidden as the track scrolls | Only the shown slide is rendered (others `hidden`); or, with a track, `inert` on slides out of view, updated on `scrollend`; Stage 2 | Done (only the shown slide renders, decision E; tested)                                            |
| Tabs, Accordion (IDREFs)                   | Tabbed style: tabs in the carousel's shadow root and slides in the light DOM                                                                                     | Element reflection (`ariaControlsElements`, `ariaLabelledByElements`) as Tabs; or compose `minnow-tabs`; Stage 2                     | Done (shadow tabs control light-DOM slides by element reflection; tabpanels named like their tabs) |
| new: rotation timing                       | A timer must stop on focus, hover, reduced motion, the button, a hidden page (`visibilitychange`), and when disconnected; restart rules differ in the examples   | One rotation state machine; Stage 2 picks the restart-after-focus rule                                                               | Done (one rotation state, decision D; 11 rotation tests)                                           |
| Button (WebKit)                            | Safari's defaults leave buttons out of the Tab order                                                                                                             | Native parity, as every Minnow button                                                                                                | Done (Tab test compares with a native button)                                                      |
| new: motion                                | Slide transitions (fade, slide) must respect reduced motion; auto-rotation starts paused under it                                                                | Motion tokens (0s under reduced motion); paused start                                                                                | Done (fade on the transition token, 0s under reduced motion; paused start; tested)                 |
| All (child upgrade order, slotted content) | Slides inserted with the carousel upgrade later; slides added or removed later                                                                                   | `customElements.upgrade(this)`; read children in `willUpdate`; a `MutationObserver`                                                  | Done (`customElements.upgrade`, `MutationObserver`; tested)                                        |
| All (testing)                              | CDP shows role description and live properties, not announcements; automatic rotation needs time control in tests                                                | Assert internals and attributes; a short interval or a test hook for the timer; Stage 9 for announcements                            | Done (internals asserted; `rotationTick` test hook; CDP in Stage 4; Stage 9 for announcements)     |
| Forced colors, target size                 | Buttons over images: contrast and 24px targets; dot pickers are often too small                                                                                  | Buttons from Button's styles; picker targets at least 24px                                                                           | Done (Stage 6, tested)                                                                             |
| Landmarks (backlog 17)                     | `region` makes the carousel a landmark; many carousels on a page crowd the landmark list                                                                         | Stage 2: `region` (named) by default, or `group`, or an option                                                                       | Done (`region` by default, `group` attribute, decision K; tested)                                  |

## Semantics placement decision (settled in Stage 2)

- No native element is a carousel: the host gets `region` (or `group`), the role description
  "carousel", and its name through `ElementInternals` (CLAUDE.md 3.3, second branch).
- The rotation, previous, and next controls are native `<button>`s in the shadow root (first
  branch), before the slides in DOM order.
- The slides' live container is a shadow element around the slot.
- Slides get `group` + "slide" (or `tabpanel`) through their own `ElementInternals`: either as a
  Minnow slide element or through a hook on the author's element. Nothing on any host as `role` /
  `aria-*` attributes.

## API (approved 2026-11-30)

`<minnow-carousel>` (class `MinnowCarousel`) holding `<minnow-carousel-slide>` children (class
`MinnowCarouselSlide`, decision A). The carousel renders its controls (rotation, previous, next,
and an optional tab picker) in its shadow root, before the slides (decision B).

```html
<minnow-carousel label="Featured stories" autoplay picker="tabs">
  <minnow-carousel-slide label="Spring sale">…</minnow-carousel-slide>
  <minnow-carousel-slide label="New in store">…</minnow-carousel-slide>
  <minnow-carousel-slide label="Free returns">…</minnow-carousel-slide>
</minnow-carousel>
```

### `<minnow-carousel>` properties and attributes

| Property                     | Attribute                      | Type                   | Default                                                       | Reflects | Description                                                                                      |
| ---------------------------- | ------------------------------ | ---------------------- | ------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| `label`                      | `label`                        | `string`               | none                                                          | No       | The carousel's name, without the word "carousel" (decision I)                                    |
| `labelledby`                 | `labelledby`                   | `string`               | none                                                          | No       | The ID of a visible label in the carousel's tree; wins over `label`                              |
| `index`                      | `index`                        | `number`               | `0`                                                           | No       | The shown slide (0-based); setting it shows that slide, no events                                |
| `autoplay`                   | `autoplay`                     | `boolean`              | `false`                                                       | Yes      | Rotates automatically, with a rotation button (decision D)                                       |
| `interval`                   | `interval`                     | `number`               | `6000`                                                        | No       | Milliseconds per slide while rotating (at least 2000)                                            |
| `picker`                     | `picker`                       | `'none' \| 'tabs'`     | `'none'`                                                      | Yes      | A tab picker for choosing a slide (decision C)                                                   |
| `group`                      | `group`                        | `boolean`              | `false`                                                       | Yes      | Uses the `group` role instead of a `region` landmark (decision K)                                |
| `playing`                    | none                           | `boolean`              | n/a                                                           | n/a      | Read-only: rotating right now (false while paused by focus, hover, the button, or a hidden page) |
| `roleDescription`            | `role-description`             | `string`               | `'carousel'`                                                  | No       | The localized word for "carousel" (decision J)                                                   |
| `slideRoleDescription`       | `slide-role-description`       | `string`               | `'slide'`                                                     | No       | The localized word for "slide"                                                                   |
| `previousLabel`, `nextLabel` | `previous-label`, `next-label` | `string`               | `'Previous slide'`, `'Next slide'`                            | No       | The previous and next buttons' names                                                             |
| `startLabel`, `stopLabel`    | `start-label`, `stop-label`    | `string`               | `'Start automatic slide show'`, `'Stop automatic slide show'` | No       | The rotation button's two names (APG: named by what it will do)                                  |
| `pickerLabel`                | `picker-label`                 | `string`               | `'Choose slide to display'`                                   | No       | The tab picker's name                                                                            |
| `slideLabelFormatter`        | none                           | `(n, total) => string` | `` `${n} of ${total}` ``                                      | n/a      | Names a slide (and its tab) that has no `label`: "3 of 5" by default (decision J)                |

Read-only: `slides` (the `minnow-carousel-slide` children, in order). Methods: `next()`,
`previous()`, `goTo(index)` (no events, no focus move), `play()`, `pause()` (start and stop
rotation as the button does, without events).

### `<minnow-carousel-slide>`

| Property     | Attribute    | Type     | Default | Reflects | Description                                                               |
| ------------ | ------------ | -------- | ------- | -------- | ------------------------------------------------------------------------- |
| `label`      | `label`      | `string` | none    | No       | The slide's name (and its tab's), without the word "slide"; else "3 of 5" |
| `labelledby` | `labelledby` | `string` | none    | No       | The ID of a visible label inside the slide (a heading); wins over `label` |

A slide not shown is hidden (`display: none`), out of the accessibility tree and the Tab order
(decision E).

### Events

| Event           | Detail                                          | Fired when                                                                                                                                             |
| --------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `minnow-select` | `{ slide, index, cause: 'user' \| 'rotation' }` | A different slide is shown by the user (previous, next, a tab) or by automatic rotation (decision G); not by `index`, `goTo()`, `next()`, `previous()` |
| `minnow-toggle` | `{ pressed: playing }`                          | The user starts or stops rotation with the rotation button (decision G); not for pauses by focus or hover                                              |

### Slots and parts

| Element                 | Slot / part                          | Purpose                                                              |
| ----------------------- | ------------------------------------ | -------------------------------------------------------------------- |
| `minnow-carousel`       | (default) slot                       | The slides                                                           |
| `minnow-carousel`       | `base` part                          | The carousel                                                         |
| `minnow-carousel`       | `controls` part                      | The row of the rotation, previous, and next buttons (and the picker) |
| `minnow-carousel`       | `rotation`, `previous`, `next` parts | The three native buttons (icon and visually hidden name; decision F) |
| `minnow-carousel`       | `picker`, `tab` parts                | The tablist and each tab                                             |
| `minnow-carousel`       | `slides` part                        | The slides' container (the live region)                              |
| `minnow-carousel-slide` | (default) slot, `base` part          | The slide's content                                                  |

### Tokens

`--minnow-carousel-gap` (between the controls and the slides, `--minnow-space-2`),
`--minnow-carousel-tab-size` (a tab's dot, `--minnow-space-3`; its target stays 24px),
`--minnow-carousel-tab-color` / `-tab-color-selected` (`--minnow-color-border` /
`--minnow-color-action-bg`), `--minnow-carousel-transition` (a fade between slides,
`--minnow-motion-duration-medium`, 0s under reduced motion, decision H). The buttons reuse Button's
styles and `--minnow-button-*` tokens (as Menu Button, decision F).

### Semantics

- Host: `region` (or `group` with `group`), `ariaRoleDescription` "carousel" (localizable), named
  by `labelledby` or `label` (internals).
- Shadow: `<button part="rotation">` (only with `autoplay`), `<button part="previous">`,
  `<button part="next">` in that order before the slides; with `picker="tabs"`, a
  `<div role="tablist" part="picker">` of `<button role="tab">` (composite branch, CLAUDE.md 3.3)
  with `aria-selected`, roving tabindex, and `ariaControlsElements` pointing out to each slide;
  `<div part="slides" aria-live aria-atomic="false">` around the slot: `aria-live="off"` while
  playing, `polite` otherwise.
- Slides: `internals.role` `group` with `ariaRoleDescription` "slide", or `tabpanel` (no role
  description) with the tabbed picker, named by `labelledby`, `label`, or "3 of 5" (internals).
  A tabpanel can't be labelled by a tab in the carousel's shadow root (a reference into a shadow
  tree), so it gets the same name as its tab.

### Keyboard (APG)

Tab through the rotation, previous, and next buttons, then the picker (one stop), then the shown
slide's content. Enter / Space on a button: no focus move. The picker: Left / Right (wrapping,
swapped in right-to-left), Home / End, automatic activation (the tab's slide shows as it's
focused), as Tabs. No other keys.

### Rotation (decision D)

- Rotates only with `autoplay`; starts paused under `prefers-reduced-motion: reduce`.
- Pauses while the mouse hovers over the carousel (resumes when it leaves), while the page is
  hidden (`visibilitychange`), and while disconnected. Since 2026-12-06 the timer and pausing are
  shared with Random Content (`src/internal/rotation.ts`), and hovering starts on a `pointermove`
  over the carousel, not `pointerenter`, so content scrolled under a pointer that isn't moving
  doesn't pause it (random-content.spec.md, "Fix after Stage 8"; patch changeset
  `rotation-hover.md`).
- Stops when keyboard focus enters the carousel, and stays stopped until the user presses the
  rotation button (the pattern's rule; the tabs example).
- Pressing the rotation button to start overrides focus and hover until it is pressed again.
- Wraps from the last slide to the first. Previous and next always wrap.

## Stage 3 results (2026-11-30)

- **Files:** `carousel.ts` (`MinnowCarousel`, registered as `minnow-carousel`; re-exports the
  slide), `carousel-slide.ts` (`MinnowCarouselSlide`, registered as `minnow-carousel-slide`),
  `carousel.styles.ts` (host display and `[hidden]` for both), `carousel.test.ts` (one smoke
  test). Exported from `src/index.ts` (both classes, `MinnowCarouselPicker`, and
  `MinnowCarouselSelectEventDetail`) and as `minnow/carousel` in `package.json`.
- **Classes:** every property in the API tables, typed, with JSDoc for the manifest (`@attr`,
  `@slot`, `@fires`, `@csspart`; `@cssprop` in Stage 6). Roles set through `ElementInternals` in
  module-level functions (`region` on the carousel, `group` on a slide for now). `slides` returns
  the slide children; `next()`, `previous()`, and `goTo()` wrap and set `index`; `playing`,
  `play()`, and `pause()` are stubs until Stage 5. Renders: `base` with an empty `controls` row
  and the `slides` container around the slot; a slide renders `base` around its slot.
- **Checks:** typecheck and ESLint clean; `npm run build` emits `dist/components/carousel/`; the
  manifest lists `minnow-carousel` (14 attributes, `minnow-select` and `minnow-toggle`, 8 parts)
  and `minnow-carousel-slide` (2 attributes, 1 part); the smoke test (both register and render,
  `slides`, defaults, wrapping `previous()` / `next()`, the default slide name) passes in
  Chromium, Firefox, and WebKit.

## Stage 4 results (2026-11-30)

- **Carousel host:** `region` (or `group` with `group`), `ariaRoleDescription` from
  `role-description` ("carousel"), named by `labelledby` (element reflection) or `label`
  (internals).
- **Controls:** shadow native `<button type="button">`s, in DOM order before the slides: the
  rotation button (only with `autoplay`; named by `start-label` / `stop-label` for what it will do,
  no pressed state), previous, and next (named by `previous-label` / `next-label`). Icons are inline
  SVG with `aria-hidden`.
- **Picker** (`picker="tabs"`): a shadow `<div role="tablist">` named by `picker-label`, with a
  `<button role="tab">` per slide (the composite branch of CLAUDE.md 3.3): `aria-selected`, a
  roving `tabindex` (keys in Stage 5), named like its slide, and `ariaControlsElements` pointing out
  to its slide.
- **Slides' container:** a shadow `<div part="slides">` around the slot with `aria-live` `off`
  while rotating and `polite` otherwise, and `aria-atomic="false"` (always present, so a newly
  shown slide is a change inside an existing region, Alert's rule).
- **Slides:** a package-internal hook, `[slideState]({ role, roleDescription, name, shown })` on
  `minnow-carousel-slide` (as Card's `feedArticle`), sets `group` with `ariaRoleDescription` from
  `slide-role-description` ("slide"), or `tabpanel` without one; the name from the slide's
  `labelledby` element (inside it), its `label`, or `slideLabelFormatter` ("3 of 3"); and
  `:state(shown)`. Unshown slides are `display: none` (out of the tree and the Tab order, decision
  E). A slide that leaves gets its own state back (shown, `group`, its `label`). A slide's
  `label` / `labelledby` change notifies the carousel through an internal event.
- **Index:** kept on a slide (wrapping) when slides are removed.
- **Chromium's tree (CDP):** `region "Featured"` [carousel] › `button "Start automatic slide
show"`, `button "Previous slide"`, `button "Next slide"`, `generic` (`live=polite`,
  `atomic=false`) › `group "Spring sale"` [slide] › `link "Shop"` (the hidden slide isn't in the
  tree); `group "Tabbed"` [carousel] › previous, next, `tablist "Choose slide to display"` › `tab
"One"` (selected, controls its slide), `tab "Two"`; the live container › `tabpanel "One"`.
- **Checks:** typecheck, ESLint, Prettier clean; 21 tests (semantics 16, axe 4, smoke 1) pass in
  Chromium, Firefox, and WebKit.

## Stage 5 results (2026-11-30)

- **Rotation** (decision D), one state: `stopped` (the user or `pause()`; true at the first
  connection under `prefers-reduced-motion: reduce`), `forced` (the user or `play()` started it:
  focus and hover no longer pause it), `focusStopped` (focus entered; cleared only by starting
  from the button), `hovered` (a mouse or pen over the carousel; touch doesn't count), and
  `pageHidden` (`visibilitychange`). Rotation is **on** with `autoplay`, not stopped, and not
  stopped by focus (unless forced); it is **playing** when on, not hovered (unless forced), the
  page visible, connected, and more than one slide. The rotation button's name and the live
  region follow "on" (so hovering doesn't rename the button); the timer follows "playing".
- **Timer:** restarted for each shown slide while playing, `interval` clamped to at least 2000 ms;
  each tick shows the next slide (wrapping) and fires `minnow-select` with `cause: 'rotation'`.
  Cleared when not playing and when disconnected. A package-internal `[rotationTick]()` lets tests
  advance without waiting (one test waits for the real timer).
- **Buttons:** previous and next show the other slide (wrapping) and fire `minnow-select` with
  `cause: 'user'`; focus stays on the button (APG). The rotation button stops or starts rotation and
  fires `minnow-toggle` with `{ pressed }` (rotation on). Each event carries the slide it showed,
  even for two clicks in one update (found and fixed: they first both reported the final slide).
- **Picker keys** (`picker="tabs"`, decision N): Left / Right (swapped in right-to-left) move and
  show, wrapping; Home / End; automatic activation; focus follows to the new tab; one Tab stop on
  the selected tab. Keys with a modifier are left alone.
- **Methods:** `play()` / `pause()` change rotation as the button does, without events;
  `index`, `goTo()`, `next()`, `previous()` fire nothing.
- **Focus** (decision M): if the shown slide changes or is removed while focus is inside it, focus
  moves to the next button (detected in `willUpdate`, before the slide hides).
- **Tests:** 19 added (rotation 11: ticks and wrapping, the real timer and its minimum, no
  rotation without `autoplay`, the live region off / polite, the button with `minnow-toggle`,
  focus stopping it and it staying stopped, the button overriding focus and hover, hover pausing
  and resuming, reduced motion, `play()` / `pause()` and a single slide, disconnecting; controls
  and keys 6: previous / next with events and focus staying, no events from code, the Tab order,
  the picker's keys, right-to-left, a tab click; focus 2: a hidden or removed focused slide).
- **Checks:** 40 Carousel tests pass in Chromium, Firefox, and WebKit; the full suite passes (1690
  in Chromium and WebKit, Firefox 1688 and the two drag skips); typecheck, ESLint, Prettier clean.

## Stage 6 results (2026-11-30)

- **Tokens** (the approved list), each with a semantic fallback: `--minnow-carousel-gap`
  (`--minnow-space-2`), `--minnow-carousel-tab-size` (`--minnow-space-3`),
  `--minnow-carousel-tab-color` (`--minnow-color-border`), `--minnow-carousel-tab-color-selected`
  (`--minnow-color-action-bg`), `--minnow-carousel-transition`
  (`--minnow-motion-duration-medium`); JSDoc `@cssprop` for each.
- **Layout:** the controls row (rotation, previous, next, then the picker) above the shown slide,
  the same order as reading and Tab (APG puts the controls first).
- **Buttons** (decision F): icon buttons drawn with Button's `--minnow-button-*` tokens
  (background, text, border, radius, hover, active, focus ring, minimum size), at least 24 × 24
  px, with Button's focus ring. Button's own stylesheet targets `[part='base']`, so the same
  declarations are repeated for these parts rather than shared (a later shared button mixin could
  remove the copy). The previous and next chevrons mirror in right-to-left.
- **Picker:** each tab is a 24px round target with a ring drawn inside it (`::before`); the
  selected one is filled with the selected color and half again as large, so state isn't color
  alone; focus ring as the buttons.
- **Motion** (decision H): a newly shown slide fades in (`@starting-style` on `:state(shown)`)
  over the transition token, 0s under reduced motion.
- **Forced colors:** buttons get ButtonBorder edges; dots ButtonText, the selected one Highlight
  (the dot opts out of the adjustment).
- **Screenshots** (light, dark, forced colors, right-to-left; Chromium, Firefox, WebKit;
  `shot-carousel.mjs`): a tabbed autoplay carousel (stopped under reduced motion, play icon) and a
  basic one; focus on a tab; right-to-left mirrors the row and the chevrons.
- **Checks:** 7 style tests added (controls above the slide; Button's tokens and 24px buttons; the
  picker's targets and selected dot; mirrored chevrons; the fade and reduced motion; the gap token;
  forced colors); 47 Carousel tests pass in Chromium, Firefox, and WebKit.

## Stage 7 results (2026-11-30)

- **Added (14):** properties and edges (10: which attributes reflect; the `index` attribute as the
  starting slide; `minnow-select`'s slide; a hidden page pausing and resuming rotation; no
  slides; a slide's new label renaming it and its tab; switching the picker on and off; turning
  `autoplay` off; picker keys with a modifier; a removed slide without focus) and 4 axe runs
  (autoplay with tabs; right-to-left; a slide labelled by its heading; stopped with a tab focused).
- **Axe, every state and variant** (8 runs): basic, autoplay, tabs, group, autoplay with tabs,
  right-to-left, a heading-labelled slide, stopped (the polite live region) with a tab focused.
- **Role/state table → tests:** Carousel and name: "the host: region…", "group…", "labelledby
  names it…", "role-description localizes…"; rotation control: "autoplay: a rotation button
  first…", "the rotation button stops and starts rotation…"; previous / next: "controls: native
  previous and next buttons…", "previous and next show the other slide…"; slides: "slides: group,
  described as "slide"…", "slideLabelFormatter…"; slides' container: "the slides' container is a
  live region…", "while rotating, the slides' live region is off…"; picker: "tabs: a named
  tablist…", "tabs: slides are tabpanels…"; hidden slides: "only the shown slide renders…".
- **Keyboard table → tests:** Tab: "Tab order: rotation, previous, next, (picker), then the shown
  slide's content"; Enter / Space: "previous and next show the other slide…" (real Enter and
  Space, focus staying); the picker's keys: "tabs: Right and Left move and show…", "tabs:
  right-to-left…", "picker keys with a modifier…".
- **Rotation rules → tests:** the rotation block (Stage 5) and "a hidden page pauses rotation".
- **Checks:** 61 Carousel tests pass in Chromium, Firefox, and WebKit; full suite 1711 in
  Chromium and WebKit, Firefox 1709 and the two drag skips; typecheck, ESLint, Prettier clean.

## Stage 8 results (2026-11-30)

- **JSDoc:** both elements document every attribute, slot, event, part, and token (`@attr`,
  `@slot`, `@fires`, `@csspart`, `@cssprop`); the carousel notes the Button tokens its buttons
  read. The hooks (`slideState`, `rotationTick`) are `@internal`.
- **`carousel.docs.md`:** usage (naming the carousel and slides without "carousel" / "slide"),
  when to prefer cards or tabs over a carousel, and 8 runnable examples (basic with headings as
  slide names; dots; automatic rotation; `minnow-select` with `cause`; `group`; another language
  with every word and `slideLabelFormatter`; right-to-left; tokens). Then the keyboard table, the
  API, tokens, accessibility notes (roles, hidden slides, announcements, rotation control, targets,
  forced colors), known limits (one slide at a time, no swiping, no buttons-per-slide picker,
  announcements to confirm), and do / don't.
- **Site:** a Content entry after Feed in `site/src/data/components.mjs` (summary, keys,
  semantics), removed from the planned list; a line-art illustration (a slide between two chevrons,
  with dots); the home page now says "Twenty-six built, seven planned". The docs server was
  restarted; all 8 carousels render one slide each with the right buttons, and the autoplay example
  rotates (no console errors).
- **Changeset:** `.changeset/carousel.md` (minor).
- **Checks:** `npm run docs:build` builds 38 pages (only the existing warnings); ESLint and
  Prettier clean for Minnow's files.

## Stage 10 checklist, dry run (2026-11-30)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 can't start (CLAUDE.md section
7). It runs the section 8 checklist early, to find gaps before the review.

Checks run: `npm test` 1711 in Chromium and WebKit, Firefox 1709 and the two native drag tests
skipped; `npm run typecheck` clean; `npm run lint` clean for Minnow's files (Prettier warns only
about the two `.impeccable/` design-tool files); `npm run build` succeeds; `npm run docs:manifest`
gives the same file twice, and lists only the two public events (not the internal slide event).

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | APG Carousel pattern and both examples; five deviations settled in Stage 2; flagged risks brought up to date                                                                                                                                                                                                                                          |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | No native carousel: role, role description, and name on the host through `ElementInternals`; native buttons in the shadow root; the tab picker in the shadow root (composite branch) controlling light-DOM slides by element reflection; slides' roles through their own internals; nothing on any host (tested). Chromium's tree via CDP matches APG |
| Every APG key is implemented and tested                                             | Met         | Tab order (rotation first), Enter / Space on the buttons with focus staying, the picker's Tabs keys (Left / Right wrapping and swapped in RTL, Home / End), with real key events in three engines                                                                                                                                                     |
| Focus is visible, never lost, and restored where required                           | Met         | Button's focus ring on the buttons and dots; a slide hidden or removed with focus inside moves focus to the next button (tested); buttons never move focus                                                                                                                                                                                            |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 8 axe runs in three engines (basic, autoplay, tabs, group, autoplay with tabs, RTL, a heading-labelled slide, stopped with a tab focused)                                                                                                                                                                                                             |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and `carousel-example.html` are ready; every result cell is empty. Settles whether slides shown inside the shadow live region are announced                                                                                                                                                                                         |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | 5 `--minnow-carousel-*` tokens and Button's `--minnow-button-*`; 8 parts on the carousel, 1 on the slide; forced colors, RTL (mirrored chevrons, swapped keys), and reduced motion (no fade, rotation starts stopped) tested                                                                                                                          |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not form-associated (no value). The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                                                            |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Both elements in `custom-elements.json`; 8 examples cover basic, dots, autoplay, events, group, localization, RTL, tokens                                                                                                                                                                                                                             |
| No breaking change without a changelog entry                                        | Met         | New components; `.changeset/carousel.md` (minor)                                                                                                                                                                                                                                                                                                      |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-30 after the diff was approved: a Carousel row (section 5), and the rotation-event rule in section 6 (decision G)                                                                                                                                                                                                                     |

**Also open for the reviewer to accept:** the package-internal hooks (`slideState` on the slide,
`rotationTick` for tests); the Button declarations repeated for the carousel's buttons (Button's
stylesheet targets its own `base` part; Stage 6); `minnow-select` firing for automatic rotation
with `cause: 'rotation'` (decision G, a reading of section 6).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-30 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`).
2. `carousel-example.html` in the repository root was generated on 2026-11-30 from the 8
   examples in `carousel.docs.md`, in order, and loads the utility stylesheets the examples use.
   Each example has an `<h2>` label under the page's `<h1>`; a "Start here" field at the top and an
   "End here" field at the bottom give Tab fixed points. If the docs examples change, regenerate it
   the same way. The build agent couldn't serve this page (local servers are blocked for it), so
   open it once and check that the carousels render; the same examples were checked on the docs
   site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/carousel-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing. The "autoplay" example rotates on load unless the device
   prefers reduced motion: note the setting.

### How to read "Expected"

The carousel's role description, the slides' role descriptions, and the live region are set on
Minnow's elements through `ElementInternals` and a shadow root, so these results are the first
record of how screen readers announce them. A row passes when the carousel's name and "carousel"
(or the localized word) are conveyed on entering it, a slide's name and "slide" on entering it, the
buttons' names and roles, and, while not rotating, the new slide after previous / next (or a dot).
Extra or wrong includes:

- a hidden slide's content read (only the shown slide should exist)
- announcements of the slides while the carousel rotates on its own
- no announcement at all after next while stopped (record what's said instead)
- the rotation button's name not changing between "Stop" and "Start"
- focus lost after a button press (focus should stay on the button)

Open question this pass settles: whether a slide shown inside the shadow live region is announced,
and whether all of it is read (Known limits).

### Scenarios (same for every pairing)

| #   | Element (example)                                            | Must convey                                                                                                                                                           |
| --- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": Tab from "Start here"                             | "Getting started", carousel (or region / landmark); "Previous slide", button                                                                                          |
| S2  | "default": Tab; Enter                                        | "Next slide", button; the new slide is announced ("Invite your team", slide, if read; or its content); focus stays on "Next slide"                                    |
| S3  | "default": Enter twice more                                  | "Start your first project"; then "Create an account" (it wraps)                                                                                                       |
| S4  | "default": reading mode through the carousel                 | The buttons, then one slide ("Create an account", slide, its heading and text); the other slides are not read                                                         |
| S5  | "tabs": Tab to the dots; Right Arrow ×2; Home                | "Choose slide to display", tab list; "Harbour at dawn", tab, selected, 1 of 3; "Market street", then "Lighthouse" (with the slide announced); Home: "Harbour at dawn" |
| S6  | "autoplay": Tab from the previous example into "This week"   | "This week", carousel; "Stop automatic slide show", button; rotation stops (the slide no longer changes); the button now says "Start automatic slide show"            |
| S7  | "autoplay": Enter on the rotation button; wait 10 s          | "Stop automatic slide show"; slides change about every 6 s and are **not** announced                                                                                  |
| S8  | "autoplay": Enter again; Tab to "Next slide"; Enter          | "Start automatic slide show"; next shows a slide and it is announced (stopped = polite)                                                                               |
| S9  | "events": Tab to "Next slide" in "Tour"; Enter               | "Your dashboard" announced; the paragraph below changes on screen (not announced)                                                                                     |
| S10 | "group": Tab into "Related products"                         | "Related products", carousel, without being listed as a landmark (check the landmarks list: it isn't there; "Getting started" is)                                     |
| S11 | "localized": Tab into "Destacados"; to the dots              | "Destacados", "carrusel" (Spanish voice if installed); "Diapositiva anterior"; the dots named "1 de 2", "2 de 2"                                                      |
| S12 | "rtl": Tab into the Arabic carousel; to the dots; Left Arrow | "معرض" with "عرض شرائح"; Left: the second slide (Left is the next slide here)                                                                                         |
| S13 | Landmarks list (NVDA `NVDA+F7`, VoiceOver rotor)             | Each carousel except "Related products" listed as a landmark by its name                                                                                              |
| S14 | Tab from "Start here" to "End here"                          | Per carousel: the rotation button (autoplay only), previous, next, the dots (one stop), then the shown slide's links if any; hidden slides never                      |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves through each carousel's buttons; on the dots NVDA should switch to focus mode (if the arrow keys move the reading cursor instead, press `NVDA+Space` and note it). In browse mode, `H` moves to each example's heading; `NVDA+F7` lists landmarks.

| #   | Steps                                                           | Actual announcement | Result |
| --- | --------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                       |                     |        |
| S2  | `Tab`; `Enter`                                                  |                     |        |
| S3  | `Enter` twice                                                   |                     |        |
| S4  | Browse mode: `H` to "Example: default"; `Down Arrow` through it |                     |        |
| S5  | `Tab` to the dots in "Gallery"; `Right Arrow` twice; `Home`     |                     |        |
| S6  | `Tab` into "This week" (to its rotation button)                 |                     |        |
| S7  | `Enter`; wait 10 seconds                                        |                     |        |
| S8  | `Enter`; `Tab` twice; `Enter`                                   |                     |        |
| S9  | `Tab` to "Next slide" in "Tour"; `Enter`                        |                     |        |
| S10 | `Tab` into "Related products"                                   |                     |        |
| S11 | `Tab` into "Destacados"; `Tab` to the dots                      |                     |        |
| S12 | `Tab` to the Arabic carousel's dots; `Left Arrow`               |                     |        |
| S13 | Open the landmarks list                                         |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end         |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to highlight each item on a webpage" (CLAUDE.md section 5, Button row), or the buttons aren't Tab stops. `VO` = `Control+Option`. Use the plain arrow keys on the dots; record whether VoiceOver says "carousel" and "slide".

| #   | Steps                                                       | Actual announcement | Result |
| --- | ----------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                   |                     |        |
| S2  | `Tab`; `Return`                                             |                     |        |
| S3  | `Return` twice                                              |                     |        |
| S4  | `VO+Right Arrow` through "Example: default"                 |                     |        |
| S5  | `Tab` to the dots in "Gallery"; `Right Arrow` twice; `Home` |                     |        |
| S6  | `Tab` into "This week" (to its rotation button)             |                     |        |
| S7  | `Return`; wait 10 seconds                                   |                     |        |
| S8  | `Return`; `Tab` twice; `Return`                             |                     |        |
| S9  | `Tab` to "Next slide" in "Tour"; `Return`                   |                     |        |
| S10 | `Tab` into "Related products"                               |                     |        |
| S11 | `Tab` into "Destacados"; `Tab` to the dots                  |                     |        |
| S12 | `Tab` to the Arabic carousel's dots; `Left Arrow`           |                     |        |
| S13 | `VO+U`, Landmarks                                           |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to the end     |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to activate. Record whether swiping skips hidden slides, whether a new slide is announced after next, and whether "carousel" and "slide" are spoken. S14 is "n/a".

| #   | Steps                                                                                          | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "Getting started" carousel                                                        |                     |        |
| S2  | Swipe to "Next slide"; double-tap                                                              |                     |        |
| S3  | Double-tap twice more                                                                          |                     |        |
| S4  | Swipe through the carousel                                                                     |                     |        |
| S5  | Swipe to the dots in "Gallery"; double-tap the third; swipe up / down on a dot (if adjustable) |                     |        |
| S6  | Swipe into "This week"                                                                         |                     |        |
| S7  | Double-tap the rotation button; wait 10 seconds                                                |                     |        |
| S8  | Double-tap it again; double-tap "Next slide"                                                   |                     |        |
| S9  | Double-tap "Next slide" in "Tour"                                                              |                     |        |
| S10 | Swipe into "Related products"                                                                  |                     |        |
| S11 | Swipe into "Destacados" and its dots                                                           |                     |        |
| S12 | Swipe to the Arabic carousel's dots; double-tap the second                                     |                     |        |
| S13 | Rotor: Landmarks                                                                               |                     |        |
| S14 | n/a on touch (record "n/a")                                                                    |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                           | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Buttons in a row above the slide (rotation first), dots after them, one slide at a time; light and dark themes                                                                         |        |      |         |                |              |
| Buttons            | Previous and next wrap; the rotation button stops and starts rotation and changes its icon; focus stays on the button pressed                                                          |        |      |         |                |              |
| Rotation           | "autoplay": slides change about every 6 s; hovering pauses, leaving resumes; focusing anything inside stops it until the rotation button; switching tabs pauses it                     |        |      |         |                |              |
| Reduced motion     | With reduced motion on (macOS / iOS: Accessibility, Motion; Windows: Settings, Accessibility, Visual effects, Animation effects off): "autoplay" starts stopped, and slides don't fade |        |      |         |                |              |
| Dots               | Each dot a 24px target; the selected one filled and larger; Right / Left / Home / End on the dots                                                                                      |        |      |         |                |              |
| Fade               | A newly shown slide fades in briefly (none with reduced motion)                                                                                                                        |        |      |         |                |              |
| Focus ring         | Buttons and the dots show Button's focus ring for keyboard focus                                                                                                                       |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Buttons with an edge, dots visible, the selected dot highlighted. Others: "n/a"                                           |        |      |         |                |              |
| RTL                | The Arabic example: the row starts at the right, the chevrons point outward, Left on the dots goes to the next slide                                                                   |        |      |         |                |              |
| Touch              | iOS: tapping the buttons and dots works; nothing scrolls sideways; rotation pauses while a finger is down only if the page reports hover (record). Others: "n/a"                       |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the controls wrap, the slide fits, no sideways scroll on the page                                                        |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-30: each decision below is the recommended option (bold).

- **A. Slides.** **A `<minnow-carousel-slide>` element** that gets its role, role description,
  and name through its own `ElementInternals`. Alternative: any child element, given its role
  through a package-internal hook (only Minnow elements can take one, so plain `<div>`s couldn't
  be slides).
- **B. Controls.** **The carousel renders the rotation, previous, and next buttons itself**, before
  the slides (APG's order), always visible. Alternative: slots for author-made buttons.
- **C. Picker styles.** **None (basic) or tabs (`picker="tabs"`)**; the grouped style (a Tab stop
  per slide) is left out as "the least friendly for keyboard users". Alternative: also
  `picker="buttons"`.
- **D. Rotation and restart.** **Opt-in `autoplay`, paused under reduced motion, paused by hover,
  a hidden page, and focus; after focus, it restarts only from the rotation button** (the pattern's
  text and the tabs example). Alternative: restart when focus leaves (the buttons example).
- **E. Hidden slides.** **Only the shown slide is rendered** (`display: none` on the others): out
  of the accessibility tree and the Tab order, as APG asks. No scroll-snap track and no swipe in
  this version. Alternative: a scroll-snap track (swipeable), with `inert` on slides out of view.
- **F. Buttons.** **Icon buttons with visible icons and names from the label attributes**, styled
  by Button's `--minnow-button-*` tokens (at least 24px). Alternative: text buttons.
- **G. Events.** **`minnow-select` for slide changes by the user and by rotation (with a `cause`),
  and `minnow-toggle` when the user starts or stops rotation.** Section 6 says events fire on user
  action, not code; rotation is the carousel's own action, so it's reported with `cause:
'rotation'` (pages that only care about the user can filter). Alternative: no event for rotation.
- **H. Transition.** **A short cross-fade (`--minnow-carousel-transition`), none under reduced
  motion.** Alternative: an instant swap.
- **I. Name.** **`label` or `labelledby`** (as Toolbar and Menubar). The docs say not to include the
  word "carousel".
- **J. Localization.** **Every word the carousel adds is an attribute** (`role-description`,
  `slide-role-description`, the five button and picker labels) **plus `slideLabelFormatter`** for
  "3 of 5".
- **K. Landmark.** **`region` (a named landmark) by default, as both APG examples; `group` with the
  `group` attribute** for pages with many carousels. Alternative: `group` by default.
- **L. Several slides at once.** **No: one slide at a time in this version.**
- **M. Focus.** If a focused slide is removed, focus moves to the next button (the nearest
  control); previous / next / rotation never move focus (APG).
- **N. Picker activation.** **Automatic** (a tab shows its slide as it's focused, as Tabs' default
  and the tabs example).
