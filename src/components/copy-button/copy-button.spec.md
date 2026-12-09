# `minnow-copy-button` specification

**Status:** Stage 8 done; Stage 9 test plan written (screen reader and cross-browser tables below), waiting for the manual runs
**Approval:** Kelsey Jackson, 2026-11-29, in chat ("Approve as drafted"). This accepts all six
Reviewer decisions as recommended, and the CLAUDE.md changes that admit Copy Button (section 5
row, section 9 row 6).

**Amendment 2026-12-08 (Kelsey Jackson, in chat: "Yes, make it quiet"):** inside a
`<minnow-toolbar>`, Copy Button takes the toolbar's quiet look (toolbar.spec.md decision M): no
fill or edge at rest, the hover background on hover, 40px tall, and its icon drawn after the label
in the subtle text color (visual order only; the icon is `aria-hidden`). Through the toolbar's
package-internal `toolbarItem` hook, which sets `:state(in-toolbar)`. Component tokens still win.

Items marked **verify** were not confirmed by fetching the source or testing for this draft
(2026-11-29).

## APG pattern link

- Pattern: [Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/). A copy button is an
  ordinary button that performs one action. APG has no copy-button pattern, and the action adds
  no role, state, or key.
- What it adds to Button, none of which APG covers:
  - It reads text from an attribute or another element and writes it to the clipboard.
  - It shows success or failure for a short time.
  - It announces the result in a status live region, because nothing else tells a screen reader
    user that copying worked ([WCAG 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)).
- Native element: `<button type="button">` for the control. HTML has no copy element, and
  copying needs script either way.
