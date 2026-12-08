import { css } from 'lit';

/**
 * Styles for minnow-window-splitter. Every value is a component token with a semantic fallback
 * (CLAUDE.md section 4).
 *
 * Layout: a grid of the primary pane, the splitter, and the secondary pane, along the inline axis
 * (a vertical splitter) or the block axis (horizontal). The primary pane's track is the value's
 * share of the length left after the splitter, `(100% − splitter) × value / 100`; the secondary
 * pane takes the rest. While collapsed, the primary track is 0 and the pane is hidden. The host
 * fills its container's block size (give the container a height); each pane scrolls its own
 * overflow.
 *
 * Look: the splitter is a hit area `--_size` across (24px, WCAG 2.5.8) with a thin line drawn in
 * its middle (`[part='handle']`, a border, so forced colors keep it). The line takes the action
 * color on hover, while dragged, and while focused; the focus ring outlines the hit area.
 *
 * Forced colors: the line in CanvasText, Highlight when hovered, dragged, or focused; the focus
 * ring Highlight; `box-shadow: none` set directly (CLAUDE.md section 5, Card row).
 *
 * Motion: none (the splitter follows keys and the pointer at once).
 */
export const styles = css`
  :host {
    display: block;
    block-size: 100%;
    --_size: var(--minnow-window-splitter-size, var(--minnow-target-size-min));
    --_line-width: var(--minnow-window-splitter-line-width, var(--minnow-border-width));
    --_line: var(--minnow-window-splitter-line-color, var(--minnow-color-border));
    --_line-active: var(--minnow-window-splitter-line-color-hover, var(--minnow-color-action-bg));
  }

  :host([hidden]) {
    display: none;
  }

  [part][hidden] {
    display: none;
  }

  [part='base'] {
    /* --_value is set on this element by the component, so the track is computed here. */
    --_primary: calc((100% - var(--_size)) * var(--_value) / 100);
    display: grid;
    block-size: 100%;
    min-block-size: 0;
    grid-template-columns: var(--_primary) var(--_size) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    grid-template-areas: 'primary splitter secondary';
  }

  :host([primary-position='end']) [part='base'] {
    grid-template-columns: minmax(0, 1fr) var(--_size) var(--_primary);
    grid-template-areas: 'secondary splitter primary';
  }

  :host([orientation='horizontal']) [part='base'] {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: var(--_primary) var(--_size) minmax(0, 1fr);
    grid-template-areas: 'primary' 'splitter' 'secondary';
  }

  :host([orientation='horizontal'][primary-position='end']) [part='base'] {
    grid-template-rows: minmax(0, 1fr) var(--_size) var(--_primary);
    grid-template-areas: 'secondary' 'splitter' 'primary';
  }

  /* Named areas, so a hidden (collapsed) primary pane doesn't move the others. */
  [part='primary'] {
    grid-area: primary;
  }

  [part='secondary'] {
    grid-area: secondary;
  }

  [part='splitter'] {
    grid-area: splitter;
  }

  [part='primary'],
  [part='secondary'] {
    min-inline-size: 0;
    min-block-size: 0;
    overflow: auto;
  }

  [part='splitter'] {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: col-resize;
    touch-action: none;
  }

  :host([orientation='horizontal']) [part='splitter'] {
    cursor: row-resize;
  }

  :host([fixed]) [part='splitter'] {
    cursor: pointer;
  }

  :host([disabled]) [part='splitter'] {
    cursor: default;
  }

  /* While dragging, text in the panes isn't selected by the moving pointer. */
  [part='base'][data-dragging] {
    user-select: none;
  }

  /* The visible line, centered across the hit area. */
  [part='handle'] {
    box-sizing: border-box;
    block-size: 100%;
    inline-size: 0;
    border-inline-start: var(--_line-width) solid var(--_line);
    pointer-events: none;
  }

  :host([orientation='horizontal']) [part='handle'] {
    block-size: 0;
    inline-size: 100%;
    border-inline-start: none;
    border-block-start: var(--_line-width) solid var(--_line);
  }

  @media (hover: hover) {
    :host(:not([disabled])) [part='splitter']:hover [part='handle'] {
      border-color: var(--_line-active);
    }
  }

  [part='base'][data-dragging] [part='handle'],
  [part='splitter']:focus-visible [part='handle'] {
    border-color: var(--_line-active);
  }

  /* Focus: a ring around the hit area, inside it so a pane's edge doesn't clip it (CLAUDE.md 3.5). */
  [part='splitter']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-window-splitter-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-window-splitter-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: calc(
      -1 * var(--minnow-window-splitter-focus-ring-width, var(--minnow-focus-ring-width))
    );
  }

  /* A pane that scrolls with nothing focusable inside takes focus so it can be scrolled. */
  [part='primary']:focus-visible,
  [part='secondary']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-window-splitter-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-window-splitter-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: calc(
      -1 * var(--minnow-window-splitter-focus-ring-width, var(--minnow-focus-ring-width))
    );
  }

  [part='splitter']:focus:not(:focus-visible) {
    outline-style: none;
  }

  :host([disabled]) [part='handle'] {
    border-color: var(--minnow-window-splitter-fg-disabled, var(--minnow-color-disabled-fg));
  }

  @media (forced-colors: active) {
    :host {
      --_line: CanvasText;
      --_line-active: Highlight;
      --minnow-window-splitter-focus-ring-color: Highlight;
      --minnow-window-splitter-fg-disabled: GrayText;
    }

    [part='handle'] {
      forced-color-adjust: none;
    }

    [part='splitter'] {
      box-shadow: none;
    }
  }
`;
