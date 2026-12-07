import { css } from 'lit';

/**
 * Styles for `<minnow-tag>` (tag.spec.md, Tokens, with amendments V1–V3; tag.visual.md). Every value
 * is a component token with a semantic fallback from src/tokens/tokens.css (CLAUDE.md section 4);
 * system colors appear only as token values inside the forced-colors block. Logical properties only.
 *
 * Tones (decision H): each `variant` block sets the private `--_minnow-tag-tone-*` properties to
 * its status tokens, so the component tokens (`--minnow-tag-bg`, ...) still win. Unset is neutral.
 *
 * Shape: a pill at least 24px tall (its radius half the minimum height, so wrapped text sits in a
 * rounded box) (`min-block-size`, so extra text spacing grows it, WCAG 1.4.12)
 * with a 1px edge and no shadow. The text's line height is the label role's, not the page's
 * (CLAUDE.md section 5, Button sizes). A removable tag has no inline-end padding: the 24×24 remove
 * circle is its end cap, pulled over the edge by the edge's width so the tag stays 24px tall.
 *
 * Remove button: transparent with the × in the text color; hover and pressed fill it with the
 * text color and draw the × in the tag's background (amendment V1). The fill eases over
 * `--minnow-motion-duration-short`, which is 0s under prefers-reduced-motion.
 */
