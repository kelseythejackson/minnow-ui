import { css } from 'lit';

/**
 * Styles for minnow-toast (toast.visual.md). Every value is a component token with a semantic
 * fallback from src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token
 * values inside the forced-colors block, and `box-shadow: none` is set directly there. Logical
 * properties only.
 *
 * Layout: a grid of icon, message, and close button on the first row, the actions under the
 * message. The icon's box and the close button are centered on the first line of text: both take
 * the first line's line height (the heading's when there is one, else the message's, which
 * inherits the page's), so `1lh` is that line (visual spec, assumption 5).
 *
 * Tones: each variant sets private `--_minnow-toast-tone-*` properties to its semantic tone tokens
 * (Alert's rule); the component tokens win over them. Neutral (no variant) uses the raised surface.
 *
 * Close button: transparent with the × in the text color; hover and pressed fill it with the text
 * color and draw the × in the background (amendment V1, Tag's remove button).
 *
 * Motion: a shown toast slides in from the region's edge (`--_minnow-toast-enter-offset`, set by
 * the region per placement) and fades in; a closing one fades out, then takes no space. Both run
 * over the motion tokens, which reduced motion sets to 0 (amendment V2). Nothing waits for
 * `transitionend`.
 */
export const styles = css`
  :host {
    --_minnow-toast-tone-bg: var(--minnow-color-surface-raised);
    --_minnow-toast-tone-fg: var(--minnow-color-text);
    --_minnow-toast-tone-border: var(--minnow-color-border);
    --_minnow-toast-tone-icon: var(--minnow-color-text);
    display: block;
    transition-property: opacity, translate, display;
    transition-duration: var(--minnow-toast-motion-duration, var(--minnow-motion-duration-medium));
    transition-timing-function: var(--minnow-motion-easing);
    transition-behavior: allow-discrete;
  }

  :host(:not([open])),
  :host(:state(queued)),
  :host([hidden]) {
    display: none;
    opacity: 0;
  }

  @starting-style {
    :host([open]) {
      opacity: 0;
      translate: 0 var(--_minnow-toast-enter-offset, var(--minnow-space-4));
    }
  }

  :host([variant='info']) {
    --_minnow-toast-tone-bg: var(--minnow-color-info-bg);
    --_minnow-toast-tone-fg: var(--minnow-color-info-fg);
    --_minnow-toast-tone-border: var(--minnow-color-info-border);
    --_minnow-toast-tone-icon: var(--minnow-color-info-icon);
  }

  :host([variant='success']) {
    --_minnow-toast-tone-bg: var(--minnow-color-success-bg);
    --_minnow-toast-tone-fg: var(--minnow-color-success-fg);
    --_minnow-toast-tone-border: var(--minnow-color-success-border);
    --_minnow-toast-tone-icon: var(--minnow-color-success-icon);
  }

  :host([variant='warning']) {
    --_minnow-toast-tone-bg: var(--minnow-color-warning-bg);
    --_minnow-toast-tone-fg: var(--minnow-color-warning-fg);
    --_minnow-toast-tone-border: var(--minnow-color-warning-border);
    --_minnow-toast-tone-icon: var(--minnow-color-warning-icon);
  }

  :host([variant='danger']) {
    --_minnow-toast-tone-bg: var(--minnow-color-danger-bg);
    --_minnow-toast-tone-fg: var(--minnow-color-danger-fg);
    --_minnow-toast-tone-border: var(--minnow-color-danger-border);
    --_minnow-toast-tone-icon: var(--minnow-color-danger-icon);
  }

  [part='base'] {
    --_minnow-toast-bg: var(--minnow-toast-bg, var(--_minnow-toast-tone-bg));
    --_minnow-toast-fg: var(--minnow-toast-fg, var(--_minnow-toast-tone-fg));
    --_minnow-toast-gap: var(--minnow-toast-gap, var(--minnow-space-3));
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'message close'
      'actions .';
    align-items: start;
    column-gap: var(--_minnow-toast-gap);
    box-sizing: border-box;
    padding: var(--minnow-toast-padding, var(--minnow-space-4));
    border: var(--minnow-border-width) solid
      var(--minnow-toast-border-color, var(--_minnow-toast-tone-border));
    border-radius: var(--minnow-toast-radius, var(--minnow-radius-panel));
    background-color: var(--_minnow-toast-bg);
    color: var(--_minnow-toast-fg);
    box-shadow: var(--minnow-toast-shadow, var(--minnow-shadow-raised));
  }

  [part='base'][data-icon] {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'icon message close'
      '. actions .';
  }

  /* The first line is the heading's when there is one. */
  [part='base'][data-heading] [part='icon'],
  [part='base'][data-heading] [part='close'] {
    line-height: var(--minnow-toast-heading-line-height, var(--minnow-type-label-md-line-height));
  }

  [part='icon'] {
    grid-area: icon;
    display: inline-grid;
    place-items: center;
    block-size: 1lh;
    color: var(--minnow-toast-icon-color, var(--_minnow-toast-tone-icon));
  }

  [part='icon'] svg,
  [part='icon'] ::slotted(svg) {
    display: block;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  [part='message'] {
    grid-area: message;
    display: flex;
    flex-direction: column;
    gap: var(--minnow-space-1);
    min-inline-size: var(--minnow-space-0);
    /* A long word wraps instead of widening the toast (reflow, WCAG 1.4.10). */
    overflow-wrap: anywhere;
  }

  [part='heading'] {
    font-size: var(--minnow-toast-heading-font-size, var(--minnow-type-label-md-font-size));
    line-height: var(--minnow-toast-heading-line-height, var(--minnow-type-label-md-line-height));
    font-weight: var(--minnow-toast-heading-font-weight, var(--minnow-type-label-md-font-weight));
    letter-spacing: var(
      --minnow-toast-heading-letter-spacing,
      var(--minnow-type-label-md-letter-spacing)
    );
  }

  [part='actions'] {
    grid-area: actions;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--minnow-space-2);
    margin-block-start: var(--_minnow-toast-gap);
  }

  [part='close'] {
    --_minnow-toast-close-size: max(
      var(--minnow-toast-close-size, var(--minnow-target-size-min)),
      var(--minnow-target-size-min)
    );
    grid-area: close;
    display: inline-grid;
    place-items: center;
    box-sizing: border-box;
    inline-size: var(--_minnow-toast-close-size);
    block-size: var(--_minnow-toast-close-size);
    /* Centered on the first line; pulled into the inline-end padding (visual spec, assumption 6). */
    margin-block-start: calc((1lh - var(--_minnow-toast-close-size)) / 2);
    margin-inline-end: calc(-1 * var(--minnow-space-1));
    padding: 0;
    border: 0;
    border-radius: var(--minnow-radius-button);
    background-color: transparent;
    color: var(--minnow-toast-close-color, var(--_minnow-toast-fg));
    font: inherit;
    line-height: inherit;
    cursor: pointer;
    appearance: none;
    transition-property: background-color, color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='close'] svg {
    display: block;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  /* Hover only on devices that hover, so touch doesn't leave a sticky fill. */
  @media (hover: hover) {
    [part='close']:hover {
      background-color: var(--minnow-toast-close-bg-hover, var(--_minnow-toast-fg));
      color: var(--minnow-toast-close-color-hover, var(--_minnow-toast-bg));
    }
  }

  [part='close']:active {
    background-color: var(--minnow-toast-close-bg-hover, var(--_minnow-toast-fg));
    color: var(--minnow-toast-close-color-hover, var(--_minnow-toast-bg));
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='close']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-focus-ring-width);
    outline-color: var(--minnow-toast-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-focus-ring-offset);
  }

  [part='close']:focus:not(:focus-visible) {
    outline-style: none;
  }

  [hidden] {
    display: none;
  }

  /*
   * Forced colors, after the tone blocks: tones collapse to Canvas / CanvasText; the icon shape
   * carries the tone. The × is ButtonText, its hover Highlight / HighlightText. The shadow is
   * removed directly, not through a token (CLAUDE.md section 5, Forced colors).
   */
  @media (forced-colors: active) {
    :host {
      --minnow-toast-bg: Canvas;
      --minnow-toast-fg: CanvasText;
      --minnow-toast-border-color: CanvasText;
      --minnow-toast-icon-color: CanvasText;
      --minnow-toast-close-color: ButtonText;
      --minnow-toast-close-bg-hover: Highlight;
      --minnow-toast-close-color-hover: HighlightText;
    }

    [part='base'] {
      box-shadow: none;
    }
  }
`;

