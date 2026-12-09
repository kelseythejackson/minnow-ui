import { LitElement, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { PropertyValues } from 'lit';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { addDescriptionToAll, removeDescription } from '../../internal/describedby-controller.js';
import {
  anchoredPopupStyles,
  hideAnchored,
  placementSide,
  showAnchored,
} from '../../internal/anchored-popup.js';
import { styles } from './tooltip.styles.js';

/**
 * Values accepted by `MinnowTooltip.placement`: `top` and `bottom` are the block sides; `start`
 * and `end` are the inline sides and follow the writing direction.
 */
export type MinnowTooltipPlacement = 'top' | 'bottom' | 'start' | 'end';

/**
 * Sets the host's role. A module function rather than an assignment in the constructor, which
 * the manifest analyzer would list as a public `role` field.
 */
function setTooltipRole(internals: ElementInternals): void {
  internals.role = 'tooltip';
}

/** The open tooltip, if any: one at a time (spec, B9). */
const registry: { open: MinnowTooltip | null } = { open: null };

/** The focused element, looking inside shadow roots. */
function deepActiveElement(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

/** Whether a trigger is disabled (native `disabled`, or a Minnow control's `disabled`). */
function isDisabled(trigger: Element): boolean {
  return (
    trigger.matches(':disabled') || (trigger as Partial<{ disabled: boolean }>).disabled === true
  );
}

/**
 * A short description shown when its trigger is hovered or receives keyboard focus. Follows the
 * WAI-ARIA APG Tooltip pattern (work in progress) and WCAG 2.2 SC 1.4.13: the host has role
 * `tooltip` through `ElementInternals`, and the trigger's focusable element references it as
 * its description.
 *
 * @summary Tooltip. Spec: src/components/tooltip/tooltip.spec.md
 *
 * @attr {string} for - ID of the trigger element, in the same tree. The `trigger` property wins over it.
 * @attr {string} placement - Preferred side of the trigger: `top` (default), `bottom`, `start`, or `end`. `start` and `end` follow the writing direction. Flips when there is no room. Unknown values show as `top`.
 * @attr {number} hover-delay - Milliseconds a pointer rests on the trigger before it opens. Default 500.
 * @attr {number} focus-delay - Milliseconds after keyboard focus before it opens. Default 0.
 * @attr {number} close-delay - Milliseconds it stays after the pointer leaves, so the pointer can move onto it. Default 150.
 * @attr {boolean} open - Whether it is shown. Reflects. Has no effect without a trigger.
 *
 * @slot - The tooltip text. Text and inline phrasing only; no links, buttons, or form controls.
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - A hover or keyboard focus is about to open it. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - Pointer leave, blur, Escape, or another tooltip opening is about to close it. Cancelable, except for Escape. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened it; it is shown and positioned. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed it. `detail: { open: false }`.
 *
 * @csspart base - The visible tooltip box, in the top layer.
 *
 * @cssprop --minnow-tooltip-bg - Background. Falls back to `--minnow-color-surface-inverse`.
 * @cssprop --minnow-tooltip-fg - Text. Falls back to `--minnow-color-text-inverse`.
 * @cssprop --minnow-tooltip-border-width - Border width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-tooltip-border-color - Border color (3:1 against the page). Falls back to `--minnow-color-surface-inverse`.
 * @cssprop --minnow-tooltip-radius - Corners. Falls back to `--minnow-radius-box`.
 * @cssprop --minnow-tooltip-padding-block - Block padding. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-tooltip-padding-inline - Inline padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-tooltip-offset - Gap between the trigger and the tooltip. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-tooltip-max-inline-size - Line length before the text wraps. Falls back to `--minnow-popup-max-inline-size`.
 * @cssprop --minnow-tooltip-shadow - Elevation. Falls back to `--minnow-shadow-raised`; none in forced colors.
 */
@customElement('minnow-tooltip')
export class MinnowTooltip extends OpenContractMixin(LitElement) {
  static override styles = [anchoredPopupStyles, styles];

  private readonly internals: ElementInternals = this.attachInternals();

  /** The trigger set through the `trigger` property; wins over `for`. */
  private explicitTrigger: Element | null = null;

  /** The trigger currently linked, and the element that carries the description. */
  private linkedTrigger: Element | null = null;
  private linkedTargets: Element[] = [];

  /** Where the user's pointer and keyboard focus are (spec, behavior rules B1–B4). */
  private pointerOnTrigger = false;
  private pointerOnTooltip = false;
  private keyboardFocused = false;

  /** Set by Escape; it does not reopen until the trigger loses hover and focus. */
  private dismissed = false;

  private openTimer: ReturnType<typeof setTimeout> | undefined;
  private closeTimer: ReturnType<typeof setTimeout> | undefined;

  /** Watches for the trigger being removed or disabled while open (B10). */
  private observer: MutationObserver | null = null;

  constructor() {
    super();
    // The host is the tooltip (spec, decision A). Role only through ElementInternals.
    setTooltipRole(this.internals);
  }

  /** ID of the trigger element, in the same tree. */
  @property({ attribute: 'for', reflect: true }) htmlFor = '';

  /**
   * The trigger element. Setting it wins over `for`; reading it returns the resolved trigger,
   * or `null`.
   */
  @property({ attribute: false })
  get trigger(): Element | null {
    if (this.explicitTrigger) return this.explicitTrigger;
    if (!this.htmlFor) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    return root.getElementById?.(this.htmlFor) ?? null;
  }
  set trigger(value: Element | null) {
    const old = this.trigger;
    this.explicitTrigger = value;
    this.requestUpdate('trigger', old);
  }

  /** Preferred side of the trigger. `start` and `end` follow the writing direction. Flips when there is no room. */
  @property({ reflect: true }) placement: MinnowTooltipPlacement = 'top';

  /** Milliseconds a pointer must rest on the trigger before the tooltip opens. */
  @property({ type: Number, attribute: 'hover-delay' }) hoverDelay = 500;

  /** Milliseconds after keyboard focus before the tooltip opens. */
  @property({ type: Number, attribute: 'focus-delay' }) focusDelay = 0;

  /** Milliseconds the tooltip stays after the pointer leaves, so it can move onto the tooltip. */
  @property({ type: Number, attribute: 'close-delay' }) closeDelay = 150;

  override connectedCallback(): void {
    super.connectedCallback();
    // A tooltip parsed before its trigger finds it once the document has loaded.
    if (!this.trigger && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.requestUpdate(), { once: true });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.clearTimers();
    this.stopWatchingWhileOpen();
    this.unlinkTrigger();
    if (registry.open === this) registry.open = null;
  }

  /** Opens it anchored to the trigger, without events. Does nothing without a trigger. */
  override show(): void {
    if (this.trigger) super.show();
  }

  /**
   * Toggles, or sets to `force` when given, without events. Returns the new state, which stays
   * `false` without a trigger.
   */
  override toggle(force?: boolean): boolean {
    return this.trigger ? super.toggle(force) : false;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Open contract rule 6: without a trigger there is nothing to anchor to.
    if (this.open && !this.trigger) this.open = false;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (this.trigger !== this.linkedTrigger || !this.linkedTargets.length) this.linkTrigger();
    if (changed.has('open')) {
      const popover = this.renderRoot.querySelector<HTMLElement>('[part="base"]')!;
      if (this.open && this.trigger instanceof HTMLElement) {
        // One at a time (B9): opening this one closes any other, as the same user action.
        if (registry.open && registry.open !== this) registry.open.closeForAnother();
        registry.open = this;
        showAnchored(popover, this.anchorElement(this.trigger));
        this.watchWhileOpen();
      } else {
        hideAnchored(popover);
        this.stopWatchingWhileOpen();
        if (registry.open === this) registry.open = null;
      }
    }
  }

  /**
   * What the tooltip points at: the one element it describes (a Minnow control's inner button,
   * field, or range, from its `[ariaTarget]()` hook) when that has a box, else the trigger. A
   * host can be wider than its control (stretched in a flex column, or a label above a field),
   * and the tooltip would center on empty space. Several targets (Multi-Thumb Slider's two
   * thumbs) anchor to the trigger.
   */
  private anchorElement(trigger: HTMLElement): HTMLElement {
    const [target, ...rest] = this.linkedTargets;
    if (!rest.length && target instanceof HTMLElement && target.getClientRects().length) {
      return target;
    }
    return trigger;
  }

  /** Closed because another tooltip opened (B9): immediate, with the open contract's events. */
  private closeForAnother(): void {
    this.clearTimers();
    this.requestOpen(false);
  }

  private clearTimers(): void {
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
    this.openTimer = undefined;
    this.closeTimer = undefined;
  }

  /** Listeners and observers that exist only while open; removed on close and disconnect. */
  private watchWhileOpen(): void {
    document.addEventListener('keydown', this.handleDocumentKeydown, { capture: true });
    if (!this.observer) {
      this.observer = new MutationObserver(() => {
        const trigger = this.linkedTrigger;
        if (this.open && (!trigger?.isConnected || isDisabled(trigger))) this.hide();
      });
      this.observer.observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['disabled'],
      });
    }
  }

  private stopWatchingWhileOpen(): void {
    document.removeEventListener('keydown', this.handleDocumentKeydown, { capture: true });
    this.observer?.disconnect();
    this.observer = null;
  }

  /** B1 / B2: open after a delay, unless dismissed or the trigger is disabled. */
  private scheduleOpen(delay: number): void {
    clearTimeout(this.closeTimer);
    if (this.open || this.dismissed || this.openTimer !== undefined) return;
    const trigger = this.linkedTrigger;
    if (!trigger || isDisabled(trigger)) return;
    const open = () => {
      this.openTimer = undefined;
      if (this.pointerOnTrigger || this.keyboardFocused) this.requestOpen(true);
    };
    if (delay <= 0) open();
    else this.openTimer = setTimeout(open, delay);
  }

  /** B3 / B4: close after the grace period once neither hover nor keyboard focus remains. */
  private scheduleClose(): void {
    if (this.pointerOnTrigger || this.pointerOnTooltip || this.keyboardFocused) return;
    clearTimeout(this.openTimer);
    this.openTimer = undefined;
    this.dismissed = false;
    if (!this.open) return;
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => {
      this.closeTimer = undefined;
      if (!this.pointerOnTrigger && !this.pointerOnTooltip && !this.keyboardFocused) {
        this.requestOpen(false);
      }
    }, this.closeDelay);
  }

  private readonly handleTriggerPointerEnter = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return; // B8: touch never opens it
    this.pointerOnTrigger = true;
    this.scheduleOpen(this.hoverDelay);
  };

  private readonly handleTriggerPointerLeave = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    this.pointerOnTrigger = false;
    this.scheduleClose();
  };

  private readonly handleTooltipPointerEnter = (): void => {
    this.pointerOnTooltip = true;
    clearTimeout(this.closeTimer);
  };

  private readonly handleTooltipPointerLeave = (): void => {
    this.pointerOnTooltip = false;
    this.scheduleClose();
  };

  /** B2: keyboard focus only; a click or tap does not match :focus-visible (B8, Deviations). */
  private readonly handleTriggerFocusIn = (): void => {
    if (!deepActiveElement()?.matches(':focus-visible')) return;
    this.keyboardFocused = true;
    this.scheduleOpen(this.focusDelay);
  };

  /** B4: blur closes at once when the pointer is not over the trigger or tooltip. */
  private readonly handleTriggerFocusOut = (): void => {
    if (!this.keyboardFocused) return;
    this.keyboardFocused = false;
    if (this.pointerOnTrigger || this.pointerOnTooltip) return;
    this.clearTimers();
    this.dismissed = false;
    if (this.open) this.requestOpen(false);
  };

  /**
   * B5: Escape dismisses from anywhere without moving focus or the pointer, and cannot be
   * canceled (decision G). The event is consumed so an enclosing dialog does not also close.
   */
  private readonly handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.open) return;
    event.preventDefault();
    event.stopPropagation();
    this.clearTimers();
    this.dismissed = true;
    this.requestOpen(false, false);
  };

  /**
   * Links the trigger's description target to this tooltip (spec, "Description controller"),
   * whether or not the tooltip is visible. A Minnow trigger that has not rendered yet is linked
   * once it has.
   */
  private linkTrigger(): void {
    this.unlinkTrigger();
    const trigger = this.trigger;
    if (!trigger || !this.isConnected) return;
    this.linkedTrigger = trigger;
    trigger.addEventListener('pointerenter', this.handleTriggerPointerEnter as EventListener);
    trigger.addEventListener('pointerleave', this.handleTriggerPointerLeave as EventListener);
    trigger.addEventListener('focusin', this.handleTriggerFocusIn);
    trigger.addEventListener('focusout', this.handleTriggerFocusOut);
    this.linkedTargets = addDescriptionToAll(trigger, this);
    const pending = (trigger as Partial<{ updateComplete: Promise<unknown> }>).updateComplete;
    if (!this.linkedTargets.length && pending) {
      void pending.then(() => {
        if (this.linkedTrigger === trigger && !this.linkedTargets.length && this.isConnected) {
          this.linkedTargets = addDescriptionToAll(trigger, this);
        }
      });
    }
  }

  private unlinkTrigger(): void {
    const trigger = this.linkedTrigger;
    if (trigger) {
      trigger.removeEventListener('pointerenter', this.handleTriggerPointerEnter as EventListener);
      trigger.removeEventListener('pointerleave', this.handleTriggerPointerLeave as EventListener);
      trigger.removeEventListener('focusin', this.handleTriggerFocusIn);
      trigger.removeEventListener('focusout', this.handleTriggerFocusOut);
    }
    this.pointerOnTrigger = false;
    this.keyboardFocused = false;
    for (const target of this.linkedTargets) removeDescription(target, this);
    this.linkedTrigger = null;
    this.linkedTargets = [];
  }

  override render() {
    // The visible box is a shadow popover (decision A); the host carries the role and text.
    return html`
      <div
        part="base"
        popover="manual"
        data-placement=${placementSide(this.placement, 'top')}
        @pointerenter=${this.handleTooltipPointerEnter}
        @pointerleave=${this.handleTooltipPointerLeave}
      >
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-tooltip': MinnowTooltip;
  }
}
