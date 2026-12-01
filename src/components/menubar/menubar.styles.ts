import { css } from 'lit';

/**
 * Styles for minnow-menubar and minnow-menu. Every value is a component token with a semantic
 * fallback (CLAUDE.md section 4); system colors appear only as token values inside the
 * forced-colors blocks, except the menu's `box-shadow: none`, set directly (CLAUDE.md section 5,
 * Forced colors row). Logical properties only.
 *
 * The bar (decision M): a row of items (a column when vertical), with `--minnow-menubar-*`
 * tokens for its background, gap, padding, border, and corners. Items keep Menu Button's item
 * styles; in the bar, an item in a row has its focus bar along its block end, and its chevron
 * points down (the item's `:state(in-row)`, set by the menubar).
 *
 * Menus reuse Menu Button's `--minnow-menu-*` tokens (decision M): the same panel (padding,
 * border, corners, background, shadow) and separators, so one theme covers both. Each menu is a
 * popover anchored to its item: below it, aligned to its start, offset by `--minnow-menu-offset`;
 * or (`:state(side)`) to its inline end, aligned to its top. It scrolls within
 * `--minnow-menu-max-block-size` (default: the space available on its side).
 *
 * Motion: none of their own (items ease their background, as in Menu Button).
 */
export const styles = css`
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
    gap: var(--minnow-menubar-gap, var(--minnow-space-1));
    box-sizing: border-box;
    padding: var(--minnow-menubar-padding, var(--minnow-space-1));
    border: var(--minnow-menubar-border-width, var(--minnow-border-width)) solid
      var(--minnow-menubar-border-color, var(--minnow-color-border));
    border-radius: var(--minnow-menubar-radius, var(--minnow-radius-box));
    background-color: var(--minnow-menubar-bg, var(--minnow-color-surface));
    color: var(--minnow-menu-fg, var(--minnow-color-text));
  }

  :host([orientation='vertical']) [part='base'] {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
  }

  @media (forced-colors: active) {
    :host {
      --minnow-menubar-border-color: CanvasText;
      --minnow-menubar-bg: Canvas;
    }
  }
`;

export const menuStyles = css`
  :host {
    display: block;
    box-sizing: border-box;
    max-block-size: min(var(--minnow-menu-max-block-size, 100dvh), 100%);
    overflow-y: auto;
    position-anchor: auto;
    position-try-fallbacks: flip-block, flip-inline;
    position-area: self-block-end span-self-inline-end;
    justify-self: self-start;
    inset: auto;
    margin: 0;
    margin-block-start: var(--minnow-menu-offset, var(--minnow-space-1));
    padding: var(--minnow-menu-padding, var(--minnow-space-1));
    border: var(--minnow-border-width) solid
      var(--minnow-menu-border-color, var(--minnow-color-border-subtle));
    border-radius: var(--minnow-menu-radius, var(--minnow-radius-popup));
    background-color: var(--minnow-menu-bg, var(--minnow-color-surface));
    color: var(--minnow-menu-fg, var(--minnow-color-text));
    box-shadow: var(--minnow-menu-shadow, var(--minnow-shadow-raised));
    font: inherit;
    font-weight: var(--minnow-font-weight-normal);
    text-align: start;
  }

  :host(:state(side)) {
    position-area: self-inline-end span-self-block-end;
    justify-self: auto;
    align-self: self-start;
    margin-block-start: 0;
    margin-inline-start: var(--minnow-menu-offset, var(--minnow-space-1));
  }

  :host(:not([open])),
  :host([hidden]) {
    display: none;
  }

  /* A slotted <hr> is the separator (native role), as in Menu Button. */
  ::slotted(hr) {
    margin-block: var(--minnow-space-1);
    margin-inline: var(--minnow-space-0);
    border: none;
    border-block-start: var(--minnow-border-width) solid
      var(--minnow-menu-separator-color, var(--minnow-color-border-subtle));
  }

  @media (forced-colors: active) {
    :host {
      --minnow-menu-border-color: CanvasText;
      --minnow-menu-separator-color: CanvasText;
      box-shadow: none;
    }
  }
`;
