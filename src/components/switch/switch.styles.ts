import { css } from 'lit';

/**
 * Styles for minnow-switch. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values
 * inside the forced-colors block. Logical properties only.
 *
 * State styling uses custom states set through `ElementInternals`: `:state(checked)` and
 * `:state(disabled)` (which also covers `<fieldset disabled>`). On and off differ by more than
 * colour: the thumb sits at inline-start when off and inline-end when on, so it moves to the
 * other side in RTL.
 *
 * Motion: the thumb slides between the ends over `--minnow-motion-duration-medium` (a
 * logical margin, so it slides the right way in RTL), and the track's fill and border ease
 * over `--minnow-motion-duration-short`. The motion tokens are 0s under
 * prefers-reduced-motion (src/tokens/tokens.css).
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
    grid-template-areas: 'track label';
    align-items: center;
    column-gap: var(--minnow-switch-gap, var(--minnow-space-2));
    box-sizing: border-box;
    min-inline-size: var(--minnow-switch-min-size, var(--minnow-target-size-min));
    min-block-size: var(--minnow-switch-min-size, var(--minnow-target-size-min));
    color: var(--minnow-switch-fg, var(--minnow-color-text));
    cursor: pointer;
  }

  [part='track'] {
    grid-area: track;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    box-sizing: border-box;
    inline-size: var(--minnow-switch-track-inline-size, var(--minnow-size-switch-inline));
    block-size: var(--minnow-switch-track-block-size, var(--minnow-size-switch-block));
    /* Keeps the thumb off the border at both ends, as it is above and below. */
    padding-inline: var(--minnow-switch-border-width, var(--minnow-border-width));
    border-width: var(--minnow-switch-border-width, var(--minnow-border-width));
    border-style: solid;
    border-color: var(--minnow-switch-border-color, var(--minnow-color-border));
    border-radius: var(--minnow-switch-radius, var(--minnow-radius-full));
    background-color: var(--minnow-switch-track-bg, var(--minnow-color-surface));
    transition-property: background-color, border-color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='thumb'] {
    flex: none;
    inline-size: var(--minnow-switch-thumb-size, var(--minnow-size-switch-thumb));
    block-size: var(--minnow-switch-thumb-size, var(--minnow-size-switch-thumb));
    margin-inline-start: var(--minnow-space-0);
    border-radius: var(--minnow-switch-radius, var(--minnow-radius-full));
    background-color: var(--minnow-switch-thumb-bg, var(--minnow-color-border));
    transition-property: margin-inline-start, background-color;
    transition-duration: var(--minnow-motion-duration-medium);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='label'] {
    grid-area: label;
  }

  /* On: the thumb moves to inline-end (left in RTL) and the track fills. */
  :host(:state(checked)) [part='track'] {
    border-color: var(--minnow-switch-track-bg-checked, var(--minnow-color-action-bg));
    background-color: var(--minnow-switch-track-bg-checked, var(--minnow-color-action-bg));
  }

  /* Travel = track width minus the thumb, both borders, and both inline paddings. */
  :host(:state(checked)) [part='thumb'] {
    margin-inline-start: calc(
      var(--minnow-switch-track-inline-size, var(--minnow-size-switch-inline)) - var(
          --minnow-switch-thumb-size,
          var(--minnow-size-switch-thumb)
        ) -
        4 * var(--minnow-switch-border-width, var(--minnow-border-width))
    );
    background-color: var(--minnow-switch-thumb-bg-checked, var(--minnow-color-action-fg));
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
    [part='base']:hover [part='track'] {
      border-color: var(--minnow-switch-border-color-hover, var(--minnow-color-action-bg));
    }

    :host(:state(checked)) [part='base']:hover [part='track'] {
      border-color: var(
        --minnow-switch-track-bg-checked-hover,
        var(--minnow-color-action-bg-hover)
      );
      background-color: var(
        --minnow-switch-track-bg-checked-hover,
        var(--minnow-color-action-bg-hover)
      );
    }
  }

  /* Focus: the host is the focus target; the ring goes around track and label. */
  :host(:focus-visible) {
    outline-style: solid;
    outline-width: var(--minnow-switch-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-switch-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-switch-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  :host(:focus:not(:focus-visible)) {
    outline-style: none;
  }

  /* Disabled: own attribute or a disabled ancestor. After the on and hover rules, so it wins. */
  :host(:state(disabled)) [part='base'] {
    color: var(--minnow-switch-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: not-allowed;
  }

  :host(:state(disabled)) [part='track'],
  :host(:state(disabled)) [part='base']:hover [part='track'] {
    border-color: var(--minnow-switch-fg-disabled, var(--minnow-color-disabled-fg));
    background-color: var(--minnow-switch-bg-disabled, var(--minnow-color-disabled-bg));
  }

  :host(:state(disabled)) [part='thumb'] {
    background-color: var(--minnow-switch-fg-disabled, var(--minnow-color-disabled-fg));
  }

  /*
   * Forced colors: browsers give an ARIA role no system colors, so set them all. The track has
   * a ButtonText edge; the thumb is ButtonText on Canvas when off and HighlightText on
   * Highlight when on; disabled uses GrayText. The thumb's position still shows the state.
   * System colors are set only as token values (CLAUDE.md section 4).
   */
  @media (forced-colors: active) {
    :host {
      --minnow-switch-border-color: ButtonText;
      --minnow-switch-border-color-hover: ButtonText;
      --minnow-switch-track-bg: Canvas;
      --minnow-switch-track-bg-checked: Highlight;
      --minnow-switch-track-bg-checked-hover: Highlight;
      --minnow-switch-thumb-bg: ButtonText;
      --minnow-switch-thumb-bg-checked: HighlightText;
      --minnow-switch-bg-disabled: Canvas;
      --minnow-switch-fg-disabled: GrayText;
    }
  }
`;
