import { css } from 'lit';

/**
 * Styles for minnow-treegrid, minnow-treegrid-row, and minnow-treegrid-cell (treegrid.spec.md
 * decisions K, L).
 *
 * Layout: the treegrid's base is a grid; each row's host, wrapper, and child container are
 * `display: contents`, so every shadow row is a direct grid item spanning all columns with
 * `subgrid`, and columns line up at every level (measured in Chromium, Firefox, and WebKit,
 * 2026-12-01). The base scrolls once `--minnow-treegrid-max-block-size` caps it.
 *
 * Tokens: the treegrid host maps every component token (with its semantic fallback) to a private
 * `--_tg-*` property, which rows and cells inherit (custom properties inherit through the flat
 * tree, so a slotted cell inherits from its row's shadow `row` element, and a row from its parent).
 * Every value is a token; system colors appear only as token values in the forced-colors blocks,
 * plus `forced-color-adjust` on selected rows (Treeview's finding). Logical properties only.
 *
 * States: hover tints a body row (devices that hover); the header row has the header background
 * and strong text; a selected row (while the treegrid has selection) has the selected background
 * and a bar at its inline-start edge, so it isn't color alone; keyboard focus draws an outline
 * around the whole row on a row, and a ring inside the cell on a cell; disabled rows use the
 * disabled color; a busy row shows a static three-dot indicator. The chevron points to the inline
 * end when closed and down when open, turning over the short motion token (0s under reduced
 * motion), and its click target is at least 24px square.
 */
export const gridStyles = css`
  :host {
    display: block;
    --_tg-fg: var(--minnow-treegrid-fg, var(--minnow-color-text));
    --_tg-bg: var(--minnow-treegrid-bg, var(--minnow-color-surface));
    --_tg-header-fg: var(--minnow-treegrid-header-fg, var(--minnow-color-text));
    --_tg-header-bg: var(--minnow-treegrid-header-bg, var(--minnow-color-surface-raised));
    --_tg-border-color: var(--minnow-treegrid-border-color, var(--minnow-color-border-subtle));
    --_tg-border-width: var(--minnow-treegrid-border-width, var(--minnow-border-width));
    --_tg-bg-hover: var(--minnow-treegrid-bg-hover, var(--minnow-color-surface-hover));
    --_tg-bg-selected: var(--minnow-treegrid-bg-selected, var(--minnow-color-selected-bg));
    --_tg-fg-selected: var(--minnow-treegrid-fg-selected, var(--minnow-color-selected-fg));
    --_tg-indicator-color: var(--minnow-treegrid-indicator-color, var(--minnow-color-action-bg));
    --_tg-indicator-width: var(--minnow-treegrid-indicator-width, var(--minnow-indicator-width));
    --_tg-fg-disabled: var(--minnow-treegrid-fg-disabled, var(--minnow-color-disabled-fg));
    --_tg-indent: var(--minnow-treegrid-indent, var(--minnow-space-6));
    --_tg-pad-block: var(--minnow-treegrid-cell-padding-block, var(--minnow-space-2));
    --_tg-pad-inline: var(--minnow-treegrid-cell-padding-inline, var(--minnow-space-3));
    --_tg-row-min: var(--minnow-treegrid-row-min-size, var(--minnow-target-size-min));
    --_tg-chevron-size: var(--minnow-treegrid-chevron-size, var(--minnow-control-size));
    --_tg-ring-color: var(--minnow-treegrid-focus-ring-color, var(--minnow-focus-ring-color));
    --_tg-ring-width: var(--minnow-treegrid-focus-ring-width, var(--minnow-focus-ring-width));
    --_tg-ring-offset: var(--minnow-treegrid-focus-ring-offset, var(--minnow-focus-ring-offset));
    color: var(--_tg-fg);
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: grid;
    grid-template-columns: var(--minnow-treegrid-columns, var(--_columns));
    max-block-size: var(--minnow-treegrid-max-block-size, none);
    overflow: auto;
    background-color: var(--_tg-bg);
    border-radius: var(--minnow-treegrid-radius, var(--minnow-radius-control));
  }

  /* System colors are set only as token values (CLAUDE.md section 4). */
  @media (forced-colors: active) {
    :host {
      --minnow-treegrid-bg: Canvas;
      --minnow-treegrid-fg: CanvasText;
      --minnow-treegrid-header-bg: Canvas;
      --minnow-treegrid-header-fg: CanvasText;
      --minnow-treegrid-border-color: CanvasText;
      --minnow-treegrid-bg-selected: Highlight;
      --minnow-treegrid-fg-selected: HighlightText;
      --minnow-treegrid-indicator-color: HighlightText;
      --minnow-treegrid-focus-ring-color: CanvasText;
      --minnow-treegrid-fg-disabled: GrayText;
    }
  }
`;

