# Theming

This guide expands CLAUDE.md section 4. It does not override it. If anything here seems to
conflict with CLAUDE.md, CLAUDE.md wins: flag the conflict instead of picking a side.

Token values below are the "Loft" palette: green-tinted neutrals with an emerald accent. They may still change
when a real token source is adopted (see `docs/decisions.md`, decision 6); the names and the
structure are what matter. Browser support statements marked **verify** were not confirmed
when this guide was written (2026-11-11).

## 1. The three token tiers

All tokens are CSS custom properties prefixed `--minnow-`.

| Tier      | Purpose                                                                               | Defined in                                   | Example                                                                                           |
| --------- | ------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Global    | The raw palette and scales. No meaning attached.                                      | `src/tokens/tokens.css`                      | `--minnow-color-blue-600`, `--minnow-scale-space-8`, `--minnow-scale-radius-4`                    |
| Semantic  | A role in the UI, pointing at a global token.                                         | `src/tokens/tokens.css`                      | `--minnow-color-action-bg`, `--minnow-space-2`, `--minnow-radius-md`, `--minnow-focus-ring-color` |
| Component | One property of one component. Not given a value by Minnow; it is a hook for themers. | Read in `<name>.styles.ts`, set by consumers | `--minnow-button-bg`, `--minnow-switch-track-bg`                                                  |

Global names describe the raw value: colors are `--minnow-color-<hue>-<step>`, and the other
scales use a `--minnow-scale-` prefix with the step named for its size in px at a 16px root
(`--minnow-scale-space-8` is `0.5rem`). Semantic names describe the role and are the only
names components read as fallbacks.

```css
/* src/tokens/tokens.css (excerpt) */
:root {
  /* Global */
  --minnow-color-gray-0: #ffffff;
  --minnow-color-gray-950: #141716;
  --minnow-color-green-600: #047857;
  --minnow-color-green-700: #05684c;
  --minnow-scale-space-8: 0.5rem;
  --minnow-scale-radius-10: 0.625rem;
  --minnow-scale-outline-width-2: 2px;
  --minnow-scale-border-width-1: 1px;
  --minnow-scale-size-24: 1.5rem;

  /* Semantic */
  --minnow-color-action-bg: var(--minnow-color-green-600);
  --minnow-color-action-bg-hover: var(--minnow-color-green-700);
  --minnow-color-action-fg: var(--minnow-color-gray-0);
  --minnow-color-text: var(--minnow-color-gray-925);
  --minnow-space-2: var(--minnow-scale-space-8);
  --minnow-radius-control: var(--minnow-scale-radius-10);
  --minnow-focus-ring-width: var(--minnow-scale-outline-width-2);
  --minnow-border-width: var(--minnow-scale-border-width-1);
  --minnow-target-size-min: var(--minnow-scale-size-24);
}
```

### Semantic tokens available today

The names are stable. Color roles have a light and a dark value (section 2, "Dark theme").

