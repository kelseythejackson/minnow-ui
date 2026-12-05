import { css } from 'lit';

/**
 * Styles for minnow-menu-button, minnow-menu-item, and minnow-menu-group. Every value is a
 * component token with a semantic fallback from src/tokens/tokens.css (CLAUDE.md section 4);
 * system colors appear only as token values inside the forced-colors blocks, except the menu's
 * `box-shadow: none`, set directly (CLAUDE.md section 5, Forced colors row). Logical properties
 * only, so the menu and its items mirror in RTL.
 *
 * The button: Button's own styles (`src/components/button/button.styles.ts`) are applied first
 * (decision H), so `--minnow-button-*` tokens style it and it matches `<minnow-button>`. These
 * styles add only the chevron.
 *
 * The menu: `anchoredPopupStyles` places it below the button, start-aligned, at least as wide as
 * the button, and scrolling within `--minnow-menu-max-block-size`.
 *
 * Items: tokens set on `<minnow-menu-button>` reach slotted items by inheritance (slotted
 * elements inherit from their slot). The focused item gets the selected colors plus an indicator
 * bar at its inline start, Select's active-option style, so focus isn't shown by a background
 * alone. Items are focused by script for both mouse and keyboard, so `:focus` (not
 * `:focus-visible`) draws it; the UA outline is replaced by that style.
 *
 * Motion: item backgrounds ease over `--minnow-motion-duration-short` (0s under reduced motion);
 * the menu itself opens instantly.
 */
export const menuButtonStyles = css`
  [part='indicator'] {
    /* Follows the size's text (decision O); at m that property is the guaranteed-invalid
       initial value, so the chevron keeps the control size. */
    --_minnow-menu-button-indicator-size: var(
      --_minnow-button-size-font-size,
      var(--minnow-control-size)
    );
    flex: none;
    inline-size: var(--_minnow-menu-button-indicator-size);
    block-size: var(--_minnow-menu-button-indicator-size);
    margin-inline-end: calc(-1 * var(--minnow-space-1));
  }

  :host([open]) [part='indicator'] {
    transform: scaleY(-1);
  }

  [part='menu'] {
    /* Default: the space available (the anchored popup caps it there), not the 20rem popup
       token, which suits a listbox but cuts most menus short (spec, Stage 6). */
    --_minnow-popup-max-block-size: var(--minnow-menu-max-block-size, 100dvh);
    box-sizing: border-box;
    margin-block-start: var(--minnow-menu-offset, var(--minnow-space-1));
    padding: var(--minnow-menu-padding, var(--minnow-space-1));
    border-style: solid;
    border-width: var(--minnow-border-width);
    border-color: var(--minnow-menu-border-color, var(--minnow-color-border-subtle));
    border-radius: var(--minnow-menu-radius, var(--minnow-radius-popup));
    background-color: var(--minnow-menu-bg, var(--minnow-color-surface));
    color: var(--minnow-menu-fg, var(--minnow-color-text));
    box-shadow: var(--minnow-menu-shadow, none);
    font: inherit;
    font-weight: var(--minnow-font-weight-normal);
    letter-spacing: inherit;
    text-align: start;
  }

  /* A slotted <hr> is the separator (native role). */
  [part='menu'] ::slotted(hr) {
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
    }

    [part='menu'] {
      box-shadow: none;
    }
  }
`;

