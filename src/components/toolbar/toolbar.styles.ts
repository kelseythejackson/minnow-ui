import { css } from 'lit';

/**
 * Styles for minnow-toolbar. Every value is a `--minnow-toolbar-*` token with a semantic fallback
 * (CLAUDE.md section 4, decision K), read once into a private `--_*` property on `:host`.
 * Logical properties only.
 *
 * Layout: `base` is a wrapping row of the controls (a column when `orientation="vertical"`), with
 * a gap, padding, a light border, and rounded corners. Controls keep their own sizes and focus
 * rings; the container has no focus style of its own.
 *
 * Separators: a `role="separator"` child of the toolbar is drawn as a line across the row (a
 * vertical line in a horizontal toolbar, a horizontal one in a vertical toolbar), by its border so
 * forced colors keep it. `::slotted()` reaches only the toolbar's children, so a separator inside
 * a wrapper is the author's to style.
 *
 * Forced colors: the border and separators in CanvasText; the background Canvas. No
 * `box-shadow` is used.
 *
 * Motion: none.
 */
export const styles = css`
  :host {
    display: block;
    --_gap: var(--minnow-toolbar-gap, var(--minnow-space-2));
    --_padding: var(--minnow-toolbar-padding, var(--minnow-space-1));
    --_bg: var(--minnow-toolbar-bg, var(--minnow-color-surface));
    --_border-color: var(--minnow-toolbar-border-color, var(--minnow-color-border));
    --_border-width: var(--minnow-toolbar-border-width, var(--minnow-border-width));
    --_radius: var(--minnow-toolbar-radius, var(--minnow-radius-box));
    --_separator: var(--minnow-toolbar-separator-color, var(--minnow-color-border));
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--_gap);
    box-sizing: border-box;
    padding: var(--_padding);
    border: var(--_border-width) solid var(--_border-color);
    border-radius: var(--_radius);
    background-color: var(--_bg);
  }

  :host([orientation='vertical']) [part='base'] {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
  }

  /* A separator between groups: a line across the row, drawn by a border. */
  ::slotted([role='separator']) {
    align-self: stretch;
    box-sizing: border-box;
    inline-size: 0;
    margin: var(--minnow-space-0);
    border: none;
    border-inline-start: var(--_border-width) solid var(--_separator);
  }

  :host([orientation='vertical']) ::slotted([role='separator']) {
    inline-size: auto;
    block-size: 0;
    border-inline-start: none;
    border-block-start: var(--_border-width) solid var(--_separator);
  }

  @media (forced-colors: active) {
    :host {
      --_border-color: CanvasText;
      --_separator: CanvasText;
      --_bg: Canvas;
    }
  }
`;
