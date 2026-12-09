import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { iconTemplate } from '../../internal/icons.js';
import { LocalizeController } from '../../internal/localize.js';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import {
  caretAtEdge,
  isToolbarItem,
  toolbarItem,
  type ToolbarItemHandle,
  type ToolbarKey,
} from '../../internal/toolbar-item.js';
import { styles } from './toolbar.styles.js';

/** Which arrows move between the controls, and the layout. */
export type MinnowToolbarOrientation = 'horizontal' | 'vertical';

/** What happens to controls that don't fit on one row (amendment of 2026-12-08, decision P). */
export type MinnowToolbarOverflow = 'wrap' | 'expand';

/** Whether the vertical-and-expand warning was logged (decision S: once per page). */
let warnedVertical = false;

/** Whether `element` is a separator between groups. */
function isSeparator(element: Element): boolean {
  return element.getAttribute('role') === 'separator';
}

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setToolbarRole(internals: ElementInternals): void {
  internals.role = 'toolbar';
}

/** Native elements that can take focus (decision B); Minnow hosts are found by their shadow root. */
const NATIVE_FOCUSABLE =
  'a[href], area[href], button, input:not([type="hidden" i]), select, textarea, iframe, ' +
  '[contenteditable]:not([contenteditable="false" i]), [tabindex]';

/** Input types whose caret keys are text editing (decision E). */
const TEXT_INPUT = /^(text|search|url|tel|email|password)$/i;

/** Input types that use no arrow keys of their own; the toolbar takes them. */
const PLAIN_INPUT = /^(checkbox|radio|button|submit|reset|image|color|file|number)$/i;

/** Whether `element` is a control a toolbar moves to (decision B). */
function isCandidate(element: Element): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  if (element.getAttribute('role') === 'separator') return false;
  return (
    isToolbarItem(element) ||
    element.shadowRoot?.delegatesFocus === true ||
    element.matches(NATIVE_FOCUSABLE)
  );
}

/** Whether a stop can take focus: enabled and rendered. */
function isAvailable(element: HTMLElement): boolean {
  if ((element as HTMLElement & { disabled?: unknown }).disabled === true) return false;
  if (element.matches(':disabled')) return false;
  if (element.closest('[inert]')) return false;
  return element.getClientRects().length > 0;
}

/** Whether `node` is `container` or inside it, through shadow roots. */
function composedContains(container: Node, node: Node | null): boolean {
  for (let n = node; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
    if (n === container) return true;
  }
  return false;
}

/**
 * Whether a native control uses this key itself (decision E): a text field its caret keys (Left /
 * Right only away from its edges), a range its horizontal arrows and Home / End, a select or text
 * area or editable region every key. Buttons, links, checkboxes, radios, and number fields use
 * none of them.
 */
function nativeKeeps(item: HTMLElement, { event, step }: ToolbarKey): boolean {
  if (item instanceof HTMLTextAreaElement || item instanceof HTMLSelectElement) return true;
  if (item.isContentEditable) return true;
  if (!(item instanceof HTMLInputElement)) return false;
  if (TEXT_INPUT.test(item.type)) return step === 0 || !caretAtEdge(item, step);
  if (item.type === 'range') return /^(ArrowLeft|ArrowRight|Home|End)$/.test(event.key);
  return !PLAIN_INPUT.test(item.type);
}

/** One place focus can rest: the element to focus and the item it belongs to. */
interface Stop {
  el: HTMLElement;
  item: HTMLElement;
}

