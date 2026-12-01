import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { normalizeBounds, numberOr, sanitize, type RangeBounds } from '../../internal/range.js';
import { styles } from './window-splitter.styles.js';
import { syncScrollStop } from '../../internal/scroll-region.js';

/** The splitter's line: between side-by-side panes (`vertical`) or stacked panes (`horizontal`). */
export type MinnowWindowSplitterOrientation = 'vertical' | 'horizontal';

/** Which side the primary pane is on: the inline start (or top), or the end (or bottom). */
export type MinnowWindowSplitterPrimaryPosition = 'start' | 'end';

/** Detail of `minnow-resize`. */
export interface MinnowResizeEventDetail {
  /** The primary pane's size, in percent; 0 while collapsed. */
  value: number;
  /** Whether the primary pane is collapsed. */
  collapsed: boolean;
}

declare global {
  interface HTMLElementEventMap {
    'minnow-resize': CustomEvent<MinnowResizeEventDetail>;
  }
}

/**
 * Two panes with a movable splitter between them. Implements the WAI-ARIA APG Window Splitter
 * pattern: a focusable separator whose value is the primary pane's size, moved by the arrow keys,
 * Home, End, and dragging; Enter collapses and restores the primary pane.
 *
 * @summary Window Splitter. Spec: src/components/window-splitter/window-splitter.spec.md
 *
 * @slot primary - The primary pane: the one the value sizes and Enter collapses.
 * @slot secondary - The other pane; it takes the remaining space.
 *
 * @attr {number} value - The starting size of the primary pane (`defaultValue`), in percent. Default 50.
 * @attr {number} min - The primary pane's smallest size, in percent. Default 0.
 * @attr {number} max - The primary pane's largest size, in percent. Default 100.
 * @attr {number} step - How far an arrow key moves the splitter, in percent. Default 5.
 * @attr {string} orientation - `vertical` (default: panes side by side) or `horizontal` (stacked panes): the splitter's line.
 * @attr {string} primary-position - `start` (default: the inline start or top) or `end`.
 * @attr {boolean} collapsed - The primary pane is collapsed: hidden, and the value is 0.
 * @attr {boolean} fixed - A fixed splitter: it only collapses and restores (Enter, a click); no arrows, Home, End, or dragging.
 * @attr {string} label - The splitter's name, when the primary pane has no heading to point at (an invisible name).
 * @attr {string} labelledby - The ID of the primary pane's visible heading, in the same tree; names the splitter and wins over `label`.
 * @attr {boolean} disabled - The splitter can't be focused or moved; the panes keep their sizes.
 *
 * @fires {CustomEvent<MinnowResizeEventDetail>} minnow-resize - The user moved the splitter, collapsed, or restored the pane. Bubbles and is composed. Not fired for changes in code.
 *
 * @csspart base - The grid: primary pane, splitter, secondary pane.
 * @csspart primary - Around the `primary` slot; scrolls its overflow.
 * @csspart secondary - Around the `secondary` slot; scrolls its overflow.
 * @csspart splitter - The focusable separator: a hit area at least 24px across.
 * @csspart handle - The visible line inside the hit area.
 *
 * @cssprop --minnow-window-splitter-size - The hit area across the splitter (24px, WCAG 2.5.8). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-window-splitter-line-width - The visible line. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-window-splitter-line-color - The line (3:1 against the panes). Falls back to `--minnow-color-border`.
 * @cssprop --minnow-window-splitter-line-color-hover - The line while hovered, dragged, or focused. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-window-splitter-fg-disabled - The line while disabled. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-window-splitter-focus-ring-color - Focus ring color. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-window-splitter-focus-ring-width - Focus ring width. Falls back to `--minnow-focus-ring-width`.
 */
@customElement('minnow-window-splitter')
export class MinnowWindowSplitter extends LitElement {
  static override styles = styles;

  /** The starting size of the primary pane, in percent (the `value` attribute) (decision D). */
  @property({ attribute: 'value', converter: numberOr(50), reflect: true }) defaultValue = 50;

  /** The primary pane's smallest size, in percent. */
  @property({ converter: numberOr(0), reflect: true }) min = 0;

  /** The primary pane's largest size, in percent. */
  @property({ converter: numberOr(100), reflect: true }) max = 100;

