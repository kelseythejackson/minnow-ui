import { css } from 'lit';

/**
 * Styles for minnow-slider. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties, so the fill grows from the inline start.
 *
 * The slider is a native `<input type="range">` with `appearance: none`; its track and thumb
 * are drawn through the engines' pseudo-elements (`::-webkit-slider-*`, `::-moz-range-*`). The
 * fill is a gradient on the track that stops at the thumb's center: the input sets `--_fill`
 * (0 to 1, the value's place in the range) and the stop is `thumb/2 + (100% − thumb) × fill`.
 *
 * Layout: a header row (label, and the visible value at its end), then the track row
 * (`start`, the input, `end`), then the hint. The input is at least 24px tall, a 24 × 24 target
 * around the thumb (WCAG 2.5.8); its track has a minimum inline size (Meter row).
 *
 * Focus: a ring around the whole slider (the input), on `:focus-visible`.
 *
 * Vertical: the input runs bottom to top (`writing-mode: vertical-lr; direction: rtl`); the
 * fill is drawn upward; `start` sits below the track and `end` above.
 *
 * Forced colors: the input opts out of the adjustment and paints system colors itself: track
 * Canvas with a ButtonText edge, fill and thumb Highlight with a CanvasText thumb edge, disabled
 * GrayText, focus ring Highlight.
 *
 * Motion: none (the thumb follows keys and the pointer at once).
 */
