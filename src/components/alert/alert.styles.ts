import { css } from 'lit';

/**
 * Styles for minnow-alert. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only, so the icon sits at the inline start.
 *
 * Variants: each sets private `--_minnow-alert-tone-*` properties to its semantic tone tokens
 * (`--minnow-color-<tone>-bg / -fg / -border / -icon`, decision J); the component tokens
 * (`--minnow-alert-bg`, ...) win over them. An unknown variant uses the info tone, as its icon
 * does. The tone isn't shown by color alone: each variant's icon has a different shape.
 *
 * Motion: none. The reveal (decision D) is one frame of `hidden`, not an animation.
 *
 * Forced colors: background tones disappear, so the border (always drawn) and the icon use
 * `CanvasText`.
 */
export const styles = css`
  :host {
    --_minnow-alert-tone-bg: var(--minnow-color-info-bg);
    --_minnow-alert-tone-fg: var(--minnow-color-info-fg);
    --_minnow-alert-tone-border: var(--minnow-color-info-border);
    --_minnow-alert-tone-icon: var(--minnow-color-info-icon);
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  :host([variant='success']) {
    --_minnow-alert-tone-bg: var(--minnow-color-success-bg);
    --_minnow-alert-tone-fg: var(--minnow-color-success-fg);
    --_minnow-alert-tone-border: var(--minnow-color-success-border);
    --_minnow-alert-tone-icon: var(--minnow-color-success-icon);
  }

  :host([variant='warning']) {
    --_minnow-alert-tone-bg: var(--minnow-color-warning-bg);
    --_minnow-alert-tone-fg: var(--minnow-color-warning-fg);
    --_minnow-alert-tone-border: var(--minnow-color-warning-border);
    --_minnow-alert-tone-icon: var(--minnow-color-warning-icon);
  }

  :host([variant='danger']) {
    --_minnow-alert-tone-bg: var(--minnow-color-danger-bg);
    --_minnow-alert-tone-fg: var(--minnow-color-danger-fg);
    --_minnow-alert-tone-border: var(--minnow-color-danger-border);
    --_minnow-alert-tone-icon: var(--minnow-color-danger-icon);
  }

  [part='base'] {
    display: flex;
    align-items: flex-start;
    gap: var(--minnow-alert-gap, var(--minnow-space-3));
    box-sizing: border-box;
    padding: var(--minnow-alert-padding, var(--minnow-space-4));
    border: var(--minnow-border-width) solid
      var(--minnow-alert-border-color, var(--_minnow-alert-tone-border));
    border-radius: var(--minnow-alert-radius, var(--minnow-radius-panel));
    background-color: var(--minnow-alert-bg, var(--_minnow-alert-tone-bg));
    color: var(--minnow-alert-fg, var(--_minnow-alert-tone-fg));
  }

  /* The icon sits on the first line of text: its box is one line tall. */
  [part='icon'] {
    display: inline-grid;
    place-items: center;
    flex: none;
    block-size: 1lh;
    color: var(--minnow-alert-icon-color, var(--_minnow-alert-tone-icon));
  }

  [part='icon'] svg,
  [part='icon'] ::slotted(svg) {
    display: block;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  [part='content'] {
    flex: 1 1 auto;
    min-inline-size: var(--minnow-space-0);
  }

  [part='content'][hidden],
  [part='heading'][hidden] {
    display: none;
  }

  [part='heading'] {
    font-weight: var(--minnow-font-weight-strong);
  }

  @media (forced-colors: active) {
    :host {
      --minnow-alert-border-color: CanvasText;
      --minnow-alert-icon-color: CanvasText;
    }
  }
`;
