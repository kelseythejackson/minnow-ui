# `minnow-icon` specification

**Status:** Stage 2 approved 2026-12-08; Stage 2b approved 2026-12-08 (`icon.visual.md`, Figma "Icon – spec mockup"; amendments V1–V4); Stage 3 done 2026-12-08 (scaffold, built-in set in `src/internal/icons.ts`, tokens); Stage 4 done 2026-12-08 (host role, sources, sanitizer; decision B amended, amendment S1); Stage 5 done 2026-12-08 (nothing to build: no focus, no keys; covered by the Stage 4 focus test); Stage 6 done 2026-12-08 (`icon.visual.md`, Build results); Stage 7 done 2026-12-08 (Build results below); Stage 8 done 2026-12-08 (`icon.docs.md`, docs site page); Stage 9 (cross-browser and screen readers, by hand) next
**Approval:** Kelsey Jackson, 2026-12-08, in chat: "Approve A–K" (decisions A–K, each the
recommended option), then "Approve 1–4" (`icon.visual.md` open items 1–4, recorded as
amendments V1–V4), then "Switch to host role" (decision B amended in Stage 4, amendment S1).
**Requested:** 2026-12-08 (`/component-spec-audit icon`). Backlog row 43 (CLAUDE.md section 9):
"One icon set, decorative or named; the drawn icons elsewhere can adopt it". `docs/backlog.md`:
depends on nothing; foundation "Icons: decorative versus named, one drawing set", needed (soft) by
Link, Treeview, Treegrid, and Carousel.

## Assumptions

- WCAG 2.2 AA; last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS); Lit 3.3 with
  shadow DOM (CLAUDE.md section 2).
- An icon **shows** a small picture. It is never a control: an icon that does something is inside
  a `minnow-button` (or a link), which is the control and owns the name.
- Items marked **measured** were run on 2026-12-08 with Playwright 1.65.0 in Chromium, Firefox,
  and WebKit, with axe-core 4.14.0 (script: the session scratchpad, `icon-probe.mjs`, using stand-in
  elements that render the two candidate structures). Not Minnow icon code.
- Read: CLAUDE.md, `docs/backlog.md`, `docs/templates/component.spec.md`, `docs/guides/theming.md`
  sections 6–7, `src/tokens/tokens.css`, `src/internal/tone-icons.ts`, `src/internal/field.ts`,
  `avatar.spec.md` (decisions B and F), `badge.spec.md`, and every `<svg>` drawn in
  `src/components/*/*.ts` (inventory below).
- Not read: the Figma file (Stage 2b comes after approval).

## Summary

