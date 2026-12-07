# `minnow-alert` specification

**Status:** Stage 8 done (docs page with eight runnable examples; on the docs site); Stage 9 next
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"): all ten Reviewer
decisions, A–J, as recommended.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Alert Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) (fetched
  2026-11-29; no date on the page). An alert is a brief, important message that gets attention
  without interrupting the user's task.
- Example read: [Alert Example](https://www.w3.org/WAI/ARIA/apg/patterns/alert/examples/alert/)
  ("Page last updated: 20 January 2026", fetched 2026-11-29). A button inserts text into a
  `div role="alert"` that is already on the page; the role table calls it "the container where
  alert content will be added or updated". Its source wasn't read (**verify** that the container
  starts empty).
- Reference: [MDN, ARIA alert role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/alert_role)
  (fetched 2026-11-29; last modified 28 September 2026).
- Native element: none. HTML has no alert element; `role="alert"` (implicitly
  `aria-live="assertive"` and `aria-atomic="true"`) is the only way.
- CLAUDE.md section 5: the Copy Button row (a live region inside a shadow root; clear, then set
  one frame later). Backlog: Alert establishes the shared live-region announcement that Alert
  Dialog and Carousel reuse.

### What the pattern says

| Topic                | APG and MDN                                                                                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role                 | `alert`, on the element that holds the message; no states or properties. Implicit `aria-live="assertive"`, `aria-atomic="true"`                                              |
| Keyboard             | Not applicable                                                                                                                                                               |
| Focus                | Must not move focus; the alert doesn't need to be focusable                                                                                                                  |
| Content              | Text only; no links or buttons (MDN). For a message the user must respond to, use `alertdialog`                                                                              |
| Timing               | Don't make alerts disappear automatically (WCAG 2.2.3); frequent alerts hurt (WCAG 2.2.4)                                                                                    |
| When it's announced  | When content is added to, or revealed inside, an element that already has the role. An element inserted with its message already inside is generally **not** announced (MDN) |
| At page load         | Alerts present before load completes aren't announced; MDN says not to use the role for content shown on load                                                                |
| Less urgent messages | `role="status"` (polite) instead                                                                                                                                             |

## Section 5 rows that apply

| Row                | What it means here                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Copy Button        | A live region in or behind a shadow root may not be announced by every screen reader; the same message twice may be announced once. Reuse clear-then-set a frame later |
| All (testing)      | Live-region announcements can't be tested automatically: Chromium's tree via CDP shows the live properties; Stage 9 records what each screen reader says               |
| Forced colors      | Shadows and background tones disappear: variants need a border and an icon, not color alone                                                                            |
| All (docs tooling) | The role is set in a module-level function                                                                                                                             |

## Deviations

| Decision                                                                            | Reason                                                                                                                                                    | Source             |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| An inserted alert is announced: its content is revealed one frame after it connects | Decision D. Authors usually add a whole alert element with its message; MDN says that isn't announced. Revealing the content inside an existing alert is  | MDN                |
| A `polite` option that uses `role="status"`                                         | Decision B. Most messages ("Saved") aren't urgent; MDN recommends status for them. One component for both keeps the look consistent                       | MDN                |
| A visible box with a variant, icon, and optional heading                            | Decisions F–H. The APG defines only the role; Minnow adds a consistent, themed message box                                                                | Product            |
| No dismiss button and no timeout in this version                                    | Decision I. The APG warns against automatic dismissal; a close button needs a focus target after the alert is gone, which authors know better than Minnow | APG; CLAUDE.md 3.5 |

## Roles, states, and properties

| Item           | Value(s)                                                                   | Set on                                              | Driven by              | Requirement |
| -------------- | -------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------- | ----------- |
| Role           | `alert` (default), or `status` with `polite`                               | Host, through `ElementInternals` (`internals.role`) | `polite` (decision B)  | APG; MDN    |
| Live behavior  | Implicit: assertive and atomic for `alert`, polite and atomic for `status` | Host (implicit from the role)                       | The role               | ARIA        |
| Content        | The heading and message, as text                                           | Light DOM, in the `heading` and default slots       | Author                 | APG         |
| Icon           | Decorative, hidden from screen readers                                     | Shadow `<span part="icon" aria-hidden="true">`      | `variant` (decision G) |             |
| Focusability   | None                                                                       | Host                                                | Never focusable        | APG         |
| Host semantics | No `role` / `aria-*` attributes on the host                                | Host                                                | CLAUDE.md 3.3          |             |

