import { css } from 'lit';

/**
 * Styles for minnow-table (decisions B, H, I, J). Two sheets:
 *
 * - `styles`, in the shadow root: the host maps every component token (with its semantic
 *   fallback) to a private `--_mt-*` custom property, which the author's light-DOM cells inherit
 *   from the host; the scroll container (its focus ring while it is a Tab stop, and its height cap
 *   with `sticky-header`); and the visually hidden status.
 * - `cellStyles`, adopted once into the root that holds the table (the document, or the shadow
 *   root it sits in), because shadow styles can't reach a slotted table's cells. Every selector
 *   sits inside `:where()`, so it has zero specificity and any author rule wins. It styles the
 *   caption, header and data cells, borders, zebra rows, density, the sticky header row, and the
 *   sort button and its icon.
 *
 * Values come only from tokens; system colors appear only as token values in the forced-colors
 * block. Logical properties only, so the table follows the direction.
 *
 * Forced colors: borders CanvasText, the header and stripes Canvas (stripes don't show: the row
 * borders carry the rows), the sort button ButtonText, focus rings Highlight. The sort icons are
 * `currentColor` SVGs with different shapes per state, so the state survives.
 */
export const styles = css`
  :host {
    display: block;
    --_mt-fg: var(--minnow-table-fg, var(--minnow-color-text));
    --_mt-bg: var(--minnow-table-bg, var(--minnow-color-surface));
    --_mt-header-fg: var(--minnow-table-header-fg, var(--minnow-color-text));
    --_mt-header-bg: var(--minnow-table-header-bg, var(--minnow-color-surface-raised));
    --_mt-stripe-bg: var(--minnow-table-stripe-bg, var(--minnow-color-surface-raised));
    --_mt-caption-fg: var(--minnow-table-caption-fg, var(--minnow-color-text));
    --_mt-border-color: var(--minnow-table-border-color, var(--minnow-color-border-subtle));
    --_mt-border-width: var(--minnow-table-border-width, var(--minnow-border-width));
    --_mt-pad-block: var(--minnow-table-cell-padding-block, var(--minnow-space-2));
    --_mt-pad-inline: var(--minnow-table-cell-padding-inline, var(--minnow-space-3));
    --_mt-icon-size: var(--minnow-table-sort-icon-size, var(--minnow-control-size));
    --_mt-ring-color: var(--minnow-table-focus-ring-color, var(--minnow-focus-ring-color));
    --_mt-ring-width: var(--minnow-table-focus-ring-width, var(--minnow-focus-ring-width));
    --_mt-ring-offset: var(--minnow-table-focus-ring-offset, var(--minnow-focus-ring-offset));
    --_mt-target: var(--minnow-target-size-min);
  }

  :host([compact]) {
    --_mt-pad-block: var(--minnow-table-cell-padding-block, var(--minnow-space-1));
    --_mt-pad-inline: var(--minnow-table-cell-padding-inline, var(--minnow-space-2));
  }

  :host([hidden]) {
    display: none;
  }

  /* The scroll container (decision H). A ring while it is a Tab stop and has keyboard focus. */
  [part='scroller'] {
    overflow: auto;
    border-radius: var(--minnow-table-radius, var(--minnow-radius-control));
  }

  [part='scroller']:focus-visible {
    outline-style: solid;
    outline-width: var(--_mt-ring-width);
    outline-color: var(--_mt-ring-color);
    outline-offset: var(--_mt-ring-offset);
  }

  [part='scroller']:focus:not(:focus-visible) {
    outline-style: none;
  }

  /* sticky-header: the container scrolls in both directions under a height cap (decision I). */
  :host([sticky-header]) [part='scroller'] {
    max-block-size: var(--minnow-table-max-block-size, var(--minnow-size-table));
  }

  /* The status: out of sight, still in the accessibility tree. The 1px box is the
     visually-hidden technique, not a theme value (as Copy Button's status). */
  [part='status'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* System colors are set only as token values (CLAUDE.md section 4). */
  @media (forced-colors: active) {
    :host {
      --minnow-table-border-color: CanvasText;
      --minnow-table-header-bg: Canvas;
      --minnow-table-header-fg: CanvasText;
      --minnow-table-stripe-bg: Canvas;
      --minnow-table-focus-ring-color: Highlight;
    }
  }
`;

/**
 * The author's cells (decision B), adopted into the table's root. Zero specificity throughout
 * (`:where()`), so author CSS wins; it reads the `--_mt-*` properties the host sets.
 */
export const cellStyles = css`
  :where(minnow-table > table) {
    inline-size: 100%;
    border-collapse: collapse;
    color: var(--_mt-fg);
    background-color: var(--_mt-bg);
    font: inherit;
  }

  :where(minnow-table > table > caption) {
    padding-block: var(--_mt-pad-block);
    color: var(--_mt-caption-fg);
    font-weight: var(--minnow-font-weight-strong);
    text-align: start;
  }

  :where(minnow-table > table) :where(th, td) {
    padding-block: var(--_mt-pad-block);
    padding-inline: var(--_mt-pad-inline);
    border-block-end: var(--_mt-border-width) solid var(--_mt-border-color);
    text-align: start;
    vertical-align: top;
  }

  :where(minnow-table > table > thead) :where(th) {
    color: var(--_mt-header-fg);
    background-color: var(--_mt-header-bg);
    font-weight: var(--minnow-font-weight-strong);
    vertical-align: bottom;
  }

  :where(minnow-table[striped] > table > tbody > tr:nth-child(even)) {
    background-color: var(--_mt-stripe-bg);
  }

  /* sticky-header: the header cells stick to the top of the scroll container (decision I). */
  :where(minnow-table[sticky-header] > table > thead) :where(th) {
    position: sticky;
    inset-block-start: var(--minnow-space-0);
    z-index: 1;
  }

  /* A sortable header: the button fills the cell, so the whole header is the target (APG). */
  :where(minnow-table > table) :where(th[data-sort]) {
    padding: var(--minnow-space-0);
  }

  :where(minnow-table .mn-table-sort) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--minnow-space-2);
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: var(--_mt-target);
    margin: var(--minnow-space-0);
    padding-block: var(--_mt-pad-block);
    padding-inline: var(--_mt-pad-inline);
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  :where(minnow-table .mn-table-sort:focus-visible) {
    outline-style: solid;
    outline-width: var(--_mt-ring-width);
    outline-color: var(--_mt-ring-color);
    outline-offset: calc(-1 * var(--_mt-ring-width));
  }

  :where(minnow-table .mn-table-sort:focus:not(:focus-visible)) {
    outline-style: none;
  }

  @media (hover: hover) {
    :where(minnow-table .mn-table-sort:hover) {
      text-decoration: underline;
      text-underline-offset: var(--minnow-space-1);
    }
  }

  :where(minnow-table .mn-table-sort-icon) {
    display: inline-flex;
    flex: none;
  }

  :where(minnow-table .mn-table-sort-icon svg) {
    display: block;
    inline-size: var(--_mt-icon-size);
    block-size: var(--_mt-icon-size);
  }

  /* Unsorted columns: the two-chevron shape (decision C); a subtler color is extra, not the cue. */
  :where(minnow-table .mn-table-sort-icon[data-state='none']) {
    color: var(--minnow-color-text-subtle);
  }

  @media (forced-colors: active) {
    :where(minnow-table .mn-table-sort-icon[data-state='none']) {
      color: inherit;
    }
  }
`;
