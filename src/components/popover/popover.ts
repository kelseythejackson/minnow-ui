import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import {
  OpenContractMixin,
  dispatchOpenEvent,
  type MinnowOpenEventDetail,
} from '../../internal/open-contract.js';
import {
  anchoredPopupStyles,
  hideAnchored,
  placementSide,
  showAnchored,
} from '../../internal/anchored-popup.js';
import { actAfterClick } from '../../internal/activation.js';
import { resolveDescriptionTarget } from '../../internal/describedby-controller.js';
import { isTabbable } from '../../internal/focusable.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import { syncScrollStop } from '../../internal/scroll-region.js';
import { variantConverter } from '../../internal/variant.js';
import { styles } from './popover.styles.js';

/**
 * Sides of the trigger the panel can take (popover.spec.md, decision I, amended 2026-12-07):
 * `top` and `bottom` are the block sides; `start` and `end` follow the writing direction.
 */
export const POPOVER_PLACEMENTS = ['bottom', 'top', 'start', 'end'] as const;

/** One of `POPOVER_PLACEMENTS`; the default is `bottom` (below the trigger). */
export type MinnowPopoverPlacement = (typeof POPOVER_PLACEMENTS)[number];

/**
 * What caused an open or a close (popover.spec.md, decision F). Opening is always `trigger`.
 * `outside` covers a press outside and another popover opening (decision H).
 */
export const POPOVER_CLOSE_CAUSES = ['trigger', 'escape', 'outside', 'focus'] as const;

/** One of `POPOVER_CLOSE_CAUSES`. */
export type MinnowPopoverCloseCause = (typeof POPOVER_CLOSE_CAUSES)[number];

/**
 * Detail of the popover's open-contract events: the open-contract detail plus what caused it.
 * The event names are declared in `HTMLElementEventMap` by Disclosure (CLAUDE.md section 5,
 * event typing), so only the detail type is exported here.
 */
export interface MinnowPopoverOpenEventDetail extends MinnowOpenEventDetail {
  cause: MinnowPopoverCloseCause;
}

/** Warnings are logged once per page, not once per popover (Dialog and Card's rule). */
const warned = new Set<'name' | 'expanded' | 'modal'>();

function warnOnce(kind: 'name' | 'expanded' | 'modal', message: string, element: Element): void {
  if (warned.has(kind)) return;
  warned.add(kind);
  console.warn(`minnow-popover: ${message}`, element);
}

/** Open popovers, for one at a time (decision H). */
const openPopovers = new Set<MinnowPopover>();

/** The parent of `node` across shadow boundaries (a shadow root's parent is its host). */
function composedParent(node: Node): Node | null {
  return node.parentNode instanceof ShadowRoot ? node.parentNode.host : node.parentNode;
}

/** Whether `inner` is `outer` or inside it, across shadow boundaries. */
function composedContains(outer: Node, inner: Node | null): boolean {
  for (let n: Node | null = inner; n; n = composedParent(n)) if (n === outer) return true;
  return false;
}

/** The nearest open modal `<dialog>` around `node`, across shadow boundaries, or `null`. */
function modalDialogAround(node: Node): Element | null {
  for (let n = composedParent(node); n; n = composedParent(n)) {
    if (n instanceof HTMLDialogElement && n.matches(':modal')) return n;
  }
  return null;
}

