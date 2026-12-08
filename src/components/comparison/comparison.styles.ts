import { css } from 'lit';

/**
 * Styles for minnow-comparison. Every value is a component token with a semantic fallback
 * (CLAUDE.md section 4), read once into private properties on the host so the forced-colors
 * block can swap them for system colors.
 *
 * Frame: the base is as wide as the before version (`fit-content`, never wider than the host);
 * the after version is laid over it and clipped with `clip-path: inset()` from the start edge to
 * the position (`--_position`, set on the base), so it shows from the divider to the end edge.
 * `inset()` has no logical form, so right-to-left and vertical have their own rules.
 *
 * Range: the native `<input type="range">` covers the frame, transparent, so a press anywhere
 * moves the divider there and drags it. A range puts its thumb's center at
 * `thumb / 2 + (100% − thumb) × value`, so the input overhangs the frame by half a thumb at each
 * end (clipped by the base): the thumb's center then falls exactly on the divider at every
 * position. The thumb is the handle's width along the track and the frame's whole length across
 * it, so touch can grab it anywhere on the line. A vertical range runs top to bottom
 * (`vertical-lr`, `direction: ltr`) in either text direction. `touch-action` leaves the other
 * axis to the page, so a swipe across the divider still scrolls.
 *
 * Divider: a line `--_line` wide with an edge on each side in a contrasting color, so it shows on
 * light and dark pictures (WCAG 1.4.11); the handle sits on it, centered by flexbox (an item wider
 * than its line overflows both sides equally). Neither takes pointer events.
 *
 * Focus: the range has `:focus-visible`; the ring is drawn on the handle (the range is invisible),
 * as an outline in the ring color with an inner ring (`box-shadow`) in a contrasting color, so
 * one of the two keeps 3:1 against any picture. The range's own outline is replaced, not removed
 * (CLAUDE.md 3.5).
 *
 * Captions: in the corners, over the pictures, in the inverse surface colors (4.5:1 whatever is
 * under them); they fade out while their side shows less than 10% (`data-faded`), over
 * `--_motion` (0s under reduced motion, through the global token and here).
 *
 * Forced colors: line, edges, handle, and captions from Canvas / CanvasText, the focus ring
 * Highlight, `box-shadow: none` set directly (CLAUDE.md section 5, Card row); the range keeps
 * transparent colors with `forced-color-adjust: none`.
 */