## Keyboard

Not applicable: the alert has no keys and is never focused. Links or buttons an author puts
next to it are ordinary page controls.

## Focus rules

- The alert never takes or moves focus, when it appears or when its content changes.
- No built-in control can be focused inside it (decision I), so nothing can lose focus when it's
  removed. The docs tell authors who add a dismiss control of their own where to move focus.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                                                       | Mitigation                                                                                                                                                                                                   | Status     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| new                             | A live-region role set through `ElementInternals`: do browsers treat the host as a live region (live, atomic) and send announcements for its light-DOM children? | Stage 4 reads Chromium's tree via CDP for `live="assertive"` / `atomic`; Stage 9 records announcements in every pairing. Fallback: a shadow `<div role="alert">` around the slots (decision C's alternative) | **verify** |
| Copy Button                     | Revealing content inside an existing live region announces it; inserting a populated element doesn't                                                             | Decision D: the content wrapper is hidden on connect and shown one frame later; tested in the DOM, announced in Stage 9                                                                                      | **verify** |
| new                             | Alerts in the initial page markup would be announced by the reveal on load, against MDN's advice                                                                 | Decision D: an alert connected while the document is still loading is shown at once, with no reveal                                                                                                          | Designed   |
| Copy Button                     | The same message twice may be announced once                                                                                                                     | `announce()` (decision E) hides and reveals the content again a frame later                                                                                                                                  | **verify** |
| new                             | Atomic regions re-read the whole alert, heading included, on any change                                                                                          | Intended (APG); the docs say to change the message, not to stream text into it                                                                                                                               | Designed   |
| new                             | No status hues exist: tokens have only gray and blue (the Ink theme)                                                                                             | Decision J: new global hues and semantic tone tokens, 4.5:1 checked in light and dark                                                                                                                        | Designed   |
| Forced colors                   | Tone backgrounds vanish                                                                                                                                          | A border in every variant (`CanvasText` in forced colors) and an icon whose shape differs per variant                                                                                                        | Designed   |

## Semantics placement decision

- **Branch B, no native element:** the role is set on the host through `ElementInternals`
  (`alert`, or `status` with `polite`), so the author's light-DOM content is directly inside the
  live region. No ARIA attributes on the host.
- The shadow root holds the icon (`aria-hidden`), the `heading` slot, and the default slot,
  inside a wrapper that decision D hides for one frame after an insertion.
- No IDREFs.

## API

### Properties and attributes

| Property  | Attribute | Type                                           | Default  | Reflects | Description                                                                                        |
| --------- | --------- | ---------------------------------------------- | -------- | -------- | -------------------------------------------------------------------------------------------------- |
| `variant` | `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` | Yes      | The tone: color, border, and icon. Visual only; put the meaning in the text (decision F)           |
| `polite`  | `polite`  | `boolean`                                      | `false`  | Yes      | Uses `role="status"`, which waits for the screen reader to finish, instead of `alert` (decision B) |

Methods: `announce()` makes screen readers read the current content again, for example when the
same message happens twice (decision E).

Not included: a dismiss button, a timeout, actions, `alertdialog` (its own backlog row).

### Events

None. An alert has no user actions.

### Slots

| Slot      | Purpose                                                                    |
| --------- | -------------------------------------------------------------------------- |
| (default) | The message. Text only: no links or buttons (MDN)                          |
| `heading` | An optional short title, shown in the strong weight. Read with the message |
| `icon`    | Replaces the variant's icon. Give it `aria-hidden="true"`                  |

### Parts

| Part      | Element  | Description                                                 |
| --------- | -------- | ----------------------------------------------------------- |
| `base`    | `<div>`  | The box                                                     |
| `icon`    | `<span>` | The icon, hidden from screen readers                        |
| `content` | `<div>`  | The heading and message (hidden for one frame on insertion) |
| `heading` | `<div>`  | Wraps the `heading` slot; hidden when empty                 |
| `message` | `<div>`  | Wraps the default slot                                      |

### Tokens

Component tokens, each with a semantic fallback per variant:

