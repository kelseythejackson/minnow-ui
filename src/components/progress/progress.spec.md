# `minnow-progress` specification

**Status:** Stage 8 done 2026-12-02 (documentation); Stage 9 plan written and Stage 10 dry run done
2026-12-02; the manual pass is next
**Approval:** Kelsey Jackson, 2026-12-02, in chat: "Approve as drafted" (decisions A–J, each the
recommended option).
**Requested:** 2026-12-02 ("build the progress component"). Backlog row 35: "Progress bar and
spinner (`progressbar`); after Meter; a native-element exception (section 1)". CLAUDE.md section 1
lists Progress as an exception to "don't re-implement a native element" on one condition: **this
Stage 1 must name the gap it fills over a native `<progress>`, or the component is dropped.** The
section "The gap over a native progress" answers that; Stage 2 decides.

Items marked **measured** were tested on 2026-12-02 with Playwright in Chromium, Firefox, and
WebKit (Chromium's accessibility tree via CDP `Accessibility.getFullAXTree`, axe-core 4.14).
Items marked **verify** were not confirmed by a source or a test.

## APG pattern link

- **No APG pattern.** The [APG patterns index](https://www.w3.org/WAI/ARIA/apg/patterns/) (fetched
  2026-12-02) has no progress bar or spinner entry. As Card and Comparison do (CLAUDE.md 3.1), this
  spec links what the parts follow and lists what it does not do.
- **Role:** [WAI-ARIA 1.2, `progressbar`](https://www.w3.org/TR/wai-aria-1.2/#progressbar)
  (Recommendation, 6 June 2023) and the [ARIA 1.3 editor's draft](https://w3c.github.io/aria/#progressbar)
  (2 December 2026), fetched 2026-12-02. Superclasses `range` and `widget`; accessible name
  required, from the author; the value is read-only; for an indeterminate value the author should
  omit `aria-valuenow`. For a region being loaded, set `aria-busy="true"` on it until it's loaded and
  point `aria-describedby` at the progress bar. (Fetched through summaries of long pages: **verify**
  the exact wording before quoting.)
- **Related pattern:** [APG Meter](https://www.w3.org/WAI/ARIA/apg/patterns/meter/): "should not be
  used to indicate progress"; use `progressbar`. Minnow's Meter (`meter.spec.md`) is the sibling
  this component follows.
- **References:** [MDN, `<progress>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress)
  (last modified 10 November 2026) and [MDN, progressbar role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/progressbar_role)
  (last modified 20 November 2026), fetched 2026-12-02. MDN recommends the native `<progress>` over
  `role="progressbar"`, and says text inside `<progress>` is not an accessible label.
- **Motion:** [Understanding WCAG 2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)
  (updated 4 October 2026): a loading animation can be essential "if interaction cannot occur
  during that phase for all users and if not indicating progress could confuse users" (note 4); a
  loader that is the only content on the page needs no pause.
- **Not fetched:** ARIA in HTML's `progress` row (the fetch was refused). What it governs, author
  `aria-value*` on a native `<progress>`, was measured instead (below).

## What exists (measured, and in Minnow)

- **A native `<progress>` already has** the `progressbar` role (no other role allowed), `value`
  and `max` (default 1; no `min`), labelability (`<label>` names it, **measured**), and the
  `:indeterminate` pseudo-class.
- **Value rules (measured, all three engines alike):** `value="150" max="100"` reads `value` 100,
  `position` 1; an invalid `max` (`-3`) reads 1. With no `value` attribute the bar is
  indeterminate: `position` −1, `:indeterminate` matches, `value` reads 0, `max` 1.
- **Chromium's tree (measured):** `progressbar "Upload" value=30 valuemin=0 valuemax=100`;
  indeterminate: `progressbar "Indeterminate" valuemin=0 valuemax=1` with **no value**, as ARIA
  asks. Author `aria-valuenow`, `aria-valuemin`, `aria-valuemax` on a native `<progress>` **override**
  its own values in the tree (`value="40" aria-valuenow="10"` exposed 10), and axe reports nothing.
  CDP doesn't report `aria-valuetext` (CLAUDE.md section 5, All (testing)).
- **axe's blind spot (measured):** axe reports a nameless `div role="progressbar"`
  (`aria-progressbar-name`) but **not** a nameless native `<progress>`, in all three engines.
- **Visually hidden in a shadow root (measured):** a native `<progress>` with Meter's
  visually-hidden rule (CLAUDE.md section 5, visually hidden native controls) measured 1×1 in all
  three engines and stayed in Chromium's tree with its name (from a same-tree `aria-labelledby`)
  and value, determinate and indeterminate.
- **Rendering (measured):** default size 160×16 (Chromium), 162×18 (Firefox), 160×21 (WebKit),
  each with the engine's own colors and indeterminate animation. Styling needs `appearance: none`
  and engine pseudo-elements (`::-webkit-progress-bar`, `::-webkit-progress-value`,
  `::-moz-progress-bar`); there is no standard pseudo-element for the indeterminate animation, and
  the native animation isn't under the page's `prefers-reduced-motion` control (**verify** per
  engine).
- **In Minnow already:** Meter's structure (visually hidden native element, drawn `aria-hidden`
  track and fill, `label` attribute and slot, `hide-label`, `value-text`), the locale registry for
  built-in text (`src/internal/localize.ts`), and Alert for announcing completion.

## The gap over a native progress

| Gap                           | Native                                                                                                | What Minnow adds                                                                                                     |
| ----------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| A consistent, themeable look  | Different size, colors, and indeterminate animation per engine; pseudo-elements differ by engine      | A drawn bar (and ring) from tokens, the same in every engine, in light, dark, and forced colors                      |
| Indeterminate motion          | Each engine's own animation; no token, and reduced motion not consistently honored (**verify**)       | One animation from motion tokens, replaced by a gentle non-moving cue under `prefers-reduced-motion`                 |
| A spinner                     | None: authors draw a ring and add `role="progressbar"` and a name by hand (and often forget the name) | `shape="ring"`: the same element and semantics, drawn as a ring for inline and button use                            |
| A name that's never missing   | A nameless `<progress>` passes axe (measured), yet ARIA requires a name                               | A visible label (attribute or slot), or the built-in "Loading" name from the locale registry (decision D)            |
| Value text, seen and heard    | `aria-valuetext` by hand; nothing visible                                                             | `value-text`, read instead of a percentage and shown beside the bar, as Meter                                        |
| Author ARIA overriding values | Author `aria-value*` silently override the native values (measured)                                   | Minnow writes only `value`, `max`, and `aria-valuetext` on its own shadow `<progress>`; the host carries no `aria-*` |

Without the ring and the motion rules this is Meter with a different native element, which is
still worth having so the two look and behave alike; with them, it fills a gap every product hits
(the loading spinner) and is what Button's later loading state composes (backlog).

## Roles, states, and properties

| Item           | Value(s)                                     | Set on                                                                        | Driven by                  | Requirement          |
| -------------- | -------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------- | -------------------- |
| Role           | `progressbar` (native)                       | Shadow `<progress part="native">`, visually hidden                            | Always                     | ARIA; MDN            |
| Value, range   | `value`, `max` (min is always 0)             | The shadow `<progress>`'s attributes                                          | The properties             | ARIA                 |
| Indeterminate  | No `value` attribute (so no `aria-valuenow`) | The shadow `<progress>`                                                       | `value` unset (decision C) | ARIA ("SHOULD omit") |
| Value text     | `aria-valuetext`                             | The shadow `<progress>`                                                       | `value-text` (decision E)  | ARIA                 |
| Name           | The label (slot or `label`), else "Loading"  | `aria-labelledby` the shadow label span (same tree), else `aria-label` (term) | Decision D                 | ARIA (name required) |
| Bar or ring    | Decorative                                   | Shadow `part="track"` / `part="fill"`, `aria-hidden`                          | The value, `shape`         |                      |
| Host semantics | No `role` / `aria-*` attributes on the host  | Host                                                                          | CLAUDE.md 3.3              |                      |

## Keyboard

Not applicable: a progress bar isn't focusable and has no keys (ARIA: read-only `range`).

## Focus rules

- Never focusable; never moves focus.
- When it is removed (loading done) it can't take focus with it, since it never has it. Where the
  loaded content should get focus is the author's call; the docs say so.

## Flagged risks

| Source          | Difficulty                                                                                                     | Mitigation                                                                                                                                                                 | Status     |
| --------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Meter (row)     | A visually hidden native control stays larger than 1px in WebKit                                               | Meter's rule: `appearance: none`, zero margin, padding, border (measured 1×1 here)                                                                                         | Designed   |
| new (measured)  | axe passes a nameless native `<progress>`                                                                      | Decision D always gives a name; a test asserts axe's blind spot so a fix in axe is noticed (CLAUDE.md section 5 practice)                                                  | Designed   |
| new (measured)  | Author `aria-value*` on a native `<progress>` override its values                                              | Minnow writes none of them; values come only from `value` and `max`                                                                                                        | Designed   |
| new             | Screen readers handle `progressbar` updates differently (NVDA may beep or speak on change; others say nothing) | No live region of Minnow's own (decision G); Stage 9 records what each pairing does when the value changes; the docs show `aria-busy` and an Alert for completion          | **verify** |
| new             | `aria-valuetext` on a native `<progress>`: allowed by ARIA in HTML and read?                                   | Not reported by CDP (known); the DOM attribute is tested and Stage 9 listens for it. Meter's `aria-valuetext` on `<meter>` is the same question, still open in its Stage 9 | **verify** |
| WCAG 2.2.2      | An indeterminate animation that runs for more than 5 seconds beside other content                              | Decision H: reduced motion stops the movement; the docs cite note 4 (essential while loading) and tell authors to remove the indicator when loading ends                   | Designed   |
| new             | The indeterminate animation and right-to-left: the sweep should run from the inline start                      | Logical keyframes (`inset-inline-start`) or a direction-aware transform; tested in RTL                                                                                     | Designed   |
| Forced colors   | Fill and track colors vanish; the ring's stroke is an SVG paint                                                | Track edge and fill `CanvasText` (Meter's choice), the ring's strokes `CanvasText` with `forced-color-adjust: none` where needed; tested where the property exists         | Designed   |
| All (slotted)   | Label slot content read before the first render                                                                | Meter's approach: read the children in `willUpdate`, `slotchange` requests a render                                                                                        | Designed   |
| All (reflected) | A `value` that is "unset" must not start as `null` and rewrite the author's attribute                          | Store `undefined` until set; treat an attribute removed (Lit gives `null`) as unset                                                                                        | Designed   |

## Semantics placement

- **Branch A, a native element in the shadow root:** `<progress part="native">`, visually hidden
  but in the accessibility tree, with `value` (only when determinate), `max`, and `aria-valuetext`.
  The drawn bar or ring is `aria-hidden`. Nothing on the host.
- **Name:** `aria-labelledby` the shadow label span around the `label` slot (same tree, as Meter;
  not a `<label>` wrapping the control, which Meter found can fold the value into the name); with
  no label, `aria-label` from the locale term `loading` ("Loading").
- No IDREFs cross a boundary. A page's `aria-describedby` from a loading region points at the
  host (same tree as the region). Measured in Stage 8 (Chromium, CDP): the region's description
  is the label and the visible value text ("Uploading 3 of 10 files"), where a native
  `<progress>` gave only its value ("0.3"); the docs recommend it. Firefox and Safari in Stage 9.

## Reviewer decisions

Approved as drafted on 2026-12-02: each decision below is the recommended option (bold).

- **A. Scope.**
  - **Recommended:** one element for a linear bar and a ring, determinate or indeterminate, with a
    label and an optional value text. No segmented, stepped, or buffered bars (video buffering), no
    vertical bars, no "paused" or "error" states (authors pair it with an Alert).
  - Alternative: bar only now; the ring later with Button's loading state.
- **B. Semantics.**
  - **Recommended:** a native `<progress>` in the shadow root, visually hidden, with a drawn bar or
    ring shown (`aria-hidden`), as Meter decision B. Native support (MDN's advice), consistent looks.
  - Alternative: style the native `<progress>` with engine pseudo-elements: no ring, and no
    control over the indeterminate animation.
  - Alternative: `progressbar` on the host through `ElementInternals`: MDN advises the native
    element.
- **C. Indeterminate.**
  - **Recommended:** mirror native: no `value` means indeterminate. `value` is `number | undefined`
    (removing the attribute, or setting `undefined`, makes it indeterminate), and a read-only
    `indeterminate` getter says which. `<minnow-progress>` alone is a spinner-like busy bar, as
    `<progress>` alone is.
  - Alternative: a boolean `indeterminate` attribute that wins over `value` (Shoelace's choice):
    explicit, but two ways to say one thing and unlike the native element.
- **D. Naming.**
  - **Recommended:** the Labels rule (CLAUDE.md section 6): `label` attribute or `label` slot,
    `hide-label`. With neither, the name is the built-in term `loading` ("Loading"), so a progress
    bar is never nameless (ARIA requires a name; axe misses it). The `label` attribute is the
    per-element override the Built-in text rule asks for; with `hide-label` it gives a ring an
    invisible name ("Saving").
  - Alternative: no default name, and a console warning when nameless (as Card's heading warning).
- **E. Value text.**
  - **Recommended:** as Meter decision D: `value-text` sets `aria-valuetext` and is shown beside
    the bar (beside the ring for `shape="ring"`). Without it, nothing is shown and screen readers
    read the value (usually as a percentage).
  - Alternative: a `show-value` boolean that shows a locale-formatted percentage (`Intl`) when no
    `value-text` is set.
- **F. Defaults.**
  - **Recommended:** mirror native and Meter decision F: `max` 1, so `<minnow-progress value="0.4">`
    behaves like `<progress value="0.4">`; the docs show `max="100"` for percentages. Value clamped
    to 0–`max`; an invalid or non-positive `max` reads 1 (measured native rule).
  - Alternative: `max` defaults to 100.
- **G. Updates and completion.**
  - **Recommended:** no live region of its own. Screen readers read the current value when the
    user reaches the bar; some report changes themselves (Stage 9 records which). The docs show
    `aria-busy` on the loading region and an Alert (polite) for "Upload complete" or a failure.
  - Alternative: a `live` option that announces progress at intervals (every 10%, say) through a
    status region, as Textarea's count does near its limit.
- **H. Motion.**
  - **Recommended:** the indeterminate bar sweeps a segment from the inline start to the end; the
    ring rotates an arc. Determinate fills ease with the motion tokens, as Meter. Under
    `prefers-reduced-motion: reduce` nothing moves: the indeterminate bar and ring show a static
    partial fill that slowly fades in and out (opacity only), so it still reads as busy. One loop
    duration token, `--minnow-progress-duration` → a new semantic `--minnow-motion-duration-loop`
    (1.5s), since the existing durations are for transitions.
  - Alternative: under reduced motion, a fully static indicator (no opacity change).
- **I. Look and tokens.**
  - **Recommended:** the bar is Meter's track (surface-hover background, a 3:1 border, full radius,
    `--minnow-space-2` thick) with an **action-colored** fill (`--minnow-color-action-bg`, Loft's
    green), since progress is the product's own activity, not a measured quantity. The ring is an
    SVG circle pair sized from `--minnow-control-size` with a stroke from `--minnow-border-width-strong`.
    Forced colors: `CanvasText` edge and fill (as Meter).
  - Alternative: the text-colored fill (Meter's neutral fill), for a quieter look.
- **J. Name and files.**
  - **Recommended:** `minnow-progress` in `src/components/progress/`, one element, `shape` attribute
    (`bar` | `ring`, default `bar`, reflects). `shape` is its own attribute, not a `variant` value
    (section 6, Variants: one attribute per axis; `variant` stays free for emphasis or tone later).
  - Alternative: two elements, `minnow-progress` and `minnow-spinner` (Shoelace, Spectrum).

### Deviations

| Decision                                                               | Reason                                                                                    | Source             |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------ |
| A native `<progress>` for semantics, visually hidden; a drawn bar/ring | Decision B: native semantics (MDN's advice) with consistent, themeable visuals            | MDN; CLAUDE.md 3.2 |
| A default name ("Loading") when the author gives none                  | Decision D: ARIA requires a name and axe doesn't catch a nameless `<progress>`            | ARIA; measured     |
| No live announcements of its own                                       | Decision G: frequent updates would talk over the user; completion is announced with Alert | Meter decision G   |
| Reduced motion replaces the sweep with an opacity fade                 | Decision H: native engines differ here; WCAG 2.2.2 and 2.3.3                              | WCAG               |

## API (approved 2026-12-02)

### Properties and attributes

| Property        | Attribute    | Type                  | Default     | Reflects | Native equivalent | Description                                                                                |
| --------------- | ------------ | --------------------- | ----------- | -------- | ----------------- | ------------------------------------------------------------------------------------------ |
| `value`         | `value`      | `number \| undefined` | `undefined` | No       | `progress.value`  | The value, clamped to 0–`max`; unset means indeterminate (decision C)                      |
| `max`           | `max`        | `number`              | `1`         | No       | `progress.max`    | The upper bound; invalid or ≤ 0 reads 1 (decision F)                                       |
| `indeterminate` | none         | `boolean` (read-only) | `true`      | n/a      | `:indeterminate`  | Whether `value` is unset                                                                   |
| `shape`         | `shape`      | `'bar' \| 'ring'`     | `'bar'`     | Yes      | none              | Drawn as a bar or a ring (decision J); unknown values read as `bar` and warn once per page |
| `label`         | `label`      | `string \| undefined` | `undefined` | No       | `<label>`         | The visible label as plain text; the `label` slot wins (section 6, Labels)                 |
| `hideLabel`     | `hide-label` | `boolean`             | `false`     | Yes      | none              | Hides the label visually; it stays the name                                                |
| `valueText`     | `value-text` | `string \| undefined` | `undefined` | No       | `aria-valuetext`  | Words for the value, read instead of a percentage and shown beside the bar (decision E)    |

No methods, no events (a progress bar changes only when the author sets it; section 6, events fire
on user action). Types exported: `MinnowProgressShape` (a `const` array and a union, as variants).

### Built-in text

| Term      | English   | Used for                                    | Override                    |
| --------- | --------- | ------------------------------------------- | --------------------------- |
| `loading` | "Loading" | The name when there's no label (decision D) | `label` (with `hide-label`) |

Added to `MinnowTranslationTerms`, the built-in English, and `docs/localization.spec.md`.

### Slots

| Slot    | Purpose                                                    |
| ------- | ---------------------------------------------------------- |
| `label` | The visible label, for markup; wins over `label`. Names it |

### Parts

| Part     | Element                          | Description                                                                  |
| -------- | -------------------------------- | ---------------------------------------------------------------------------- |
| `base`   | `<div>`                          | Wraps the label, the indicator, and the value text                           |
| `label`  | `<span>`                         | Wraps the `label` slot; hidden when empty                                    |
| `native` | `<progress>`                     | The native progress bar, visually hidden; carries the role, value, and name  |
| `track`  | `<div>` (bar), `<circle>` (ring) | The background                                                               |
| `fill`   | `<div>` (bar), `<circle>` (ring) | The filled part: the value's share, or the moving segment when indeterminate |
| `value`  | `<span>`                         | The visible value text (with `value-text`); hidden from screen readers       |

States: `:state(indeterminate)` on the host, for author styling.

### Tokens

| Component token                     | Semantic fallback                           | Used for                                 |
| ----------------------------------- | ------------------------------------------- | ---------------------------------------- |
| `--minnow-progress-track-bg`        | `--minnow-color-surface-hover`              | Track                                    |
| `--minnow-progress-track-border`    | `--minnow-color-border`                     | Track edge (3:1 against the page)        |
| `--minnow-progress-fill`            | `--minnow-color-action-bg`                  | Fill (3:1 against the track)             |
| `--minnow-progress-block-size`      | `--minnow-space-2`                          | Bar thickness                            |
| `--minnow-progress-min-inline-size` | `--minnow-size-meter`                       | Bar's shortest width (Meter's fix)       |
| `--minnow-progress-radius`          | `--minnow-radius-full`                      | Bar corners                              |
| `--minnow-progress-ring-size`       | `--minnow-control-size`                     | Ring diameter                            |
| `--minnow-progress-ring-width`      | `--minnow-border-width-strong`              | Ring stroke                              |
| `--minnow-progress-gap`             | `--minnow-space-1`                          | Label, indicator, and value text spacing |
| `--minnow-progress-duration`        | `--minnow-motion-duration-loop` (new, 1.5s) | One indeterminate loop                   |

- **Forced colors:** `CanvasText` track edge and fill; the ring's strokes the same.
- **RTL:** the fill grows, and the indeterminate segment sweeps, from the inline start.
- **Motion:** decision H.

### Form behavior

- Not form-associated (`<progress>` isn't a form control).

## Build results

### Stage 3: scaffold (2026-12-02)

- **Files:** `progress.ts`, `progress.styles.ts`, `progress.test.ts`, this spec, and
  `progress.docs.md`. `src/index.ts` exports `MinnowProgress`, `PROGRESS_SHAPES`, and
  `MinnowProgressShape`; `package.json` has a `./progress` export.
- **Class:** `value` (`number | undefined`, a converter so a removed attribute reads `undefined`,
  never `null`: CLAUDE.md section 5, reflected properties), `max` (1), `shape` (reflects; a
  converter reads unknown values as `bar` and warns once per page), `label`, `hideLabel`
  (reflects), `valueText`, and the read-only `indeterminate` getter.
- **Locale:** the `loading` term ("Loading") in `MinnowTranslationTerms`, the built-in English,
  the French test translation, the docs' term table, and `docs/localization.spec.md`.
- **Token:** `--minnow-motion-duration-loop` (1.5s) over a new global `--minnow-scale-duration-1500`;
  not zeroed under reduced motion (decision H). Recorded in `docs/theming.md`, section 5.

### Stage 4: semantics (2026-12-02)

- A shadow `<div part="base">` with the label span (`id="label"`, hidden when empty), the native
  `<progress part="native">` (visually hidden: Meter's rule), the drawn indicator (`aria-hidden`),
  and, with `value-text`, `<span part="value" aria-hidden="true">`.
- The `<progress>` gets `max`, and `value` only while determinate (an attribute binding, so it is
  removed when `value` is unset, which makes the native element indeterminate again).
  `aria-labelledby="label"` with a label, else `aria-label` from the `loading` term;
  `aria-valuetext` from `value-text`. Nothing on the host; `:state(indeterminate)` through
  `ElementInternals`.
- **Ring:** an `aria-hidden` `<svg class="ring">` with two `<circle>`s (`part="track"` and
  `part="fill"`), `pathLength="100"` so the fill's dash is its percentage. No `viewBox`, so the
  stroke width is the token's in CSS pixels; `r` is `calc(50% - stroke / 2)`.

**Chromium's accessibility tree (CDP, every example on the docs page plus two added):**

```text
progressbar "Loading" (no value) valuemin=0 valuemax=1          (no label: the term)
progressbar "Saving" (no value) valuemin=0 valuemax=1           (ring, hide-label)
progressbar "Uploading photos" value=0.3 valuemin=0 valuemax=1
progressbar "Uploading" value=3 valuemin=0 valuemax=10          (value-text set)
progressbar "التحميل" value=0.4 …                               (RTL)
```

The drawn bar, ring, and visible value text aren't in the tree. `aria-valuetext` isn't reported
by CDP (known); it is tested in the DOM and is a Stage 9 check.

### Stage 5: keyboard and focus (2026-12-02)

No keys (a read-only `range`). Tests: not a Tab stop as a bar or a ring; value changes,
indeterminate, and removal never move focus; arrow, Home, End, and Page keys pressed elsewhere
change nothing.

### Stage 6: styling and tokens (2026-12-02)

- **Bar:** Meter's grid and track; the fill is `--minnow-color-action-bg` (Loft's green), its
  width `calc(var(--_value) * 1%)` from a `--_value` custom property the element sets. Contrast,
  measured in tests: fill against track 3:1 or more and track edge against page 3:1 or more, light
  and dark; the ring's fill 3:1 against the page.
- **Ring:** `inline-block`, the ring first and the label and value text beside it; the fill
  starts at the top and runs clockwise (counter-clockwise in right-to-left, by mirroring). At 0
  the fill's `stroke-opacity` is 0, so the round cap doesn't draw a dot.
- **Indeterminate (decision H):** the bar's fill is a 40% segment translated from −100% to 250% of
  its own width (just before the start to just past the end), flipped by `--_dir` in right-to-left;
  the ring shows a quarter arc and turns. One loop per `--minnow-progress-duration` (1.5s).
- **Reduced motion:** determinate fills change instantly (the transition tokens are 0s); the
  indeterminate segment and arc stay at the start and fade between full and 0.4 opacity.
- **Forced colors:** `CanvasText` bar edge and fill (the fill opts out of the adjustment, as
  Meter), the ring's fill `CanvasText` and track `GrayText`.
- **Raw values, recorded (as Meter's `fit-content(40%)` and the visually-hidden 1px):** the 40%
  segment, the 250% / −100% sweep ends that follow from it, the quarter arc (25 of 100), the 0.4
  fade, and the `* 1000` that turns any value above 0 into full stroke opacity. These are
  proportions of the drawing, not theme values.

### Stage 7: tests (2026-12-02)

36 tests in `progress.test.ts` plus one in `src/internal/localize.test.ts`, all passing twice in
Chromium, Firefox, and WebKit; the full suite is 2,250 per engine (one menubar type-ahead test
timed out once under load in Firefox and once in Chromium in this session; it passes alone, and
Progress doesn't touch it).

| Spec row                   | Tests                                                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Role, value, range         | native progress with value and max; the native rules (clamping, invalid max, unparsable value)            |
| Indeterminate (decision C) | no value attribute, `position` −1, `:indeterminate`, `:state(indeterminate)`; set and unset; removed attr |
| Value text                 | `aria-valuetext` and shown, hidden; none without it                                                       |
| Name (decision D)          | label slot or attribute; "Loading" with neither; the locale (French); a slot added later; hide-label      |
| Bar or ring                | drawn and `aria-hidden`; switching shape; an unknown shape warns once                                     |
| Host semantics, focus      | no role or `aria-*` on the host, never focusable; not a Tab stop; focus never moves; keys change nothing  |
| Styling (Stage 6)          | the 10 styling tests                                                                                      |
| axe                        | slotted label, label, value text, indeterminate, rings; dark and RTL; **axe's blind spot**                |

**One defect found while testing, in the tests:** in WebKit the reduced-motion test failed only
after other tests had run. Measured: a shared (constructable) shadow stylesheet whose shadow roots
have all been disconnected keeps its old media-query result when Playwright changes the emulated
media, and a new element is styled for the old media; Chromium and Firefox re-evaluate. Calling
`matchMedia()` didn't help; keeping one element connected for the whole file did. Recorded in
CLAUDE.md section 5. Whether Safari does the same when a person changes the setting (with no
progress bar on the page at that moment) is a Stage 9 check.

### Stage 8: documentation (2026-12-02)

- **JSDoc:** every property, attribute, the slot, six parts, the `indeterminate` state
  (`@cssstate`, which the manifest records as `cssStates`), and ten custom properties. Framework
  typings and editor data regenerate and `npm run check:types` passes.
- **`progress.docs.md`:** usage; progress, meter, or a message; seven runnable examples (a bar,
  still loading, value text, spinners, updating with `aria-busy` and a completion Alert,
  right-to-left, tokens); the API; accessibility notes; known limits; do and don't.
- **Site:** Progress joins the Feedback group with an illustration and leaves the planned list
  ("Thirty-four built, twelve planned"); Meter's docs link to it. `npm run docs:build` passes.
  The localization page's term table had an unresolved merge conflict (committed in `47ad96c`);
  resolved with every row from both sides, plus `loading`.
- **Changeset:** `.changeset/progress.md` (minor).
- **Measured on the docs page (Chromium, CDP):** a region with `aria-describedby` pointing at the
  progress host is described as "Uploading 3 of 10 files" (label and value text), where a native
  `<progress>` gives "0.3"; the docs now recommend it, and the update example uses it.
- **Checked in the browser pane:** every example renders, without console errors; the update
  example advances the bar, sets and clears `aria-busy`, and ends with a success Alert.

## Stage 10 checklist, dry run (2026-12-02)

Not the Stage 10 review: Stage 9 is not done.

| Checklist item (CLAUDE.md section 8)                                                | Status   | Evidence or gap                                                                                                       |
| ----------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met      | No APG pattern: links the ARIA role, APG Meter, MDN, and WCAG 2.2.2; four deviations; the gap over native (section 1) |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met      | Native `<progress>` in the shadow root (branch A); nothing on the host; Chromium's tree checked                       |
| Every APG key is implemented and tested                                             | Met      | None exist; focus rules tested                                                                                        |
| Focus is visible, never lost, and restored where required                           | Met      | Never focusable                                                                                                       |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met      | Bar and ring, determinate and indeterminate, labeled and not, dark, RTL                                               |
| Screen reader results recorded for the full matrix                                  | **Open** | Stage 9: plan and test page ready; every result cell is empty                                                         |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met      | Drawing proportions recorded (Stage 6); six parts; forced colors, RTL, reduced motion tested                          |
| Works in plain HTML with no framework; form behavior tested                         | Partly   | Not a form control; `progress-example.html` loads in all three engines (Playwright), to run by hand in Stage 9        |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met      | Manifest has every item; seven examples cover determinate, indeterminate, value text, ring, update, RTL, tokens       |
| No breaking change without a changelog entry                                        | Met      | New component; `.changeset/progress.md` lists the new token and term                                                  |
| Section 5 updated with any new difficulty                                           | Met      | A Progress row and the WebKit shadow-stylesheet media row                                                             |

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Written 2026-12-02 by the build agent, which cannot run screen
readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `progress-example.html` in the repository root was generated on 2026-12-02 from every example
   in `progress.docs.md`, in order, plus a native baseline. It loads in Chromium, Firefox, and
   WebKit with every element defined (checked with Playwright). If the examples change,
   regenerate it the same way.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/progress-example.html`. Reload before each pairing.

### How to read "Expected"

Record exactly what is spoken, including the role word ("progress bar", "busy indicator", or
none) and how the value is read. A row passes when the name and the value (or value text, or no
value while indeterminate) are conveyed and nothing extra or wrong is. Extra or wrong includes:
the progress bar read twice (the hidden native one and the drawn one), the value text read twice,
a percentage read where `value-text` is set, a value read for an indeterminate bar, or the
progress bar reached by Tab.

### Scenarios (same for every pairing)

| #   | Element (example)                                                | Must convey                                                                                                                                                                                                            |
| --- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": reading cursor                                        | The label "Uploading photos" and the progress bar named the same, at 30%; read once                                                                                                                                    |
| S2  | "indeterminate": reading cursor                                  | Progress bar "Loading your files", with no value (some say "busy" or "indeterminate")                                                                                                                                  |
| S3  | "value-text": reading cursor                                     | Progress bar "Uploading", value "3 of 10 files" (not "30%"); the visible text not read a second time                                                                                                                   |
| S4  | "ring": reading cursor                                           | Three progress bars: "Saving" (label shown), "Saving" (hidden label, still named), "Syncing" at "60%"                                                                                                                  |
| S5  | "update": activate "Upload files", wait, then move into the list | What the reader says as the value changes (nothing, beeps, or values: record it); the region "Uploaded files" busy and described by "Uploading 3 of 10 files"; at the end, "Upload complete: 10 files." announced once |
| S6  | "rtl": reading cursor                                            | "التحميل" at "٤٠٪"; "جارٍ التحميل" with no value                                                                                                                                                                       |
| S7  | "theming": reading cursor                                        | "Backup" at "45%"; "Preparing your report" with no value                                                                                                                                                               |
| S8  | Baseline: native progress bars                                   | Compare with S1 and S2: the same role word and value reading                                                                                                                                                           |
| S9  | Tab from "Start here" to "End here"                              | Tab reaches only "Upload files"; never a progress bar                                                                                                                                                                  |

### NVDA + Firefox (Windows)

Browse mode: `H` to each example's heading, then `Down Arrow`. For S5, also note whether NVDA's
"Progress bar output" setting (Object presentation) beeps or speaks the updates.

| #   | Steps                                                                | Actual announcement | Result |
| --- | -------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `H` to "Example: default"; `Down Arrow` through it                   |                     |        |
| S2  | `H` to "Example: indeterminate"; `Down Arrow` through it             |                     |        |
| S3  | `H` to "Example: value-text"; `Down Arrow` through it                |                     |        |
| S4  | `H` to "Example: ring"; `Down Arrow` through it                      |                     |        |
| S5  | `Tab` to "Upload files"; `Enter`; listen; `Down Arrow` into the list |                     |        |
| S6  | `H` to "Example: rtl"; `Down Arrow` through it                       |                     |        |
| S7  | `H` to "Example: theming"; `Down Arrow` through it                   |                     |        |
| S8  | `H` to "Baseline: native progress bars"; `Down Arrow` through it     |                     |        |
| S9  | Click "Start here"; `Tab` repeatedly to "End here"                   |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

`VO` = `Control+Option`; `VO+Command+H` moves to the next heading. For S5 and S9, turn on
Safari's "Press Tab to highlight each item on a webpage" (CLAUDE.md section 5, Button row).

| #   | Steps                                                                    | Actual announcement | Result |
| --- | ------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `VO+Command+H` to "Example: default"; `VO+Right Arrow` through it        |                     |        |
| S2  | Next heading; `VO+Right Arrow` through it                                |                     |        |
| S3  | Next heading; `VO+Right Arrow` through it                                |                     |        |
| S4  | Next heading; `VO+Right Arrow` through it                                |                     |        |
| S5  | `Tab` to "Upload files"; `Space`; listen; `VO+Right Arrow` into the list |                     |        |
| S6  | Next heading; `VO+Right Arrow` through it                                |                     |        |
| S7  | Next heading; `VO+Right Arrow` through it                                |                     |        |
| S8  | Next heading; `VO+Right Arrow` through it                                |                     |        |
| S9  | Click "Start here"; `Tab` repeatedly to "End here"                       |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Use the computer's LAN address instead of `localhost`. Swipe right through each example;
double-tap to activate. S9 is "n/a".

| #   | Steps                                                  | Actual announcement | Result |
| --- | ------------------------------------------------------ | ------------------- | ------ |
| S1  | Swipe through "Example: default"                       |                     |        |
| S2  | Swipe through "Example: indeterminate"                 |                     |        |
| S3  | Swipe through "Example: value-text"                    |                     |        |
| S4  | Swipe through "Example: ring"                          |                     |        |
| S5  | Double-tap "Upload files"; listen; swipe into the list |                     |        |
| S6  | Swipe through "Example: rtl"                           |                     |        |
| S7  | Swipe through "Example: theming"                       |                     |        |
| S8  | Swipe through "Baseline: native progress bars"         |                     |        |
| S9  | n/a on touch (record "n/a")                            |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                           | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Bars are rounded, with an edge, filled in green to their value; rings are round, the fill starting at the top; same in every browser; light and dark                   |        |      |         |                |              |
| Indeterminate      | The segment sweeps smoothly start to end and loops; the ring turns; no browser-drawn bar anywhere                                                                      |        |      |         |                |              |
| Update             | "Upload files" fills the bar step by step (eased), then it disappears and a green Alert appears                                                                        |        |      |         |                |              |
| Reduced motion     | OS "reduce motion" on: nothing sweeps or turns; the segment and arc fade in and out; fills jump. Also: turn it on with the page open and scroll to a ring, then reload |        |      |         |                |              |
| Forced colors      | Windows Contrast theme: bar edges and fills, and ring arcs, are visible. Others: "n/a"                                                                                 |        |      |         |                |              |
| RTL                | The Arabic bar fills from the right; the sweep runs right to left                                                                                                      |        |      |         |                |              |
| 200% zoom / reflow | 200% zoom, and a 320 CSS px window: bars stay at least 10rem or fill the space, text wraps, nothing overflows sideways                                                 |        |      |         |                |              |

Defects and workarounds: <list, or "none">