/**
 * A row (or column) of controls that is one Tab stop: the arrow keys move between the controls.
 * Implements the WAI-ARIA APG Toolbar pattern: the `toolbar` role on the host, and a roving
 * tabindex over the controls inside it, native or Minnow, at any depth (toolbar.spec.md,
 * decisions A and B).
 *
 * @summary Toolbar. Spec: src/components/toolbar/toolbar.spec.md
 *
 * Buttons and Menu Buttons without a `variant` take a quiet look inside a toolbar: no fill until
 * hovered, and a pressed toggle in the solid action color (amendment of 2026-12-08, decisions M
 * and N). With `overflow="expand"`, controls that don't fit on one row wait behind a "More
 * controls" button at the row's end, which shows them as more rows inside the band (decisions
 * P–S).
 *
 * @slot - The controls, directly or in wrappers; `role="separator"` elements between groups.
 *
 * @attr {string} label - The toolbar's name, when there's no visible label to point at.
 * @attr {string} labelledby - ID of a visible label in the toolbar's tree; wins over `label`.
 * @attr {'horizontal' | 'vertical'} orientation - Which arrows move between the controls (Left / Right, or Up / Down), and the layout: a wrapping row or a column. Default `horizontal`.
 * @attr {'wrap' | 'expand'} overflow - `wrap`: every control shows, on as many rows as it needs. `expand`: one row, and the controls that don't fit wait behind a "More controls" button at its end. Horizontal toolbars only. Default `wrap`.
 * @attr {boolean} open - With `overflow="expand"`, whether the controls that don't fit show as more rows.
 * @attr {string} more-label - The "More controls" button's name. Default: the locale's `moreControls` term ("More controls").
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - Cancelable. The user pressed "More controls" to show the overflow.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - Cancelable. The user pressed "More controls" to hide the overflow.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The overflow is showing, after a user action.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The overflow is hidden, after a user action.
 *
 * @csspart base - The band: the row or column, and with `overflow="expand"` the overflow rows.
 * @csspart row - With `overflow="expand"`, the first row and the "More controls" button.
 * @csspart toggle - The "More controls" button (a native `<button>`).
 * @csspart overflow - With `overflow="expand"`, the rows of controls that don't fit.
 *
 * @cssprop --minnow-toolbar-gap - Space between the controls and between rows. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-toolbar-padding - Space inside the band. Falls back to `--minnow-space-1` `--minnow-space-2` (block, inline).
 * @cssprop --minnow-toolbar-bg - The band's background. Falls back to `--minnow-color-surface-raised`.
 * @cssprop --minnow-toolbar-border-color - The band's border, when it has a width. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-toolbar-border-width - The band's border width. Falls back to `--minnow-space-0` (no border).
 * @cssprop --minnow-toolbar-radius - Corner radius. Falls back to `--minnow-radius-box`.
 * @cssprop --minnow-toolbar-separator-color - Lines drawn for `role="separator"` children. Falls back to `--minnow-color-border-subtle`.
 * @cssprop --minnow-toolbar-toggle-bg-open - The "More controls" button's background while the overflow shows. Falls back to `--minnow-color-border-subtle`.
 *
 * @cssstate overflowing - With `overflow="expand"`, some controls don't fit on the row.
 */
@customElement('minnow-toolbar')
export class MinnowToolbar extends OpenContractMixin(LitElement) {
  static override styles = styles;