export const styles = css`
  :host {
    display: inline-flex;
    max-inline-size: 100%;
    vertical-align: middle;
    --_minnow-tag-tone-bg: var(--minnow-color-surface-raised);
    --_minnow-tag-tone-fg: var(--minnow-color-text);
    --_minnow-tag-tone-border: var(--minnow-color-border);
  }

  :host([hidden]) {
    display: none;
  }

  :host([variant='info']) {
    --_minnow-tag-tone-bg: var(--minnow-color-info-bg);
    --_minnow-tag-tone-fg: var(--minnow-color-info-fg);
    --_minnow-tag-tone-border: var(--minnow-color-info-border);
  }

  :host([variant='success']) {
    --_minnow-tag-tone-bg: var(--minnow-color-success-bg);
    --_minnow-tag-tone-fg: var(--minnow-color-success-fg);
    --_minnow-tag-tone-border: var(--minnow-color-success-border);
  }

  :host([variant='warning']) {
    --_minnow-tag-tone-bg: var(--minnow-color-warning-bg);
    --_minnow-tag-tone-fg: var(--minnow-color-warning-fg);
    --_minnow-tag-tone-border: var(--minnow-color-warning-border);
  }

  :host([variant='danger']) {
    --_minnow-tag-tone-bg: var(--minnow-color-danger-bg);
    --_minnow-tag-tone-fg: var(--minnow-color-danger-fg);
    --_minnow-tag-tone-border: var(--minnow-color-danger-border);
  }

  [part='base'] {
    --_minnow-tag-bg: var(--minnow-tag-bg, var(--_minnow-tag-tone-bg));
    --_minnow-tag-fg: var(--minnow-tag-fg, var(--_minnow-tag-tone-fg));
    --_minnow-tag-border-width: var(--minnow-tag-border-width, var(--minnow-border-width));
    display: inline-flex;
    align-items: center;
    gap: var(--minnow-tag-gap, var(--minnow-space-1));
    box-sizing: border-box;
    min-inline-size: 0;
    max-inline-size: 100%;
    min-block-size: var(--minnow-tag-min-block-size, var(--minnow-size-control-xs));
    padding-inline: var(--minnow-tag-padding-inline, var(--minnow-space-2));
    border: var(--_minnow-tag-border-width) solid
      var(--minnow-tag-border-color, var(--_minnow-tag-tone-border));
    /* Half the minimum height: a pill on one line, a rounded box when the text wraps, so wrapped
       lines don't run into round ends (Stage 6; radius-full clipped them). */
    border-radius: var(
      --minnow-tag-radius,
      calc(var(--minnow-tag-min-block-size, var(--minnow-size-control-xs)) / 2)
    );
    background-color: var(--_minnow-tag-bg);
    color: var(--_minnow-tag-fg);
    font-size: var(--minnow-tag-font-size, var(--minnow-type-label-sm-font-size));
    line-height: var(--minnow-tag-line-height, var(--minnow-type-label-sm-line-height));
    font-weight: var(--minnow-tag-font-weight, var(--minnow-type-label-sm-font-weight));
    letter-spacing: var(--minnow-tag-letter-spacing, var(--minnow-type-label-sm-letter-spacing));
  }

  :host([removable]) [part='base'] {
    padding-inline-end: 0;
  }

  [part='start'] {
    display: inline-flex;
    align-items: center;
    flex: none;
  }

  [part='start'][hidden] {
    display: none;
  }

  /* A label longer than the row wraps inside the tag (reflow, WCAG 1.4.10). */
  [part='label'] {
    min-inline-size: 0;
    padding-block: calc(var(--minnow-space-1) / 2);
    overflow-wrap: anywhere;
  }

  [part='remove'] {
    --_minnow-tag-remove-size: max(
      var(--minnow-tag-remove-size, var(--minnow-size-control-xs)),
      var(--minnow-size-control-xs)
    );
    display: inline-grid;
    place-items: center;
    flex: none;
    box-sizing: border-box;
    inline-size: var(--_minnow-tag-remove-size);
    block-size: var(--_minnow-tag-remove-size);
    margin-block: calc(-1 * var(--_minnow-tag-border-width));
    margin-inline: 0 calc(-1 * var(--_minnow-tag-border-width));
    padding: 0;
    border: 0;
    border-radius: var(--minnow-tag-remove-radius, var(--minnow-radius-full));
    background-color: transparent;
    color: var(--minnow-tag-remove-color, var(--_minnow-tag-fg));
    font: inherit;
    cursor: pointer;
    appearance: none;
    transition-property: background-color, color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  [part='remove-icon'] {
    inline-size: var(--minnow-size-icon-inline);
    block-size: var(--minnow-size-icon-inline);
  }

  /* Hover only on devices that hover, so touch doesn't leave a sticky fill. */
  @media (hover: hover) {
    [part='remove']:hover:not(:disabled) {
      background-color: var(--minnow-tag-remove-bg-hover, var(--_minnow-tag-fg));
      color: var(--minnow-tag-remove-color-hover, var(--_minnow-tag-bg));
    }
  }

  [part='remove']:active:not(:disabled) {
    background-color: var(--minnow-tag-remove-bg-hover, var(--_minnow-tag-fg));
    color: var(--minnow-tag-remove-color-hover, var(--_minnow-tag-bg));
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  [part='remove']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-tag-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-tag-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-tag-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='remove']:focus:not(:focus-visible) {
    outline-style: none;
  }

  /* Disabled: the tone is dropped, and the edge takes the disabled text color. */
  :host([disabled]) [part='base'] {
    --_minnow-tag-bg: var(--minnow-tag-disabled-bg, var(--minnow-color-disabled-bg));
    --_minnow-tag-fg: var(--minnow-tag-disabled-fg, var(--minnow-color-disabled-fg));
    border-color: var(--_minnow-tag-fg);
  }

  :host([disabled]) [part='remove'] {
    color: var(--_minnow-tag-fg);
    cursor: not-allowed;
  }

  /*
   * Forced colors, after the tone blocks: tones collapse to Canvas / CanvasText with a CanvasText
   * edge at least the border token's width; the × is ButtonText, its hover Highlight /
   * HighlightText, and disabled GrayText. System colors are set only as token values (CLAUDE.md
   * section 4). No shadow is drawn, so there is none to remove.
   */
  @media (forced-colors: active) {
    :host {
      --minnow-tag-bg: Canvas;
      --minnow-tag-fg: CanvasText;
      --minnow-tag-border-color: CanvasText;
      --minnow-tag-remove-color: ButtonText;
      --minnow-tag-remove-bg-hover: Highlight;
      --minnow-tag-remove-color-hover: HighlightText;
      --minnow-tag-disabled-bg: Canvas;
      --minnow-tag-disabled-fg: GrayText;
    }

    [part='base'] {
      --_minnow-tag-border-width: max(
        var(--minnow-tag-border-width, var(--minnow-border-width)),
        var(--minnow-border-width)
      );
    }
  }
`;

/**
 * Styles for `<minnow-tag-group>`: a wrapping row of tags with the group gap on both axes, and the
 * visually hidden status region. When the group takes focus after its last removable tag goes
 * (decision E), the shared focus ring is drawn around its `base` with `--minnow-tag-group-radius`;
 * an empty `base` keeps the tag's minimum height so the ring has a shape (amendment V3).
 */
export const groupStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--minnow-tag-group-gap, var(--minnow-space-2));
    min-block-size: var(--minnow-tag-min-block-size, var(--minnow-size-control-xs));
    border-radius: var(--minnow-tag-group-radius, var(--minnow-radius-box));
  }

  /* The host takes focus only through its temporary tabindex; the ring is drawn on base. */
  :host(:focus) {
    outline: none;
  }

  :host(:focus-visible) [part='base'] {
    outline-style: solid;
    outline-width: var(--minnow-tag-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-tag-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-tag-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  /* The removal status is read, not shown (decision F). 1px is part of the visually-hidden
     technique, not a theme value (as Copy Button's and File Upload's status). */
  .status {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;