/**
 * A non-modal panel shown next to the button that opens it, above the page. No APG pattern:
 * the trigger follows Disclosure (`aria-expanded`), the panel follows Dialog's non-modal parts
 * (a named `dialog`, Escape, focus in on open and back to the trigger on close). It closes on
 * Escape, a press outside, or focus leaving it, and only one is open at a time.
 *
 * Place it right after its trigger and name the trigger with `for`.
 *
 * @summary Popover. Spec: src/components/popover/popover.spec.md
 *
 * @attr {boolean} open - Whether the panel is shown. Reflects. Has no effect without a trigger.
 * @attr {string} for - ID of the trigger element, in the same tree. The `trigger` property wins over it.
 * @attr {string} label - The panel's accessible name when it has no heading.
 * @attr {string} placement - Side of the trigger: `bottom` (default), `top`, `start`, or `end`. `start` and `end` follow the writing direction. Flips when there is no room. Unknown values read as `bottom` and warn once.
 *
 * @slot - The panel's content: text, links, and controls.
 * @slot heading - A heading that names the panel.
 *
 * @fires {CustomEvent<MinnowPopoverOpenEventDetail>} minnow-before-open - The user activated the trigger while closed. Cancelable. `detail: { open: true, cause: 'trigger' }`.
 * @fires {CustomEvent<MinnowPopoverOpenEventDetail>} minnow-open - It is shown, anchored, and focus has moved in. `detail: { open: true, cause: 'trigger' }`.
 * @fires {CustomEvent<MinnowPopoverOpenEventDetail>} minnow-before-close - The trigger, Escape, a press outside, focus leaving, or another popover opening is about to close it. Cancelable. `detail: { open: false, cause }`.
 * @fires {CustomEvent<MinnowPopoverOpenEventDetail>} minnow-close - It is hidden and focus has moved. `detail: { open: false, cause }`.
 *
 * @csspart base - The panel: a `role="dialog"` element shown as a popover in the top layer.
 * @csspart header - Wraps the heading slot.
 * @csspart body - Wraps the default slot; scrolls when the panel is capped.
 *
 * @cssprop --minnow-popover-bg - Background. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-popover-fg - Text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-popover-border-width - Border width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-popover-border-color - Border color (3:1 against the page). Falls back to `--minnow-color-border`.
 * @cssprop --minnow-popover-radius - Corners. Falls back to `--minnow-radius-popup`.
 * @cssprop --minnow-popover-padding - Padding of the header and body. Falls back to `--minnow-space-4`.
 * @cssprop --minnow-popover-gap - Space between the header and the body. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-popover-offset - Gap between the trigger and the panel. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-popover-max-inline-size - Width cap; never wider than the viewport minus `--minnow-space-4` on each side. Falls back to `--minnow-popup-max-inline-size`.
 * @cssprop --minnow-popover-max-block-size - Height cap; the body scrolls past it. Falls back to `--minnow-popup-max-block-size`.
 * @cssprop --minnow-popover-shadow - Elevation. Falls back to `--minnow-shadow-raised`; none in forced colors.
 * @cssprop --minnow-popover-motion-duration - Fade in and out. Falls back to `--minnow-motion-duration-short` (0s under reduced motion).
 * @cssprop --minnow-popover-focus-ring-color - Focus ring on the panel or its scrolling body. Falls back to `--minnow-focus-ring-color`.
 */
@customElement('minnow-popover')
export class MinnowPopover extends OpenContractMixin(LitElement) {
  static override styles = [anchoredPopupStyles, styles];

  /** The trigger set through the `trigger` property; wins over `for`. */
  private explicitTrigger: HTMLElement | null = null;

  /** The trigger currently linked, and its element that carries `aria-expanded` and `aria-controls`. */
  private linkedTrigger: HTMLElement | null = null;
  private linkedTarget: Element | null = null;

  /** Whether Minnow wrote the target's `aria-expanded` (removed on unlink only if so; decision G). */
  private wroteExpanded = false;

  /** Whether the `heading` slot has content, read from the light-DOM children before each render. */
  @state() private hasHeading = false;

  /** Set for the render a user action causes: why it opened or closed (decision F). */
  private pendingCause: MinnowPopoverCloseCause | null = null;

  /** Whether focus was inside the panel when a close began (read in `willUpdate`). */
  private focusWasInside = false;

  /** Watches for the trigger being removed while open (spec, Focus rules). */
  private observer: MutationObserver | null = null;