|                 |                                                                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Element         | `minnow-icon`                                                                                                                                                                                                                                                      |
| Class           | `MinnowIcon`                                                                                                                                                                                                                                                       |
| APG pattern     | None. Naming follows the [`img` role](https://www.w3.org/TR/wai-aria-1.2/#img) and [WCAG 1.1.1 Non-text Content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html); 1.4.11 (non-text contrast) and 1.4.1 (color alone) govern how icons are drawn |
| Native element  | Inline `<svg>` (or `<img src="….svg">`). The gap it fills: one drawing set shared with the components, decorative by default with one way to name, `currentColor` and forced colors for icons from files, right-to-left mirroring, and safe loading of SVG files   |
| Form-associated | No                                                                                                                                                                                                                                                                 |
| Open contract   | No                                                                                                                                                                                                                                                                 |

**Purpose.** Show an icon from Minnow's own set, a registered icon library, an SVG file, or the
author's inline `<svg>`, sized from the surrounding text and drawn in its color, hidden from
assistive technology unless it is given a name.

**Use cases**

- A decorative icon next to text: `<minnow-button><minnow-icon slot="start" name="download"></minnow-icon> Download</minnow-button>`.
- A meaningful icon with no text beside it: `<minnow-icon name="warning" label="Warning"></minnow-icon> Disk almost full`.
- An app's own icon set (a folder of SVG files) used by name after `registerIconLibrary()`.
- The same chevrons, checks, and × that Minnow's components draw, for pages that build their own
  controls.

**Non-goals**

- Icon fonts and ligatures. They read as letters when the font fails, and assistive technology may
  read the ligature text.
- Animated icons (spin, beat, shake). A loading indicator is Progress (`shape="ring"`); attention
  motion is Badge's `attention`.
- Being a button. Clickable icons are `minnow-button` with `label` and a decorative icon.
- Shipping a large general-purpose icon set. The built-in set is the icons Minnow's components
  need (decision E); apps bring their own through a library.

## Stage 1 decision: component, not a docs guide (decision A)

CLAUDE.md section 1 drops components that re-implement a native element that works. Inline `<svg>`
works, so the gap must be named:

1. **One drawing set.** The components draw about 25 icons today, copied by hand (inventory
   below), with stroke widths of 1.5, 1.75, and 2. Pages that build their own controls can't reach
   them at all.
2. **Naming done one way.** Decorative unless `label` is set; `label` names it as an image. With
   raw SVG, authors must remember `aria-hidden="true"` and `focusable="false"`, or `role="img"`
   plus a name, on every icon.
3. **Icons from files that follow the text color.** `<img src="icon.svg">` can't use
   `currentColor`, and a CSS mask painted with `background-color: currentColor` turns Canvas (white)
   in Chromium's forced colors, so the icon disappears (**measured**, below). Inlining the file's
   SVG fixes both, but inlining a fetched file safely needs sanitizing (decision D).
4. **Mirroring.** Directional icons flip in right-to-left (decision G).

So Icon is a component. The docs page still shows the plain inline-SVG recipe for pages that need
one icon and no library.

### Inventory: icons drawn in components today (from code, 2026-12-08)

| Shape                          | Drawn in                                                        | Stroke     |
| ------------------------------ | --------------------------------------------------------------- | ---------- |
| Chevron down                   | Select, Combobox, Menu Button                                   | 1.5        |
| Chevron end                    | Treeview, Treegrid, menu item (submenu)                         | 1.5        |
| Chevrons start / end           | Carousel                                                        | 1.75       |
| Disclosure triangle            | Disclosure (filled, three paths for closed LTR / RTL / open)    | fill       |
| Check                          | Checkbox (2), menu item (2), Listbox (1.5), Copy Button (1.5)   | 1.5 / 2    |
| ×                              | Input clear, Tag, File Upload (1.5); Dialog, Toast (1.75)       | 1.5 / 1.75 |
| Plus, minus                    | Spinbutton                                                      | 1.5        |
| Sort up / down / both          | Table                                                           | 1.5        |
| Info, success, warning, danger | Alert, Toast, Tag (`tone-icons.ts`); field error (`field.ts`)   | 1.5        |
| New tab, external, download    | Link (built with `document.createElementNS` into the light DOM) | 1.5        |
| Copy                           | Copy Button                                                     | 1.5        |
| Eye, eye off                   | Input (password)                                                | 1.5        |
| Person                         | Avatar                                                          | 1.5        |
| Upload                         | File Upload (24×24 viewBox)                                     | 1.75       |
| Busy dots                      | Treeview, Treegrid                                              | fill       |
| Grip (arrows apart)            | Comparison (24×24 viewBox)                                      | 2          |
| Radio dot                      | menu item                                                       | fill       |

House style, where most agree: 16×16 viewBox, stroke 1.5, round caps and joins, no fill,
`currentColor`, `focusable="false"`.

## APG pattern link

- Pattern: none (APG patterns index has no icon or image pattern).
- What applies instead: the ARIA `img` role (a named image whose children are presentational);
  WCAG 1.1.1 (a meaningful icon has a text alternative; a decorative one is hidden), 1.4.1 (an icon
  can be the non-color cue, as the tone icons are), 1.4.11 (a meaningful icon's parts at 3:1), and
  accessible name computation (a named icon inside a button or link becomes part of its name).
- Native element: inline `<svg>`. With no role, engines expose it inconsistently (Chromium exposed
  an unlabeled inline `<svg>` as an image with an empty name, **measured**); `aria-hidden="true"`
  hides it everywhere. `<img src="….svg" alt="…">` names it but can't take `currentColor`.
- Where browsers diverge:
  - Forced colors (**measured**, emulated): inline SVG with `fill: currentColor` follows the forced
    text color (CanvasText) in Chromium and Firefox. A CSS mask painted with
    `background-color: currentColor` computed to Canvas (white) in Chromium, so the icon vanished;
    Firefox kept CanvasText. WebKit under Playwright applied no forced colors to either (CLAUDE.md
    section 5, "Forced colors" row): Stage 9 checks a real Windows Contrast theme.
  - `:dir(rtl)` on a host matched in all three engines (**measured**). This settles the **verify**
    in `docs/guides/theming.md` section 7.

## Deviations

No APG pattern to deviate from. What the component deliberately doesn't do:

| Not done                                        | Reason                                                                                     | Source / evidence |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------- |
| Not focusable, no keys, no events from the user | An icon is a picture; the control around it takes focus and keys                           | CLAUDE.md 3.4     |
| No live region                                  | A changed icon isn't announced; a status change is announced by the page or by Alert       | WCAG 4.1.3 intent |
| No motion                                       | Spinning or pulsing icons are Progress's and Badge's jobs, with their reduced-motion rules | Non-goals         |

## Roles, states, and properties

| Item              | Value(s)                | Set on                                                                                 | Driven by        | Requirement                                                   |
| ----------------- | ----------------------- | -------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------- |
| Role (named)      | `img`                   | Host, `internals.role` (amendment S1)                                                  | `label` set      | 1.1.1: a meaningful icon has a name                           |
| Name              | `label`'s text, trimmed | Host, `internals.ariaLabel`                                                            | `label`          | Same                                                          |
| Role (decorative) | None                    | No role and no name on the host; the rendered `<svg>` is `aria-hidden="true"`          | no `label`       | 1.1.1: decorative content is hidden                           |
| Drawing           | The icon's `<svg>`      | Shadow `<svg part="svg" aria-hidden="true" focusable="false">`, or the slotted `<svg>` | always           | Children of `img` are presentational; never read on their own |
| Loading / failed  | Nothing exposed         | `:state(loading)`, `:state(error)` (styling only)                                      | `src`, `library` | Not announced (decision F)                                    |

Whitespace-only `label` counts as no label. A slotted `<svg>`'s own `role`, `aria-*`, and
`<title>` are the author's; the docs tell authors to put the name in `label`, not in the SVG
(decision C).

## Keyboard

None. An icon is never a Tab stop and handles no keys.

## Focus rules

- Focusable element: none. No `delegatesFocus`; `focus()` does nothing (as a `<span>`).
- Every `<svg>` Minnow renders has `focusable="false"` (old Edge and IE focused SVGs; harmless
  now, kept as the house style).
- An icon inside a control never takes the press: `pointer-events` stay on, but it has no
  listeners, so the press reaches the control.

## Accessibility analysis

- **Name inside controls (measured, Chromium CDP, Stage 4, host role):** a decorative icon in
  `<button>… Save</button>` leaves the name "Save". A named icon alone in a button gives the button
  its name ("Close", "Settings"). In a paragraph, the host appears as "image: Warning" between the
  text nodes, with no wrapper. Firefox and WebKit trees are a Stage 9 check (CLAUDE.md section 5,
  "All (testing)").
- **axe (measured, all three engines, Stage 4):** axe 4.14 finds an element's internals only under
  the property names `internals`, `_internals`, or `internals_` (or the symbols `internals` and
  `privateInternals`, or a `globalThis._elementInternals` map), read from its source. Stage 1's
  stand-in stored them as `i`, so axe saw no role and reported `button-name`; with `internals`,
  as every Minnow component stores them, axe's `getRole()` returns `img`, the button is named
  "Settings", and there is no violation. That measurement was the reason for the original
  decision B, so B was amended to the host role (amendment S1). A test asserts axe reads the role
  and name, so a rename of the field is noticed.
- **Minnow Button:** Button doesn't forward `aria-label`, and its docs give icon-only buttons
  `label` with a decorative icon. That stays the advice: one name, on the control. A named
  `minnow-icon` slotted into `minnow-button` does name the inner `<button>` ("Close dialog";
  measured, Chromium CDP, Stage 4), and axe passes it.
- **Slotted `<svg>` (measured, Chromium CDP, Stage 4):** a slotted `<svg>` without
  `aria-hidden="true"` is exposed as a separate, unnamed image, inside a named icon and in a
  decorative one alike. With `aria-hidden="true"` it is not. The icon writes nothing on the
  author's SVG, so the docs require `aria-hidden="true"` on every slotted `<svg>` (Stage 8).
- **Color alone (1.4.1):** an icon is often the non-color cue (tones, errors); the built-in set
  keeps the four tone shapes distinct.
- **Non-text contrast (1.4.11):** an icon draws in `currentColor`, so its contrast is the text's
  (4.5:1 for body text, above 3:1). An author color through `--minnow-icon-color` is the author's
  to check; the docs say so.
- **Forced colors:** inline SVG in `currentColor` follows the forced text color (measured). No
  `forced-color-adjust: none`, no `box-shadow`.
- **Zoom and text spacing:** size is `1em` by default, so it scales with the text.

## Flagged risks

| Source (CLAUDE.md section 5 row or "new") | Difficulty                                                                                                                                                                                                   | Mitigation                                                                                                                                                                                                                                                                                                                                                    | Status              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| All                                       | IDREFs can't cross shadow roots                                                                                                                                                                              | None used: the name is an `aria-label` on the same element as the role                                                                                                                                                                                                                                                                                        | By design           |
| All (testing)                             | The tree is read only in Chromium; axe sees `ElementInternals` only under known property names (measured, Stage 4)                                                                                           | Host role through `internals`, which axe reads; a test asserts axe's role and name for an icon-only button; Firefox and WebKit trees in Stage 9                                                                                                                                                                                                               | Mitigated (Stage 4) |
| All (docs tooling)                        | `x.role =` in a class is listed as a public field                                                                                                                                                            | Not used: the role is a template attribute                                                                                                                                                                                                                                                                                                                    | By design           |
| All (reflected properties)                | A `null` start rewrites the author's attribute                                                                                                                                                               | `name`, `src`, `library`, `label` start `undefined`; no reflection (styling uses custom states)                                                                                                                                                                                                                                                               | Planned             |
| All (slotted content)                     | `slotchange` fires after the first render                                                                                                                                                                    | Whether a slotted `<svg>` exists is read from the light-DOM children in `willUpdate`; `slotchange` only requests an update                                                                                                                                                                                                                                    | Planned             |
| Forced colors (all components)            | WebKit under emulation keeps author colors                                                                                                                                                                   | Nothing forced-colors-specific is set; `currentColor` does the work; checked on a real Windows theme in Stage 9                                                                                                                                                                                                                                               | Open (Stage 9)      |
| Link                                      | Link's hint icons live in the author's light-DOM `<a>`, styled through `element.style`                                                                                                                       | Link takes the built-in shapes from the shared module, still written as light-DOM SVG; it does not render `<minnow-icon>` (decision E)                                                                                                                                                                                                                        | Follow-up           |
| new: fetched SVG is code                  | An SVG file inlined into the page can carry `<script>`, event-handler attributes, `<foreignObject>` HTML, and `javascript:` links                                                                            | Parse, then keep only allowlisted elements and attributes (decision D); a file that fails parsing or has no `<svg>` root renders nothing and fires `error`                                                                                                                                                                                                    | Open                |
| new: Trusted Types                        | `DOMParser.parseFromString()` is a Trusted Types sink in Chromium, Firefox, and WebKit (all three have `trustedTypes`; measured 2026-12-08), so `src` and libraries fail on pages that enforce Trusted Types | A `minnow-icon` policy is created when `trustedTypes` exists. Measured under `require-trusted-types-for 'script'`: with `trusted-types minnow-icon lit-html` icons load; without `minnow-icon` the engine reports the blocked policy and sink and nothing is drawn. The page lists the policy; documented in Stage 8. Built-in icons and the slot never parse | Measured (Stage 4)  |
| new: CORS and CSP                         | `src` on another origin needs CORS; a `connect-src` policy can block it                                                                                                                                      | `fetch(url, { mode: 'cors', credentials: 'same-origin' })`; failure is `error`; documented                                                                                                                                                                                                                                                                    | Planned             |
| new: unregistered library                 | An icon can be parsed before the page calls `registerIconLibrary()`                                                                                                                                          | It waits, empty, and resolves when the library registers (decision J); a library still unregistered at `DOMContentLoaded` + 1 s logs one warning                                                                                                                                                                                                              | Planned             |
| new: SVG IDs                              | Gradients, masks, and clip paths in a file use IDs; two copies in one document would collide                                                                                                                 | Each icon's SVG sits in its own shadow root, where IDs are scoped: two files both using `id="g"` for a red and a blue gradient drew red and blue (screenshot pixels, all three engines, 2026-12-08); a test asserts each root resolves its own id                                                                                                             | Measured (Stage 4)  |
| new: slotted `<svg>` exposed              | A slotted `<svg>` without `aria-hidden` is a second, unnamed image (Chromium CDP, Stage 4)                                                                                                                   | The docs require `aria-hidden="true"` on slotted SVGs; nothing is written on the author's element                                                                                                                                                                                                                                                             | Docs (Stage 8)      |

## Semantics placement decision

- Branch: role and name on the host through `ElementInternals` (CLAUDE.md 3.3, no native element
  with the semantics), amended in Stage 4 (amendment S1). The rendered `<svg>` is decorative
  inside it (`aria-hidden="true"`).
- Why: `img` named by `label` is a role with no native element short of `<img>`, which can't hold
  inline SVG. The original decision B put the role on a shadow wrapper because axe seemed blind to
  internals names; Stage 4 showed that came from the probe's property name, not axe (Accessibility
  analysis), so the placement rule applies with no deviation.
- Accessible name source: `label` only, trimmed; blank is decorative.
- Cross-tree relationships: none.

## API

### Properties and attributes

| Property  | Attribute | Type                  | Default     | Reflects | Observed | Native equivalent | Description                                                                                                         |
| --------- | --------- | --------------------- | ----------- | -------- | -------- | ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `name`    | `name`    | `string \| undefined` | `undefined` | no       | yes      | —                 | An icon in the built-in set, or in `library` when set                                                               |
| `library` | `library` | `string \| undefined` | `undefined` | no       | yes      | —                 | A library registered with `registerIconLibrary()`; unset means the built-in set                                     |
| `src`     | `src`     | `string \| undefined` | `undefined` | no       | yes      | `img.src`         | URL of an SVG file, fetched, sanitized, and inlined. Wins over `name`                                               |
| `label`   | `label`   | `string \| undefined` | `undefined` | no       | yes      | `img.alt`         | The icon's accessible name. Unset or blank: decorative, hidden from assistive technology                            |
| `mirror`  | `mirror`  | `boolean`             | `false`     | yes      | yes      | —                 | Flip horizontally in right-to-left. Built-in directional icons mirror without it (decision G). Reflects for styling |

Source order (decision C): a slotted `<svg>` wins, then `src`, then `name` (with `library`). More
than one given logs one warning per page.

### Module functions

Exported from `minnow/components/icon/icon.js` (and the package root).

```ts
export interface MinnowIconLibrary {
  /** The URL of the SVG file for an icon name; `undefined` for an unknown name. */
  resolve(name: string): string | undefined;
  /** Optional: adjust each sanitized SVG before it is shown (e.g. set fill to currentColor). */
  mutate?(svg: SVGSVGElement): void;
}
export function registerIconLibrary(name: string, library: MinnowIconLibrary): void;
export function unregisterIconLibrary(name: string): void;
/** The built-in names, for docs and type checks. */
export const ICON_NAMES: readonly MinnowIconName[];
export type MinnowIconName = (typeof ICON_NAMES)[number];
```

Registering a name again replaces it; icons using that library re-resolve. `minnow` is reserved
for the built-in set.

### Methods

None beyond `HTMLElement`'s.

### Events

Native events that pass through: none (the icon fires no user events).

| Event   | Type    | Bubbles | Composed | Cancelable | Fired when                                                                                                           |
| ------- | ------- | ------- | -------- | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `load`  | `Event` | no      | no       | no         | A `src` or library icon is shown (after sanitizing and rendering)                                                    |
| `error` | `Event` | no      | no       | no         | A `src` or library icon fails (network, CORS, not SVG, nothing left after sanitizing), or a built-in name is unknown |

Native-shaped, as a native `<img>` fires them, under the exception CLAUDE.md section 6 records for
Avatar (decision F extends it to Icon). Built-in icons render synchronously and fire no `load`.

### Slots

| Slot      | Expected content   | Fallback                      | Empty behavior          |
| --------- | ------------------ | ----------------------------- | ----------------------- |
| (default) | One inline `<svg>` | The icon from `src` or `name` | The rendered icon shows |

The slotted SVG stays light DOM. The icon sizes it (`::slotted(svg)`: `inline-size` and
`block-size: 100%`) and names it through `label`; it never writes attributes on it. Non-SVG content
is ignored with one warning.

### Parts

| Part   | Element                                            | Description                                                                                       |
| ------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `base` | `<span>`                                           | Root; sized box (no role: the host carries it, amendment S1)                                      |
| `svg`  | The rendered `<svg>` (built-in, `src`, or library) | The drawing; for `stroke-width` or `fill` changes in one place. Not present when the slot is used |

### Custom states and host selectors

| Selector           | When it matches                                                    | Use                                 |
| ------------------ | ------------------------------------------------------------------ | ----------------------------------- |
| `:host([mirror])`  | `mirror` set                                                       | Flip in RTL                         |
| `:state(mirrored)` | Drawn flipped (RTL and `mirror`, or a directional built-in in RTL) | Styling and tests                   |
| `:state(loading)`  | A `src` or library icon is being fetched                           | Reserve space; optional placeholder |
| `:state(error)`    | The last `src` or library load failed                              | Author styling                      |
| `:state(labeled)`  | `label` is set (non-blank)                                         | Styling and tests                   |

### Tokens

| Component token                | Semantic fallback                                              | Used for                                             | Forced-colors value                    |
| ------------------------------ | -------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------- |
| `--minnow-icon-size`           | `--minnow-size-icon` (new, `1em`)                              | Inline and block size                                | —                                      |
| `--minnow-icon-color`          | `currentColor` (a CSS keyword, not a raw value)                | `color` of the base, so the drawing's `currentColor` | not set: the forced text color applies |
| `--minnow-icon-stroke-width`   | `--minnow-stroke-width-icon` (new, `1.5`)                      | Stroke of built-in icons only (files keep their own) | —                                      |
| `--minnow-icon-vertical-align` | `--minnow-space-icon-baseline` (new, `-0.125em`; amendment V4) | `vertical-align` of the host, in a line of text      | —                                      |

`--minnow-size-icon` sits next to `--minnow-size-icon-inline` (0.875em, Link's hints), which stays
for text-run hints. Three new semantic tokens (with V4) need adding to `tokens.css` and `docs/guides/theming.md`.

### Form behavior

- Form-associated: no. An icon has no value.

## Built-in set (decision E)

The shared module `src/internal/icons.ts` holds the drawings as Lit `svg` templates in the house
style and replaces `tone-icons.ts`. `minnow-icon` renders them by name; components keep rendering
the templates directly (no `<minnow-icon>` element inside them, so no extra element, no
registration order, and no change to their parts). Each component moves to the module in its own
small change (follow-up), with a screenshot comparison.

Names (drawings in `icon.visual.md` section 2.5 and the Figma page; `play` and `pause` added by
amendment V1, 29 in all):

`check`, `close`, `plus`, `minus`, `chevron-up`, `chevron-down`, `chevron-start`, `chevron-end`,
`arrow-up`, `arrow-down`, `arrow-start`, `arrow-end`, `sort`, `info`, `success`, `warning`,
`danger`, `copy`, `download`, `upload`, `external`, `new-tab`, `eye`, `eye-off`, `person`, `more`,
`grip`, `play`, `pause`.

`chevron-start`, `chevron-end`, `arrow-start`, `arrow-end`, `external`, and `new-tab` are
directional and mirror in right-to-left; `play` doesn't (media controls keep their direction). The disclosure triangle and the radio dot stay where they
are (one user each, and the triangle's three states are its own drawing).

## Amendments from the visual spec (approved 2026-12-08)

`icon.visual.md` open items 1–4, approved in chat ("Approve 1–4").

| #   | Amendment                                                                                                                                                                                                     | Why                                                                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| V1  | `play` and `pause` join the built-in set: 29 names. `play` is a filled triangle and doesn't mirror.                                                                                                           | Carousel draws them today; Random Content's pause-control examples need them                                    |
| V2  | When they move to the shared set, the field error (`src/internal/field.ts`) and Copy Button's error icon use `danger` (the octagon with ×) instead of a circle with `!`.                                      | One error shape across Alert, Toast, Tag, and fields                                                            |
| V3  | One stroke weight, 1.5. Dialog's and Toast's close and Carousel's chevrons (1.75 today) move to 1.5 when they migrate; Checkbox's and the menu item's check keep 2 (drawn small inside a filled box).         | House style; Figma row 01                                                                                       |
| V4  | The host sets `vertical-align: var(--minnow-icon-vertical-align, var(--minnow-space-icon-baseline))`, with a new semantic token `--minnow-space-icon-baseline: -0.125em` beside `--minnow-space-icon-inline`. | Measured in Chromium: centers the icon on the capitals at 16px and 32px; `middle` sits 1.8px low (Figma row 02) |

## Amendment from Stage 4 (approved 2026-12-08)

| #   | Amendment                                                                                                                                                                                                                                                      | Why                                                                                                                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | The role and name move to the host: `internals.role = 'img'` and `internals.ariaLabel` from the trimmed `label`, both `null` when decorative (set in a module-level function). `base` carries no ARIA. Decision B's deviation from CLAUDE.md 3.3 is withdrawn. | Stage 4 measured that axe reads internals stored as `internals` (role `img`, button named, no violation, all three engines); Stage 1's failure came from a stand-in that stored them as `i`. Approved in chat: "Switch to host role" |

Follow-up, not an amendment: File Upload's 24px drop-zone icon becomes `upload` and keeps its
1.75px stroke by setting `--minnow-icon-stroke-width` itself, in its migration change.

## Loading, sanitizing, and caching (decisions C, D)

1. `src`, or a library's `resolve(name)`, gives a URL. Relative URLs resolve against the document.
2. A module cache holds one promise per URL, so a hundred icons with one URL fetch once. Network
   and 5xx failures are dropped from the cache (a later icon retries); 4xx, non-SVG, and empty
   results stay cached as failures.
3. `fetch(url, { mode: 'cors', credentials: 'same-origin' })`. A response that isn't `ok` fails.
4. Parse with `DOMParser` as `image/svg+xml` (through the Trusted Types policy where one is
   needed). The root must be one `<svg>` in the SVG namespace; a parse error fails.
5. Sanitize by allowlist, walking the tree:
   - Elements kept: `svg`, `g`, `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon`,
     `rect`, `defs`, `symbol`, `use`, `title`, `desc`, `linearGradient`, `radialGradient`, `stop`,
     `clipPath`, `mask`, `pattern`. Everything else is removed with its children (`script`,
     `style`, `foreignObject`, `a`, `image`, `animate*`, `set`, `iframe`, …).
   - Attributes kept: geometry and presentation attributes, `id`, `class`, `viewBox`,
     `preserveAspectRatio`, `transform`, and `href` / `xlink:href` on `use` only when it starts with
     `#`. Removed: every `on*`, `style`, any value containing `javascript:`, and any `url()` that
     doesn't point to `#`.
   - `title` and `desc` are removed from what's shown (the name comes from `label`); the root gets
     `aria-hidden="true"`, `focusable="false"`, and `part="svg"`.
6. The library's `mutate()` runs on a clone; each icon gets its own clone.
7. A newer `src` or `name` cancels an older pending result: only the latest request renders.

## Lifecycle and reactivity

- Shadow root: open; `delegatesFocus`: no (nothing focusable).
- Constructor: Lit only; no attribute or child reads.
- `connectedCallback`: subscribes to the library registry when `library` is set.
- `disconnectedCallback`: unsubscribes; a pending fetch keeps going (it fills the shared cache) but
  its result is ignored.
- `willUpdate`: works out the source (slot, `src`, `name`); a built-in name renders in the same
  update; a URL starts or reuses the cached request.
- Slot changes: `slotchange` requests an update; the slot's content is read from light-DOM children.

## Theming, right-to-left, and motion

- Theming surface: size, color, built-in stroke width (tokens); `base` and `svg` parts.
- Variants: none (decision I).
- Right-to-left: `:host(:dir(rtl))` flips `base` with `scale: -1 1` for `mirror` and directional
  built-ins. A transform is the one physical rule here; CLAUDE.md section 4's logical-only rule
  covers box properties, and `docs/guides/theming.md` section 7 prescribes this.
- Reduced motion: nothing moves.
- Forced colors: no rules needed; `currentColor` follows the forced text color.
- Display: `:host { display: inline-block; }`, `[hidden]` honored, square box of
  `--minnow-icon-size`, aligned with the text around it at `vertical-align: -0.125em` through tokens (amendment V4; was
  set in Stage 2b).

## Browser support and progressive enhancement

- Platform features: custom elements, shadow DOM, custom states (`:state()`), `:dir()` (measured
  in all three), `fetch`, `DOMParser`. Nothing new to the library.
- Before definition: nothing shows for `name` and `src` (no content); a slotted `<svg>` shows at its
  own size. The docs give `mn-defined` for layout stability, and `width` / `height` on slotted SVGs.
- Without JavaScript: only a slotted `<svg>` shows, so pages that must work without script use the
  slot with `aria-hidden="true"` on decorative SVGs.

## Considered and left out

| Feature                                      | Why not                                                                                                                                                                     |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` attribute                             | CLAUDE.md section 6 has no `size` outside its recorded exceptions; size follows the text or the token                                                                       |
| `rotate`, `flip` attributes                  | CSS `rotate` / `scale` on the host do it; a mirror for direction is the only flip with meaning (decision G)                                                                 |
| Spin and other animations                    | Progress and Badge own motion and its reduced-motion rules                                                                                                                  |
| Sprite sheets (`<use href="sprite.svg#id">`) | Cross-origin sprites are refused, no `load` / `error` fire, and `currentColor` reaches the clone only by inheritance; a library resolver pointing at single files covers it |
| Icon fonts / ligatures                       | Text fallback when the font fails; ligature text may be read                                                                                                                |
| `loading="lazy"`                             | Icon files are small and cached per URL; possible later as a non-breaking addition                                                                                          |
| A tone `variant`                             | Color comes from the text around it or `--minnow-icon-color` (decision I)                                                                                                   |
| Automatic mirroring by name pattern          | Guessing from names ("arrow") flips icons that mustn't flip (a download arrow, a sort arrow) (decision G)                                                                   |
| Naming from a slotted SVG's `<title>`        | Engines differ in reading SVG titles; one name source (`label`) is simpler to test and explain                                                                              |

## Decisions (approved 2026-12-08)

Each was approved as recommended; the alternatives are kept for the record.

1. **Decision A: component, not a docs guide.** Recommendation: a component, for the four gaps
   in the Stage 1 decision. Alternative: a docs recipe for inline SVG plus the shared module used
   only internally (no public element).
2. **Decision B: where the role and name go.** Amended 2026-12-08 in Stage 4 (amendment S1):
   the alternative below was adopted. As first approved, the recommendation was: `role="img"` and `aria-label` on the
   shadow `base`; no `label` means no role and the SVG `aria-hidden`; recorded as a deviation from
   CLAUDE.md 3.3's host-role branch, as Avatar's decision B. Alternative: host role and name through
   `ElementInternals` (the placement rule), accepting axe's false `button-name` failure on
   icon-only native buttons (measured in all three engines).
3. **Decision C: sources.** Recommendation: four sources in one order: slotted `<svg>`, `src`,
   `library` + `name`, built-in `name`. Alternative: built-in names and the slot only (no fetching,
   no sanitizer, no Trusted Types question), with libraries later.
4. **Decision D: fetched SVG safety.** Recommendation: allowlist sanitizing as listed above, always
   on. Alternative: reject the whole file when it has anything unsafe (simpler, but a stray
   `style` attribute in an exported icon fails it); or no sanitizing with a docs warning (fetched
   files run as code).
5. **Decision E: built-in set and sharing.** Recommendation: the 27 names above in
   `src/internal/icons.ts` (replacing `tone-icons.ts`), house style, components rendering the
   templates directly and moving over one at a time. Alternative: components render
   `<minnow-icon>` (one more element per chevron, a registration dependency, and changes to parts
   such as Select's `icon`).
6. **Decision F: `load` and `error`.** Recommendation: native-shaped, non-bubbling `load` and
   `error`, extending Avatar's CLAUDE.md section 6 exception to Icon. Alternative: no events; pages
   read `:state(loading)` / `:state(error)`.
7. **Decision G: right-to-left.** Recommendation: built-ins whose name says `start` / `end` (and
   `external`, `new-tab`) mirror themselves; a `mirror` boolean opts others in. Alternative: no
   automatic mirroring; authors set `mirror` on every directional icon.
8. **Decision H: size.** Recommendation: `1em` through `--minnow-icon-size` →
   new `--minnow-size-icon`, no `size` attribute. Alternative: `1rem` default (fixed, like the
   components' 16px icons), which doesn't follow headings.
9. **Decision I: color.** Recommendation: `currentColor` with `--minnow-icon-color`; no `variant`.
   Alternative: a tone `variant` (`info | success | warning | danger`) setting the
   `--minnow-color-<tone>-icon` tokens.
10. **Decision J: icons that wait for a library.** Recommendation: render empty, resolve when the
    library registers, one warning if it never does by load + 1 s. Alternative: fire `error` at
    once (pages that register late get empty icons until re-rendered).
11. **Decision K: stroke width.** Recommendation: `--minnow-icon-stroke-width` →
    new `--minnow-stroke-width-icon` (1.5), applied to built-in icons only. Alternative: no token;
    the `svg` part is the hook.

## Spec readiness: 7/10

The naming model, forced colors, and `:dir()` are measured in all three engines; the sanitizer's
Trusted Types path, SVG ID scoping, a named icon inside `minnow-button`, and the axe `getRole`
discrepancy were measured in Stage 4 (the last amended decision B, amendment S1); none changed the
public API.

## Build results (Stage 7, tests, 2026-12-08)

`icon.test.ts`: 55 tests, passing in Chromium, Firefox, and WebKit (three runs, no flakes; WebKit
skips the forced-colors test, as its emulation keeps author colors). Added in Stage 7: defaults
and no attributes written; author attributes kept; `mirror` reflection; removed attributes read
`undefined`; `src` over `name` with one warning per page, and falling back when `src` is removed;
the `error` event's shape; the cache (one request per URL, 4xx kept, 5xx and network failures
tried again, with `fetch` stubbed); a load cut off by a disconnect, and a move after loading;
re-registering a library; a throwing `resolve` or `mutate`; the late-library warning; whitespace
around a slotted SVG; `javascript:` and `data:` in any attribute; parts in each state; styled axe
in light and dark.

**Defect found and fixed:** removing the `name`, `src`, `library`, or `label` attribute set the
property to `null` (Lit's default for a removed string attribute), so a removed `name` drew a
built-in called "null" and fired `error`, and a removed `src` fetched the URL "null". The four
properties now use a converter that reads a removed attribute as `undefined`.

**Coverage map**

| Spec row                                            | Test(s)                                                                                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Role `img` when named, on the host                  | "Role (named): img, named by label, on the host through ElementInternals"; "axe reads the host role and name from internals"                |
| Name (`label`), trimmed; blank is decorative        | "Name: whitespace is trimmed, …"; "Name: follows label as it changes and is removed"                                                        |
| Decorative: no role, no name                        | "Role (decorative): …"; "never writes role or aria-* attributes on the host or base"                                                        |
| Drawing `aria-hidden`, `focusable="false"`          | "Drawing: every built-in renders a hidden, unfocusable svg part"; "fetches, draws, and fires a non-bubbling load"                           |
| Loading / failed, not announced                     | `:state(loading)` and `:state(error)` in the `src` tests; "a loading, failed, or empty icon keeps its box"                                  |
| Keyboard: none; focus: none                         | "takes no focus"                                                                                                                            |
| Properties (five)                                   | Stage 7 defaults, attributes, `mirror`, removed-attribute tests; source tests                                                               |
| Module functions                                    | library tests (register, wait, replace, reserved `minnow`, unregister, throwing callbacks, late warning); "Drawing: …" (`ICON_NAMES`, 29)   |
| Events `load`, `error` (not bubbling, not composed) | "fetches, draws, …"; "error from src: …"; "an unknown built-in name …"; "a built-in name … fires no load"                                   |
| Source order (decision C)                           | "a child svg wins, …"; "src wins over name …"; "a library name never falls back …"                                                          |
| Sanitizing (decision D)                             | "sanitizes: scripts, handlers, …"; "sanitizes javascript: and data: …"; "a file that is not SVG …"                                          |
| Cache and latest-wins                               | "cache: …"; "the latest source wins"; "a load cut off by a disconnect …"; "a move after loading …"                                          |
| Slot                                                | slot tests (wins, untouched, other content ignored, added or removed later, whitespace)                                                     |
| Parts `base`, `svg`                                 | "parts: base always; …"                                                                                                                     |
| States `labeled`, `loading`, `error`, `mirrored`    | Stage 4 role tests; `src` tests; Stage 6 right-to-left tests                                                                                |
| Tokens (four)                                       | Stage 6 size, alignment, color, and stroke tests                                                                                            |
| Right-to-left (decision G)                          | "right-to-left: directional built-ins and mirror flip; …"; "… a name change updates …"                                                      |
| SVG IDs scoped                                      | "two icons using one gradient id each draw their own"                                                                                       |
| axe, every state                                    | Stage 4 axe; styled axe in light and dark (decorative, named in four tones, failed, waiting, slotted, in a link, right-to-left, in buttons) |

Not automated: Trusted Types (measured in Stage 4 with a probe page, since a test page can't
enforce a policy); Firefox and WebKit accessibility trees, screen reader output, and a real
Windows Contrast theme (Stage 9).

## Build results (Stage 8, docs, 2026-12-08)

- JSDoc complete; the manifest (`npm run docs:manifest`) lists `minnow-icon` with its five
  attributes, `load` and `error`, the default slot, parts `base` and `svg`, the four tokens, and
  the module functions `registerIconLibrary` and `unregisterIconLibrary`. The package-internal
  `[resolveAgain]` member and `resetIconWarnings()` are marked `@internal` and left out.
- `icon.docs.md`: usage, when to use something else, live examples (the built-in set, decorative
  or named, in buttons, sizes, colors, stroke, right-to-left, from a file, your own SVG,
  following the load, theming), a non-live library example (it needs an import), keyboard, API,
  accessibility notes, known limits (Trusted Types, CORS, before definition, the `:state(mirrored)`
  update), and do and don't.
- Docs site: Icon moved from the planned list to Content (`site/src/data/components.mjs`);
  `npm run docs:build` passes. Checked in the built site (Chromium): every example's icon draws
  (53 of 53; the load example's icon is empty until pressed), the load example reports "Loaded"
  and "Failed", and the console has no errors. The built-in set needed `mn-grid--fill
mn-width--full` to fill the example frame (CLAUDE.md section 5, docs tooling).
- Screen reader wording in the docs is kept to what's measured; announcements are confirmed in
  Stage 9.

## Screen reader results

(Stage 9: filled in by a person running the matrix.)

## Cross-browser results

(Stage 9.)
