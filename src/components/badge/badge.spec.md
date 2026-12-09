# `minnow-badge` specification

**Status:** Stages 3–8 built 2026-12-07 (Stage 2 API and Stage 2b visual spec with amendments
V1–V3 approved); Stage 9 (cross-browser and screen reader verification) next. The
reviewer reversed decision A on 2026-12-07 ("don't use classes, build a badge component"), so Badge
is a component; the utility classes were removed before release.
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve A–H" (A later reversed, F withdrawn
with it; B–E, G, H carried over as mapped in "Decisions carried over from A–H"), then "Approve I–N"
(decisions I–N, each the recommended option), then "Approve 1–3" (`badge.visual.md` open items 1–3,
recorded as amendments V1–V3).
**Requested:** 2026-12-07 (`/component-spec-audit badge`). Backlog row 40 (CLAUDE.md section 9):
"Short status or count label". `docs/backlog.md`: depends on nothing (leaf); added 2026-12-01 from
the competitive review.

## Assumptions

- WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3 with
  shadow DOM (CLAUDE.md section 2).
- A badge **shows** a short piece of text next to or on something else: a count ("3"), a status
  ("Beta", "Overdue"), or a dot meaning "new". It does nothing when pressed.
- Items marked **measured** were run on 2026-12-07 with Playwright 1.65 in Chromium, Firefox, and
  WebKit, with axe-core from `node_modules` (scripts: the session scratchpad, `badge-probe.mjs`
  against the built `minnow-button`, and `badge-probe2.mjs` with a stand-in element rendering the
  proposed shadow structure). Not Minnow badge code.
- Read: CLAUDE.md, `docs/backlog.md`, `docs/templates/component.spec.md`, `tag.spec.md` and
  `tag.ts` (tone converter, neutral default), `docs/text-field-type-variant.plan.md` section 3,
  `docs/guides/theming.md` section 5, `src/internal/variant.ts`, `src/internal/localize.ts`,
  `src/tokens/tokens.css`, `button.styles.ts`.
- Not read: the Figma file (Stage 2b comes after approval).

## Summary

|                 |                                                                                                                                                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Element         | `minnow-badge`                                                                                                                                                                                                                                                                                               |
| Class           | `MinnowBadge`                                                                                                                                                                                                                                                                                                |
| APG pattern     | None. A badge is static text; [WCAG 1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) and 1.4.11 govern it                                                                                                                                                                  |
| Native element  | None with these semantics beyond a `<span>`. The gap it fills (CLAUDE.md section 1): capped, locale-formatted counts with the full value read, a screen reader text that replaces the shown text, dots that are never color alone, corner placement, and bounded attention motion, in one consistent element |
| Form-associated | No                                                                                                                                                                                                                                                                                                           |
| Open contract   | No                                                                                                                                                                                                                                                                                                           |

**Purpose.** A small, rounded label for a count or a short status, in the shared tones, that reads
well as part of whatever it sits in (a button, a heading, a list row) and never depends on color
alone.

**Use cases**

- A count on a control: "Inbox 3", "Cart 12", "Notifications 99+" read as "125 unread".
- A status beside a title: "Beta", "New", "Deprecated", "Overdue".
- A dot on an icon button or an avatar meaning "unread" or "online", with a text alternative.

**Non-goals**

- Removable or fixed keyword labels. That's Tag (row 41; fixed tags are its decision G).
- Anything pressable (filter chips, toggles). Use `minnow-button` with `aria-pressed`, Checkbox,
  or Listbox.
- Announcing a changed count. The page announces it if it matters (Accessibility analysis).
- Attention motion that keeps going. Pulse and bounce run three times and stop (decision H).

## APG pattern link

- Pattern: none. APG has no badge pattern (patterns index read 2026-12-07).
- What applies instead: WCAG 1.4.1 (color alone), 1.4.3 and 1.4.11 (text and dot contrast), 1.4.12
  (text spacing), 2.2.2 (motion that starts on its own), 2.3.3 (motion from interactions; reduced
  motion), and accessible name computation (a badge inside a control becomes part of its name).
- Native element: none adds meaning; a `<span>` is the baseline. There's no role for a badge, and
  none is needed.
