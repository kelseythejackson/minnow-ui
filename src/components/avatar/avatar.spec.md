# `minnow-avatar` specification

**Status:** Stage 2 approved 2026-12-07 (decisions A–K, each the recommended option); Stage 2b
approved 2026-12-07 (`avatar.visual.md`, Figma "Avatar – spec mockup"; amendments V1–V3); Stages 3–8 (scaffold, semantics, keyboard and focus, styling, tests, docs) done 2026-12-08; Stage 9 (cross-browser and screen readers): script and test page ready 2026-12-08, waiting for the manual results
**Approval:** Kelsey Jackson, 2026-12-07, in chat: "Approve A–K", then "Approve 1–3"
(`avatar.visual.md` open items 1–3, recorded as amendments V1–V3).
**Requested:** 2026-12-07 (`/component-spec-audit avatar`). Backlog row 42 (CLAUDE.md section 9):
"Image with an initials fallback; Stage 1 decides component or utility class". `docs/backlog.md`:
depends on nothing (leaf); added 2026-12-01 from the competitive review.

## Assumptions

- WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3 with
  shadow DOM (CLAUDE.md section 2).
- An avatar **shows** who or what something belongs to: a person's photo, else their initials,
  else a generic person icon. It does nothing when pressed; the page wraps it in a link or button
  when it should.
- Items marked **measured** were run on 2026-12-07 with Playwright 1.65 in Chromium, Firefox, and
  WebKit, with axe-core from `node_modules`, against a stand-in element rendering the proposed
  shadow structure (session scratchpad, `avatar-probe.mjs`). Not Minnow avatar code.
- Read: CLAUDE.md, `docs/backlog.md`, `docs/templates/component.spec.md`, `badge.spec.md` (the
  most recent leaf component, and the badge an avatar holds), `src/tokens/tokens.css`,
  `src/utilities/layout.css` (`mn-frame`).
- Not read: the Figma file (Stage 2b comes after approval).

## Summary