| Group          | Tokens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces, text | `--minnow-color-surface`, `-surface-raised`, `-surface-hover`, `-surface-inverse`, `-surface-key` (a raised key: a selected tab, Copy Button), `--minnow-color-text`, `-text-subtle`, `-text-inverse`                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Borders, color | `--minnow-color-border` (controls, 3:1), `--minnow-color-border-subtle` (popup edges and dividers)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Primary action | `--minnow-color-action-bg`, `--minnow-color-action-bg-hover`, `--minnow-color-action-bg-pressed`, `--minnow-color-action-fg`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Selected item  | `--minnow-color-selected-bg`, `--minnow-color-selected-fg`; `--minnow-indicator-width` for the bar at the item's inline-start edge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Disabled       | `--minnow-color-disabled-bg`, `--minnow-color-disabled-fg`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Status tones   | `--minnow-color-{info,success,warning,danger}-{bg,fg,border,icon}`: a tinted background, its text, a border (3:1 on the surface), and an icon (3:1 on the background), for alerts. `--minnow-color-{neutral,success,warning,danger}-solid-{bg,bg-hover,bg-pressed,fg}`: filled backgrounds and their text (4.5:1), for buttons; neutral is the default button                                                                                                                                                                                                                                                                                               |
| Backdrop       | `--minnow-color-backdrop`: the dimmed page behind a modal dialog                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Sizes          | `--minnow-size-dialog`: the default width of a modal dialog; `--minnow-size-meter`: the shortest a meter's bar gets when nothing sizes it; `--minnow-size-spinbutton`: the default width of a spinbutton's field; `--minnow-size-check`: a checkbox's and a radio's box; `--minnow-size-control-min` (40px) and `--minnow-size-control-{xs,sm,lg,xl}` (24, 32, 48, 56px): button sizes; `--minnow-size-switch-{inline,block,thumb}`: a switch's track and thumb; `--minnow-size-grid-min`: the narrowest column `mn-grid--fit` / `--fill` make; `--minnow-width-{xs,sm,md,lg,xl}`: 16, 20, 24, 32, 36rem, the widths of `mn-width--*` and `mn-max-width--*` |
| Spacing        | `--minnow-space-0`, `-1`, `-2`, `-3`, `-4`, `-5`, `-6`, `-8`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Radius         | By size: `--minnow-radius-none`, `-sm`, `-md`, `-lg`, `-full`. By role: `--minnow-radius-box` (checkbox, tooltip), `-button` (buttons, and the buttons inside fields), `-control` (fields), `-popup`, `-panel` (Alert, Card), `-tab`                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Type           | `--minnow-font-weight-normal`, `--minnow-font-weight-medium` (buttons, field labels, tabs), `--minnow-font-weight-strong`; components inherit the page font. For utilities and prose: `--minnow-font-size-{xs,sm,md,lg,xl,2xl,3xl}`, `--minnow-line-height-{tight,normal,loose}`, `--minnow-letter-spacing-{tight,normal,wide}`, `--minnow-measure`, `--minnow-font-family-code`                                                                                                                                                                                                                                                                            |
| Type roles     | `--minnow-type-<role>-{font-size,line-height,font-weight,letter-spacing}` for `display-{lg,md}`, `headline-{lg,md,sm}`, `title-{md,sm}`, `body-{lg,md,sm}`, `label-{md,sm}`, `caption` (section 8). Display and headline sizes are fluid                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Links          | `--minnow-color-link`, `--minnow-color-link-visited` (prose links, underlined)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Motion         | `--minnow-motion-duration-short`, `--minnow-motion-duration-medium`, `--minnow-motion-easing`, `--minnow-motion-duration-loop` (section 5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Elevation      | `--minnow-shadow-raised` (popups, dialogs); `--minnow-shadow-control` and `--minnow-shadow-control-pressed` (keys: buttons and a selected tab, the edge collapsing while pressed); `--minnow-popup-max-inline-size`, `--minnow-popup-max-block-size`                                                                                                                                                                                                                                                                                                                                                                                                        |
| Borders        | `--minnow-border-width`: default width for control borders, including transparent borders that only become visible in forced colors (section 6); `--minnow-border-width-strong` (2px) for a boundary drawn on one side only (an underlined field)                                                                                                                                                                                                                                                                                                                                                                                                           |
| Target size    | `--minnow-target-size-min`: minimum inline and block size of any pointer target, 24×24 CSS px (WCAG 2.2 SC 2.5.8, CLAUDE.md 3.6); `--minnow-size-control-min`: minimum block size of buttons, text fields, and select and combobox triggers, 40px; see "Target size" below                                                                                                                                                                                                                                                                                                                                                                                  |
| Focus ring     | `--minnow-focus-ring-width`, `--minnow-focus-ring-offset`, `--minnow-focus-ring-color`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

`src/tokens/tokens.css` is the source of truth; its header lists the computed contrast ratio of
every text/background and non-text pair. Add a semantic token there (and a row here) when a
component needs a role that does not exist yet, rather than reading a global token or a raw
value.

Raw values (hex codes, lengths) live **only** in global tokens. Components read the
component token with a semantic fallback, and nothing else:

```ts
// button.styles.ts
export const styles = css`
  :host {
    display: inline-block;
  }
  :host([hidden]) {
    display: none;
  }
  [part='base'] {
    font: inherit;
    background: var(--minnow-button-bg, var(--minnow-color-action-bg));
    color: var(--minnow-button-fg, var(--minnow-color-action-fg));
    padding-block: var(--minnow-button-padding-block, var(--minnow-space-2));
    border-radius: var(--minnow-button-radius, var(--minnow-radius-button));
  }
`;
```

Components never reference global tokens directly. Going through a semantic token is what lets
a theme change "the action color" in one place.

Custom properties inherit through shadow boundaries, which is why tokens work as the primary
theming API without any piercing selector.

### Target size

Every interactive part sets a minimum size from a component token that falls back to
`--minnow-target-size-min`, so the 24×24 CSS px floor holds even when a themer removes padding.
Buttons, text fields, and select and combobox triggers fall back to the larger
`--minnow-size-control-min` (40px) instead, so they line up in a row:

```css
[part='base'] {
  min-inline-size: var(--minnow-button-min-size, var(--minnow-size-control-min));
  min-block-size: var(--minnow-button-min-size, var(--minnow-size-control-min));
}
```

A themer may raise the minimum. Lowering it below 24×24 CSS px is the themer's responsibility
under WCAG 2.5.8.

## 2. Theming order: tokens first

**Whole site:** override semantic tokens.

```css
:root {
  --minnow-color-action-bg: #0f766e;
  --minnow-color-action-bg-hover: #115e59;
}
```

**One component everywhere:** set its component tokens.

```css
minnow-button {
  --minnow-button-radius: 999px;
}
```

**One area or one instance:** scope by any selector. Inheritance does the rest.

```css
.danger-zone {
  --minnow-color-action-bg: #b91c1c;
}
```

**Whole site in a different shape:** the radius role tokens change every component at once.

```css
:root {
  --minnow-radius-control: 999px;
  --minnow-radius-popup: 1rem;
}
```

Themers own contrast for the values they choose. Minnow verifies contrast and 24×24 target
size only for its own defaults (CLAUDE.md section 3.6).

### Dark theme

Minnow is light by default. Set `data-minnow-theme` on any element to choose the color roles
for that subtree:

| Value      | Effect                                                   |
| ---------- | -------------------------------------------------------- |
| `"light"`  | Light roles (useful to restore light inside a dark area) |
| `"dark"`   | Dark roles                                               |
| `"system"` | Light or dark from the user's `prefers-color-scheme`     |

```html
<html data-minnow-theme="system">
  …
</html>
```

Dark is opt-in so that a page which never set a dark background cannot end up with dark
components on a light page. The attribute also sets `color-scheme`, so native controls and
scrollbars inside the subtree match. Minnow does not paint the page: set your own background
from `--minnow-color-surface` and text from `--minnow-color-text` on the themed element.

A theme of your own is the same mechanism: redefine the color role tokens under a selector of
your own, for light and for dark.

```css
[data-minnow-theme='dark'] .brand {
  --minnow-color-action-bg: #c9a6f2;
  --minnow-color-action-fg: #120f16;
}
```

## 3. Then `::part`

Use `::part` when no token covers what you need, such as a property Minnow did not expose.

```css
minnow-button::part(base) {
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
```

- Every structural shadow element has a part, and the root is always `base`. Parts are public
  API: renaming or removing one is a breaking change that needs a changelog entry.
- `::part()` cannot select descendants of a part (`::part(base) span` is invalid), so parts are
  the full styling surface.
- If a design need keeps coming up via `::part`, consider adding a component token for it.
- Never use selectors that pierce internals. They do not work against shadow DOM, and any
  workaround (for example injecting styles into the shadow root) is unsupported.

## 4. State styling

State is styled from the **host**, in two ways (CLAUDE.md section 4):

**Host attributes** for public, reflected properties such as `disabled` and `checked`, where
native HTML also reflects.

```css
:host([disabled]) [part='base'] {
  cursor: not-allowed;
  opacity: var(--minnow-button-disabled-opacity, var(--minnow-opacity-disabled));
}
```

**Custom states** (`internals.states` and `:state()`) for state that is not an attribute, such
as `indeterminate` or a transient `pressed`.

```ts
// component
private internals = this.attachInternals();
updated() {
  this.checked ? this.internals.states.add('checked') : this.internals.states.delete('checked');
}
```

```css
/* inside the component */
:host(:state(checked)) [part='control'] {
  background: var(--minnow-checkbox-checked-bg, var(--minnow-color-action-bg));
}

/* from outside, by a themer */
minnow-checkbox:state(checked)::part(control) {
  border-radius: 2px;
}
```

`CustomStateSet` with the `:state()` syntax works in current Chrome, Edge, Firefox, and
Safari, but **verify** minimum versions; older Chromium shipped a `:--name` syntax that Minnow
does not use.

Interaction states use pseudo-classes on the part:

| State          | Selector                                                  |
| -------------- | --------------------------------------------------------- |
| Hover          | `[part='base']:hover`                                     |
| Active         | `[part='base']:active`                                    |
| Focus          | `[part='base']:focus-visible` (never `:focus` alone)      |
| Disabled       | `:host([disabled])`, or `[part='base']:disabled` (below)  |
| Pattern states | `:host([checked])`, `:host([open])`, `:host(:state(...))` |

For a component that renders a native element (Branch A in `docs/guides/shadow-dom-a11y.md`), style
the disabled state with `:disabled` on that element rather than `:host([disabled])`. The inner
element is also disabled by an ancestor `<fieldset disabled>`, which does not set the host's
`disabled` attribute, so `:host([disabled])` would miss that case.

Focus indicator, using `outline` (which survives forced-colors mode, see section 6), with every
value from a token:

```css
[part='base']:focus-visible {
  outline-style: solid;
  outline-width: var(--minnow-button-focus-ring-width, var(--minnow-focus-ring-width));
  outline-color: var(--minnow-button-focus-ring-color, var(--minnow-focus-ring-color));
  outline-offset: var(--minnow-button-focus-ring-offset, var(--minnow-focus-ring-offset));
}
```

Wrap hover styles in `@media (hover: hover)` only when a sticky hover state would mislead on
touch devices.

## 5. Reduced motion

CLAUDE.md section 3.6 requires `prefers-reduced-motion` support.

Motion in Minnow answers a user action (a toggle, a hover); nothing moves on its own, except the
two exceptions below.

- Durations live in tokens set in `tokens.css`, so one media query covers every component.
  Components read them directly (no component duration tokens) and list the animated
  properties in `transition-property` with a single `transition-duration`.

```css
/* src/tokens/tokens.css */
:root {
  --minnow-motion-duration-short: var(--minnow-scale-duration-120); /* colors */
  --minnow-motion-duration-medium: var(--minnow-scale-duration-200); /* movement, drawing */
  --minnow-motion-easing: var(--minnow-scale-easing-out);
}
@media (prefers-reduced-motion: reduce) {
  :root {
    --minnow-motion-duration-short: var(--minnow-scale-duration-0);
    --minnow-motion-duration-medium: var(--minnow-scale-duration-0);
  }
}
```

- **One exception moves on its own: an indeterminate Progress** (progress.spec.md, decision H).
  Its loop reads `--minnow-motion-duration-loop` (1.5s) through `--minnow-progress-duration`,
  which reduced motion doesn't zero: under `prefers-reduced-motion: reduce` the component stops
  the movement and fades its segment in and out instead (WCAG 2.2.2 counts a loading indicator as
  essential while nothing else can happen; remove it when loading ends).
- **A second exception: a badge's attention motion** (badge.spec.md, decision G, approved
  2026-12-07). Badge's pulse and bounce (`attention`) move because the page asks them to, not
  on a user action. They read `--minnow-motion-duration-loop`, run three times (4.5s), and stop,
  so they need no pause control (WCAG 2.2.2). Under `prefers-reduced-motion: reduce` neither
  moves nor scales: both fade a ring in and out in place, three times.
