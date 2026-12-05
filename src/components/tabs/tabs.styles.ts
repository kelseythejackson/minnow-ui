import { css } from 'lit';

/**
 * Styles for minnow-tabs, minnow-tab, and minnow-tab-panel. Every value is a component token
 * with a semantic fallback from src/tokens/tokens.css (CLAUDE.md section 4); system colors
 * appear only as token values inside the forced-colors blocks. Logical properties only, so the
 * tabs mirror in RTL.
 *
 * Look: a segmented control. The tablist is a track (`--minnow-color-surface-raised` with a
 * subtle edge) as wide as its tabs; the selected tab is a raised key on it
 * (`--minnow-color-surface-key`, the key shadow) with an edge in `--minnow-color-border`, which
 * meets 3:1 against the track, so selection is never color alone. Every tab has the same edge
 * width (transparent unless selected), so nothing shifts when the selection moves, and weight
 * doesn't change, so tabs don't change width.
 *
 * Orientation: horizontal, the track is a row that wraps; vertical, a column beside the panels.
 *
 * Forced colors: shadows are removed (directly, CLAUDE.md section 5); the selected tab's edge is
 * Highlight and 2px wide on every tab, the track's edge CanvasText, disabled text GrayText.
 *
 * Motion: colors and the shadow ease over `--minnow-motion-duration-short`, 0s under
 * prefers-reduced-motion. The key doesn't slide between tabs.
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
    box-sizing: border-box;
    inline-size: fit-content;
    max-inline-size: 100%;
    gap: var(--minnow-tabs-gap, var(--minnow-space-1));
    padding: var(--minnow-tabs-padding, var(--minnow-space-1));
    border: var(--minnow-tabs-border-width, var(--minnow-border-width)) solid
      var(--minnow-tabs-border-color, var(--minnow-color-border-subtle));
    /* Concentric with the tabs: their radius plus the track's padding. */
    border-radius: var(
      --minnow-tabs-radius,
      calc(
        var(--minnow-tab-radius, var(--minnow-radius-tab)) +
          var(--minnow-tabs-padding, var(--minnow-space-1))
      )
    );
    background-color: var(--minnow-tabs-bg, var(--minnow-color-surface-raised));
    /* As tall as a button or text field; the tabs stretch to fill it. */
    min-block-size: var(--minnow-size-control-min);
  }

  /* Vertical: the track is a column beside the panels. */
  :host([orientation='vertical']) [part='base'] {
    display: flex;
    align-items: flex-start;
    gap: var(--minnow-tabs-gap, var(--minnow-space-1));
  }

  :host([orientation='vertical']) [part='tablist'] {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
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
    align-items: center;
    padding-block: var(--minnow-tab-padding-block, var(--minnow-space-0));
    padding-inline: var(--minnow-tab-padding-inline, var(--minnow-space-3));
    border-style: solid;
    border-color: transparent;
    border-width: var(
      --_minnow-tab-edge,
      var(--minnow-tab-indicator-width, var(--minnow-border-width))
    );
    border-radius: var(--minnow-tab-radius, var(--minnow-radius-tab));
    color: var(--minnow-tab-fg, var(--minnow-color-text-subtle));
    font-weight: var(--minnow-tab-font-weight, var(--minnow-font-weight-medium));
    cursor: pointer;
    user-select: none;
    transition-property: background-color, border-color, color, box-shadow;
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
    border-color: var(--minnow-tab-indicator-color, var(--minnow-color-border));
    background-color: var(--minnow-tab-bg-selected, var(--minnow-color-surface-key));
    box-shadow: var(--minnow-tab-shadow-selected, var(--minnow-shadow-control));
    color: var(--minnow-tab-fg-selected, var(--minnow-color-text));
  }

  /* Hover only on devices that hover, so touch doesn't leave a sticky hover color. The selected
     key keeps its own background. */
  @media (hover: hover) {
    :host(:hover:not(:state(disabled)):not(:state(selected))) {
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

  /* Forced colors: a 2px Highlight edge on the selected tab (every tab gets the 2px width, so
     nothing shifts), no shadow, GrayText when disabled (token values only, except the shadow). */
  @media (forced-colors: active) {
    :host {
      --_minnow-tab-edge: var(--minnow-border-width-strong);
      --minnow-tab-indicator-color: Highlight;
      --minnow-tab-fg-disabled: GrayText;
      box-shadow: none;
    }

    :host(:state(selected)) {
      box-shadow: none;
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