| Component token               | Semantic fallback                       | Used for      |
| ----------------------------- | --------------------------------------- | ------------- |
| `--minnow-alert-bg`           | `--minnow-color-<tone>-bg` (decision J) | Background    |
| `--minnow-alert-fg`           | `--minnow-color-<tone>-fg`              | Text          |
| `--minnow-alert-border-color` | `--minnow-color-<tone>-border`          | Edge          |
| `--minnow-alert-icon-color`   | `--minnow-color-<tone>-icon`            | Icon          |
| `--minnow-alert-radius`       | `--minnow-radius-box`                   | Corners       |
| `--minnow-alert-padding`      | `--minnow-space-4`                      | Inner spacing |
| `--minnow-alert-gap`          | `--minnow-space-3`                      | Icon to text  |

- **Motion:** none; the one-frame reveal isn't animated.
- **Forced colors:** a `CanvasText` border; the icon in `CanvasText`.
- **RTL:** logical properties; the icon at the inline start.

### Form behavior

- Form-associated: **no**.

## Stage 3 results (2026-11-29)

- **Files:** `alert.ts`, `alert.styles.ts` (host display and `[hidden]`), and `alert.test.ts`.
- **Exports:** `src/index.ts` exports `MinnowAlert` and the `MinnowAlertVariant` type;
  `package.json` has an `./alert` export.
- **Class:** `variant` (`'info'`, reflects) and `polite` (`false`, reflects); an `announce()`
  stub for Stage 5; an empty render. JSDoc stubs list the three slots and five parts, and the
  manifest picks them up.
- **Tests (2):** registration and defaults, with nothing on the host and no `tabindex`;
  attributes read and reflected. Pass in Chromium, Firefox, and WebKit; typecheck, lint, and
  build pass.

## Stage 4 results (2026-11-29)

**Built** (`alert.ts`):

- **Role:** `alert`, or `status` with `polite`, set on the host through `ElementInternals`
  from a module function, and updated when `polite` changes.
- **Structure:** `<div part="base">` holding the icon (`<span part="icon" aria-hidden="true">`
  with the `icon` slot and a built-in 16px icon per variant, each a different shape; an unknown
  variant draws the info icon) and `<div part="content">` with the heading wrapper (hidden when
  the slot is empty) and the message wrapper.
- **The reveal (decision D):** connecting after the page has loaded hides `part="content"`
  (`hidden`) and shows it again two frames later (one frame to render the hidden state, one to
  reveal). Connected while the document is loading, it is shown at once.
- **`announce()` (decision E):** runs the same reveal; a newer call supersedes an older pending
  one; does nothing while disconnected. Built here rather than in Stage 5, since it is how the
  alert's semantics are delivered. Stage 5 has no keys to build.

**Chromium's accessibility tree, via CDP** (generic nodes omitted), next to a native
`<div role="alert">` for reference:

```text
alert live="assertive" atomic=true relevant="additions text"      (minnow-alert, danger)
  StaticText "Couldn’t save"
  StaticText "Check your connection and try again."
status live="polite" atomic=true relevant="additions text"        (minnow-alert polite)
  StaticText "Saved."
alert live="assertive" atomic=true relevant="additions text"      (native reference)
  StaticText "Native reference alert."
```

- The **verify** item "does a live role set through `ElementInternals` make the host a live
  region" holds in Chromium: the properties match the native element's. The icon isn't in the
  tree. Whether each screen reader announces the reveal and `announce()` is Stage 9.

**Tests (9 new, 11 in the file):** the role and its switch with `polite`; the icon hidden, the
heading shown or hidden; a different icon per variant and the fallback; a slotted icon; the
reveal after load; no reveal while loading (by stubbing `document.readyState`); `announce()`,
including a superseded call and a disconnected element; never focusable, nothing on the host;
axe for every variant, polite, and with a heading. All pass in Chromium, Firefox, and WebKit;
the full suite is 815 in each engine.

## Stage 5 results (2026-11-29)

The APG lists no keyboard interaction for an alert, so there is nothing to build; this stage
tests the focus rules.

| Focus rule                                   | Test                                                                                                 |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Never moves focus when it appears or changes | appearing, changing (text, `variant`, `polite`), and `announce()` never move focus                   |
| Never focusable                              | is never focusable (Stage 4); is not a Tab stop: Tab moves from the field before it to the one after |
| No keys of its own                           | Escape, Enter, and Space pressed elsewhere do nothing to it                                          |

