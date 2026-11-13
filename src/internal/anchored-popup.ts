import { css } from 'lit';

/**
 * Anchored popup foundation (tooltip.spec.md, "Anchored popup foundation"). A `popover="manual"`
 * element shown in the top layer and positioned next to its trigger with CSS anchor positioning,
 * no JavaScript positioning. Built for Tooltip; Select's listbox, Menu Button, and Combobox will
 * reuse it. Only what Tooltip uses is here: Select adds its own `max-block-size` / `overflow`
 * and `anchor-size()` width when it adopts this (decided 2026-11-12).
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
`;
