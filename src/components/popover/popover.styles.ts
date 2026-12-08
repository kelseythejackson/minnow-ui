import { css } from 'lit';

/**
 * Styles for minnow-popover. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4; values and contrast in popover.visual.md).
 * Positioning comes from `anchoredPopupStyles` (src/internal/anchored-popup.ts), applied before
 * these styles; this file adds the offset, the size caps (amendment V1), and the panel itself.
 *
 * The host stays in the page next to its trigger but draws nothing there: the panel is a
 * popover in the top layer, so the host is `display: contents`.
 *
 * Motion: the panel fades in and out over `--minnow-popover-motion-duration`, which falls back to
 * `--minnow-motion-duration-short` (0s under reduced motion). No movement. `overlay` and
 * `display` are transitioned so the fade shows on close where the engine supports it (CLAUDE.md
 * section 5, Toast row: Firefox closes at once).
 */
export const styles = css`
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    --_minnow-popover-padding: var(--minnow-popover-padding, var(--minnow-space-4));
    --_minnow-popover-ring-color: var(
      --minnow-popover-focus-ring-color,
      var(--minnow-focus-ring-color)
    );
    box-sizing: border-box;
    flex-direction: column;
    /* Amendment V1: never wider than the viewport less the page margin on each side. */
    max-inline-size: min(
      var(--minnow-popover-max-inline-size, var(--minnow-popup-max-inline-size)),
      100vw - 2 * var(--minnow-space-4)
    );
    /* In a position-area, 100% is the space on the panel's side; the body scrolls past it. */
    max-block-size: min(
      var(--minnow-popover-max-block-size, var(--minnow-popup-max-block-size)),
      100%
    );
    overflow: hidden;
    padding: 0;
    border-style: solid;
    border-width: var(--minnow-popover-border-width, var(--minnow-border-width));
    border-color: var(--minnow-popover-border-color, var(--minnow-color-border));
    border-radius: var(--minnow-popover-radius, var(--minnow-radius-popup));
    background-color: var(--minnow-popover-bg, var(--minnow-color-surface-raised));
    color: var(--minnow-popover-fg, var(--minnow-color-text));
    box-shadow: var(--minnow-popover-shadow, var(--minnow-shadow-raised));
    font: inherit;
    letter-spacing: inherit;
    overflow-wrap: break-word;
    outline: none;
    opacity: 1;
    transition-property: opacity, overlay, display;
    transition-duration: var(--minnow-popover-motion-duration, var(--minnow-motion-duration-short));
    transition-timing-function: var(--minnow-motion-easing);
    transition-behavior: allow-discrete;
  }

  [part='base']:popover-open {
    display: flex;
  }

  [part='base']:not(:popover-open) {
    opacity: 0;
  }

  @starting-style {
    [part='base']:popover-open {
      opacity: 0;
    }
  }

  /*
   * Amendment V1: the panel is centered on the trigger, and the engines shift a centered panel
   * that would cross the viewport's edge back inside it (anchor-center). Insetting the cross axis
   * of the position area by the page margin keeps it that far from the edge.
   */
  [part='base'][data-placement^='block'] {
    inset-inline: var(--minnow-space-4);
  }

  [part='base'][data-placement^='inline'] {
    inset-block: var(--minnow-space-4);
  }

  /* The gap from the trigger, on the anchor side; flipping swaps it with the panel. */
  [part='base'][data-placement='block-start'] {
    margin-block-end: var(--minnow-popover-offset, var(--minnow-space-1));
  }

  [part='base'][data-placement='block-end'] {
    margin-block-start: var(--minnow-popover-offset, var(--minnow-space-1));
  }

  [part='base'][data-placement='inline-start'] {
    margin-inline-end: var(--minnow-popover-offset, var(--minnow-space-1));
  }

  [part='base'][data-placement='inline-end'] {
    margin-inline-start: var(--minnow-popover-offset, var(--minnow-space-1));
  }

  /* The panel's own ring (decision E's last fallback), outside its edge, on the page. */
  [part='base']:focus-visible {
    outline: var(--minnow-focus-ring-width) solid var(--_minnow-popover-ring-color);
    outline-offset: var(--minnow-focus-ring-offset);
  }

  [part='header'] {
    flex: none;
    padding-block: var(--_minnow-popover-padding) 0;
    padding-inline: var(--_minnow-popover-padding);
  }

  [part='header'][hidden] {
    display: none;
  }

  /* The heading is the author's element: only the browser's margins are removed (Dialog). */
  [part='header'] ::slotted(*) {
    margin: 0;
  }

  [part='body'] {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow: auto;
    padding: var(--_minnow-popover-padding);
  }

  [part='header']:not([hidden]) + [part='body'] {
    padding-block-start: var(--minnow-popover-gap, var(--minnow-space-2));
  }

  /* A scrolling body with nothing focusable is a Tab stop (scroll-region.ts); ring inside it. */
  [part='body']:focus {
    outline: none;
  }

  [part='body']:focus-visible {
    outline: var(--minnow-focus-ring-width) solid var(--_minnow-popover-ring-color);
    outline-offset: calc(-1 * var(--minnow-focus-ring-width));
  }

  @media (forced-colors: active) {
    [part='base'] {
      --minnow-popover-bg: Canvas;
      --minnow-popover-fg: CanvasText;
      --minnow-popover-border-color: CanvasText;
      --minnow-popover-focus-ring-color: Highlight;
      /* Set directly, not through a token (CLAUDE.md section 5, Forced colors). */
      box-shadow: none;
    }
  }
`;