3 new tests, 14 in the file, passing twice in Chromium, Firefox, and WebKit.

## Stage 6 results (2026-11-29)

**New tokens (decision J)** in `src/tokens/tokens.css`:

- **Global:** red, amber, and green scales (50, 100, 300, 400, 600, 700, 900, 950). The blue
  scale's comment now says Ink uses it for the info tone.
- **Semantic, in the light, dark, and system-dark blocks:**
  `--minnow-color-{info,success,warning,danger}-{bg,fg,border,icon}`. Light: the 50 step behind
  the neutral text color, a 600 border, a 700 icon. Dark: the 950 step behind the light text
  color, a 300 border and icon. Info uses blue.
- **Contrast** (computed before writing, then asserted in tests): text 15:1 or more on every
  tone; icons 6.7:1 or more on their backgrounds; borders 5.4:1 or more against the page, in
  both themes.

**Styles** (`alert.styles.ts`):

- Each variant maps private `--_minnow-alert-tone-*` properties to its tone tokens; the
  component tokens win; an unknown variant uses info.
- The box: tone background and text, a one-line border, `--minnow-radius-box`, padding and gap.
  The icon (16px) sits in a one-line-tall box, so it lines up with the first line of text. The
  heading is in the strong weight.
- **Forced colors:** the border and icon in `CanvasText`. **RTL:** the icon at the inline start.
  **Motion:** none.

**Checked in the browser pane** (light and dark): four distinct tints, each with its own icon
shape; headings read clearly; a long message wraps under the heading with the icon on the first
line.

**Tests (7 new, 21 in the file):** each variant's tone tokens; 4.5:1 text and 3:1 icon and
border for every variant in light and dark; token overrides and the unknown-variant fallback; the
heading weight and the icon's line alignment; RTL; no motion; forced colors. One test fix: the
icon's height was first compared with a computed `line-height`, which is `normal` on the test
page, so it now compares with the one-line heading's height. All pass twice in Chromium,
Firefox, and WebKit.

## Stage 7 results (2026-11-29)

**Gaps found by mapping the spec to the tests, now covered (7 tests, 28 in the file):**

- A heading added later shows; removed, it hides.
- An alert moved to another place on the page is revealed, and so announced, again (for the
  docs).
- Removed while hidden for its reveal, it isn't left hidden.
- `announce()` during the first reveal ends with the content shown.
- Removing the `variant` attribute returns to info; `::part(icon)` can hide the icon.
- Several alerts at once each keep their own role.
- axe in the dark theme, RTL, with a custom icon, and while hidden for the reveal.

**One fix:** after the `variant` attribute was removed, the property read `null` (the alert
still looked like info). An attribute converter now maps a missing or unknown value to `info`,
as a native enumerated attribute reads its default (`input.type`); the attribute itself isn't
rewritten. Tested with removal and an unknown value.

**Test map:**

| Spec row                     | Tests                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| Role (`alert` / `status`)    | is an alert, or a status with polite; several alerts at once                             |
| Live behavior                | Chromium's tree via CDP (Stage 4); announcements in Stage 9                              |
| Content                      | renders the heading and message; a heading added later; empty heading hidden             |
| Icon                         | the icon hidden; a different shape per variant; a slotted icon; `::part(icon)`           |
| Focusability, host semantics | never focusable, nothing on the host; not a Tab stop; focus never moves (Stage 5)        |
| Decision D (reveal)          | inserted after load; loading; moved; removed while hidden                                |
| Decision E (`announce()`)    | hides then shows, newer call wins, disconnected does nothing; during the first reveal    |
| `variant`, `polite`          | defaults and reflection; tone tokens; unknown and removed values read and look like info |
| Styling (Stage 6)            | the 7 styling tests                                                                      |
| axe                          | every variant, polite, heading; dark, RTL, custom icon, while hidden                     |

All pass three times in Chromium, Firefox, and WebKit; the full suite is 832 in each engine.

## Stage 8 results (2026-11-29)

- **JSDoc:** checked against the regenerated manifest; both properties, `announce()`, the three
  slots, five parts, and seven custom properties are described.
- **`alert.docs.md`:** usage; alert, status, or something else; eight runnable examples
  (variants, inserting an alert when something happens, a polite status whose text changes, the
  same message again with `announce()`, removing an alert with focus moved first, a custom icon,
  RTL, tokens); the API; accessibility notes; known limits; do and don't.
