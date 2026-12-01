import { css } from 'lit';

/**
 * Styles for minnow-tree and minnow-tree-item (decision L). Every value is a component token with
 * a semantic fallback (CLAUDE.md section 4); system colors appear only as token values inside the
 * forced-colors blocks. Logical properties only, so indentation and the chevron follow the
 * direction.
 *
 * Each item's row is indented by `--minnow-tree-indent` × (level − 1); the item sets its depth on
 * the row. Parents show a chevron (pointing to the inline end when closed, down when open; mirrored
 * in right-to-left), end nodes a spacer of the same width, so labels line up. The chevron turns
 * over the short motion token (0s under reduced motion); nothing else moves.
 *
 * States: hover tints the row (devices that hover); a selected item (while the tree has selection)
 * has the selected background and a bar at the row's inline-start edge, so it isn't color alone;
 * keyboard focus draws an outline on the row, not around the item's open subtree; disabled items
 * use the disabled color; a busy item shows a static three-dot indicator (no animation).
 *
 * Forced colors: the selected row Highlight / HighlightText with the bar in HighlightText (the row
 * opts out of forced-color adjustment, or Chromium's text backplate hides its label), the focus
 * outline CanvasText, disabled GrayText; the chevron is `currentColor`.
 */
export const treeStyles = css`
  :host {
    display: block;
    color: var(--minnow-tree-fg, var(--minnow-color-text));
  }

  :host([hidden]) {
    display: none;
  }

  [part='base'] {
    display: block;
  }
`;

export const itemStyles = css`
  :host {
    display: block;
    --_indent: var(--minnow-tree-indent, var(--minnow-space-6));
    --_fg: var(--minnow-tree-fg, var(--minnow-color-text));
    --_bg-hover: var(--minnow-tree-bg-hover, var(--minnow-color-surface-hover));
    --_bg-selected: var(--minnow-tree-bg-selected, var(--minnow-color-selected-bg));
    --_fg-selected: var(--minnow-tree-fg-selected, var(--minnow-color-selected-fg));
    --_indicator-color: var(--minnow-tree-indicator-color, var(--minnow-color-action-bg));
    --_indicator-width: var(--minnow-tree-indicator-width, var(--minnow-indicator-width));
    --_fg-disabled: var(--minnow-tree-fg-disabled, var(--minnow-color-disabled-fg));
    --_chevron-size: var(--minnow-tree-chevron-size, var(--minnow-control-size));
    --_radius: var(--minnow-tree-radius, var(--minnow-radius-control));
    --_ring-color: var(--minnow-tree-focus-ring-color, var(--minnow-focus-ring-color));
    --_ring-width: var(--minnow-tree-focus-ring-width, var(--minnow-focus-ring-width));
    --_ring-offset: var(--minnow-tree-focus-ring-offset, var(--minnow-focus-ring-offset));
    outline: none;
  }

  :host([hidden]) {
    display: none;
  }

  [part='group'][hidden] {
    display: none;
  }

  [part='row'] {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--minnow-space-1);
    box-sizing: border-box;
    min-block-size: var(--minnow-tree-item-min-size, var(--minnow-target-size-min));
    padding-block: var(--minnow-tree-item-padding-block, var(--minnow-space-1));
    padding-inline-end: var(--minnow-tree-item-padding-inline, var(--minnow-space-2));
    padding-inline-start: calc(
      var(--minnow-tree-item-padding-inline, var(--minnow-space-2)) + var(--_indent) *
        var(--_depth, 0)
    );
    border-radius: var(--_radius);
    color: var(--_fg);
    cursor: pointer;
    user-select: none;
  }

  [part='chevron'],
  [part='spacer'] {
    display: inline-flex;
    flex: none;
    inline-size: var(--_chevron-size);
    block-size: var(--_chevron-size);
  }

  [part='chevron'] svg,
  [part='busy'] svg {
    display: block;
    inline-size: 100%;
    block-size: 100%;
  }

  [part='chevron'] {
    transition-property: transform;
    transition-duration: var(--minnow-motion-duration-short);
    transition-timing-function: var(--minnow-motion-easing);
  }

  :host(:dir(rtl)) [part='chevron'] {
    transform: scaleX(-1);
  }

  :host([open]) [part='chevron'] {
    transform: rotate(90deg);
  }

  [part='label'] {
    min-inline-size: var(--minnow-space-0);
    overflow-wrap: anywhere;
  }

  [part='busy'] {
    display: inline-flex;
    flex: none;
    inline-size: var(--_chevron-size);
    block-size: var(--_chevron-size);
    color: var(--minnow-color-text-subtle);
  }

  @media (hover: hover) {
    [part='row']:hover {
      background-color: var(--_bg-hover);
    }
  }

  /* Selected, only while the tree has selection (the item's selectable state). */
  :host(:state(selectable)[selected]) [part='row'] {
    background-color: var(--_bg-selected);
    color: var(--_fg-selected);
  }

  :host(:state(selectable)[selected]) [part='row']::before {
    content: '';
    position: absolute;
    inset-block: var(--minnow-space-1);
    inset-inline-start: var(--minnow-space-0);
    inline-size: var(--_indicator-width);
    border-radius: var(--minnow-radius-full);
    background-color: var(--_indicator-color);
  }

  /* Keyboard focus: an outline on the row only, not around the item's open subtree. */
  :host(:focus-visible) [part='row'] {
    outline-style: solid;
    outline-width: var(--_ring-width);
    outline-color: var(--_ring-color);
    outline-offset: calc(-1 * var(--_ring-width));
  }

  :host([disabled]) [part='row'] {
    color: var(--_fg-disabled);
    cursor: default;
  }

  /* System colors are set only as token values (CLAUDE.md section 4). */
  @media (forced-colors: active) {
    :host {
      --minnow-tree-bg-selected: Highlight;
      --minnow-tree-fg-selected: HighlightText;
      --minnow-tree-indicator-color: HighlightText;
      --minnow-tree-focus-ring-color: CanvasText;
      --minnow-tree-fg-disabled: GrayText;
    }

    /* Chromium paints its text backplate (Canvas) behind the selected row's HighlightText,
       hiding the label; the row's colors are already system colors, so opt the row out. */
    :host(:state(selectable)[selected]) [part='row'] {
      forced-color-adjust: none;
    }
  }
`;
