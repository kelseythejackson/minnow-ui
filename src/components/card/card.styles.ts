import { css } from 'lit';

/**
 * Styles for minnow-card. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only, so the card mirrors in RTL.
 *
 * Layout: a column of heading, media, body, and actions. Media is moved to the top visually
 * (`order`) and bleeds to the card's edges; it stays after the heading in the DOM, so screen
 * readers and Tab reach the heading first. Actions sit at the bottom, so cards of different
 * lengths in a grid line up. Empty sections are `hidden` and take no space.
 *
 * Docs recipe support: `:host` is `position: relative`, so a stretched `::after` on the author's
 * heading link (light DOM) covers the whole card. Nothing in the shadow root is positioned or
 * clips, so the author's raised body and actions stay above that area.
 *
 * Reduced motion: Card has no transitions or animations; the docs recipe's hover uses motion
 * tokens, which are 0s under prefers-reduced-motion.
 *
 * Forced colors: the edge becomes `CanvasText` and the shadow is removed (the border carries the
 * edge); text and links keep the system colors the browser gives them.
 */
export const styles = css`
  :host {
    display: block;
    position: relative;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: flex;
    flex-direction: column;
    gap: var(--minnow-card-gap, var(--minnow-space-3));
    box-sizing: border-box;
    block-size: 100%;
    padding: var(--minnow-card-padding, var(--minnow-space-6));
    border-style: solid;
    border-width: var(--minnow-card-border-width, var(--minnow-border-width));
    border-color: var(--minnow-card-border-color, var(--minnow-color-border-subtle));
    border-radius: var(--minnow-card-radius, var(--minnow-radius-panel));
    background-color: var(--minnow-card-bg, var(--minnow-color-surface));
    color: var(--minnow-card-fg, var(--minnow-color-text));
    box-shadow: var(--minnow-card-shadow, none);
  }

  [part='heading'],
  [part='media'],
  [part='body'],
  [part='actions'] {
    min-inline-size: var(--minnow-space-0);
  }

  /* Empty sections take no space (and no gap). Beats each part's own display. */
  [part][hidden] {
    display: none;
  }

  /* The author's heading keeps its own level and size; only the browser's margins go. */
  [part='heading'] ::slotted(*) {
    margin: var(--minnow-space-0);
  }

  /* Media first visually, edge to edge: it cancels the card's padding on three sides. */
  [part='media'] {
    order: -1;
    margin-block-start: calc(-1 * var(--minnow-card-padding, var(--minnow-space-6)));
    margin-inline: calc(-1 * var(--minnow-card-padding, var(--minnow-space-6)));
    /* Inside the card's border, so the inner corner is the radius minus the border. */
    border-start-start-radius: calc(
      var(--minnow-card-radius, var(--minnow-radius-panel)) - var(
          --minnow-card-border-width,
          var(--minnow-border-width)
        )
    );
    border-start-end-radius: calc(
      var(--minnow-card-radius, var(--minnow-radius-panel)) - var(
          --minnow-card-border-width,
          var(--minnow-border-width)
        )
    );
    overflow: hidden;
  }

  [part='media'] ::slotted(*) {
    display: block;
    inline-size: 100%;
    max-inline-size: 100%;
    block-size: auto;
  }

  [part='body'] ::slotted(:first-child) {
    margin-block-start: var(--minnow-space-0);
  }

  [part='body'] ::slotted(:last-child) {
    margin-block-end: var(--minnow-space-0);
  }

  [part='actions'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--minnow-card-gap, var(--minnow-space-3));
    margin-block-start: auto;
  }

  /*
   * Focus ring (feed.spec.md, decision H): a card is focusable in a <minnow-feed> (or when an
   * author adds tabindex), and a focused article must show where the reader is (CLAUDE.md 3.5).
   * Drawn on the base so it follows the card's corners. Only on :focus-visible, so a click that
   * focuses a card shows no ring.
   */
  :host(:focus-visible) {
    outline: none;
  }

  :host(:focus-visible) [part='base'] {
    outline-style: solid;
    outline-width: var(--minnow-card-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-card-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-card-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  @media (forced-colors: active) {
    :host {
      --minnow-card-border-color: CanvasText;
      --minnow-card-focus-ring-color: Highlight;
    }

    /*
     * CSS Color Adjustment computes box-shadow to none here, and Chromium and Firefox do so, but
     * WebKit keeps an author's --minnow-card-shadow (measured, Stage 6). Removed directly, so no
     * token value can bring it back; the border carries the edge.
     */
    [part='base'] {
      box-shadow: none;
    }
  }
`;
