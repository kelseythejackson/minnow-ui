# `minnow-textarea` specification

**Status:** Stage 8 done 2026-12-01 (documentation); Stage 9 plan written and Stage 10 dry run done 2026-12-01; the manual pass is next
**Approval:** Kelsey Jackson, 2026-12-01, in chat: "Approve as drafted" (decisions A–H, each the
recommended option).
**Requested:** 2026-12-01 ("build the textarea"). Backlog row 34: "Input's text field, multi-line;
a native-element exception (section 1)". CLAUDE.md section 1 lists Textarea as an exception to
"don't re-implement a native element" on one condition: **this Stage 1 must name the gap it fills
over a native `<textarea>`, or the component is dropped.** The section "The gap over a native
textarea" answers that; Stage 2 decides.

Items marked **measured** were tested on 2026-12-01 with Playwright in Chromium, Firefox, and
WebKit on a native `<textarea>` in a form (script: the session scratchpad, `textarea-probe.mjs`).

## APG pattern link

- There is no APG pattern for a multi-line text field: the
  [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) have none, and a native `<textarea>` is
  the field (role `textbox` with `aria-multiline="true"`, from HTML-AAM).
- What this component follows instead (CLAUDE.md 3.1, as Input and Card): the native `<textarea>`
  in the shadow root (CLAUDE.md 3.3), and Input's text field for the label, hint, and error
  (`src/internal/text-field.ts`, Input spec decisions on labels, hints, and errors; CLAUDE.md
  section 6, Labels and Hints).
- What it doesn't do: rich text (`contenteditable`), code editing, mentions or autocomplete inside
  the text, or Tab inserting a tab character (Tab moves focus, as native).

## What exists (measured, and in Minnow)

- **A native `<textarea>` already has** the `textbox` role with `aria-multiline`, its name from a
  `<label>`, every editing key (Enter inserts a line break, as measured in all three engines),
  undo, spell checking, `maxlength`, `minlength`, `required`, `placeholder`, `readonly`,
  `disabled`, `rows` / `cols`, `wrap`, `autocomplete`, `dirname`, and form submission.
- **Growing with its content (measured):** CSS `field-sizing: content` is supported in Chromium,
  Firefox, and WebKit: an empty two-row field grew from one line to five lines of text (21→81,
  25→93, and 19→71 px). So a growing field needs no script, only a minimum and maximum height.
- **`maxlength` counts UTF-16 code units (measured):** typing "ab😀cd" into `maxlength="5"` kept
  "ab😀c" in all three engines: four characters, five code units, since the emoji is two. A
  character counter that counts characters (graphemes) disagrees with the limit the browser
  enforces.
- **`wrap="hard"` (measured):** the submitted form data has line breaks inserted at the field's
  width ("one two \nthree four \n…"; Firefox drops the trailing spaces), while `value` has none.
  The browser computes that only for a native field it submits itself.
- **Enter and Control / Command + Enter (measured):** Enter inserts a line break; Control + Enter
  and Command + Enter do nothing natively (no submission). Some apps submit on Control / Command +
  Enter (chat, comments); that's an app convention, not native.
- **In Minnow already:** Input and Spinbutton share the text field (`TextFieldMixin`): the shadow
  native field, the `label` attribute and slot, `hide-label`, the `hint` attribute and slot, the
  `error` attribute, the user-invalid timing, the description wiring (hint, then error, then a
  tooltip's), form association through `FormControlMixin`, and the field's look and tokens
  (`text-field.styles.ts`).

## The gap over a native textarea

| Gap                                        | Native                                                                                       | What Minnow adds                                                                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Label, hint, and error wired up            | Authors write the `<label for>`, the hint and error elements, and `aria-describedby` by hand | Input's: one element, the same `label`, `hint`, and `error` as every Minnow text field                                                     |
| Error timing and a custom error that stays | `:user-invalid` styling only if the author writes it; the validation bubble disappears       | Input's: the error shows after the user leaves a changed field or tries to submit, and `error` stays under the field and blocks submission |
| A character count                          | Nothing: `maxlength` silently stops typing, and nothing says how much room is left           | A visible count ("120 of 500") and a polite announcement near the limit, counted the way `maxlength` counts                                |
| Growing with the content                   | `field-sizing: content` in all three engines, but no minimum or maximum without author CSS   | A `rows` minimum and a maximum (rows or a token) before it scrolls                                                                         |
| A consistent look                          | Heights, padding, resize handles, and focus rings differ by engine                           | Input's tokens and states, plus the resize handle and growing                                                                              |

The first, second, and fifth come from Input's shared field at little cost; the count is the one
new piece of behavior. If Stage 2 drops the count and growing, this is Input with a different inner
element, which is still worth having so every Minnow text field looks and behaves alike.

## Roles, states, and properties

| Item                | Value(s)                                                                       | Source             |
| ------------------- | ------------------------------------------------------------------------------ | ------------------ |
| Role                | `textbox`, `aria-multiline="true"`: the native `<textarea>`                    | HTML-AAM           |
| Name                | The visible label (`label` attribute or slot) through a shadow `<label>`       | Input's text field |
| Description         | The hint, then the current error, then a tooltip's                             | Input's text field |
| Required            | `required` (native)                                                            | Native             |
| Invalid             | `aria-invalid` once user-invalid                                               | Input's text field |
| Read-only, disabled | `readonly`, `disabled` (native)                                                | Native             |
| Limit               | `maxlength` (native); the count is extra text, described, not part of the name | New                |

## Keyboard

All native: Enter inserts a line break, Tab and Shift + Tab move focus (no tab character), the
arrow keys, Home / End, and Page Up / Page Down move the caret, and the editing shortcuts are the
platform's. Minnow adds no keys unless Stage 2 adds Control / Command + Enter submission (an opt-in
app convention).

## Focus rules

