import { css } from 'lit';

/**
 * Styles for minnow-pagination. Every value is a component token with a semantic fallback from
 * src/tokens/tokens.css (CLAUDE.md section 4); system colors appear only as token values inside
 * the forced-colors block. Logical properties only. Values and states: `pagination.visual.md`.
 *
 * - Items (Previous, pages, Next) are at least `--minnow-pagination-item-size` (40px) square, with
 *   no fill at rest; hover adds the hover surface. Text takes the label role's line height and
 *   weight (amendment V2), so a page's tall line height doesn't grow them. Numbers use tabular
 *   digits, so the row keeps its width as the current page moves.
 * - The current page is filled in the action colour, with a 1px edge and strong weight (decision
 *   F): shown by shape and weight, not colour alone.
 * - Previous on page 1 and Next on the last page are placeholders with the same box, hidden with
 *   `visibility: hidden`, so nothing moves (decision G).
 * - Layouts (decision I): both are rendered; the summary shows instead of the list below a 33rem
 *   container (amendments V1, S1) or with `compact`. A layout hidden with `display: none` is out of the
 *   accessibility tree. The list wraps as a last resort (four-digit pages).
 * - Focus: a ring outside the item on `:focus-visible`, kept apart from the current page's fill
 *   by its offset (amendment V3).
 * - Motion: colours ease over `--minnow-pagination-motion-duration` →
 *   `--minnow-motion-duration-short`, which is 0s under prefers-reduced-motion. Nothing moves.
 */
