import { css } from 'lit';

/**
 * Styles for minnow-button. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values
 * inside the forced-colors block. Logical properties only.
 *
 * Shape: a raised key. `--minnow-shadow-control` draws an edge below and a highlight inside the
 * top; while pressed (`:active`, or a pressed toggle) the edge collapses to
 * `--minnow-shadow-control-pressed`. The edge is decoration: hover, pressed, and disabled each
 * also change the background, and a pressed toggle adds an inner ring. The minimum block size is
 * `--minnow-size-control-min` (40px), so a button lines up with text fields and selects.
 *
 * Motion: background, border, text colors, and the shadow ease over
 * `--minnow-motion-duration-short`. The motion tokens are 0s under prefers-reduced-motion
 * (src/tokens/tokens.css).
 */
export const styles = css`
  :host {
    display: inline-block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--minnow-button-gap, var(--minnow-space-2));
    box-sizing: border-box;
    min-inline-size: var(--minnow-button-min-size, var(--minnow-size-control-min));
    min-block-size: var(--minnow-button-min-size, var(--minnow-size-control-min));
    margin: var(--minnow-space-0);
    padding-block: var(--minnow-button-padding-block, var(--minnow-space-1));
    padding-inline: var(--minnow-button-padding-inline, var(--minnow-space-4));
    border-width: var(--minnow-button-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-button-border-color, transparent);
    border-radius: var(--minnow-button-radius, var(--minnow-radius-control));
    background-color: var(--minnow-button-bg, var(--minnow-color-action-bg));
    box-shadow: var(--minnow-button-shadow, var(--minnow-shadow-control));
    color: var(--minnow-button-fg, var(--minnow-color-action-fg));
    font: inherit;
    font-weight: var(--minnow-button-font-weight, var(--minnow-font-weight-strong));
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

  /* Hover only on devices that hover, so touch does not leave a sticky hover color. */
  @media (hover: hover) {
    [part='base']:hover {
      background-color: var(--minnow-button-bg-hover, var(--minnow-color-action-bg-hover));
    }
  }

  [part='base']:active {
    background-color: var(--minnow-button-bg-active, var(--minnow-color-action-bg-pressed));
    box-shadow: var(--minnow-button-shadow-active, var(--minnow-shadow-control-pressed));
  }

  /* Pressed toggle: the pressed background, the collapsed edge, and an inner ring, so state is
     not color alone. */
  :host([toggle][pressed]) [part='base'] {
    background-color: var(--minnow-button-bg-pressed, var(--minnow-color-action-bg-pressed));
    box-shadow:
      inset 0 0 0 var(--minnow-button-border-width, var(--minnow-border-width))
        var(--minnow-button-border-color-pressed, var(--minnow-color-action-fg)),
      var(--minnow-button-shadow-active, var(--minnow-shadow-control-pressed));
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

  /* Disabled: own attribute or a disabled ancestor (the inner button carries both). */
  [part='base']:disabled {
    background-color: var(--minnow-button-bg-disabled, var(--minnow-color-disabled-bg));
    color: var(--minnow-button-fg-disabled, var(--minnow-color-disabled-fg));
    box-shadow: none;
    cursor: not-allowed;
  }

  /*
   * Forced colors: the native button already gets ButtonText / ButtonFace. Give it a visible
   * edge, show pressed with Highlight, and use GrayText for disabled. System colors are set only
   * as token values (CLAUDE.md section 4). The key shadow is removed directly, not through a
   * token an author can override (CLAUDE.md section 5, Forced colors row).
   */
  @media (forced-colors: active) {
    :host {
      --minnow-button-border-color: ButtonBorder;
      --minnow-button-fg-disabled: GrayText;
    }

    [part='base'],
    :host([toggle][pressed]) [part='base'] {
      box-shadow: none;
    }

    :host([toggle][pressed]) {
      --minnow-button-bg-pressed: Highlight;
      --minnow-button-fg: HighlightText;
    }
  }
`;
