import { LitElement, html } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { LocalizeController } from '../../internal/localize.js';
import { variantConverter } from '../../internal/variant.js';
import { onModalLayerChange, topModalLayer } from '../../internal/modal-layer.js';
import { regionStyles } from './toast.styles.js';
import { PauseController, composedContains } from '../../internal/pause.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import {
  isToastItem,
  regionMove,
  toastChanged,
  toastHotkeyOrigin,
  toastPaused,
  toastQueued,
  toastRemoveOnClose,
  toastShown,
} from './toast-item.js';
import type { MinnowToast } from './toast.js';

/** Where the region sits (toast.spec.md, API). Logical: `end` follows the direction. */
export const TOAST_PLACEMENTS = [
  'top-start',
  'top-center',
  'top-end',
  'bottom-start',
  'bottom-center',
  'bottom-end',
] as const;

/** One of `TOAST_PLACEMENTS`; the default is `bottom-end`. */
export type MinnowToastPlacement = (typeof TOAST_PLACEMENTS)[number];

/** The character-key warning is logged once per page (WCAG 2.1.4). */
const warned = { characterKey: false };

/** Options for `MinnowToastRegion.toast()`. */
export interface MinnowToastOptions {
  /** Tone: `info`, `success`, `warning`, or `danger`; unset is neutral. */
  variant?: MinnowToast['variant'];
  /** Announce with `role="alert"`, interrupting. For failures only. */
  assertive?: boolean;
  /** Milliseconds shown; see `MinnowToast.duration`. */
  duration?: number;
  /** A short title, read before the message. */
  heading?: string;
}

/**
 * The page's one place for toasts: a named region in the top layer that stacks them, shows at most
 * `max` at a time, and pauses every timer while the pointer or focus is inside it. Its hotkey (F8)
 * focuses the newest toast. Inside a modal dialog's `toasts` slot it keeps toasts usable
 * (toast.spec.md, decision E). There is no WAI-ARIA APG pattern for toasts (toast.spec.md,
 * Deviations).
 *
 * @summary Toast region. Spec: src/components/toast/toast.spec.md
 *
 * @attr {string} label - The region's name. Unset: the `notifications` term ("Notifications (F8)").
 * @attr {'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end'} placement - The corner or edge. Logical, so `end` follows the direction. An unknown value reads as `bottom-end` and logs one warning per page. Where the region would entirely cover the element that has focus, it is drawn at the other edge (top or bottom) until it wouldn't. Reflects.
 * @attr {number} max - How many toasts show at once; later ones wait, timers not started. At least 1.
 * @attr {string} hotkey - A `KeyboardEvent.key` value that focuses the newest toast; `""` turns it off. Character keys are refused with a warning.
 *
 * @slot - `minnow-toast` elements.
 *
 * @csspart base - The region and stack.
 *
 * @cssstate in-dialog - Moved into a modal dialog, so its toasts stay usable there.
 * @cssstate flipped - Drawn at the other edge (top for a bottom placement, and the reverse), because at its own it would entirely cover the element that has focus.
 *
 * @cssprop --minnow-toast-inline-size - Toast width. Falls back to `--minnow-size-toast` (24rem), never more than the viewport minus the insets; below 40em the region spans the width.
 * @cssprop --minnow-toast-region-gap - Between toasts. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-toast-region-inset - Distance from the viewport edges. Falls back to `--minnow-space-4`.
 */
@customElement('minnow-toast-region')
export class MinnowToastRegion extends LitElement {
  static override styles = regionStyles;

  private readonly internals: ElementInternals = this.attachInternals();

  private readonly localize = new LocalizeController(this);

  @query('[part="base"]') private readonly base!: HTMLElement | null;

  /** How many toasts are shown (open and not queued); the popover is open while it is above 0. */
  private shownCount = 0;

  /** While the region is in a modal dialog: the dialog, and a marker where it came from. */
  private layer: Element | null = null;
  private home: { marker: Comment; slot: string | null } | null = null;

  /** Set during the region's own moves, so disconnecting doesn't reset it. */
  private moving = false;

  private unsubscribe: (() => void) | null = null;

  /** Where focus was when the hotkey moved it into the region (toast.spec.md, Focus rules). */
  private hotkeyOrigin: Element | null = null;

  /** Hover over the region, focus inside it, and a hidden page pause every toast's timer. */
  private readonly pauses = new PauseController({ onChange: () => this.syncPaused() });

  private hotkeyListening = false;

