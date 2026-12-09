import { css } from 'lit';

/**
 * Styles for minnow-button. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values
 * inside the forced-colors block. Logical properties only.
 *
 * Variants (decision 11): each sets private `--_minnow-button-tone-*` properties to its solid
 * tone tokens (default: neutral, the dark button; primary: the action color; success, warning,
 * danger: the status hues), so the component tokens (`--minnow-button-bg`, ...) still win.
 *
 * Sizes (decision 12): each sets private `--_minnow-button-size-*` properties (block size, inline
 * and block padding, gap, font size). `m` (the default) is 40px and inherits the page's font size;
 * `small`, `medium`, and `large` are the same as `s`, `m`, and `l`. `xs` is the 24px target floor.
 * The text's line height is the label role's (`--minnow-type-label-md-line-height`, 1.25), not
 * the page's, as a native button resets it: an inherited body line height (1.65 on the docs site)
 * made `xs` 30px and `s` 33px. `xs` has no block padding, so its 12px text fits in 24px.
 *
 * Shape: flat, with no shadow by default (`--minnow-button-shadow` and
 * `--minnow-button-shadow-active` are hooks for themes that want one). Hover, pressed, and
 * disabled each change the background, and a pressed toggle also turns its border into an inner
 * ring, so state is not color alone. The minimum block size comes from the size
 * (`--minnow-size-control-min`, 40px, at `m`), so a default button lines up with text fields.
 *
 * Motion: background, border, text colors, and the shadow ease over
 * `--minnow-motion-duration-short`. The motion tokens are 0s under prefers-reduced-motion
 * (src/tokens/tokens.css).
 */