- One Tab stop: the inner textarea, through `delegatesFocus` (Input's model). The textarea must be
  the first focusable element in the shadow root (CLAUDE.md section 5, delegated focus).
- Clicking the field's padding or the count focuses the textarea (Input's pointer handling).

## Flagged risks

| Source (section 5 row or "new")      | Difficulty                                                                                                                      | Mitigation (Stage 2 decides)                                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| new: whether to build it (section 1) | Most of the value is Input's shared field                                                                                       | Decision A: build it for the wired-up field, the count, and growing; or drop it and document a native `<textarea>` with Input's look                                                              |
| Input                                | A shadow field has no form owner; Input's form association, Enter handling, and autofill notes                                  | Reuse `TextFieldMixin` and `FormControlMixin`. Enter inserts a line break, so no implicit submission (a textarea never blocks or triggers it natively), unlike Input                              |
| new: character counting              | `maxlength` counts UTF-16 code units (measured); people count characters                                                        | Count code units, so the count and the limit agree (an emoji uses two), and say so in the docs; or count graphemes with `Intl.Segmenter` and accept that the limit stops a little early for emoji |
| new: announcing the count            | Announcing on every keystroke is noise; announcing nothing leaves screen reader users guessing                                  | Copy Button's and Combobox's live-region rule: a polite status, a second after typing stops, only near or over the limit (for example the last 10%)                                               |
| new: `wrap="hard"`                   | The browser inserts the hard wraps only into a native field's own submission (measured); a form-associated host submits `value` | Not supported (documented), since the wraps depend on the rendered width; or compute them from `cols`, which can't match every engine (Firefox drops trailing spaces)                             |
| new: growing                         | `field-sizing: content` grows without limit; a maximum needs `max-block-size` and then the field scrolls                        | `rows` as the minimum, and a `max-rows` attribute (or a token) as the maximum; past it the field scrolls (it's focusable, so CLAUDE.md section 5's scrolling-regions rule doesn't apply)          |
| Locale registry                      | The count is new built-in text ("120 of 500", "20 characters left")                                                             | New terms in the registry (CLAUDE.md section 6, Built-in text), with an attribute or formatter override                                                                                           |
| Forced colors, RTL, zoom             | The resize handle is drawn by the engine; right-to-left moves it to the bottom-left in some engines                             | Input's forced-colors tokens; check the handle in Stage 6 screenshots and Stage 9                                                                                                                 |

## Semantics placement

A native element exists, so CLAUDE.md 3.3's first branch applies: a shadow `<textarea>` with the
label, hint, and error wired up as Input's, and the host form-associated. Nothing as `role` /
`aria-*` attributes on the host.

## Questions for Stage 2

- A. Build it, or drop it for a documented native `<textarea>` with Input's look.
- B. The count: on or off by default, code units or characters, and when it's announced.
- C. Growing: on by default, `rows` as the minimum, and the maximum's name.
- D. `wrap="hard"`: unsupported, or computed.
- E. Control / Command + Enter submission: no, or an opt-in attribute.
- F. The resize handle: native, vertical only, or none when growing.
- G. Names, parts, tokens, and the new locale terms.

## Reviewer decisions

Approved as drafted on 2026-12-01: each decision below is the recommended option (bold).

- **A. Build it.** **`<minnow-textarea>` on Input's shared text field (`TextFieldMixin`,
  `FormControlMixin`): the same label, hint, error, user-invalid timing, description wiring, form
  association, and look as Input, with a native `<textarea>` as `[part="input"]`.** The count and
  growing are the new behavior.
  - Alternative: drop it, and document a native `<textarea>` styled with Input's tokens.