export const styles = css`
  :host {
    display: block;
    container: minnow-pagination / inline-size;
    /* A size container has no width of its own in a shrink-to-fit parent (CLAUDE.md section 5,
       All (inline-size containers)). */
    min-inline-size: min(
      var(--minnow-pagination-min-inline-size, var(--minnow-size-pagination)),
      100%
    );
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'],
  [part='list'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--minnow-pagination-gap, var(--minnow-space-1));
  }

  [part='list'] {
    margin: var(--minnow-space-0);
    padding: var(--minnow-space-0);
    list-style: none;
  }

  [part~='item'] {
    display: flex;
  }

  /* Every item box: pages, Previous, Next (and their placeholders), and the ellipsis. */
  [part~='page'],
  [part='previous'],
  [part='next'],
  [part~='ellipsis'] {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: var(--minnow-pagination-item-size, var(--minnow-size-control-min));
    min-block-size: var(--minnow-pagination-item-size, var(--minnow-size-control-min));
    line-height: var(--minnow-pagination-line-height, var(--minnow-type-label-md-line-height));
    font-weight: var(--minnow-pagination-font-weight, var(--minnow-type-label-md-font-weight));
  }

  /* The controls. Link and button modes look the same (visual spec, assumption 5). */
  [part~='page'],
  [part='previous'],
  [part='next'] {
    /* The visually hidden names sit inside their control. */
    position: relative;
    gap: var(--minnow-space-1);
    margin: var(--minnow-space-0);
    padding-block: var(--minnow-space-0);
    padding-inline: var(--minnow-pagination-item-padding-inline, var(--minnow-space-2));
    border-width: var(--minnow-space-0);
    border-radius: var(--minnow-pagination-item-radius, var(--minnow-radius-control));
    background-color: var(--minnow-pagination-item-bg, transparent);
    color: var(--minnow-pagination-item-color, var(--minnow-color-text));
    font-family: inherit;
    font-size: inherit;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    text-decoration-line: none;
    transition-property: background-color, border-color, color;
    transition-duration: var(
      --minnow-pagination-motion-duration,
      var(--minnow-motion-duration-short)
    );
    transition-timing-function: var(--minnow-motion-easing);
  }

  @media (hover: hover) {
    [part~='page']:hover,
    a[part='previous']:hover,
    a[part='next']:hover,
    button[part='previous']:hover,
    button[part='next']:hover {
      background-color: var(--minnow-pagination-item-bg-hover, var(--minnow-color-surface-hover));
    }
  }

  [part~='page']:active,
  a[part='previous']:active,
  a[part='next']:active,
  button[part='previous']:active,
  button[part='next']:active {
    background-color: var(--minnow-pagination-item-bg-hover, var(--minnow-color-surface-hover));
  }

  /* Only the current page has an edge (visual spec 2.4), so the others keep their measured width. */
  [part~='current'] {
    border: var(--minnow-border-width) solid;
    border-color: var(--minnow-pagination-current-border-color, var(--minnow-color-action-bg));
    background-color: var(--minnow-pagination-current-bg, var(--minnow-color-action-bg));
    color: var(--minnow-pagination-current-color, var(--minnow-color-action-fg));
    font-weight: var(--minnow-pagination-current-font-weight, var(--minnow-font-weight-strong));
  }

  @media (hover: hover) {
    [part~='current']:hover {
      background-color: var(
        --minnow-pagination-current-bg-hover,
        var(--minnow-color-action-bg-hover)
      );
    }
  }

  [part~='current']:active {
    background-color: var(
      --minnow-pagination-current-bg-pressed,
      var(--minnow-color-action-bg-pressed)
    );
  }

  [part~='page']:focus:not(:focus-visible),
  [part='previous']:focus:not(:focus-visible),
  [part='next']:focus:not(:focus-visible) {
    outline-style: none;
  }

  [part~='page']:focus-visible,
  [part='previous']:focus-visible,
  [part='next']:focus-visible {
    outline-style: solid;
    outline-width: var(--minnow-pagination-focus-ring-width, var(--minnow-focus-ring-width));
    outline-color: var(--minnow-pagination-focus-ring-color, var(--minnow-focus-ring-color));
    outline-offset: var(--minnow-pagination-focus-ring-offset, var(--minnow-focus-ring-offset));
  }

  [part='icon'] {
    flex: none;
    inline-size: 1em;
    block-size: 1em;
  }

  /* Previous on the first page, Next on the last: space kept, hidden from everyone. */
  .placeholder {
    visibility: hidden;
  }

  /* The chevrons point the way they lead (MIRRORED_ICONS); a flip has no logical form. */
  :host(:dir(rtl)) [part='icon'] {
    transform: scaleX(-1);
  }

  [part~='ellipsis'] {
    color: var(--minnow-pagination-ellipsis-color, var(--minnow-color-text-subtle));
  }

  /* The full layout shows the list; the compact one shows the summary instead. */
  [part='summary'] {
    display: none;
    font-size: var(--minnow-pagination-summary-font-size, var(--minnow-type-label-md-font-size));
    line-height: var(--minnow-pagination-line-height, var(--minnow-type-label-md-line-height));
    font-weight: var(--minnow-pagination-font-weight, var(--minnow-type-label-md-font-weight));
    font-variant-numeric: tabular-nums;
    color: var(--minnow-pagination-summary-color, var(--minnow-color-text-subtle));
  }

  :host([compact]) [part='list'] {
    display: none;
  }

  :host([compact]) [part='summary'] {
    display: inline;
  }

  @container minnow-pagination (inline-size < 33rem) {
    [part='list'] {
      display: none;
    }

    [part='summary'] {
      display: inline;
    }
  }

  .read {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /*
   * Forced colors: items in LinkText (link mode) or ButtonText, the current page in Highlight and
   * HighlightText with a HighlightText edge, the ring and ellipsis in CanvasText. System colors
   * only as token values (CLAUDE.md section 4). The current page draws its own Highlight fill
   * (forced-color-adjust: none), or Chromium's text backplate hides its HighlightText (CLAUDE.md
   * section 5, Forced colors). No shadow is drawn, so there is none to remove.
   */
  @media (forced-colors: active) {
    :host {
      --minnow-pagination-item-color: ButtonText;
      --minnow-pagination-item-bg: ButtonFace;
      --minnow-pagination-current-bg: Highlight;
      --minnow-pagination-current-bg-hover: Highlight;
      --minnow-pagination-current-bg-pressed: Highlight;
      --minnow-pagination-current-color: HighlightText;
      --minnow-pagination-current-border-color: HighlightText;
      --minnow-pagination-ellipsis-color: CanvasText;
      --minnow-pagination-focus-ring-color: CanvasText;
    }

    :host(:state(link)) {
      --minnow-pagination-item-color: LinkText;
      --minnow-pagination-item-bg: Canvas;
    }

    [part~='current'] {
      forced-color-adjust: none;
    }
  }
`;