  /** How far an arrow key moves the splitter, in percent (decision F). */
  @property({ converter: numberOr(5), reflect: true }) step = 5;

  /** The splitter's line: `vertical` between side-by-side panes, `horizontal` between stacked ones (C). */
  @property({ reflect: true }) orientation: MinnowWindowSplitterOrientation = 'vertical';

  /** Which side the primary pane is on (decision C). */
  @property({ attribute: 'primary-position', reflect: true })
  primaryPosition: MinnowWindowSplitterPrimaryPosition = 'start';

  /** The primary pane is collapsed: hidden and inert; the value is 0 (decision E). */
  @property({ type: Boolean, reflect: true }) collapsed = false;

  /** A fixed splitter: it only collapses and restores (decision K). */
  @property({ type: Boolean, reflect: true }) fixed = false;

  /** The splitter's invisible name, when the primary pane has no heading (decision L). */
  @property() label?: string;

  /** The ID of the primary pane's visible heading; names the splitter and wins over `label` (L). */
  @property() labelledby?: string;

  /** Words for the value, read instead of the number (decision G). */
  @property({ attribute: false }) valueFormatter?: (value: number, collapsed: boolean) => string;

  /** The splitter can't be focused or moved. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** The value set by the user or code; `undefined` follows the default. */
  private valueRaw: number | undefined = undefined;

  /** The bounds in percent: `min`–`max`, any step (dragging lands anywhere). */
  protected get bounds(): RangeBounds {
    return normalizeBounds(this.min, this.max, 0.01);
  }

  /** The primary pane's size, in percent: within `min`–`max`, or 0 while collapsed (D, E). */
  get value(): number {
    if (this.collapsed) return 0;
    return sanitize(this.valueRaw ?? this.defaultValue, this.bounds);
  }
  set value(value: number) {
    const old = this.value;
    this.valueRaw = Number(value);
    this.requestUpdate('value', old);
  }

  /** Collapses the primary pane; no events. */
  collapse(): void {
    this.collapsed = true;
  }

  /** Restores the primary pane to its last size; no events. */
  expand(): void {
    this.collapsed = false;
  }

  /** Toggles the collapse, or sets it with `force`; no events. */
  toggle(force?: boolean): void {
    this.collapsed = force ?? !this.collapsed;
  }

  /** The words for the value from `valueFormatter`, or none (decision G). */
  get valueText(): string | undefined {
    const text = this.valueFormatter?.(this.value, this.collapsed);
    return text ? String(text) : undefined;
  }

  /** The shadow separator, once rendered. */
  private get splitter(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('[part="splitter"]') ?? null;
  }

  /** The slotted primary pane: the first element in the `primary` slot (read from the children). */
  private get primaryPane(): Element | null {
    return [...this.children].find((c) => c.getAttribute('slot') === 'primary') ?? null;
  }

  /** The `labelledby` heading, looked up in the splitter's own tree (decision L). */
  private get labelElement(): Element | null {
    if (!this.labelledby) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    return root.getElementById?.(this.labelledby) ?? null;
  }

  /** Set when collapsing hides the element that has focus; `updated` moves focus to the splitter. */
  private focusLeavingPane = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Focus is never lost (CLAUDE.md 3.5): if the pane about to be hidden holds focus, the
    // splitter takes it once the pane is hidden. Checked before the render hides it.
    if (changed.has('collapsed') && this.collapsed) {
      const pane = this.renderRoot?.querySelector<HTMLElement>('[part="primary"]');
      let active: Element | null = document.activeElement;
      while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
      const inPane =
        active !== null &&
        (this.primaryPane?.contains(active) === true || pane?.contains(active) === true);
      this.focusLeavingPane = inPane;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    const splitter = this.splitter;
    if (!splitter) return;
    if (changed.has('collapsed') || changed.has('value')) this.syncPaneFocus();
    if (this.focusLeavingPane) {
      this.focusLeavingPane = false;
      splitter.focus();
    }
    // Relationships that cross out of the shadow root go through element reflection: a shadow
    // element may point at an element in the host's tree (CLAUDE.md section 3.3, IDREFs).
    const pane = this.primaryPane;
    const controls = splitter.ariaControlsElements ?? [];
    if (controls.length !== (pane ? 1 : 0) || controls[0] !== pane) {
      splitter.ariaControlsElements = pane ? [pane] : null;
    }
    const heading = this.labelElement;
    const labelledBy = splitter.ariaLabelledByElements ?? [];
    if (labelledBy.length !== (heading ? 1 : 0) || labelledBy[0] !== heading) {
      splitter.ariaLabelledByElements = heading ? [heading] : null;
    }
  }

