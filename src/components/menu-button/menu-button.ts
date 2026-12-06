import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { anchoredPopupStyles, hideAnchored, showAnchored } from '../../internal/anchored-popup.js';
import { descriptionTarget } from '../../internal/describedby-controller.js';
import { deepActiveElement, nextRovingIndex } from '../../internal/roving-tabindex.js';
import { TypeAhead } from '../../internal/type-ahead.js';
import { chooseAfterClick, itemLabel } from '../../internal/menu-activation.js';
import { actAfterClick, forwardHostClick } from '../../internal/activation.js';
import { isDisabledByFieldset } from '../../internal/fieldset-disabled.js';
import { variantConverter } from '../../internal/variant.js';
import {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  type MinnowButtonSize,
  type MinnowButtonVariant,
} from '../button/button-appearance.js';
import {
  toolbarItem,
  type ToolbarContext,
  type ToolbarItemHandle,
} from '../../internal/toolbar-item.js';
import { styles as buttonStyles } from '../button/button.styles.js';
import { menuButtonStyles } from './menu-button.styles.js';
import type { MinnowMenuItem } from './menu-item.js';
// Registers the menu's parts, so importing the menu button is enough.
import './menu-item.js';
import './menu-group.js';

/** Detail of `minnow-select`: the activated item, its `value`, and its `checked` afterwards. */
export interface MinnowMenuSelectEventDetail {
  item: MinnowMenuItem;
  value: string;
  checked: boolean;
}

/**
 * A button that opens a menu of actions. Implements the WAI-ARIA APG Menu Button pattern: a
 * native `<button>` with `aria-haspopup="menu"` opens a `role="menu"` popup of
 * `<minnow-menu-item>` elements, moved through with the arrow keys and type-ahead. Follows
 * Minnow's open contract.
 *
 * @summary Menu button. Spec: src/components/menu-button/menu-button.spec.md
 *
 * @slot button - The button's text, and an optional icon.
 *
 * @attr {'default' | 'primary' | 'success' | 'warning' | 'danger'} variant - The button's appearance, as `<minnow-button>`'s. Default `default` (dark). The menu is the same in every variant.
 * @attr {'xs' | 's' | 'm' | 'l' | 'xl' | 'small' | 'medium' | 'large'} size - The button's size, as `<minnow-button>`'s. Default `m` (40px). Items keep their size.
 * @attr {boolean} pill - Fully rounds the button's ends.
 * @slot - The menu: `<minnow-menu-item>`, `<minnow-menu-group>`, and `<hr>` separators.
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - The user is about to open the menu. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened the menu. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is about to close the menu. Cancelable, except when focus is leaving or an item was activated. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed the menu. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowMenuSelectEventDetail>} minnow-select - The user activated an item. `detail: { item, value, checked }`.
 *
 * @csspart base - The `<button>`.
 * @csspart indicator - The down chevron in the button.
 * @csspart menu - The popup with `role="menu"`.
 *
 * @cssprop --minnow-button-bg - The button reuses all of Button's `--minnow-button-*` tokens (background, text, border, radius, padding, focus ring), so it matches `<minnow-button>`.
 * @cssprop --minnow-menu-bg - Menu background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-menu-fg - Item text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-menu-border-color - Menu edge. Falls back to `--minnow-color-border-subtle`; `CanvasText` in forced colors.
 * @cssprop --minnow-menu-radius - Menu corners. Falls back to `--minnow-radius-popup`.
 * @cssprop --minnow-menu-shadow - An optional elevation shadow. None by default, and always none in forced colors.
 * @cssprop --minnow-menu-padding - Space around the items. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-menu-offset - Gap between the button and the menu. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-menu-max-block-size - Tallest the menu gets before it scrolls. Defaults to the space available.
 * @cssprop --minnow-menu-separator-color - The `<hr>` line. Falls back to `--minnow-color-border-subtle`.
 * @cssprop --minnow-menu-item-padding-block - Item block padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-menu-item-padding-inline - Item inline padding. Falls back to `--minnow-space-3`.
 * @cssprop --minnow-menu-item-radius - Item corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-menu-item-bg-hover - Item background on hover. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-menu-item-bg-focus - Focused item background. Falls back to `--minnow-color-selected-bg`; `Highlight` in forced colors.
 * @cssprop --minnow-menu-item-fg-focus - Focused item text. Falls back to `--minnow-color-selected-fg`; `HighlightText` in forced colors.
 * @cssprop --minnow-menu-item-indicator-color - The focused item's bar. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-menu-item-indicator-width - Thickness of the bar. Falls back to `--minnow-indicator-width`.
 * @cssprop --minnow-menu-item-fg-disabled - Disabled item text. Falls back to `--minnow-color-disabled-fg`; `GrayText` in forced colors.
 * @cssprop --minnow-menu-item-hint-fg - The `end` shortcut hint. Falls back to `--minnow-color-text-subtle`.
 * @cssprop --minnow-menu-group-label-fg - Group headings. Falls back to `--minnow-color-text-subtle`.
 */