export const menuItemStyles = css`
  :host {
    position: relative;
    display: block;
    box-sizing: border-box;
    min-block-size: var(--minnow-target-size-min);
    padding-block: var(--minnow-menu-item-padding-block, var(--minnow-space-2));
    padding-inline: var(--minnow-menu-item-padding-inline, var(--minnow-space-3));
    border-radius: var(--minnow-menu-item-radius, var(--minnow-radius-control));
    color: var(--minnow-menu-fg, var(--minnow-color-text));
    cursor: pointer;
    user-select: none;
    outline: none;
    transition-property: background-color, color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: flex;
    align-items: center;
    gap: var(--minnow-space-2);
  }

  /* The check mark's box is always there on checkbox and radio items, so their labels align. */
  [part='check'] {
    display: inline-grid;
    place-items: center;
    flex: none;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  [part='check'] svg {
    inline-size: 100%;
    block-size: 100%;
  }

  [part='end'] {
    margin-inline-start: auto;
    padding-inline-start: var(--minnow-space-4);
    color: var(--minnow-menu-item-hint-fg, var(--minnow-color-text-subtle));
  }

  @media (hover: hover) {
    :host(:hover:not([disabled])) {
      background-color: var(--minnow-menu-item-bg-hover, var(--minnow-color-surface-hover));
    }
  }

  /* Focus: the selected colors and an indicator bar, inset from the block edges. */
  :host(:focus) {
    background-color: var(--minnow-menu-item-bg-focus, var(--minnow-color-selected-bg));
    color: var(--minnow-menu-item-fg-focus, var(--minnow-color-selected-fg));
  }

  :host(:focus) [part='end'] {
    color: inherit;
  }

  :host(:focus)::before {
    content: '';
    position: absolute;
    inset-block: var(--minnow-space-2);
    inset-inline-start: var(--minnow-space-0);
    inline-size: var(--minnow-menu-item-indicator-width, var(--minnow-indicator-width));
    border-radius: var(--minnow-radius-full);
    background-color: var(--minnow-menu-item-indicator-color, var(--minnow-color-action-bg));
  }

  /*
   * In a menubar (menubar.spec.md, Stage 6): an item whose menu is open keeps a background while
   * focus is in its menu; a menubar item in a row has its focus bar along its block end, not its
   * inline start. The submenu chevron points to the inline end (mirrored in right-to-left), and
   * down on a menubar item in a row, where its menu opens below.
   */
  :host(:state(expanded):not(:focus)) {
    background-color: var(--minnow-menubar-item-bg-open, var(--minnow-color-surface-hover));
  }

  :host(:state(in-row):focus)::before {
    inset-block: auto var(--minnow-space-0);
    inset-inline: var(--minnow-space-2);
    inline-size: auto;
    block-size: var(--minnow-menu-item-indicator-width, var(--minnow-indicator-width));
  }

  [part='submenu-indicator'] {
    display: inline-flex;
    flex: none;
    margin-inline-start: auto;
    inline-size: var(--minnow-control-size);
    block-size: var(--minnow-control-size);
  }

  :host(:state(in-bar)) [part='submenu-indicator'] {
    margin-inline-start: var(--minnow-space-0);
  }

  [part='submenu-indicator'] svg {
    inline-size: 100%;
    block-size: 100%;
  }

  :host(:dir(rtl)) [part='submenu-indicator'] svg {
    transform: scaleX(-1);
  }

  :host(:state(in-row)) [part='submenu-indicator'] svg {
    transform: rotate(90deg);
  }

  :host([disabled]) {
    color: var(--minnow-menu-item-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: default;
  }

  /* A focused disabled item keeps the disabled text color, so it still reads as unavailable. */
  :host([disabled]:focus) {
    color: var(--minnow-menu-item-fg-disabled, var(--minnow-color-disabled-fg));
  }

  @media (forced-colors: active) {
    :host {
      --minnow-menu-item-bg-focus: Highlight;
      --minnow-menu-item-fg-focus: HighlightText;
      --minnow-menu-item-indicator-color: HighlightText;
      --minnow-menu-item-fg-disabled: GrayText;
      --minnow-menu-item-hint-fg: CanvasText;
    }

    /* An open parent item is outlined, since backgrounds are forced. */
    :host(:state(expanded):not(:focus)) {
      outline: var(--minnow-border-width) solid CanvasText;
      outline-offset: calc(-1 * var(--minnow-border-width));
    }
  }
`;

export const menuGroupStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='label'] {
    padding-block: var(--minnow-space-2) var(--minnow-space-1);
    padding-inline: var(--minnow-menu-item-padding-inline, var(--minnow-space-3));
    color: var(--minnow-menu-group-label-fg, var(--minnow-color-text-subtle));
    font-weight: var(--minnow-font-weight-strong);
  }

  @media (forced-colors: active) {
    :host {
      --minnow-menu-group-label-fg: CanvasText;
    }
  }
`;
