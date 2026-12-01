import { css } from 'lit';

/**
 * Styles for minnow-checkbox. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values
 * inside the forced-colors block. Logical properties only.
 *
 * State styling uses custom states set through `ElementInternals` (`:state(checked)`,
 * `:state(indeterminate)`, `:state(disabled)`); `disabled` also covers `<fieldset disabled>`.
 *
 * The native input is the box (`appearance: none`); the checkmark or dash is an SVG layered
 * over it in the same grid area, drawn with `currentColor` so forced colors keep it visible.
 *
 * Motion: the box's fill and border ease over `--minnow-motion-duration-short`, and the
 * checkmark draws in over `--minnow-motion-duration-medium` (a stroke-dashoffset transition
 * started from `@starting-style`, since the mark goes from display: none; only while hovered
 * or focused, so nothing animates on page load). The motion tokens
 * are 0s under prefers-reduced-motion (src/tokens/tokens.css), so the mark simply appears.
 */
export const styles = css`
  :host {
    display: inline-block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: inline-grid;
    grid-template-areas: 'control label';
    align-items: center;
    column-gap: var(--minnow-checkbox-gap, var(--minnow-space-2));
    box-sizing: border-box;
    min-inline-size: var(--minnow-checkbox-min-size, var(--minnow-target-size-min));
    min-block-size: var(--minnow-checkbox-min-size, var(--minnow-target-size-min));
    color: var(--minnow-checkbox-fg, var(--minnow-color-text));
    cursor: pointer;
  }

  [part='control'],
  [part='indicator'] {
    grid-area: control;
    justify-self: center;
    inline-size: var(--minnow-checkbox-size, var(--minnow-control-size));
    block-size: var(--minnow-checkbox-size, var(--minnow-control-size));
  }

  [part='control'] {
    appearance: none;
    box-sizing: border-box;
    margin: var(--minnow-space-0);
    border-width: var(--minnow-checkbox-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-checkbox-border-color, var(--minnow-color-border));
    border-radius: var(--minnow-checkbox-radius, var(--minnow-radius-box));
    background-color: var(--minnow-checkbox-bg, var(--minnow-color-surface));
    cursor: inherit;
    transition-property: background-color, border-color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  /* Clicks pass through the indicator to the input. */
  [part='indicator'] {
    display: block;
    pointer-events: none;
    color: var(--minnow-checkbox-indicator-color, var(--minnow-color-action-fg));
  }

  [part='indicator'] svg {
    display: block;
    inline-size: inherit;
    block-size: inherit;
    forced-color-adjust: auto;
  }

  [part='label'] {
    grid-area: label;
  }

  /* Indicator: checkmark when checked, dash when indeterminate (which takes precedence). */
  .check,
  .dash {
    display: none;
  }

  :host(:state(checked)) .check {
    display: inline;
  }

  /* The checkmark's path is about 13.5 units long; a 14-unit dash hides it completely. */
  .check {
    stroke-dasharray: 14;
    stroke-dashoffset: 0;
    transition-property: stroke-dashoffset;
    transition-duration: var(--minnow-motion-duration-medium);
    transition-timing-function: var(--minnow-motion-easing);
  }

  /*
   * Draw only while the user is acting on it (pointer over it or keyboard focus inside), so a
   * checkbox that renders already checked does not animate on page load.
   */
  @starting-style {
    :host(:state(checked)) [part='base']:is(:hover, :focus-within) .check {
      stroke-dashoffset: 14;
    }
  }

  :host(:state(indeterminate)) .check {
    display: none;
  }

  :host(:state(indeterminate)) .dash {
    display: inline;
  }

  :host(:state(checked)) [part='control'],
  :host(:state(indeterminate)) [part='control'] {
    border-color: var(--minnow-checkbox-bg-checked, var(--minnow-color-action-bg));
    background-color: var(--minnow-checkbox-bg-checked, var(--minnow-color-action-bg));
  }

  /* Hover only on devices that hover, so touch does not leave a sticky hover color. */
  /* hide-label: the label stays the accessible name but isn't shown (CLAUDE.md section 6, Labels).
     1px is part of the visually-hidden technique, not a theme value (as Copy Button's status). */
  :host([hide-label]) [part='label'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (hover: hover) {
    [part='base']:hover [part='control'] {
      border-color: var(--minnow-checkbox-border-color-hover, var(--minnow-color-action-bg));
    }

    :host(:state(checked)) [part='base']:hover [part='control'],
    :host(:state(indeterminate)) [part='base']:hover [part='control'] {
      border-color: var(--minnow-checkbox-bg-checked-hover, var(--minnow-color-action-bg-hover));
      background-color: var(
        --minnow-checkbox-bg-checked-hover,
        var(--minnow-color-action-bg-hover)
      );
    }
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='control']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-checkbox-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-checkbox-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-checkbox-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='control']:focus:not(:focus-visible) {
    outline-style: none;
  }

  /* Disabled: own attribute or a disabled ancestor. After the checked rules, so it wins. */
  :host(:state(disabled)) [part='base'] {
    color: var(--minnow-checkbox-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: not-allowed;
  }

  :host(:state(disabled)) [part='control'],
  :host(:state(disabled)) [part='base']:hover [part='control'] {
    border-color: var(--minnow-checkbox-border-color-disabled, var(--minnow-color-disabled-fg));
    background-color: var(--minnow-checkbox-bg-disabled, var(--minnow-color-disabled-bg));
  }

  :host(:state(disabled)) [part='indicator'] {
    color: var(--minnow-checkbox-fg-disabled, var(--minnow-color-disabled-fg));
  }

  /*
   * Forced colors: give the box a ButtonText edge on Canvas, draw the indicator in CanvasText
   * (checked keeps the Canvas background, so state is shown by the mark, not by fill), and use
   * GrayText for disabled. System colors are set only as token values (CLAUDE.md section 4).
   */
  @media (forced-colors: active) {
    :host {
      --minnow-checkbox-border-color: ButtonText;
      --minnow-checkbox-border-color-hover: ButtonText;
      --minnow-checkbox-bg: Canvas;
      --minnow-checkbox-bg-checked: Canvas;
      --minnow-checkbox-bg-checked-hover: Canvas;
      --minnow-checkbox-indicator-color: CanvasText;
      --minnow-checkbox-border-color-disabled: GrayText;
      --minnow-checkbox-bg-disabled: Canvas;
      --minnow-checkbox-fg-disabled: GrayText;
    }

    /* The checked rule paints the border with the checked background; keep the edge. */
    :host(:state(checked):not(:state(disabled))) [part='control'],
    :host(:state(indeterminate):not(:state(disabled))) [part='control'] {
      border-color: var(--minnow-checkbox-border-color);
    }
  }
`;