export const styles = css`
  :host {
    --_line: var(--minnow-comparison-divider-width, var(--minnow-border-width));
    --_line-color: var(--minnow-comparison-divider-color, var(--minnow-color-surface));
    --_edge: var(--minnow-comparison-divider-edge-color, var(--minnow-color-text));
    --_handle: var(--minnow-comparison-handle-size, var(--minnow-target-size-min));
    --_handle-bg: var(--minnow-comparison-handle-bg, var(--minnow-color-surface));
    --_handle-fg: var(--minnow-comparison-handle-fg, var(--minnow-color-text));
    --_label-bg: var(--minnow-comparison-label-bg, var(--minnow-color-surface-inverse));
    --_label-fg: var(--minnow-comparison-label-fg, var(--minnow-color-text-inverse));
    --_ring-color: var(--minnow-comparison-focus-ring-color, var(--minnow-focus-ring-color));
    --_ring-width: var(--minnow-comparison-focus-ring-width, var(--minnow-focus-ring-width));
    --_ring-offset: var(--minnow-comparison-focus-ring-offset, var(--minnow-focus-ring-offset));
    --_ring-inner: var(--minnow-comparison-focus-ring-inner-color, var(--minnow-color-surface));
    --_motion: var(--minnow-comparison-motion-duration, var(--minnow-motion-duration-short));
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    position: relative;
    overflow: hidden;
    isolation: isolate;
    inline-size: fit-content;
    max-inline-size: 100%;
    border-radius: var(--minnow-comparison-radius, var(--minnow-radius-none));
  }

  [part='before'] ::slotted(*) {
    display: block;
    max-inline-size: 100%;
    block-size: auto;
  }

  [part='after'] {
    position: absolute;
    inset: 0;
    clip-path: inset(0 0 0 var(--_position));
  }

  :host(:dir(rtl)) [part='after'] {
    clip-path: inset(0 var(--_position) 0 0);
  }

  :host([orientation='vertical']) [part='after'] {
    clip-path: inset(var(--_position) 0 0 0);
  }

  [part='after'] ::slotted(*) {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
  }

  /* Captions */
  [part='before-label'],
  [part='after-label'] {
    position: absolute;
    z-index: 1;
    inset-block-start: var(--minnow-comparison-label-inset, var(--minnow-space-2));
    padding-block: var(--minnow-comparison-label-padding, var(--minnow-space-1));
    padding-inline: var(--minnow-comparison-label-padding, var(--minnow-space-2));
    border-radius: var(--minnow-comparison-label-radius, var(--minnow-radius-sm));
    background: var(--_label-bg);
    color: var(--_label-fg);
    font-size: var(--minnow-comparison-label-font-size, var(--minnow-type-label-sm-font-size));
    line-height: var(
      --minnow-comparison-label-line-height,
      var(--minnow-type-label-sm-line-height)
    );
    font-weight: var(
      --minnow-comparison-label-font-weight,
      var(--minnow-type-label-sm-font-weight)
    );
    letter-spacing: var(
      --minnow-comparison-label-letter-spacing,
      var(--minnow-type-label-sm-letter-spacing)
    );
    pointer-events: none;
    transition: opacity var(--_motion);
  }

  [part='before-label'][hidden],
  [part='after-label'][hidden] {
    display: none;
  }

  [part='before-label'] {
    inset-inline-start: var(--minnow-comparison-label-inset, var(--minnow-space-2));
  }

  [part='after-label'] {
    inset-inline-end: var(--minnow-comparison-label-inset, var(--minnow-space-2));
  }

  :host([orientation='vertical']) [part='after-label'] {
    inset-block: auto var(--minnow-comparison-label-inset, var(--minnow-space-2));
    inset-inline: var(--minnow-comparison-label-inset, var(--minnow-space-2)) auto;
  }

  [data-faded] {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    [part='before-label'],
    [part='after-label'] {
      transition-duration: 0s;
    }
  }

  /* The range: transparent, over the frame, overhanging by half a thumb at each end. */
  [part='input'] {
    position: absolute;
    z-index: 2;
    inset-block: 0;
    inset-inline: calc(var(--_handle) / -2);
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: ew-resize;
    touch-action: pan-y;
    -webkit-tap-highlight-color: transparent;
    appearance: none;
    -webkit-appearance: none;
  }

  /* Logical insets follow the range's own writing mode: in vertical-lr its inline axis is
     vertical, so the overhang is \`inset-inline\` (top and bottom of the frame). */
  :host([orientation='vertical']) [part='input'] {
    inset-block: 0;
    inset-inline: calc(var(--_handle) / -2);
    writing-mode: vertical-lr;
    direction: ltr;
    cursor: ns-resize;
    touch-action: pan-x;
  }

  [part='input']:focus {
    outline: none;
  }

  [part='input']::-webkit-slider-runnable-track {
    block-size: 100%;
    background: transparent;
  }

  [part='input']::-moz-range-track {
    block-size: 100%;
    background: transparent;
  }

  [part='input']::-webkit-slider-thumb {
    inline-size: var(--_handle);
    block-size: 100%;
    border: 0;
    background: transparent;
    -webkit-appearance: none;
    appearance: none;
  }

  [part='input']::-moz-range-thumb {
    inline-size: var(--_handle);
    block-size: 100%;
    border: 0;
    border-radius: 0;
    background: transparent;
  }

  [part='input']::-moz-range-progress {
    background: transparent;
  }

  /* The divider: a line with a contrasting edge each side, the handle centered on it. */
  [part='divider'] {
    position: absolute;
    z-index: 1;
    inset-block: 0;
    inset-inline-start: var(--_position);
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: content-box;
    inline-size: var(--_line);
    margin-inline-start: calc(var(--_line) / -2 - var(--minnow-border-width));
    border-inline: var(--minnow-border-width) solid var(--_edge);
    background: var(--_line-color);
    pointer-events: none;
  }

  :host([orientation='vertical']) [part='divider'] {
    inset-block: var(--_position) auto;
    inset-inline: 0;
    inline-size: auto;
    block-size: var(--_line);
    margin-inline-start: 0;
    margin-block-start: calc(var(--_line) / -2 - var(--minnow-border-width));
    border-inline: 0;
    border-block: var(--minnow-border-width) solid var(--_edge);
  }

  [part='handle'] {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    inline-size: var(--_handle);
    block-size: var(--_handle);
    border: var(--minnow-border-width) solid var(--_handle-fg);
    border-radius: var(--minnow-radius-full);
    background: var(--_handle-bg);
    color: var(--_handle-fg);
  }

  :host([orientation='vertical']) [part='handle'] svg {
    rotate: 90deg;
  }

  /* Focus: the ring on the handle, two-tone (CLAUDE.md 3.5). */
  [part='input']:focus-visible + [part='divider'] [part='handle'] {
    outline: var(--_ring-width) solid var(--_ring-color);
    outline-offset: var(--_ring-offset);
    box-shadow: 0 0 0 var(--_ring-offset) var(--_ring-inner);
  }

  @media (forced-colors: active) {
    :host {
      --_line-color: CanvasText;
      --_edge: Canvas;
      --_handle-bg: Canvas;
      --_handle-fg: CanvasText;
      --_label-bg: Canvas;
      --_label-fg: CanvasText;
      --_ring-color: Highlight;
    }

    [part='before-label'],
    [part='after-label'] {
      border: var(--minnow-border-width) solid CanvasText;
    }

    [part='handle'],
    [part='input']:focus-visible + [part='divider'] [part='handle'] {
      box-shadow: none;
    }

    [part='input'] {
      forced-color-adjust: none;
    }
  }
`;