export const styles = css`
  :host {
    display: inline-block;
    --_minnow-button-tone-bg: var(--minnow-color-neutral-solid-bg);
    --_minnow-button-tone-bg-hover: var(--minnow-color-neutral-solid-bg-hover);
    --_minnow-button-tone-bg-pressed: var(--minnow-color-neutral-solid-bg-pressed);
    --_minnow-button-tone-fg: var(--minnow-color-neutral-solid-fg);
    /* Pressed toggle text and the :active fill: the variant's, unless the quiet look sets them. */
    --_minnow-button-tone-fg-pressed: var(--minnow-button-fg, var(--_minnow-button-tone-fg));
    --_minnow-button-tone-bg-active: var(--_minnow-button-tone-bg-pressed);
    --_minnow-button-size-block: var(--minnow-size-control-min);
    --_minnow-button-size-padding-inline: var(--minnow-space-4);
    --_minnow-button-size-padding-block: var(--minnow-space-1);
    --_minnow-button-size-gap: var(--minnow-space-2);
    /* initial at m: the var() below is then invalid, so font-size inherits the page's. */
    --_minnow-button-size-font-size: initial;
  }

  :host([variant='primary']) {
    --_minnow-button-tone-bg: var(--minnow-color-action-bg);
    --_minnow-button-tone-bg-hover: var(--minnow-color-action-bg-hover);
    --_minnow-button-tone-bg-pressed: var(--minnow-color-action-bg-pressed);
    --_minnow-button-tone-fg: var(--minnow-color-action-fg);
  }

  :host([variant='success']) {
    --_minnow-button-tone-bg: var(--minnow-color-success-solid-bg);
    --_minnow-button-tone-bg-hover: var(--minnow-color-success-solid-bg-hover);
    --_minnow-button-tone-bg-pressed: var(--minnow-color-success-solid-bg-pressed);
    --_minnow-button-tone-fg: var(--minnow-color-success-solid-fg);
  }

  :host([variant='warning']) {
    --_minnow-button-tone-bg: var(--minnow-color-warning-solid-bg);
    --_minnow-button-tone-bg-hover: var(--minnow-color-warning-solid-bg-hover);
    --_minnow-button-tone-bg-pressed: var(--minnow-color-warning-solid-bg-pressed);
    --_minnow-button-tone-fg: var(--minnow-color-warning-solid-fg);
  }

  :host([variant='danger']) {
    --_minnow-button-tone-bg: var(--minnow-color-danger-solid-bg);
    --_minnow-button-tone-bg-hover: var(--minnow-color-danger-solid-bg-hover);
    --_minnow-button-tone-bg-pressed: var(--minnow-color-danger-solid-bg-pressed);
    --_minnow-button-tone-fg: var(--minnow-color-danger-solid-fg);
  }

  /*
   * Quiet (toolbar.spec.md decision M): a button with no variant inside a <minnow-toolbar> (the
   * toolbar hook sets :state(in-toolbar)). No fill at rest, the hover background on hover, a
   * pressed toggle in the solid action colors (decision N), icons in the subtle text color. An
   * explicit variant keeps its own look. Declared before the sizes so a size attribute wins.
   */
  :host(:state(in-toolbar):not([variant])) {
    --_minnow-button-tone-bg: transparent;
    --_minnow-button-tone-bg-hover: var(--minnow-color-surface-hover);
    --_minnow-button-tone-bg-active: var(--minnow-color-border-subtle);
    --_minnow-button-tone-bg-pressed: var(--minnow-color-action-bg);
    --_minnow-button-tone-fg: var(--minnow-color-text);
    --_minnow-button-tone-fg-pressed: var(--minnow-color-action-fg);
    --_minnow-button-size-padding-inline: var(--minnow-space-3);
  }

  :host([size='xs']) {
    --_minnow-button-size-block: var(--minnow-size-control-xs);
    --_minnow-button-size-padding-inline: var(--minnow-space-2);
    /* 12px text at a 1.25 line height and a 1px border leave no room for padding in 24px. */
    --_minnow-button-size-padding-block: var(--minnow-space-0);
    --_minnow-button-size-gap: var(--minnow-space-1);
    --_minnow-button-size-font-size: var(--minnow-font-size-xs);
  }

  :host([size='s']),
  :host([size='small']) {
    --_minnow-button-size-block: var(--minnow-size-control-sm);
    --_minnow-button-size-padding-inline: var(--minnow-space-3);
    --_minnow-button-size-gap: var(--minnow-space-1);
    --_minnow-button-size-font-size: var(--minnow-font-size-sm);
  }

  :host([size='l']),
  :host([size='large']) {
    --_minnow-button-size-block: var(--minnow-size-control-lg);
    --_minnow-button-size-padding-inline: var(--minnow-space-5);
    --_minnow-button-size-font-size: var(--minnow-font-size-lg);
  }

  :host([size='xl']) {
    --_minnow-button-size-block: var(--minnow-size-control-xl);
    --_minnow-button-size-padding-inline: var(--minnow-space-6);
    --_minnow-button-size-gap: var(--minnow-space-3);
    --_minnow-button-size-font-size: var(--minnow-font-size-xl);
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--minnow-button-gap, var(--_minnow-button-size-gap));
    box-sizing: border-box;
    min-inline-size: var(--minnow-button-min-size, var(--_minnow-button-size-block));
    min-block-size: var(--minnow-button-min-size, var(--_minnow-button-size-block));
    margin: var(--minnow-space-0);
    padding-block: var(--minnow-button-padding-block, var(--_minnow-button-size-padding-block));
    padding-inline: var(--minnow-button-padding-inline, var(--_minnow-button-size-padding-inline));
    border-width: var(--minnow-button-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-button-border-color, transparent);
    border-radius: var(--minnow-button-radius, var(--minnow-radius-button));
    background-color: var(--minnow-button-bg, var(--_minnow-button-tone-bg));
    box-shadow: var(--minnow-button-shadow, none);
    color: var(--minnow-button-fg, var(--_minnow-button-tone-fg));
    font: inherit;
    font-size: var(--minnow-button-font-size, var(--_minnow-button-size-font-size));
    line-height: var(--minnow-button-line-height, var(--minnow-type-label-md-line-height));
    font-weight: var(--minnow-button-font-weight, var(--minnow-font-weight-medium));
    letter-spacing: inherit;
    text-align: center;
    cursor: pointer;
    transition-property: background-color, border-color, color, box-shadow;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='start'],
  [part='label'],
  [part='end'] {
    display: inline-flex;
    align-items: center;
  }

  [part='start'][hidden],
  [part='end'][hidden] {
    display: none;
  }

  /* Pill: fully rounded ends, whatever the radius token says (the attribute is the explicit
     request). */
  :host([pill]) [part='base'] {
    border-radius: var(--minnow-radius-full);
  }

  /* Hover only on devices that hover, so touch does not leave a sticky hover color. */
  @media (hover: hover) {
    [part='base']:hover {
      background-color: var(--minnow-button-bg-hover, var(--_minnow-button-tone-bg-hover));
    }
  }

  [part='base']:active {
    background-color: var(--minnow-button-bg-active, var(--_minnow-button-tone-bg-active));
    box-shadow: var(--minnow-button-shadow-active, none);
  }

  /* Pressed toggle: the pressed background and an inner ring (the border, which every button has
     at the same width, so nothing moves), so state is not color alone. */
  :host([toggle][pressed]) [part='base'] {
    border-color: var(--minnow-button-border-color-pressed, var(--_minnow-button-tone-fg));
    background-color: var(--minnow-button-bg-pressed, var(--_minnow-button-tone-bg-pressed));
    box-shadow: var(--minnow-button-shadow-active, none);
    color: var(--minnow-button-fg-pressed, var(--_minnow-button-tone-fg-pressed));
  }

  /* A quiet pressed toggle is a solid fill: its ring is the fill's own color (no inner ring). */
  :host(:state(in-toolbar):not([variant])[toggle][pressed]) [part='base'] {
    border-color: var(--minnow-button-border-color-pressed, var(--_minnow-button-tone-bg-pressed));
  }

  /* Quiet icons (the start and end slots) are the subtle text color, except on a pressed fill and
     when disabled, where they follow the text. */
  :host(:state(in-toolbar):not([variant]):not([toggle][pressed]))
    [part='base']:not(:disabled)
    :is([part='start'], [part='end']) {
    color: var(--minnow-color-text-subtle);
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='base']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-button-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-button-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-button-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='base']:focus:not(:focus-visible) {
    outline-style: none;
  }

  /* Disabled: own attribute or a disabled ancestor (the inner button carries both). The second
     selector outranks the pressed rule above (0,4,0), so a disabled pressed toggle looks disabled
     instead of showing the pressed fill under disabled text (1.19:1, found in the 2026-12-05
     audit). It keeps its inner ring, in the disabled text color, so pressed still shows. */
  [part='base']:disabled,
  :host([toggle][pressed]) [part='base']:disabled {
    background-color: var(--minnow-button-bg-disabled, var(--minnow-color-disabled-bg));
    color: var(--minnow-button-fg-disabled, var(--minnow-color-disabled-fg));
    box-shadow: none;
    cursor: not-allowed;
  }

  :host([toggle][pressed]) [part='base']:disabled {
    border-color: var(--minnow-button-fg-disabled, var(--minnow-color-disabled-fg));
  }

  /*
   * Forced colors: the native button already gets ButtonText / ButtonFace. Give it a visible
   * edge, show pressed with Highlight, and use GrayText on ButtonFace for disabled (a disabled
 * pressed toggle too, with a GrayText ring, not Highlight). System colors are set only
   * as token values (CLAUDE.md section 4). The key shadow is removed directly, not through a
   * token an author can override (CLAUDE.md section 5, Forced colors row).
   */
  @media (forced-colors: active) {
    :host {
      --minnow-button-border-color: ButtonBorder;
      --minnow-button-bg-disabled: ButtonFace;
      --minnow-button-fg-disabled: GrayText;
    }

    [part='base'],
    :host([toggle][pressed]) [part='base'] {
      box-shadow: none;
    }

    :host([toggle][pressed]) {
      --minnow-button-bg-pressed: Highlight;
      --minnow-button-fg: HighlightText;
      --minnow-button-fg-pressed: HighlightText;
    }

    /* Quiet icons follow the forced text color. */
    :host(:state(in-toolbar)) [part='base'] :is([part='start'], [part='end']) {
      color: inherit;
    }
  }
`;