  private readonly handleSlotChange = (): void => {
    this.requestUpdate();
    this.observePanes();
  };

  /**
   * A pane that scrolls must be reachable by keyboard so its content can be scrolled (axe:
   * scrollable-region-focusable; Safari doesn't make scrollers focusable by itself). While a pane
   * overflows and holds nothing focusable, its wrapper takes `tabindex="0"`; otherwise it has none,
   * so panes with links or fields add no extra Tab stop. Re-checked whenever a pane or its content
   * changes size.
   */
  private readonly resizeObserver =
    typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.syncPaneFocus());

  private observePanes(): void {
    const observer = this.resizeObserver;
    if (!observer) return;
    observer.disconnect();
    for (const name of ['primary', 'secondary']) {
      const wrapper = this.renderRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
      if (!wrapper) continue;
      observer.observe(wrapper);
      const slot = wrapper.querySelector('slot');
      for (const el of slot?.assignedElements({ flatten: true }) ?? []) observer.observe(el);
    }
    this.syncPaneFocus();
  }

  private syncPaneFocus(): void {
    for (const name of ['primary', 'secondary']) {
      const wrapper = this.renderRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
      if (!wrapper) continue;
      const slot = wrapper.querySelector('slot');
      syncScrollStop(wrapper, slot?.assignedElements({ flatten: true }) ?? []);
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.observePanes();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resizeObserver?.disconnect();
  }

  protected override firstUpdated(): void {
    this.observePanes();
  }

  /** Tells the page the user moved the splitter, collapsed, or restored the pane (decision I). */
  private emitResize(): void {
    this.dispatchEvent(
      new CustomEvent<MinnowResizeEventDetail>('minnow-resize', {
        detail: { value: this.value, collapsed: this.collapsed },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * A user change: sets the size (expanding a collapsed pane) or the collapse, renders, and fires
   * `minnow-resize` when something changed.
   */
  private userSet(next: { value?: number; collapsed?: boolean }): void {
    const before = `${this.value}|${this.collapsed}`;
    if (next.value !== undefined) {
      this.valueRaw = sanitize(next.value, this.bounds);
      this.collapsed = false;
    }
    if (next.collapsed !== undefined) this.collapsed = next.collapsed;
    if (`${this.value}|${this.collapsed}` === before) return;
    this.requestUpdate();
    this.emitResize();
  }

  /**
   * Whether the primary pane is on the left (vertical splitter) or top (horizontal): there, moving
   * the splitter left or up shrinks it. The start is the right in right-to-left (decision C).
   */
  private get primaryBeforeSplitter(): boolean {
    const atStart = this.primaryPosition !== 'end';
    if (this.orientation === 'horizontal') return atStart;
    const rtl = getComputedStyle(this).direction === 'rtl';
    return atStart !== rtl;
  }

  /**
   * APG's keys: the arrows move the splitter on screen (Left / Right for a vertical splitter, Up /
   * Down for a horizontal one), Home and End go to `min` and `max`, Enter collapses and restores.
   * A fixed splitter has only Enter (decision K).
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (this.disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.userSet({ collapsed: !this.collapsed });
      return;
    }
    if (this.fixed) return;
    const vertical = this.orientation !== 'horizontal';
    const back = vertical ? 'ArrowLeft' : 'ArrowUp';
    const forward = vertical ? 'ArrowRight' : 'ArrowDown';
    const { min, max } = this.bounds;
    let next: number;
    if (event.key === back || event.key === forward) {
      // Moving toward the primary pane shrinks it.
      const grows = (event.key === forward) === this.primaryBeforeSplitter;
      if (this.collapsed) {
        if (!grows) return;
        next = Math.max(min, this.step);
      } else {
        next = this.value + (grows ? this.step : -this.step);
      }
    } else if (event.key === 'Home') {
      next = min;
    } else if (event.key === 'End') {
      next = max;
    } else {
      return;
    }
    event.preventDefault();
    this.userSet({ value: next });
  };

  /** A press on the splitter: a drag moves it; a press without a drag toggles the collapse (J). */
  private drag: { pointerId: number; x: number; y: number; moved: boolean } | null = null;

  /** Pixels the pointer moves before a press counts as a drag, not a click. */
  private static readonly dragThreshold = 3;

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.disabled || event.button !== 0 || !event.isPrimary) return;
    const splitter = event.currentTarget as HTMLElement;
    event.preventDefault(); // no text selection; focus is set below
    splitter.focus({ preventScroll: true });
    try {
      splitter.setPointerCapture(event.pointerId);
    } catch {
      // A pointer that isn't active (an event made by script) can't be captured; the drag still
      // follows moves over the splitter.
    }
    this.drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  };

  /** The value under the pointer: the primary pane's share of the length left by the splitter. */
  private valueAt(clientX: number, clientY: number): number {
    const base = this.renderRoot.querySelector<HTMLElement>('[part="base"]')!;
    const splitter = this.splitter!;
    const rect = base.getBoundingClientRect();
    const vertical = this.orientation !== 'horizontal';
    const length = vertical ? rect.width : rect.height;
    const size = vertical ? splitter.offsetWidth : splitter.offsetHeight;
    const travel = length - size;
    if (travel <= 0) return this.value;
    const before = this.primaryBeforeSplitter;
    const pos = vertical
      ? before
        ? clientX - rect.left
        : rect.right - clientX
      : before
        ? clientY - rect.top
        : rect.bottom - clientY;
    return ((pos - size / 2) / travel) * 100;
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!drag.moved) {
      const distance = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
      if (distance < MinnowWindowSplitter.dragThreshold || this.fixed) return;
      drag.moved = true;
      this.renderRoot.querySelector('[part="base"]')?.setAttribute('data-dragging', '');
    }
    this.userSet({ value: this.valueAt(event.clientX, event.clientY) });
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.drag = null;
    this.renderRoot.querySelector('[part="base"]')?.removeAttribute('data-dragging');
    if (!drag.moved && event.type === 'pointerup') {
      // A click without a drag: the single-pointer alternative to dragging (WCAG 2.5.7).
      this.userSet({ collapsed: !this.collapsed });
    }
  };

  /**
   * The primary pane, the splitter, and the secondary pane, in reading order: the primary pane
   * comes first when it is at the start, last when it is at the end (decision C).
   */
  protected override render() {
    const value = this.value;
    const text = this.valueText;
    const named = Boolean(this.labelledby && this.labelElement);
    const primary = html`<div part="primary" ?hidden=${this.collapsed} ?inert=${this.collapsed}>
      <slot name="primary" @slotchange=${this.handleSlotChange}></slot>
    </div>`;
    const secondary = html`<div part="secondary">
      <slot name="secondary"></slot>
    </div>`;
    // The minimum the splitter reports is 0: Enter can always collapse the primary pane (E).
    const splitter = html`<div
      part="splitter"
      role="separator"
      tabindex=${this.disabled ? nothing : '0'}
      aria-orientation=${this.orientation === 'horizontal' ? 'horizontal' : 'vertical'}
      aria-valuenow=${String(value)}
      aria-valuemin="0"
      aria-valuemax=${String(this.bounds.max)}
      aria-valuetext=${text ?? nothing}
      aria-label=${!named && this.label ? this.label : nothing}
      aria-disabled=${this.disabled ? 'true' : nothing}
      @keydown=${this.handleKeydown}
      @pointerdown=${this.handlePointerDown}
      @pointermove=${this.handlePointerMove}
      @pointerup=${this.handlePointerUp}
      @pointercancel=${this.handlePointerUp}
    >
      <span part="handle" aria-hidden="true"></span>
    </div>`;
    const atStart = this.primaryPosition !== 'end';
    return html`<div part="base" style=${`--_value: ${value}`}>
      ${atStart ? primary : secondary} ${splitter} ${atStart ? secondary : primary}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-window-splitter': MinnowWindowSplitter;
  }
}
