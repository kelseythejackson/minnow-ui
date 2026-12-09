import { css } from 'lit';

/**
 * Styles for minnow-progress. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only.
 *
 * Bar: Meter's layout and track (the label on its own row; the bar and the value text below it,
 * side by side), with an action-colored fill (decision I). Ring: an inline row of the ring, the
 * label, and the value text; two SVG circles, the fill's dash its share of the circle.
 *
 * Motion (decision H): a determinate fill eases over the short duration (0s under reduced
 * motion, from the tokens). Indeterminate, the bar sweeps a segment from the inline start to the
 * end and the ring turns an arc, one loop per `--minnow-progress-duration`; under reduced motion
 * nothing moves, and the same segment or arc fades in and out instead. These are the one
 * animation that runs without a user action (docs/guides/theming.md, section 5).
 *
 * Forced colors: backgrounds are removed in this mode, so the fill opts out of the adjustment and
 * paints `CanvasText` itself; the bar keeps a `CanvasText` border; the ring's track is `GrayText`.
 */
export const styles = css`
  :host {
    --_fill: var(--minnow-progress-fill, var(--minnow-color-action-bg));
    --_track-bg: var(--minnow-progress-track-bg, var(--minnow-color-surface-hover));
    --_track-border: var(--minnow-progress-track-border, var(--minnow-color-border));
    --_ring-track: var(--_track-bg);
    --_ring-size: var(--minnow-progress-ring-size, var(--minnow-control-size));
    --_ring-width: var(--minnow-progress-ring-width, var(--minnow-border-width-strong));
    --_duration: var(--minnow-progress-duration, var(--minnow-motion-duration-loop));
    /* +1 sweeps toward the right; -1 in right-to-left, so the segment leaves the inline start. */
    --_dir: 1;
    display: block;
  }

  :host(:dir(rtl)) {
    --_dir: -1;
  }

  :host([shape='ring']) {
    display: inline-block;
    vertical-align: middle;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    position: relative;
    display: grid;
    /* As Meter: the value text takes at most 40% of the width and wraps; a layout proportion. */
    grid-template-columns: 1fr fit-content(40%);
    align-items: center;
    column-gap: var(--minnow-progress-gap, var(--minnow-space-2));
    row-gap: var(--minnow-progress-gap, var(--minnow-space-1));
  }

  [part='label'] {
    grid-column: 1 / -1;
    font-weight: var(--minnow-font-weight-medium);
  }

  :host([shape='ring']) [part='base'] {
    display: flex;
    align-items: center;
    gap: var(--minnow-progress-gap, var(--minnow-space-2));
  }

  /* Ring: the indicator first, then the label and the value text beside it. */
  :host([shape='ring']) .ring {
    order: -1;
  }

  [part='label'][hidden] {
    display: none;
  }

  /* ------------------------------------------------------------ bar */

  [part='track'] {
    box-sizing: border-box;
    position: relative;
    /* As Meter: a drawn bar has no width of its own, so it would collapse in a shrink-to-fit box. */
    min-inline-size: var(--minnow-progress-min-inline-size, var(--minnow-size-meter));
    block-size: var(--minnow-progress-block-size, var(--minnow-space-2));
    overflow: hidden;
    border: var(--minnow-border-width) solid var(--_track-border);
    border-radius: var(--minnow-progress-radius, var(--minnow-radius-full));
    background-color: var(--_track-bg);
  }

  div[part='fill'] {
    block-size: 100%;
    inline-size: calc(var(--_value, 0) * 1%);
    background-color: var(--_fill);
    transition-property: inline-size;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  /* Indeterminate: a segment, 40% of the track, sweeps from just before the inline start to
     just past the end (translate percentages are the segment's own width: 100% / 40% = 250%). */
  :host(:state(indeterminate)) div[part='fill'] {
    inline-size: 40%;
    border-radius: inherit;
    transition: none;
    animation: minnow-progress-sweep var(--_duration) linear infinite;
  }

  @keyframes minnow-progress-sweep {
    from {
      translate: calc(var(--_dir) * -100%) 0;
    }
    to {
      translate: calc(var(--_dir) * 250%) 0;
    }
  }

  /* ----------------------------------------------------------- ring */

  .ring {
    display: block;
    flex: none;
    inline-size: var(--_ring-size);
    block-size: var(--_ring-size);
    /* The fill starts at the top. */
    rotate: -90deg;
    overflow: visible;
  }

  /* Right-to-left: the fill runs counter-clockwise from the top. */
  :host(:dir(rtl)) .ring {
    scale: -1 1;
    rotate: 90deg;
  }

  circle {
    cx: 50%;
    cy: 50%;
    /* 50% is half the side of a square box (the normalized diagonal); inset by half a stroke. */
    r: calc(50% - var(--_ring-width) / 2);
    fill: none;
    stroke-width: var(--_ring-width);
  }

  circle[part='track'] {
    stroke: var(--_ring-track);
  }

  circle[part='fill'] {
    stroke: var(--_fill);
    stroke-linecap: round;
    stroke-dasharray: calc(var(--_value, 0) * 1px) 100px;
    transition-property: stroke-dasharray;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  /* At 0 the round cap would still draw a dot, so the fill shows only above 0 (any value above 0
     gives 1). */
  circle[part='fill'] {
    stroke-opacity: clamp(0, var(--_value, 0) * 1000, 1);
  }

  :host(:state(indeterminate)) circle[part='fill'] {
    stroke-dasharray: 25px 100px;
    stroke-opacity: 1;
    transition: none;
  }

  :host(:state(indeterminate)) .ring {
    animation: minnow-progress-turn var(--_duration) linear infinite;
  }

  :host(:state(indeterminate):dir(rtl)) .ring {
    animation-direction: reverse;
  }

  @keyframes minnow-progress-turn {
    from {
      rotate: -90deg;
    }
    to {
      rotate: 270deg;
    }
  }

  [part='value'] {
    font-variant-numeric: tabular-nums;
  }

  /* --------------------------------------------------------- hidden */

  /* The native progress bar stays in the accessibility tree but out of sight (decision B), with
     Meter's rule for native controls (CLAUDE.md section 5); 1px is part of the technique. */
  [part='native'] {
    appearance: none;
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    border: none;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* hide-label: the label stays the accessible name but isn't shown (CLAUDE.md section 6, Labels). */
  :host([hide-label]) [part='label'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Reduced motion (decision H): nothing moves; the segment and the arc stay at the inline start
     (the ring's at the top) and fade in and out. */
  @media (prefers-reduced-motion: reduce) {
    :host(:state(indeterminate)) div[part='fill'],
    :host(:state(indeterminate)) .ring {
      translate: none;
      animation: minnow-progress-fade var(--_duration) ease-in-out infinite alternate;
    }

    :host(:state(indeterminate):dir(rtl)) .ring {
      animation-direction: alternate;
    }
  }

  @keyframes minnow-progress-fade {
    from {
      opacity: 1;
    }
    to {
      opacity: 0.4;
    }
  }

  @media (forced-colors: active) {
    :host {
      --_track-border: CanvasText;
      --_fill: CanvasText;
      --_ring-track: GrayText;
    }

    div[part='fill'],
    .ring {
      forced-color-adjust: none;
    }
  }
`;