- Where browsers diverge: none found for the text itself. Chromium includes text rendered in the
  badge's shadow root in a containing button's name and leaves out `aria-hidden` text (**measured**,
  CDP: "Inbox 3", "Inbox 125 unread"); Firefox and WebKit names can't be read automatically
  (CLAUDE.md section 5, "All (testing)") and are a Stage 9 check. `innerText` doesn't include shadow
  text in any engine (**measured**), so copy-paste of a count rendered from `count` misses it
  (Flagged risks).

## Deviations

No APG pattern to deviate from. What the component deliberately doesn't do:

| Not done                    | Reason                                                                                                                          | Source / evidence |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| No role, no live region     | A badge is text in its container's flow; a status role on every badge would announce changes the user didn't cause              | WCAG 4.1.3 intent |
| No keys, not focusable      | Nothing to operate                                                                                                              | CLAUDE.md 3.4     |
| No endless motion           | Motion over 5 s that starts on its own needs a pause control (2.2.2); three runs stop at 4.5 s (decision H)                     | WCAG 2.2.2        |
| Doesn't position its target | Minnow writes nothing on the author's element; a corner badge needs the page to make its target a containing block (decision L) | CLAUDE.md 3.3     |

## Roles, states, and properties

| Item                 | Value(s)                                                   | Set on                                         | Driven by                      | Requirement                         |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------------- | ------------------------------ | ----------------------------------- |
| Role                 | None (generic)                                             | Host: nothing set                              | —                              | None exists for a badge             |
| Text read            | Slotted text; or the formatted `count`                     | Light DOM (default slot), or shadow text       | Content, `count`               | Part of the container's name        |
| Text shown, not read | The shown text, when `label` is set or the count is capped | Shadow wrapper `aria-hidden="true"`            | `label`, `count` > `max`       | Avoid "Inbox 99+"                   |
| Text read, not shown | `label`; else the full count when capped; a dot's text     | Shadow visually hidden span                    | `label`, `count`, `max`, `dot` | 1.4.1: a dot has a text alternative |
| Decorative parts     | Pulse ring                                                 | Shadow `<span part="ring" aria-hidden="true">` | `attention`                    | Hidden from the tree                |
| Hidden when empty    | `count` is 0 and `show-zero` isn't set                     | Host `display: none` through `:state(empty)`   | `count`, `show-zero`           | Nothing announced for a zero        |

## Keyboard

None. A badge is never a Tab stop and handles no keys; a badge inside a control leaves that
control's keys alone.

## Focus rules

- Focusable element: none. No `delegatesFocus`; `focus()` does nothing (as a `<span>`).
- A corner badge has `pointer-events: none`, so it never takes a press meant for its control or
  covers the control's 24×24 target.

## Accessibility analysis

- **Name:** inside a control, the badge text becomes part of the control's name, whether it is
  slotted or rendered in the shadow root (**measured**, Chromium). So the read text must make sense
  after the control's: `label` gives it ("Inbox 125 unread"), and the shown text is then
  `aria-hidden`.
- **Color alone (1.4.1):** tone is decoration; the text says the status. A dot shows no text, so it
  needs `label` or slotted text, read but not shown; without either it logs one warning per page.
- **Non-text contrast (1.4.11):** a dot takes the solid tone (decision C): danger-solid on surface
  5.08:1 light, 5.94:1 dark (`tokens.css` header). Info has no solid tone, so it uses info-border
  (6.43:1 / 8.34:1 on surface) with `text-inverse` text.
- **Text contrast (1.4.3):** soft tones 6.26:1 or more (light) and 7.36:1 or more (dark); solid
  tones 5.08:1 or more (light) and 5.94:1 or more (dark); neutral soft (text on surface-hover)
  13.90:1 light. All from the `tokens.css` header; Stage 7 asserts them.
- **Text spacing (1.4.12) and zoom:** no fixed heights; size comes from line height and padding.
- **Updates:** a changed count is not announced. When it matters, the page announces it with
  `minnow-alert polite` or its own status region; the docs show both. Attention motion is never the
  only sign of a change.
- **Motion (2.2.2, 2.3.1, 2.3.3):** pulse and bounce stop within 5 seconds (three runs of
  `--minnow-motion-duration-loop`, 1.5 s: 4.5 s); one cycle per 1.5 s is far under three flashes a
  second. Under `prefers-reduced-motion: reduce` neither moves nor scales: both fade the ring in and
  out in place. This is the second exception to "nothing moves on its own" (`docs/guides/theming.md`
  section 5, decision G, applied 2026-12-07).