- **Site:** a new "Feedback" sidebar group (Alert now; Alert Dialog and Meter later) between
  Overlays and Content; Alert left the planned list; the home page says "Thirteen built,
  nineteen planned". The generator and the keyboard map now accept a component with no keys:
  `keys: []` with a `noKeys` sentence, shown instead of a table. `npm run docs:build` passes.
- **Changeset:** `.changeset/alert.md` (minor), including the new tokens.
- **Checked in the browser pane:** every example renders; an inserted alert is hidden right
  after insertion and shown a few frames later, as is the retry alert after `announce()`; focus
  never moves; dismissing moves focus to the next link before removing the notice; the keyboard
  map shows Alert's sentence; no console errors.

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | APG Alert and its example, plus MDN's alert role (fetched 2026-11-29); four deviations with reasons and sources                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Host role (`alert` / `status`) through `ElementInternals` (branch B); the only ARIA in the shadow root is `aria-hidden` on the icon. Nothing on the host. Chromium's tree matches a native `role="alert"` (Stage 4)                                                                                                                                                                                                                                                                                                                                                              |
| Every APG key is implemented and tested                                             | Met         | The APG lists none; Stage 5 tests that the alert never takes focus, isn't a Tab stop, and ignores keys                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Focus is visible, never lost, and restored where required                           | Met         | Nothing in it can take focus; appearing, changing, `announce()`, and moving never move focus (Stages 5, 7). The dismiss recipe moves focus before removing                                                                                                                                                                                                                                                                                                                                                                                                                       |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 2 axe tests: every variant, polite, heading; dark, RTL, custom icon, and while hidden for the reveal                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan and test page are ready; every result cell is empty                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met (fixed) | Styles use tokens, except the icon box's `block-size: 1lh` (one line of text; a layout value, for the reviewer). Parts are on the generated page. After the dry run: the `tokens.css` header lists the 24 tone pairs (computed from the token values; lowest 3:1 pair 5.37:1), and `docs/theming.md` has rows for the status tones and for Dialog's `--minnow-color-backdrop` and `--minnow-size-dialog`                                                                                                                                                                         |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not a form control. The plain-HTML test page is run in Stage 9                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met (fixed) | Every public item is described; eight examples cover every variant, polite, a heading, insertion, `announce()`, removal, a custom icon, RTL, and tokens. **Found:** `custom-elements.json` was stale (missing the styles module after the Stage 6 edits); regenerated during the dry run (Correction, 2026-11-29, Breadcrumb Stage 8: this was judged by comparing the file's bytes, and the analyzer's module order turned out to vary between runs, so the file may only have been reordered, not stale. The config now sorts modules by path, so the comparison is reliable.) |
| No breaking change without a changelog entry                                        | Met         | `.changeset/alert.md` (minor), including the new tokens; nothing existing changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-11-29 after the diff was approved: a new Alert row after the Copy Button row (inserted alerts and the reveal, alerts at load, the `ElementInternals` live role measured via CDP, the `readyState` test stub)                                                                                                                                                                                                                                                                                                                                                        |

**Also open for the reviewer to accept:** `1lh` for the icon's box (Stage 6); a moved alert is
announced again (Stage 7, documented).

## Found later (2026-12-07, Toast Stage 4)