  /** Children are placed in the row or the overflow by script. */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    slotAssignment: 'manual',
  };

  private readonly internals: ElementInternals = this.attachInternals();

  private readonly localize = new LocalizeController(this);

  /** The toolbar's name, when there's no visible label to point at (decision H). */
  @property() label?: string;

  /** ID of a visible label in the toolbar's tree; wins over `label` (decision H). */
  @property() labelledby?: string;

  /** Which arrows move between the controls, and the layout. */
  @property({ reflect: true }) orientation: MinnowToolbarOrientation = 'horizontal';

  /**
   * `wrap`: every control shows, on as many rows as it needs. `expand`: one row, and what doesn't
   * fit waits behind a "More controls" button. Horizontal toolbars only.
   */
  @property({ reflect: true, useDefault: true }) overflow: MinnowToolbarOverflow = 'wrap';

  /**
   * The "More controls" button's name. `undefined` until set: the locale's `moreControls` term,
   * "More controls".
   */
  @property({ attribute: 'more-label' }) moreLabel?: string;

  /** Whether some controls are in the overflow (the button shows only then). */
  @state() private isOverflowing = false;

  /** With `overflow="expand"`, whether some controls don't fit on the row. */
  get overflowing(): boolean {
    return this.isOverflowing;
  }

  /** The toolbar's children now in the overflow. */
  private overflowed = new Set<Element>();

  /** A focused control kept in the row although it doesn't fit (decision R). */
  private keptForFocus = false;

  /** The pending measuring frame. */
  private measureFrame = 0;

  /** Width changes, and controls that grow or shrink, re-measure the row (decision Q). */
  private readonly resizeObserver = new ResizeObserver(() => this.scheduleMeasure());

  constructor() {
    super();
    setToolbarRole(this.internals);
  }

  /** The controls that joined, with what each gave back (decision I). */
  private readonly handles = new Map<HTMLElement, ToolbarItemHandle>();

  /** Each item's own `tabindex` before it joined, restored when it leaves. */
  private readonly ownTabindex = new WeakMap<HTMLElement, string | null>();

  /** The item holding the Tab stop: the one that last had focus (decision G). */
  private stopItem: HTMLElement | null = null;

  /** The item that last had focus and its index, to recover focus if it's removed. */
  private focusedItem: HTMLElement | null = null;
  private focusedIndex = -1;

  /** Items come and go, and turn disabled or hidden: find them again. */
  private readonly observer = new MutationObserver((records) => {
    if (records.some((r) => r.type === 'childList' && r.target === this)) this.measure();
    this.recoverFocus(records);
    this.sync();
  });

  /** Whether the overflow applies: `expand` on a horizontal toolbar (decision S). */
  private get expanding(): boolean {
    return this.overflow === 'expand' && this.orientation !== 'vertical';
  }

  /** The "More controls" button. */
  private get toggleButton(): HTMLButtonElement | null {
    return this.shadowRoot?.querySelector<HTMLButtonElement>('[part="toggle"]') ?? null;
  }

  /** The toolbar's child that holds `element` (or `element` itself). */
  private topChild(element: Element): Element {
    let el = element;
    while (el.parentElement && el.parentElement !== this) el = el.parentElement;
    return el;
  }

  /**
   * The items with the "More controls" button among them, while it shows: after the row's
   * controls, before the overflow's (amendment, Semantics).
   */
  private stopItems(): HTMLElement[] {
    const items = this.items;
    const toggle = this.toggleButton;
    if (!toggle || !this.isOverflowing) return items;
    const at = items.findIndex((item) => this.overflowed.has(this.topChild(item)));
    if (at < 0) return [...items, toggle];
    return [...items.slice(0, at), toggle, ...items.slice(at)];
  }

  /** The controls the toolbar moves between, in order (decision B). */
  get items(): HTMLElement[] {
    const items: HTMLElement[] = [];
    for (const element of this.querySelectorAll('*')) {
      if (!isCandidate(element)) continue;
      // A nested toolbar's controls are its own; a control inside an item belongs to the item.
      if (element.parentElement?.closest('minnow-toolbar') !== this) continue;
      if (items.some((item) => item.contains(element))) continue;
      items.push(element);
    }
    return items;
  }

  /** Focuses the Tab stop: the control that last had focus, else the first enabled one. */
  override focus(options?: FocusOptions): void {
    this.sync();
    const stops = this.stopsOf(this.stopItems());
    (stops.find((stop) => stop.item === this.stopItem) ?? stops[0])?.el.focus(options);
  }

  override connectedCallback(): void {
    // Controls inserted with the toolbar upgrade after it connects (CLAUDE.md 5, upgrade order).
    customElements.upgrade(this);
    super.connectedCallback();
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('focusin', this.handleFocusin);
    this.observer.observe(this, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['disabled', 'hidden', 'inert', 'href', 'type', 'contenteditable', 'role'],
    });
    // A control defined later joins once it is (its shadow root marks it as an item).
    for (const undefinedElement of this.querySelectorAll(':not(:defined)')) {
      void customElements.whenDefined(undefinedElement.localName).then(() => {
        this.sync();
        this.scheduleMeasure();
      });
    }
    this.addEventListener('focusout', this.handleFocusout);
    this.resizeObserver.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    this.resizeObserver.disconnect();
    cancelAnimationFrame(this.measureFrame);
    this.measureFrame = 0;
    for (const item of [...this.handles.keys()]) this.release(item);
  }

  /** Set in `willUpdate` when the overflow closes with focus inside it. */
  private focusInsideClosing = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('open') && !this.open && changed.get('open') === true) {
      const active = deepActiveElement();
      this.focusInsideClosing =
        active !== null && [...this.overflowed].some((child) => composedContains(child, active));
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (
      !this.hasMeasured ||
      changed.has('overflow') ||
      (changed.has('orientation') && changed.get('orientation') !== undefined)
    ) {
      this.hasMeasured = true;
      this.measure();
    }
    if (this.overflow === 'expand' && this.orientation === 'vertical' && !warnedVertical) {
      warnedVertical = true;
      console.warn(
        'minnow-toolbar: overflow="expand" applies only to horizontal toolbars; a vertical toolbar wraps.',
      );
    }
    this.internals.states[this.isOverflowing ? 'add' : 'delete']('overflowing');
    // Closing with focus in the overflow: focus moves to the button (the open contract).
    if (this.focusInsideClosing) {
      this.focusInsideClosing = false;
      this.toggleButton?.focus();
    }
    this.syncName();
    // Horizontal is the toolbar role's default, so only vertical is stated.
    this.internals.ariaOrientation = this.orientation === 'vertical' ? 'vertical' : null;
    // Controls take keys by orientation: they join again with the new one.
    if (changed.has('orientation') && changed.get('orientation') !== undefined) {
      for (const item of [...this.handles.keys()]) this.release(item);
    }
    this.sync();
  }

  /** Whether the first update has measured the row. */
  private hasMeasured = false;

  /** Measures in the next frame, once however many changes ask (decision Q, Risks). */
  private scheduleMeasure(): void {
    if (this.measureFrame || !this.isConnected) return;
    this.measureFrame = requestAnimationFrame(() => {
      this.measureFrame = 0;
      this.measure();
      this.sync();
    });
  }

  /**
   * Places each child in the row or the overflow (decision Q). With `overflow="expand"`: whole
   * children from the end move to the overflow until the rest and the button fit on one row; a
   * focused child stays while the overflow is closed (decision R); the separator where the row
   * breaks shows in neither row (it would start or end a line). Otherwise every child is in the
   * row. Synchronous: every child is put in the row, measured, and placed before the next paint.
   */
  private measure(): void {
    const root = this.shadowRoot;
    const rowSlot = root?.querySelector<HTMLSlotElement>('slot[name="row"]');
    const overflowSlot = root?.querySelector<HTMLSlotElement>('slot[name="overflow"]');
    const row = root?.querySelector<HTMLElement>('[part="row"]');
    const toggle = this.toggleButton;
    if (!rowSlot || !overflowSlot || !row || !toggle) return;
    const nodes = [...this.childNodes].filter(
      (n): n is Element | Text => n instanceof Element || n instanceof Text,
    );
    const elements = nodes.filter((n): n is Element => n instanceof Element);
    const texts = nodes.filter((n): n is Text => n instanceof Text);
    rowSlot.assign(...nodes);
    overflowSlot.assign();
    for (const element of elements) this.resizeObserver.observe(element);

    let count = elements.length;
    let boundary: Element | null = null;
    this.keptForFocus = false;
    if (this.expanding && elements.length > 0) {
      const wasHidden = toggle.hidden;
      toggle.hidden = false;
      const available = row.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const toggleWidth = toggle.getBoundingClientRect().width;
      toggle.hidden = wasHidden;
      const widths = elements.map((el) => el.getBoundingClientRect().width);
      const fit = (budget: number): number => {
        let used = 0;
        let shown = 0;
        for (let i = 0; i < elements.length; i++) {
          if (widths[i] === 0) continue;
          const next = used + (shown > 0 ? gap : 0) + widths[i];
          if (next > budget + 0.5) return i;
          used = next;
          shown++;
        }
        return elements.length;
      };
      if (fit(available) < elements.length) {
        count = fit(available - toggleWidth - gap);
        // Decision R: a focused control stays in the row while the overflow is closed.
        const active = deepActiveElement();
        const focused = active ? elements.findIndex((el) => composedContains(el, active)) : -1;
        if (!this.open && focused >= count) {
          count = focused + 1;
          this.keptForFocus = true;
        }
        if (count < elements.length) {
          if (count > 0 && isSeparator(elements[count - 1])) boundary = elements[--count];
          else if (isSeparator(elements[count])) boundary = elements[count];
        }
      }
    }
    const inRow = elements.slice(0, count);
    const inOverflow = elements.slice(count).filter((el) => el !== boundary);
    rowSlot.assign(...texts, ...inRow);
    overflowSlot.assign(...inOverflow);
    this.overflowed = new Set(inOverflow);
    this.isOverflowing = this.expanding && inOverflow.length > 0;
  }

  /** A control kept in the row for focus moves once focus leaves it (decision R). */
  private readonly handleFocusout = (): void => {
    if (this.keptForFocus) this.scheduleMeasure();
  };

  /** The user pressed "More controls": the open contract's events around the change. */
  private readonly handleToggleClick = (): void => {
    this.requestOpen(!this.open);
  };

  /** Joins new items, releases ones that left, and sets the single Tab stop (decision G). */
  private sync(): void {
    if (!this.isConnected) return;
    const items = this.stopItems();
    for (const item of [...this.handles.keys()]) if (!items.includes(item)) this.release(item);
    for (const item of items) {
      if (this.handles.has(item)) continue;
      this.ownTabindex.set(item, item.getAttribute('tabindex'));
      const handle = isToolbarItem(item)
        ? item[toolbarItem]({ orientation: this.orientation })
        : {};
      this.handles.set(item, handle);
    }
    const stops = this.stopsOf(items);
    if (!stops.some((stop) => stop.item === this.stopItem)) {
      this.stopItem = this.nearestStop(items, stops);
    }
    for (const item of items) this.setStop(item, item === this.stopItem);
  }

  /** A control that left: undo what joining changed, and give back its own `tabindex`. */
  private release(item: HTMLElement): void {
    this.handles.get(item)?.leave?.();
    this.handles.delete(item);
    const own = this.ownTabindex.get(item);
    if (own === null || own === undefined) item.removeAttribute('tabindex');
    else item.setAttribute('tabindex', own);
  }

  private setStop(item: HTMLElement, isStop: boolean): void {
    const handle = this.handles.get(item);
    if (handle?.setStop) {
      handle.setStop(isStop);
      return;
    }
    const value = isStop ? '0' : '-1';
    if (item.getAttribute('tabindex') !== value) item.setAttribute('tabindex', value);
  }

  /** Every place focus can rest, in order: each item's stops (default: the item). */
  private stopsOf(items: readonly HTMLElement[]): Stop[] {
    return items.flatMap((item) =>
      (this.handles.get(item)?.stops?.() ?? [item]).filter(isAvailable).map((el) => ({ el, item })),
    );
  }

  /**
   * The item to hold the Tab stop when the last one left or turned unavailable: the one now in
   * its place, else the one before it, else the first available.
   */
  private nearestStop(items: readonly HTMLElement[], stops: readonly Stop[]): HTMLElement | null {
    const withStops = items.filter((item) => stops.some((stop) => stop.item === item));
    if (withStops.length === 0) return null;
    const from = this.focusedIndex;
    if (from < 0) return withStops[0];
    const after = items.slice(from).find((item) => withStops.includes(item));
    const before = items
      .slice(0, from)
      .reverse()
      .find((item) => withStops.includes(item));
    return after ?? before ?? withStops[0];
  }

  /** Focus that was on a control now removed moves to its neighbor (CLAUDE.md 3.5). */
  private recoverFocus(records: MutationRecord[]): void {
    const lost = this.focusedItem;
    if (!lost || composedContains(this, lost)) return;
    if (!records.some((r) => r.removedNodes.length > 0)) return;
    this.focusedItem = null;
    const active = document.activeElement;
    if (active && active !== document.body && active !== document.documentElement) return;
    const items = this.stopItems();
    const stops = this.stopsOf(items);
    this.stopItem = this.nearestStop(items, stops);
    stops.find((stop) => stop.item === this.stopItem)?.el.focus();
  }

  /** Focus entered a control: it holds the Tab stop now (decision G). */
  private readonly handleFocusin = (event: FocusEvent): void => {
    const path = event.composedPath();
    const items = this.stopItems();
    const index = items.findIndex((item) => path.includes(item));
    if (index < 0) return;
    this.focusedItem = items[index];
    this.focusedIndex = index;
    if (this.stopItem === items[index]) return;
    this.stopItem = items[index];
    for (const item of items)
      if (this.handles.has(item)) this.setStop(item, item === this.stopItem);
  };

  /**
   * The moving pair of arrows (by orientation and direction) and Home / End move between the
   * stops, wrapping (decisions D, J), unless the focused control uses the key (decision E). Keys
   * with a modifier are left alone (screen reader commands use them).
   */
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) {
      return;
    }
    const step = this.stepFor(event.key);
    if (step === null) return;
    this.sync();
    const items = this.stopItems();
    const path = event.composedPath();
    const item = items.find((candidate) => path.includes(candidate));
    if (!item) return;
    const handle = this.handles.get(item);
    const key: ToolbarKey = { event, step };
    if (handle?.keeps) {
      if (handle.keeps(key)) return;
    } else if (event.defaultPrevented || nativeKeeps(item, key)) {
      // A control without the hook that canceled the key used it (a custom widget).
      return;
    }
    const stops = this.stopsOf(items);
    if (stops.length === 0) return;
    const active = deepActiveElement();
    let current = stops.findIndex((stop) => composedContains(stop.el, active));
    if (current < 0) current = stops.findIndex((stop) => stop.item === item);
    let target: number;
    if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = stops.length - 1;
    else target = (current + step + stops.length) % stops.length;
    event.preventDefault();
    if (target !== current) stops[target].el.focus();
  };

  /** The step a key moves by (+1, -1, or 0 for Home / End), or `null` if it isn't a toolbar key. */
  private stepFor(key: string): -1 | 0 | 1 | null {
    if (key === 'Home' || key === 'End') return 0;
    if (this.orientation === 'vertical') {
      if (key === 'ArrowDown') return 1;
      if (key === 'ArrowUp') return -1;
      return null;
    }
    const rtl = getComputedStyle(this).direction === 'rtl';
    if (key === 'ArrowRight') return rtl ? -1 : 1;
    if (key === 'ArrowLeft') return rtl ? 1 : -1;
    return null;
  }

  /**
   * The toolbar's name: the `labelledby` element (in the toolbar's tree, linked by element
   * reflection), else `label` (decision H), as Feed.
   */
  private syncName(): void {
    const root = this.getRootNode() as Document | ShadowRoot;
    const title = this.labelledby ? root.getElementById?.(this.labelledby) : null;
    this.internals.ariaLabelledByElements = title ? [title] : null;
    this.internals.ariaLabel = title ? null : (this.label ?? null);
  }

  override render() {
    const expanding = this.expanding;
    const name = this.moreLabel ?? this.localize.term('moreControls');
    return html`<div part="base">
      <div part="row">
        <slot name="row"></slot>
        <button
          part="toggle"
          type="button"
          aria-label=${name}
          aria-controls="overflow"
          aria-expanded=${this.open ? 'true' : 'false'}
          ?hidden=${!(expanding && this.isOverflowing)}
          @click=${this.handleToggleClick}
        >
          ${iconTemplate(this.open ? 'chevron-up' : 'chevron-down')}
        </button>
      </div>
      <div part="overflow" id="overflow" ?hidden=${!(expanding && this.open && this.isOverflowing)}>
        <slot name="overflow"></slot>
      </div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-toolbar': MinnowToolbar;
  }
}