- axe has no rule about badges (**measured**: no violations from either probe). Color-only dots are
  caught by the component's warning and the docs, not by axe.

## Flagged risks

| Source (CLAUDE.md section 5 row or "new") | Difficulty                                                                                                                                  | Mitigation                                                                                                                                                                             | Status                                   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| All                                       | IDREFs can't cross shadow roots                                                                                                             | None used: the read text lives inside the badge, in the same tree as what it describes                                                                                                 | By design                                |
| All (testing)                             | The accessibility tree is read only in Chromium (CDP); axe can't see color-only meaning                                                     | Stage 4 checks names through CDP in a probe; tests assert the DOM (`aria-hidden`, hidden text); Firefox and WebKit names in Stage 9                                                    | Open                                     |
| All (testing, shadow stylesheet media)    | WebKit keeps an old `prefers-reduced-motion` result for a shared sheet whose shadow roots are all gone                                      | The reduced-motion tests keep one badge connected for the whole file                                                                                                                   | Open (Stage 7)                           |
| All (reflected properties)                | A non-null default (`max` 99) reflected from the constructor rewrites the author's attribute                                                | `useDefault: true` for `max`; `count`, `label`, `variant`, `attention` start `undefined`                                                                                               | Open (Stage 3)                           |
| Forced colors (all components)            | WebKit's emulation keeps author colors; `box-shadow` computes to `none`                                                                     | The edge is a transparent border that forced colors draw; the ring is a border, not a shadow; dot `forced-color-adjust: none` with `CanvasText`, checked where `CSS.supports()` has it | Measured in Chromium, Firefox (stand-in) |
| Button (sizes)                            | A child of `minnow-button` must not grow it; the page's line height leaks in                                                                | The badge uses the label-sm line height (1.25), not `inherit`; test in each button size under `line-height: 2`                                                                         | Open (Stage 7)                           |
| New                                       | Text rendered from `count` is in the shadow root, so `innerText`, find-in-page, and copy-paste miss it (**measured**: `innerText` "Inbox ") | Documented; a page that needs the number in light DOM writes it as content and caps it itself                                                                                          | Docs                                     |
| New                                       | A corner badge inside an `overflow: hidden` box is clipped; its target must be positioned                                                   | Docs: `position: relative` on the target, outside any clipping box                                                                                                                     | Docs                                     |
| New                                       | `translate` has no logical form                                                                                                             | The corner offset is mirrored with `:host(:dir(rtl))`; tested both ways                                                                                                                | Open                                     |
| New                                       | A dot with no text is color alone                                                                                                           | Warn once per page when a dot has neither `label` nor slotted text                                                                                                                     | Open (Stage 4)                           |

## Semantics placement decision

- Branch: none of the three needs to apply: there's no role or state to place. The host stays
  generic; its shadow root holds the shown text, the read-only text, and the ring.
- Why a shadow root at all: tones and parts are themable through tokens and `::part()` like every
  component, and the rendered count, hidden text, and ring stay out of the author's markup.
- Accessible name source: the badge contributes text to its container's name (slotted, or `count`
  rendered in the shadow root; `label` replacing either). It has no name of its own.
- Cross-tree relationships: none.

## API

### Properties and attributes