- What the platform already does: the
  [Async Clipboard API](https://w3c.github.io/clipboard-apis/#async-clipboard-api)
  `navigator.clipboard.writeText()` writes text. It needs a secure context (HTTPS or localhost)
  and, in Firefox and Safari, a user activation such as a click (**verify** per engine). Inside
  an `<iframe>` it also needs the `clipboard-write` Permissions Policy (**verify**).

### Prior art

Copy buttons are common in docs sites, and most of them do not announce anything to screen
readers. Of the component libraries, Web Awesome (formerly Shoelace) has `<wa-copy-button>`
(cited from memory, **verify**):

- `value` and `from` attributes. `from` takes an ID, plus `id[attr]` and `id.prop` forms.
- Icon-only, with a tooltip showing "Copy", "Copied" or "Error".
- `wa-copy` and `wa-error` events.

Minnow keeps `value` and `from`, but leaves out the selector forms and the changing tooltip:

- Changing the tooltip changes the button's description while it has focus, and screen readers
  do not reliably announce that.
- An icon-only button with a tooltip label fails when the tooltip is not shown, for example on
  touch devices.

## Deviations

| Decision                                       | Reason                                                                                                                                                                                    | Source / evidence                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Adds a `role="status"` live region to a button | Button has no result message in APG; a copy that cannot be seen or heard fails WCAG 4.1.3                                                                                                 | WCAG 4.1.3                                 |
| The accessible name never changes to "Copied"  | Screen readers do not reliably announce a name change on the focused element; the status region announces the result instead. A changing name would also break label-in-name (WCAG 2.5.3) | APG Button: label must not change (toggle) |
| No toggle, submit, or reset behavior           | One action only. Use `minnow-button` for the others                                                                                                                                       |                                            |
| No `execCommand('copy')` fallback              | Deprecated and inconsistent; outside a secure context the button shows the error state with instructions to copy by hand                                                                  | Clipboard API spec                         |
| No `id[attr]` / `id.prop` forms of `from`      | Rare; set `value` from script instead. Keeps `from` a plain ID, like other IDREF attributes                                                                                               | Decision 4                                 |
| No reading from the clipboard                  | Reading needs a permission prompt and is a different control                                                                                                                              |                                            |

## Roles, states, and properties

| Item          | Value(s)                                                 | Set on                                       | Driven by (property / condition)                                                                | Requirement            |
| ------------- | -------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------- |
| Role          | `button`                                                 | Shadow `<button type="button">`              | Native                                                                                          | APG Button             |
| Name          | Default slot text; else `label`; else "Copy"             | Shadow `<button>` (content or `aria-label`)  | `label` → `aria-label`. With no text and no `label`, "Copy" and a once-per-page console warning | APG Button; WCAG 4.1.2 |
| Description   | The author's `<minnow-tooltip>` text, if any             | Shadow `<button>`, `ariaDescribedByElements` | `[ariaTarget]()` hook, as in Button                                                             | Description controller |
| Disabled      | `disabled`                                               | Shadow `<button disabled>`                   | `disabled`, or a disabled ancestor `<fieldset>` (decision 3)                                    | Native                 |
| Status        | empty; then `copied-label` or `error-label`; empty again | Shadow `<span role="status">`, after `base`  | A copy attempt; cleared after `feedback-duration`                                               | WCAG 4.1.3             |
| Icons         | Copy, check, alert                                       | Shadow, `aria-hidden="true"`                 | Feedback state                                                                                  | Decorative             |
| Custom states | `:state(copied)`, `:state(error)`                        | Host, `internals.states`                     | Feedback state, for styling only                                                                | CLAUDE.md section 4    |
| Host          | No `role` / `aria-*` attributes                          | Host                                         | CLAUDE.md 3.3                                                                                   |                        |

## Keyboard

From the APG Button keyboard table. Nothing is added.

| Key             | Action                                                     | Provided natively?             | Test                                                         |
| --------------- | ---------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------ |
| Enter           | Copies, then shows and announces the result                | Yes (`<button>` fires `click`) | Real Enter; the stubbed clipboard receives the text          |
| Space           | Same as Enter, on key up                                   | Yes                            | Real Space; same check                                       |
| Tab / Shift+Tab | Moves focus to and from the button; skipped while disabled | Yes                            | Compared with a native button in the same engine (section 5) |

## Focus rules

- Focusable element: the shadow `<button>`. The host never has `tabindex`.
- Focus stays on the button through the whole copy. The button is never disabled or re-rendered
  during feedback, so focus cannot be lost.
- Indicator: Button's `:focus-visible` ring and tokens.
- Clicking again during feedback copies again and restarts the timer. To make the same message
  announce again, the status text is cleared and then set again one frame later.

## Flagged risks

| Source (section 5 row or "new") | Difficulty                                                                                                                     | Mitigation                                                                                                                                                                                                                                                    | Status                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| new                             | A live region inside a shadow root: whether each screen reader announces it, and whether it must exist before its text changes | The region is rendered empty with the button, before any copy. Stage 4 reads Chromium's tree via CDP; Stage 9 records the announcement in every pairing. Fallback if a pairing stays silent: one shared light-DOM region per document                         | **verify**                                               |
| new                             | The same message twice in a row ("Copied", "Copied") may not be announced the second time                                      | Clear, then set the text one frame later (Focus rules)                                                                                                                                                                                                        | **verify**                                               |
| new                             | Clipboard in tests: Playwright can grant clipboard permission in Chromium only (**verify** for Firefox and WebKit)             | Unit tests stub `navigator.clipboard.writeText` in all engines (success, rejection, and no clipboard). The real clipboard was checked in Chromium by the Stage 4 CDP script, not by a unit test. Real copying in Firefox and Safari is a Stage 9 manual check | Done (Stages 4, 7); Firefox and Safari in Stage 9        |
| new                             | Secure context, user activation, and `clipboard-write` in iframes                                                              | Without `navigator.clipboard`, or when `writeText` rejects, the button shows the error state and fires `minnow-copy-error`. The docs list all three causes                                                                                                    | Done (tested, Stage 4)                                   |
| new                             | `from` is an IDREF and cannot cross shadow boundaries                                                                          | Resolved with `getRootNode().getElementById()`, so it finds elements in the button's own tree. The `fromElement` property covers other trees                                                                                                                  | Done (tested, Stages 4, 7)                               |
| Button                          | WebKit (Safari defaults) leaves buttons out of the Tab order and does not focus them on click                                  | Same as Button: tests compare with a native button in the same engine                                                                                                                                                                                         | Done (tested, Stage 5)                                   |
| All form-associated             | A `formDisabledCallback` fired by reflecting `disabled` is dropped                                                             | Same as Button: compute fieldset-disabled in `willUpdate` with `fieldset-disabled.ts` (decision 3)                                                                                                                                                            | Done (tested, Stage 4)                                   |
| Description controller          | A tooltip on the button                                                                                                        | Implements `[ariaTarget]()` returning the shadow `<button>`. Docs: the tooltip describes and must not repeat the name                                                                                                                                         | Done (tested, Stage 7; docs example fixed)               |
| Forced colors                   | State shown only by an icon change                                                                                             | Icons use `currentColor` (`ButtonText`). The state is an icon shape (copy, check, alert), never a color, so it survives forced colors and Ink's grayscale                                                                                                     | Done (emulated, Stage 6); real Contrast theme in Stage 9 |
| Open-state components           | Not applicable: no open state                                                                                                  |                                                                                                                                                                                                                                                               | n/a                                                      |

## Semantics placement decision

- Branch: **A, native element in the shadow root.** It renders
  `<button part="base" type="button">`, followed by a sibling `<span part="status" role="status">`.
- Why: the native button provides the role, name from content, focus, Enter and Space, and the
  disabled state, as in Button. The status region is a separate element so it is never part of
  the button's name.
- Accessible name, in order of precedence:
  1. `label` → `aria-label` on the shadow `<button>`.
  2. Default slot text.
  3. "Copy", plus a console warning once per page when the button has no text and no `label`.
     Several icon-only copy buttons on one page would otherwise all be called just "Copy".
- Cross-tree relationships:
  - `from` → the source element: read with script, not an ARIA relationship, so no IDREF crosses
    a boundary.
  - Description: shadow `<button>` → light-DOM tooltip, through the description controller.
  - Status region: in the same shadow root as the button, with no relationship needed.

## API

### Properties and attributes

| Property           | Attribute           | Type                      | Default           | Reflects | Native equivalent   | Description                                                                                                                                                             |
| ------------------ | ------------------- | ------------------------- | ----------------- | -------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`            | `value`             | `string`                  | `''`              | No       | none                | Text to copy. When it is non-empty it wins over `from`. Never submitted with a form                                                                                     |
| `from`             | `from`              | `string`                  | `''`              | No       | none (an IDREF)     | ID of the element to copy from, in the button's own tree. Copies the `value` of an `input`, `textarea` or `select`, and the `textContent` of anything else (decision 4) |
| `fromElement`      | none                | `Element \| null`         | `null`            | n/a      | none                | The element to copy from, for elements in another tree. Wins over `from`                                                                                                |
| `label`            | `label`             | `string \| undefined`     | `undefined`       | No       | none (`aria-label`) | Accessible name for an icon-only button. Name what is copied ("Copy install command")                                                                                   |
| `disabled`         | `disabled`          | `boolean`                 | `false`           | Yes      | `button.disabled`   | Disables the button                                                                                                                                                     |
| `feedbackDuration` | `feedback-duration` | `number`                  | `2000`            | No       | none                | How long, in milliseconds, the success or error state stays visible and the status text stays in the region                                                             |
| `copiedLabel`      | `copied-label`      | `string`                  | `'Copied'`        | No       | none                | Status text after a successful copy. For translation                                                                                                                    |
| `errorLabel`       | `error-label`       | `string`                  | `"Couldn't copy"` | No       | none                | Status text after a failed copy. For translation. The docs suggest including the fix ("Couldn't copy. Select the text and copy it.")                                    |
| `name`             | `name`              | `string`                  | `''`              | Yes      | `button.name`       | Inherited from the form mixin; has no effect, since nothing is submitted (Stage 8)                                                                                      |
| `form`             | none (read-only)    | `HTMLFormElement \| null` | n/a               | n/a      | `button.form`       | The owning form (decision 3)                                                                                                                                            |

Not included: `type` (always a plain button); `toggle`;
`id[attr]` / `id.prop` forms of `from`; a tooltip of its own.

### Events

| Event                     | Detail type          | Cancelable | Fired when                                                                                                                           |
| ------------------------- | -------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `click` (native)          | n/a                  | n/a        | Passes through; not re-emitted. Not dispatched while disabled                                                                        |
| `focus` / `blur` (native) | n/a                  | n/a        | Pass through                                                                                                                         |
| `minnow-copy`             | `{ value: string }`  | No         | After `writeText` resolves, following a user click, Enter or Space                                                                   |
| `minnow-copy-error`       | `{ error: unknown }` | No         | When the clipboard is unavailable, `writeText` rejects, or there is nothing to copy (an empty value, or a `from` ID that is missing) |

Both events fire on user action only. There is no public `copy()` method in this version: code
that copies without a click has no user activation, so it would fail in Firefox and Safari.

### Slots

| Slot           | Purpose                             | Notes                                                    |
| -------------- | ----------------------------------- | -------------------------------------------------------- |
| (default)      | Visible label ("Copy", "Copy code") | Main source of the name. Stays the same through feedback |
| `copy-icon`    | Replaces the built-in copy icon     | Decorative: wrapped in `aria-hidden` by the shadow root  |
| `success-icon` | Replaces the built-in check icon    | Same                                                     |
| `error-icon`   | Replaces the built-in alert icon    | Same                                                     |

### Parts

| Part     | Element                | Description                                                                                         |
| -------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| `base`   | `<button>`             | The native button                                                                                   |
| `icon`   | `<span>`               | Wraps whichever icon is showing                                                                     |
| `label`  | `<span>`               | Wraps the default slot. Hidden when empty, so an icon-only button stays square                      |
| `status` | `<span role="status">` | The live region. Visually hidden by default (decision 2); authors can show it with `::part(status)` |

### Tokens

Copy buttons are usually secondary actions, so by default they look quiet: a surface with an
edge rather than Button's solid fill (decision 1).

| Component token                         | Semantic fallback              | Used for                                      |
| --------------------------------------- | ------------------------------ | --------------------------------------------- |
| `--minnow-copy-button-bg`               | `--minnow-color-surface-key`   | Background                                    |
| `--minnow-copy-button-bg-hover`         | `--minnow-color-surface-hover` | Background on hover                           |
| `--minnow-copy-button-fg`               | `--minnow-color-text`          | Text and `currentColor` icons                 |
| `--minnow-copy-button-fg-disabled`      | `--minnow-color-disabled-fg`   | Text and icons when disabled                  |
| `--minnow-copy-button-border-width`     | `--minnow-border-width`        | Edge width                                    |
| `--minnow-copy-button-border-color`     | `--minnow-color-border-subtle` | Edge; `ButtonBorder` in forced colors         |
| `--minnow-copy-button-radius`           | `--minnow-radius-button`       | Corners                                       |
| `--minnow-copy-button-padding-block`    | `--minnow-space-1`             | Block padding                                 |
| `--minnow-copy-button-padding-inline`   | `--minnow-space-3`             | Inline padding (block padding when icon-only) |
| `--minnow-copy-button-gap`              | `--minnow-space-2`             | Space between icon and label                  |
| `--minnow-copy-button-icon-size`        | `1em` (sized with the text)    | Icon width and height                         |
| `--minnow-copy-button-min-size`         | `--minnow-target-size-min`     | 24×24 CSS px minimum target (CLAUDE.md 3.6)   |
| `--minnow-copy-button-focus-ring-color` | `--minnow-focus-ring-color`    | Focus outline color                           |
| `--minnow-copy-button-shadow`           | `none`                         | Optional shadow; none in forced colors        |
| `--minnow-copy-button-shadow-active`    | `none`                         | Optional shadow while pressed                 |

- **Motion:** the result icon fades in over `--minnow-motion-duration-short`, which is
  `0s` under reduced motion.
- **Contrast:** with Ink, the text is `--minnow-color-text` on `--minnow-color-surface-key`
  (amended 2026-12-05; a key surface checked in the token contrast table).
- **`1em` icon size:** a CSS length, not a design token. Like `currentColor`, it ties the icon to
  the text instead of picking a value. Listed for the reviewer.

### Form behavior

- Form-associated: **yes, with no value** (decision 3). The only reason is that a
  `<fieldset disabled>` disables it, as it disables a native `<button type="button">`.
- Value submitted: none (`setFormValue(null)` always).
- Validity: none.
- `formDisabledCallback`: calls `requestUpdate()` only; `willUpdate` uses `fieldset-disabled.ts`
  (section 5, All form-associated).
- `formResetCallback`: ends any feedback and clears the status.
- `formStateRestoreCallback`: no-op.
- Inside a form, a click never submits or resets it.

## Stage 3 results (2026-11-29)

- Files: `copy-button.ts` (class, registration, JSDoc stubs for every approved attribute, event,
  slot, part, and token), `copy-button.styles.ts` (host `display` and `[hidden]` only), and
  `copy-button.test.ts`. Exported from `src/index.ts` with `MinnowCopyEventDetail` and
  `MinnowCopyErrorEventDetail`.
- Built like Button: `FormAssociatedMixin` (decision 3), `delegatesFocus: true`, and the
  `[ariaTarget]()` hook. `render()` is empty until Stage 4.
- One difference from the API table: the mixin adds a reflected `name` property, which the table
  lists as not included. It has no effect because no form value is ever set. It is undocumented
  (CLAUDE.md section 6: undocumented API is private), and the docs will not mention it. (Superseded in Stage 8: the manifest lists it, so it is documented as having no effect.)
- Smoke tests (2): registration, approved defaults, attribute parsing, form association, and no
  `role` or `tabindex` on the host. They pass in Chromium, Firefox, and WebKit; the full suite is
  507 passing in each engine. Typecheck, build, and lint pass for the new files.

## Stage 4 results (2026-11-29)

**Rendered:** `<button part="base" type="button">` holding `<span part="icon" aria-hidden="true">`
(three icon wrappers, one shown) and `<span part="label">` (hidden when the default slot has no
text or elements), followed by `<span part="status" role="status">`, empty at rest. The status
region is visually hidden in Stage 4 styles so it is never shown by accident before Stage 6.

**Name:** `label` → `aria-label`; otherwise the slotted text. With neither, `aria-label="Copy"`
and one `console.warn` per page, checked after parsing (or a task after connecting), as Card does.

**Copy action (built here, since the status and states cannot be checked without it):**
`writeText` is called synchronously in the inner button's `click` listener, before anything else
asynchronous, so the click's user activation still applies. An attempt counter discards a late
clipboard answer or a late frame. The status is emptied, then set one animation frame later.
`feedbackDuration` ends the feedback; a form reset and disconnecting end it at once.
`host.click()` did not copy here (Button's behavior then); both were changed on 2026-12-05, see
decision 7.

**Chromium's accessibility tree, via CDP** (`Accessibility.getFullAXTree`; Playwright's
Chromium on the docs dev server, clipboard permission granted; generic and ignored nodes
omitted):

```text
main
  StaticText "import 'minnow';"
  button "Copy code" focusable=true
    StaticText "Copy code"
  status live=polite atomic=true relevant=additions text
    StaticText "Copied"                      (after a click; empty at rest)
  button "Copy install command" focusable=true     (label, icon only)
  status live=polite atomic=true relevant=additions text
  button "Copy" disabled=true
    StaticText "Copy"
  status live=polite atomic=true relevant=additions text
  button "Copy link" focusable=true                (from="missing")
  status live=polite atomic=true relevant=additions text
    StaticText "Couldn't copy"
```

- No icon appears in the tree (`aria-hidden` covers slotted icons too, through the flat tree).
- The real clipboard held `import 'minnow';` after the click. Focus stayed on the inner button.
- Firefox and WebKit trees are Stage 9 checks (CLAUDE.md section 5, All (testing)).

**Tests (19 new, 21 in the file):** the rendered structure, nothing on the host, the name from text
or `label`, the "Copy" fallback and its single warning, `aria-hidden` icons, `disabled` and
fieldset-disabled, no copy while disabled, success (event, state, icon, status, return to rest),
`from` with text, an input, and inside a shadow root, the `value` > `fromElement` > `from` order,
three failure causes (missing ID, a rejected write, no clipboard), the empty-then-set
announcement, no form submission and reset, and axe at rest, icon-only, disabled, copied, and
failed. All pass in Chromium, Firefox, and WebKit; the full suite is 526 in each.

**Found in WebKit:** after a successful copy, `internals.states.has('copied')` read from the test
returned `false` while `el.matches(':state(copied)')` returned `true` and the component's own
`has()` returned `true`. The synchronous error path did not show it. The cause is unverified.
Tests assert custom states with `:state()`, which is what authors style with (added to
CLAUDE.md section 5, All (testing)).

## Stage 5 results (2026-11-29)

No new code: the native button provides every key, and Stage 4 already keeps focus in place. Stage
5 adds 11 tests (32 in the file) using real key events (`sendKeys`) and real mouse clicks
(`sendMouse`). They pass in Chromium, Firefox, and WebKit, twice in a row; the full suite is 537 in
each engine.

| Keyboard row / focus rule             | Test                                                                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Enter                                 | Copies, fires `minnow-copy`, announces "Copied", focus on the inner button; does nothing while disabled                                                                  |
| Space                                 | The same two tests, plus no page scroll                                                                                                                                  |
| Tab / Shift+Tab                       | One stop with no host `tabindex`, forward and back, exactly when a native `<button>` in the same engine is a stop (WebKit, section 5 Button row); skipped while disabled |
| Focusable element is the inner button | `host.focus()` focuses it                                                                                                                                                |
| Focus stays through the whole copy    | After success and after failure, through the end of feedback: the same `<button>` element, never disabled, still focused                                                 |
| A second copy during feedback         | Copies again, and the state is still `copied` 800 ms after the first copy with a 600 ms duration, so the timer restarted                                                 |
| Click                                 | A real click copies, and focuses the button exactly when a click focuses a native button in the same engine                                                              |

The visible focus indicator (`:focus-visible`, 3:1) is Stage 6.

## Stage 6 results (2026-11-29)

**Styles** (`copy-button.styles.ts`): every value is a `--minnow-copy-button-*` token with its
approved semantic fallback. Logical properties only.

| State           | Light (Ink)                                                | Dark (Ink)                                      | How it differs from rest                                     |
| --------------- | ---------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| Rest            | `#121212` on `#ffffff`, 18.73:1; edge `#d6d6d6`            | `#f6f6f6` on `#121212`, 17.33:1; edge `#2a2a2a` | n/a                                                          |
| Hover           | Background `--minnow-color-surface-hover`                  | Same token                                      | Background (devices that hover only)                         |
| Focus-visible   | 2px solid `--minnow-focus-ring-color`, 2px offset, 18.73:1 | 17.33:1                                         | Outline; the UA ring is removed only where this one is drawn |
| Copied / failed | Check or alert icon, faded in                              | Same                                            | Icon shape only, never color (decision 2), so grayscale-safe |
| Disabled        | `#6f6f6f` on `#ffffff`, 5.03:1; `not-allowed` cursor       | `#8d8d8d` on `#121212`, 5.65:1                  | Text and icon color; no hover                                |

- Icons use `currentColor`, so they share the text's contrast in every state.
- Icon-only buttons are square, with block padding on all sides (`:has([part='label'][hidden])`),
  and at least 24×24 even with zero padding and an 8px icon.
- Icons are `--minnow-copy-button-icon-size`, defaulting to `1em`, so they scale with the text;
  slotted icons get the same size.
- **Motion:** colors ease, and the result icon fades in, over `--minnow-motion-duration-short`
  (0s under reduced motion). The draft's scale-in was dropped because `scale(0.6)` would be a raw
  value; only a fade remains.
- **Forced colors:** a `ButtonBorder` edge and `GrayText` when disabled, set as token values. The
  native button supplies `ButtonText` / `ButtonFace`, and the icons follow through
  `currentColor`. There is no `box-shadow` to remove (CLAUDE.md section 5, Forced colors row).
- **RTL:** the icon sits on the inline-start side, so it moves to the right; checked with Arabic
  text.
- **200% zoom:** checked in the browser pane (CSS `zoom: 2`). The button grows with the text, and
  nothing clips or overlaps.

**Values that are not tokens (for the reviewer):** the status region's `1px` box (the
visually-hidden technique; some screen readers skip a zero-size element) and the keyframe's
`opacity: 0` (the fade's starting point). Both are mechanics rather than theme values, so neither
has a token. Every color, size, space, radius, and duration is a token.

**Tests (15 new, 47 in the file):**

- Square icon-only and the minimum target size.
- The quiet look, and component tokens winning over the fallbacks.
- 4.5:1 for text and icons in the light and dark themes.
- Hover (real mouse), disabled, and the focus-visible ring at 3:1.
- Icon size from the text and from the token, for built-in and slotted icons.
- The status hidden, and shown through `::part(status)`; `[hidden]`.
- RTL, and the fade with and without reduced motion.
- Forced colors: the edge, icons following the text color, the result icon by shape, and
  `GrayText`.

All pass in Chromium, Firefox, and WebKit; the full suite is 552 in each engine. WebKit's
forced-colors emulation does not apply `ButtonText` to native buttons, so that test asserts that
the icons follow the button's own computed color, which holds in every engine.

## Stage 7 results (2026-11-29)

Stage 7 adds 13 tests (60 in the file). The file passes in Chromium, Firefox, and WebKit on two
runs in a row. Across four full-suite runs (565 tests per engine), three were clean, and one
showed one Firefox failure that did not recur and was not captured, so the test is unknown.
Watch for it in the next runs.

**Role, state, and property table → tests**

| Row           | Tests                                                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Role          | Native `type="button"` `<button>` as `base`; Chromium tree via CDP (Stage 4)                                                                           |
| Name          | From text; `label` → `aria-label`, also when set in code; "Copy" fallback and its one warning; the name never changes after a copy                     |
| Description   | `addDescription` lands on the inner `<button>`, with nothing on the host; removed cleanly                                                              |
| Disabled      | Attribute, property set in code, and a disabled fieldset; no copy by click, Enter, or Space; Tab skips it; disabled color                              |
| Status        | Empty at rest and outside the button; "Copied" / "Couldn't copy" / custom labels; emptied then set again; cleared at the end, on reset, and on removal |
| Icons         | `aria-hidden` wrapper; built-in icon by state; slotted icons replace them by state, with the fallback not rendered                                     |
| Custom states | `:state(copied)` and `:state(error)` set and cleared                                                                                                   |
| Host          | No `role`, `aria-*`, or `tabindex`; no internals role                                                                                                  |

**Keyboard table → tests:** Enter and Space (copy, announce, keep focus; nothing while disabled;
no scroll), and Tab / Shift+Tab (compared with a native button; skipped while disabled). See
Stage 5.

**API → tests**

| Item                           | Tests                                                                                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`, `from`, `fromElement` | Each source; the order `value` > `fromElement` > `from`; an input's value; inside a shadow root; a missing ID, no source, and an empty element all fail |
| `label`, `disabled`            | Above                                                                                                                                                   |
| `feedbackDuration`             | Attribute; set in code; restarted by a second copy                                                                                                      |
| `copiedLabel`, `errorLabel`    | Attribute values announced                                                                                                                              |
| `form`                         | Its own form, and the `form` attribute; nothing in the form data, `name` included                                                                       |
| `minnow-copy`                  | Detail, bubbles, composed, not cancelable; only after the write resolves; a late answer from an earlier click is ignored                                |
| `minnow-copy-error`            | Detail (the rejection, or an `Error`), bubbles, composed, not cancelable; three causes                                                                  |
| `click` (native)               | Passes through once, composed; not re-emitted                                                                                                           |
| Code changes                   | Setting every property in code fires no event and copies nothing                                                                                        |
| Slots, parts, tokens           | Slotted icons; `label` hidden when empty; `::part(status)`; tokens win over fallbacks (Stage 6)                                                         |
| Form behavior                  | Never submits; reset ends feedback; fieldset-disabled                                                                                                   |

**axe, every state and variant:** at rest, icon-only, disabled, copied, failed, the dark theme,
right to left, fieldset-disabled, slotted icons, and the "Copy" fallback name.

**Found while writing these tests:** a failed assertion that compares a DOM node makes the runner
stall while printing it, so the file never reports. The tests compare strings, numbers, and
booleans only, as Button's tests already did. Added to CLAUDE.md section 5, All (testing).

## Stage 8 results (2026-11-29)

- **`copy-button.docs.md`:**
  - Usage, and "Copy button or Button?".
  - Twelve runnable examples: a value, from an element, from an input, icon only (with a
    tooltip), visible status text, failure, disabled, translated messages, your own icons, RTL,
    tokens, and parts.
  - Listening for the result (script, not a live example).
  - The API, accessibility notes, known limits, and do and don't.
- **JSDoc:** complete, and `custom-elements.json` regenerated. The manifest describes every
  public property, attribute, event, slot, part, and token. All 34 public items appear on the
  built docs page (checked against `site/dist`), and all 12 examples render live.
- **`name` is now documented, as having no effect.** The manifest analyzer lists the form
  mixin's `name` property and attribute, and the docs generator shows every public field, so
  leaving it undocumented (Stage 3) would have put an unexplained item on the page. Its JSDoc
  says it has no effect and why the button joins its form. This replaces Stage 3's "undocumented"
  note.
- **Package:** `minnow/copy-button` export added to `package.json`; the class and event detail
  types are exported from `src/index.ts` (Stage 3).
- **Docs site:**
  - Copy Button is in the Actions group after Button, with its facts panel, Contract section,
    and an offset-fill drawing (two pages with a check).
  - The home page count is now "Eight built".
  - Its screen reader rows read "No test plan yet" until Stage 9 writes the per-pairing tables.
- **Checked in the browser pane:**
  - The page renders, and the failure example announces "Couldn't copy" on a real click.
  - axe on the page reports nothing from the copy button. It reports two Starlight items: its
    header search button, on every page, and duplicate region names on its code blocks.

## Docs site switch (decision 6, 2026-11-29)

- **Every code block** now has an icon-only `<minnow-copy-button label="Copy code">` in the
  top inline-end corner of its frame (`site/src/components/Head.astro`). It replaces a
  `<minnow-button>` with its own status span below the block. It comes after the `<pre>` in
  reading and Tab order. In titled and terminal frames it sits 8px below the title bar, which the
  script measures. Code lines get 3rem of end padding, more than the button's 42px footprint, so
  text under the button can be scrolled clear of it. No tooltip: the name says everything a
  tooltip would, and repeating it would be read twice (Tooltip docs, icon-only).
- **The home page's `import 'minnow';` pill** now uses one with `label="Copy import statement"`
  and the visible text "Copy" (`FastPath.astro`).
- **Removed:** the site's hand-written clipboard script and the pill's button and status styles.

- **Checked in the browser pane:** placement in plain and terminal frames; dark mode
  (`#121212` button on `#1c1c1c` code); phone width; a real Tab from just before the code
  reaches the button with a visible focus ring, and Enter copies all five lines and announces
  "Copied".
- **Docs fix:** the icon-only example's tooltip repeated the button's `label`, which Tooltip's
  docs warn against. It now describes what is copied ("Copies: npm install minnow").

**Found while switching:** Expressive Code puts each line in its own element, with no newline
text between them, so `from` (`textContent`, decision 4) joins a block into one line. The site
sets `value` from `pre.innerText`, and reads it again on `pointerdown` and `keydown` so a block
hidden at load still keeps its line breaks. This is listed under Known limits in the docs. It
does not change decision 4: `innerText` would still force layout and depend on CSS.

## Fix: feedback race (2026-11-29)

This was the "unexplained Firefox failure" from Stage 7 and the dry run. It was found by running
the suite in Firefox only, with every CPU core busy: one run in eight failed in "focus never
moves through the feedback cycle". The `waitFor` for the status message timed out.

- **Cause, in the component:**
  - `showFeedback()` set the message one animation frame after the copy (to make a repeated
    "Copied" a new change), but started the end-of-feedback timer at the copy.
  - When the frame came later than `feedback-duration`, the timer ended the feedback first, and
    the late frame saw a stale attempt and never set the message. "Copied" was never shown or
    announced.
  - The test's 100ms duration lost the race on a busy machine. Any short duration on a slow page
    could too.
- **Fix:** the timer now starts once the message is set, so the duration counts from when people
  can perceive it. The frame delay stays.
- **Regression test:** "announces even when the feedback ends sooner than the next frame" uses a
  1ms duration. It failed on the old code in Chromium and WebKit every time, and passes in all
  three engines now.
- **The test needed fixing too.** After the component fix, 1 of 8 loaded runs still failed the
  same test. It checked the status every 10ms with `setTimeout`, and on a starved CPU those
  checks landed more than the 100ms feedback apart, so the message came and went between two
  checks. The test now records every status change with a `MutationObserver`, uses a 300ms
  duration and a 10-second test timeout, and compares the button by identity as a boolean.
  (It had compared DOM nodes, against CLAUDE.md section 5's testing note.)
- **Confirmed:**
  - 12 Firefox runs under full CPU load: 11 clean. In the other, two `before` hooks (Tooltip,
    Select) timed out while a docs build and browser checks were also running on the loaded
    machine; the copy button test passed.
  - Then two full three-engine runs without load: 617 in every engine.

## Stage 10 checklist, dry run (2026-11-29)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review.

| Checklist item (CLAUDE.md section 8)                                                | Status                        | Evidence or gap                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met                           | APG Button linked; six deviations with reasons and sources                                                                                                                                                                               |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met                           | Native `<button>` in the shadow root (branch A). The only ARIA: `aria-label` when `label` is set or as the "Copy" fallback, `aria-hidden` on the icons, `role="status"` on the region. Nothing on the host                               |
| Every APG key is implemented and tested                                             | Met                           | Enter, Space, and Tab / Shift+Tab, with real key events in three engines (Stage 5)                                                                                                                                                       |
| Focus is visible, never lost, and restored where required                           | Met (fixed)                   | Visible and never lost: tested (Stages 5 and 6). CLAUDE.md 3.5's exception needs the docs to tell authors to move focus before disabling a focused control; added to the accessibility notes and do and don't, as in Button's docs       |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met                           | 6 axe tests: rest, icon-only, disabled, copied, failed, dark, RTL, fieldset-disabled, slotted icons, fallback name                                                                                                                       |
| Screen reader results recorded for the full matrix                                  | **Open**                      | Stage 9: the plan is written; every result cell is empty                                                                                                                                                                                 |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met, with a reviewer question | Every design value is a token; all 4 parts documented. Forced colors checked under emulation only (real Windows Contrast is a Stage 9 row). Reviewer to confirm: the visually-hidden `1px` box and the keyframe's `opacity: 0` (Stage 6) |
| Works in plain HTML with no framework; form behavior tested                         | Partly                        | Form behavior: tested (fieldset, reset, `form` attribute, no submission). Plain HTML: the examples are plain markup and render on the docs site, but the plain-HTML test page is only run in Stage 9                                     |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met                           | Every public item described; regenerating gives the same manifest (module order aside); 12 examples cover rest, copied, failed, disabled, icon-only, visible status, translated, custom icons, RTL                                       |
| No breaking change without a changelog entry                                        | Met (fixed)                   | Nothing existing breaks. `.changeset/copy-button.md` added (minor), like every earlier component's                                                                                                                                       |
| Section 5 updated with any new difficulty                                           | Met                           | Copy Button row; All (testing) row: WebKit `states.has()`, and DOM nodes in failed assertions                                                                                                                                            |

**Also open for the review:**

- **API differences from the approved spec,** for the reviewer to accept:
  - `name` is documented as having no effect (Stage 8).
  - The result icon fades without scaling (Stage 6).
- **Flagged risks table:** updated with the stage that built and tested each row. The two
  **verify** rows wait for Stage 9. The clipboard row's claim that a Chromium unit test used the
  real clipboard was wrong (it was the Stage 4 CDP script) and is corrected.
- **Unexplained Firefox failure:** found and fixed; see "Fix: feedback race".
- **Possible section 5 addition:** WebKit's forced-colors emulation doesn't apply `ButtonText`
  to a native button, so tests compare the icon with the button's own color (Stage 6).
  CLAUDE.md doesn't record this yet.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-11-29 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `demos/copy-button-example.html` was generated on 2026-11-29 from every
   example in `copy-button.docs.md`, in order. Each example has an `<h2>` label under the page's
   `<h1>`, and the page ends with a "Paste here" field for checking what was copied. If the docs
   examples change, regenerate it the same way, or build it by hand from the "Use in plain HTML"
   page in Get started.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/copy-button-example.html`. Copying needs a secure context, and
   `localhost` is one.
4. Reload the page before each pairing.

**Phones:** a phone that opens the page by the computer's LAN address over plain HTTP is not in
a secure context, so every copy fails and announces "Couldn't copy". To test real copying, serve
the page over HTTPS at an address the phone can reach, and note in "Versions tested" how it was
served. Over plain HTTP, record S2–S5, S7, and S10–S12 as "n/a (insecure page)", and treat each
as an extra check of the failure path (S8).

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Exact wording differs between
screen readers and versions, so record what is actually spoken. A row passes when every item in
"Must convey" is announced and nothing extra or wrong is. Extra or wrong includes the icon being
read, the name changing to "Copied", "Copied" spoken twice for one press, or an empty "status"
being read.

The result message comes from a live region, so it is announced after the button's own
activation feedback. A short delay is expected. Silence is a failure.

### Scenarios (same for every pairing)

| #   | Element (example)                            | Must convey                                                                                                                                                    |
| --- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "Copy" (Copy a value), reading               | Name "Copy"; role button; no state. Exactly one button; the icon is not read; no empty status is read after it.                                                |
| S2  | "Copy", activate                             | "Copied" is announced once. Focus stays on the button, and its name is still "Copy" when re-read. Pasting into "Paste here" gives `npm install minnow`.        |
| S3  | "Copy", activate again within 2 seconds      | "Copied" is announced again.                                                                                                                                   |
| S4  | "Copy code" (Copy from an element), activate | Name "Copy code"; role button; then "Copied". Pasting gives `npm install minnow`.                                                                              |
| S5  | "Copy link" (from an input), activate        | Name "Copy link"; then "Copied". Pasting gives the link in the "Share link" field.                                                                             |
| S6  | Icon-only button                             | Name "Copy install command"; role button; the description "Copies: npm install minnow" once (from the tooltip). The name is not read twice.                    |
| S7  | "Copy code" (Show the status text), activate | "Copied" is announced once, although the text is also visible.                                                                                                 |
| S8  | "Copy" (When copying fails), activate        | "Couldn't copy" is announced. Focus stays on the button; its name is still "Copy".                                                                             |
| S9  | "Copy" (Disabled)                            | Name "Copy"; role button; state unavailable / dimmed. Reachable by reading (virtual cursor), skipped by Tab. Activating it does nothing and announces nothing. |
| S10 | "Copier" (Translated messages), activate     | Name "Copier"; then "Copié" (in French if a French voice is installed).                                                                                        |
| S11 | "Copy color" (Your own icons), activate      | Name "Copy color"; the slotted icons are not read; then "Copied".                                                                                              |
| S12 | Arabic button (Right-to-left), activate      | Name "انسخ الأمر" (in Arabic if an Arabic voice is installed); then "Copied".                                                                                  |
| S13 | Buttons list / rotor                         | Every copy button appears once, with the names above. No status region appears as a button or as an extra item.                                                |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox; NVDA is in browse mode. In browse mode `Enter`
or `Space` on a button activates it.

| #   | Steps                                                                                         | Actual announcement | Result |
| --- | --------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Press `B` (next button) to the first "Copy"; arrow down once past it                          |                     |        |
| S2  | Press `Enter`; wait; press `NVDA+Tab` to re-read focus; paste into "Paste here" (`Ctrl+V`)    |                     |        |
| S3  | Back on "Copy", press `Enter` twice, about a second apart                                     |                     |        |
| S4  | Press `B` to "Copy code"; press `Enter`; paste                                                |                     |        |
| S5  | Press `B` to "Copy link"; press `Enter`; paste                                                |                     |        |
| S6  | `Tab` to the icon-only button                                                                 |                     |        |
| S7  | Press `B` to the "Show the status text" button; press `Enter`                                 |                     |        |
| S8  | Press `B` to the "When copying fails" button; press `Enter`; press `NVDA+Tab`                 |                     |        |
| S9  | Arrow down to the disabled "Copy"; press `Enter`; then `Tab` past it and confirm it's skipped |                     |        |
| S10 | Press `B` to "Copier"; press `Enter`                                                          |                     |        |
| S11 | Press `B` to "Copy color"; press `Enter`                                                      |                     |        |
| S12 | Press `B` to the Arabic button; press `Enter`                                                 |                     |        |
| S13 | Press `NVDA+F7`, choose "Buttons"                                                             |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings,
Advanced, turn on "Press Tab to highlight each item on a webpage" for the `Tab` steps (Safari
skips buttons on `Tab` by default; `Option+Tab` also works). `VO` = `Control+Option`.

| #   | Steps                                                                                  | Actual announcement | Result |
| --- | -------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `VO+Right Arrow` to the first "Copy"; once more past it                                |                     |        |
| S2  | Back on "Copy", press `VO+Space`; wait; `VO+F3` to describe it; paste (`Cmd+V`)        |                     |        |
| S3  | Press `VO+Space` twice, about a second apart                                           |                     |        |
| S4  | `VO+Right Arrow` to "Copy code"; `VO+Space`; paste                                     |                     |        |
| S5  | `VO+Right Arrow` to "Copy link"; `VO+Space`; paste                                     |                     |        |
| S6  | `Tab` to the icon-only button                                                          |                     |        |
| S7  | `VO+Right Arrow` to the "Show the status text" button; `VO+Space`                      |                     |        |
| S8  | `VO+Right Arrow` to the "When copying fails" button; `VO+Space`; `VO+F3`               |                     |        |
| S9  | `VO+Right Arrow` to the disabled "Copy"; `VO+Space`; `Tab` past it and confirm skipped |                     |        |
| S10 | `VO+Right Arrow` to "Copier"; `VO+Space`                                               |                     |        |
| S11 | `VO+Right Arrow` to "Copy color"; `VO+Space`                                           |                     |        |
| S12 | `VO+Right Arrow` to the Arabic button; `VO+Space`                                      |                     |        |
| S13 | `VO+U`, rotate to "Form Controls" or "Buttons"                                         |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver (Settings, Accessibility, VoiceOver); open the test page in Safari over
HTTPS (Test page, "Phones"). To check what was copied, double-tap "Paste here", then double-tap
and hold, and choose Paste.

| #   | Steps                                                           | Actual announcement | Result |
| --- | --------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe right to the first "Copy"; swipe right once more          |                     |        |
| S2  | Swipe back to "Copy"; double-tap; wait; paste into "Paste here" |                     |        |
| S3  | Double-tap "Copy" twice, about a second apart                   |                     |        |
| S4  | Swipe to "Copy code"; double-tap; paste                         |                     |        |
| S5  | Swipe to "Copy link"; double-tap; paste                         |                     |        |
| S6  | Swipe to the icon-only button                                   |                     |        |
| S7  | Swipe to the "Show the status text" button; double-tap          |                     |        |
| S8  | Swipe to the "When copying fails" button; double-tap            |                     |        |
| S9  | Swipe to the disabled "Copy"; double-tap does nothing           |                     |        |
| S10 | Swipe to "Copier"; double-tap                                   |                     |        |
| S11 | Swipe to "Copy color"; double-tap                               |                     |        |
| S12 | Swipe to the Arabic button; double-tap                          |                     |        |
| S13 | Rotor (two-finger rotate) to "Buttons"; swipe down through it   |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_, served over \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                 | How to check                                                                                                                                                                                                     | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering and states  | Every example renders. Rest, hover (pointer devices), copied (check icon), failed (alert icon), and disabled look distinct; the result returns to the copy icon after about 2 seconds (3 for "Copier").          |        |      |         |                |              |
| Copying               | Each enabled example puts the right text on the clipboard (paste into "Paste here"): the value, the code, and the link.                                                                                          |        |      |         |                |              |
| Insecure page         | Open the page by the computer's LAN address over HTTP (`http://<LAN address>:8000/...`): every copy shows the alert icon. Record "n/a" where the browser treats that address as secure.                          |        |      |         |                |              |
| Keyboard              | Focus each button; `Enter` and `Space` copy; `Space` does not scroll the page; the disabled button does nothing.                                                                                                 |        |      |         |                |              |
| Tab order             | `Tab` through the page: each enabled button is one stop, the disabled one is skipped. Compare with a native `<button>` (Safari skips both unless its Tab setting is on).                                         |        |      |         |                |              |
| Focus visible         | Keyboard focus shows a clear outline on every example, and it stays through the copied state. Mouse clicks do not leave an outline.                                                                              |        |      |         |                |              |
| Target size           | The icon-only button is at least 24×24 CSS px and square (DevTools box model).                                                                                                                                   |        |      |         |                |              |
| Forced colors         | Windows: Settings, Accessibility, Contrast themes, pick one. Buttons have a visible border; icons use the button text color; the check and alert icons are visible; disabled text is gray. Others: record "n/a". |        |      |         |                |              |
| RTL                   | The Arabic example: icon on the right, label on the left; focus outline intact.                                                                                                                                  |        |      |         |                |              |
| 200% zoom / reflow    | Zoom to 200%, and separately narrow the window to 320 CSS px wide: icons grow with the text, nothing is clipped, and no button causes horizontal scrolling.                                                      |        |      |         |                |              |
| Reduced motion        | Turn on the OS "reduce motion" setting: the check icon appears instantly (it fades in over 120ms otherwise).                                                                                                     |        |      |         |                |              |
| Touch                 | Tapping a button copies, and does not leave a hover color behind.                                                                                                                                                |        |      |         |                |              |
| Docs site code blocks | On the docs site (`npm run docs:dev`), the corner button of a multi-line code block copies every line with its indentation; in a terminal block it sits below the title bar.                                     |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Reviewer decisions

Approved as drafted on 2026-11-29: each decision below is the recommended option.

1. **Looks quiet by default:** a surface with an edge, not Button's solid action fill, because
   copy is almost always a secondary action. Alternative: reuse Button's look and tokens.
2. **Status text is hidden; the icon shows the state.** The check or alert icon shows the result
   on screen, and the visually hidden status region announces it. Authors who want visible text
   can show it with `::part(status)`. Alternative: show "Copied" next to the button by default.
3. **Form-associated with no value,** so a disabled `<fieldset>` disables it the way it disables
   a native button. This costs one more form-associated element to maintain. Alternative: not
   form-associated, documented as a difference from native.
4. **What `from` copies:** an input's `value`, otherwise `textContent`, with no `id[attr]` /
   `id.prop` forms. `textContent` includes hidden text, where `innerText` would follow CSS, but
   it is predictable and does not force layout. Alternative: `innerText`.
5. **Fallback name and warning:** with no text and no `label`, the name is "Copy", and the
   console warns once per page, like Card's missing-heading warning.
6. **Backlog: row 6, after Card and before Accordion.** It depends only on Button and the
   description controller, which both already exist. After it is built, the docs site's two ad
   hoc copy controls switch to it: the code-block "Copy code" button and the `import 'minnow';`
   pill on the home page.
7. **Click behavior** (fixed 2026-12-05, from the component API audit): as Button (its decision
   10), through the shared `src/internal/activation.ts`. A click aimed at the host
   (`el.click()`, `<label for>`) is forwarded to the inner button, so it copies; the copy waits
   until the page's listeners have seen the click, so `preventDefault()` cancels it. It still
   runs inside the click's dispatch, so the clipboard write keeps the user's activation. A click
   whose propagation was stopped copies from a timer just after the dispatch, which Safari may
   refuse; that goes through the error state (a Stage 9 check).
