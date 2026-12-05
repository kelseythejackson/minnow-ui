import { css } from 'lit';

/**
 * Styles for minnow-multi-thumb-slider. Every value is a component token falling back to the
 * matching Slider token, then Slider's semantic fallback (spec, decision L; CLAUDE.md section 4).
 *
 * Geometry (spec, Stage 1, measured): the two native ranges are stacked on the rail, each sized
 * to its own sub-range, so its thumb sits where it would on the whole track:
 * - the low input runs from the rail's inline start to the high thumb's limit: its native max is
 *   the high value minus the gap, so its width is `thumb + (rail − thumb) × --_lo-max`;
 * - the high input starts at the low thumb's limit (the low value plus the gap, `--_up-min`)
 *   and runs to the rail's end.
 * A native thumb's centre is `thumb/2 + (width − thumb) × fraction`, which then equals the same
 * point on the whole rail. The inputs ignore the pointer and only their thumbs take it, so both
 * thumbs can be grabbed; pressing the rail elsewhere is handled by the component.
 *
 * The rail draws the track and the fill between the thumbs' centres; the inputs' own tracks are
 * transparent.
 *
 * Layout: the legend is the first row (the label, and the visible values at its end), then the
 * track row (`start`, the rail, `end`), then the hint. The rail is at least 24px tall, a 24 × 24
 * target around each thumb (WCAG 2.5.8), and keeps a minimum inline size (Meter row).
 *
 * Focus: a ring around the focused thumb, which is raised above the other.
 *
 * Disabled: the fill, edges, thumbs' edges, and text take the disabled color.
 *
 * Forced colors: the rail and the inputs opt out of the adjustment and paint system colors: track
 * Canvas with a ButtonText edge, fill and thumbs Highlight with CanvasText edges, disabled
 * GrayText, focus ring Highlight (as Slider).
 *
 * Motion: none (thumbs follow keys and the pointer at once).
 */