/**
 * `minnow-toast-region`: the host takes no space; its shadow `<section popover>` is the region,
 * fixed to a corner or edge of the viewport, `--minnow-toast-region-inset` from it, and as wide as
 * a toast. Below 40em (the utilities' `sm` breakpoint) it spans the viewport minus the insets at
 * the top or bottom (visual spec, section 4.1). The browser's popover look (border, padding,
 * background, centering) is reset. The newest toast is last in the DOM and drawn last, so at bottom
 * placements it is nearest the edge.
 */
export const regionStyles = css`
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    --_minnow-toast-region-inset: var(--minnow-toast-region-inset, var(--minnow-space-4));
    /* Toasts slide in from the region's edge: up from below at bottom placements. */
    --_minnow-toast-enter-offset: var(--minnow-space-4);
    position: fixed;
    inset: auto;
    box-sizing: border-box;
    inline-size: min(
      var(--minnow-toast-inline-size, var(--minnow-size-toast)),
      100% - 2 * var(--_minnow-toast-region-inset)
    );
    block-size: auto;
    max-block-size: none;
    margin: 0;
    padding: 0;
    border: 0;
    overflow: visible;
    background: transparent;
    color: inherit;
    /* Stays in the top layer while its last toast fades out, where the engine supports it. */
    transition-property: display, overlay;
    transition-duration: var(--minnow-toast-motion-duration, var(--minnow-motion-duration-medium));
    transition-behavior: allow-discrete;
  }

  [part='base']:popover-open {
    display: flex;
    flex-direction: column;
    gap: var(--minnow-toast-region-gap, var(--minnow-space-2));
  }

  [part='base'][data-block='bottom'] {
    inset-block-end: var(--_minnow-toast-region-inset);
  }

  [part='base'][data-block='top'] {
    --_minnow-toast-enter-offset: calc(-1 * var(--minnow-space-4));
    inset-block-start: var(--_minnow-toast-region-inset);
  }

  [part='base'][data-inline='start'] {
    inset-inline-start: var(--_minnow-toast-region-inset);
  }

  [part='base'][data-inline='end'] {
    inset-inline-end: var(--_minnow-toast-region-inset);
  }

  [part='base'][data-inline='center'] {
    inset-inline: 0;
    margin-inline: auto;
  }

  /* Narrow layout: every placement spans the width at its edge. */
  @media (width < 40em) {
    [part='base'][data-inline] {
      inset-inline: var(--_minnow-toast-region-inset);
      inline-size: auto;
      margin-inline: 0;
    }
  }
`;