|                 |                                                                                                                                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Element         | `minnow-avatar`                                                                                                                                                                                                                                                                                  |
| Class           | `MinnowAvatar`                                                                                                                                                                                                                                                                                   |
| APG pattern     | None. An avatar is an image; [WAI Images tutorial](https://www.w3.org/WAI/tutorials/images/) (informative vs decorative), WCAG 1.1.1, 1.4.1, 1.4.3, and 1.4.11 govern it                                                                                                                         |
| Native element  | `<img>`. The gap it fills (CLAUDE.md section 1): a native image that fails to load shows a broken-image icon or its alt text, clipped; the avatar falls back to initials, then an icon, keeps one accessible name through loading, failure, and fallback, and gives a status badge a fixed place |
| Form-associated | No                                                                                                                                                                                                                                                                                               |
| Open contract   | No                                                                                                                                                                                                                                                                                               |

**Purpose.** A small round (or square) picture of a person, team, or account, that always shows
something sensible and is named once, the same way, whatever loaded.

**Use cases**

- A comment or list row: avatar beside the author's name (decorative: the name is already text).
- An account button in a header: the avatar is the button's only content and names it.
- A person with no photo, or a photo URL that 404s: initials ("KJ") on a neutral fill.
- An avatar with a presence dot ("Online") or an unread count, through `minnow-badge`.

**Non-goals**

- Anything pressable. Wrap it in `<a>`, `<button>`, or `minnow-button`; the avatar's name becomes
  the control's name (**measured**, Chromium).
- An avatar group or stack with overlap and a "+3" overflow (decision K: left to a later utility or
  a docs recipe).
- Picking a fill color from the person's name (Considered and left out).
- A plain round cropped image with no fallback. `mn-frame mn-frame--1x1` with a full radius on a
  native `<img>` already does that; the docs say so.

## Stage 1 decision: component, not utility class (decision A)

A utility class can crop and round a native `<img>` (`mn-frame--1x1` does most of it today), and a
second class could style an initials `<span>`. It can't:

1. **Fall back when the image fails.** Showing initials after a 404, or while a slow image loads,
   needs the image's `load` and `error` events: script.
2. **Keep one name.** With classes, the page writes `alt` on the image and has to remember to hide
   or name the initials too; when the image fails, the browser draws the alt text clipped in a
   40px circle (the native "broken image" case). The component names one wrapper and hides the
   rest, so the name is the same in every state.
3. **Derive initials** consistently (graphemes, locale-aware upper case) from the name.

So Avatar is a component, as Badge became one (badge.spec.md decision A, reversed). The docs page
points to the utility classes for the image-only case.

## APG pattern link

- Pattern: none. APG has no avatar pattern (patterns index read 2026-12-07).
- What applies instead: the WAI Images tutorial (an image beside the same text is decorative;
  an image that is the only content of a link or button is functional and named by its purpose),
  WCAG 1.1.1 (text alternative), 1.4.1 (a presence dot isn't color alone: Badge's `label`), 1.4.3
  (initials contrast), 1.4.11 (the fill's edge isn't needed to understand it, so it has no contrast
  requirement; the badge's is Badge's).
- Native element: `<img alt>`. It names itself, loads lazily, and is in `document.images`. On
  failure it shows a broken-image icon and/or the alt text, which differs by engine (**verify**);
  it has no fallback content.
- Where browsers diverge: none found for the proposed structure. A `loading="lazy"` image in the
  shadow root loads while `opacity: 0` and never loads while `display: none`, in all three engines
  (**measured**), so the image is hidden with opacity until it loads (Flagged risks).

## Deviations

No APG pattern to deviate from. What the component deliberately doesn't do:

| Not done                                       | Reason                                                                                                                                                                                            | Source / evidence                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Name on the native `<img>` alone               | The image may be absent, loading, or broken; a `role="img"` wrapper named by `label` gives one name in every state (decision B), and the inner `<img>` has `alt=""`                               | CLAUDE.md 3.2: native first, unless gap |
| Not focusable, no keys                         | Nothing to operate; the page wraps it                                                                                                                                                             | CLAUDE.md 3.4                           |
| Doesn't write onto the author's badge          | The `badge` slot positions its wrapper; the author's `minnow-badge` needs no `corner` and Minnow writes nothing on it                                                                             | CLAUDE.md 3.3                           |
| Fires native-shaped `load` / `error` on itself | Not user actions, but they mirror what a native `<img>` fires, and the inner image's events don't leave the shadow root (decision F; recorded as an exception in CLAUDE.md section 6, 2026-12-07) | Native parity                           |

## Roles, states, and properties

| Item           | Value(s)                                                  | Set on                                                        | Driven by                        | Requirement                     |
| -------------- | --------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------- | ------------------------------- |
| Role           | `img` when named; none when decorative                    | Shadow `<span part="base">` (attribute on the shadow element) | `label` set and not empty        | 1.1.1                           |
| Name           | `label`                                                   | Same, `aria-label`                                            | `label`                          | One name in every load state    |
| Decorative     | No role, no name; nothing inside exposed                  | Same: no `role`; image `alt=""`; fallback `aria-hidden`       | `label` unset or empty           | WAI Images tutorial: decorative |
| Image          | `<img alt="">`                                            | Shadow, inside `base` (presentational child of `img`)         | `src`, `srcset`                  | —                               |
| Initials, icon | Text or SVG                                               | Shadow, `aria-hidden="true"`                                  | `initials`, `label`, `icon` slot | Not read separately             |
| Badge          | The author's `minnow-badge`, read after the avatar's name | Light DOM, `badge` slot, outside `base`                       | Slotted                          | Badge's own rules (1.4.1)       |

`role="img"` makes its children presentational, which is why the badge slot sits outside `base`:
inside it, a badge's text would be dropped. Measured (Chromium, CDP): "Kelsey Jackson" alone and
in a link; a button holding the avatar and slotted text ", online" reads "Kelsey Jackson , online";
a decorative avatar beside text in a button adds nothing. axe reports nothing for the avatar in any
engine (**measured**; the probe page's own landmark and title findings aside).

## Keyboard

None. Never a Tab stop; no keys handled. Inside a link or button, that control's keys apply.

| Key                        | Action                                                    | Provided natively?  | Test                                                    |
| -------------------------- | --------------------------------------------------------- | ------------------- | ------------------------------------------------------- |
| Tab                        | Passes over the avatar (named, decorative, image, badge)  | Yes (not focusable) | "is never a Tab stop, …"                                |
| Tab (in a link)            | The link is one stop, exactly as a link around an `<img>` | Yes                 | "a link around it is one Tab stop, …" (native baseline) |
| Enter, Space (in a button) | The button clicks; the avatar handles no keys             | Yes                 | "leaves a wrapping button its keys: …"                  |

## Focus rules

- Focusable element: none. No `delegatesFocus`; `focus()` does nothing (as an `<img>`).
- A wrapping link or button draws its own focus ring; the docs example puts `mn-rounded--full` on
  the link so the browser's ring follows the circle (resolved at Stage 8: there is no focus-ring
  utility to name).

## Flagged risks

| Source (CLAUDE.md section 5 row or "new") | Difficulty                                                                                                   | Mitigation                                                                                                                                                                                                                        | Status    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| All                                       | IDREFs can't cross shadow roots                                                                              | None used: `aria-label` on the shadow wrapper                                                                                                                                                                                     | By design |
| All (testing)                             | Names read automatically only in Chromium                                                                    | CDP names in a Stage 4 test; tests assert the DOM (`role`, `aria-label`, `alt=""`, `aria-hidden`); Firefox and WebKit in Stage 9                                                                                                  | Open      |
| All (slotted content)                     | `slotchange` comes after the first render                                                                    | Whether a badge is slotted (to hide the empty wrapper) is read from light-DOM children in `willUpdate`; `slotchange` only requests an update                                                                                      | Tested    |
| All (reflected properties)                | A non-null default reflected from the constructor rewrites the author's attribute                            | `shape` and `loading` use `useDefault: true`; `src`, `srcset`, `label`, `initials`, `referrerpolicy` start `undefined`                                                                                                            | Tested    |
| All (testing, shadow stylesheet media)    | WebKit keeps an old `prefers-reduced-motion` result once no instance is connected                            | The fade-in test keeps one avatar connected for the whole file                                                                                                                                                                    | Tested    |
| Forced colors (all components)            | `box-shadow` is unreliable; author colors leak in WebKit's emulation                                         | The fill's edge is a transparent 1px outline inset by its width (drawn in `CanvasText`, over a photo too); `box-shadow: none` set directly; tested in Chromium and Firefox, skipped where WebKit's emulation keeps author colours | Tested    |
| Button (sizes)                            | A 40px avatar inside an `xs` or `s` `minnow-button` makes it taller                                          | Measured: a 40px avatar makes `xs`–`l` buttons taller; with `--minnow-avatar-size: 1.5em` every size keeps its height (24/32/40/48/56px, under `line-height: 2`). Docs recommend `1.5em` inside buttons (Stage 8)                 | Tested    |
| Badge                                     | Badge's `corner` places on the block-start inline-end of the bounding box, off a circle's edge               | The `badge` slot's wrapper is positioned by the avatar on the shape's edge (decision I); the author's badge omits `corner`; centre measured at 45° for both shapes and in right-to-left                                           | Tested    |
| New                                       | A lazy image hidden with `display: none` never loads (**measured**, all three engines)                       | The image is stacked over the fallback at `opacity: 0` until `load`                                                                                                                                                               | Measured  |
| New                                       | `src` changed while the previous image is still loading: its late `load` / `error` would set the wrong state | Each load is tagged with the `src` it started for; events for an older `src` are ignored; a new `src` returns to the loading state                                                                                                | Tested    |
| New                                       | An image already complete before first render (memory cache)                                                 | `firstUpdated` checks `img.complete` and `naturalWidth` as well as listening                                                                                                                                                      | Tested    |
| New                                       | Initials from a name: scripts without spaces, combining marks, emoji, Turkish dotted i                       | Graphemes through `Intl.Segmenter`; upper case with `toLocaleUpperCase()` for the element's language; one grapheme when the name has one word; `initials` overrides (decision C)                                                  | Tested    |
| New                                       | Shadow `<img>` isn't in `document.images`, and the element shows nothing before definition or without script | Documented; the no-JS recipe reserves the size (`minnow-avatar:not(:defined)`) so nothing shifts; pages needing a real `<img>` use the utility classes                                                                            | Docs      |

## Semantics placement decision

- Branch: ARIA on a shadow element (CLAUDE.md 3.3's composite branch, used here for a different
  reason): `role="img"` and `aria-label` on the shadow `<span part="base">`; nothing on the host.
- Why not the native `<img alt>` as the named element: in the fallback states there is no image to
  carry the name, and naming both the image and the initials would read twice while the image fades
  in. One named wrapper with presentational children is stable across all states (**measured**).
- Why not a host role through `ElementInternals`: `img` on the host would make every child
  presentational, slotted badge included, so a presence dot's "Online" would be lost.
- Accessible name source: `label` only. No name of its own when decorative.
- Cross-tree relationships: none.

## API

### Properties and attributes

| Property         | Attribute        | Type                          | Default     | Reflects | Native equivalent    | Description                                                                                                                                    |
| ---------------- | ---------------- | ----------------------------- | ----------- | -------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`          | `label`          | `string \| undefined`         | `undefined` | no       | `alt`                | The avatar's name ("Kelsey Jackson"). Unset or empty: decorative, hidden from assistive technology (decision B)                                |
| `src`            | `src`            | `string \| undefined`         | `undefined` | yes      | `img.src`            | Image URL                                                                                                                                      |
| `srcset`         | `srcset`         | `string \| undefined`         | `undefined` | yes      | `img.srcset`         | Density candidates (`1x`, `2x`) for sharp images; no `sizes` (decision D)                                                                      |
| `loading`        | `loading`        | `'eager' \| 'lazy'`           | `'eager'`   | yes      | `img.loading`        | As native                                                                                                                                      |
| `referrerPolicy` | `referrerpolicy` | `ReferrerPolicy \| undefined` | `undefined` | yes      | `img.referrerPolicy` | As native                                                                                                                                      |
| `initials`       | `initials`       | `string \| undefined`         | `undefined` | no       | —                    | Fallback text, shown as given. Unset: derived from `label` (decision C). One or two characters recommended                                     |
| `shape`          | `shape`          | `'circle' \| 'square'`        | `'circle'`  | yes      | —                    | Circle or rounded square (teams, organizations). Unknown values read as `circle` and warn once, through `src/internal/variant.ts` (decision G) |

Derived, read-only: `status` getter, `'empty' | 'loading' | 'loaded' | 'error'` (the same as the
custom states below), for pages that read it after `updateComplete`.

### Methods

None beyond `HTMLElement`'s.

### Events

| Event   | Type    | Bubbles | Composed | Cancelable | Fired when                                                              |
| ------- | ------- | ------- | -------- | ---------- | ----------------------------------------------------------------------- |
| `load`  | `Event` | no      | no       | no         | The image for the current `src` loaded (as native `<img>`) (decision F) |
| `error` | `Event` | no      | no       | no         | The image for the current `src` failed; the fallback stays (decision F) |

No `minnow-` events. Documented with `@fires {Event} load` and `@fires {Event} error`.

### Slots

| Slot    | Expected content                                                                                         | Fallback             | Empty behavior                                 |
| ------- | -------------------------------------------------------------------------------------------------------- | -------------------- | ---------------------------------------------- |
| `icon`  | An `aria-hidden` icon shown in place of initials from `label` (amendment J1); `initials`, when set, wins | Built-in person icon | Built-in icon shown when there are no initials |
| `badge` | One `minnow-badge` (a dot or count), without `corner` (decision I)                                       | —                    | `[part='badge']` hidden, no space              |

No default slot (decision J): the avatar's primary content comes from attributes.

### Parts

| Part       | Element                          | Description                                            |
| ---------- | -------------------------------- | ------------------------------------------------------ |
| `base`     | `<span>` (`role="img"` if named) | The shape: size, fill, radius, clipping                |
| `image`    | `<img>`                          | The photo, `object-fit: cover`                         |
| `initials` | `<span aria-hidden="true">`      | The initials                                           |
| `icon`     | `<span aria-hidden="true">`      | Wraps the `icon` slot and the built-in icon            |
| `badge`    | `<span>`                         | Wraps the `badge` slot, positioned on the shape's edge |

### Custom states and host selectors

| Selector                  | When it matches                     | Use                                |
| ------------------------- | ----------------------------------- | ---------------------------------- |
| `:host([shape='square'])` | Set                                 | Radius                             |
| `:state(empty)`           | No `src`                            | Fallback shown                     |
| `:state(loading)`         | `src` set, not yet loaded or failed | Fallback shown; image at opacity 0 |
| `:state(loaded)`          | The current `src` loaded            | Image shown                        |
| `:state(error)`           | The current `src` failed            | Fallback shown; image removed      |

### Tokens

| Component token                       | Semantic fallback                                                                       | Used for                                 | Forced-colors value |
| ------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------- |
| `--minnow-avatar-size`                | `--minnow-size-avatar` (**new**, → `--minnow-scale-size-40`, 2.5rem)                    | Inline and block size                    | —                   |
| `--minnow-avatar-bg`                  | `--minnow-color-surface-hover`                                                          | Fallback fill                            | `Canvas`            |
| `--minnow-avatar-fg`                  | `--minnow-color-text`                                                                   | Initials and icon                        | `CanvasText`        |
| `--minnow-avatar-border-color`        | `transparent`                                                                           | Edge (drawn by forced colors)            | `CanvasText`        |
| `--minnow-avatar-border-width`        | `--minnow-border-width`                                                                 | Edge                                     | —                   |
| `--minnow-avatar-radius`              | `--minnow-radius-full`; `square`: `--minnow-radius-box`                                 | Corners                                  | —                   |
| `--minnow-avatar-font-size`           | `max(calc(var(--minnow-avatar-size) * 0.4), var(--minnow-type-caption-font-size))` (V2) | Initials (scales with the size)          | —                   |
| `--minnow-avatar-font-weight`         | `--minnow-type-label-md-font-weight`                                                    | Initials                                 | —                   |
| `--minnow-avatar-icon-size`           | `calc(var(--minnow-avatar-size) * 0.6)`                                                 | Built-in or slotted icon                 | —                   |
| `--minnow-avatar-motion-duration`     | `--minnow-motion-duration-short`                                                        | Image fade-in (zeroed by reduced motion) | —                   |
| `--minnow-avatar-badge-outline-color` | `--minnow-color-surface` (V1)                                                           | Outline around the slotted badge         | `Canvas`            |
| `--minnow-avatar-badge-outline-width` | 2 × `--minnow-border-width` (V1)                                                        | Outline around the slotted badge         | —                   |

Contrast: initials are `text` on `surface-hover`, 13.90:1 light, 12.02:1 dark (`tokens.css`
header). The `0.4` and `0.6` factors are geometry, as Badge's half-line radius, confirmed in Stage
2b (V3). New semantic token: `--minnow-size-avatar` (approved with the API).

### Form behavior

Not form-associated: an avatar has no value.

## Amendments from the visual spec (approved 2026-12-07)

`avatar.visual.md` open items 1–3, approved in chat ("Approve 1–3").

| #   | Amendment                                                                                                                                                                                                                                                                         | Why                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| V1  | The `badge` wrapper draws an outline in the page colour around the slotted badge (`--minnow-avatar-badge-outline-color` → `--minnow-color-surface`, `-width` → 2 × `--minnow-border-width`), with `outline` and a full radius, not a shadow, so forced colors keep it (`Canvas`). | A dot on a photo of a similar colour disappears without it (Figma row 03); Badge's `corner` does the same (Badge V2) |
| V2  | `--minnow-avatar-font-size` falls back to `max(0.4 × size, --minnow-type-caption-font-size)`: initials are never below 12px.                                                                                                                                                      | 0.4 × 24px is 9.6px                                                                                                  |
| V3  | Geometry confirmed as drawn: initials 0.4 × size, icon 0.6 × size, the badge centred on the shape's edge at 45° (85.4% of the box on a circle; the corner arc's 45° point on a square). No API change.                                                                            | Figma rows 01 and 03                                                                                                 |

## Amendment J1 (approved 2026-12-08)

Approved in chat, 2026-12-08: "Yes, amend J", after Stage 8 found that a named avatar could never
show its `icon` (a `label` always gives initials, which won).

| #   | Amendment                                                                                                                                                                                                                                                                                                                                                            | Why                                                                                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| J1  | Fallback order: `initials` as given, else a slotted `icon`, else initials derived from `label`, else the built-in icon. Whether an icon is slotted is read from the light DOM in `willUpdate`, kept current by a `MutationObserver` on the children and their `slot` attributes (the icon slot isn't rendered while initials show, so `slotchange` can't report it). | A bot, service, or company account named by `label` ("Build bot") can show its own icon; given `initials` remain the author's explicit choice |

## Load states and fallback (decisions C, E; amendment J1)

| State     | Shown                                                      | Read (when named) |
| --------- | ---------------------------------------------------------- | ----------------- |
| `empty`   | The fallback (below)                                       | `label`           |
| `loading` | The same, with the image stacked above at opacity 0        | `label`           |
| `loaded`  | The image, faded in over `--minnow-avatar-motion-duration` | `label`           |
| `error`   | The fallback; the `<img>` removed                          | `label`           |

The fallback, in order (amendment J1): `initials` as given; a slotted `icon`; initials derived
from `label`; the built-in person icon.

Initials when `initials` is unset: from `label`, split into words on white space; the first
grapheme of the first word plus the first grapheme of the last word, or one grapheme for a single
word; upper-cased for the element's language. No `label` and no `initials`: the icon.

## Lifecycle and reactivity

- Shadow root: open; no `delegatesFocus` (nothing to focus).
- Constructor: `attachInternals()` (custom states) only.
- `src` / `srcset` changes: back to `loading` (or `empty`), in `willUpdate`; the image's `load` and
  `error` listeners compare against the `src` they started for (Flagged risks).
- `firstUpdated`: an already complete image sets `loaded` or `error` at once.
- `label` / `initials` / language changes: initials recomputed in `willUpdate`.
- `disconnectedCallback`: nothing to release (listeners are on the shadow `<img>`).

## Theming, right-to-left, and motion

- Theming surface: the tokens and five parts above.
- Variants: none. `shape` is its own axis (CLAUDE.md section 6: one attribute per axis); no `size`
  attribute (size is a token).
- Right-to-left: the badge wrapper uses logical insets (block-end, inline-end), so it mirrors with
  no script. Initials aren't mirrored.
- Reduced motion: the fade-in reads `--minnow-motion-duration-short`, which reduced motion zeroes.
- Forced colors: above.

## Browser support and progressive enhancement

- Platform features: custom states, `Intl.Segmenter`, `object-fit`, logical insets. All in the
  supported engines (**verify** `Intl.Segmenter` against Baseline at Stage 3).
- Before definition and without script: nothing shows. The docs' recipe reserves the space
  (`minnow-avatar:not(:defined) { display: inline-block; inline-size: var(--minnow-avatar-size, 2.5rem); aspect-ratio: 1 }`).

## Considered and left out

| Feature                                  | Why not                                                                                                                                 |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Fill color picked from the name          | Each color in the set needs 4.5:1 initials in both themes; tones mean status, not identity. A page sets `--minnow-avatar-bg` per person |
| `size` attribute                         | No `size` without a CLAUDE.md exception (section 6); `--minnow-avatar-size` covers it                                                   |
| `sizes`, `crossorigin`, `decoding`       | Avatars are a fixed size (density `srcset` is enough); canvas use is rare; add later as minor changes if asked                          |
| A slotted author `<img>` or `<picture>`  | Two ways to give the image doubles the load-state logic; `src` / `srcset` cover avatars. Revisit if art direction is asked for          |
| Built-in presence (`status="online"`)    | Badge already does dots with text alternatives and tones; the `badge` slot places it                                                    |
| Interactive avatar (`href`, `clickable`) | Native link and button semantics belong to `<a>` / `<button>` / `minnow-button`                                                         |
| Avatar group                             | Decision K                                                                                                                              |

## Decisions (approved 2026-12-07)

Each was approved as recommended; the alternatives are kept for the record.

1. **Decision A: component, not utility class.** Recommendation: a component, for the load-failure
   fallback, one stable name, and derived initials. Alternative: utility classes for the image and
   an initials span, with no fallback on error.
2. **Decision B: naming.** Recommendation: `role="img"` + `aria-label` from `label` on the shadow
   `base`; no `label` means decorative. Alternative: name the inner `<img alt>` and the initials
   separately by state, or a host role through `ElementInternals` (loses the slotted badge's text).
3. **Decision C: initials.** Recommendation: `initials` attribute, else derived from `label` as
   above. Alternative: `initials` only, no derivation (no wrong guesses for names that don't follow
   first/last order).
4. **Decision D: image attributes.** Recommendation: `src`, `srcset`, `loading` (native default
   `eager`), `referrerpolicy`, all reflecting as native. Alternative: `src` only.
5. **Decision E: loading display.** Recommendation: fallback shown while loading, image fades in on
   `load`, fallback again on `error`. Alternative: an empty fill while loading (no initials flash
   before a fast image).
6. **Decision F: `load` / `error` events.** Recommendation: re-dispatch native-shaped,
   non-bubbling `load` and `error` on the host, recorded as an exception to "user action only" in
   CLAUDE.md section 6. Alternative: no events; pages read `status` or the custom states.
7. **Decision G: `shape`.** Recommendation: `shape="circle" | "square"`, default `circle`.
   Alternative: a `square` boolean (simpler, but a third shape later would be a second attribute).
8. **Decision H: size.** Recommendation: `--minnow-avatar-size` falling back to a new
   `--minnow-size-avatar` (2.5rem, the control height), initials and icon scaling with it.
   Alternative: size in `em` so the avatar follows the surrounding text.
9. **Decision I: badge placement.** Recommendation: a `badge` slot whose wrapper the avatar places
   on the shape's block-end inline-end edge (on the circle, not the bounding box's corner), with
   the author's badge written without `corner`. Alternative: no slot; the page uses Badge's
   `corner` on a positioned avatar (lands off the circle).
10. **Decision J: slots.** Recommendation: `icon` and `badge`, no default slot. Alternative: the
    default slot for the icon.
11. **Decision K: avatar group.** Recommendation: leave it out now; a docs recipe for overlapping
    avatars and a "+3" avatar (`initials="+3" label="3 more people"`), with an `mn-avatar-group`
    utility as a follow-up if pages need it. Alternative: a `minnow-avatar-group` element (a layout
    primitive, a CLAUDE.md section 1 non-goal).

## Spec readiness: 8/10

The model and naming are measured in Chromium and the lazy-loading constraint in all three engines;
Firefox and WebKit names, broken-image rendering per engine, and the `0.4` / `0.6` geometry remain
to verify, none of which changes the API.

## Build results (Stages 3–5, 2026-12-07 to 2026-12-08)

- **Files:** `avatar.ts`, `avatar.styles.ts`, `avatar.test.ts` (51 tests after Stage 6, passing in
  Chromium, Firefox, and WebKit); `minnow/avatar` export;
  `--minnow-size-avatar` token.
- **Names (Chromium, CDP, measured** against the built element; script: the session scratchpad,
  `avatar-cdp.mjs`**):** alone, image "Kelsey Jackson"; in a link, link "Account: Kelsey Jackson";
  in a button with a presence badge, button "Kelsey Jackson Online" (image, then the badge's text);
  with a capped count, button "Kelsey Jackson 125 unread"; loaded and broken images keep their
  name (image "Ana Loaded", image "Bo Broken"); decorative avatars expose nothing, alone or in a
  button beside text (button " Kelsey Jackson").
- **axe:** no violations for named, decorative, loaded, broken, in a link, and in a button with a
  badge, in all three engines.
- **Load tracking:** each image is rendered with `keyed()` and tagged with its `src` and `srcset`;
  events from an older image are ignored (tested by firing an old image's `error` after a new
  `src`). An image from the memory cache still fires `load` (tested), as load events are always
  queued, so `firstUpdated` needs no `complete` check (the Flagged risks row is closed by the test).
- **Initials:** `deriveInitials()` tested with multi-word, single-word, Chinese, Turkish (İ),
  combining marks, and an emoji sequence; the element's `lang` is used.
- **Keyboard and focus (Stage 5):** never a Tab stop; `focus()` leaves focus where it was; a link
  around it has the same Tab order as a link around a native `<img>` in each engine (WebKit
  skips both, Safari's default); a wrapping button still clicks on Enter and Space.
- **Not automated:** Firefox and WebKit names, and screen reader output (Stage 9).
- **Note:** a slotted `icon` without `aria-hidden` in a decorative avatar could be read (Badge's
  Stage 4 finding: `aria-hidden` on a shadow wrapper doesn't hide slotted content in Chromium). The
  JSDoc and docs tell authors to mark slotted icons `aria-hidden="true"`; a named avatar's
  `role="img"` makes them presentational anyway.

## Build results (Stage 6, styling, 2026-12-08)

- **Styles** follow `avatar.visual.md`, every value from a component token with a semantic
  fallback; no raw values (`transparent` is the edge's default colour, as Badge's border).
- **Sizes (tested, `tokens.css` loaded):** 40px from `--minnow-size-avatar`; the host doesn't
  shrink in a narrow flex row; initials 12px at 24px and 32px, 16px at 40px, 22.4px at 56px
  (amendment V2), weight 500; icon 0.6 × size; circle `--minnow-radius-full`, square 6px.
- **Colour and contrast (tested, light and dark):** fill `--minnow-color-surface-hover`, initials
  `--minnow-color-text`, computed in the page and checked at 4.5:1 or more; component tokens win.
- **Badge (tested):** wrapper centre at 34,34 on a 40px circle, 38,38 on a square, 6,34 in
  right-to-left (amendment V3; compared to the whole pixel, as layout rounds to 1/64px); 2px
  outline in `--minnow-color-surface` (amendment V1).
- **Motion (tested):** the image fades in over `--minnow-motion-duration-short` (120ms); 0s under
  reduced motion, with one avatar kept connected for the block (CLAUDE.md section 5).
- **Forced colors (tested in Chromium and Firefox):** `Canvas` fill, `CanvasText` initials and
  edge, `Canvas` badge outline, no `box-shadow`; skipped where WebKit's emulation keeps author
  colours (CLAUDE.md section 5).
- **axe, styled:** light and dark, every state, both shapes, both badges, in a link: no violations
  in all three engines.
- **Seen in the browser (Chromium):** sizes, shapes, fallback icon, loaded and broken images,
  presence dots and a capped count, light, dark, and right-to-left, as drawn in Figma rows 00–04.
- **Differences from the visual spec:** the edge is an inset `outline`, not a `border`, so it adds
  no size and, in forced colors, also rings a photo (recorded in `avatar.visual.md`).
- **Found, outside Avatar:** in right-to-left, Badge's "99+" is drawn "+99" (the bidi algorithm
  places the neutral "+"); Badge's own text, left for a Badge fix (an isolate, as Textarea's
  count).
- **Still to check by hand (Stage 9):** a real Windows Contrast theme; 200% zoom and reflow at
  320px on the docs page (Stage 8).

## Build results (Stage 7, tests, 2026-12-08)

`avatar.test.ts`: 61 tests, passing in Chromium, Firefox, and WebKit (three runs, no flakes).
Added in Stage 7: reflection of `src`, `srcset`, `loading`, `referrerpolicy`, and `shape` (and
none for `label` and `initials`); author attributes kept as written and defaults restored on
removal; unknown `shape` and `loading` values read as the default, keep the attribute, and warn
once per page; blank `initials` falls back to the label; a label change updates the name and
initials, and clearing it makes the avatar decorative; every part in each state; a move keeps the
state, and a `src` set while disconnected loads on reconnect; every component token applies; the
button-size risk (above); axe in right-to-left with a slotted icon.

**Coverage map**

| Spec row                                                | Test(s)                                                                                                            |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Role `img` when named                                   | "named: role img and aria-label on the shadow base; nothing on the host"                                           |
| Name (`label`), trimmed, stable in every load state     | "the name is trimmed"; "the name stays the same through loading, loaded, error, and a new src"; "changing label …" |
| Decorative                                              | "decorative with …" (×3); "changing label …"                                                                       |
| Image `alt=""`                                          | "the image is presentational (alt="") and named only through base"                                                 |
| Initials, icon (`aria-hidden`)                          | "initials: derived from label, or as given"; "the icon when there are no initials, …"; `deriveInitials` cases      |
| Badge outside `base`                                    | "the badge slot sits outside base, …"; "the badge wrapper is hidden with no badge, …"                              |
| Keyboard: Tab passes over                               | "is never a Tab stop, named or decorative, with an image or a badge"                                               |
| Keyboard: Tab in a link                                 | "a link around it is one Tab stop, exactly as a link around a native <img>"                                        |
| Keyboard: Enter, Space in a button                      | "leaves a wrapping button its keys: Enter and Space still click it"                                                |
| Focus: none                                             | "focus() does nothing, as on a native <img>"                                                                       |
| Properties and attributes (all seven)                   | defaults smoke test; the four "properties, attributes, and lifecycle" reflection and value tests                   |
| `status` and `:state(empty / loading / loaded / error)` | load-state tests                                                                                                   |
| Events `load`, `error` (not bubbling, not composed)     | "loading, then loaded, …"; "error: …"; "a cached image still reports load"; stale events ignored                   |
| Slots `icon`, `badge`                                   | icon slot test; badge wrapper tests; axe with a slotted icon                                                       |
| Parts (five)                                            | "every documented part, in each state"                                                                             |
| Tokens (twelve)                                         | Stage 6 size, colour, motion, and forced-colors tests; "every component token applies"                             |
| axe, every state and shape                              | Stage 4 axe; styled axe in light, dark, and right-to-left                                                          |

Not automated (Stage 9): Firefox and WebKit accessibility trees, screen reader output, a real
Windows Contrast theme.

## Build results (Stage 8, docs, 2026-12-08)

- **`avatar.docs.md`:** usage; Avatar or a native `<img>` with the frame utilities; examples for
  initials, photos, a failed photo and the person icon, decorative next to a name, shapes, sizes,
  presence and counts, a link and a button (`--minnow-avatar-size: 1.5em`, from Stage 7), a custom
  icon, the load events and `status`, a group of people (decision K's recipe: a list, an overlap,
  a ring from the edge tokens, "+3"), languages and right-to-left, and theming; keyboard, API,
  accessibility notes, known limits (including the no-JS recipe), do and don't. Pictures are
  inline SVG data URLs, so every example runs without image files; names are fictional.
- **JSDoc:** complete; `loading`'s unknown-value warning and `status`'s link to the custom states
  added. Manifest regenerated.
- **Docs site:** Avatar moved from the planned list to the Content group (after Badge), with its
  keyboard and semantics rows; `npm run docs:build` succeeds and generates `/components/avatar/`
  with the API section from the manifest.
- **Seen in the browser (Chromium, built site):** every example in dark and light; all 33 avatars
  defined, photos loaded and the two broken ones in `error`; the load example moves from loaded
  to error; at 320px the examples reflow (the page is 359px wide because of the site header, the
  same on Badge's page: not Avatar's).
- **Found:** a named avatar couldn't show a custom `icon`: `label` always gave initials, which won
  (decision J). Resolved by amendment J1 (approved 2026-12-08): a slotted icon now comes before
  initials derived from `label`. Two tests added (63 in all, passing in Chromium, Firefox, and
  WebKit): a named avatar with an icon shows it and keeps its name, given `initials` still win;
  an icon added, unslotted, re-slotted, and removed later switches between icon and initials. The
  docs example is a named "Build bot" again.

## Screen reader results

<!-- Stage 9, CLAUDE.md 3.7. Steps and expected results written 2026-12-08 by the build agent,
which cannot run screen readers. Every "Actual" and "Result" cell is for the human tester. -->

### Test page

1. `npm install && npm run build`.
2. `avatar-example.html` in the repository root was generated on 2026-12-08 from every example in
   `avatar.docs.md`, in order (after amendment J1). Each example has an `<h2>` label under the
   page's `<h1>`; "Start here" and "End here" fields give Tab fixed ends; a theme menu switches
   light and dark. If the docs examples change, regenerate it the same way. The build agent
   couldn't serve this page (it isn't allowed to start a local server), so open it once and check
   that the photos show and the two load buttons work; the same examples were checked on the docs
   site.
3. `python3 -m http.server 8000` from the repository root; open
   `http://localhost:8000/avatar-example.html`. On iOS, open the same address from a Mac on the
   same network (`http://<the Mac's address>:8000/avatar-example.html`).
4. Reload the page before each pairing.

### How to read "Must convey"

An avatar is an image with one name. A row passes when every item in "Must convey" is announced
and nothing extra or wrong is. Extra or wrong includes:

- the initials read as letters ("A S") or the icon read, alongside or instead of the name
- a photo's file name or URL, or "unlabelled image", read for any avatar
- a decorative avatar (no `label`) read at all, as "image", "graphic", or anything else
- the name read twice for one avatar
- a badge's shown text ("99+") read instead of its `label` ("125 unread")
- a Tab stop on an avatar

"Image" may be "graphic" or "img", depending on the screen reader.

### Scenarios (same for every pairing)

| #   | Element (example)                         | Must convey                                                                                                                                                                           |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | Initials                                  | "Ana Silva, image", "Bo Li, image", "Kim, image", "María José García, image". No letters read                                                                                         |
| S2  | Photos                                    | "Ana Silva, image", "Bo Li, image". No file name, no "data:" URL                                                                                                                      |
| S3  | When the photo fails                      | "Ana Silva, image" for the first; the second (no `label`) is not read at all                                                                                                          |
| S4  | Decorative, next to a name                | "Ana Silva" once, as text. The avatar isn't read                                                                                                                                      |
| S5  | Shapes                                    | "Design team, image", "Acme Corporation, image"                                                                                                                                       |
| S6  | Presence and counts                       | "Ana Silva, image" then "Online"; "Design team, image" then "Away"; "Bo Li, image" then "125 unread" (not "99+")                                                                      |
| S7  | In a link or a button: the link           | "Profile: Ana Silva, link" (the image may be reported inside the link: record the order). Its focus ring is visible                                                                   |
| S8  | In a link or a button: the "Bo Li" button | "Bo Li, button". The avatar adds nothing                                                                                                                                              |
| S9  | In a link or a button: the icon button    | "Account: Ana Silva, button"                                                                                                                                                          |
| S10 | Your own icon                             | "Build bot, image". The robot icon isn't read (amendment J1)                                                                                                                          |
| S11 | Following the load                        | "Status: loaded" announced after "Load the photo", then the avatar still reads "Bo Li, image"; "Status: error" after "Load a broken photo", and the avatar still reads "Bo Li, image" |
| S12 | A group of people                         | "Editors, list, 4 items"; then "Ana Silva, image", "Bo Li, image", "Kim Park, image", "3 more people, image" (not "plus 3")                                                           |
| S13 | Languages and right-to-left               | "ilkay ışık" (in a Turkish voice if installed), "李小龙", "ليلى حسن" then "متصلة"; record the language each was read in                                                               |
| S14 | Whole page (Tab, or touch on iOS)         | Tab stops after "Start here": the link, the "Bo Li" button, the icon button, "Load the photo", "Load a broken photo", End here. No stop on an avatar. iOS: see the step               |

### NVDA + Firefox (Windows)

Steps: start NVDA; open the test page in Firefox. Browse mode unless a step says otherwise.

| #   | Steps                                                                                                                                                                     | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------ |
| S1  | `Ctrl+Home`; `H` to "Example: initials"; `Down Arrow` through it                                                                                                          |                     |        |
| S2  | `Down Arrow` through "Example: photos"                                                                                                                                    |                     |        |
| S3  | `Down Arrow` through "Example: when the photo fails"                                                                                                                      |                     |        |
| S4  | `Down Arrow` through "Example: decorative next to a name"                                                                                                                 |                     |        |
| S5  | `Down Arrow` through "Example: shapes"                                                                                                                                    |                     |        |
| S6  | `Down Arrow` through "Example: presence and counts"                                                                                                                       |                     |        |
| S7  | Click "Start here"; `Tab` to the first stop                                                                                                                               |                     |        |
| S8  | `Tab`                                                                                                                                                                     |                     |        |
| S9  | `Tab`                                                                                                                                                                     |                     |        |
| S10 | `NVDA+Space` to browse mode; `H` to "Example: your own icon"; `Down Arrow`                                                                                                |                     |        |
| S11 | `Tab` to "Load the photo"; `Enter`; wait; `Shift+Tab` back to the avatar in browse mode (`Up Arrow`); then `Tab` to "Load a broken photo"; `Enter`; read the avatar again |                     |        |
| S12 | `H` to "Example: a group of people"; `L` to the list; `Down Arrow` through it                                                                                             |                     |        |
| S13 | `Down Arrow` through "Example: languages and right-to-left"                                                                                                               |                     |        |
| S14 | Click "Start here"; `Tab` until "End here", noting every stop                                                                                                             |                     |        |

Versions tested: NVDA \_\_\_, Firefox \_\_\_, Windows \_\_\_

### VoiceOver + Safari (macOS)

Steps: turn on VoiceOver (`Cmd+F5`); open the test page in Safari. In Safari settings, Advanced,
turn on "Press Tab to highlight each item on a webpage", or Tab skips the link and buttons
(Safari's default; CLAUDE.md section 5).

| #   | Steps                                                                                                                    | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | `VO+Cmd+H` to "Example: initials"; `VO+Right Arrow` through it                                                           |                     |        |
| S2  | `VO+Right Arrow` through "Example: photos"                                                                               |                     |        |
| S3  | `VO+Right Arrow` through "Example: when the photo fails"                                                                 |                     |        |
| S4  | `VO+Right Arrow` through "Example: decorative next to a name"                                                            |                     |        |
| S5  | `VO+Right Arrow` through "Example: shapes"                                                                               |                     |        |
| S6  | `VO+Right Arrow` through "Example: presence and counts"                                                                  |                     |        |
| S7  | Click "Start here"; `Tab` to the first stop                                                                              |                     |        |
| S8  | `Tab`                                                                                                                    |                     |        |
| S9  | `Tab`                                                                                                                    |                     |        |
| S10 | `VO+Cmd+H` to "Example: your own icon"; `VO+Right Arrow`                                                                 |                     |        |
| S11 | `Tab` to "Load the photo"; `VO+Space`; wait; `VO+Left Arrow` back to the avatar; then "Load a broken photo" the same way |                     |        |
| S12 | `VO+Cmd+H` to "Example: a group of people"; `VO+Right Arrow` into the list and through it                                |                     |        |
| S13 | `VO+Right Arrow` through "Example: languages and right-to-left"                                                          |                     |        |
| S14 | Click "Start here"; `Tab` until "End here", noting every stop                                                            |                     |        |

Versions tested: macOS \_\_\_, Safari \_\_\_

### VoiceOver + Safari (iOS)

Steps: Settings, Accessibility, VoiceOver on; open the test page in Safari.

| #   | Steps                                                                                                              | Actual announcement | Result |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------------------- | ------ |
| S1  | Rotor to Headings; swipe to "Example: initials"; swipe right through it                                            |                     |        |
| S2  | Swipe right through "Example: photos"                                                                              |                     |        |
| S3  | Swipe right through "Example: when the photo fails"                                                                |                     |        |
| S4  | Swipe right through "Example: decorative next to a name"                                                           |                     |        |
| S5  | Swipe right through "Example: shapes"                                                                              |                     |        |
| S6  | Swipe right through "Example: presence and counts"                                                                 |                     |        |
| S7  | Swipe right to the link in "Example: in a link or a button"                                                        |                     |        |
| S8  | Swipe right                                                                                                        |                     |        |
| S9  | Swipe right                                                                                                        |                     |        |
| S10 | Rotor to Headings; "Example: your own icon"; swipe right                                                           |                     |        |
| S11 | Swipe to "Load the photo"; double-tap; wait; swipe left to the avatar; then "Load a broken photo" the same way     |                     |        |
| S12 | Rotor to Headings; "Example: a group of people"; swipe right through the list                                      |                     |        |
| S13 | Swipe right through "Example: languages and right-to-left"                                                         |                     |        |
| S14 | Explore by touch over each avatar in "Example: sizes": each named avatar is one element; the 24px one is reachable |                     |        |

Versions tested: iOS \_\_\_, device \_\_\_

## Cross-browser results

<!-- Stage 9 manual pass. Pass / fail / defect link, with notes. Same test page as above. -->

| Check                  | How to check                                                                                                                                                                                                                                                           | Chrome | Edge | Firefox | Safari (macOS) | Safari (iOS) |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---- | ------- | -------------- | ------------ |
| Rendering              | Circles and rounded squares; initials centred and bold; the person icon centred; photos cropped to fill; light and dark themes (theme menu)                                                                                                                            |        |      |         |                |              |
| Load and fallback      | Photos fade in over the initials; the two broken photos show initials and the person icon, never a broken-image glyph or alt text; "Load a broken photo" goes back to "BL"                                                                                             |        |      |         |                |              |
| Badges                 | Each dot and count sits on the shape's edge at the lower inline-end, outlined in the page colour; in the Arabic example the dot is at the lower left                                                                                                                   |        |      |         |                |              |
| Link and buttons       | The link's focus ring follows the circle; the two buttons are the same height as a button without an avatar                                                                                                                                                            |        |      |         |                |              |
| Accessibility tree     | Firefox: Accessibility inspector; Safari: Web Inspector, Node, Accessibility. A named avatar is one image ("img") named by its label, with nothing exposed inside; a decorative one exposes nothing. Chrome and Edge: record "n/a" (checked automatically in Chromium) |        |      |         |                |              |
| Forced colors          | Windows: Settings, Accessibility, Contrast themes, pick one. Avatars have a visible edge; initials and icons in the text colour; photos keep their colours; badges keep their outline. Others: record "n/a"                                                            |        |      |         |                |              |
| RTL                    | The Arabic avatar's badge is on the left                                                                                                                                                                                                                               |        |      |         |                |              |
| 200% zoom / reflow     | Zoom to 200%, and separately narrow the window to 320 CSS px: avatars keep their shape, rows of avatars wrap, nothing is clipped, and the examples don't scroll sideways (the docs site's header is a known, separate overflow)                                        |        |      |         |                |              |
| Reduced motion         | Turn on the OS "reduce motion" setting, then reload: photos appear without fading. Safari: also open the page with the setting off, close every tab with an avatar, turn it on, and open the page again: still no fade (CLAUDE.md section 5, shadow stylesheet media)  |        |      |         |                |              |
| Before the script runs | Throttle the network (or block `dist/index.js` in the inspector) and reload: avatars show nothing until defined (Known limits); record whether the page shifts when they appear                                                                                        |        |      |         |                |              |

Defects and workarounds: <list, or "none">