- **B. The count.**
  - **Shown whenever `maxlength` is set** (that's when the limit matters), below the field at the
    inline end, as "120 / 500"; **`hide-count` hides it.** No `maxlength`, no count.
  - **Counted in UTF-16 code units, as `maxlength` is**, so the count reaches the limit exactly
    when typing stops (an emoji counts two; the docs say so).
  - **Read on focus as part of the description** (after the hint and before the error: "120 of
    500 characters"), and **announced politely a second after typing stops, only when 10% or less
    of the limit is left** ("20 characters left", "No characters left"), with Copy Button's and
    Combobox's live-region rule.
  - Alternative: count characters with `Intl.Segmenter` (the count then disagrees with where typing
    stops).
- **C. Size and growing: a `resize` attribute.**
  - **`resize="auto"` (the default): grows with its content** (`field-sizing: content`), from `rows`
    lines (default 3) up to `max-rows` lines (default: no limit), then scrolls; no resize handle.
  - **`resize="vertical"`:** `rows` lines tall, with a vertical resize handle.
  - **`resize="none"`:** `rows` lines, fixed.
  - (A string enum rather than a boolean, since CLAUDE.md section 6 wants booleans to default to
    `false` and growing is the default.)
- **D. `wrap="hard"`: not supported.** The hard wraps depend on the rendered width, which a host
  can't reproduce in every engine (measured: Firefox drops the trailing spaces); the docs say to use
  a native `<textarea>` when the server needs them. `wrap="soft"` (the default) is unchanged.
- **E. Control / Command + Enter: not built in.** It's an app convention, not native. The docs show
  the five lines to add it (`keydown`, `requestSubmit()`).
- **F. The value.** **The `value` attribute is the initial value (as Input), and text content is
  ignored**, since a custom element's children don't become a value. `value` (property) is the
  current value; `defaultValue` restores on form reset.
- **G. Names, parts, tokens, built-in text.**
  - **`<minnow-textarea>` (class `MinnowTextarea`).**
  - **Properties and attributes:** Input's shared ones (`label`, `hide-label`, `hint`, `error`,
    `required`, `readonly`, `disabled`, `placeholder`, `autocomplete`, `name`) plus `value`,
    `minlength`, `maxlength`, `rows`, `max-rows`, `resize`, `hide-count`, `spellcheck` (native),
    `variant` (Input's field variants),
    and `count-formatter` (below).
  - **Parts:** Input's (`base`, `label`, `field`, `input`, `hint`, `error`, `start`, `end`) plus
    `count`.
  - **Tokens:** Input's set under `--minnow-textarea-*`, plus `--minnow-textarea-count-fg` and
    `--minnow-textarea-max-block-size` (a cap in length units, as an alternative to `max-rows`).
  - **Built-in text (CLAUDE.md section 6):** two new locale terms, `characterCount(count, max)`
    ("120 of 500 characters", the described form; the visible form is "120 / 500") and
    `charactersLeft(remaining)` ("20 characters left", "1 character left", "No characters left"),
    with a `countFormatter` property to override both for one field.
- **H. Events.** **Native: `input` passes through from the inner textarea; `change` is dispatched
  on the host after a committed change, as Input's.** No `minnow-` events.

### Deviations

None from native behavior, except `wrap="hard"` (D) and text content as the value (F), both
documented.

## API (approved 2026-12-01)

```html
<minnow-textarea
  label="Message"
  hint="Tell us what happened."
  name="message"
  maxlength="500"
  rows="4"
  max-rows="12"
></minnow-textarea>
```

### Properties and attributes

| Property                 | Attribute                | Type                                                      | Default  | Reflects | Description                                                                                               |
| ------------------------ | ------------------------ | --------------------------------------------------------- | -------- | -------- | --------------------------------------------------------------------------------------------------------- |
| `value`                  | none                     | `string`                                                  | `''`     | n/a      | The current value                                                                                         |
| `defaultValue`           | `value`                  | `string`                                                  | `''`     | Yes      | The initial value, restored on form reset (F)                                                             |
| `name`                   | `name`                   | `string`                                                  | `''`     | Yes      | Form field name                                                                                           |
| `rows`                   | `rows`                   | `number`                                                  | `3`      | Yes      | Lines tall (the minimum while growing) (C)                                                                |
| `maxRows`                | `max-rows`               | `number \| undefined`                                     | none     | Yes      | Lines before it scrolls while growing (C)                                                                 |
| `resize`                 | `resize`                 | `'auto' \| 'vertical' \| 'none'`                          | `'auto'` | Yes      | Grow with content, a vertical handle, or fixed (C)                                                        |
| `minLength`, `maxLength` | `minlength`, `maxlength` | `number`                                                  | `-1`     | Yes      | Native limits; `maxlength` shows the count (B)                                                            |
| `hideCount`              | `hide-count`             | `boolean`                                                 | `false`  | Yes      | Hides the count (B)                                                                                       |
| `countFormatter`         | none                     | `(count, max, left) => { visible, described, announced }` | none     | n/a      | Overrides the count's text for one field (G)                                                              |
| `variant`                | `variant`                | `MinnowFieldVariant`                                      | as Input | Yes      | Input's field styles (the same values), for a consistent look                                             |
| `spellcheck`             | `spellcheck`             | `boolean`                                                 | native   | Yes      | Passed to the textarea                                                                                    |
| Input's shared           | (as Input)               |                                                           |          |          | `label`, `hide-label`, `hint`, `error`, `required`, `readonly`, `disabled`, `placeholder`, `autocomplete` |

Methods: `select()`, `setSelectionRange()`, `setRangeText()`, `focus()`, `blur()`, and the form
methods (`checkValidity()`, `reportValidity()`, `setCustomValidity()`), as Input.

### Events

| Event    | Detail | When                                                             |
| -------- | ------ | ---------------------------------------------------------------- |
| `input`  | none   | As the user types (from the inner textarea, composed)            |
| `change` | none   | After the user commits a change (leaves the field after editing) |

### Slots and parts

- Slots: `label`, `hint`, `start`, `end` (as Input; `start` and `end` sit beside the first line).
- Parts: `base`, `label`, `field`, `input` (the textarea), `hint`, `error`, `start`, `end`, `count`.

### Tokens

Input's tokens renamed `--minnow-textarea-*` (background, text, border, radius, padding, focus
ring, hint and error colors, disabled and read-only), plus:

| Token                                                                                  | Fallback                     | Used for                                                                          |
| -------------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------- |
| `--minnow-textarea-count-fg`                                                           | `--minnow-color-text-subtle` | The count                                                                         |
| `--minnow-textarea-count-fg-limit`                                                     | `--minnow-color-danger-icon` | The count at the limit (plus its words)                                           |
| `--minnow-textarea-max-block-size`                                                     | `none`                       | `resize="auto"`: a height cap in length units when `max-rows` isn't set (Stage 6) |
| `--minnow-textarea-count-font-size`, `-line-height`, `-font-weight`, `-letter-spacing` | `--minnow-type-body-sm-*`    | The count's text, the body-sm role (CLAUDE.md section 4; added in Stage 6)        |

### Form behavior

Form-associated (`static formAssociated = true`) through `FormControlMixin`: the value, validity
from the inner textarea (`required`, `minlength`, `maxlength`, plus a custom `error`),
`formResetCallback` (back to `defaultValue`), `formStateRestoreCallback`, and fieldset-disabled.
Enter inserts a line break and never submits.

### Semantics

The native `<textarea>` in the shadow root (`textbox`, multi-line), named by the shadow `<label>`
around the label slot, described by the hint, the count, and the error (Input's description
order with the count added). The announcement is a separate polite status region, empty until near
the limit. Nothing as `role` / `aria-*` attributes on the host.

## Build results

### Stage 3: scaffold (2026-12-01)

- Files: `textarea.ts` (`MinnowTextarea`, registered as `minnow-textarea`, on `TextFieldMixin` and
  `FormControlMixin` with `delegatesFocus`), `textarea.styles.ts` (the `--minnow-textarea-*` tokens
  mapped onto the shared text field's private properties), and `textarea.test.ts` (one smoke
  test). Exported from `src/index.ts` (with the types `MinnowTextareaResize`,
  `MinnowTextareaCountFormatter`, and `MinnowTextareaCountText`) and as `minnow/textarea`.
- Every approved property is typed, with its converter: `rows` falls back to 3 and `max-rows` to no
  limit for values that aren't positive integers, and an unknown `resize` reads as `auto` (as
  Input's `type`). The render already has the native `<textarea>`, the value, and `change`; the
  count shows plain "count / max" until Stage 4.
- Checks: typecheck, ESLint, and Prettier clean; build and manifest (18 attributes, 10 parts,
  27 custom properties, `input` and `change` typed `Event`); `build:types` (47 elements) and
  `check:types` pass; the smoke test passes in Chromium, Firefox, and WebKit.
- Change from the approved API: `--minnow-textarea-count-fg-limit` falls back to
  `--minnow-color-danger-icon`, not `--minnow-color-danger-fg`. `danger-fg` is the near-black text
  drawn on a danger background, so it wouldn't mark the limit; `danger-icon` is the red Input's
  error text uses (the Tokens table is updated).
- For Stage 4: the shared text field types its native field as `HTMLInputElement`
  (`fieldInput`, `syncDescription()`), so the textarea passes through it as one at run time. Stage 4
  widens those types to `HTMLInputElement | HTMLTextAreaElement` and adds the count to the
  description, the locale terms, the live region, and `validationTarget()`.

### Stage 4: semantics and ARIA (2026-12-01)

- **Shared text field** (`src/internal/text-field.ts`): the native field is now typed
  `HTMLInputElement | HTMLTextAreaElement` (`nativeField`); `fieldInput` stays the single-line
  components' `<input>`. A new `extraDescription()` hook puts a component's own description
  elements between the hint and the error (Textarea's count). The `blocksImplicitSubmission` flag
  is now a getter a component can override: Textarea returns `false`, as a native `<textarea>`
  doesn't block implicit submission, so a form with one Input and a Textarea still submits on Enter
  in the Input (Stage 5 tests the key). Input, Spinbutton, and Combobox are unchanged; their suites
  pass.
- **The count** (decision B): `[part="count"]` holds the visible "18 / 20", `aria-hidden`, and a
  visually hidden "18 of 20 characters" (the `characterCount` term), which is the element the
  textarea's description references, so screen readers never read "18 slash 20". With no
  `maxlength`, or with `hide-count`, the count is hidden and taken out of the description.
- **The announcement:** a visually hidden `role="status"` region, empty until a second after typing
  pauses with 10% or less of the limit left, then the `charactersLeft` term ("2 characters left",
  "1 character left", "No characters left"), set a frame after clearing (Copy Button's rule).
  Only while focus is in the field; leaving it empties the region. A package-internal `statusTick`
  hook speaks it at once in tests (as Combobox).
- **Locale terms** `characterCount(count, max)` and `charactersLeft(remaining)` added to the
  registry, its tests' French translation, `docs/localization.spec.md`, and the docs site's term
  table; `countFormatter` overrides all three texts for one field.
- **Also added:** `validationTarget()` (required, read-only, disabled, `minlength`, `maxlength` on
  the inner textarea), the `[ariaTarget]()` hook for `<minnow-tooltip>`, and the selection
  API (as Input).
- **Addition to the approved API:** a `status` part for the live region, as Combobox has, since
  every structural shadow element gets a part (CLAUDE.md section 4).
- **Chromium's tree (CDP, 2026-12-01):**

  | Field                           | Role, name              | Description                                  | States                                                     |
  | ------------------------------- | ----------------------- | -------------------------------------------- | ---------------------------------------------------------- |
  | `label`, `hint`, `maxlength=20` | textbox "Message"       | "Tell us what happened. 18 of 20 characters" | multiline, required, invalid=false                         |
  | `hide-count`, `readonly`        | textbox "Notes"         | none                                         | multiline, readonly                                        |
  | label slot, `error`             | textbox "Bio"           | "Too short"                                  | multiline, invalid=true                                    |
  | `disabled`                      | textbox "Off"           | none                                         | multiline, disabled                                        |
  | the status region               | status (polite, atomic) | n/a                                          | holds "2 characters left" near the limit; "18 / 20" absent |

  Firefox and WebKit trees are checked in Stage 9.

- **Tests:** 28 new (semantics, the count, the announcement with its real one-second delay,
  validity, the tooltip order, the language, and axe in nine states); 29 in all, passing in
  Chromium, Firefox, and WebKit. The full suite passes: 2097 per engine, with Firefox's 2 known
  drag skips.
- **For Stage 10:** CLAUDE.md section 5's Input row says implicit submission counts "Input and
  Spinbutton"; it should say Textarea doesn't count, as natively.

### Stage 5: keyboard and focus (2026-12-01)

- **Keys:** none added; every key stays native (decision E: no Control / Command + Enter). Minnow
  cancels nothing, so Enter inserts a line break and never submits (even with a default button),
  and Escape still reaches a dialog.
- **Toolbar:** a `[toolbarItem]()` hook keeps every key in the textarea, as the toolbar already
  does for a native `<textarea>` (its arrows move between characters and lines, so the caret edge
  rule a single-line Input uses doesn't apply). Checked by removing the hook: the toolbar test
  then fails in all three engines.
- **Focus:** one Tab stop through `delegatesFocus`, with the textarea the first focusable element
  in the shadow root; `focus()` and an outside `<label for>` reach it. A click on the field's
  padding (Input's pointer handling) or on the count (the same handler, added to `[part="count"]`)
  focuses it. A re-render (the count updating) keeps the caret and selection.
- **Tests:** one per keyboard row, with real key events: Enter (line break, no submit); Enter in
  an Input beside a Textarea (the form submits, the Stage 4 rule); Control / Meta + Enter (nothing);
  Tab and Shift + Tab (focus moves, no tab character); the arrows (caret between characters and
  lines, not canceled); Home, End, Page Up, Page Down, and Escape (not canceled); typing (`input`
  on the host, then a not-composed `change` on leaving); the toolbar. Four focus tests. 41 in
  all, passing in Chromium, Firefox, and WebKit. The full suite passes: 2109 per engine, with
  Firefox's 2 known drag skips.

### Stage 6: styling and tokens (2026-12-01)

- **Rows and growing (decision C):** the textarea is `rows` lines tall at least
  (`min-block-size: calc(rows * 1lh)`, its own box content-only since the field draws the
  padding), in the page's line height. `resize="auto"` uses `field-sizing: content` up to
  `max-rows` lines (`max-rows * 1lh`), then scrolls; `vertical` and `none` are `rows` lines tall
  and scroll, `vertical` with the engine's handle. Read-only and disabled fields have no handle.
  `rows` and `max-rows` reach the styles as `--_rows` and `--_max-rows-size` on the shadow
  textarea (a `styleMap`, set through the CSSOM, so a Content Security Policy that blocks `style`
  attributes still allows it).
- **Change from the approved API:** `--minnow-textarea-max-block-size` caps the height only when
  `max-rows` isn't set (`max-rows` wins), instead of both applying, since CSS can't take the
  smaller of a length and `none`. The Tokens table is updated.
- **Layout:** the field aligns to the start, so adornments sit beside the first line (each at
  least one line tall); the typed text keeps the shared 16px floor.
- **The count:**
  - It sits below the field at the inline end, in `tabular-nums`, on the hint's row when there is
    one (amended 2026-12-09).
  - It reads the body-sm type role through four new tokens (`--minnow-textarea-count-font-size`,
    `-line-height`, `-font-weight`, `-letter-spacing`), as CLAUDE.md section 4 asks of secondary
    text. The hint and error keep Input's styles until the type plan's phase moves every text
    field together, so Textarea's hint matches Input's beside it.
  - At `maxlength` it takes `--minnow-textarea-count-fg-limit` through an internal `at-limit`
    custom state. The numbers ("10 / 10") carry the meaning, so the color isn't the only cue.
  - Disabled, it is the disabled color.
- **Found and fixed:** in right-to-left the bidi algorithm drew "10 / 40" as "40 / 10". The
  default visible count is now `dir="ltr"` (isolated), so it reads count then limit in every
  direction; a `countFormatter`'s text keeps the page's direction, since it may be words.
- **Checked in Chromium, Firefox, and WebKit** (screenshots and measurements, light, dark,
  right-to-left, forced colors, 200% text with a 2× display):
  - every engine gives the same lines (3 by default; 2 → 3 → 4, then scrolling, for
    `rows="2" max-rows="4"`; 2 and scrolling for `resize="none"`);
  - the same handles;
  - the count at 14px beside 16px text, at the inline end in both directions;
  - the forced-colors count in CanvasText;
  - no clipping at 200%.
- **Contrast:** the count and the limit color are at least 4.5:1 against the surface in light and
  dark (asserted). The field's edge, focus ring, and states are the shared text field's, already
  verified for Input.
- **Target size:** a one-row field is at least 24px tall (asserted).
- **Reflow:** at 320px a long label, hint, and unbroken word stay inside (asserted).
- **Reduced motion:** only the shared edge transition, 0s (asserted).
- **Tests:** 13 styling tests (rows; growing and the cap; the token cap; vertical and none;
  read-only and disabled handles; the 16px floor and adornments; the count's role, position, and
  direction; the limit color and contrast in light and dark; target size and the focus ring;
  reflow; reduced motion; forced colors; axe across the variants and states in light, dark, and
  right-to-left). 54 in all, passing in all three engines. The full suite passes: 2122 per
  engine, with Firefox's 2 known drag skips.
- **For Stage 9:** the engines' resize handles in Windows forced colors, and the count's
  direction with a real right-to-left translation.

### Stage 7: tests (2026-12-01)

22 tests added: 11 for properties, attributes, and events, and 11 for forms and validity.

Properties, attributes, and events:

- converters and fallbacks;
- reflection, and the attributes removed when unset;
- no empty attributes;
- `value` and `defaultValue`, with text content ignored and `null` reading as `''`;
- line breaks kept;
- an unknown variant warns once;
- no events from code changes;
- `maxlength` stopping typing exactly at the count (an emoji included);
- `setRangeText()` and `select()`;
- a pending announcement dropped on removal;
- a repeated announcement cleared first, so it is spoken again.

Forms and validity:

- `formAssociated` and `name=value` with line breaks;
- no name, disabled, and read-only;
- reset;
- state restore;
- length errors only for typed values;
- the error after leaving a changed field, not while typing;
- `invalid` on a submit check;
- `setCustomValidity()` against `error`;
- disabled and read-only not validated;
- `labels` and `form`;
- a moved element.

76 Textarea tests, passing in Chromium, Firefox, and WebKit. The full suite passes: 2144 per engine, with Firefox's 2 known drag skips.

Found while testing (decision B as approved, for the docs): the announcement starts at 10% or less of the limit left, so a limit under 10 is announced only when nothing is left (`maxlength="5"`: "No characters left", never "1 character left"). The visible and described count still update on every change.

Coverage of the spec's tables:

| Row                                       | Tests                                                                                                                                                            |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role: `textbox`, multi-line               | semantics: renders a native textarea; Chromium tree (Stage 4)                                                                                                    |
| Name                                      | semantics: label slot or attribute; hide-label; focus: outside `<label for>`                                                                                     |
| Description (hint, count, error, tooltip) | semantics: description order; count shown and hidden; tooltip order; visible count hidden, described form read                                                   |
| Required                                  | semantics: passed to the textarea; forms: required validity, `invalid` on submit check                                                                           |
| Invalid                                   | semantics: `aria-invalid` follows the shown error; forms: error after leaving, not while typing                                                                  |
| Read-only, disabled                       | semantics: passed to the textarea, fieldset; forms: read-only submitted, disabled not; not validated; styling: no handle                                         |
| Limit (`maxlength`, the count)            | semantics: code units; formatter; language; status region thresholds and delay; properties: typing stops at the limit, repeat announcement; styling: limit color |
| Enter                                     | keyboard: line break, no submit; Input beside a Textarea submits; Control / Meta + Enter                                                                         |
| Tab, Shift + Tab                          | keyboard: focus moves, no tab character; focus: one Tab stop                                                                                                     |
| Arrows                                    | keyboard: caret between characters and lines, not canceled; toolbar keeps them                                                                                   |
| Home, End, Page Up, Page Down, Escape     | keyboard: left to the engine                                                                                                                                     |
| Focus rules                               | focus: first focusable, `focus()`, `<label for>`, click on padding or count, disabled, caret kept                                                                |
| Events (`input`, `change`)                | keyboard: typing; properties: none from code                                                                                                                     |
| Form behavior                             | forms and validity (all)                                                                                                                                         |
| axe                                       | axe: nine states; styling: three variants × four states × light and dark × both directions                                                                       |

### Stage 8: documentation (2026-12-01)

- **`textarea.docs.md`:** usage, when to choose a native `<textarea>`, and examples:
  - a hint;
  - the character limit and count, with the small-limit note from Stage 7;
  - growing with `max-rows`;
  - `resize="vertical"` and `"none"`;
  - errors after submitting;
  - a custom `error`;
  - Control / Command + Enter added by the page (decision E's few lines);
  - the three variants;
  - read-only and disabled;
  - right-to-left, with `countFormatter`;
  - theming with tokens.

  Then the API summary, accessibility notes, known limits (`wrap="hard"`, text content, the
  shortcut, code units, autofill), and do / don't.

- **JSDoc** complete: the manifest lists every public property, 18 attributes, 31 custom
  properties, 11 parts, 4 slots, and the `input` and `change` events, with no undocumented
  public member.
- **Docs site:**
  - Textarea moves from the planned list to the built components, in Form controls after Input
    (`site/src/data/components.mjs`: summary, native element, forms, keys, and semantics rows).
  - It has a line-art illustration (`site/src/data/illustrations.mjs`).
  - The home page now says "Thirty-three built, thirteen planned".
  - Input's docs point multi-line text to Textarea.
  - The site builds (`npm run docs:build`), and the page appears on the keyboard map and screen
    reader pages.
- **Checked on the dev server:**
  - all 15 examples render, with no failed requests;
  - the right-to-left count reads "11 / 200";
  - in the shortcut example, Enter adds a line and Control + Enter sends.

## Stage 10 checklist, dry run (2026-12-01)

This is not the Stage 10 review: Stage 9 isn't done, so Stage 10 can't start (CLAUDE.md section
7). This dry run takes the section 8 checklist early, to find gaps before the review.

Checks run:

- `npm run typecheck`: clean.
- `npm run lint`: clean for Minnow's files. Prettier warns only about the two `.impeccable/`
  design-tool files.
- `npm run build`: succeeds.
- `npm run docs:manifest`: gives the same file twice.
- `build:cdn` and `check:cdn` pass; the autoloader maps `minnow-textarea`.
- `build:types` (47 elements) and `check:types` pass.
- The full `npm test`: Chromium and WebKit pass 2144; Firefox passes 2142, with the two native drag
  tests skipped. No failures.

| Checklist item (CLAUDE.md section 8)                                                | Status          | Evidence or gap                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met             | No APG pattern: the spec links the ARIA `textbox` role and the text field guidance it follows, and lists two deviations from native (no `wrap="hard"`, text content isn't the value). Stage 1 named the gap over a native `<textarea>`, as CLAUDE.md section 1 requires |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met             | A native `<textarea>` in the shadow root (section 3.3, native branch), named by a shadow `<label for>`, described by element reflection. The visible count is `aria-hidden`; the status region is the one ARIA role added. Nothing on the host (tested)                 |
| Every APG key is implemented and tested                                             | Met             | No APG keyboard table: every key is native and Minnow adds none (decision E). Each row of the spec's keyboard table has a test with real keys, including Enter not submitting and the toolbar keeping keys                                                              |
| Focus is visible, never lost, and restored where required                           | Met             | The shared field's ring (tested); one Tab stop; clicks on padding or the count focus the field; the caret survives re-renders. Nothing opens or closes                                                                                                                  |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met             | Nine single-state runs, the status announcing, and three variants × four states × light and dark × both directions                                                                                                                                                      |
| Screen reader results recorded for the full matrix                                  | **Open**        | Stage 9: the plan and `demos/textarea-example.html` are ready, and every result cell is empty. The pass settles whether the shadow-root status is spoken in every pairing                                                                                               |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met             | `--minnow-textarea-*` tokens with semantic fallbacks (the only raw value is the documented 1px of the visually-hidden rule); 11 parts documented; forced colors, RTL, reduced motion, 200%, and reflow tested                                                           |
| Works in plain HTML with no framework; form behavior tested                         | Met             | Every docs example is plain HTML; 11 form tests (submission with line breaks, disabled, read-only, reset, restore, validity, user-invalid timing, custom validity, moves)                                                                                               |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met             | No undocumented public member in the manifest; 11 examples cover the count, growing, the resize modes, errors, the shortcut, variants, read-only and disabled, RTL, and tokens                                                                                          |
| No breaking change without a changelog entry                                        | Met             | A new component: `.changeset/textarea.md` (minor). It also records the two new locale terms and the implicit-submission change (an Input beside a Textarea now submits on Enter, as natively, which is a fix)                                                           |
| Section 5 updated with any new difficulty                                           | **Met (fixed)** | CLAUDE.md diff applied 2026-12-01 (sections 5 and 6)                                                                                                                                                                                                                    |

**CLAUDE.md changes** (diff in the session scratchpad, `textarea-claude.diff`; applied 2026-12-01):

1. **Section 5, the Input row:** implicit submission counts "Input and Spinbutton but not
   Textarea, as natively".
2. **Section 5, a new Textarea row** after Spinbutton:
   - The difficulties:
     - `maxlength` counts code units;
     - `wrap="hard"` only works for a native submission;
     - a native textarea doesn't block implicit submission;
     - growing without a limit, and no `min()` with `none`;
     - the count reversed by the bidi algorithm in right-to-left;
     - "slash" being read;
     - announcing on every keystroke.
   - The mitigations:
     - the shared text field's `nativeField`, `extraDescription()`, and the overridable
       `blocksImplicitSubmission`;
     - rows in `lh` with `field-sizing`;
     - the count `aria-hidden` and `dir="ltr"`, described by a hidden sentence;
     - the delayed, focus-only status, with the small-limit note;
     - the toolbar hook;
     - the line height that tests need.
3. **Section 6, Labels and Hints:** Textarea added to both lists.

**Also open for the reviewer to accept** (each recorded in Build results):

- the `status` part, not in the approved API (Stage 4);
- the count's limit color falling back to `--minnow-color-danger-icon`, not `-danger-fg`
  (Stage 3);
- `--minnow-textarea-max-block-size` applying only without `max-rows` (Stage 6);
- the four count type tokens (Stage 6);
- the announcement threshold for limits under 10: only "No characters left" (Stage 7).

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-01 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build` (the page loads `dist/index.js`; `dist/` was rebuilt
   2026-12-01 and exports Textarea).
2. `demos/textarea-example.html` was generated on 2026-12-01 from the 11
   examples in `textarea.docs.md`, in order (`gen-textarea-page.py` in the session scratchpad).
   It adds two blocks: "Baseline: a native textarea", a native `<textarea>` with a `<label>`, a
   hint, and `maxlength`, to compare wording; and "Near the limit", a field 5 characters from a
   20-character limit. Each example has an `<h2>` label; "Start here" and "End here" fields give
   Tab fixed points. The build agent couldn't serve this page (local servers are blocked for
   it), so open it once and check that the fields show their counts; the same examples were
   checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/demos/textarea-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing.

### How to read "Expected"

The field is a native `<textarea>` in the element's shadow root: its role is the screen reader's
word for a multi-line text field ("edit, multi-line" in NVDA, "text area" in VoiceOver). Chromium's
name, description, and states were checked through CDP (Stage 4). A row passes when these are
conveyed:

- the label, the multi-line field role, and the value (or "blank");
- the description, in order: the hint, then the count ("50 of 160 characters"), then the error;
- "required", "invalid" (or "invalid entry"), "read only", "unavailable" / "dimmed" where set;
- near the limit only, a second after typing stops: "2 characters left", "1 character left",
  "No characters left".

Extra or wrong includes:

- the visible count read as "50 slash 160", or the count read twice;
- an announcement on every keystroke, or one far from the limit;
- an announcement after focus has left the field;
- a tab stop for the count or the status;
- Enter submitting the form.

Open questions this pass settles:

- whether a description that changes while focused (the count) is re-read by any screen reader
  (none is expected to; the live region carries the near-the-limit news);
- whether the polite status inside a shadow root is spoken in every pairing (Copy Button's and
  Combobox's open question; Chromium exposes it as a polite, atomic status);
- whether the announcement interrupts or queues behind typing echo;
- what VoiceOver on iOS reads for a multi-line field and its description.

### Scenarios (same for every pairing)

| #   | Element (example)                                                                                 | Must convey                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| S1  | "default": Tab from "Start here"                                                                  | "Message", multi-line text field, blank; "Tell us what happened, and what you expected instead."                               |
| S2  | "count": Tab to "Short bio"                                                                       | "Short bio", multi-line field, its value; "Shown on your public profile. 50 of 160 characters."; not "slash"                   |
| S3  | "count": type a word, pause two seconds                                                           | Typing echo only; no count announcement (far from the limit)                                                                   |
| S4  | "Near the limit" (15 of 20): Tab to "Tagline"; End; type ` f`, pause; type `ish`, pause; type `x` | After ` f` (17, 3 left): nothing; after `ish` (20): "No characters left"; `x` types nothing and says nothing new               |
| S5  | "Near the limit": Backspace once, pause; Tab away before a second passes                          | After the pause: "1 character left"; then Backspace and Tab away at once: nothing announced after leaving                      |
| S6  | "default": type `one`, Enter, `two`                                                               | A new line ("blank" or the line read); the form is not submitted; Tab still leaves the field                                   |
| S7  | "validation": Tab to "Send" and press it with the field empty                                     | Focus moves to "Feedback"; "required", "invalid"; the browser's message read with the hint                                     |
| S8  | "error": Tab to "Reply"                                                                           | "Reply", invalid, "Thanks!", then "Replies need a little more detail. Say what worked for you."                                |
| S9  | "shortcut": type `hi`, then Control + Enter (Command + Enter on a Mac)                            | "Sent." announced (the page's status); the text stays                                                                          |
| S10 | "states": Tab through                                                                             | "Terms you agreed to", read only, its value; "Internal notes" is skipped by Tab; reading mode says unavailable / dimmed        |
| S11 | "rtl": Tab to the Arabic field                                                                    | The Arabic label and hint (Arabic voice where available); then "11 of 200 characters" in English (no translation registered)   |
| S12 | Reading mode through "count"                                                                      | Label, field, hint, "50 of 160 characters" once; "50 / 160" not read                                                           |
| S13 | "Baseline": Tab to "Native bio"                                                                   | Record the native wording, to compare with S2 (the role and description should match apart from the count)                     |
| S14 | Tab from "Start here" to "End here"                                                               | One stop per field (the "error" and "resize" examples included), none for counts, hints, or statuses; "Internal notes" skipped |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Focus mode turns on in the fields by itself.
Steps start where the previous row ended unless they say otherwise.

| #   | Steps                                                                    | Actual announcement | Result |
| --- | ------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                                |                     |        |
| S2  | `Tab` until "Short bio"                                                  |                     |        |
| S3  | `End`; type ` today`; wait two seconds                                   |                     |        |
| S4  | `Tab` to "Tagline"; `End`; type ` f`; wait; type `ish`; wait; type `x`   |                     |        |
| S5  | `Backspace`; wait two seconds; `Backspace`; `Tab` at once; wait          |                     |        |
| S6  | `Shift+Tab` back to "Message"; type `one`, `Enter`, `two`; `Tab`         |                     |        |
| S7  | `Tab` to "Send"; `Enter`                                                 |                     |        |
| S8  | `Tab` to "Reply"                                                         |                     |        |
| S9  | `Tab` to the chat "Message"; type `hi`; `Control+Enter`                  |                     |        |
| S10 | `Tab` through "states"; then `Insert+Space` (browse mode), arrow through |                     |        |
| S11 | `Tab` to the Arabic field                                                |                     |        |
| S12 | Browse mode: `H` to "Example: count"; `Down Arrow` through it            |                     |        |
| S13 | `Tab` to "Native bio"                                                    |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to "End here"               |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. `VO` = `Control+Option`. Text
fields are Tab stops with Safari's defaults.

| #   | Steps                                                                             | Actual announcement | Result |
| --- | --------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                                         |                     |        |
| S2  | `Tab` until "Short bio"                                                           |                     |        |
| S3  | `Cmd+Down Arrow`; type ` today`; wait two seconds                                 |                     |        |
| S4  | `Tab` to "Tagline"; `Cmd+Down Arrow`; type ` f`; wait; type `ish`; wait; type `x` |                     |        |
| S5  | `Delete`; wait two seconds; `Delete`; `Tab` at once; wait                         |                     |        |
| S6  | `Shift+Tab` back to "Message"; type `one`, `Return`, `two`; `Tab`                 |                     |        |
| S7  | `Tab` to "Send"; `Space`                                                          |                     |        |
| S8  | `Tab` to "Reply"                                                                  |                     |        |
| S9  | `Tab` to the chat "Message"; type `hi`; `Cmd+Return`                              |                     |        |
| S10 | `Tab` through "states"; then `VO+Right Arrow` through them                        |                     |        |
| S11 | `Tab` to the Arabic field                                                         |                     |        |
| S12 | `VO+Right Arrow` through "Example: count"                                         |                     |        |
| S13 | `Tab` to "Native bio"                                                             |                     |        |
| S14 | Reload; click "Start here"; `Tab` repeatedly to "End here"                        |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move, double-tap a field to
edit and bring up the keyboard; type on the on-screen keyboard. S14 is "n/a"; S9 needs a hardware
keyboard (record "n/a" without one).

| #   | Steps                                                             | Actual announcement | Result |
| --- | ----------------------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to "Message"                                                |                     |        |
| S2  | Swipe to "Short bio"                                              |                     |        |
| S3  | Double-tap "Short bio"; type ` today`; wait two seconds           |                     |        |
| S4  | Double-tap "Tagline"; type ` f`; wait; type `ish`; wait; type `x` |                     |        |
| S5  | Delete once; wait; delete once more and swipe away at once        |                     |        |
| S6  | In "Message": type `one`, return, `two`                           |                     |        |
| S7  | Swipe to "Send"; double-tap with the field empty                  |                     |        |
| S8  | Swipe to "Reply"                                                  |                     |        |
| S9  | Hardware keyboard: in the chat field type `hi`, `Cmd+Return`      |                     |        |
| S10 | Swipe through "states"                                            |                     |        |
| S11 | Swipe to the Arabic field                                         |                     |        |
| S12 | Swipe through "Example: count" in order                           |                     |        |
| S13 | Swipe to "Native bio"                                             |                     |        |
| S14 | n/a on touch (record "n/a")                                       |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                     | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Label, field, hint, and count as on the docs site; the count under the field at the end; light and dark themes                                                   |        |      |         |                |              |
| Growing            | "growing": type six lines, the field grows each line, then scrolls after six; delete them, it shrinks back to two                                                |        |      |         |                |              |
| Resize modes       | "resize": the first has a drag handle that makes it taller (not wider); the second has none; "states" have none                                                  |        |      |         |                |              |
| Count and limit    | "count": the count follows typing; "Near the limit": at 20 the count turns the limit color and typing stops                                                      |        |      |         |                |              |
| Editing            | Undo (Cmd / Ctrl + Z) after typing restores the text step by step; spellcheck underlines a misspelling; paste works; the caret stays put while the count updates |        |      |         |                |              |
| Focus              | Tab shows the focus ring around the field; clicking the padding or the count puts the caret in the field                                                         |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Field edge, focus ring, count, and error icon visible; the resize handle visible. Others: "n/a"     |        |      |         |                |              |
| RTL                | "rtl": text from the right; the count at the left reading "11 / 200" (not "200 / 11"); the resize handle where the browser puts it                               |        |      |         |                |              |
| Touch              | iOS: tapping focuses without zooming in; the field grows while typing; the page scrolls the caret into view above the keyboard. Others: "n/a"                    |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: rows, count, and hint scale with the text; nothing scrolls sideways                                |        |      |         |                |              |

Defects and workarounds: <list, or "none">