export const styles = css`
  :host {
    display: block;
    --_thumb: var(--minnow-slider-thumb-size, var(--minnow-control-size));
    --_track: var(--minnow-slider-track-size, var(--minnow-space-1));
    --_fill-color: var(--minnow-slider-fill, var(--minnow-color-action-bg));
    --_track-color: var(--minnow-slider-track-bg, var(--minnow-color-surface-hover));
    --_edge: var(--minnow-slider-track-border-color, var(--minnow-color-border));
    --_thumb-bg: var(--minnow-slider-thumb-bg, var(--minnow-color-surface));
    --_thumb-edge: var(--minnow-slider-thumb-border-color, var(--minnow-color-action-bg));
    --_thumb-edge-width: var(
      --minnow-slider-thumb-border-width,
      var(--minnow-scale-border-width-2)
    );
    --_fill-direction: to right;
  }

  :host([hidden]) {
    display: none;
  }

  /* Two attribute selectors, so a part's own display rule never shows a hidden part. */
  [part][hidden] {
    display: none;
  }

  :host(:dir(rtl)) {
    --_fill-direction: to left;
  }

  :host([orientation='vertical']) {
    --_fill-direction: to top;
  }

  [part='base'] {
    display: flex;
    flex-direction: column;
    gap: var(--minnow-slider-gap, var(--minnow-space-2));
  }

  [part='header'] {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--minnow-slider-gap, var(--minnow-space-2));
  }

  [part='label'] {
    font-weight: var(--minnow-font-weight-medium);
  }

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

  [part='value'] {
    margin-inline-start: auto;
    color: var(--minnow-slider-value-fg, var(--minnow-color-text));
    font-variant-numeric: tabular-nums;
  }

  [part='track'] {
    display: flex;
    align-items: center;
    gap: var(--minnow-slider-gap, var(--minnow-space-2));
  }

  [part='start'],
  [part='end'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    color: var(--minnow-slider-hint-fg, var(--minnow-color-text-subtle));
  }

  [part='hint'] {
    color: var(--minnow-slider-hint-fg, var(--minnow-color-text-subtle));
  }

  /* The native input, drawn by Minnow. */
  [part='input'] {
    flex: 1;
    box-sizing: border-box;
    min-inline-size: var(--minnow-slider-min-inline-size, var(--minnow-size-meter));
    block-size: var(--minnow-slider-min-size, var(--minnow-target-size-min));
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    background: none;
    border-radius: var(--minnow-radius-full);
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
  }

  /* Track: an edge, the fill up to the thumb's center, then the unfilled color. */
  [part='input']::-webkit-slider-runnable-track {
    box-sizing: border-box;
    block-size: var(--_track);
    border: var(--minnow-border-width) solid var(--_edge);
    border-radius: var(--minnow-radius-full);
    background: linear-gradient(
      var(--_fill-direction),
      var(--_fill-color) calc(var(--_thumb) / 2 + (100% - var(--_thumb)) * var(--_fill)),
      var(--_track-color) 0
    );
  }

  [part='input']::-moz-range-track {
    box-sizing: border-box;
    block-size: var(--_track);
    border: var(--minnow-border-width) solid var(--_edge);
    border-radius: var(--minnow-radius-full);
    background: linear-gradient(
      var(--_fill-direction),
      var(--_fill-color) calc(var(--_thumb) / 2 + (100% - var(--_thumb)) * var(--_fill)),
      var(--_track-color) 0
    );
  }

  /* Thumb: centered on the track (WebKit places it at the track's top edge). */
  [part='input']::-webkit-slider-thumb {
    box-sizing: border-box;
    inline-size: var(--_thumb);
    block-size: var(--_thumb);
    margin-block-start: calc((var(--_track) - var(--_thumb)) / 2 - var(--minnow-border-width));
    border: var(--_thumb-edge-width) solid var(--_thumb-edge);
    border-radius: var(--minnow-radius-full);
    background: var(--_thumb-bg);
    -webkit-appearance: none;
    appearance: none;
  }

  [part='input']::-moz-range-thumb {
    box-sizing: border-box;
    inline-size: var(--_thumb);
    block-size: var(--_thumb);
    border: var(--_thumb-edge-width) solid var(--_thumb-edge);
    border-radius: var(--minnow-radius-full);
    background: var(--_thumb-bg);
  }

  /* Vertical: the input's inline axis runs bottom to top. */
  :host([orientation='vertical']) [part='track'] {
    flex-direction: column-reverse;
    align-items: start;
  }

  :host([orientation='vertical']) [part='input'] {
    flex: none;
    writing-mode: vertical-lr;
    direction: rtl;
    min-inline-size: var(--minnow-slider-vertical-block-size, var(--minnow-size-meter));
    inline-size: var(--minnow-slider-vertical-block-size, var(--minnow-size-meter));
    block-size: var(--minnow-slider-min-size, var(--minnow-target-size-min));
  }

  /* In a vertical writing mode the block axis is horizontal: the thumb's centering margin above
     still applies, and Chromium puts the track at the block start, so center it in the 24px box. */
  :host([orientation='vertical']) [part='input']::-webkit-slider-runnable-track {
    margin-block-start: calc(
      (var(--minnow-slider-min-size, var(--minnow-target-size-min)) - var(--_track)) / 2
    );
  }

  /* Focus: a ring around the slider (CLAUDE.md 3.5). */
  [part='input']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-slider-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-slider-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-slider-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='input']:focus:not(:focus-visible) {
    outline-style: none;
  }

  :host(:state(disabled)) {
    --_fill-color: var(--minnow-slider-fg-disabled, var(--minnow-color-disabled-fg));
    --_edge: var(--minnow-slider-fg-disabled, var(--minnow-color-disabled-fg));
    --_thumb-edge: var(--minnow-slider-fg-disabled, var(--minnow-color-disabled-fg));
  }

  :host(:state(disabled)) [part='input'] {
    cursor: default;
  }

  :host(:state(disabled)) [part='base'] {
    color: var(--minnow-slider-fg-disabled, var(--minnow-color-disabled-fg));
  }

  :host(:state(disabled)) [part='value'],
  :host(:state(disabled)) [part='hint'],
  :host(:state(disabled)) [part='start'],
  :host(:state(disabled)) [part='end'] {
    color: var(--minnow-slider-fg-disabled, var(--minnow-color-disabled-fg));
  }

  @media (forced-colors: active) {
    :host {
      --_track-color: Canvas;
      --_edge: ButtonText;
      --_fill-color: Highlight;
      --_thumb-bg: Highlight;
      --_thumb-edge: CanvasText;
      --minnow-slider-focus-ring-color: Highlight;
    }

    :host(:state(disabled)) {
      --_fill-color: GrayText;
      --_edge: GrayText;
      --_thumb-bg: GrayText;
      --_thumb-edge: GrayText;
    }

    [part='input'] {
      forced-color-adjust: none;
      box-shadow: none;
    }
  }
`;