| Property            | Attribute   | Type                                                        | Default               | Reflects | Native equivalent | Description                                                                                                                   |
| ------------------- | ----------- | ----------------------------------------------------------- | --------------------- | -------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `variant`           | `variant`   | `'info' \| 'success' \| 'warning' \| 'danger' \| undefined` | `undefined` (neutral) | yes      | —                 | Tone, appearance only (shared tone vocabulary; Tag's converter: unknown reads as neutral and warns once)                      |
| `solid`             | `solid`     | `boolean`                                                   | `false`               | yes      | —                 | The tone's solid fill instead of the soft one (decision B)                                                                    |
| `dot`               | `dot`       | `boolean`                                                   | `false`               | yes      | —                 | A small solid circle; the text is read, not shown (decision C)                                                                |
| `corner`            | `corner`    | `boolean`                                                   | `false`               | yes      | —                 | Placed on the block-start, inline-end corner of its containing block, centered on it, mirrored in right-to-left (decision L)  |
| `attention`         | `attention` | `'pulse' \| 'bounce' \| undefined`                          | `undefined`           | yes      | —                 | Pulse or bounce, three runs then stop; restarts when set again or through `replayAttention()` (decisions G, H, K)             |
| `count`             | `count`     | `number \| undefined`                                       | `undefined`           | no       | —                 | Shows this number, formatted for the locale, in place of the slotted content (decision J)                                     |
| `max`               | `max`       | `number`                                                    | `99`                  | no       | —                 | Above it, shows the overflow text ("99+") and reads the full count (or `label`)                                               |
| `showZero`          | `show-zero` | `boolean`                                                   | `false`               | no       | —                 | Shows a `count` of 0; otherwise the badge is hidden at 0                                                                      |
| `label`             | `label`     | `string \| undefined`                                       | `undefined`           | no       | —                 | Text read instead of what's shown ("125 unread"); the shown text is then `aria-hidden`. A dot's text alternative (decision J) |
| `overflowFormatter` | —           | `((max: string) => string) \| undefined`                    | `undefined`           | —        | —                 | Overrides the `badgeOverflow` term for this element; English `${max}+`                                                        |

Number attributes: non-numbers and negatives read as unset (`count`) or the default (`max`);
fractions are floored.

### Methods

| Method              | Signature | Returns | Fires events? | Description                                                                                                   |
| ------------------- | --------- | ------- | ------------- | ------------------------------------------------------------------------------------------------------------- |
| `replayAttention()` | `()`      | `void`  | no            | Runs the current `attention` again from the start (three runs); does nothing without `attention` (decision M) |

### Events

None. Native events pass through as from any element; a badge fires nothing of its own.

### Slots

| Slot      | Expected content                      | Fallback | Empty behavior                                                        |
| --------- | ------------------------------------- | -------- | --------------------------------------------------------------------- |
| (default) | The text: "Beta", "3"                 | —        | Ignored while `count` is set; a dot with no text and no `label` warns |
| `start`   | An `aria-hidden` icon before the text | —        | Takes no space when empty                                             |
| `end`     | An `aria-hidden` icon after the text  | —        | Takes no space when empty                                             |

### Parts

| Part   | Element                     | Description                                                                            |
| ------ | --------------------------- | -------------------------------------------------------------------------------------- |
| `base` | `<span>`                    | The badge: fill, edge, radius, type                                                    |
| `ring` | `<span aria-hidden="true">` | The attention ring (pulse, and the reduced-motion fade); present only with `attention` |

### Custom states and host selectors

| Selector                                                                      | When it matches                        | Use                                      |
| ----------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------- |
| `:host([variant='…'])`                                                        | A tone is set                          | Tone tokens                              |
| `:host([solid])`, `:host([dot])`, `:host([corner])`, `:host([attention='…'])` | Set                                    | Styling                                  |
| `:state(empty)`                                                               | `count` is 0 and `show-zero` isn't set | `display: none`                          |
| `:state(capped)`                                                              | `count` is above `max`                 | Styling a capped count, if a theme wants |

### Tokens

Every token falls back to a semantic token; the tone blocks set private `--_minnow-badge-tone-*`
properties, so the component tokens still win.

| Component token                                                                  | Semantic fallback                                                                            | Used for                        | Forced-colors value          |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------- |
| `--minnow-badge-bg`                                                              | `--minnow-color-surface-hover`; tone `-bg`; with `solid`, `*-solid-bg` (info: `info-border`) | Fill                            | `Canvas` (dot: `CanvasText`) |
| `--minnow-badge-fg`                                                              | `--minnow-color-text`; tone `-fg`; with `solid`, `*-solid-fg` (info: `text-inverse`)         | Text                            | `CanvasText`                 |
| `--minnow-badge-border-color`                                                    | `transparent`                                                                                | Edge (drawn by forced colors)   | `CanvasText`                 |
| `--minnow-badge-border-width`                                                    | `--minnow-border-width`                                                                      | Edge                            | —                            |
| `--minnow-badge-radius`                                                          | Half the one-line height (amendment V1)                                                      | Corners                         | —                            |
| `--minnow-badge-padding-inline`                                                  | `--minnow-space-1`                                                                           | Inline padding                  | —                            |
| `--minnow-badge-gap`                                                             | `--minnow-space-1`                                                                           | Between icon and text           | —                            |
| `--minnow-badge-font-size` / `-line-height` / `-font-weight` / `-letter-spacing` | `--minnow-type-label-sm-*`                                                                   | Type (CLAUDE.md section 4)      | —                            |
| `--minnow-badge-dot-size`                                                        | `--minnow-space-2`                                                                           | Dot diameter                    | —                            |
| `--minnow-badge-pulse-color`                                                     | Tone `*-border`; neutral `--minnow-color-border`                                             | Ring                            | `CanvasText`                 |
| `--minnow-badge-bounce-distance`                                                 | `--minnow-space-1`                                                                           | Hop height                      | —                            |
| `--minnow-badge-ring-offset`                                                     | `--minnow-focus-ring-offset`                                                                 | Ring gap outside the badge (V3) | —                            |
| `--minnow-badge-corner-outline-color`                                            | `--minnow-color-surface`                                                                     | Corner outline (V2)             | `Canvas`                     |
| `--minnow-badge-corner-outline-width`                                            | 2 × `--minnow-border-width`                                                                  | Corner outline (V2)             | —                            |

Motion reads `--minnow-motion-duration-loop` and `--minnow-motion-easing` directly (no component
duration tokens, `docs/guides/theming.md` section 5). No new semantic tokens.

### Form behavior

Not form-associated: a badge has no value.

## Attention motion (decisions G, H, K, M)

|                 | `attention="pulse"`                                                                  | `attention="bounce"`                                                                    |
| --------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| What moves      | The `ring` part, a border twice the edge width, scaling 1 → 1.6 while fading 0.6 → 0 | The `base` part, `transform: translateY()` by `--minnow-badge-bounce-distance` and back |
| Duration, count | `--minnow-motion-duration-loop` (1.5 s) × 3 = 4.5 s, then stops                      | The same                                                                                |
| Easing          | `--minnow-motion-easing`                                                             | The same going up, `ease-in` coming down; still for the last third of each cycle        |
| With `corner`   | The ring follows the badge                                                           | `transform` on `base` adds to the host's corner `translate`                             |
| Reduced motion  | The ring stays at scale 1 and fades in and out, three times                          | Nothing moves; the ring fades instead                                                   |
| Forced colors   | The ring is a border, drawn in `CanvasText`                                          | Unaffected                                                                              |

- Runs when the badge connects with `attention`, when `attention` changes, and on
  `replayAttention()` (the Web Animations API on the shadow parts: `cancel()` then `play()`).
  Nothing else restarts it: a changed `count` doesn't, so the page decides what's news.
- `mn-loading` doesn't stop it (that gate covers the short and medium durations only).
- Vertical writing modes: `translateY` moves physically up, along the line in vertical text.
  Accepted.

## Amendments from the visual spec (approved 2026-12-07)

`badge.visual.md` open items 1–3, approved in chat ("Approve 1–3").

| #   | Amendment                                                                                                                                                                                                                                    | Why                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| V1  | Long text wraps inside the badge (`max-inline-size: 100%`); `--minnow-badge-radius` falls back to half the one-line height instead of `--minnow-radius-full`, so one line is a pill and wrapped text has rounded corners. Counts never wrap. | WCAG 1.4.10 at 320px                                                                    |
| V2  | A `corner` badge draws an outline in the page color (`--minnow-badge-corner-outline-color` → `--minnow-color-surface`, `-width` → 2 × `--minnow-border-width`), with `outline`, not a shadow, so forced colors keep it.                      | Danger on a primary button is 1.08:1 light, 1.44:1 dark without it; 5.08 / 5.94 with it |
| V3  | The attention ring sits `--minnow-badge-ring-offset` (→ `--minnow-focus-ring-offset`, 2px) outside the badge.                                                                                                                                | On the edge, the reduced-motion fade is invisible on a solid badge                      |

## Lifecycle and reactivity

- Shadow root: open; no `delegatesFocus` (nothing to focus).
- Constructor: `attachInternals()` (for custom states) only.
- `connectedCallback`: nothing beyond Lit's; the badge reads no children except to warn about a
  textless dot, which it does in `firstUpdated` from the light-DOM text, and on `slotchange`.
- Attribute changes: `count`, `max`, `show-zero`, and the locale decide the shown and read text and
  the `empty` / `capped` states in `willUpdate`; `attention` changes restart the motion in
  `updated`.
- Locale: the count is formatted with `Intl.NumberFormat` for the element's language
  (`LocalizeController`); the overflow text is the new `badgeOverflow` term, with
  `overflowFormatter` overriding it (CLAUDE.md section 6, "Built-in text"). Added to
  `MinnowTranslationTerms`, the English, and `docs/localization.spec.md`.
- `disconnectedCallback`: nothing to release (no listeners, observers, or timers).

## Theming, right-to-left, and motion

- Theming surface: the tokens above and the `base` and `ring` parts.
- Variants: tone only (`info | success | warning | danger`; unset is neutral), as Tag.
- Right-to-left: logical properties throughout; the corner offset is mirrored with
  `:host(:dir(rtl))`.
- Overflow text direction (decided 2026-12-08, Build results below): a capped count's text keeps
  the writing direction of the language its `badgeOverflow` term comes from, set as `dir` on the
  shown text, so the built-in "99+" isn't drawn "+99" on a right-to-left page; a registered
  right-to-left translation keeps its own order. Text from `overflowFormatter` takes the page's
  direction, as Textarea's `countFormatter`. An uncapped count has no `dir`: digits read the same
  either way.
- Reduced motion: above. Forced colors: above.

## Browser support and progressive enhancement

- Platform features: custom states (`:state()`), `:dir()`, individual `translate` / `scale`
  properties, `1lh`, Web Animations API. All in the supported engines (**verify** each at Stage 3
  against Baseline).
- Before definition: slotted text shows as plain inline text; a `count` shows nothing. The docs'
  no-JS recipe hides undefined badges (`minnow-badge:not(:defined)`), and recommend slotted text
  when the number must show without JavaScript.

## Decisions carried over from A–H

| Was                                                     | Now                                                                                  |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| A: utility classes                                      | Reversed by the reviewer 2026-12-07: a component                                     |
| B: `--solid`                                            | `solid` attribute                                                                    |
| C: dots always solid                                    | Unchanged: `dot` uses the solid tone                                                 |
| D: corner classes                                       | `corner` attribute (decision L for the target)                                       |
| E: soft neutral default                                 | Unchanged: no `variant` is soft neutral                                              |
| F: CLAUDE.md and backlog wording for a utility          | Withdrawn and undone; CLAUDE.md row 40 and `docs/backlog.md` now say "a component"   |
| G: pulse and bounce, `docs/guides/theming.md` exception | Unchanged, through `attention` (applied 2026-12-07, wording now names the attribute) |
| H: three runs, no `infinite`                            | Unchanged                                                                            |

## Considered and left out

| Feature                                    | Why not                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| A status role or live updates              | Announces changes the user didn't cause; the page announces what matters                    |
| Endless or page-set attention count        | Over 5 s needs a pause control (2.2.2) (decision H)                                         |
| Automatic corner placement inside a button | The badge would have to style its parent; an explicit `corner` works on any element         |
| Positioning the target for the author      | Writing `position` onto the author's element is not approved light-DOM writing (decision L) |
| `size` attribute                           | No `size` attribute without a CLAUDE.md exception (section 6); type tokens size it          |
| Extra hues beyond the tones                | The tone vocabulary covers meaning; decorative hues go through `--minnow-badge-bg` / `-fg`  |
| An `offset` for the corner                 | `translate` on the host or `::part(base)` covers it; revisit if Stage 2b needs it           |

## Open questions for the reviewer

1. **Decision I: element model.** Recommendation: `minnow-badge`, a generic host with a shadow root
   holding the shown text, the read text, and the ring; no role, not focusable, no events.
   Alternative: render nothing in the shadow root and style the light DOM, which can't do `count`
   or `label` without writing into the author's markup.
2. **Decision J: counts and the read text.** Recommendation: `count`, `max` (99), and `show-zero`,
   formatted with `Intl.NumberFormat`, capped with the new `badgeOverflow` term (`overflowFormatter`
   overrides), hidden at 0; and `label` as the text read in place of what's shown, for counts, dots,
   and statuses alike. Alternative: no `count`; the page writes the text and the hidden text itself.
3. **Decision K: one `attention` attribute.** Recommendation: `attention="pulse" | "bounce"`, one
   axis in one attribute (CLAUDE.md section 6), so both can't be set at once. Alternative: `pulse`
   and `bounce` booleans, with a precedence rule.
4. **Decision L: corner placement.** Recommendation: `corner` places the badge on its containing
   block's corner; the docs tell the page to give the target `position: relative`. Alternative: CSS
   anchor positioning to the parent, which is tree-scoped and has the engine gaps in CLAUDE.md
   section 5's anchored-popups row.
5. **Decision M: running the motion again.** Recommendation: setting `attention` again or
   `replayAttention()`; a changed `count` doesn't restart it. Alternative: restart on every `count`
   change, which would move for changes made in code (CLAUDE.md section 6: effects follow user
   actions or explicit page calls).
6. **Decision N: slots.** Recommendation: default, `start`, and `end` (the library's adornment
   names), for `aria-hidden` icons. Alternative: default only, icons inline in the text.

## Spec readiness: 8/10

The API reuses Tag's tone model and the approved motion rules, and the naming of a shadow-rendered
count is measured in Chromium; Firefox and WebKit names, `:dir()` and `1lh` support, and the Button
size interaction remain to verify.

## Build results (Stages 3–8, 2026-12-07)

- **Files:** `badge.ts`, `badge.styles.ts`, `badge.test.ts` (31 tests, passing in Chromium,
  Firefox, and WebKit), `badge.docs.md`; `minnow/badge` export; `badgeOverflow` locale term; docs
  site entry (Content group).
- **Names (Chromium, CDP, measured):** "Inbox 3", "Inbox 125 unread" (`count` 125 with `label`),
  "Inbox 125" (capped, no `label`), "Messages new" (dot with content), "Chat 2 unread" (`label`
  over slotted "2"), heading "Reports Beta".
- **Finding (Stage 4):** `aria-hidden` on a shadow wrapper around a slot doesn't take the slotted
  text out of a containing button's name in Chromium: `label` over slotted "2" first read "Chat 2 2
  unread". While `label` is set (and no `count`), the badge doesn't render its default slot: it
  shows an `aria-hidden` copy of the content's text, kept current by a `MutationObserver`, and the
  unassigned children are left out of the tree. Rich content is shown as plain text then
  (documented in Known limits). Added to CLAUDE.md section 5.
- **Styles match `badge.visual.md`:** 19.5px tall under `line-height: 2`, one character a 19.5px
  circle, radius 9.75px, 8px dot, ring 4px outside the badge (2px offset plus 2px ring), corner
  outline 2px in `surface`, corner centered on the corner in both directions; a badge in a
  `minnow-button` doesn't change its height. No differences to record.
- **Not automated:** Firefox and WebKit names, VoiceOver and NVDA reading, a real Windows Contrast
  theme, and Safari's reduced-motion re-evaluation with no badge on the page (Stage 9).

## Build results (right-to-left overflow fix, 2026-12-08)

- **Found** while checking Avatar's Stage 6 styling: in a `dir="rtl"` container, `count="125"`
  showed "+99". The bidi algorithm places the neutral "+" by the surrounding direction (the same
  cause as Textarea's "40 / 10").
- **Fix:** `LocalizeController.termDirection(key)` (new, `src/internal/localize.ts`) gives the
  writing direction of the translation that supplies a term (the built-in English is left to
  right), from the language's likely script (`Intl.Locale#maximize()`; `getTextInfo()` is
  missing in Firefox); exported `directionOf(lang)` does it for a tag. Badge sets that `dir` on
  the shown text of a capped count, unless `overflowFormatter` is set.
- **Tests (34, passing in Chromium, Firefox, and WebKit):** the built-in overflow text in a
  right-to-left container has `dir="ltr"` and draws "+" after the digits (measured with a Range's
  rectangles); an uncapped count has no `dir`; a language with no term (Yiddish) falls back to the
  English order; a registered Hebrew term is `dir="rtl"`; an `overflowFormatter`'s text has no
  `dir` and is drawn "+99" in right-to-left, which also shows the test catches the defect.
  `directionOf()`: he and ar-EG right to left, en and an invalid tag left to right.
- **Names unchanged:** the shown text stays `aria-hidden`, and the full count or `label` is read.

## Screen reader results

(Stage 9: filled in by a person running the matrix.)

## Cross-browser results

(Stage 9.)