export const rowStyles = css`
  :host,
  [part='base'],
  [part='group'] {
    display: contents;
  }

  :host([hidden]),
  [part='group'][hidden] {
    display: none;
  }

  [part='row'] {
    position: relative;
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    min-block-size: var(--_tg-row-min);
    border-block-end: var(--_tg-border-width) solid var(--_tg-border-color);
    color: var(--_tg-fg);
    outline: none;
  }

  /* The header row (decision J): a custom state, since header counts on the first row only. */
  :host(:state(header)) [part='row'] {
    color: var(--_tg-header-fg);
    background-color: var(--_tg-header-bg);
    font-weight: var(--minnow-font-weight-strong);
  }

  @media (hover: hover) {
    :host(:not(:state(header))) [part='row']:hover {
      background-color: var(--_tg-bg-hover);
    }
  }

  /* Selected, only while the treegrid has selection (the row's selectable state). */
  :host(:state(selectable)[selected]) [part='row'] {
    background-color: var(--_tg-bg-selected);
    color: var(--_tg-fg-selected);
  }

  :host(:state(selectable)[selected]) [part='row']::before {
    content: '';
    position: absolute;
    inset-block: var(--minnow-space-1);
    inset-inline-start: var(--minnow-space-0);
    inline-size: var(--_tg-indicator-width);
    border-radius: var(--minnow-radius-full);
    background-color: var(--_tg-indicator-color);
  }

  /* Keyboard focus on the row: an outline around the whole row, inside its box. */
  [part='row']:focus-visible {
    outline-style: solid;
    outline-width: var(--_tg-ring-width);
    outline-color: var(--_tg-ring-color);
    outline-offset: calc(-1 * var(--_tg-ring-width));
  }

  :host([disabled]) [part='row'] {
    color: var(--_tg-fg-disabled);
  }

  @media (forced-colors: active) {
    /* Chromium paints its text backplate (Canvas) behind a selected row's HighlightText, hiding
       the text; the row's colors are already system colors, so opt the row out (Treeview). */
    :host(:state(selectable)[selected]) [part='row'] {
      forced-color-adjust: none;
    }
  }
`;

export const cellStyles = css`
  :host {
    display: block;
    box-sizing: border-box;
    padding-block: var(--_tg-pad-block);
    padding-inline: var(--_tg-pad-inline);
    outline: none;
  }

  :host([hidden]) {
    display: none;
  }

  /* The first cell draws the row's indent, then the chevron or spacer (decision L). */
  [part='base'] {
    display: flex;
    align-items: center;
    gap: var(--minnow-space-1);
    min-block-size: 100%;
    padding-inline-start: calc(var(--_tg-indent) * var(--_depth, 0));
  }

  /* Words stay whole, so a narrow viewport scrolls the grid sideways (a data grid is exempt from
     reflow, WCAG 1.4.10) rather than breaking words letter by letter. */
  [part='content'] {
    min-inline-size: var(--minnow-space-0);
    overflow-wrap: break-word;
  }

  /* The chevron's box is a 24px target (WCAG 2.5.8); the drawing is the chevron size. */
  [part='toggle'],
  [part='spacer'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--minnow-target-size-min);
    block-size: var(--minnow-target-size-min);
    margin-block: calc(-1 * var(--_tg-pad-block));
    margin-inline-start: calc(-1 * var(--minnow-space-1));
  }

  [part='toggle'] {
    cursor: pointer;
  }

  [part='toggle'] svg,
  [part='busy'] svg {
    display: block;
    inline-size: var(--_tg-chevron-size);
    block-size: var(--_tg-chevron-size);
  }

  [part='toggle'] svg {
    transition-property: transform;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  :host(:dir(rtl)) [part='toggle'] svg {
    transform: scaleX(-1);
  }

  :host(:state(open)) [part='toggle'] svg {
    transform: rotate(90deg);
  }

  [part='busy'] {
    display: inline-flex;
    flex: none;
    color: var(--minnow-color-text-subtle);
  }

  /* Keyboard focus on a cell: a ring inside the cell, so it differs from the row's outline. */
  :host(:focus-visible) {
    outline-style: solid;
    outline-width: var(--_tg-ring-width);
    outline-color: var(--_tg-ring-color);
    outline-offset: calc(-1 * (var(--_tg-ring-width) + var(--_tg-ring-offset)));
  }
`;
