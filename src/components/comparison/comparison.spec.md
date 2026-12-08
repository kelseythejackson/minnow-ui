# `minnow-comparison` specification

**Status:** Stage 1 done 2026-12-01; Stage 2 approved 2026-12-01; Stage 3 done 2026-12-01; Stage 4 done 2026-12-01; Stage 5 done 2026-12-01; Stage 6 done 2026-12-01; Stage 7 done 2026-12-01; Stage 8 done 2026-12-01; Stage 9 plan and test page (`comparison-example.html`) written 2026-12-01, manual pass next; Stage 10 checklist dry run 2026-12-01 (CLAUDE.md diff applied 2026-12-01)
**Approval:** Kelsey Jackson, 2026-12-01, in chat: "Approve as drafted" (decisions A–J; F, Shift +
Arrow, decided by Minnow's rules: not added).
**Requested:** Kelsey Jackson, 2026-12-01, in chat ("build a image comparison component"), with
four references: shadcn's [Comparison](https://www.shadcn.io/ui/comparison), ARC UI's
[Image Compare](https://arcui.dev/docs/components/image-compare/), Shoelace's
[Image Comparer](https://shoelace.style/components/image-comparer), and Web Awesome's
[Comparison](https://webawesome.com/docs/components/comparison/). **Not in the backlog**
(CLAUDE.md section 9): a new row is proposed under "Backlog placement" below.

Items marked **verify** were not confirmed by
fetching the source or testing for this draft. Items marked **measured** were tested on
2026-12-01 with Playwright in Chromium, Firefox, and WebKit: a native `<input type="range"
min="0" max="100" value="50">` laid over a 400 × 300 box (`position: absolute; inset: 0;
appearance: none`), with a thumb 24px wide and as tall as the box, in left-to-right, right-to-left,
and vertical (`writing-mode: vertical-lr`) boxes. Script: the session scratchpad
(`ic-probe.mjs`, deleted after the run).

## What it is

Two versions of the same picture stacked in one frame ("before" and "after"), with a divider the
user moves to show more of one and less of the other. The divider's position is a value in a
range: 0 shows only one version, 100 only the other.

## APG pattern link

- **No APG pattern** for this widget. The control the user operates is a
  [Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/): one value in a range, moved with the
  arrows, Home, and End. Minnow's Slider research applies (`slider.spec.md`, "APG pattern link":
  the pattern's warning that touch screen readers may not adjust an ARIA slider, the Color
  Viewer example's visible value and focus ring). APG was not re-read for this draft (the fetch
  proxy blocks w3.org).
- Considered and not followed: [Window Splitter](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/).
  A comparison's divider looks like a splitter, but the pattern is for resizing two panes of a
  window, each with its own content and name; here there is one picture and nothing is resized.
  A focusable `separator` also has thinner screen reader support than `slider`
  (`window-splitter.spec.md`, flagged risks) and no native element.
- What the references do (read 2026-12-01; Shoelace's and Web Awesome's source read, shadcn's and
  ARC's docs only):

| Library     | Focusable control                                            | Name                          | Keys                                               | Pointer                                    | Notable                                                                   |
| ----------- | ------------------------------------------------------------ | ----------------------------- | -------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------- |
| shadcn      | `slider` (Base UI), 0–100                                    | "Divider position" (override) | Arrows, Shift × 10, Page Up / Down × 10, Home, End | Drag anywhere, click jumps; a `hover` mode | Any content; layers take no pointer events; `touch-action: pan-y`         |
| ARC UI      | `slider` on the handle                                       | `label` attribute             | Arrows, Shift × 10, Home, End                      | Drag anywhere                              | `orientation` (vertical); `before-label` / `after-label` corner captions  |
| Shoelace    | `role="scrollbar"`, `aria-valuenow/min/max`, `aria-controls` | **None** (unnamed)            | Left / Right, Shift × 10, Home, End                | Drag the divider only; no click to jump    | `handle` slot; `clip-path: inset()` on the after layer; archived May 2026 |
| Web Awesome | Same as Shoelace                                             | **None**                      | Same as Shoelace                                   | Drag the divider only (pointer events)     | `:state(dragging)`; native-named `change` event                           |

Common to all four: a 0–100 position defaulting to 50, before and after content from the
author (alt text is the author's job), Home and End, right-to-left mirroring, and an event when
the position changes. Gaps in two or more: no name, the wrong role (`scrollbar`), no
`aria-valuetext`, no Page Up / Page Down, no click-to-jump (so dragging is the only pointer
route, which WCAG 2.5.7 does not allow).

- **Native element:** none for the whole widget. For the control, `<input type="range">`
  (CLAUDE.md 3.2). What it does here (**measured** in all three engines):
  - Covering the frame, a click anywhere on it moves the divider there: 25% across near the top
    gave 23, 80% across near the bottom gave 82 (the thumb's half-width offsets the ends). A
    single-pointer route without dragging, so WCAG 2.5.7 is met by the native control.
  - Right-to-left: the same clicks gave 77 and 18 (the track runs right to left).
  - A thumb as tall as the frame draws (`block-size` on `::-webkit-slider-thumb` /
    `::-moz-range-thumb`), so the divider line can be the thumb itself.
  - Chromium's tree (CDP): `slider "Divider" orientation=horizontal valuemin=0 valuemax=100`;
    vertical reports `orientation=vertical`.
  - Page Up from 50 gave 60 with `step="1"` in all three. Slider measured Page Up as one step with
    `step="5"`; the rule differs by step and Minnow already handles the Page keys
    (`rangeKeyDelta()`), so this doesn't change the plan.
  - Vertical: Up Arrow from 50 gave 49 in Chromium and 51 in Firefox and WebKit (CLAUDE.md
    section 5, Slider row). A click in the vertical box did not move it (50 in all three):
    **verify** in Stage 4 with a correctly sized vertical thumb (the probe's thumb was the wrong
    length).
  - `touch-action` computes `auto`: a horizontal drag on touch may scroll the page instead
    (**verify** on iOS, Stage 9).

## Deviations

| Deviation                                            | Reason                                                                                                                                                  | Source / evidence                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| No APG pattern; the control follows Slider           | None exists; the divider's position is a range value                                                                                                    | This section                                         |
| A native range instead of `scrollbar` or `separator` | CLAUDE.md 3.2; touch screen readers adjust a native range (Slider's deviation); `scrollbar` means scrolling content, which this isn't                   | Shoelace / Web Awesome use `scrollbar`; **measured** |
| No Shift + Arrow × 10                                | Not in APG's Slider keys, and CLAUDE.md 3.4 allows no extras without a reason; Page Up / Page Down already move 10 (three of four references use Shift) | Decision F                                           |
| Page Up / Page Down implemented by Minnow            | As Slider: a larger step in every engine                                                                                                                | `rangeKeyDelta()`                                    |
| Both versions stay in the accessibility tree         | The clipped part is still part of the picture; each version's alt text names it. Nothing is hidden from assistive technology by the divider             | Decision D                                           |
| Vertical: Up Arrow moves the divider up (decreases)  | The divider moves the way the arrow points (decision E); APG's Up increases. The value text says what is shown either way                               | Decisions C, E                                       |

## Roles, states, and properties

On the shadow `<input type="range">` (branch A, as Slider). Nothing on the host.

| Item         | Value(s)                                                  | Set on       | Driven by                                                        | Requirement                                |
| ------------ | --------------------------------------------------------- | ------------ | ---------------------------------------------------------------- | ------------------------------------------ |
| Role         | `slider`                                                  | shadow input | native                                                           | APG Slider                                 |
| Value        | the divider's position, 0–100                             | shadow input | `position` (decision B)                                          | `aria-valuenow` (native)                   |
| Min, max     | 0, 100                                                    | shadow input | constant (decision B)                                            | `aria-valuemin` / `aria-valuemax` (native) |
| Value text   | words for what is shown ("60% before, 40% after")         | shadow input | a localized term built from the two captions; a formatter        | `aria-valuetext` (a bare "60" says little) |
| Name         | what the divider does ("Comparison divider", or authored) | shadow input | a `label` attribute, else a localized default term               | `aria-label` (the references' biggest gap) |
| Orientation  | `horizontal` (side by side) / `vertical` (stacked)        | shadow input | an `orientation` property, through `writing-mode` (**measured**) | `aria-orientation` (native)                |
| Before/after | each version's own semantics (an `<img alt>`, a video)    | author's     | the author's markup, slotted                                     | WCAG 1.1.1 (each alt names its version)    |

## Keyboard

All on the focused divider (the shadow range).

| Key         | Action                                                                    | Provided natively?                                                        | Test    |
| ----------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------- |
| Right Arrow | Moves the divider right one step                                          | Yes in left-to-right; Minnow keeps it moving right in RTL                 | Stage 5 |
| Left Arrow  | Moves the divider left one step                                           | Yes in left-to-right; as above                                            | Stage 5 |
| Up Arrow    | Horizontal: increases one step. Vertical: moves the divider up one step   | Horizontal yes; vertical differs by engine (**measured**), Minnow handles | Stage 5 |
| Down Arrow  | Horizontal: decreases one step. Vertical: moves the divider down one step | As Up Arrow                                                               | Stage 5 |
| Home        | 0: the divider at the start edge (only the after version shown)           | Yes                                                                       | Stage 5 |
| End         | 100: the divider at the end edge (only the before version shown)          | Yes                                                                       | Stage 5 |
| Page Up     | Increases by a larger amount                                              | Engine-dependent (**measured**: 10 with step 1); Minnow handles           | Stage 5 |
| Page Down   | Decreases by a larger amount                                              | As Page Up                                                                | Stage 5 |

The arrows move the divider the way they point (decision E): in right-to-left, Right Arrow still
moves it right, which decreases `position` (the start edge is on the right). `rangeKeyDelta()`
already does this for Slider. Vertical: Down moves it down and increases `position`; Up moves it
up. No Shift + Arrow (decision F).

## Focus rules

- One Tab stop: the shadow range, through `delegatesFocus`. Focusable content an author puts in
  a version keeps its own Tab stop but can't be clicked under the range (decision D: documented,
  not prevented).
- Pointer: pressing anywhere in the frame moves the divider there and focuses it (native
  click-to-jump, **measured**; focus on click follows each engine's range rule, as Slider: Safari
  doesn't focus a range on click with its defaults).
- Nothing inside is removed while focused. Disabled while focused: native (CLAUDE.md 3.5
  exception).
- Indicator: a `:focus-visible` ring around the handle (the grip on the divider), 3:1 against
  both versions. Over a photo nothing is guaranteed: a two-tone ring (an inner and outer ring in
  contrasting colors) keeps 3:1 against any background (Stage 6).

## Flagged risks

| Source (section 5 row or "new")       | Difficulty                                                                                                                                                             | Mitigation                                                                                                                                                                            | Status  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Slider (native range)                 | Engine pseudo-elements for the thumb; Page keys; arrows differ in right-to-left and vertical                                                                           | Reuse Slider's approach and `src/internal/range.ts` (`rangeKeyDelta()`, `sanitize`, `defaultPageStep`)                                                                                | Planned |
| new: a thumb as tall as the frame     | The pseudo-element's size can't be a percentage of the frame reliably; the frame's height comes from the images                                                        | A private custom property holding the frame's block size, set from a `ResizeObserver` (or a container query unit; **verify** which engines resolve `cqb` in the thumb pseudo-element) | Verify  |
| new: vertical orientation             | Arrow direction differs by engine (**measured**); click-to-jump in a vertical range didn't move it in the probe; which way is "up" for the value                       | Included (decision C): `writing-mode: vertical-lr` with the minimum at the top; Minnow handles Up / Down so each moves the divider the way it points; Stage 4 re-measures clicks      | Planned |
| new: touch scrolling                  | A full-frame range may take horizontal swipes (fine) and vertical ones (the page should scroll); shadcn sets `pan-y`                                                   | `touch-action: pan-y` on a horizontal range (`pan-x` vertical); **verify** on iOS and Android in Stage 9                                                                              | Verify  |
| new: the value has no meaning alone   | "60" doesn't say what is shown                                                                                                                                         | Value text from the captions ("60% before"); localized terms (CLAUDE.md section 6, Built-in text); a formatter to override                                                            | Planned |
| new: the name                         | Two of the four references leave the control unnamed                                                                                                                   | A localized default name, overridable with `label`; axe checks it                                                                                                                     | Planned |
| new: interactive content in a version | A full-frame range lies over the versions, so links or video controls in them can't be clicked; focusable content in the clipped half would take focus while invisible | No restriction or warning in this version (decision D); the docs recommend images, pictures, SVG, and video without controls, and say why                                             | Planned |
| new: missing alt text                 | Both versions need alt text that names which version it is ("Before: …")                                                                                               | Docs only in this version (decision D); captions don't replace alt                                                                                                                    | Planned |
| new: two versions of different sizes  | Different aspect ratios misalign                                                                                                                                       | The before version sets the frame's size; the after version is laid over it with `object-fit: cover`; documented                                                                      | Planned |
| new: clipping in right-to-left        | `clip-path: inset()` has no logical form                                                                                                                               | Two inset rules, the second under `:host(:dir(rtl))` (as Disclosure and Slider), tested in both directions                                                                            | Planned |
| new: contrast over images (1.4.11)    | The divider line and handle sit on photos of any color                                                                                                                 | A line with a contrasting edge (two tones) and a solid handle; tokens; forced colors use `CanvasText` / `Canvas` with `forced-color-adjust` where it exists                           | Planned |
| new: target size (2.5.8)              | A thin line                                                                                                                                                            | The whole frame is the target (click-to-jump); the handle at least 24 × 24                                                                                                            | Planned |
| new: hover mode                       | shadcn moves the divider on mouse move without a press; no keyboard or touch equivalent of "follow", and it fights with scrolling and reading                          | Left out (decision G)                                                                                                                                                                 | Done    |
| new: reduced motion                   | A click-to-jump could animate                                                                                                                                          | No animation by default; any transition behind `prefers-reduced-motion: no-preference`                                                                                                | Planned |
| All (testing)                         | CDP doesn't report `aria-valuetext`                                                                                                                                    | Assert the attribute; confirm in Stage 9                                                                                                                                              | Planned |
| All (testing), Slider row             | Firefox drags a native range only in the foreground tab                                                                                                                | The same skip rule as Slider's drag test                                                                                                                                              | Planned |
| All (slotted content)                 | `slotchange` fires after the first render                                                                                                                              | Read the slotted versions in `willUpdate`                                                                                                                                             | Planned |
| Description controller                | `<minnow-tooltip>` on the comparison                                                                                                                                   | `[ariaTarget]()` returns the shadow range                                                                                                                                             | Planned |

## Semantics placement decision

- Branch **A, a native element in the shadow root** (CLAUDE.md 3.3): a shadow
  `<input type="range">` laid over the frame carries the role, value, value text, orientation, and
  name. Nothing on the host.
- The before and after versions are the author's light-DOM content in two slots; their own
  semantics (alt text) are untouched.
- Not form-associated: the position isn't a form value (none of the references submits it).
- Cross-tree relationships: none. No `aria-controls` (Shoelace's points at its own frame, which
  adds nothing a screen reader uses).

## Stage 2 decisions (2026-12-01)

Answered by Kelsey Jackson in chat; F was left to Minnow's rules.

| #   | Question                | Decision                                                                                                                                                                                                                                                                                                                                                    |
| --- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A   | Name                    | `minnow-comparison`, class `MinnowComparison`, folder `src/components/comparison/`. Any visual content, not only images                                                                                                                                                                                                                                     |
| B   | The value               | `position`, a percentage 0–100 (no `min` / `max` / `step` attributes; one step is 1, a page 10): where the divider sits, measured from the start edge (inline start, or the top when vertical). The before version is on the start side, so `position` is how much of the before version shows: 0 shows only the after version, 100 only the before version |
| C   | Vertical orientation    | In this version: `orientation="vertical"` stacks the versions, before on top                                                                                                                                                                                                                                                                                |
| D   | Content limits          | None for now: no restriction and no warnings (interactive content, missing alt). The docs say what works and why                                                                                                                                                                                                                                            |
| E   | Arrows in right-to-left | The divider moves the way the arrow points: Right Arrow moves it right in either direction. Vertical: Down moves it down                                                                                                                                                                                                                                    |
| F   | Shift + Arrow           | **Not added** (left to Minnow): APG's Slider has no Shift keys, CLAUDE.md 3.4 allows no extra key without a documented reason, and Page Up / Page Down already move 10. Slider and Multi-Thumb Slider don't have it either, so all range controls stay the same                                                                                             |
| G   | Hover mode              | No                                                                                                                                                                                                                                                                                                                                                          |
| H   | Captions                | Yes: `before-label` / `after-label` attributes and slots (the attribute is the slot's fallback, as CLAUDE.md section 6, Labels), drawn in the frame's corners and used in the value text. A caption fades out while its side shows less than 10% (it stays in the accessibility tree)                                                                       |
| I   | Events                  | `change` on the host after each change the user makes (each key; the end of a drag or click), with the native range's composed `input` passing through while it moves. Both native-shaped, as Slider: see "Events" for why these aren't `minnow-` events                                                                                                    |
| J   | Handle                  | Yes: a `handle` slot replacing the default grip                                                                                                                                                                                                                                                                                                             |

Also settled here, from Stage 1's proposals: the native range (branch A), no `aria-controls`,
not form-associated, no `disabled` (nothing to disable without a form or a reason to freeze a
picture; can be added later as a minor change).

## API (approved 2026-12-01)

Element `<minnow-comparison>`, class `MinnowComparison`. Not form-associated.

```html
<minnow-comparison before-label="Before" after-label="After">
  <img slot="before" src="garden-2019.jpg" alt="Before: the garden as bare soil, 2019" />
  <img slot="after" src="garden-2024.jpg" alt="After: the garden planted and in flower, 2024" />
</minnow-comparison>
```

### Properties and attributes

| Property         | Attribute      | Type                           | Default        | Reflects | Description                                                                                                                                                                                         |
| ---------------- | -------------- | ------------------------------ | -------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`       | `position`     | `number`                       | `50`           | Yes      | Where the divider sits, in percent from the start edge (decision B); clamped to 0–100 and rounded to a whole number. Setting it fires no events                                                     |
| `orientation`    | `orientation`  | `'horizontal' \| 'vertical'`   | `'horizontal'` | Yes      | `horizontal`: the versions side by side, divider upright. `vertical`: stacked, before on top. An unknown value reads as `horizontal`                                                                |
| `beforeLabel`    | `before-label` | `string \| undefined`          | none           | No       | The before version's caption (plain text); the `before-label` slot wins. Also used in the value text                                                                                                |
| `afterLabel`     | `after-label`  | `string \| undefined`          | none           | No       | The after version's caption; the `after-label` slot wins                                                                                                                                            |
| `label`          | `label`        | `string \| undefined`          | none           | No       | The divider's accessible name, overriding the built-in term `comparisonDivider` ("Comparison divider"). An invisible name (CLAUDE.md section 6, Labels: names something without a label of its own) |
| `valueFormatter` | none           | `(position: number) => string` | none           | n/a      | Words for the position, read instead of the built-in value text. Reads `undefined` until set; the built-in term is `comparisonValue` (below)                                                        |

Not in this version: `min` / `max` / `step`, `disabled`, hover mode (G), Shift + Arrow (F), a
visible value, more than two versions, a "reveal" animation.

### Built-in text (locale registry)

New terms in `MinnowTranslationTerms` (CLAUDE.md section 6, Built-in text), with the English text,
added to `docs/localization.spec.md` and the docs' term table:

| Term                | Type                                                                                 | English                                                                        |
| ------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `comparisonDivider` | `string`                                                                             | "Comparison divider"                                                           |
| `comparisonBefore`  | `string`                                                                             | "Before"                                                                       |
| `comparisonAfter`   | `string`                                                                             | "After"                                                                        |
| `comparisonValue`   | `(before: number, after: number, beforeLabel: string, afterLabel: string) => string` | "Before 60%, After 40%" (`${beforeLabel} ${before}%, ${afterLabel} ${after}%`) |

The value text uses the captions' text when they are set (the slot's text, else the attribute)
and the `comparisonBefore` / `comparisonAfter` terms otherwise; `valueFormatter` replaces it all.
The term formats the percentages itself, so a translation controls the spacing (French: "60 %"; Stage 3). So a screen reader says
"Comparison divider, slider, Before 60%, After 40%".

### Events

| Event                      | Detail    | Cancelable | Fired when                                                                                                                                                                    |
| -------------------------- | --------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input` (native)           | `Event`   | No         | Passes through from the inner range while the position changes (each key, while dragging); dispatched on the inner range for keys Minnow handles (Page keys, arrows it turns) |
| `change`                   | `Event`   | No         | Re-dispatched on the host (bubbles, not composed) after the inner range's `change`: after each key, and when a drag or click ends. Read `position` for the value              |
| `focus`, `blur`, `keydown` | as native | as native  | Pass through or retarget                                                                                                                                                      |

None for changes in code. Why not `minnow-change` (section 6 gives native-shaped events to form
controls): the comparison's control _is_ a native range, whose composed `input` already reaches
the page, so a `minnow-` pair would duplicate it; re-dispatching the range's `change` is what
Slider does and what Web Awesome's comparison fires. The Stage 10 diff adds Comparison to section
6's native-shaped events rule as the one control that isn't form-associated.

### Slots

| Slot           | Purpose                                                     | Notes                                                                                    |
| -------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `before`       | The before version, on the start side (or top)              | Sets the frame's size: usually an `<img>` or `<picture>`; its alt text names the version |
| `after`        | The after version, laid over the before version and clipped | Stretched to the frame (`object-fit: cover` for a slotted `<img>` or `<video>`)          |
| `before-label` | The before caption, for markup                              | Wins over `before-label`; hidden when empty and no attribute                             |
| `after-label`  | The after caption, for markup                               | As `before-label`                                                                        |
| `handle`       | Replaces the default grip on the divider                    | Decorative: put meaning in `label` or the captions; the default is an `aria-hidden` SVG  |

No default slot: content outside the named slots isn't shown.

### Parts

| Part           | Element                          | Description                                                                                                           |
| -------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `base`         | `<div>`                          | The frame: both versions, the divider, and the range                                                                  |
| `before`       | `<div>` around the `before` slot | The before version                                                                                                    |
| `after`        | `<div>` around the `after` slot  | The after version, clipped with `clip-path: inset()` from the position                                                |
| `before-label` | `<span>` around the slot         | The before caption, in the top-start corner (both orientations)                                                       |
| `after-label`  | `<span>` around the slot         | The after caption: top-end corner, or bottom-start when vertical                                                      |
| `divider`      | `<div>`                          | The visible line at the position (no pointer events)                                                                  |
| `handle`       | `<div>` around the `handle` slot | The grip on the divider (no pointer events); carries the focus ring while the range has `:focus-visible`              |
| `input`        | `<input type="range">`           | The native control over the whole frame, transparent; its thumb is as tall as the frame (the hit area at the divider) |

### Tokens

| Component token                                                                             | Semantic fallback                                                     | Used for                                                                          |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `--minnow-comparison-radius`                                                                | `--minnow-radius-none`                                                | The frame's corners                                                               |
| `--minnow-comparison-divider-width`                                                         | `--minnow-border-width`                                               | The line                                                                          |
| `--minnow-comparison-divider-color`                                                         | `--minnow-color-surface`                                              | The line                                                                          |
| `--minnow-comparison-divider-edge-color`                                                    | `--minnow-color-text`                                                 | A 1px edge each side of the line, so it shows on light and dark pictures (1.4.11) |
| `--minnow-comparison-handle-size`                                                           | `--minnow-target-size-min` (Stage 6: `--minnow-control-size` is 16px) | The grip, and the thumb's width along the track (at least 24px)                   |
| `--minnow-comparison-handle-bg`                                                             | `--minnow-color-surface`                                              | The grip's fill                                                                   |
| `--minnow-comparison-handle-fg`                                                             | `--minnow-color-text`                                                 | The grip's icon and edge                                                          |
| `--minnow-comparison-label-bg`                                                              | `--minnow-color-surface-inverse`                                      | Caption background, so the text keeps 4.5:1 over any picture                      |
| `--minnow-comparison-label-fg`                                                              | `--minnow-color-text-inverse`                                         | Caption text                                                                      |
| `--minnow-comparison-label-font-size` / `-line-height` / `-font-weight` / `-letter-spacing` | `--minnow-type-label-sm-*`                                            | Caption text (CLAUDE.md section 4, type roles)                                    |
| `--minnow-comparison-label-padding`                                                         | `--minnow-space-1` / `--minnow-space-2` (block / inline)              | Inside a caption                                                                  |
| `--minnow-comparison-label-inset`                                                           | `--minnow-space-2`                                                    | From the frame's corner                                                           |
| `--minnow-comparison-label-radius`                                                          | `--minnow-radius-sm`                                                  | Caption corners                                                                   |
| `--minnow-comparison-focus-ring-color` / `-width` / `-offset`                               | `--minnow-focus-ring-*`                                               | The focus ring around the grip                                                    |
| `--minnow-comparison-focus-ring-inner-color`                                                | `--minnow-color-surface`                                              | A second ring inside it, so one of the two keeps 3:1 against any picture          |
| `--minnow-comparison-motion-duration`                                                       | `--minnow-motion-duration-short`                                      | The captions' fade (0s under `prefers-reduced-motion: reduce`)                    |

Forced colors: divider and grip edge `CanvasText`, grip fill and captions `Canvas` / `CanvasText`,
focus ring `Highlight`; `box-shadow: none` set directly (Card row). RTL: the start side is the
right, through `:host(:dir(rtl))`. Motion: the divider follows the pointer and keys at once; only
the captions fade.

### Form behavior

None: not form-associated (decision list above). A page that needs the position reads `position`
on `change`.

## Stage 3 results (2026-12-01)

- `comparison.ts`: `MinnowComparison`, registered as `minnow-comparison`, with every approved
  property typed: `position` (number, default 50, reflects), `orientation` (reflects; an unknown
  value reads as `horizontal`), `before-label`, `after-label`, `label`, and `valueFormatter`
  (property only). `delegatesFocus`; an empty render. Exports `MINNOW_COMPARISON_ORIENTATIONS`
  and the types `MinnowComparisonOrientation` and `MinnowComparisonValueFormatter` (a `const`
  array and a union, as the variant rule in section 6). Full JSDoc: the manifest lists 5
  attributes, 5 slots, 8 parts, 21 custom properties, and the `input` and `change` events.
- `comparison.styles.ts`: the host's `display` and `[hidden]` only.
- `comparison.test.ts`: two smoke tests (defaults; attributes, and an unknown orientation),
  passing in Chromium, Firefox, and WebKit.
- Locale registry: `comparisonDivider`, `comparisonBefore`, `comparisonAfter`, and
  `comparisonValue` in `MinnowTranslationTerms` and the English; French in `localize.test.ts` and
  the docs' example; both term tables (`docs/localization.spec.md`, the site's localization page).
  Change from the approved API: the value term takes numbers and formats the percentage itself
  (English "60%", French "60 %"), instead of the component formatting it with
  `Intl.NumberFormat`, so a translation decides the spacing.
- Exported from `minnow` and `minnow/comparison` (`src/index.ts`, `package.json`).
- Not yet: the site entry and illustration (Stage 8), the changeset (Stage 8).
- Branch note: `main` doesn't have the Textarea work (it is on the `textarea` branch), which
  also adds terms after `sortedBy`; merging the two will need the term lists joined by hand.

## Stage 4 results (2026-12-01)

- **Render:** the base holds, in order, the before caption, the before version, the after
  caption, the after version, the divider (`aria-hidden`, holding the handle and its default grip
  SVG), and the native range over the whole frame. Captions are hidden when they have no text and
  get `data-faded` while their side shows less than 10% (Stage 6 fades them; they stay in the
  tree). The base carries `--_position`, which the layout styles use for the clip and the
  divider's place.
- **Semantics on the range:** `min="0" max="100" step="1"`, the value from `position`;
  `aria-label` from `label`, else the `comparisonDivider` term; `aria-valuetext` from
  `valueFormatter`, else the `comparisonValue` term with the captions' text (slot, else
  attribute, else the `comparisonBefore` / `comparisonAfter` terms); `aria-orientation` and
  `writing-mode: vertical-lr; direction: ltr` when vertical (top to bottom in either text
  direction). Nothing on the host.
- **Value:** `position` is clamped and rounded in `willUpdate` (`sanitizePosition()`, exported for
  tests; not a number reads as 50) and the result reflects. The range's `input` updates it and
  its `change` is re-dispatched on the host, only after an `input` (Slider's Firefox rule). Keys
  come in Stage 5.
- **Chromium tree (CDP, through the docs dev server):** `slider "Comparison divider" value=50
orientation=horizontal valuemin=0 valuemax=100`, focusable; `slider "Garden" value=60` with the
  captions as text ("2019", "2024"); `slider "Stacked" value=20 orientation=vertical`. Both
  images keep their alt text; the divider and grip add no nodes. `aria-valuetext` isn't reported
  by CDP (section 5): asserted in the DOM, confirmed in Stage 9.
- **Tests (17 new, 19 in the file), passing in Chromium, Firefox, and WebKit:** the range and its
  bounds; the default name and `label`; `position` clamped, rounded, and reflected; the value text
  from attributes, slots, the formatter, and another language; captions hidden and faded;
  vertical; the divider `aria-hidden` and nothing on the host; `change` re-dispatched once; axe
  for six variants.
- **Change from the approved API (for reviewer sign-off):** `sanitizePosition()` is exported (the
  rounding rule, used by the tests), as `src/internal/range.ts`'s helpers are.

## Stage 5 results (2026-12-01)

- **Keys (`handleKeydown` on the range):** Page Up / Page Down move 10 and Left / Right follow the
  divider on screen, through the shared `rangeKeyDelta()` (in right-to-left, Right decreases);
  vertical, Up moves the divider up (−1) and Down moves it down (+1) in every engine, where
  Firefox and WebKit natively increase on Up. Horizontal Up / Down, Home, and End stay native.
  Minnow sets the range and fires its `input` and `change`, so handled keys look like native
  ones; a key at an end changes nothing and fires nothing. Keys with Alt, Control, or Meta are
  left alone; Shift + Arrow moves one step, as native (decision F).
- **Page keys when vertical:** Page Up increases (moves the divider down), as the keyboard table
  says, while Up Arrow moves it up. Decided 2026-12-01 by Kelsey Jackson in chat
  ("Keep"): Page Up increases, as APG.
- **Focus:** one Tab stop, the range, through `delegatesFocus`; `focus()` reaches it. Tab order
  and click focus follow each engine's rule for a native range, tested against a native range in
  the same engine (WebKit with Safari's defaults neither tabs to nor click-focuses it; CLAUDE.md
  section 5, Button row). Nothing inside is removed or hidden while focused.
- **Pointer:** a click anywhere in the frame moves the divider there (native click-to-jump) and
  fires `input` then `change`, in all three engines. Dragging and the full-height thumb are
  Stage 6 (sizes) and Stage 7 (drag tests).
- **Tests (13 new, 32 in the file), passing in Chromium, Firefox, and WebKit, three runs:** one per
  keyboard row (Right / Left, horizontal Up / Down, Home / End, Page Up / Page Down), right-to-
  left, vertical in both directions, the ends, Shift + Arrow, `defaultPrevented` for handled keys
  (no page scroll), `focus()`, the Tab stop, and a click moving the divider.
- Test setup note: WebKit leaves buttons out of the Tab order too, so the Tab test's neighbors
  are text inputs.

## Stage 6 results (2026-12-01)

- **Frame:** the base is as wide as the before version (`fit-content`, never wider than the
  host) with the frame radius; the after version is clipped with `clip-path: inset()` at the
  position, with separate rules for right-to-left (`:host(:dir(rtl))`) and vertical.
- **Range:** transparent over the frame (`appearance: none`, track and thumb transparent through
  the engine pseudo-elements, Firefox's progress too). A range puts its thumb's center at
  `thumb / 2 + (100% − thumb) × value`, so the input overhangs the frame by half a thumb at each
  end (clipped by the base) and the thumb's center falls on the divider at every position: a
  click at 10%, 25%, and 90% along the frame gives exactly 10, 25, and 90, horizontally and
  vertically, in all three engines. The thumb is the handle's width along the track and the whole
  frame across it. `cursor` is `ew-resize` / `ns-resize`; `touch-action` is `pan-y` / `pan-x`, so
  a swipe along the other axis still scrolls the page (touch is a Stage 9 check).
- **Divider and handle:** a line with a 1px edge each side in a contrasting color (surface line,
  text-color edges: 3:1 against each other, so one shows on any picture); the handle, a 24px
  circle with the grip, is centered on the line by flexbox, and the grip turns 90° when vertical.
  Neither takes pointer events.
- **Focus:** the range comes before the divider in the shadow DOM so
  `[part='input']:focus-visible + [part='divider'] [part='handle']` draws the ring on the handle:
  an outline in the ring color and an inner ring (`box-shadow`) in the surface color. The
  range's own outline is replaced, not removed.
- **Captions:** the inverse surface and text colors and the `label-sm` type role; they fade over
  `--_motion` (0s under reduced motion, both through the global token and a local rule).
- **Forced colors:** line CanvasText with Canvas edges, handle Canvas with a CanvasText grip and
  edge, captions Canvas / CanvasText with a CanvasText border, focus ring Highlight,
  `box-shadow: none` set directly, `forced-color-adjust: none` on the transparent range.
- **States:** hover and active show the resize cursor (there is no hover color: the line is drawn
  for any picture, and the approved tokens have none); focus-visible as above; faded captions.
  No disabled state (not in this version).
- **Checked visually** (screenshots in the session scratchpad): light, dark, and forced colors in
  Chromium; light in Firefox and WebKit, matching; right-to-left, vertical, and a faded caption;
  a 320px viewport at 2× (reflow): the frames shrink to fit, with no horizontal scrolling.
- **No raw values:** every color, size, and duration comes from a token or a system color
  (checked: no hex, `rgb()`, or `px` in the styles).
- **Tests (13 new, 45 in the file), passing in Chromium, Firefox, and WebKit, three runs:** the
  divider's place and the clip in left-to-right, right-to-left, and vertical; a press on the
  divider leaves it there; clicks at 10% and 90% in both orientations; the range covering the
  frame and `touch-action`; handle size and no pointer events; the two-tone ring on keyboard
  focus; contrast in light and dark (captions 4.5:1; line on its edges, grip on its fill, and the
  two rings 3:1); the caption fade and reduced motion; component tokens; forced colors. The file
  now loads `tokens.css` (without it the thumb had no size and a click landed 3 off).
- **Departures from the approved API (for reviewer sign-off):**
  - `--minnow-comparison-handle-size` falls back to `--minnow-target-size-min` (24px), not
    `--minnow-control-size`, which is 16px, below WCAG 2.5.8.
  - The range is rendered before the divider (the focus ring needs the sibling selector); the
    reading order is unchanged (the divider is `aria-hidden`).
- **Found (for CLAUDE.md section 5 in the Stage 10 diff):**
  - Logical properties on a vertical range resolve against its own writing mode
    (`vertical-lr`), so `inset-block` on it is left and right of the frame, not top and bottom:
    the overhang first went sideways and a click 10% down read 0 (Chromium and Firefox).
  - WebKit: script `focus()` on a native range (and so on the comparison's) doesn't match
    `:focus-visible`, as with Tab, which doesn't reach it under Safari's defaults; the test
    compares with a native range in the same engine.

## Stage 7 results (2026-12-01)

- **Tests (17 new, 62 in the file), passing in Chromium, Firefox, and WebKit:** pointer dragging,
  horizontal and vertical (`input` while moving, one `change` at the end, the attribute
  following); the events' shape (`input` composed from the range; `change` on the host, bubbling,
  not composed, a plain `Event`); no events for changes in code; `label` changes and the empty
  fallback; a formatter returning nothing; a caption slotted after the first render; the handle
  slot and its fallback grip; a change of `<html lang>`; a `<minnow-tooltip>` describing the
  range; not a form control (nothing in `FormData`, no `formAssociated`, no `form`); `hidden`,
  and moving the element; axe in the dark theme, right-to-left vertical with captions, with
  keyboard focus and a formatter, with markup captions and a custom handle, and in forced
  colors (11 axe tests in all).
- **Full suite:** Chromium 2130 and WebKit 2130 passed; Firefox 2126 passed with 4 skipped: the
  two Comparison drag tests and Slider's and Multi-Thumb Slider's, all by the background-tab
  rule (CLAUDE.md section 5, testing row). Run alone (`--concurrency 1`), the Comparison file
  passes in Firefox with no skips. Typecheck, lint (apart from the two `.impeccable` files, as
  before), and the build pass.

### Coverage map

| Spec row                                    | Tests                                                                                                                |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Role `slider`, min, max                     | semantics: native range 0–100; Stage 4 CDP check                                                                     |
| Value (`position`)                          | semantics: follows `position`, clamped, rounded, reflected; properties: changes in code fire nothing                 |
| Value text                                  | semantics: caption attributes, caption slots, formatter, another language; properties: empty formatter, late caption |
| Name                                        | semantics: built-in term, `label`; properties: `label` changes, page language change                                 |
| Orientation                                 | semantics: vertical, top to bottom; styling: vertical divider and clip                                               |
| Before / after semantics                    | semantics: nothing on the host, divider `aria-hidden`; Stage 4 CDP check (alt text kept); axe (11 tests)             |
| Right Arrow / Left Arrow                    | keyboard: one step each with events; right-to-left; vertical in right-to-left                                        |
| Up Arrow / Down Arrow                       | keyboard: horizontal native; vertical moves the divider the way it points                                            |
| Home / End                                  | keyboard: 0 and 100 with events                                                                                      |
| Page Up / Page Down                         | keyboard: 10 in every engine; the ends; `defaultPrevented`                                                           |
| Focus rules (one Tab stop, `focus()`, ring) | focus: `focus()`, the Tab stop against a native range; styling: two-tone ring on keyboard focus                      |
| Pointer (click, drag)                       | focus and pointer: click anywhere; styling: press on the line, 10% / 90%; dragging, both orientations                |
| Events                                      | properties: event shapes; semantics: `change` once, only after an `input`                                            |
| Captions (decision H)                       | semantics: hidden without text, faded under 10%; styling: fade, reduced motion; properties: late caption             |
| Handle (decision J)                         | properties: slot replaces the grip; axe: custom handle                                                               |
| Styling, forced colors, contrast            | styling: contrast in light and dark, tokens, forced colors; axe: dark, forced colors                                 |
| Description controller                      | properties: a tooltip describes the range                                                                            |
| Not form-associated                         | properties: nothing submitted                                                                                        |

## Stage 8 results (2026-12-01)

- **`comparison.docs.md`:** usage with `<img>`, when to use it (and when two pictures side by side
  or a diff fit better), and seven runnable examples drawn with inline SVG so they work when
  pasted without image files: captions, markup captions, stacked, a name with a formatter and a
  `change` listener, a custom handle, right-to-left, and theming with tokens. Then the keyboard
  table, an API summary, accessibility notes, known limits (interactive content under the
  divider, whole-number positions, no Shift + Arrow, Safari's Tab default), and do and don't.
- **Site:** a `comparison` entry in `site/src/data/components.mjs` (Content group, after Window
  Splitter: the pattern, the native range, keys, semantics), an illustration in
  `illustrations.mjs`, and the home page count ("Thirty-three built, fourteen planned").
  Checked in the dev server (restarted after the data change): the page lists all seven examples,
  each renders at 320 × 180 with the expected value text, the generated contract and API
  sections are there, the sidebar shows Comparison under Content, and the console has no errors.
- **Changeset:** `.changeset/comparison.md`, a minor entry (new element, terms, export).
- **Checks:** `docs:build` passes (its three warnings, about the `i18n` collection, the 404 entry,
  and the sitemap, appear on every build); the manifest is regenerated and identical across two
  runs; `build:cdn` / `check:cdn` and `build:types` / `check:types` pass (47 elements; the
  typings for React, Preact, Solid, Vue, and Svelte include `minnow-comparison`).
- Every public property, attribute, event, slot, part, and custom property has JSDoc and appears
  on the generated page.

## Stage 10 checklist, dry run (2026-12-01)

This is not the Stage 10 review: Stage 9 is not done, so Stage 10 cannot start (CLAUDE.md
section 7). It runs the section 8 checklist early, to find gaps before the review. Checks re-run
for it on 2026-12-01: `npm test` (Chromium 2130 and WebKit 2130 passed; Firefox 2126 passed, 4
drag tests skipped by the background-tab rule), typecheck, and lint (only the two `.impeccable`
files, not Minnow's).

| Checklist item (CLAUDE.md section 8)                                                | Status      | Evidence or gap                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec links the APG pattern; deviations listed with reasons                          | Met         | No APG pattern: links Slider (the control) and says why not Window Splitter (section 3.1's rule for a component without one); six deviations with reasons. APG was not re-read for this component (the fetch proxy blocks w3.org): Slider's research is reused, **verify**                        |
| Semantics follow the placement rule; no unnecessary ARIA                            | Met         | Branch A: a native range in the shadow root; `aria-label` (term or `label`), `aria-valuetext` (both sides' shares), `aria-orientation` only when vertical; nothing on the host; the divider is `aria-hidden`. Chromium's tree via CDP: slider "Comparison divider", 0–100, vertical when vertical |
| Every APG key is implemented and tested                                             | Met         | All eight Slider keys with real key events in three engines; Page keys and Left / Right through `rangeKeyDelta()`; vertical Up / Down handled by Minnow (deviation); Page Up increases when vertical (decided "Keep")                                                                             |
| Focus is visible, never lost, and restored where required                           | Met         | Two-tone ring on the handle on the range's `:focus-visible`; one Tab stop where a native range is one (Safari's defaults leave it out); nothing focusable is removed                                                                                                                              |
| axe passes for every state and variant in Chromium, Firefox, WebKit                 | Met         | 11 axe tests (default, label and captions, caption slots, vertical, at an end, custom handle, dark, right-to-left vertical, keyboard focus with a formatter, markup captions with a handle, forced colors), in all three engines                                                                  |
| Screen reader results recorded for the full matrix                                  | **Open**    | Stage 9: the plan, S1–S14, and `comparison-example.html` are ready; every result cell is empty                                                                                                                                                                                                    |
| Only tokens in styles; parts documented; forced colors, RTL, reduced motion checked | Met         | Tokens throughout (the handle falls back to `--minnow-target-size-min`, a departure below); 8 parts and 21 custom properties documented; forced colors, RTL, vertical, reduced motion (caption fade) tested; screenshots in three engines, dark, and 320px                                        |
| Works in plain HTML with no framework; form behavior tested                         | Partly      | Not form-associated, so no form behavior (decided at Stage 2). The plain-HTML test page is run in Stage 9; `check:cdn` loads the no-build files in three engines                                                                                                                                  |
| JSDoc complete; manifest regenerated; docs page has examples for all states         | Met         | Every public item in `custom-elements.json` (regenerates identically); seven examples: captions, caption slots, vertical, name / value words / events, custom handle, RTL, tokens; `docs:build` passes                                                                                            |
| No breaking change without a changelog entry                                        | Met         | New component; `.changeset/comparison.md` (minor), including four new locale terms                                                                                                                                                                                                                |
| Section 5 updated with any new difficulty                                           | Met (fixed) | Applied 2026-12-01 after the diff was approved: a new Comparison row and a note in the All (testing) row; also section 3.1, section 6 (native-shaped events), and section 9 (row 36)                                                                                                              |

**Also open for the reviewer to accept** (departures from the approved API, recorded in Stages 3–8):
`sanitizePosition()` is exported; the handle size falls back to `--minnow-target-size-min`, not
`--minnow-control-size` (16px is under the 24px target); the range is rendered before the
divider (so the focus ring can use a sibling selector); `comparisonValue` takes numbers and writes
the percent sign itself instead of `Intl.NumberFormat`.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-01 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `comparison-example.html` in the repository root was generated on 2026-12-01 from the seven
   examples in `comparison.docs.md`, in order (script: `gen-comparison-page.py` in the session
   scratchpad), plus a native range baseline with the same value text and a comparison of two
   `<img>` elements with alt text. Each example has an `<h2>` label; "Start here" and "End here"
   fields give Tab fixed ends. Everything is inline, so the page needs no network. The build agent
   couldn't serve this page (local servers are blocked for it), so open it once and check that
   the pictures and dividers render; the same examples were checked on the docs site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/comparison-example.html` (on iOS, the computer's LAN address).
4. Reload the page before each pairing.

### How to read "Expected"

"Must convey" lists what the screen reader has to communicate. Screen readers word sliders
differently ("slider", "adjustable", "track bar"), so record exactly what is spoken. A row passes
when the name, the role, and the value words are conveyed, and each change is spoken. Extra or
wrong includes:

- the bare number ("50") read instead of, or as well as, the value words
- the grip or the custom handle ("↔") read
- a caption read twice in a row, or not at all when browsing
- an image's alt text missing because it is under the divider
- a key that changes nothing (at an end) announcing a change

### Scenarios (same for every pairing)

| #   | Element (example)                                       | Must convey                                                                                                                                                         |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | "default": move to the divider                          | "Comparison divider", slider, "Sketch 50%, Painted 50%"                                                                                                             |
| S2  | "default": Right Arrow twice, Left Arrow once           | Each change spoken: "Sketch 51%, Painted 49%", "52% … 48%", "51% … 49%"; the divider moves right, right, left                                                       |
| S3  | "default": Page Up, Page Down, End, Home                | "Sketch 61%, Painted 39%", "51% … 49%", "Sketch 100%, Painted 0%", "Sketch 0%, Painted 100%"                                                                        |
| S4  | "default": read the example from its heading (browsing) | Caption "Sketch", image "Before: a pencil sketch …", caption "Painted", image "After: the same hillside painted …", then the slider; nothing for the grip           |
| S5  | "caption-slots": move to the divider                    | "Original (2019) 35%, Restored (2024) 65%"                                                                                                                          |
| S6  | "vertical": move to it; Down Arrow, then Up Arrow       | "Night 40%, Day 60%", vertical if the screen reader says orientation; then "Night 41%, Day 59%" (the divider moves down), "Night 40%, Day 60%"                      |
| S7  | "events": move to it; Right Arrow                       | "Color correction", slider, "50% original, 50% corrected"; then "51% original, 49% corrected". The text below changes to "Showing 51% of the original" (not spoken) |
| S8  | "handle": move to it                                    | "Comparison divider", slider, "A 50%, B 50%"; the "↔" is not read                                                                                                   |
| S9  | "rtl": move to it; Right Arrow                          | "مقارنة" (Arabic voice if installed), "قبل 50%, بعد 50%"; Right Arrow moves the divider right, so the before side (on the right) shrinks: "قبل 49%, بعد 51%"        |
| S10 | "theming": move to it                                   | "Comparison divider", slider, "Before 60%, After 40%" (no captions: the built-in words)                                                                             |
| S11 | "Images": browse through it; move to the divider        | Image "Before: the hillside under snow in winter", image "After: the same hillside green in summer" (both, though one is mostly hidden); "Winter 50%, Summer 50%"   |
| S12 | "Baseline: a native range": move to it; Right Arrow     | Record exactly what is said; S1–S2 should match it apart from the name ("Native divider")                                                                           |
| S13 | "default" at End: Right Arrow                           | Nothing new is announced, or the same "Sketch 100%, Painted 0%"                                                                                                     |
| S14 | Tab from "Start here" to "End here"                     | One stop per comparison, eight in all, plus the baseline (on Safari, only with "Press Tab to highlight each item" on)                                               |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. `Tab` moves to each divider (NVDA switches to
focus mode on a slider); in browse mode, `H` moves to each example's heading and `Down Arrow`
reads on.

| #   | Steps                                                              | Actual announcement | Result |
| --- | ------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                                          |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                                  |                     |        |
| S3  | `Page Up`, `Page Down`, `End`, `Home`                              |                     |        |
| S4  | Browse mode: `H` to "Example: default"; `Down Arrow` to the slider |                     |        |
| S5  | `Tab` to the "caption-slots" divider                               |                     |        |
| S6  | `Tab` to the vertical divider; `Down Arrow`, `Up Arrow`            |                     |        |
| S7  | `Tab` to "Color correction"; `Right Arrow`                         |                     |        |
| S8  | `Tab` to the "handle" divider                                      |                     |        |
| S9  | `Tab` to the Arabic divider; `Right Arrow`                         |                     |        |
| S10 | `Tab` to the "theming" divider                                     |                     |        |
| S11 | Browse mode: `H` to "Images (S11)"; `Down Arrow` through it        |                     |        |
| S12 | `Tab` to "Native divider"; `Right Arrow`                           |                     |        |
| S13 | Back on "default": `End`, then `Right Arrow`                       |                     |        |
| S14 | Click "Start here"; `Tab` repeatedly to "End here"                 |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. Turn on Safari's "Press Tab to
highlight each item on a webpage" (CLAUDE.md section 5, Button row). `VO` = `Control+Option`;
once a divider is focused, the plain arrow keys move it (or `VO+Up` / `VO+Down` while
interacting).

| #   | Steps                                                   | Actual announcement | Result |
| --- | ------------------------------------------------------- | ------------------- | ------ |
| S1  | Click "Start here"; `Tab`                               |                     |        |
| S2  | `Right Arrow` twice, `Left Arrow`                       |                     |        |
| S3  | `Page Up`, `Page Down`, `End`, `Home`                   |                     |        |
| S4  | `VO+Right Arrow` from "Example: default" to the slider  |                     |        |
| S5  | `Tab` to the "caption-slots" divider                    |                     |        |
| S6  | `Tab` to the vertical divider; `Down Arrow`, `Up Arrow` |                     |        |
| S7  | `Tab` to "Color correction"; `Right Arrow`              |                     |        |
| S8  | `Tab` to the "handle" divider                           |                     |        |
| S9  | `Tab` to the Arabic divider; `Right Arrow`              |                     |        |
| S10 | `Tab` to the "theming" divider                          |                     |        |
| S11 | `VO+Right Arrow` through "Images (S11)"                 |                     |        |
| S12 | `Tab` to "Native divider"; `Right Arrow`                |                     |        |
| S13 | Back on "default": `End`, then `Right Arrow`            |                     |        |
| S14 | Click "Start here"; `Tab` repeatedly to "End here"      |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: turn on VoiceOver; open the test page in Safari. Swipe right to move; on a divider, swipe
up to increase and down to decrease (VoiceOver says "adjustable"). This is the check APG warns
about for ARIA sliders: a native range should adjust here. There is no Tab or keyboard: S3's
Page keys, S13, and S14 are "n/a". Swipe up increases `position`, so the divider moves right
(down when stacked, left in the Arabic example).

| #   | Steps                                                | Actual announcement | Result |
| --- | ---------------------------------------------------- | ------------------- | ------ |
| S1  | Swipe to the "default" divider                       |                     |        |
| S2  | Swipe up twice, down once                            |                     |        |
| S3  | n/a (Page keys); record "n/a"                        |                     |        |
| S4  | Swipe from "Example: default" through to the divider |                     |        |
| S5  | Swipe to the "caption-slots" divider                 |                     |        |
| S6  | Swipe to the vertical divider; swipe up, then down   |                     |        |
| S7  | Swipe to "Color correction"; swipe up                |                     |        |
| S8  | Swipe to the "handle" divider                        |                     |        |
| S9  | Swipe to the Arabic divider; swipe up                |                     |        |
| S10 | Swipe to the "theming" divider                       |                     |        |
| S11 | Swipe through "Images (S11)"                         |                     |        |
| S12 | Swipe to "Native divider"; swipe up                  |                     |        |
| S13 | n/a on touch (record "n/a")                          |                     |        |
| S14 | n/a on touch (record "n/a")                          |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check              | How to check                                                                                                                                                                                                    | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering          | Each comparison: the before picture on the start side, the after picture from the divider on; a line with dark edges, a round grip, corner captions; the same in every browser; light and dark themes           |        |      |         |                |              |
| Pointer            | Dragging the divider moves it smoothly; pressing anywhere in the picture moves it there; pressing on the line leaves it in place; the cursor is a left-right (stacked: up-down) arrow                           |        |      |         |                |              |
| Touch              | iOS, VoiceOver off: dragging the line moves it; a tap elsewhere moves it there; swiping up and down over a side-by-side comparison scrolls the page; in the stacked one, the drag is up and down. Others: "n/a" |        |      |         |                |              |
| Keys               | Arrows one step, Page Up / Page Down ten, Home / End to the edges; the page doesn't scroll                                                                                                                      |        |      |         |                |              |
| Direction          | Arabic example: before on the right, Right Arrow moves the divider right. Stacked: Up moves it up, Down moves it down                                                                                           |        |      |         |                |              |
| Focus ring         | Tabbing to a divider draws a two-tone ring around the grip, visible on light and dark parts of the picture (Safari: with "Press Tab to highlight each item" on)                                                 |        |      |         |                |              |
| Captions           | A caption fades out when its side shows less than 10% (drag to an edge), and comes back                                                                                                                         |        |      |         |                |              |
| Reduced motion     | With "Reduce motion" on (OS setting), captions disappear and reappear without fading                                                                                                                            |        |      |         |                |              |
| Forced colors      | Windows: Settings, Accessibility, Contrast themes, pick one. Line, grip, captions, and focus ring visible in system colors. Others: record "n/a"                                                                |        |      |         |                |              |
| 200% zoom / reflow | Zoom to 200%, and separately narrow the window to 320 CSS px: the pictures shrink to fit, the divider and captions stay in place, nothing overflows sideways                                                    |        |      |         |                |              |

Defects and workarounds: <list, or "none">

## Backlog placement

In CLAUDE.md section 9 as row 36, after Progress (applied 2026-12-01): "Slider's range model
over two stacked versions (before and after); built 2026-12-01 on request, ahead of its row".
It depends only on Slider's range model (`src/internal/range.ts`) and the locale registry.