  /** Re-checks whether the scrolling body needs to be a Tab stop while open (scroll-region.ts). */
  private resizeObserver: ResizeObserver | null = null;

  /** ID of the trigger element, in the same tree. */
  @property({ attribute: 'for' }) htmlFor = '';

  /**
   * The trigger element. Setting it wins over `for`; reading it returns the resolved trigger,
   * or `null`.
   */
  @property({ attribute: false })
  get trigger(): HTMLElement | null {
    if (this.explicitTrigger) return this.explicitTrigger;
    if (!this.htmlFor || !this.isConnected) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    return root.getElementById?.(this.htmlFor) ?? null;
  }
  set trigger(value: HTMLElement | null) {
    const old = this.trigger;
    this.explicitTrigger = value;
    this.requestUpdate('trigger', old);
  }

  /** The panel's accessible name when it has no heading. */
  @property() label?: string;

  /** Side of the trigger. `start` and `end` follow the writing direction. Flips when there is no room. */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter('minnow-popover', POPOVER_PLACEMENTS, 'bottom', 'placement'),
  })
  placement: MinnowPopoverPlacement = 'bottom';

  constructor() {
    super();
    // Escape and focus leaving, from inside the panel (light-DOM content bubbles to the host).
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('focusout', this.handleFocusOut);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A popover parsed before its trigger finds it once the document has loaded (Tooltip's
    // rule). Lit doesn't re-render a reconnected element, so request an update to link the
    // trigger again (CLAUDE.md section 5, Link row).
    if (!this.trigger && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.requestUpdate(), { once: true });
    }
    this.requestUpdate();
    this.scheduleNameCheck();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    // Close without events, and take back the trigger states Minnow wrote (spec, Lifecycle).
    const base = this.base;
    if (base) hideAnchored(base);
    this.open = false;
    this.stopWatchingWhileOpen();
    openPopovers.delete(this);
    this.unlinkTrigger();
  }

  /** Opens it anchored to the trigger, without events or moving focus (decision J). */
  override show(): void {
    if (this.trigger) super.show();
  }

  /**
   * Opens or closes it without events (`force` picks the state), returning the new state. Stays
   * closed, returning `false`, without a trigger.
   */
  override toggle(force?: boolean): boolean {
    return this.trigger ? super.toggle(force) : false;
  }

  /**
   * Moves focus into the open panel: its `autofocus` element, else its first focusable element,
   * else the panel itself (decision E). Does nothing while closed (decision J).
   */
  override focus(options?: FocusOptions): void {
    if (this.open && this.base?.matches(':popover-open')) this.focusInitial(options);
  }

  private get base(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('[part="base"]') ?? null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Read before the render: `slotchange` fires after the first one, so a popover inserted and
    // opened in one task would have no name yet (CLAUDE.md section 5, slotted content).
    this.hasHeading = [...this.children].some((child) => child.slot === 'heading');
    // Open contract: without a trigger there is nothing to anchor to.
    if (this.open && !this.trigger) this.open = false;
    // Focus inside a panel about to be hidden is detected now, before hiding drops it.
    if (changed.has('open') && !this.open) {
      this.focusWasInside = composedContains(this, deepActiveElement());
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (this.trigger !== this.linkedTrigger || !this.linkedTarget) this.linkTrigger();
    if (!changed.has('open')) return;
    const base = this.base!;
    const source = this.linkedTarget ?? this.trigger;
    const cause = this.pendingCause;
    if (this.open && source instanceof HTMLElement) {
      this.closeOthers(cause !== null);
      openPopovers.add(this);
      showAnchored(base, source);
      this.watchWhileOpen();
      this.warnIfOutsideModal(source);
      // Decision E on a user open; decision J: code opening it leaves focus where it is.
      if (cause) this.focusInitial();
    } else {
      hideAnchored(base);
      this.stopWatchingWhileOpen();
      openPopovers.delete(this);
      base.removeAttribute('tabindex');
      this.returnFocus(cause);
    }
    this.writeExpanded();
  }

  /**
   * Opens or closes as the user asked (open contract): cancelable `minnow-before-*`, the change
   * rendered (focus moved), then `minnow-open` / `minnow-close`, with `cause` (decision F).
   * Returns whether it changed.
   */
  private userToggle(next: boolean, cause: MinnowPopoverCloseCause): boolean {
    if (next === this.open || (next && !this.trigger)) return false;
    const extra = { cause };
    const before = next ? 'minnow-before-open' : 'minnow-before-close';
    if (!dispatchOpenEvent(this, before, next, true, extra)) return false;
    this.pendingCause = cause;
    this.open = next;
    try {
      this.performUpdate();
    } finally {
      this.pendingCause = null;
    }
    dispatchOpenEvent(this, next ? 'minnow-open' : 'minnow-close', next, false, extra);
    return true;
  }

  /**
   * Decision H: opening this one closes every other open popover that doesn't contain it
   * (nested ones stay). A user open closes them as the same user action, with their events
   * (`cause: 'outside'`); `show()` closes them silently.
   */
  private closeOthers(byUser: boolean): void {
    for (const other of [...openPopovers]) {
      if (other === this || composedContains(other, this)) continue;
      if (byUser) other.userToggle(false, 'outside');
      else other.hide();
    }
  }

  /**
   * Focus after closing (spec, Focus rules): focus that was inside goes back to the trigger.
   * Focus that already left (`focus`) stays. A press outside lets the press decide: a focusable
   * element pressed takes focus, as a click gives it; otherwise focus returns to the trigger.
   */
  private returnFocus(cause: MinnowPopoverCloseCause | null): void {
    const wasInside = this.focusWasInside;
    this.focusWasInside = false;
    if (!wasInside || cause === 'focus') return;
    const target = this.linkedTarget as HTMLElement | null;
    if (cause !== 'outside') {
      target?.focus();
      return;
    }
    // The press's own focus change runs after `pointerdown` (as `mousedown`'s default).
    setTimeout(() => {
      const active = deepActiveElement();
      if (this.open) return;
      if (!active || active === document.body || composedContains(this, active)) target?.focus();
    });
  }

  /**
   * Initial focus (decision E): a slotted `autofocus` element, else the first tabbable content
   * (heading slot, then the default slot, in DOM order), else the panel with a temporary
   * `tabindex="-1"`. A Minnow control that hasn't rendered yet can't take focus: wait for it and
   * try once more, unless focus has moved on (CLAUDE.md section 5, focusing slotted components).
   */
  private focusInitial(options?: FocusOptions, retry = false): void {
    const base = this.base;
    if (!base) return;
    const candidates: HTMLElement[] = [];
    const auto = this.querySelector<HTMLElement>('[autofocus]');
    if (auto) candidates.push(auto);
    for (const el of this.querySelectorAll<HTMLElement>('*'))
      if (isTabbable(el)) candidates.push(el);
    for (const el of candidates) {
      el.focus(options);
      if (composedContains(el, deepActiveElement())) return;
    }
    if (!retry) {
      const pending: Promise<unknown>[] = [];
      for (const el of candidates) {
        const lit = el as Partial<{ hasUpdated: boolean; updateComplete: Promise<unknown> }>;
        if (lit.hasUpdated === false && lit.updateComplete) pending.push(lit.updateComplete);
      }
      if (pending.length) {
        void Promise.all(pending).then(() => {
          if (!this.open) return;
          const active = deepActiveElement();
          if (active === base || !active || active === document.body) {
            this.focusInitial(options, true);
          }
        });
      }
    }
    base.setAttribute('tabindex', '-1');
    base.focus(options);
  }

  /** The panel's fallback `tabindex` lasts only while it has focus. */
  private readonly handleBaseBlur = (): void => {
    this.base?.removeAttribute('tabindex');
  };

  /**
   * Escape, with focus inside the panel or on the trigger, closes it (decision D). Consumed only
   * while open, and only if nothing inside used it first (a Select's open list, a Tooltip), so
   * the first Escape closes the inner popup and a modal dialog around stays open.
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.open || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    this.userToggle(false, 'escape');
  };

  /** The trigger's click toggles it, after page listeners have had the chance to cancel it. */
  private readonly handleTriggerClick = (event: MouseEvent): void => {
    actAfterClick(event, () => this.userToggle(!this.open, 'trigger'));
  };

  /**
   * Focus leaving the panel and the trigger closes it (decision F). Only a move to a known
   * element counts: `relatedTarget` is null when the window loses focus, and when a press lands
   * on something that doesn't take focus (Safari's buttons), which the press-outside rule handles.
   */
  private readonly handleFocusOut = (event: FocusEvent): void => {
    if (!this.open) return;
    const next = event.relatedTarget as Node | null;
    if (!next || composedContains(this, next)) return;
    const trigger = this.linkedTrigger;
    if (trigger && composedContains(trigger, next)) return;
    this.userToggle(false, 'focus');
  };

  /** A press outside the panel and the trigger closes it (decision D). */
  private readonly handleDocumentPointerDown = (event: PointerEvent): void => {
    if (!this.open) return;
    const path = event.composedPath();
    if (path.includes(this)) return;
    if (this.linkedTrigger && path.includes(this.linkedTrigger)) return;
    this.userToggle(false, 'outside');
  };

  /**
   * A body that scrolls with nothing focusable inside is a Tab stop (CLAUDE.md section 5,
   * scrolling regions; spec, Flagged risks).
   */
  private syncBodyScroll(): void {
    const body = this.renderRoot.querySelector<HTMLElement>('[part="body"]');
    const slot = body?.querySelector('slot');
    if (body) syncScrollStop(body, slot?.assignedElements({ flatten: true }) ?? []);
  }

  /** Listeners and observers that exist only while open; removed on close and disconnect. */
  private watchWhileOpen(): void {
    this.syncBodyScroll();
    if (!this.resizeObserver && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.syncBodyScroll());
      const body = this.renderRoot.querySelector('[part="body"]');
      if (body) this.resizeObserver.observe(body);
      for (const child of this.children) this.resizeObserver.observe(child);
    }
    document.addEventListener('pointerdown', this.handleDocumentPointerDown, { capture: true });
    this.base?.addEventListener('blur', this.handleBaseBlur);
    if (!this.observer) {
      this.observer = new MutationObserver(() => {
        if (this.open && !this.linkedTrigger?.isConnected) this.hide();
      });
      this.observer.observe(document, { subtree: true, childList: true });
    }
  }

  private stopWatchingWhileOpen(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    document.removeEventListener('pointerdown', this.handleDocumentPointerDown, { capture: true });
    this.base?.removeEventListener('blur', this.handleBaseBlur);
    this.observer?.disconnect();
    this.observer = null;
  }

  /**
   * A popover outside an open modal dialog is inert (CLAUDE.md section 5, Toast row): warn once
   * when the trigger is in a modal dialog the popover isn't in.
   */
  private warnIfOutsideModal(source: Element): void {
    const modal = modalDialogAround(source);
    if (modal && !composedContains(modal, this)) {
      warnOnce(
        'modal',
        'the trigger is inside a modal dialog but the popover is not, so the panel cannot be used. Place the popover next to its trigger, inside the dialog.',
        this,
      );
    }
  }

  /**
   * Links the trigger's focusable element to this popover: `aria-controls` by element reflection,
   * pointing outward, and `aria-expanded` (decision G). A Minnow trigger that hasn't rendered yet
   * is linked once it has. The trigger's `click` and `keydown` (Escape) are listened to here.
   */
  private linkTrigger(): void {
    this.unlinkTrigger();
    const trigger = this.trigger;
    if (!trigger || !this.isConnected) return;
    this.linkedTrigger = trigger;
    trigger.addEventListener('click', this.handleTriggerClick);
    trigger.addEventListener('keydown', this.handleKeydown);
    trigger.addEventListener('focusout', this.handleFocusOut);
    const target = resolveDescriptionTarget(trigger);
    if (!target) {
      const pending = (trigger as Partial<{ updateComplete: Promise<unknown> }>).updateComplete;
      void pending?.then(() => {
        if (this.linkedTrigger === trigger && !this.linkedTarget && this.isConnected) {
          this.linkTrigger();
        }
      });
      return;
    }
    this.linkedTarget = target;
    const controls = target.ariaControlsElements ?? [];
    if (!controls.includes(this)) target.ariaControlsElements = [...controls, this];
    if (target.hasAttribute('aria-expanded')) {
      warnOnce(
        'expanded',
        'the trigger already has aria-expanded, so the popover leaves it alone. Remove it and the popover keeps it in step with the panel.',
        trigger,
      );
    } else {
      this.wroteExpanded = true;
    }
    this.writeExpanded();
  }

  /** Writes the target's `aria-expanded` from `open`, only if Minnow owns it. */
  private writeExpanded(): void {
    if (this.wroteExpanded) this.linkedTarget?.setAttribute('aria-expanded', String(this.open));
  }

  /** Removes only what this popover wrote on the trigger (Link's `aria-current` rule). */
  private unlinkTrigger(): void {
    const trigger = this.linkedTrigger;
    if (trigger) {
      trigger.removeEventListener('click', this.handleTriggerClick);
      trigger.removeEventListener('keydown', this.handleKeydown);
      trigger.removeEventListener('focusout', this.handleFocusOut);
    }
    const target = this.linkedTarget;
    if (target) {
      const remaining = (target.ariaControlsElements ?? []).filter((el) => el !== this);
      target.ariaControlsElements = remaining.length ? remaining : null;
      if (this.wroteExpanded) target.removeAttribute('aria-expanded');
    }
    this.wroteExpanded = false;
    this.linkedTrigger = null;
    this.linkedTarget = null;
  }

  /** Checks the name after parsing, or a task after connecting (Dialog's rule). */
  private scheduleNameCheck(): void {
    if (warned.has('name')) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.warnIfNoName(), { once: true });
    } else {
      setTimeout(() => this.warnIfNoName());
    }
  }

  private warnIfNoName(): void {
    if (!this.isConnected || this.label || this.hasHeading) return;
    warnOnce(
      'name',
      'this popover has no name. Put a heading in the "heading" slot, or set label, so screen readers announce what the panel is for.',
      this,
    );
  }

  /** Content added to or removed from a slot later: render again, which re-reads it. */
  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
    if (this.open) {
      // New content: observe it, and re-check the body's Tab stop.
      for (const child of this.children) this.resizeObserver?.observe(child);
      this.syncBodyScroll();
    }
  };

  override render() {
    // A non-modal dialog shown as a popover (decision C, amendment C1): a <div role="dialog">,
    // not a <dialog>. A <dialog> shown with showPopover() runs the dialog focusing steps and takes
    // focus even on show() from code (decision J), and Chromium exposes it as modal; a <div> does
    // neither (measured 2026-12-07 in all three engines; CLAUDE.md section 5, Popover row). Named
    // by the heading slot's wrapper in the same shadow root, else by `label`.
    return html`<div
      part="base"
      role="dialog"
      popover="manual"
      data-placement=${placementSide(this.placement, 'bottom')}
      aria-labelledby=${this.hasHeading ? 'header' : nothing}
      aria-label=${this.label || nothing}
    >
      <div part="header" id="header" ?hidden=${!this.hasHeading}>
        <slot name="heading" @slotchange=${this.handleSlotChange}></slot>
      </div>
      <div part="body"><slot @slotchange=${this.handleSlotChange}></slot></div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-popover': MinnowPopover;
  }
}
