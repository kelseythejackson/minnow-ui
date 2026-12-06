# `minnow-random-content` specification

**Status:** Approved 2026-12-05 (Stage 2), amended the same day (decision N: no built-in rotation
button) and 2026-12-06 (the examples put the page's pause button after the element); Stage 2b
(visual mockup) approved 2026-12-06; Stage 3 (scaffold) done 2026-12-06; Stage 4 (semantics) done 2026-12-06; Stage 5 (keyboard, focus, rotation) done 2026-12-06 (decision C amended); Stage 6 (styling,
entrance animation) done 2026-12-06; Stage 7 (tests) done 2026-12-06; Stage 8 (docs) done 2026-12-06; Stage 9 plan written 2026-12-06 (`random-content-example.html`), manual pass next; Stage 10 checklist dry run 2026-12-06
**Approval:** Kelsey Jackson, 2026-12-05, in chat: "Approve as recommended" (decisions A–I and
K–M, each the recommended option); decision J chosen earlier the same day as J2 ("add
minnow-select event"). The CLAUDE.md changes are applied: section 3.1's no-APG list, section 6's
initial-content event exception, and section 9 row 49. The section 5 row for unrendered items
was added on 2026-12-06 from the Stage 4 measurements. Decision N (2026-12-05, in chat: "No
built-in button, like Web Awesome") removes the rotation button and adds an exception to CLAUDE.md
section 3.6: with `autoplay`, the page provides the pause control (WCAG 2.2.2).
**Requested:** 2026-12-05 (`/component-spec-audit random-content`; purpose chosen in chat: "Show
one child at random"; then "add autoplay, entrance animations, modes and an event on first
render"). Built ahead of its backlog row on request, as Comparison was.

## Assumptions

- WCAG 2.2 AA; the last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3 with
  shadow DOM (CLAUDE.md section 2).
- The draft measured nothing. The Stage 4 probe (2026-12-06, Chromium, Firefox, and WebKit
  through Playwright) settled the Tab order, the accessibility tree (Chromium), find-in-page,
  ID references, form participation, and resource loading: see "Build results". Items still
  marked **verify** are for Stage 9 or the docs.
- Manual slot assignment works in all three engines: it is already used and tested by Radio Group
  (`radio-group.ts`, decision B) and Tree view (`tree-item.ts`).
- Rotation timing follows Carousel's approved rules (carousel.spec.md decision D) where they don't
  depend on Carousel's button; the timer and pausing code is shared (decision M). The pause control
  itself is the page's (decision N).

## Summary

|                 |                                                                                                                                                                                               |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Element         | `minnow-random-content` (no sub-elements: any element child is an item)                                                                                                                       |
| Class           | `MinnowRandomContent`                                                                                                                                                                         |
| APG pattern     | none for the choice; with `autoplay`, rotation follows [Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)'s timing rules, with the rotation control left to the page (decision N) |
| Native element  | none. The gap: items chosen at random, the others not rendered, with no flash                                                                                                                 |
| Form-associated | no                                                                                                                                                                                            |
| Open contract   | no                                                                                                                                                                                            |

**Purpose.** Shows one of its element children (or `count` of them), chosen when the element
connects: at random, or the first in document order (`mode`). The other children stay in the light
DOM, untouched, but are not rendered: they are out of the accessibility tree, the Tab order, and
find-in-page. With `autoplay`, it moves to a new choice on a timer, and the page provides a visible
control that stops and starts it through `pause()` and `play()` (decision N). Newly shown items can
enter with a short animation (`animation`). The component draws nothing of its own.

**Use cases**

- A tip, quote, or testimonial that varies between visits.
- A hero image or promotion drawn from a small set.
- A few logos or avatars from a larger set (`count="3"`), laid out by the page.
- A word or phrase inside a sentence (the host draws no box of its own; without `autoplay`).
- A "tip of the day" or facts panel that rotates (`autoplay`), when the content is supplementary
  and the page offers a pause control beside it.
- Sample data or placeholder text in a docs example (with a fixed `random` for screenshots).

**Non-goals**

- A slide show the user steps through (previous / next, a picker), or rotation with built-in
  controls: use Carousel. Random Content has no built-in controls.
- Shuffling the order of all children (a different component, or a few lines of script).
- Weighted or server-decided choice (A/B tests): decide on the server and send one item.
- Navigation, form controls, or anything a person must find again on a later visit (see
  "Accessibility guidance").

## APG pattern link

- Pattern: **none** for the choice itself. The
  [APG patterns index](https://www.w3.org/WAI/ARIA/apg/patterns/) has no pattern for content chosen
  at random; it is not a widget. **verify** (index not re-read for this draft; Card's spec read it
  on 2026-11-29 and found 30 patterns, none a container of this kind).
- With `autoplay`: the [Carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)'s
  rotation rules apply (read for Carousel, 2026-11-30): rotation stops when keyboard focus enters
  and while the mouse hovers; content changes are not announced while rotating. Its rotation
  control (first focusable, labelled "start" / "stop") is **not built in**: the page provides it
  (decision N, Deviations). The rest of the pattern (slide roles, previous / next, a picker) does
  not apply: there are no slides to step through.
- Related guidance its items must follow:
  - [Landmark regions](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/): the chosen
    item lives inside whatever landmark the page puts the element in; the element adds none.
  - Each item's own pattern (a link, a card, a button), unchanged by being chosen.
- Native element: none. The closest native tools are the `hidden` attribute and a script, which
  is what the component replaces (see "Gap over a script").
- Where browsers diverge: see Flagged risks (resource loading of unrendered items).

### Gap over a script

CLAUDE.md section 1 asks a component to fill a real gap. A docs recipe (a script that writes
`hidden` on all but one child) was weighed against it:

| Need                                        | Script recipe                                                                                          | Component                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Author's light DOM untouched                | Writes `hidden` on the author's elements                                                               | Writes nothing: unchosen items simply aren't assigned to the slot                                 |
| Framework and hydration safety              | Extra `hidden` attributes can conflict with a re-render or hydration (**verify** per framework)        | Light DOM is exactly what the framework rendered                                                  |
| No flash of every item once script runs     | Depends on where the script runs                                                                       | Chosen before the first render (Lit renders in a microtask)                                       |
| Items added or removed later                | The author re-runs it                                                                                  | Observed; rules under "Lifecycle"                                                                 |
| Repeatable output for tests and screenshots | The author stubs `Math.random`                                                                         | `random` property, `mode="sequence"`                                                              |
| Accessible rotation                         | The author builds the timer, focus and hover pausing, a hidden-page pause, and reduced-motion handling | Built in, with Carousel's timing rules; the page adds only the visible pause control (decision N) |

With rotation added, the gap is component-sized (the first two rows and the last).

## Deviations

| Deviation                                                                                                                | Reason                                                                                                                                                                                                                                                                                                                                                                                   | Source / evidence                                             |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| With `autoplay`: no `carousel` role description, no slide roles, no previous / next                                      | The items aren't slides in a set the user steps through; they're interchangeable content. A `region` named "carousel" would promise controls that don't exist                                                                                                                                                                                                                            | Carousel pattern (roles section)                              |
| No built-in rotation control: with `autoplay`, the page must provide a visible control that calls `pause()` and `play()` | Decision N: pages place and style the control to fit their layout, as other libraries' random-content components do. Recorded as an exception to CLAUDE.md section 3.6 (WCAG 2.2.2): the docs make the control a requirement and every `autoplay` example includes one                                                                                                                   | Carousel pattern (rotation control); WCAG 2.2.2               |
| Rotation control after the content in the examples                                                                       | APG's carousel puts its rotation control first in the Tab sequence. The examples put the page's control after the element, below the items, for visual hierarchy (decision N, amended 2026-12-06); focus inside the items already pauses rotation, so it doesn't need to come first, and with nothing focusable in the items it is the next Tab stop. DOM order matches the visual order | Carousel pattern (rotation control); WCAG 1.3.2, 2.2.2, 2.4.3 |
| Rotation starts paused under `prefers-reduced-motion: reduce`                                                            | Moving content the user didn't start (WCAG 2.2.2); Carousel's decision D does the same                                                                                                                                                                                                                                                                                                   | carousel.spec.md D                                            |

## Roles, states, and properties

The host stays generic (no `internals.role`). The shadow root adds only a slot inside the `base`
wrapper. With `autoplay`, the page's own pause control is the author's element, with the author's
semantics (a native `<button>` or `<minnow-button>`).

| Item                    | Value(s)                      | Set on                              | Driven by                         | Requirement                              |
| ----------------------- | ----------------------------- | ----------------------------------- | --------------------------------- | ---------------------------------------- |
| Host role               | none (generic)                | —                                   | —                                 | Must not add a role (native before ARIA) |
| Chosen items' semantics | the items' own                | the items                           | the author                        | Unchanged by being chosen                |
| Unchosen items          | not in the accessibility tree | not rendered (not in the flat tree) | `selectedIndex`, `mode`, rotation | Not perceivable by any user              |

Tests (Stage 4, 7): the chosen items appear in Chromium's tree via CDP and the others don't; the
docs' pause-control recipe starts "Play" under reduced motion and keeps its label through hover and focus pauses; axe passes with and without
`autoplay`, rotating and stopped.

## Keyboard

| Key            | Action                                         | Provided natively? | Test                                              |
| -------------- | ---------------------------------------------- | ------------------ | ------------------------------------------------- |
| none otherwise | The chosen items' own controls keep their keys | —                  | Tab moves only through the chosen items' controls |

## Focus rules

- Focusable element: none of its own. `delegatesFocus` is off; `focus()` is the default (does
  nothing on a host without `tabindex`).
- Tab order: the chosen items' focusable elements only. Unchosen items aren't rendered, so their
  links and buttons are not Tab stops (tested in all three engines). The page's pause control
  is outside the element, next to it in reading and Tab order; the docs' examples put it right
  after the element, below the items (decision N amended 2026-12-06). Before is also allowed.
- Rotation pauses whenever focus is inside the element (Carousel decision D), so a timer tick
  never hides a focused item. It resumes when focus leaves (and the pointer isn't over the
  element), unless the page called `pause()`.
- On a change from code (`selectedIndex`, `next()`, or the shown item removed) while focus is
  inside an outgoing item: focus moves to the first focusable element of the incoming items; if
  they have none, the first shown item gets `tabindex="-1"` (only if it had no `tabindex`), is
  focused, and loses the `tabindex` on `blur` (decision C, amended 2026-12-06: the host is
  `display: contents` and can't take focus in any engine). The same applies to a rotation step
  after `play()`, when focus no longer pauses rotation. Detected in `willUpdate`, applied in `updated` (CLAUDE.md section 5,
  open-state row).
- Removal by the author of the whole element: native behavior (focus may go to the body), as for
  any removed element.
- Indicator: none drawn by the component; the items' and the page control's own `:focus-visible`
  styles apply.

## Flagged risks

| Source (section 5 row or "new")             | Difficulty                                                                                                                                                                                     | Mitigation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Status         |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| All (IDREFs)                                | An item referenced by ID from outside (`aria-describedby="tip-2"`) resolves to an unrendered element when not chosen                                                                           | Docs: don't reference items by ID from outside. Measured 2026-12-06 in Chromium (CDP): an `aria-describedby` pointing into an unchosen item gives no description at all (unlike a `display: none` element, Tooltip row)                                                                                                                                                                                                                                                                     | Measured       |
| All (testing)                               | The accessibility tree can be read only in Chromium; timers in tests                                                                                                                           | CDP for the chosen / unchosen check (a Playwright probe, re-run in Stage 7; the test runner has no CDP access, so the suite asserts the flat tree and boxes); a `rotationTick` test hook (Carousel's) instead of waiting on the interval; Firefox and WebKit in Stage 9                                                                                                                                                                                                                     | Done (Stage 7) |
| All (testing, shadow stylesheet media)      | Reduced-motion tests: WebKit keeps an old media result in a shared stylesheet with no connected instance                                                                                       | Not needed: no rule inside the component's stylesheet depends on media; the duration comes from `tokens.css` (document styles) and the animation checks `matchMedia` before it starts                                                                                                                                                                                                                                                                                                       | Done (Stage 6) |
| All (slotted content)                       | With manual assignment, `slotchange` fires only when assigned nodes change, not when unassigned children are added                                                                             | `MutationObserver` on the host's `childList` (one per instance, disconnected on disconnect)                                                                                                                                                                                                                                                                                                                                                                                                 | Planned        |
| All (reflected properties)                  | `selectedIndex` must not write an attribute the author didn't set; `mode` and `animation` must not write their defaults                                                                        | `selected-index` doesn't reflect (open question B); `mode` and `animation` use `useDefault: true` and the enum converter in `src/internal/variant.ts`                                                                                                                                                                                                                                                                                                                                       | Planned        |
| Carousel (rotation timing)                  | A timer must stop on focus, hover, reduced motion, `pause()`, a hidden page (`visibilitychange`), and disconnection, with one resume rule                                                      | Carousel's timer and pausing logic (not its button), moved to `src/internal/rotation.ts` and shared (decision M)                                                                                                                                                                                                                                                                                                                                                                            | Done (Stage 5) |
| Utilities (`mn-defined`)                    | Before definition every item is shown (no shadow root yet)                                                                                                                                     | Docs: `mn-defined` hides it (space kept) until defined, or the no-JS recipe that shows the first item only (open question D); the `mn-defined` WebKit test caveat applies                                                                                                                                                                                                                                                                                                                   | Open           |
| new: resource loading                       | Unrendered items still load eager images, iframes, and media; an `autoplay` video may play out of sight; `loading="lazy"` images outside the flat tree should not load (**verify** per engine) | Measured 2026-12-06: with the element defined before its items are parsed or inserted, lazy images in unchosen items don't load in any engine (tested); eager images do. Markup parsed before definition renders every item, so Chromium and Firefox start their lazy images too. Docs: `loading="lazy"` on item images; no `autoplay` media or iframes in items; load the module early, and use the no-JS recipe (`display: none`), not `mn-defined` (`visibility: hidden` still lays out) | Measured       |
| new: directional animation on inline items  | `transform` does nothing on a `display: inline` box, so a slide-in on a word in a sentence wouldn't move                                                                                       | A directional animation on an item whose computed `display` is `inline` runs as a plain fade; nothing is written onto the item (no `inline-block` promotion)                                                                                                                                                                                                                                                                                                                                | Done (Stage 6) |
| new: no built-in pause control (decision N) | A page can turn on `autoplay` and never add a pause control, failing WCAG 2.2.2; the component can't detect the page's control                                                                 | CLAUDE.md section 3.6 exception; the docs state the requirement first in the `autoplay` section; every `autoplay` example includes a pause button wired to `pause()` / `play()`, its label following the page's choice; Stage 9 checks the docs examples                                                                                                                                                                                                                                    | Open           |
| new: rotation and announcements             | Content that changes every few seconds would be read out each time inside a live region; outside one, a screen reader user doesn't learn it changed                                            | The component adds no live region (rotation is not announced, as APG's carousel while rotating); docs: never wrap an `autoplay` element in a live region                                                                                                                                                                                                                                                                                                                                    | Planned        |
| new: predictability                         | Content that differs per visit can't be found again, and changes what a screen reader user heard last time (WCAG 3.2.3 and 3.2.4 apply to repeated components)                                 | Docs: never put navigation, controls, or essential information in it; items interchangeable in purpose                                                                                                                                                                                                                                                                                                                                                                                      | Planned (docs) |
| new: layout shift                           | Items of different heights shift the content below per visit and on each rotation, and the swap from the no-JS fallback at upgrade shifts it once (CLS)                                        | Docs: give the host a `min-block-size` or similar-sized items; `mn-defined` keeps the space                                                                                                                                                                                                                                                                                                                                                                                                 | Planned (docs) |
| new: hydration                              | Server-rendered pages: the client picks at upgrade, so the server's fallback item may swap                                                                                                     | Light DOM untouched, so no hydration mismatch; `mode="sequence"` always starts at the first item; `random` property for a seeded pick                                                                                                                                                                                                                                                                                                                                                       | Planned        |

## Semantics placement decision

- Branch: none needed. The host gets no role (no `ElementInternals` role, no attributes) and the
  component writes no role, state, or attribute anywhere, except decision C's temporary
  `tabindex="-1"` on a newly shown item that must take focus (removed on `blur`). The shadow root holds
  `<div part="base"><slot></slot></div>` with `slotAssignment: 'manual'`, and the chosen children
  are assigned with `slot.assign()`.
- Why manual assignment: unassigned children aren't rendered, so they leave the accessibility
  tree and the Tab order without any attribute written onto the author's elements (the precedent
  is Radio Group decision B and Tree view).
- No shadow controls (decision N): the pause control with `autoplay` is the page's element, with
  its own semantics and name.
- Accessible name source(s): none (no role to name).
- Cross-tree relationships: none.

## API

### Properties and attributes

| Property        | Attribute        | Type                                                                                                          | Default           | Reflects | Observed | Native equivalent                    | Description                                                                                                                                                                                                                                                                           |
| --------------- | ---------------- | ------------------------------------------------------------------------------------------------------------- | ----------------- | -------- | -------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `count`         | `count`          | `number`                                                                                                      | `1`               | no       | yes      | —                                    | How many items are shown at once, clamped to [1, `items.length`]; a non-number reads as `1` with one warning per page. Shown items keep their document order                                                                                                                          |
| `mode`          | `mode`           | `'unique' \| 'random' \| 'sequence'` (`MinnowRandomContentMode`)                                              | `'unique'`        | yes      | yes      | —                                    | How the next set is chosen (table below). Unknown values read as `unique` with one warning per page                                                                                                                                                                                   |
| `autoplay`      | `autoplay`       | `boolean`                                                                                                     | `false`           | yes      | yes      | —                                    | Moves to the next set every `interval`. The page must provide a visible control that calls `pause()` and `play()` (decision N). Starts paused under reduced motion. Same name and timing as Carousel's                                                                                |
| `interval`      | `interval`       | `number`                                                                                                      | `6000`            | no       | yes      | —                                    | Milliseconds per set while rotating; at least 2000 (Carousel's limits)                                                                                                                                                                                                                |
| `animation`     | `animation`      | `'none' \| 'fade' \| 'fade-up' \| 'fade-down' \| 'fade-start' \| 'fade-end'` (`MinnowRandomContentAnimation`) | `'none'`          | yes      | yes      | —                                    | How newly shown items enter after a change (rotation, `next()`, `selectedIndex`); not on the first choice (open question K). `start` / `end` follow the writing direction. None under reduced motion                                                                                  |
| `playing`       | —                | `boolean`                                                                                                     | `false`           | —        | —        | —                                    | Read-only: rotating right now (false while paused by focus, hover, `pause()`, reduced motion, or a hidden page). The page's control reads it for its starting label (Rotation). Carousel's name                                                                                       |
| `selectedIndex` | `selected-index` | `number`                                                                                                      | `-1` until chosen | no       | yes      | `<select>.selectedIndex` (name only) | Index of the first shown item (in document order). Setting it from markup or code shows that item, and with `count` above 1 the items after it, wrapping, instead of the mode's choice; out-of-range values are ignored with one warning per page. Reads `-1` when there are no items |
| `selectedItems` | —                | `Element[]`                                                                                                   | `[]`              | —        | —        | —                                    | Read-only: the shown items, in document order                                                                                                                                                                                                                                         |
| `items`         | —                | `Element[]`                                                                                                   | `[]`              | —        | —        | —                                    | Read-only: the eligible children, in document order                                                                                                                                                                                                                                   |
| `random`        | —                | `() => number`                                                                                                | `Math.random`     | —        | —        | —                                    | Property-only: the function used to choose, returning [0, 1). For seeded tests, screenshots, and server/client agreement                                                                                                                                                              |

**Modes**

| `mode`     | First choice                                  | Next set (rotation, `next()`)                                         | For                                                      |
| ---------- | --------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------- |
| `unique`   | random                                        | random, never the same set as the one shown (when another set exists) | Tips and rotators (default)                              |
| `random`   | random                                        | random; the same set may come again                                   | A plain draw each time                                   |
| `sequence` | the first `count` items (or `selected-index`) | the next `count` items in document order, wrapping                    | A stable first paint, server rendering, a fixed rotation |

Eligible children: element children except `<template>`, `<script>`, and `<style>`. Text nodes are
ignored.

Considered names: `index` (too generic beside native `selectedIndex`); `value` (implies a form
value). For the number shown: `items` is taken (in Minnow it is always the array of children:
Menubar, Toolbar, Tree view), and `size` means a dimension; `count` is the plain word. `autoplay`,
`interval`, `playing`, `play()`, and `pause()` are Carousel's names for the same behavior.
`mode` isn't `variant`: it changes behavior, not appearance (section 6). Animation directions use
`start` / `end`, not `left` / `right` (section 4, logical properties).

### Methods

| Method    | Signature | Returns     | Fires events? | Description                                                                                                                                                                                                             |
| --------- | --------- | ----------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `next()`  | `()`      | `Element[]` | no            | Shows the next set by `mode` (for a route change in a single-page app, or a page's own "Show another" button). Returns the newly shown items. Same focus rule as a `selectedIndex` change; plays the entrance animation |
| `play()`  | `()`      | `void`      | no            | Starts or resumes rotation (with `autoplay`); overrides hover and focus pausing until `pause()`. The page's pause control calls it. Fires nothing                                                                       |
| `pause()` | `()`      | `void`      | no            | Stops rotation until `play()`. The page's pause control calls it. Fires nothing                                                                                                                                         |

### Events

Native events that pass through: whatever the chosen items' content fires.

| Event           | Type / detail                                                                  | Bubbles | Composed | Cancelable | Fired when                                                                                                                                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------ | ------- | -------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `minnow-select` | `CustomEvent<MinnowRandomContentSelectEventDetail>`: `{ items, index, cause }` | yes     | yes      | no         | The first choice is shown (`cause: 'initial'`, once per element, after the first render that shows it; decision J2, CLAUDE.md section 6's initial-content exception), or automatic rotation shows a new set (`cause: 'rotation'`, Carousel's decision G). Not for `next()`, `selectedIndex`, or a re-choice after the author removes a shown item: those are code |

```ts
export interface MinnowRandomContentSelectEventDetail {
  /** The newly shown items, in document order. */
  items: Element[];
  /** Index of the first of them among the eligible children. */
  index: number;
  /** What made the change: the first choice, or automatic rotation. */
  cause: 'initial' | 'rotation';
}
// `minnow-select` is already declared in HTMLElementEventMap (Tabs): export the detail type
// only (CLAUDE.md section 5, event typing).
```

### Slots

| Slot      | Expected content                  | Fallback | Empty behavior                                                                                      |
| --------- | --------------------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| (default) | Two or more interchangeable items | none     | No items: renders nothing; one item (or `count` ≥ items): always those, and `autoplay` does nothing |

### Parts

| Part   | Element | Description                                                                                    |
| ------ | ------- | ---------------------------------------------------------------------------------------------- |
| `base` | `<div>` | Root, around the slot that holds the chosen items; `display: contents` by default (decision I) |

### Custom states and host selectors

| Selector            | When it matches                  | Use                                          |
| ------------------- | -------------------------------- | -------------------------------------------- |
| `:host([hidden])`   | Author hides the element         | `display: none`                              |
| `:host([autoplay])` | Rotation is on                   | Styling hook only; layout is unchanged       |
| `:state(empty)`     | No eligible items                | Authors can hide or collapse the element     |
| `:state(playing)`   | Rotating right now               | Styling a rotating state                     |
| `:state(entering)`  | An entrance animation is running | Authors can hold other effects until it ends |

### Tokens

| Component token                              | Semantic fallback                                           | Used for                                | Forced-colors value |
| -------------------------------------------- | ----------------------------------------------------------- | --------------------------------------- | ------------------- |
| `--minnow-random-content-animation-duration` | `--minnow-motion-duration-medium` (0s under reduced motion) | Entrance animation length; 0s skips it  | —                   |
| `--minnow-random-content-animation-easing`   | `--minnow-motion-easing`                                    | Entrance animation easing               | —                   |
| `--minnow-random-content-animation-distance` | `--minnow-space-2`                                          | How far a directional animation travels | —                   |

No colour tokens: the component draws nothing but the entrance animation.

### Form behavior

- Form-associated: no. It has no value; form controls inside the chosen items work as usual, and
  form controls inside unchosen items are still in the form and submitted (they are in the light
  DOM). Measured 2026-12-06 in all three engines (tested): unchosen fields are submitted, and a
  `required` empty field in an unchosen item makes the form invalid where nobody can see or reach
  it. Docs: don't put form controls in items, or mark them `disabled`.

## Entrance animation

- Runs on items newly shown by a change after the first choice; items that stay shown don't move.
- Played with the Web Animations API on each entering item (`item.animate()`), which writes no
  attribute or style onto the author's element. `fade` animates `opacity` from 0; `fade-up`,
  `fade-down`, `fade-start`, and `fade-end` also translate from
  `--minnow-random-content-animation-distance`, with `start` / `end` resolved from the item's
  computed `direction`.
- An item whose computed `display` is `inline` gets the plain fade (see Flagged risks).
- Skipped when the duration token computes to 0s or `prefers-reduced-motion: reduce` matches; the
  change itself still happens.
- A change during a running animation finishes the old animations at once (`finish()`), then
  starts the new ones. `:state(entering)` matches while any run, and is cleared at once when the
  element is disconnected (its animations are finished then too).
- Each animation has one keyframe at `offset: 0` (opacity 0, and the translate for a directional
  value); the end values are the item's own computed opacity and translate, so an author's own
  `opacity` or `translate` on an item is where it lands. (A lone keyframe without an offset is the
  end keyframe, which would fade the item out.)
- Duration, easing, and distance are read from private properties on the host
  (`--_minnow-random-content-animation-*`), which resolve the component token, then the motion
  token. An easing the Web Animations API can't parse falls back to the motion token's default.
  The end of a run is taken from `animation.finished` (the `finish` event arrives a frame later).
- The outgoing items disappear at once (no exit animation): they leave the slot, so they can't be
  animated without writing onto them.

## Rotation

Carousel's timing rules (decision D) without its button; the timer and pausing code is shared
(decision M). The pause control is the page's (decision N).

- Only with `autoplay` and more than one possible set. Starts paused under
  `prefers-reduced-motion: reduce`; the page's control starts it with `play()`.
- Pauses while focus is inside the element, while the mouse hovers over it, while the page is
  hidden (`visibilitychange`), and while disconnected; resumes when all of those end, unless the
  page called `pause()`.
- `pause()` stops it until `play()`; `play()` overrides hover and focus pausing until `pause()`
  (the same override Carousel's button has).
- Each tick shows the next set by `mode`, plays the entrance animation, and fires `minnow-select`
  with `cause: 'rotation'` (section 6: the component's own timed action, which the user sees and
  controls through the page's control).
- Not announced: no live region (APG's carousel turns its region off while rotating).
- The docs' recipe for the page's control: a native `<button>` or `<minnow-button>` placed right
  after the element (below the items, in DOM order as well as on screen; never moved with CSS
  `order`), calling `pause()` / `play()` and labelled "Pause" / "Play" from the page's own
  choice. Its starting label comes from `playing` read after `updateComplete` (so it reads "Play"
  under reduced motion); after that the label follows the button's clicks only, since `playing`
  also turns false while hover or focus pauses rotation, and the label must not flip then.

## The first-choice event (decision J2)

- Fired once per element, in the first `updated` that assigns a choice (a microtask after the
  first connection, or later if the element connected with no items and gained some). Not fired
  again on reconnection, since the choice is kept.
- Its detail is the same shape as rotation's: `{ items, index, cause: 'initial' }`, so one
  listener covers both. Pages that want only rotation filter on `cause`.
- It comes after the render, so `selectedItems` and the slot already agree when it fires.
- Listeners must be attached before the element is defined (or before it is inserted) to see it.
  A framework that attaches listeners after mount can miss it; the docs say so and show the
  fallback: read `selectedItems` after `updateComplete`. A test covers both orders: a listener
  added before insertion sees one event; one added after `updateComplete` sees none.
- Not announced: no live region (APG's carousel turns its region off while rotating).

## Lifecycle and reactivity

- Shadow root: open; `delegatesFocus`: no (nothing to delegate to); `slotAssignment: 'manual'`.
- Constructor: nothing beyond Lit's defaults (no built-in text, so no localize controller).
- `connectedCallback`: on the first connection with at least one item, choose (a `selected-index`
  attribute wins, then `mode`); start the `MutationObserver`; start rotation if `autoplay` (unless
  reduced motion or a user stop).
- Reconnection (the element moved): keeps its choice; does not choose again; rotation resumes as
  before it was moved.
- `disconnectedCallback`: disconnects the observer; stops the timer, the hover and focus
  listeners, and the `visibilitychange` listener; finishes running animations.
- Children changed: an item added or removed doesn't change the choice, unless a shown item was
  removed (choose again among the rest, by `mode`) or there were no items before (choose now).
  `selectedIndex` is recomputed to follow the shown items when items before them are added or
  removed. In `sequence` mode, the next set continues from the shown items' new position.
- `count`, `mode`, `interval` changed: take effect at the next change or tick; the shown set stays.
  In `sequence`, the next set starts right after the shown items, however many `count` now asks
  for (fixed in Stage 7: it skipped ahead by the new count).
  `autoplay` removed: rotation stops; the shown set stays.
- Derived state (`items`, the chosen elements) is computed in `willUpdate`; `updated` calls
  `slot.assign()` and starts entrance animations.
- Properties set before definition (`el.selectedIndex = 2`, `el.count = 3`, `el.random = …`) are
  picked up by Lit's property upgrade.

## Theming, right-to-left, and motion

- Theming surface: three animation tokens and the `base` part. The page styles its own items and
  pause control.
- Layout: `:host` and `base` are `display: contents` (open question I), so the shown items lay out
  as children of the element's parent: inline inside a sentence, or as grid or flex items of the
  page's container. An author who wants a box sets `display` on the host (for example
  `display: flex; gap: …` for `count` above 1). The host has no role, so `display: contents`
  doesn't hide anything from the accessibility tree. `autoplay` doesn't change the layout (no
  controls to place).
- Variants: none.
- Right-to-left: `fade-start` / `fade-end` follow each item's direction.
- Reduced motion: no entrance animation (the duration token is 0s, and `matchMedia` is checked);
  rotation starts paused.
- Forced colors: nothing drawn.

## Browser support and progressive enhancement

- Platform features: manual slot assignment (`slot.assign()`), custom states, the Web Animations
  API. All are already used in all three engines (Radio Group, Tree view; custom states
  throughout; `Element.animate()` is Baseline, and no Minnow component used it before (from code,
  2026-12-06).
- Before definition (`:not(:defined)`): every item shows, stacked. Recommended: `mn-defined` on an
  ancestor (space kept, hidden until defined), or the no-JS recipe (open question D).
- Without JavaScript: every item shows unless the recipe hides all but the first; no rotation.
- Known engine differences: resource loading of unrendered items before definition (Flagged
  risks; measured).

## Accessibility guidance (for the docs page)

- Items must be interchangeable: the page must make sense whichever one is shown.
- Never use it for navigation, controls people need to find again, or essential information.
  With `autoplay`, nothing a person needs time to read or act on: a rotating item with a link is
  reachable only by stopping rotation (focus does that) or waiting for it.
- Each item carries its own semantics (a heading, a `<figure>`, a `<blockquote>`); the element adds
  none.
- Keep item heights similar, or reserve space, so the page doesn't shift on each rotation.
- **With `autoplay`, the page must provide a visible pause control** that calls `pause()` and
  `play()`, labelled from the page's own choice (see Rotation; WCAG 2.2.2; decision N). Put it
  next to the element, directly before or after it, with the same order in the DOM as on screen;
  the examples put it after, below the items. After is safe because focus inside the items
  already pauses rotation, and with nothing focusable in them the control is the next Tab stop.
  Pausing on hover and focus alone is not enough: it doesn't help keyboard users when the items
  hold nothing focusable. The docs state this first in the `autoplay` section, and every
  `autoplay` example includes the control.
- Never wrap an `autoplay` element in a live region. Without `autoplay`, a page whose own
  "Show another" button calls `next()` may put the element in a polite live region it owns (a
  `<minnow-alert polite>` or a `role="status"` container that exists before the change), so the
  new item is announced.
- Items whose content is only an icon or image need their own text alternative.

## Considered and left out

| Feature                                                             | Why not                                                                                                                                              |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Previous / next buttons, a picker                                   | That's a slide show: Carousel                                                                                                                        |
| A built-in "show another" button                                    | The page can add its own button that calls `next()` (Accessibility guidance)                                                                         |
| Exit animations                                                     | Outgoing items leave the slot at once; animating them would mean writing onto the author's elements or keeping them assigned after the choice        |
| Promoting inline items to `inline-block` for directional animations | Writes a style onto the author's element; inline items get the plain fade instead                                                                    |
| A built-in pause / play button                                      | Decision N (2026-12-05): pages place and style their own control; the page's control is required by the docs and CLAUDE.md section 3.6's exception   |
| A development warning when `autoplay` has no page control           | The component can't tell whether the page has a control; a warning on every `autoplay` would be noise                                                |
| Rotating under reduced motion                                       | WCAG 2.2.2 and Carousel decision D: it starts paused; the page's control can start it                                                                |
| Weights (`data-weight` on items)                                    | Reads author attributes for one niche need; can be added as a minor change if asked for                                                              |
| Avoid repeating the last item across visits (storage)               | Needs a storage key and a privacy note; worth a later minor version if asked for                                                                     |
| `<template>` items (rendered only when chosen)                      | Would clone into the shadow root (page styles wouldn't apply) or write into the light DOM; the docs' `loading="lazy"` advice covers most of the cost |
| A `minnow-select` for `next()` and `selectedIndex`                  | Changes made in code fire nothing (section 6); `next()` returns the items                                                                            |
| Hiding unchosen items with the `hidden` attribute                   | Writes onto the author's elements, which a framework re-render can overwrite or a hydration check can flag; manual slot assignment writes nothing    |

## Open questions for the reviewer

1. **A. Build it, or a docs recipe?** Recommendation: build. With rotation, the accessible pause
   control and its timing rules are well beyond a recipe. If built, CLAUDE.md needs: a section 9
   row ("built on request, ahead of its row", like Comparison), section 3.1's no-APG list to name
   it, section 6's initial-content event exception (applied 2026-12-05 with J2), and a section 5 row for unrendered items (added 2026-12-06 from the Stage 4 measurements).
2. **B. Does `selected-index` reflect?** Recommendation: no; it starts at `-1`, and reflecting a
   random pick would write onto the host. Alternative: reflect, so CSS and devtools can see it.
3. **C. Focus when a code change hides the focused item.** Recommendation: the incoming items'
   first focusable element, else the host with a temporary
   `tabindex="-1"`. Alternative: leave focus to the engine and tell authors to move it first, which
   breaks section 3.5's "focus is never lost". **Amended 2026-12-06** (Kelsey Jackson, in chat:
   "The new item (Recommended)"): the fallback is the first newly shown item, with a temporary
   `tabindex="-1"` Minnow writes only when the item has none and removes on `blur`. The host can't
   be the target: a `display: contents` element can't take focus in Chromium, Firefox, or WebKit
   (measured, tested), and focus then stays on the hidden element. A visually hidden shadow target
   was rejected (focus would land on nothing, with no indicator).
4. **D. No-JS fallback.** Recommendation: a docs recipe
   (`minnow-random-content:not(:defined) > :not(:first-child) { display: none; }`), so the first item
   shows before definition and without script. Alternative: ship that rule in `style.css` as a
   utility, which would be the first utility rule keyed to a component's tag.
5. **E.** Replaced by J.
6. **F. Name.** Recommendation: keep `minnow-random-content` (even with `mode="sequence"`, choosing
   at random is what it's for). Alternatives: `minnow-random`, `minnow-rotator`.
7. **G. `next()` method** (was `shuffle()`, renamed because `sequence` doesn't shuffle).
   Recommendation: include. Alternative: `shuffle()` kept as the name, odd in `sequence` mode.
8. **H. `count`.** Recommendation: include, default `1`, shown items in document order.
9. **I. Layout-transparent host (`display: contents`).** Recommendation: yes, for the host and
   `base`. Alternative: `display: block`, which breaks inline use.
10. **J. An event for the first choice. Decided 2026-12-05: J2** ("add minnow-select event";
    CLAUDE.md section 6 amended the same day). It conflicted with section 6 ("Events fire on user
    action only, not on programmatic property changes"; the only exception is a component's own
    timed action that the user can see and control, Carousel decision G). The first choice is
    neither a user action nor something the user sees happen or controls. Options were:
    - **J1 (was recommended): no first-choice event.** Pages read `selectedItems` after
      `updateComplete` (or in a `customElements.whenDefined()` callback); rotation ticks fire
      `minnow-select` under the existing exception. No CLAUDE.md change.
    - **J2 (chosen): amend section 6** to add a second exception: "a component that chooses its own initial
      content fires its select event once after the first render, with `cause: 'initial'`", and
      add `'initial'` to `cause`. Pages that only want user and rotation changes filter on `cause`.
      Cost: listeners must be attached before the element upgrades, or they miss it (a framework
      that adds listeners after mount usually will), which is why the rule exists.
    - **J3:** a custom state (`:state(chosen)`) or a resolved promise (`el.chosen`) instead of an
      event: no section 6 change, and no race with late listeners.
11. **K. Animate the first choice?** Recommendation: no; motion on page load serves no one, and
    the choice is made before the first paint. Alternative: animate it too (still none under
    reduced motion).
12. **L. Default `mode`.** Recommendation: `unique` (people expect "another" to differ).
    Alternative: `random`.
13. **M. Share rotation with Carousel.** Recommendation: move Carousel's rotation state machine
    (timer, focus, hover, visibility, reduced motion, `rotationTick` hook; Carousel keeps its own button, decision N) to
    `src/internal/rotation.ts` and use it in both, so they can't drift; Carousel's 11 rotation
    tests guard the move. Alternative: copy it, which section 7's "use shared controllers rather
    than one-off logic" argues against.
14. **N. Rotation control.** Decided 2026-12-05 (Kelsey Jackson): no built-in pause/play button.
    The page puts its own visible control next to the element (amended 2026-12-06: the examples
    put it after the element, below the items, for hierarchy; same order in the DOM as on screen),
    calling `pause()` / `play()` and labelled from its own choice; the docs make it a requirement whenever `autoplay` is set (WCAG 2.2.2)
    and every autoplay example includes one. Recorded as an exception to CLAUDE.md section 3.6.
    Alternative considered: Carousel's built-in rotation button (rejected: the page owns the
    layout and the control's look).

## Spec readiness: 9/10

The API is approved; Stage 4 measured the resource-loading, Tab-order, find-in-page, ID-reference,
and form behavior, none of which changes the API. Stage 5 built rotation on the shared controller
and the focus rule (decision C, amended). Stage 6 built the entrance animation and its tokens.
Stage 7 mapped every table row to a test and added the missing ones, which found one bug (fixed).
Stage 8 wrote the docs page. Left: the manual browser pass and the screen reader matrix (Stage 9).

## Build results

### Stage 4: semantics (2026-12-06)

Tests: `random-content.test.ts`, 23 passing in Chromium, Firefox, and WebKit. Probe: a page with
the element in a form, run in all three engines through Playwright (Chromium's tree via CDP).

| Check                                            | Chromium                      | Firefox    | WebKit            | Evidence       |
| ------------------------------------------------ | ----------------------------- | ---------- | ----------------- | -------------- |
| Unchosen items have no box                       | yes                           | yes        | yes               | tested         |
| Tab skips unchosen items' controls               | yes                           | yes        | yes               | tested         |
| Unchosen items in the accessibility tree         | no; the chosen item's text is | Stage 9    | Stage 9           | measured (CDP) |
| `aria-describedby` into an unchosen item         | no description                | Stage 9    | Stage 9           | measured (CDP) |
| Find-in-page (`window.find`) finds unchosen text | no                            | no         | no                | measured       |
| Unchosen fields submitted / validated            | yes / yes                     | yes / yes  | yes / yes         | tested         |
| Lazy images in unchosen items, defined first     | not loaded                    | not loaded | not loaded        | tested         |
| Lazy images, markup parsed before definition     | loaded                        | loaded     | not loaded (once) | measured       |
| Eager images in unchosen items                   | loaded                        | loaded     | loaded            | measured       |
| axe with links in the items                      | passes                        | passes     | passes            | tested         |

Choices the spec left open, made in the build (no API change):

- **A random set with `count` above 1** is `count` distinct items drawn at random, shown in
  document order (Tabs' and Carousel's sets don't apply). A `sequence` set, or one started by
  `selectedIndex`, is a window of consecutive items, wrapping.
- **`selectedIndex`** reads the set's first item: a window's start (so setting 4 with `count="2"`
  reads 4, though E and A show as A, E), and for a random set the first in document order.
- **`unique`** with `count` above 1: if the draw repeats the shown set, one item is swapped for one
  that isn't shown, so the next set always differs when another exists.
- **The first choice is made in the first `willUpdate`**, not in `connectedCallback`, so
  properties set in the same task as insertion (`el.random`, `el.count`) are used.
- **`next()` before the first choice** returns `[]` and does nothing.
- **A removed shown item**: the rest of the set stays; `sequence` continues from the first kept
  item (or the old start), and random modes draw the missing items from the others.
- A `random` that returns a value outside [0, 1) or not a number is clamped.

### Stage 5: keyboard, focus, and rotation (2026-12-06)

Tests: `random-content.test.ts`, 40 passing in Chromium, Firefox, and WebKit; Carousel's 62 tests
pass unchanged on the shared rotation code.

- **Shared rotation (decision M):** Carousel's timer and pausing moved to
  `src/internal/rotation.ts` (`RotationController`, a Lit reactive controller), with the
  `rotationTick` test hook and the 2000 ms minimum. One option differs between the two:
  `focus: 'stop'` (Carousel: focus entering stops rotation until its button starts it, decision
  D) and `focus: 'pause'` (Random Content: paused while focus is inside, resumed when it leaves,
  since it has no button of its own). The controller also removes its host listeners on
  disconnection; Carousel's own code never removed them (harmless, since adding the same listener
  again is ignored, but now explicit).
- **Rotation steps** fire `minnow-select` with `cause: 'rotation'`, `items` the newly shown items
  and `index` the first of them among the items, captured when the step is made.
- **The docs' pause-button recipe** is tested as written in Rotation: "Pause" while rotating, it
  keeps "Pause" while focus pauses rotation, turns "Play" when clicked, and starts "Play" under
  reduced motion.
- **Keyboard:** no keys of its own (spec, Keyboard); Tab moves through the shown items' controls
  only (Stage 4 test).

| Check                                                        | Chromium | Firefox | WebKit | Evidence |
| ------------------------------------------------------------ | -------- | ------- | ------ | -------- |
| Tick shows the next set and fires `cause: 'rotation'`        | yes      | yes     | yes    | tested   |
| Timer clamped to 2000 ms                                     | yes      | yes     | yes    | tested   |
| Focus inside pauses; leaving resumes                         | yes      | yes     | yes    | tested   |
| Hover over a shown item pauses (host is `display: contents`) | yes      | yes     | yes    | tested   |
| An item scrolled under a resting pointer doesn't pause       | yes      | yes     | yes    | tested   |
| Starts paused under reduced motion                           | yes      | yes     | yes    | tested   |
| Hidden page pauses                                           | yes      | yes     | yes    | tested   |
| A `display: contents` host with `tabindex="-1"` takes focus  | no       | no      | no     | tested   |
| Focus left on an item that stops being assigned stays there  | yes      | yes     | yes    | measured |
| Focus moves to the new item's control, else the item itself  | yes      | yes     | yes    | tested   |
| axe, rotating and paused                                     | passes   | passes  | passes | tested   |

### Stage 6: styling and entrance animation (2026-12-06)

Tests: `random-content.test.ts`, 54 passing in Chromium, Firefox, and WebKit (`tokens.css` loaded
for the file, so durations come from the tokens).

- **Styles:** `:host` and `[part='base']` are `display: contents`; `:host([hidden])` is
  `display: none`. The only values are the three private animation properties, each a component
  token falling back to a motion or space token. No raw values. Nothing is drawn, so there are no
  colors, targets, or focus rings of the component's own: forced colors, 200% zoom, and contrast
  belong to the author's items (checked in the docs examples, Stage 8).
- **Right-to-left:** `fade-start` and `fade-end` follow each item's computed `direction`.
- **Reduced motion:** the duration token is 0s under `prefers-reduced-motion: reduce`, and the
  animation also checks `matchMedia`, so either one skips it; the change still happens.

| Check                                                              | Chromium | Firefox | WebKit | Evidence |
| ------------------------------------------------------------------ | -------- | ------- | ------ | -------- |
| `fade` / `fade-up` / `fade-down` start values                      | yes      | yes     | yes    | tested   |
| `fade-start` / `fade-end` in LTR and RTL                           | yes      | yes     | yes    | tested   |
| Inline item gets the plain fade                                    | yes      | yes     | yes    | tested   |
| Items that stay shown don't animate                                | yes      | yes     | yes    | tested   |
| A new change finishes running entrances                            | yes      | yes     | yes    | tested   |
| No animation on the first choice                                   | yes      | yes     | yes    | tested   |
| Rotation steps animate                                             | yes      | yes     | yes    | tested   |
| Duration token sets the length; 0s skips                           | yes      | yes     | yes    | tested   |
| Invalid easing falls back                                          | yes      | yes     | yes    | tested   |
| Reduced motion skips it                                            | yes      | yes     | yes    | tested   |
| `:state(entering)` while running; cleared on finish and disconnect | yes      | yes     | yes    | tested   |
| No attribute or style written onto items                           | yes      | yes     | yes    | tested   |

### Stage 7: tests (2026-12-06)

Tests: `random-content.test.ts`, 62 passing in Chromium, Firefox, and WebKit; Carousel's 62
unchanged. Stage 7 added eight: unknown `mode` / `animation` values, reflection from code,
`hidden`, a `random` out of range, changing `count` / `mode` / `interval`, no event on a re-choice
after removal, `minnow-select` not cancelable, and axe across states. Not form-associated, so no
form tests beyond the Stage 4 limit test. The Chromium tree check (CDP) is a Playwright probe, re-run
after the Stage 7 fix with the same result: the chosen item is in the tree, the unchosen ones
aren't, and an `aria-describedby` into an unchosen item gives no description.

**Bug found and fixed:** in `sequence`, `next()` after `count` changed moved on by the new count
from the first shown item, so it skipped items (shown `A`, `count` 3: showed `D, E, A`, not
`B, C, D`). It now starts right after the shown items.

| Spec row                                                  | Test                                                                                                                               |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Host role: none                                           | semantics › adds no role to the host and writes nothing onto the host or the items                                                 |
| Chosen items' semantics unchanged                         | same; semantics › passes axe with links in the items                                                                               |
| Unchosen items not perceivable                            | semantics › renders only the chosen item; Tab reaches only the chosen item's controls; lazy images; CDP probe                      |
| Keyboard: Tab through the chosen items only               | semantics › Tab reaches only the chosen item's controls                                                                            |
| Focus: rotation pauses with focus inside                  | rotation › focus inside pauses rotation                                                                                            |
| Focus: change from code while focused (decision C)        | focus › the four tests of the selectedIndex, item fallback, removal, and rotation-after-play cases; focus outside stays            |
| `count`                                                   | choosing › chooses at random … for count; clamps count …; API › changing count, mode, or interval                                  |
| `mode` (each value, unknown value, reflects)              | choosing › sequence …; unique … random may; API › unknown mode and animation …; mode and animation reflect                         |
| `autoplay`                                                | rotation › never rotates without autoplay; stops when … autoplay is turned off; API › reflect                                      |
| `interval`                                                | rotation › the timer moves on after interval, clamped …; API › changing … interval                                                 |
| `animation` (each value, unknown value)                   | entrance animation › each value; animation="none"; API › unknown mode and animation                                                |
| `playing`                                                 | rotation › reduced motion, play/pause, hidden page; the docs' pause-button recipe                                                  |
| `selectedIndex` (attribute, property, out of range, `-1`) | choosing › a selected-index attribute wins …; setting selectedIndex …; semantics › :state(empty); children › selectedIndex follows |
| `selectedItems`, `items`                                  | semantics › renders only the chosen item; ignores template, script, and style                                                      |
| `random`                                                  | choosing › chooses at random with `random`; API › a random that returns 1, a negative, or NaN                                      |
| `next()`                                                  | choosing › sequence … next() moves on; next() before the first choice does nothing; setting selectedIndex … fires nothing          |
| `play()` / `pause()`                                      | rotation › play() overrides focus and hover pausing; pause() stops it; neither fires events                                        |
| `minnow-select` initial (J2)                              | first-choice event › the three tests                                                                                               |
| `minnow-select` rotation                                  | rotation › each tick shows the next set … fires minnow-select with cause rotation                                                  |
| `minnow-select` not for code changes; not cancelable      | choosing › setting selectedIndex … fires nothing; API › choosing again after a shown item is removed fires nothing; not cancelable |
| Slot: empty, one item                                     | semantics › :state(empty); rotation › never rotates … when every item is already shown                                             |
| Part `base`                                               | scaffold; entrance animation › draws nothing of its own                                                                            |
| `:host([hidden])`                                         | API › the hidden attribute hides the element and its items                                                                         |
| `:host([autoplay])`                                       | entrance animation › draws nothing of its own … with or without autoplay                                                           |
| `:state(empty)` / `:state(playing)` / `:state(entering)`  | semantics › :state(empty); rotation tests; entrance animation › :state(entering) tests                                             |
| Tokens                                                    | entrance animation › the first choice …from the tokens; the duration token; travels from the distance token; easing fallback       |
| Children changing; reconnection                           | children changing › the three tests; first-choice event › not again on reconnection                                                |
| Form behavior (not associated; the limit)                 | semantics › known limit: a required field in an unchosen item still blocks the form                                                |
| axe: every state and variant                              | semantics › axe with links; rotation › axe rotating and paused; API › axe with several items, no items, every mode, mid-entrance   |

### Stage 8: documentation (2026-12-06)

- `random-content.docs.md`: usage, when to use it, twelve live examples (a tip, `count`, inline,
  modes with a page's "Show another" button and status region, every `animation` value,
  `autoplay` with the page's pause button after the element, `selected-index`, `minnow-select`
  with the late-listener fallback, the `:not(:defined)` recipe, `:state(empty)`, right-to-left,
  tokens), keyboard, API summary, accessibility notes, known limits, and do / don't.
- The autoplay example's button is the recipe the Stage 5 test runs, waiting for the element to be
  defined before reading `playing`.
- Site: `components.mjs` entry (group Content), an illustration, the home page count (36), the
  `minnow/random-content` package export, a changeset, and the backlog row. JSDoc was already
  complete; the manifest is regenerated and the site's API section comes from it.
- `npm run docs:build`: 52 pages, no errors. On the built page (Chromium), every example renders
  one choice with only the chosen items laid out; the buttons, the animation picker, and the pause
  button work; the empty example's box is hidden through `:state(empty)`; the event log reads
  "initial: item 0"; no console errors (measured).

### Fix after Stage 8: hover pausing (2026-12-06)

Reported: the docs' autoplay example read "Pause" but never changed. Cause: the hover pause
started on `pointerenter`, which the browser also sends when content scrolls under a pointer that
stays still (and `:hover` then matches), so a pointer left where the item scrolled in paused
rotation with nobody pointing at it. The item's line runs the full width of its box, so that is
likely. Hovering now starts on a `pointermove` over the element (not touch) and ends on
`pointerleave`, in `src/internal/rotation.ts`, so Carousel gets the same fix. Test: "an item laid
out under a pointer that stays still doesn't pause rotation; moving it does" (fails in all three
engines with `pointerenter`); 63 Random Content and 62 Carousel tests pass. Checked on the built
docs page in the browser pane: rotation continues with the pointer resting over the scrolled-in
item, and pauses when the pointer moves over it (measured).

## Stage 10 checklist, dry run (2026-12-06)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review. Checks re-run
for it on 2026-12-06: `npm test` (Chromium 2478 and WebKit 2478 passed; Firefox 2473 passed, 5
skipped by the background-tab drag rule), typecheck, lint (only the two `.impeccable` files and
`comparison-example.html`, not this component's), `docs:manifest` (regenerates identically),
`docs:build` (52 pages), `build:cdn` and `check:cdn` (every check passed), and `build:types` and
`check:types` (every check passed after the fix below).

| Checklist item (CLAUDE.md section 8)                                                | Status   | Evidence or gap                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spec links the APG pattern; deviations listed with reasons                          | Met      | No APG pattern: links Carousel for the rotation rules (section 3.1's rule); Deviations lists the page-owned pause control (decision N), placed after the element (amended 2026-12-06), and what it doesn't do                                                                  |
| Visual spec approved; the built styles match it, or differences are recorded in it  | Met      | `random-content.visual.md` approved 2026-12-06; Stage 6 recorded that the built styles match (nothing drawn of its own; entrance directions tested in both directions)                                                                                                         |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met      | No role and nothing written on the host or the items; unchosen items left out of a manual slot. Chromium's tree via CDP (Playwright probe, re-run in Stage 7): only the chosen item is in the tree. The one write is decision C's temporary `tabindex="-1"`, removed on `blur` |
| Every APG key is implemented and tested                                             | Met      | No keys of its own (spec, Keyboard); Tab reaching only the shown items' controls is tested in three engines                                                                                                                                                                    |
| Focus is visible, never lost, and restored where required                           | Met      | Focus pauses rotation; a change from code that hides the focused item moves focus to the new item's control, else the item (decision C, amended), tested in three engines; no focus ring of its own to draw                                                                    |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met      | axe with links, rotating and paused, several items, no items, each mode, and mid-entrance, in three engines. No `variant` (decision: behavior attributes only)                                                                                                                 |
| Screen reader results recorded for the full matrix                                  | **Open** | Stage 9: the plan, S1–S15, the cross-browser table, and `random-content-example.html` are ready; every result cell is empty, and the page still needs one check that it renders (the build agent couldn't serve it)                                                            |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met      | Three animation tokens with motion and space fallbacks; one part (`base`); forced colors: nothing drawn; RTL: `fade-start` / `fade-end` tested both ways; reduced motion: no entrance, rotation starts paused (tested)                                                         |
| Works in plain HTML with no framework; form behavior tested                         | Partly   | Not form-associated (decided at Stage 2); the form limit (a `required` field in an unchosen item) is tested and documented. `check:cdn` loads the no-build files in three engines; the plain-HTML test page is run in Stage 9                                                  |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met      | Every public item in `custom-elements.json`; twelve docs examples covering each mode, every animation value, autoplay with the page's pause button, `selected-index`, the event, the no-JS rule, the empty state, RTL, and tokens; checked on the built site                   |
| No breaking change without a changelog entry                                        | Met      | New component: `.changeset/random-content.md` (minor). Carousel's hover change (now on `pointermove`): `.changeset/rotation-hover.md` (patch); its 62 tests pass unchanged; its spec notes the shared code                                                                     |
| Section 5 updated with any new difficulty                                           | Met      | A Random Content row (Stages 4–6 findings, decision C, the Web Animations notes, hover on `pointermove`); the Carousel row names the shared `rotation.ts`; section 3.6's exception and section 9's row 49 were applied earlier                                                 |

**Pre-existing, not from this component (fixed 2026-12-06):** `check:types` failed 5 checks
because the generated `dist/types/elements.d.ts` imported `File` and `FileList` from the package
index. They come from File Upload's types, and `scripts/build-types.mjs`'s `BUILT_IN` list didn't
name them; the committed manifest already had those references. Both are now in `BUILT_IN`, and
`check:types` passes every check (React, Preact, Solid, Vue, Svelte, editor data; changeset
`types-file-builtins.md`).

**Also open for the reviewer to accept** (departures from the approved API, recorded in Stages
3–8): `resetRandomContentWarnings()` is exported (tests only, as other components' reset
helpers); the `rotationTick` test hook is re-exported from the component module (as Carousel's);
decision C's fallback focuses the new item with a temporary `tabindex`, not the host (approved
2026-12-06); `sequence` after a `count` change steps on from the items shown (Stage 7 fix); hover
pausing starts on `pointermove` (fix after Stage 8, shared with Carousel).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-06 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `random-content-example.html` in the repository root was generated on 2026-12-06 from the
   twelve examples in `random-content.docs.md`, in order (script: `gen-random-content-page.py` in
   the session scratchpad), plus five test sections: T1 rotating links, T2 and T3 focus moving
   after a change from code (decision C), T4 unshown links, words, and lazy images (inserted after
   the element is defined), and T5 a native paragraph as the inline baseline. Each section has an
   `<h2>` label; "Start here" and "End here" fields give Tab fixed ends. Everything is inline, so
   the page needs no network. The build agent couldn't serve this page (starting a local server
   was refused in its session), so open it once and check that every section renders; the twelve
   examples were checked on the built docs site, and the page parses with no unclosed tags or
   duplicate IDs.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/random-content-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing. Most examples choose at random, so the text you hear
   differs from load to load: record what was said, and check that it is one item only.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Random Content adds no role, so
most rows check what is missing as much as what is read. A row passes when only the shown items
are read and focus behaves as written. Extra or wrong includes:

- any unshown item read, listed (links list, rotor, elements list), or reachable by Tab
- a role, group, or name read for the element itself ("minnow random content", "group")
- the sentence in "inline" broken into separate lines where the T5 baseline reads as one
- anything announced when automatic rotation changes the item (it must be silent)
- focus lost (to the page or nowhere) after T2 or T3

### Scenarios (same for every pairing)

| #   | Element (section)                                      | Must convey                                                                                                                                                                         |
| --- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": read from its heading (browsing)            | The "Did you know?" complementary landmark and heading, then exactly one tip; no other tip                                                                                          |
| S2  | "count": read the list                                 | A list "Featured makers" with 3 items, and only those three names                                                                                                                   |
| S3  | "inline", then T5: read each line                      | "Today's featured color is <color>." as one line, the same as T5's "… is coral."                                                                                                    |
| S4  | "sequence": press "Show another fact" twice            | Each press announces the new fact once (the page's polite status), with no other text                                                                                               |
| S5  | "animation": choose "fade-start"; "Show another quote" | Nothing announced for the change (no status here); browsing then reads the new quote only, at full text during or after the fade                                                    |
| S6  | "autoplay": read the box; stay 15 s; press "Pause"     | One item read; nothing spoken while it rotates; "Pause", button; after pressing, the button reads "Play" (spoken now or on re-read)                                                 |
| S7  | "selected-index": read it                              | "Good evening." only                                                                                                                                                                |
| S8  | "events": read the log line                            | "initial: item <n>, “<greeting>”" matching the greeting shown above it                                                                                                              |
| S9  | "no-js", then "empty": read each                       | "no-js": one item; "empty": only the paragraph "The box below is hidden…", no empty quotation                                                                                       |
| S10 | "rtl": read the box; press the Arabic button           | One Arabic tip (Arabic voice if installed); the button's Arabic name; nothing announced for the change                                                                              |
| S11 | T1: Tab to the link; wait 6 s; Tab to "Pause"          | The shown guide link (one of alpha / bravo / charlie), link; after 6 s focus is still on the same link (rotation paused); then "Pause", button                                      |
| S12 | T2: activate the link; wait 3 s                        | Focus moves to "Echo: focus landed here", link, and it is announced                                                                                                                 |
| S13 | T3: activate the link; wait 3 s                        | Focus moves to the paragraph and "Golf: this paragraph has focus now." is announced; focus is not lost                                                                              |
| S14 | T4: links list / rotor / elements list                 | Of the T4 links, only "Hotel link"; T1 shows one guide link; T2 and T3 one link each. Image "Hotel: a blue square" when browsing T4; no "India" or "Juliet"                         |
| S15 | Tab from "Start here" to "End here"                    | 11 stops: Show another fact; Animation; Show another quote; Pause; نصيحة أخرى; Show another; T1's link; T1's Pause; T2's link; T3's link; Hotel link (Safari: with the Tab setting) |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. In browse mode, `H` moves to each section's
heading and `Down Arrow` reads on; `Tab` moves between controls; `Insert+F7` opens the elements
list (links).

| #   | Steps                                                                        | Actual announcement | Result |
| --- | ---------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `H` to "Example: default"; `Down Arrow` through it                           |                     |        |
| S2  | `H` to "Example: count"; `L` to the list; `Down Arrow` through it            |                     |        |
| S3  | `H` to "Example: inline", `Down Arrow`; then the same in T5                  |                     |        |
| S4  | `Tab` to "Show another fact"; `Enter` twice                                  |                     |        |
| S5  | Choose "fade-start" in Animation; `Tab` to "Show another quote"; `Enter`     |                     |        |
| S6  | `H` to "Example: autoplay"; `Down Arrow`; wait 15 s; `Tab` to Pause, `Enter` |                     |        |
| S7  | `H` to "Example: selected-index"; `Down Arrow`                               |                     |        |
| S8  | `H` to "Example: events"; `Down Arrow` to the log                            |                     |        |
| S9  | `H` to "Example: no-js", `Down Arrow`; then "Example: empty"                 |                     |        |
| S10 | `H` to "Example: rtl", `Down Arrow`; `Tab` to the button, `Enter`            |                     |        |
| S11 | `H` to T1; `Tab` to the link; wait 6 s; `Tab`                                |                     |        |
| S12 | `Tab` to T2's link; `Enter`; wait 3 s                                        |                     |        |
| S13 | `Tab` to T3's link; `Enter`; wait 3 s                                        |                     |        |
| S14 | `Insert+F7`, Links; then `H` to T4 and `Down Arrow` through it               |                     |        |
| S15 | Click "Start here"; `Tab` repeatedly to "End here"                           |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row). `VO` = `Control+Option`;
`VO+Cmd+H` moves to the next heading, `VO+Right Arrow` reads on, `VO+U` opens the rotor.

| #   | Steps                                                             | Actual announcement | Result |
| --- | ----------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Cmd+H` to "Example: default"; `VO+Right Arrow` through it     |                     |        |
| S2  | `VO+Cmd+H` to "Example: count"; `VO+Right Arrow` through the list |                     |        |
| S3  | `VO+Right Arrow` through "inline", then T5                        |                     |        |
| S4  | `Tab` to "Show another fact"; `VO+Space` twice                    |                     |        |
| S5  | Choose "fade-start"; `Tab` to "Show another quote"; `VO+Space`    |                     |        |
| S6  | Read the "autoplay" box; wait 15 s; `Tab` to Pause; `VO+Space`    |                     |        |
| S7  | `VO+Right Arrow` through "selected-index"                         |                     |        |
| S8  | `VO+Right Arrow` to the "events" log                              |                     |        |
| S9  | `VO+Right Arrow` through "no-js", then "empty"                    |                     |        |
| S10 | Read "rtl"; `Tab` to the button; `VO+Space`                       |                     |        |
| S11 | `Tab` to T1's link; wait 6 s; `Tab`                               |                     |        |
| S12 | `Tab` to T2's link; `VO+Space`; wait 3 s                          |                     |        |
| S13 | `Tab` to T3's link; `VO+Space`; wait 3 s                          |                     |        |
| S14 | `VO+U`, Links; then `VO+Right Arrow` through T4                   |                     |        |
| S15 | Click "Start here"; `Tab` repeatedly to "End here"                |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap to
activate; the rotor (two-finger turn) to Headings or Links, then swipe down. There is no Tab:
S15 is "n/a", and S11 is done by swiping to the link (VoiceOver focus may not be DOM focus, so
also record whether rotation stops while VoiceOver is on the link).

| #   | Steps                                                                         | Actual announcement | Result |
| --- | ----------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Rotor Headings to "Example: default"; swipe right through it                  |                     |        |
| S2  | Swipe through "count"                                                         |                     |        |
| S3  | Swipe through "inline", then T5                                               |                     |        |
| S4  | Swipe to "Show another fact"; double-tap twice                                |                     |        |
| S5  | Choose "fade-start"; swipe to "Show another quote"; double-tap                |                     |        |
| S6  | Swipe to the "autoplay" item; wait 15 s; swipe to Pause; double-tap           |                     |        |
| S7  | Swipe through "selected-index"                                                |                     |        |
| S8  | Swipe to the "events" log                                                     |                     |        |
| S9  | Swipe through "no-js", then "empty"                                           |                     |        |
| S10 | Swipe through "rtl"; double-tap the button                                    |                     |        |
| S11 | Swipe to T1's link; wait 6 s (does the link stay, and does VoiceOver follow?) |                     |        |
| S12 | Double-tap T2's link; wait 3 s                                                |                     |        |
| S13 | Double-tap T3's link; wait 3 s                                                |                     |        |
| S14 | Rotor Links, swipe down through them; swipe through T4                        |                     |        |
| S15 | n/a on touch (record "n/a")                                                   |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check               | How to check                                                                                                                                                                                                      | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering           | Every section shows one choice (three in "count", in a row); no item flashes before the choice on a normal reload; light and dark themes                                                                          |        |      |         |                |              |
| Choice              | Reloading changes the tip in "default" and the makers in "count" from time to time; "sequence" always starts with the octopus fact; "selected-index" always shows "Good evening."                                 |        |      |         |                |              |
| Rotation            | "autoplay" changes about every 6 s with a short fade; T1 about every 3 s                                                                                                                                          |        |      |         |                |              |
| Hover               | Moving the mouse onto the "autoplay" item stops it changing; moving off resumes it. Then park the mouse mid-page and scroll with the wheel until the item is under it without moving the mouse: it keeps changing |        |      |         |                |              |
| Focus               | T1: Tab to the link: it stops changing until you Tab away                                                                                                                                                         |        |      |         |                |              |
| Pause button        | "autoplay": Pause stops it and reads "Play"; Play starts it again, even with the mouse over the item                                                                                                              |        |      |         |                |              |
| Hidden tab          | Switch to another tab for 15 s and back: the item hasn't jumped through several changes                                                                                                                           |        |      |         |                |              |
| Reduced motion      | With "Reduce motion" on (OS setting) and a reload: "autoplay"'s button reads "Play" and nothing rotates until it's pressed; "Show another quote" changes without a fade                                           |        |      |         |                |              |
| Entrance animations | "animation": each value fades in; fade-up from below, fade-down from above, fade-start from the left, fade-end from the right; "rtl": the Arabic tip comes in from the right                                      |        |      |         |                |              |
| Focus moves         | T2: after 3 s the focus ring is on "Echo"; T3: after 3 s the paragraph has focus (a ring, if the browser draws one for script focus) and Tab continues from there                                                 |        |      |         |                |              |
| Find in page        | Find "quokkahotel": found. Find "quokkaindia" and "quokkajuliet": not found (Safari: also check that nothing scrolls to a hidden item)                                                                            |        |      |         |                |              |
| Lazy images         | Developer tools, Network, reload, scroll to the end: no request for `random-content-should-not-load.png`                                                                                                          |        |      |         |                |              |
| Without JavaScript  | Turn off JavaScript and reload: each example shows only its first item (the "no-js" rule); T4 shows nothing (it is inserted by script)                                                                            |        |      |         |                |              |
| Touch               | iOS, VoiceOver off: scrolling the page with a finger over "autoplay" doesn't stop it; tapping the item doesn't stop it. Others: "n/a"                                                                             |        |      |         |                |              |
| Forced colors       | Windows: a Contrast theme. Nothing is drawn by the element; check the items and buttons stay readable. Others: record "n/a"                                                                                       |        |      |         |                |              |
| 200% zoom / reflow  | Zoom to 200%, and separately narrow the window to 320 CSS px: items wrap and nothing overflows sideways; "count"'s three items wrap to new lines                                                                  |        |      |         |                |              |

Defects and workarounds: <list, or "none">