@customElement('minnow-menu-button')
export class MinnowMenuButton extends OpenContractMixin(LitElement) {
  // Button's styles first, so the button looks and themes like <minnow-button> (decision H).
  static override styles = [anchoredPopupStyles, buttonStyles, menuButtonStyles];

  /**
   * Form-associated with no value (decision M): a `<fieldset disabled>` disables it and a
   * `<label for>` reaches it, as with a native `<button type="button">`. It submits nothing.
   */
  static formAssociated = true;

  private readonly internals: ElementInternals = this.attachInternals();

  /** Disabled by an ancestor `<fieldset disabled>`; recomputed in `willUpdate` (CLAUDE.md 5). */
  private fieldsetDisabled = false;

  /** Disables the button and closes the menu without events. Reflects. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** The form the menu button is in, or `null`. It never submits or resets it. */
  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  /** @internal A `<fieldset>` changed its disabled state: recompute before the next render. */
  formDisabledCallback(): void {
    this.requestUpdate();
  }

  /** Disabled by its own `disabled` or by an ancestor `<fieldset disabled>`. */
  private get isDisabled(): boolean {
    return this.disabled || this.fieldsetDisabled;
  }

  /** The button's name when it shows only an icon. */
  @property() label?: string;

  /**
   * The button's appearance, as on `<minnow-button>` (decision O): `default` (dark), `primary`,
   * `success`, `warning`, or `danger`. The menu looks the same in each. An unknown value shows
   * `default` and warns. The default is not reflected (`useDefault`), so the host gets no
   * `variant` or `size` attribute nobody wrote (CLAUDE.md section 5, reflected properties).
   */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter('minnow-menu-button', BUTTON_VARIANTS, 'default'),
  })
  variant: MinnowButtonVariant = 'default';

  /**
   * The button's size, as on `<minnow-button>` (decision O): `xs` (24px), `s` / `small` (32px),
   * `m` / `medium` (40px, the default), `l` / `large` (48px), or `xl` (56px). Items keep their
   * size. An unknown value shows `m` and warns.
   */
  @property({
    reflect: true,
    useDefault: true,
    converter: variantConverter('minnow-menu-button', BUTTON_SIZES, 'm', 'size'),
  })
  size: MinnowButtonSize = 'm';

  /** Fully rounds the button's ends (a pill). Appearance only. */
  @property({ type: Boolean, reflect: true }) pill = false;

  private readonly typeAhead = new TypeAhead();

  /** Set while the menu closes because a click outside moved on; focus stays where it went. */
  private closingFromOutside = false;

  /** Set in `willUpdate` when the menu closes with focus on one of its items. */
  private restoreFocus = false;

  /** Set while Space activates a checkbox or radio item, which keeps the menu open (APG). */
  private keepOpen = false;

  constructor() {
    super();
    // Capture: runs before the item's own listeners, so the menu is closed and the button
    // focused before an action (opening a dialog, say) runs (decision F). `minnow-select` then
    // fires from a one-time window listener, the end of the click's path, so it follows every
    // page `click` listener (spec, Events).
    this.addEventListener('click', this.handleItemClickCapture, { capture: true });
    // `el.click()` and a `<label for>` aim at the host; send them to the inner button.
    this.addEventListener('click', this.forwardHostClick, { capture: true });
    this.addEventListener('focusout', this.handleFocusout);
  }

  /** The menu's items, in document order, including those inside groups; hidden ones skipped. */
  private get items(): MinnowMenuItem[] {
    return [...this.querySelectorAll('minnow-menu-item')].filter(
      (item) => !item.hidden && item.closest('minnow-menu-button') === this,
    );
  }

  /** The shadow `<button>`. */
  private get button(): HTMLButtonElement | null {
    return this.renderRoot?.querySelector<HTMLButtonElement>('[part="base"]') ?? null;
  }

  /** Focuses the button (CLAUDE.md: `focus()` reaches the inner control). */
  override focus(options?: FocusOptions): void {
    this.button?.focus(options);
  }

  /** The shadow `role="menu"` popover. */
  private get menu(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('[part="menu"]') ?? null;
  }

  /** @internal Description target for `<minnow-tooltip>`: the button (spec, Section 5 rows). */
  [descriptionTarget](): Element | null {
    return this.button;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    this.fieldsetDisabled = isDisabledByFieldset(this);
    // Never open while disabled; becoming disabled closes it without events (spec, Focus rules).
    if (this.open && this.isDisabled) this.open = false;
    // Focus rule: closing with focus on an item moves it to the button, unless a click outside
    // is moving it somewhere else. Detected before the popover hides and drops focus.
    if (changed.has('open') && !this.open) {
      const active = deepActiveElement();
      this.restoreFocus =
        !this.closingFromOutside &&
        active !== null &&
        this.items.some((item) => item === active || item.contains(active));
      this.typeAhead.reset();
      this.removeOutsideListener();
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncPopover();
    if (this.open) {
      // Items are focused by script only (APG); none is in the Tab order.
      for (const item of this.items) item.setAttribute('tabindex', '-1');
      this.addOutsideListener();
    }
    if (this.restoreFocus) {
      this.restoreFocus = false;
      this.button?.focus();
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Re-show after a move: a popover removed from the document leaves the top layer.
    if (this.hasUpdated) this.syncPopover();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeOutsideListener();
    this.typeAhead.reset();
  }

  // ---- Opening and closing (user actions) ----

  /** Opens as a user action (unless already open) and focuses the first or last item. */
  private openAndFocus(index: 'first' | 'last'): void {
    if (this.isDisabled) return;
    if (!this.open && !this.requestOpen(true)) return;
    const items = this.items;
    this.focusItem(index === 'first' ? 0 : items.length - 1);
  }

  /**
   * Closes as a user action. `cancelable` is false when focus is leaving or an item was
   * activated (decision G). The focus rule in `willUpdate` / `updated` moves focus to the
   * button before `minnow-close`, when focus was on an item.
   */
  private close(cancelable: boolean): boolean {
    return this.requestOpen(false, cancelable);
  }

  private focusItem(index: number): void {
    const item = this.items[index];
    if (!item) return;
    item.setAttribute('tabindex', '-1');
    item.focus();
  }

  // ---- Dismissal: a click outside, or focus leaving ----

  private outsideListening = false;

  private addOutsideListener(): void {
    if (this.outsideListening) return;
    this.outsideListening = true;
    document.addEventListener('pointerdown', this.handleOutsidePointerdown, true);
  }

  private removeOutsideListener(): void {
    if (!this.outsideListening) return;
    this.outsideListening = false;
    document.removeEventListener('pointerdown', this.handleOutsidePointerdown, true);
  }

  /** A press outside the menu button closes the menu, not cancelably; focus goes where it goes. */
  private readonly handleOutsidePointerdown = (event: PointerEvent): void => {
    if (!this.open || event.composedPath().includes(this)) return;
    this.closingFromOutside = true;
    try {
      this.close(false);
    } finally {
      this.closingFromOutside = false;
    }
  };

  /** Focus leaving the menu button and its items (to another element) closes the menu. */
  private readonly handleFocusout = (event: FocusEvent): void => {
    if (!this.open) return;
    const next = event.relatedTarget as Node | null;
    if (next === null || next === this || this.contains(next)) return;
    if (this.renderRoot.contains(next)) return;
    this.closingFromOutside = true;
    try {
      this.close(false);
    } finally {
      this.closingFromOutside = false;
    }
  };

  // ---- Button ----

  private readonly forwardHostClick = (event: MouseEvent): void => {
    forwardHostClick(this, event, () => this.button);
  };

  /**
   * A click (pointer, Enter, or Space on the native button) opens, or closes when open, once the
   * page's `click` listeners have seen it and none cancelled it (decision N).
   */
  private readonly handleButtonClick = (event: MouseEvent): void => {
    actAfterClick(event, () => {
      if (this.isDisabled) return;
      if (this.open) this.close(true);
      else this.openAndFocus('first');
    });
  };

  private readonly handleButtonKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled) return;
    // In a vertical toolbar, Up and Down move between the controls (toolbar.spec.md, decision E).
    const vertical = this.toolbarOrientation === 'vertical';
    if (vertical && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.openAndFocus('first');
        return;
      case 'ArrowUp':
        event.preventDefault();
        this.openAndFocus('last');
        return;
      case 'Escape':
        // Open from code with focus still on the button: Escape closes it.
        if (!this.open) return;
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
        return;
    }
  };

  /** Set while in a `<minnow-toolbar>` (toolbar.spec.md, decision I). */
  private toolbarOrientation: ToolbarContext['orientation'] | undefined = undefined;

  /** @internal Toolbar hook: the open menu keeps every key; closed, the toolbar's keys move on. */
  [toolbarItem](context: ToolbarContext): ToolbarItemHandle {
    this.toolbarOrientation = context.orientation;
    return {
      keeps: () => this.open,
      leave: () => {
        this.toolbarOrientation = undefined;
      },
    };
  }

  // ---- Menu keys ----

  private readonly handleMenuKeydown = (event: KeyboardEvent): void => {
    const items = this.items;
    const active = deepActiveElement();
    const current = items.findIndex((item) => item === active || item.contains(active));
    const item = items[current];
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const target = nextRovingIndex(event.key, current, items.length, { orientation: 'vertical' });
    if (target >= 0) {
      event.preventDefault();
      this.focusItem(target);
      return;
    }

    switch (event.key) {
      case 'Enter':
        event.preventDefault();
        if (item) item.click();
        return;
      case ' ':
        event.preventDefault();
        if (!item) return;
        // Space on a checkbox or radio item toggles it without closing (APG).
        this.keepOpen = item.type === 'checkbox' || item.type === 'radio';
        try {
          item.click();
        } finally {
          this.keepOpen = false;
        }
        return;
      case 'Escape':
        // Consumed, so an enclosing modal <dialog> stays open (section 5, Select row).
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
        return;
      case 'Tab':
        // Not prevented: focus moves on from the button's place in the Tab order. Moving focus
        // to the button first gives the browser that starting point (spec, Focus rules).
        this.button?.focus();
        this.close(false);
        return;
    }

    if (TypeAhead.isTypeAheadKey(event)) {
      const match = this.typeAhead.type(event.key, items.map(itemLabel), current);
      if (match >= 0) this.focusItem(match);
    }
  };

  /** Pressing on the menu's padding, a separator, or a group label must not move focus away. */
  private readonly handleMenuMousedown = (event: MouseEvent): void => {
    event.preventDefault();
  };

  // ---- Activation (decisions E and F) ----

  /** The enabled-or-not item a click is aimed at, if it is one of this menu's items. */
  private itemFromEvent(event: Event): MinnowMenuItem | null {
    for (const node of event.composedPath()) {
      if (node === this) return null;
      if (node instanceof Element && node.localName === 'minnow-menu-item') {
        const item = node as MinnowMenuItem;
        return this.items.includes(item) ? item : null;
      }
    }
    return null;
  }

  private readonly handleItemClickCapture = (event: MouseEvent): void => {
    const item = this.itemFromEvent(event);
    if (!item) return;
    if (item.disabled || !this.open) {
      // Like a disabled native control: no click reaches the page.
      event.stopImmediatePropagation();
      event.preventDefault();
      return;
    }
    // Close and focus the button now, before the item's listeners (decision F); the choice
    // itself waits until the page's listeners have seen the click, and a cancelled click
    // chooses nothing (decision N).
    chooseAfterClick(this, item, this.items, this, event);
    if (!this.keepOpen) this.close(false);
  };

  /** Shows or hides the menu to match `open`; the button is its anchor (anchored popup). */
  private syncPopover(): void {
    const menu = this.menu;
    const button = this.button;
    if (!menu || !button) return;
    if (this.open && this.isConnected) showAnchored(menu, button);
    else hideAnchored(menu);
  }

  protected override render() {
    // Semantics placement (spec): branch A for the button, branch C for the menu. The menu is
    // named by the button and controlled by it, both same-tree IDs.
    return html`
      <button
        part="base"
        id="button"
        type="button"
        aria-haspopup="menu"
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-controls="menu"
        aria-label=${this.label || nothing}
        ?disabled=${this.isDisabled}
        @click=${this.handleButtonClick}
        @keydown=${this.handleButtonKeydown}
      >
        <slot name="button"></slot>
        <svg
          part="indicator"
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <path d="M4 6l4 4 4-4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <div
        part="menu"
        id="menu"
        role="menu"
        aria-labelledby="button"
        popover="manual"
        data-placement="block-end"
        data-align="start"
        data-match-anchor-width
        data-scroll
        @keydown=${this.handleMenuKeydown}
        @mousedown=${this.handleMenuMousedown}
      >
        <slot></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-menu-button': MinnowMenuButton;
  }
}