  /**
   * The element last focused inside the region, until focus lands somewhere else on the page.
   * A dialog closing hands focus back to its invoker; when that is a toast's action inside the
   * closing dialog, the action can't take it, and WebKit leaves focus on the body without a
   * `focusout` (CLAUDE.md section 5, Tag row). The move back puts focus on it again (decision E).
   * While the region is in an open modal dialog, focus reaches the body only by that dialog
   * closing.
   */
  private lastFocused: HTMLElement | null = null;

  /** Focus to put back once the popover is shown again after a move. */
  private refocus: HTMLElement | null = null;

  /**
   * Drawn at the other block edge, because at its own the region would entirely cover the
   * element that has focus (WCAG 2.4.11; Stage 9 amendment S1). `:state(flipped)`.
   */
  @state() private flipped = false;

  /** The pending frame for the cover check, and whether its listeners are attached. */
  private coverFrame = 0;
  private coverWatching = false;
  private readonly coverResize = new ResizeObserver(() => this.scheduleCoverCheck());

  constructor() {
    super();
    this.addEventListener('focusin', this.handleFocusin);
  }

  private readonly handleFocusin = (event: FocusEvent): void => {
    const target = event.composedPath()[0];
    if (target instanceof HTMLElement) this.lastFocused = target;
  };

  /** Focus landing outside the region forgets `lastFocused`. */
  private readonly handleDocumentFocusin = (event: FocusEvent): void => {
    const target = event.composedPath()[0];
    if (target instanceof Node && !composedContains(this, target)) this.lastFocused = null;
  };

  /** The region's name, overriding the `notifications` term. `undefined` until set. */
  @property() label: string | undefined;

