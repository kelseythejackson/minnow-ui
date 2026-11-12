# Theming

This guide expands CLAUDE.md section 4. It does not override it. If anything here seems to
conflict with CLAUDE.md, CLAUDE.md wins: flag the conflict instead of picking a side.

Token values below are placeholders (see `docs/decisions.md`, decision 6). The names and the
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
  --minnow-color-gray-900: #1b1b1f;
  --minnow-color-blue-600: #2453d6;
  --minnow-color-blue-700: #1c43b3;
  --minnow-scale-space-8: 0.5rem;
  --minnow-scale-radius-4: 0.25rem;
  --minnow-scale-outline-width-2: 2px;

  /* Semantic */
  --minnow-color-action-bg: var(--minnow-color-blue-600);
  --minnow-color-action-bg-hover: var(--minnow-color-blue-700);
  --minnow-color-action-fg: var(--minnow-color-gray-0);
  --minnow-color-text: var(--minnow-color-gray-900);
  --minnow-space-2: var(--minnow-scale-space-8);
  --minnow-radius-md: var(--minnow-scale-radius-4);
  --minnow-focus-ring-width: var(--minnow-scale-outline-width-2);
}
```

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
    border-radius: var(--minnow-button-radius, var(--minnow-radius-md));
  }
`;
```

Components never reference global tokens directly. Going through a semantic token is what lets
a theme change "the action color" in one place.

Custom properties inherit through shadow boundaries, which is why tokens work as the primary
theming API without any piercing selector.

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

Themers own contrast for the values they choose. Minnow verifies contrast and 24×24 target
size only for its own defaults (CLAUDE.md section 3.6).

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
| Disabled       | `:host([disabled])`                                       |
| Pattern states | `:host([checked])`, `:host([open])`, `:host(:state(...))` |

Focus indicator, using `outline` (which survives forced-colors mode, see section 6):

```css
[part='base']:focus-visible {
  outline: var(--minnow-focus-ring-width) solid var(--minnow-focus-ring-color);
  outline-offset: 2px;
}
```

Wrap hover styles in `@media (hover: hover)` only when a sticky hover state would mislead on
touch devices.

## 5. Reduced motion

CLAUDE.md section 3.6 requires `prefers-reduced-motion` support.

- Put durations in tokens (`--minnow-motion-duration-short`, `-medium`) and set them in
  `tokens.css`, so one media query covers every component:

```css
/* src/tokens/tokens.css */
:root {
  --minnow-motion-duration-short: 120ms;
  --minnow-motion-duration-medium: 240ms;
}
@media (prefers-reduced-motion: reduce) {
  :root {
    --minnow-motion-duration-short: 0.01ms;
    --minnow-motion-duration-medium: 0.01ms;
  }
}
```

- Use a near-zero duration rather than `none` so `transitionend` and `animationend` still fire
  and state logic that waits for them does not hang.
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
  border: 1px solid var(--minnow-switch-track-border, transparent);
}
```

3. **Host-role components need explicit system colors.** "User agents choose system colors
   based on native element semantics, not on added ARIA roles" (MDN). A Branch B component
   (see `docs/shadow-dom-a11y.md`) such as Switch or Tab does not get `ButtonText` /
   `ButtonFace` automatically, so set them.
4. **Never carry state in `box-shadow` or background alone.** Shadows disappear and
   backgrounds are flattened. Add a transparent border or outline that becomes visible in
   forced colors, and show checked/selected with `Highlight` or `SelectedItem`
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

## 8. Styling checklist (Stage 6)

- [ ] Only tokens in styles; system colors appear only as token values inside
      `@media (forced-colors: active)`
- [ ] Every structural element has a documented `part`; root is `base`
- [ ] `:host` sets `display` and honors `[hidden]`; font inherited
- [ ] Hover, focus-visible, active, disabled, and pattern states all styled
- [ ] Focus ring uses `outline`, 3:1 contrast
- [ ] Targets at least 24×24 CSS px
- [ ] Forced colors, reduced motion, RTL, and 200% zoom checked
- [ ] Every component token documented with `@cssprop`