- Reduced motion uses `0s`, so nothing transitions at all and tests can assert
  `transitionDuration` is `0s`. No component waits for `transitionend`; one that ever does must
  not depend on it firing.
- Motion that would otherwise run on page load is gated to user interaction. Checkbox draws its
  checkmark from `@starting-style` only while hovered or focused.
- Reduce movement, not meaning: a fade or color change may stay; sliding, scaling, and
  parallax should go.
- Components that animate in JavaScript also check
  `matchMedia('(prefers-reduced-motion: reduce)')` and listen for changes.

## 6. Forced colors

In forced-colors mode (for example Windows Contrast themes) the browser replaces colors with
the user's palette.

- Color properties (`color`, `background-color`, `border-color`, `outline-color`, `fill`,
  `stroke`, ...) are forced; `box-shadow` and `text-shadow` compute to `none`
  ([CSS Color Adjustment Level 1](https://www.w3.org/TR/css-color-adjust-1/)).
- The `forced-colors` media feature is Baseline widely available since September 2022
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors)).

### Rules

1. **Tweak, do not redesign.** MDN: authors "should not be using the forced-colors media
   feature to create a separate design"; it is for "small tweaks to improve usability or
   legibility".
2. **Use system colors, through component tokens.** CLAUDE.md section 4 treats system colors as
   the user's palette, not raw values. Inside `@media (forced-colors: active)`, set component
   tokens to system colors; normal rules keep reading tokens. This is the pattern Adobe
   Spectrum CSS uses
   ([checkbox source](https://github.com/adobe/spectrum-css/blob/main/components/checkbox/index.css)).

```css
/* switch.styles.ts */
@media (forced-colors: active) {
  :host {
    --minnow-switch-track-border: ButtonBorder;
    --minnow-switch-thumb-bg: ButtonText;
    --minnow-switch-checked-bg: Highlight;
    --minnow-switch-disabled-color: GrayText;
  }
}
[part='track'] {
  border-style: solid;
  border-width: var(--minnow-switch-track-border-width, var(--minnow-border-width));
  border-color: var(--minnow-switch-track-border, transparent);
}
```

3. **Host-role components need explicit system colors.** "User agents choose system colors
   based on native element semantics, not on added ARIA roles" (MDN). A Branch B component
   (see `docs/guides/shadow-dom-a11y.md`) such as Switch or Tab does not get `ButtonText` /
   `ButtonFace` automatically, so set them.
4. **Never carry state in `box-shadow` or background alone.** Shadows disappear and
   backgrounds are flattened. Add a transparent border, sized by `--minnow-border-width`, that
   becomes visible in forced colors, and show checked/selected with `Highlight` or
   `SelectedItem`. Button does this: `--minnow-button-border-color` is `transparent` normally
   and `ButtonBorder` in forced colors, and a pressed toggle uses `Highlight` / `HighlightText`
   there, because its inner-ring `box-shadow` is removed
   ([Microsoft Edge blog](https://blogs.windows.com/msedgedev/2020/09/17/styling-for-windows-high-contrast-with-new-standards-for-forced-colors/)).
5. **Focus rings use `outline`,** not `box-shadow`, so they survive (same source).
6. **`forced-color-adjust: none` only when we set every color ourselves** on that element:
   "Authors should only use this value when they are themselves adjusting the colors"
   (CSS Color Adjustment Level 1). It also removes text backplates.
7. **Use current keywords:** `Canvas`/`CanvasText`, `ButtonFace`/`ButtonText`/`ButtonBorder`,
   `Field`/`FieldText`, `Highlight`/`HighlightText`, `SelectedItem`/`SelectedItemText`,
   `GrayText`, `LinkText`. Not the deprecated ones such as `Window` or `ThreeDFace`
   ([MDN system-color](https://developer.mozilla.org/en-US/docs/Web/CSS/system-color)).
   `SelectedItem` / `SelectedItemText` support: **verify**.
8. **SVG icons:** use `fill: currentColor` so icons follow the forced text color.

Test with forced colors emulated in Chromium DevTools and with a Windows Contrast theme. Record
results in the spec.

## 7. RTL

- **Logical properties only** (CLAUDE.md section 4): `margin-inline-start`, `padding-block`,
  `inset-inline-end`, `border-start-start-radius`, `inline-size`, `text-align: start`.
  These flip automatically with `dir`.
- **Direction is inherited** from the page (`dir="rtl"` on `<html>` or an ancestor). Shadow
  content inherits it; components do not take a `dir` prop.
- **Things logical properties cannot flip:** transforms, directional icons (chevrons, arrows),
  and gradients. Use `:host(:dir(rtl))`:

```css
:host(:dir(rtl)) [part='chevron'] {
  transform: scaleX(-1);
}
```

`:dir()` support in all target engines: **verify**. Fallback: `:host-context([dir='rtl'])`
is not supported in every engine (**verify**), so do not rely on it.

- **Switch thumb movement:** animate `inset-inline-start` (or translate by a value whose sign
  is set from a direction-aware token) rather than `translateX` with a fixed sign.
- **Keyboard:** in horizontal composite widgets (Tabs, Menu Button with horizontal layout),
  whether Left/Right arrow meaning should flip in RTL is defined per pattern in the
  component spec. Read direction with `getComputedStyle(this).direction` at key time.
- Test every component with `dir="rtl"` in all three engines and include an RTL example in the
  docs page.

## 8. Type roles and variants

### Type roles

A role bundles size, line height, weight, and letter spacing (`--minnow-type-body-md-font-size`,
`-line-height`, `-font-weight`, `-letter-spacing`). Page text uses them through the
`mn-type--<role>` utilities. Components keep inheriting the page's font for control text and use
roles only for secondary text (hints, errors, counts, tooltips), through component tokens
(CLAUDE.md section 4). Full scale and rules: `docs/text-field-type-variant.plan.md`, section 2.

Roles point at the semantic steps (`--minnow-font-size-lg`, `--minnow-font-weight-strong`), and
`var()` resolves where a property is declared. So a theme that sets a step **on `:root`** changes
every role that uses it, but setting a step on a nested element doesn't reach the roles. To
restyle a role in one area, set the role token there:

```css
:root {
  --minnow-font-weight-strong: 700; /* every strong role */
}
.marketing {
  --minnow-type-display-lg-font-size: 4rem; /* one role, one area */
}
```

The same holds for every semantic token that points at a global one: override the semantic token
where you want the change, not the global step under it.

### Variants

A `variant` attribute changes appearance only (CLAUDE.md section 6). Each non-default value is a
`:host([variant='…'])` block that sets tokens, so state rules are written once. Themers restyle a
variant with its component tokens (`--minnow-input-filled-bg`, `--minnow-input-underline-width`),
never by restating states under `::part()`.

## 9. Styling checklist (Stage 6)

- [ ] Only tokens in styles; system colors appear only as token values inside
      `@media (forced-colors: active)`
- [ ] Every structural element has a documented `part`; root is `base`
- [ ] `:host` sets `display` and honors `[hidden]`; font inherited
- [ ] Hover, focus-visible, active, disabled, and pattern states all styled
- [ ] Focus ring uses `outline`, 3:1 contrast
- [ ] Targets at least 24×24 CSS px, via a `--minnow-<name>-min-size` token falling back to
      `--minnow-target-size-min`
- [ ] Forced colors, reduced motion, RTL, and 200% zoom checked
- [ ] Every component token documented with `@cssprop`
