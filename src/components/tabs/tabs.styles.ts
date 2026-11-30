import { css } from 'lit';

/**
 * Styles for minnow-tabs, minnow-tab, and minnow-tab-panel. Every value is a component token
 * with a semantic fallback from src/tokens/tokens.css (CLAUDE.md section 4); system colors
 * appear only as token values inside the forced-colors blocks. Logical properties only, so the
 * tabs mirror in RTL.
 *
 * Selected state: an indicator bar on the selected tab plus stronger text color, never color
 * alone. The bar is a border, not a box-shadow: forced colors removes shadows, and borders are
 * logical. Weight doesn't change, so tabs don't shift width when selected.
 *
 * Orientation: horizontal, the bar sits on the tab's block-end edge, over the tablist's
 * baseline; vertical, on its inline-end edge, facing the panels. `minnow-tabs` switches this by
 * setting private custom properties (`--_minnow-tab-*`, Select's convention) on its slotted tabs.
 *
 * Motion: colors ease over `--minnow-motion-duration-short`, 0s under prefers-reduced-motion.
 * The bar doesn't slide between tabs.
 */

export const tabsStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  [part='tablist'] {
    display: flex;
    flex-wrap: wrap;
    gap: var(--minnow-tabs-gap, var(--minnow-space-1));
    border-block-end: var(--minnow-tabs-border-width, var(--minnow-border-width)) solid
      var(--minnow-tabs-border-color, var(--minnow-color-border-subtle));
  }

  /* Horizontal: each tab's bar overlaps the baseline by its width. */
  ::slotted(minnow-tab) {
    --_minnow-tab-indicator-block: var(--minnow-tab-indicator-width, var(--minnow-indicator-width));
    --_minnow-tab-indicator-inline: var(--minnow-space-0);
    margin-block-end: calc(-1 * var(--minnow-tabs-border-width, var(--minnow-border-width)));
  }

  /* Vertical: the tablist is a column beside the panels; bars face the panels. */
  :host([orientation='vertical']) [part='base'] {
    display: flex;
    align-items: flex-start;
  }

  :host([orientation='vertical']) [part='tablist'] {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    border-block-end: none;
    border-inline-end: var(--minnow-tabs-border-width, var(--minnow-border-width)) solid
      var(--minnow-tabs-border-color, var(--minnow-color-border-subtle));
  }

  :host([orientation='vertical']) ::slotted(minnow-tab) {
    --_minnow-tab-indicator-block: var(--minnow-space-0);
    --_minnow-tab-indicator-inline: var(
      --minnow-tab-indicator-width,
      var(--minnow-indicator-width)
    );
    --_minnow-tab-radius-start-end: var(--minnow-radius-none);
    --_minnow-tab-radius-end-start: var(--minnow-tab-radius, var(--minnow-radius-control));
    margin-block-end: var(--minnow-space-0);
    margin-inline-end: calc(-1 * var(--minnow-tabs-border-width, var(--minnow-border-width)));
  }

  :host([orientation='vertical']) [part='panels'] {
    flex: 1 1 auto;
    min-inline-size: var(--minnow-space-0);
  }

  @media (forced-colors: active) {
    :host {
      --minnow-tabs-border-color: CanvasText;
    }
  }
`;

export const tabStyles = css`
  :host {
    display: inline-flex;
    box-sizing: border-box;
    min-inline-size: var(--minnow-tab-min-size, var(--minnow-target-size-min));
    min-block-size: var(--minnow-tab-min-size, var(--minnow-target-size-min));
    padding-block: var(--minnow-tab-padding-block, var(--minnow-space-2));
    padding-inline: var(--minnow-tab-padding-inline, var(--minnow-space-3));
    border-style: solid;
    border-color: transparent;
    border-width: var(--minnow-space-0);
    border-block-end-width: var(--_minnow-tab-indicator-block, var(--minnow-indicator-width));
    border-inline-end-width: var(--_minnow-tab-indicator-inline, var(--minnow-space-0));
    /* Round the corners away from the bar: the top two when horizontal, the inline-start two
       when vertical (minnow-tabs sets the private values). */
    border-start-start-radius: var(--minnow-tab-radius, var(--minnow-radius-control));
    border-start-end-radius: var(
      --_minnow-tab-radius-start-end,
      var(--minnow-tab-radius, var(--minnow-radius-control))
    );
    border-end-start-radius: var(--_minnow-tab-radius-end-start, var(--minnow-radius-none));
    color: var(--minnow-tab-fg, var(--minnow-color-text-subtle));
    cursor: pointer;
    user-select: none;
    transition-property: background-color, border-color, color;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: inline-flex;
    align-items: center;
    gap: var(--minnow-space-2);
  }

  :host(:state(selected)) {
    border-color: var(--minnow-tab-indicator-color, var(--minnow-color-text));
    color: var(--minnow-tab-fg-selected, var(--minnow-color-text));
  }

  /* Hover only on devices that hover, so touch doesn't leave a sticky hover color. */
  @media (hover: hover) {
    :host(:hover:not(:state(disabled))) {
      background-color: var(--minnow-tab-bg-hover, var(--minnow-color-surface-hover));
    }
  }

  /* Focus: replace the UA ring only where a visible replacement is drawn (CLAUDE.md 3.5). */
  :host(:focus-visible) {
    outline-style: solid;
    outline-width: var(--minnow-focus-ring-width);
    outline-color: var(--minnow-tab-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-focus-ring-offset);
  }

  :host(:focus:not(:focus-visible)) {
    outline-style: none;
  }

  :host(:state(disabled)) {
    color: var(--minnow-tab-fg-disabled, var(--minnow-color-disabled-fg));
    cursor: not-allowed;
  }

  /* Forced colors: the bar becomes Highlight; disabled text GrayText (token values only). */
  @media (forced-colors: active) {
    :host {
      --minnow-tab-indicator-color: Highlight;
      --minnow-tab-fg-disabled: GrayText;
    }
  }
`;

export const tabPanelStyles = css`
  :host {
    display: block;
    padding: var(--minnow-tab-panel-padding, var(--minnow-space-4));
  }

  :host([hidden]) {
    display: none;
  }

  /* A panel is shown only while its tab is selected (set by minnow-tabs). */
  :host(:not(:state(selected))) {
    display: none;
  }

  /* The panel is in the Tab order (APG), so it gets the same visible focus as the tabs. */
  :host(:focus-visible) {
    outline-style: solid;
    outline-width: var(--minnow-focus-ring-width);
    outline-color: var(--minnow-tab-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: calc(-1 * var(--minnow-focus-ring-width));
  }

  :host(:focus:not(:focus-visible)) {
    outline-style: none;
  }
`;