The reveal (decision D) now lives in `src/internal/live-reveal.ts` (`LiveRevealController`) and
the four icons in `src/internal/tone-icons.ts`, both shared with `minnow-toast`. No behavior or
API change; Alert's tests pass unchanged.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `alert-example.html` in the repository root was generated on 2026-11-29 from every example in
   `alert.docs.md`, in order. Each example has an `<h2>` label under the page's `<h1>`, and a
   "Start here" field at the top gives Tab a fixed starting point. If the docs examples change,
   regenerate it the same way. The build agent couldn't serve this page (local servers are
   blocked for it), so open it once and check that the buttons work; the same examples were
   checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/alert-example.html`.
4. Reload the page before each pairing.

### How to read "Expected"

This component is about announcements, so most rows are about what is spoken **without moving
the reading cursor**. Record what is actually spoken, and whether it interrupted other speech.
A row passes when every item in "Must convey" is announced and nothing extra or wrong is.
Extra or wrong includes:

- focus or the reading cursor moving to the alert
- the icon read (as "image", "graphic", or its shape)
- the message read twice for one change
- an alert in the page's original markup announced on load
- after the dismiss button, focus left on the page body

### Scenarios (same for every pairing)

| #   | Element (example)                                   | Must convey                                                                                                                              |
| --- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | Page load                                           | The page title and first content. The four "variants" alerts are **not** announced on their own                                          |
| S2  | Read the "variants" example with the reading cursor | Each alert's heading and message, e.g. "Update available, Version 2.4 is ready to install." "Alert" or "status" may be reported. No icon |
| S3  | "Save" button (insert)                              | Right after activating it, without moving: "Couldn't save: the server didn't respond. Try again in a minute." Focus stays on "Save"      |
| S4  | "Save" again                                        | The message is announced again (a new alert replaces the old one)                                                                        |
| S5  | "Sync now" (polite)                                 | "Last synced at …" with the current time, after any speech in progress finishes; focus stays on "Sync now"                               |
| S6  | "Sync now" again within the same minute             | Record whether anything is announced. The text doesn't change, so silence is expected; the docs point to `announce()`                    |
| S7  | "Try again" (announce), pressed twice               | "Still offline. Check your connection." each time; focus stays on "Try again"                                                            |
| S8  | "Dismiss"                                           | Focus moves to "Next link on the page", announced as a link; the notice is gone from the page                                            |
| S9  | Read the "icon" example                             | "You have 3 new notifications." The bell icon is not read                                                                                |
| S10 | Read the Arabic example                             | "تم حفظ التغييرات." (in Arabic, if an Arabic voice is installed)                                                                         |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. For S3–S8, click "Start here" and Tab to the
button; activate it with `Enter` and don't move afterwards.

| #   | Steps                                                           | Actual announcement | Result |
| --- | --------------------------------------------------------------- | ------------------- | ------ |
| S1  | Load the page; listen                                           |                     |        |
| S2  | `Ctrl+Home`; `Down Arrow` through the "variants" example        |                     |        |
| S3  | `Tab` to "Save"; `Enter`; wait                                  |                     |        |
| S4  | `Enter` again; wait                                             |                     |        |
| S5  | `Tab` to "Sync now"; `Enter`; wait                              |                     |        |
| S6  | `Enter` again within the same minute; wait                      |                     |        |
| S7  | `Tab` to "Try again"; `Enter`; wait; `Enter`; wait              |                     |        |
| S8  | `Tab` to "Dismiss"; `Enter`                                     |                     |        |
| S9  | `NVDA+Space` to browse mode; `Down Arrow` to the "icon" example |                     |        |
| S10 | `Down Arrow` to the Arabic example                              |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage", or Tab skips every button
(CLAUDE.md section 5, Button row). `VO` = `Control+Option`.

| #   | Steps                                                | Actual announcement | Result |
| --- | ---------------------------------------------------- | ------------------- | ------ |
| S1  | Load the page; listen                                |                     |        |
| S2  | `VO+Right Arrow` through the "variants" example      |                     |        |
| S3  | `Tab` to "Save"; `Return`; wait                      |                     |        |
| S4  | `Return` again; wait                                 |                     |        |
| S5  | `Tab` to "Sync now"; `Return`; wait                  |                     |        |
| S6  | `Return` again within the same minute; wait          |                     |        |
| S7  | `Tab` to "Try again"; `Return`; wait; `Return`; wait |                     |        |
| S8  | `Tab` to "Dismiss"; `Return`                         |                     |        |
| S9  | `VO+Right Arrow` to the "icon" example               |                     |        |
| S10 | `VO+Right Arrow` to the Arabic example               |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari (use
the computer's LAN address instead of `localhost`). Swipe right to move; double-tap to activate,
then wait without swiping.

| #   | Steps                                                    | Actual announcement | Result |
| --- | -------------------------------------------------------- | ------------------- | ------ |
| S1  | Load the page; listen                                    |                     |        |
| S2  | Swipe right through the "variants" example               |                     |        |
| S3  | Swipe to "Save"; double-tap; wait                        |                     |        |
| S4  | Double-tap again; wait                                   |                     |        |
| S5  | Swipe to "Sync now"; double-tap; wait                    |                     |        |
| S6  | Double-tap again within the same minute; wait            |                     |        |
| S7  | Swipe to "Try again"; double-tap; wait; double-tap; wait |                     |        |
| S8  | Swipe to "Dismiss"; double-tap                           |                     |        |
| S9  | Swipe to the "icon" example                              |                     |        |
| S10 | Swipe to the Arabic example                              |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                     | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each variant has its own tint, a border, and a differently shaped icon on the first line of text; headings are bold; light and dark themes (the page follows the system setting) |        |      |         |                |              |
| Insertion          | "Save" shows the danger alert below the button with no flicker you'd notice; "Try again" leaves the alert in place                                                               |        |      |         |                |              |
| Focus              | No button loses focus when an alert appears or changes; Tab never stops on an alert                                                                                              |        |      |         |                |              |
| Dismiss            | "Dismiss" removes the notice and the next link shows a focus ring                                                                                                                |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Every alert has a visible border and icon. Others: record "n/a"                                                     |        |      |         |                |              |
| RTL                | The Arabic alert's icon is on the right                                                                                                                                          |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: messages wrap, the icon stays on the first line, nothing is clipped, and the page doesn't scroll sideways          |        |      |         |                |              |
| Reduced motion     | Turn on the OS "reduce motion" setting: nothing changes (alerts never animate)                                                                                                   |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option (bold).

- **A. Scope.**
  - **Recommended:** a visible message box: a live role, a variant, an icon, and an optional
    heading. No dismiss button, no timeout, no actions.
  - Alternative: only the live region, unstyled, with no variants or icon.
- **B. Urgency.**
  - **Recommended:** `role="alert"` by default; a `polite` attribute switches to
    `role="status"` for messages that can wait ("Saved").
  - Alternative: `alert` only, with authors using `<minnow-copy-button>`-style status regions
    themselves for polite messages.
  - Alternative: a `live="assertive | polite"` attribute.
- **C. Where the role goes.**
  - **Recommended:** on the host through `ElementInternals` (CLAUDE.md 3.3, branch B), so the
    author's content is directly inside the live region. Verified via CDP in Stage 4.
  - Alternative: a shadow `<div role="alert">` around the slots, if a screen reader ignores
    the host's live role (the Stage 4 fallback).
- **D. Announcing an inserted alert.**
  - **Recommended:** when an alert connects after the page has loaded, its content wrapper is
    hidden and shown one frame later, so inserting a whole `<minnow-alert>` with its message is
    announced. Alerts in the initial page markup are shown at once and not announced (MDN).
  - Alternative: no reveal; authors must put an empty alert on the page first and add the
    message later (the APG example's way).
- **E. Announcing again.**
  - **Recommended:** content changes are announced by the browser (the host is the live
    region); an `announce()` method re-reveals the current content for a repeated message.
  - Alternative: no method; authors change the text themselves.
- **F. Variants.**
  - **Recommended:** `variant="info | success | warning | danger"`, visual only. The docs tell
    authors to put the meaning in the words ("Error: …"), since color and icon aren't read.
  - Alternative: a visually hidden prefix per variant ("Error:"), translatable through an
    attribute.
- **G. Icons.**
  - **Recommended:** a built-in decorative icon per variant, each a different shape (not color
    alone), replaceable through the `icon` slot and hideable with `::part(icon)`.
  - Alternative: no built-in icons.
- **H. Heading.**
  - **Recommended:** an optional `heading` slot, shown in the strong weight and read with the
    message. Not a real heading element, so it doesn't add to the page outline.
  - Alternative: no heading slot.
- **I. Dismissal.**
  - **Recommended:** none built in. The docs show removing an alert from the page, with focus
    moved first when it held a focused control.
  - Alternative: a `dismissible` close button that hides the alert and fires `minnow-dismiss`,
    moving focus to `document.body` or an author-given target.
- **J. Tone tokens.**
  - **Recommended:** add global red, amber, and green scales to `tokens.css`, and semantic
    `--minnow-color-{info,success,warning,danger}-{bg,fg,border,icon}` tokens in the light,
    dark, and system-dark blocks, each text pair at 4.5:1 and each border and icon at 3:1
    (measured in Stage 6). Info uses the existing blue.
  - Alternative: monochrome variants on the gray scale, distinguished only by icon and border
    weight, keeping the Ink palette to gray and blue.