export const styles = css`
  :host {
    display: block;
    --_thumb: var(
      --minnow-multi-thumb-slider-thumb-size,
      var(--minnow-slider-thumb-size, var(--minnow-control-size))
    );
    --_track: var(
      --minnow-multi-thumb-slider-track-size,
      var(--minnow-slider-track-size, var(--minnow-space-1))
    );
    --_size: var(
      --minnow-multi-thumb-slider-min-size,
      var(--minnow-slider-min-size, var(--minnow-target-size-min))
    );
    --_gap: var(--minnow-multi-thumb-slider-gap, var(--minnow-slider-gap, var(--minnow-space-2)));
    --_fill-color: var(
      --minnow-multi-thumb-slider-fill,
      var(--minnow-slider-fill, var(--minnow-color-action-bg))
    );
    --_track-color: var(
      --minnow-multi-thumb-slider-track-bg,
      var(--minnow-slider-track-bg, var(--minnow-color-surface-hover))
    );
    --_edge: var(
      --minnow-multi-thumb-slider-track-border-color,
      var(--minnow-slider-track-border-color, var(--minnow-color-border))
    );
    --_thumb-bg: var(
      --minnow-multi-thumb-slider-thumb-bg,
      var(--minnow-slider-thumb-bg, var(--minnow-color-surface))
    );
    --_thumb-edge: var(
      --minnow-multi-thumb-slider-thumb-border-color,
      var(--minnow-slider-thumb-border-color, var(--minnow-color-action-bg))
    );
    --_thumb-edge-width: var(
      --minnow-multi-thumb-slider-thumb-border-width,
      var(--minnow-slider-thumb-border-width, var(--minnow-scale-border-width-2))
    );
    --_fill-direction: to right;
  }

  :host([hidden]) {
    display: none;
  }

  /* Two attribute selectors, so a part's own display rule never shows a hidden part. */
  [part][hidden],
  [hidden] {
    display: none !important;
  }

  :host(:dir(rtl)) {
    --_fill-direction: to left;
  }

  [part='base'] {
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
    min-inline-size: 0;
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    border: 0;
  }

  /* The legend row: the label, and the visible values at its end (as Slider's header). */
  [part='label'] {
    display: flex;
    align-items: baseline;
    font-weight: var(--minnow-font-weight-medium);
    justify-content: space-between;
    gap: var(--_gap);
    box-sizing: border-box;
    inline-size: 100%;
    padding: var(--minnow-space-0);
  }

  [part='value'] {
    margin-inline-start: auto;
    color: var(
      --minnow-multi-thumb-slider-value-fg,
      var(--minnow-slider-value-fg, var(--minnow-color-text))
    );
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  [part='hint'],
  [part='start'],
  [part='end'] {
    color: var(
      --minnow-multi-thumb-slider-hint-fg,
      var(--minnow-slider-hint-fg, var(--minnow-color-text-subtle))
    );
  }

  /*
   * The \`label\` attribute's text: in the legend for its name, not shown. 1px is part of the
   * visually-hidden technique (some screen readers skip a zero-size element), not a theme
   * value, so it has no token (as Copy Button's status).
   */
  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  [part='track'] {
    display: flex;
    align-items: center;
    gap: var(--_gap);
  }

  [part='start'],
  [part='end'] {
    display: inline-flex;
    flex: none;
    align-items: center;
  }

  /* The rail: the whole track's box; the inputs are stacked on it. */
  [part='rail'] {
    position: relative;
    flex: 1;
    min-inline-size: var(
      --minnow-multi-thumb-slider-min-inline-size,
      var(--minnow-slider-min-inline-size, var(--minnow-size-meter))
    );
    block-size: var(--_size);
    touch-action: pan-y;
    cursor: pointer;
  }

  /* The drawn track: an edge, the fill between the thumbs' centres, the unfilled colour. */
  [part='rail']::before {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block-start: calc((var(--_size) - var(--_track)) / 2);
    box-sizing: border-box;
    block-size: var(--_track);
    border: var(--minnow-border-width) solid var(--_edge);
    border-radius: var(--minnow-radius-full);
    background: linear-gradient(
      var(--_fill-direction),
      var(--_track-color) calc(var(--_thumb) / 2 + (100% - var(--_thumb)) * var(--_lo)),
      var(--_fill-color) 0,
      var(--_fill-color) calc(var(--_thumb) / 2 + (100% - var(--_thumb)) * var(--_hi)),
      var(--_track-color) 0
    );
  }

  /* Measures the thumb size in pixels for the pointer math (no part: not public). */
  .thumb-size {
    position: absolute;
    inline-size: var(--_thumb);
    block-size: 0;
    visibility: hidden;
    pointer-events: none;
  }

  [part='lower'],
  [part='upper'] {
    position: absolute;
    inset-block-start: 0;
    box-sizing: border-box;
    block-size: var(--_size);
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    background: none;
    pointer-events: none;
    appearance: none;
    -webkit-appearance: none;
  }

  [part='lower'] {
    inset-inline-start: 0;
    inline-size: calc(var(--_thumb) + (100% - var(--_thumb)) * var(--_lo-max));
  }

  [part='upper'] {
    inset-inline-start: calc((100% - var(--_thumb)) * var(--_up-min));
    inline-size: calc(var(--_thumb) + (100% - var(--_thumb)) * (1 - var(--_up-min)));
  }

  [part='lower']::-webkit-slider-runnable-track,
  [part='upper']::-webkit-slider-runnable-track {
    block-size: var(--_track);
    background: none;
    border: 0;
  }

  [part='lower']::-moz-range-track,
  [part='upper']::-moz-range-track {
    block-size: var(--_track);
    background: none;
    border: 0;
  }

  /* Thumbs take the pointer; centred on the track (WebKit places them at its top edge). */
  [part='lower']::-webkit-slider-thumb,
  [part='upper']::-webkit-slider-thumb {
    box-sizing: border-box;
    inline-size: var(--_thumb);
    block-size: var(--_thumb);
    margin-block-start: calc((var(--_track) - var(--_thumb)) / 2);
    border: var(--_thumb-edge-width) solid var(--_thumb-edge);
    border-radius: var(--minnow-radius-full);
    background: var(--_thumb-bg);
    pointer-events: auto;
    cursor: pointer;
    -webkit-appearance: none;
    appearance: none;
  }

  [part='lower']::-moz-range-thumb,
  [part='upper']::-moz-range-thumb {
    box-sizing: border-box;
    inline-size: var(--_thumb);
    block-size: var(--_thumb);
    border: var(--_thumb-edge-width) solid var(--_thumb-edge);
    border-radius: var(--minnow-radius-full);
    background: var(--_thumb-bg);
    pointer-events: auto;
    cursor: pointer;
  }

  /* Focus: a ring around the focused thumb, not its whole input (APG: around the thumb;
     CLAUDE.md 3.5). The input itself draws no outline. */
  [part='lower'],
  [part='upper'] {
    outline: none;
    --_ring-width: var(
      --minnow-multi-thumb-slider-focus-ring-width,
      var(--minnow-slider-focus-ring-width, var(--minnow-focus-ring-width))
    );
    --_ring-color: var(
      --minnow-multi-thumb-slider-focus-ring-color,
      var(--minnow-slider-focus-ring-color, var(--minnow-focus-ring-color))
    );
    --_ring-offset: var(
      --minnow-multi-thumb-slider-focus-ring-offset,
      var(--minnow-slider-focus-ring-offset, var(--minnow-focus-ring-offset))
    );
  }

  [part='lower']:focus-visible::-webkit-slider-thumb,
  [part='upper']:focus-visible::-webkit-slider-thumb {
    outline: var(--_ring-width) solid var(--_ring-color);
    outline-offset: var(--_ring-offset);
  }

  [part='lower']:focus-visible::-moz-range-thumb,
  [part='upper']:focus-visible::-moz-range-thumb {
    outline: var(--_ring-width) solid var(--_ring-color);
    outline-offset: var(--_ring-offset);
  }

  /* The focused thumb is drawn above the other, so its ring is never hidden. */
  [part='lower']:focus,
  [part='upper']:focus {
    z-index: 1;
  }

  /* Disabled (the shared mixin's state). */
  :host(:state(disabled)) {
    --_disabled: var(
      --minnow-multi-thumb-slider-fg-disabled,
      var(--minnow-slider-fg-disabled, var(--minnow-color-disabled-fg))
    );
    --_fill-color: var(--_disabled);
    --_edge: var(--_disabled);
    --_thumb-edge: var(--_disabled);
  }

  :host(:state(disabled)) [part='base'],
  :host(:state(disabled)) [part='value'],
  :host(:state(disabled)) [part='hint'],
  :host(:state(disabled)) [part='start'],
  :host(:state(disabled)) [part='end'] {
    color: var(--_disabled);
  }

  :host(:state(disabled)) [part='rail'],
  :host(:state(disabled)) [part='lower']::-webkit-slider-thumb,
  :host(:state(disabled)) [part='upper']::-webkit-slider-thumb {
    cursor: default;
  }

  :host(:state(disabled)) [part='lower']::-moz-range-thumb,
  :host(:state(disabled)) [part='upper']::-moz-range-thumb {
    cursor: default;
  }

  @media (forced-colors: active) {
    :host {
      --_track-color: Canvas;
      --_edge: ButtonText;
      --_fill-color: Highlight;
      --_thumb-bg: Highlight;
      --_thumb-edge: CanvasText;
      --minnow-multi-thumb-slider-focus-ring-color: Highlight;
    }

    :host(:state(disabled)) {
      --_fill-color: GrayText;
      --_edge: GrayText;
      --_thumb-bg: GrayText;
      --_thumb-edge: GrayText;
    }

    [part='rail'],
    [part='lower'],
    [part='upper'] {
      forced-color-adjust: none;
      box-shadow: none;
    }
  }
`;