  /** The corner or edge. */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter('minnow-toast-region', TOAST_PLACEMENTS, 'bottom-end', 'placement'),
  })
  placement: MinnowToastPlacement = 'bottom-end';

  /** How many toasts show at once. */
  @property({ type: Number }) max = 3;

  /** The key that focuses the newest toast; `""` turns it off. */
  @property() hotkey = 'F8';

  override connectedCallback(): void {
    super.connectedCallback();
    // The region reads its toasts (CLAUDE.md section 5, child upgrade order).
    customElements.upgrade(this);
    this.unsubscribe ??= onModalLayerChange(this.handleLayerChange);
    if (!this.hotkeyListening) {
      document.addEventListener('keydown', this.handleHotkey);
      document.addEventListener('focusin', this.handleDocumentFocusin);
      this.hotkeyListening = true;
    }
    // Re-sync after the page moves it: a popover leaves the top layer when it is moved or removed.
    // The region's own moves re-sync in the same update.
    if (!this.moving) this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.moving) return;
    this.unsubscribe?.();
    this.unsubscribe = null;
    document.removeEventListener('keydown', this.handleHotkey);
    document.removeEventListener('focusin', this.handleDocumentFocusin);
    this.hotkeyListening = false;
    this.lastFocused = null;
    this.hotkeyOrigin = null;
    this.watchCover(false);
    // Removed by the page while in a dialog: forget the way back.
    this.home?.marker.remove();
    this.home = null;
    this.layer = null;
  }

  protected override firstUpdated(): void {
    // The section is the region's box: the toasts are slotted into it, so hover and focus on any
    // toast reach it. It stays the same element when the region moves.
    if (this.base) this.pauses.connect(this.base);
  }

  /** @internal Lets `moveBefore()` move the region, keeping its state and focus inside it. */
  connectedMoveCallback(): void {}

  /** @internal Toast hook (toast-item.ts): a toast in the region opened or closed. */
  [toastChanged](): void {
    this.requestUpdate();
  }

  /** @internal Toast hook: where focus was before the hotkey, if it is still on the page. */
  [toastHotkeyOrigin](): Element | null {
    return this.hotkeyOrigin?.isConnected ? this.hotkeyOrigin : null;
  }

  /**
   * The hotkey in use: `hotkey`, or `''` when it is off or a character key, which would fire while
   * someone types (WCAG 2.1.4; logs one warning per page).
   */
  private activeHotkey(): string {
    const key = this.hotkey ?? '';
    if ([...key].length === 1) {
      if (!warned.characterKey) {
        warned.characterKey = true;
        console.warn(
          `<minnow-toast-region>: hotkey="${key}" is a character key, which would fire while ` +
            'someone types (WCAG 2.1.4). Use a key such as F8; the hotkey is off.',
        );
      }
      return '';
    }
    return key;
  }

  /**
   * The hotkey focuses the newest shown toast (the last in DOM order) and remembers where focus
   * was. Nothing when no toast is shown or a modifier is held (toast.spec.md, Keyboard).
   */
  private readonly handleHotkey = (event: KeyboardEvent): void => {
    const hotkey = this.activeHotkey();
    if (!hotkey || event.key !== hotkey || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const shown = [...this.children].filter((c) => isToastItem(c) && c[toastShown]());
    const newest = shown.at(-1);
    if (!newest || !isToastItem(newest)) return;
    event.preventDefault();
    const active = deepActiveElement();
    if (active && active !== document.body && !composedContains(this, active)) {
      this.hotkeyOrigin = active;
    }
    newest.focus();
  };

  /** Passes the region's pause state to its toasts. */
  private syncPaused(): void {
    for (const child of this.children)
      if (isToastItem(child)) child[toastPaused](this.pauses.paused);
  }

  private readonly handleLayerChange = (): void => {
    this.requestUpdate();
  };

  protected override updated(): void {
    this.syncToasts();
    // Join the topmost modal dialog when a toast is shown (or leave a dialog that has closed),
    // then show the popover again: moving it closes it (decision E, measured).
    if (this.shownCount > 0 || this.layer) this.placeInLayer();
    this.syncPopover();
    const refocus = this.refocus;
    this.refocus = null;
    if (refocus?.isConnected && deepActiveElement() !== refocus)
      refocus.focus({ preventScroll: true });
    if (this.layer) this.internals.states.add('in-dialog');
    else this.internals.states.delete('in-dialog');
    if (this.flipped) this.internals.states.add('flipped');
    else this.internals.states.delete('flipped');
    this.watchCover(this.shownCount > 0);
    this.scheduleCoverCheck();
  }

  /**
   * While toasts are shown, re-checks whether the region covers the focused element when focus
   * moves, the page scrolls or resizes, or the stack changes size.
   */
  private watchCover(on: boolean): void {
    if (on === this.coverWatching) return;
    this.coverWatching = on;
    const method = on ? 'addEventListener' : 'removeEventListener';
    document[method]('focusin', this.scheduleCoverCheck);
    document[method]('focusout', this.scheduleCoverCheck);
    document[method]('scroll', this.scheduleCoverCheck, { capture: true, passive: true });
    window[method]('resize', this.scheduleCoverCheck);
    if (on && this.base) this.coverResize.observe(this.base);
    else this.coverResize.disconnect();
  }

  private readonly scheduleCoverCheck = (): void => {
    if (this.coverFrame) return;
    this.coverFrame = requestAnimationFrame(() => {
      this.coverFrame = 0;
      const flip = this.shouldFlip();
      if (flip !== this.flipped) this.flipped = flip;
    });
  };

  /**
   * Whether the region belongs at the other block edge: at its own edge it would entirely cover
   * the visible part of the element that has focus, and at the other it wouldn't (WCAG 2.4.11).
   * The insets are the same at both edges, so the other position is the mirror image of this
   * one. While focus is inside the region it stays where it is, so a focused toast never jumps.
   */
  private shouldFlip(): boolean {
    const base = this.base;
    if (!base || !this.isConnected || !base.matches(':popover-open')) return false;
    const active = deepActiveElement();
    if (!active || active === document.body || active === document.documentElement) return false;
    if (composedContains(this, active)) return this.flipped;
    const viewWidth = document.documentElement.clientWidth;
    const viewHeight = document.documentElement.clientHeight;
    const rect = active.getBoundingClientRect();
    const target = {
      top: Math.max(rect.top, 0),
      bottom: Math.min(rect.bottom, viewHeight),
      left: Math.max(rect.left, 0),
      right: Math.min(rect.right, viewWidth),
    };
    if (target.bottom <= target.top || target.right <= target.left) return false;
    const box = base.getBoundingClientRect();
    const here = { top: box.top, bottom: box.bottom };
    const mirrored = { top: viewHeight - box.bottom, bottom: viewHeight - box.top };
    // Half a pixel of slack: Firefox lays the region out at fractional positions.
    const covers = (edge: { top: number; bottom: number }): boolean =>
      edge.top <= target.top + 0.5 &&
      edge.bottom >= target.bottom - 0.5 &&
      box.left <= target.left + 0.5 &&
      box.right >= target.right - 0.5;
    const [home, other] = this.flipped ? [mirrored, here] : [here, mirrored];
    return covers(home) && !covers(other);
  }

  /** Marks the open toasts after the first `max` (in DOM order) as queued. */
  private syncToasts(): void {
    const max = Math.max(1, Math.floor(Number(this.max)) || 1);
    let shown = 0;
    for (const child of this.children) {
      if (!isToastItem(child)) continue;
      const queued = child.open && shown >= max;
      if (child.open && !queued) shown++;
      child[toastQueued](queued);
      child[toastPaused](this.pauses.paused);
    }
    this.shownCount = shown;
  }

  /** Shows the popover while a toast is shown, so an empty region has no landmark (decision B). */
  private syncPopover(): void {
    const base = this.base;
    if (!base || !this.isConnected) return;
    const isOpen = base.matches(':popover-open');
    if (this.shownCount > 0 && !isOpen) base.showPopover();
    else if (this.shownCount === 0 && isOpen) base.hidePopover();
  }

  /**
   * Moves the region into the topmost modal dialog, or back to where the page put it. Outside an
   * open modal dialog, even a top-layer popover is inert (toast.spec.md decision E, measured).
   */
  private placeInLayer(): void {
    const target = topModalLayer();
    if ((target?.container ?? null) === this.layer) return;
    if (target) {
      if (!this.home) {
        const marker = document.createComment(' minnow-toast-region ');
        this.before(marker);
        this.home = { marker, slot: this.getAttribute('slot') };
      }
      if (this.layer?.localName === 'dialog') {
        this.layer.removeEventListener('close', this.handleLayerChange);
      }
      if (target.slot) this.setAttribute('slot', target.slot);
      else this.removeAttribute('slot');
      this.move(target.container, null);
      this.layer = target.container;
      // A native dialog can't tell the region it closed; its `close` event does.
      if (this.layer.localName === 'dialog') {
        this.layer.addEventListener('close', this.handleLayerChange);
      }
    } else if (this.home) {
      const { marker, slot } = this.home;
      if (this.layer?.localName === 'dialog') {
        this.layer.removeEventListener('close', this.handleLayerChange);
      }
      if (slot === null) this.removeAttribute('slot');
      else this.setAttribute('slot', slot);
      if (marker.parentNode) this.move(marker.parentNode, marker);
      marker.remove();
      this.home = null;
      this.layer = null;
    }
  }

  /**
   * Moves the region with `moveBefore()` where it exists (keeps focus), else inserts it and puts
   * back focus that was inside it (WebKit; Table's rule, CLAUDE.md section 5).
   */
  private move(parent: Node, before: Node | null): void {
    const movable = parent as Node & { moveBefore?(node: Node, child: Node | null): void };
    const active = deepActiveElement();
    const focusInside = active instanceof HTMLElement && composedContains(this, active);
    this.moving = true;
    regionMove.active = true;
    try {
      let moved = false;
      if (typeof movable.moveBefore === 'function') {
        try {
          movable.moveBefore(this, before);
          moved = true;
        } catch {
          // Fall through to an ordinary insert.
        }
      }
      if (!moved) parent.insertBefore(this, before);
    } finally {
      this.moving = false;
      regionMove.active = false;
    }
    // Put back after the popover is shown again: an element in a closed popover can't take focus.
    const dropped = this.lastFocused;
    if (focusInside && deepActiveElement() !== active) this.refocus = active;
    else if (!focusInside && dropped && composedContains(this, dropped)) {
      const now = deepActiveElement();
      if (now === null || now === document.body) this.refocus = dropped;
    }
  }

  /**
   * Creates a text toast, appends it, and shows it; it is removed when it closes. For markup or
   * actions, append a `minnow-toast` and call `show()`.
   */
  toast(message: string, options: MinnowToastOptions = {}): MinnowToast {
    const toast = document.createElement('minnow-toast');
    toast.textContent = message;
    if (options.heading !== undefined) {
      const heading = document.createElement('span');
      heading.slot = 'heading';
      heading.textContent = options.heading;
      toast.append(heading);
    }
    if (options.variant !== undefined) toast.variant = options.variant;
    if (options.assertive !== undefined) toast.assertive = options.assertive;
    if (options.duration !== undefined) toast.duration = options.duration;
    toast[toastRemoveOnClose] = true;
    this.append(toast);
    toast.show();
    return toast;
  }

  /** The region's accessible name. */
  private regionName(): string {
    return this.label ?? this.localize.term('notifications', this.activeHotkey()).trim();
  }

  protected override render() {
    // A named section is a `region` landmark; a manual popover puts it in the top layer, and it is
    // open only while a toast is shown (decision B).
    // Placement as two data attributes from the resolved property, so an unknown attribute value
    // is drawn as the default it reads as.
    const [block, inline] = (
      TOAST_PLACEMENTS.includes(this.placement) ? this.placement : 'bottom-end'
    ).split('-');
    const drawnBlock = this.flipped ? (block === 'top' ? 'bottom' : 'top') : block;
    return html`<section
      part="base"
      popover="manual"
      aria-label=${this.regionName()}
      data-block=${drawnBlock}
      data-inline=${inline}
    >
      <slot @slotchange=${() => this.requestUpdate()}></slot>
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-toast-region': MinnowToastRegion;
  }
}
