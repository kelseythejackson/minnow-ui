/**
 * Tracks what pauses an automatic change: the mouse over an element, focus inside it, and a
 * hidden page. Shared by rotation (Carousel and Random Content, `rotation.ts`) and Toast's timers
 * (toast.spec.md decision D).
 *
 * - Hovering starts with a `pointermove` over the element, not `pointerenter`: content scrolled or
 *   laid out under a pointer that stays still gets `pointerenter` (and `:hover`) with no
 *   `pointermove`, and a stale pointer position (the mouse left the page without a
 *   `pointerleave`) would otherwise pause with nobody pointing at it (found 2026-12-06 on the docs
 *   site). Touch never hovers.
 * - Focus inside: from `focusin` until a `focusout` whose new target is outside the element
 *   (through shadow roots).
 * - Page hidden: `document.hidden`, kept current from `visibilitychange`.
 *
 * `onChange` runs after each change; `onFocusEnter` runs on every `focusin` (Carousel stops
 * rotation there instead of pausing).
 */

export interface PauseOptions {
  /** Called after any of the three conditions changes, with which one changed. */
  onChange: (changed: 'hover' | 'focus' | 'page') => void;
  /** Called on every `focusin` on the element. */
  onFocusEnter?: () => void;
}

/** Whether `node` is `container` or inside it, through shadow roots. */
export function composedContains(container: Node, node: Node | null): boolean {
  for (let n = node; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
    if (n === container) return true;
  }
  return false;
}

export class PauseController {
  /** The mouse is over the element. */
  hovered = false;

  /** Focus is inside the element. */
  focusInside = false;

  /** The page is hidden. */
  pageHidden = false;

  private target: HTMLElement | null = null;

  constructor(private readonly options: PauseOptions) {}

  /** Any of the three conditions holds. */
  get paused(): boolean {
    return this.hovered || this.focusInside || this.pageHidden;
  }

  /** Starts watching `target` (stops watching any earlier one). */
  connect(target: HTMLElement): void {
    if (this.target === target) return;
    this.disconnect();
    this.target = target;
    target.addEventListener('focusin', this.handleFocusin);
    target.addEventListener('focusout', this.handleFocusout);
    target.addEventListener('pointermove', this.handlePointermove);
    target.addEventListener('pointerleave', this.handlePointerleave);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.pageHidden = document.hidden;
  }

  /** Stops watching, and forgets hover and focus. */
  disconnect(): void {
    const target = this.target;
    if (!target) return;
    this.target = null;
    target.removeEventListener('focusin', this.handleFocusin);
    target.removeEventListener('focusout', this.handleFocusout);
    target.removeEventListener('pointermove', this.handlePointermove);
    target.removeEventListener('pointerleave', this.handlePointerleave);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.hovered = false;
    this.focusInside = false;
  }

  private readonly handleFocusin = (): void => {
    this.focusInside = true;
    this.options.onFocusEnter?.();
    this.options.onChange('focus');
  };

  private readonly handleFocusout = (event: FocusEvent): void => {
    // Focus moving to another element inside keeps it paused.
    if (this.target && composedContains(this.target, event.relatedTarget as Node | null)) return;
    this.focusInside = false;
    this.options.onChange('focus');
  };

  /** Moves fire often, so only the first one counts. */
  private readonly handlePointermove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || this.hovered) return;
    this.hovered = true;
    this.options.onChange('hover');
  };

  private readonly handlePointerleave = (): void => {
    if (!this.hovered) return;
    this.hovered = false;
    this.options.onChange('hover');
  };

  private readonly handleVisibility = (): void => {
    this.pageHidden = document.hidden;
    this.options.onChange('page');
  };
}
