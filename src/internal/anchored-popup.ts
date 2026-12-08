import { css } from 'lit';

/**
 * Anchored popup foundation (tooltip.spec.md, "Anchored popup foundation"). A `popover="manual"`
 * element shown in the top layer and positioned next to its trigger with CSS anchor positioning,
 * no JavaScript positioning. Built for Tooltip; Select's listbox, Menu Button, and Combobox will
 * reuse it. Built for Tooltip; Select added three opt-in rules for list popups (select.spec.md
 * decision P): `data-align="start"`, `data-match-anchor-width`, and `data-scroll`. Tooltip
 * opts into none of them.
 *
 * The anchor is set by element reference, not `anchor-name`: `showPopover({ source })` makes
 * `source` the popover's implicit anchor element (HTML "show popover" steps), and
 * `position-anchor: auto` uses it. This works when the trigger is in another tree (a Minnow
 * component's shadow root), where tree-scoped anchor names would not match.
 */

/** Shows `popover` anchored to `source`. Does nothing if it is already showing. */
export function showAnchored(popover: HTMLElement, source: HTMLElement): void {
  if (!popover.matches(':popover-open')) popover.showPopover({ source });
}

/**
 * The public `placement` words of Tooltip, Popover, and Drawer (drawer.spec.md decision B,
 * applied to Tooltip and Popover 2026-12-07): `start` / `end` are the inline sides and follow
 * the writing direction; `top` / `bottom` are the block sides. Each maps to the logical side
 * the styles below use in `data-placement`.
 */
export const PLACEMENT_SIDES = {
  top: 'block-start',
  bottom: 'block-end',
  start: 'inline-start',
  end: 'inline-end',
} as const;

/** One of the public `placement` words. */
export type MinnowPlacement = keyof typeof PLACEMENT_SIDES;

/** The logical side for a `placement` word, or for `fallback` when the word is unknown. */
export function placementSide(placement: string, fallback: MinnowPlacement): string {
  return (PLACEMENT_SIDES as Record<string, string>)[placement] ?? PLACEMENT_SIDES[fallback];
}

/** Hides `popover`. Does nothing if it is not showing. */
export function hideAnchored(popover: HTMLElement): void {
  if (popover.matches(':popover-open')) popover.hidePopover();
}

/**
 * Positioning for the popover element, which must carry a `data-placement` attribute
 * (`block-start`, `block-end`, `inline-start`, `inline-end`). The `self-*` position-area
 * keywords resolve against the popover's own writing mode, which it inherits from its host, so
 * placement follows the page direction: plain logical keywords would resolve against the top
 * layer's containing block, which is always the document's direction (found in Stage 6: an
 * `inline-end` tooltip in `dir="rtl"` sat on the right). Flips to the opposite side when there is no room, and is not
 * shown while the anchor is scrolled out of view. Spacing from the anchor (a margin on the
 * anchor side) is the component's, from its own offset token.
 */
export const anchoredPopupStyles = css`
  [popover] {
    position-anchor: auto;
    position-try-fallbacks: flip-block, flip-inline;
    position-visibility: anchors-visible;
    inset: auto;
    margin: 0;
  }

  [popover][data-placement='block-start'] {
    position-area: self-block-start;
    justify-self: anchor-center;
  }

  [popover][data-placement='block-end'] {
    position-area: self-block-end;
    justify-self: anchor-center;
  }

  [popover][data-placement='inline-start'] {
    position-area: self-inline-start;
    align-self: anchor-center;
  }

  [popover][data-placement='inline-end'] {
    position-area: self-inline-end;
    align-self: anchor-center;
  }

  /*
   * Opt-in for list popups (Select; Menu Button and Combobox next), select.spec.md decision P.
   * data-align="start": aligned with the anchor's inline-start edge, growing toward inline-end
   * (like a native select), instead of centered. Only the block-end side is built (Select).
   */
  [popover][data-placement='block-end'][data-align='start'] {
    position-area: self-block-end span-self-inline-end;
    justify-self: self-start;
  }

  /* data-match-anchor-width: at least as wide as the anchor. */
  [popover][data-match-anchor-width] {
    min-inline-size: anchor-size(self-inline);
  }

  /*
   * data-scroll: scrolls within a maximum height that never exceeds the space available on its
   * side (in a position-area, 100% is that space). The component sets the maximum through the
   * private --_minnow-popup-max-block-size; the default is the semantic popup token. The side
   * with more room is tried first, so a long list opens where it has space instead of shrinking.
   * Known defect: WebKit reports support for position-try-order but ignores it, so there a
   * list near the bottom of the viewport stays below, squeezed into the space left (measured in
   * Select's Stage 6; accepted 2026-11-12).
   */
  [popover][data-scroll] {
    max-block-size: min(
      var(--_minnow-popup-max-block-size, var(--minnow-popup-max-block-size)),
      100%
    );
    overflow-y: auto;
    position-try-order: most-block-size;
  }
`;
