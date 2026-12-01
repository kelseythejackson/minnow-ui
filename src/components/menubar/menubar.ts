import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { itemLabel, selectAfterClick, toggleItem } from '../../internal/menu-activation.js';
import {
  deepActiveElement,
  nextRovingIndex,
  setRovingStop,
} from '../../internal/roving-tabindex.js';
import { TypeAhead } from '../../internal/type-ahead.js';
import { MinnowMenuItem, barPlacement } from '../menu-button/menu-item.js';
import { MinnowMenu, menuControl } from './menu.js';
import { styles } from './menubar.styles.js';
import '../menu-button/menu-group.js';

export { MinnowMenu };

/** A row (menus open below) or a column (menus open to the side). */
export type MinnowMenubarOrientation = 'horizontal' | 'vertical';

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setMenubarRole(internals: ElementInternals): void {
  internals.role = 'menubar';
}

/**
 * A persistent row of menu items, like a desktop application's menu bar, whose items open menus
 * (`<minnow-menu>`, each the next sibling of its item) and submenus. Implements the WAI-ARIA APG
 * Menu and Menubar pattern with Menu Button's `<minnow-menu-item>` and `<minnow-menu-group>`
 * (menubar.spec.md).
 *
 * @summary Menubar. Spec: src/components/menubar/menubar.spec.md
 *
 * @slot - `minnow-menu-item` elements, each optionally followed by its `minnow-menu`.
 *
 * @attr {string} label - The menubar's name, when there's no visible label to point at.
 * @attr {string} labelledby - ID of a visible label in the menubar's tree; wins over `label`.
 * @attr {'horizontal' | 'vertical'} orientation - A row (menus open below) or a column (menus open to the side). Default `horizontal`.
 *
 * @fires {CustomEvent<MinnowMenuSelectEventDetail>} minnow-select - An item that isn't a parent was activated, once its `checked` has changed. `detail: { item, value, checked }`.
 *
 * @csspart base - The row (or column) of items.
 *
 * Menus and items read Menu Button's `--minnow-menu-*` tokens (see `<minnow-menu>`), so one theme covers both.
 *
 * @cssprop --minnow-menubar-bg - The bar's background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-menubar-gap - Space between the bar's items. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-menubar-padding - Space inside the bar's border. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-menubar-border-color - The bar's border. Falls back to `--minnow-color-border`.
 * @cssprop --minnow-menubar-border-width - The bar's border width. Falls back to `--minnow-border-width`.
 * @cssprop --minnow-menubar-radius - The bar's corners. Falls back to `--minnow-radius-box`.
 * @cssprop --minnow-menubar-item-bg-open - An item whose menu is open, while focus is in that menu. Falls back to `--minnow-color-surface-hover`.
 */
@customElement('minnow-menubar')
export class MinnowMenubar extends LitElement {
  static override styles = styles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The menubar's name, when there's no visible label to point at (decision J). */
  @property() label?: string;

  /** ID of a visible label in the menubar's tree; wins over `label` (decision J). */
  @property() labelledby?: string;

  /** A row (menus open below) or a column (menus open to the side) (decision C). */
  @property({ reflect: true }) orientation: MinnowMenubarOrientation = 'horizontal';

  constructor() {
    super();
    setMenubarRole(this.internals);
  }

  /** Items and menus come and go: each menu finds its parent item again; the roving stop too. */
  private readonly observer = new MutationObserver(() => {
    for (const menu of this.querySelectorAll('minnow-menu')) menu.requestUpdate();
    this.syncTabindex();
  });

  /** The menubar item holding the Tab stop: the one that last had focus (decision K). */
  private stopItem: MinnowMenuItem | null = null;

  /** Set while Space activates a checkbox or radio item, which keeps the menu open (APG). */
  private keepOpen = false;

  private readonly typeAhead = new TypeAhead();
  private typeAheadContainer: Element | null = null;

  override connectedCallback(): void {
    // Items and menus inserted with the menubar upgrade after it connects (CLAUDE.md 5).
    customElements.upgrade(this);
    super.connectedCallback();
    this.observer.observe(this, { subtree: true, childList: true });
    this.addEventListener('keydown', this.handleKeydown);
    // Capture: runs before the item's own listeners, so the menus are closed and focus is on the
    // menubar item before an action runs (decision G, as Menu Button).
    this.addEventListener('click', this.handleClickCapture, { capture: true });
    this.addEventListener('focusin', this.handleFocusin);
    this.addEventListener('focusout', this.handleFocusout);
    this.addEventListener('pointerover', this.handlePointerover);
    this.addEventListener('mousedown', this.handleMousedown);
    document.addEventListener('pointerdown', this.handleOutsidePointerdown, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
    document.removeEventListener('pointerdown', this.handleOutsidePointerdown, true);
    this.typeAhead.reset();
  }

  /** Focuses the Tab stop: the menubar item that last had focus, else the first (decision K). */
  override focus(options?: FocusOptions): void {
    const items = this.items;
    (items.find((item) => item === this.stopItem) ?? items[0])?.focus(options);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncTabindex();
    this.syncName();
    // Horizontal is the menubar role's default, so only vertical is stated.
    this.internals.ariaOrientation = this.orientation === 'vertical' ? 'vertical' : null;
  }

  /** The menubar's name: the `labelledby` element, else `label` (decision J), as Toolbar. */
  private syncName(): void {
    const root = this.getRootNode() as Document | ShadowRoot;
    const title = this.labelledby ? root.getElementById?.(this.labelledby) : null;
    this.internals.ariaLabelledByElements = title ? [title] : null;
    this.internals.ariaLabel = title ? null : (this.label ?? null);
  }

  /** The menubar's own items, in order. */
  get items(): MinnowMenuItem[] {
    return [...this.children].filter(
      (c): c is MinnowMenuItem => c instanceof MinnowMenuItem && !c.hidden,
    );
  }

  /**
   * One Tab stop: `tabindex="0"` on the menubar item that last had focus (else the first), `-1` on
   * the others and on every item in a menu (focused by script only, APG).
   */
  private syncTabindex(): void {
    const items = this.items;
    if (!this.stopItem || !items.includes(this.stopItem)) this.stopItem = items[0] ?? null;
    setRovingStop(items, this.stopItem ?? undefined);
    const placement = this.orientation === 'vertical' ? 'column' : 'row';
    for (const item of items) item[barPlacement](placement);
    for (const item of this.querySelectorAll<MinnowMenuItem>('minnow-menu minnow-menu-item')) {
      item[barPlacement](null);
      if (item.getAttribute('tabindex') !== '-1') item.setAttribute('tabindex', '-1');
    }
  }

  // ---- Structure ----

  /** The menu an item opens: its next sibling, when that's a `minnow-menu` (decision A). */
  private menuOf(item: MinnowMenuItem): MinnowMenu | null {
    const next = item.nextElementSibling;
    return next instanceof MinnowMenu ? next : null;
  }

  /** The menu or menubar an item belongs to (a group's items belong to the group's menu). */
  private containerOf(item: Element): MinnowMenu | MinnowMenubar | null {
    const container = item.parentElement?.closest('minnow-menu, minnow-menubar');
    if (container instanceof MinnowMenu) return container;
    return container === this ? this : null;
  }

  /** The items of a menu or of the menubar, in order (not those of its submenus). */
  private itemsOf(container: Element): MinnowMenuItem[] {
    if (container === this) return this.items;
    return [...container.querySelectorAll('minnow-menu-item')].filter(
      (item) => !item.hidden && this.containerOf(item) === container,
    );
  }

  /** The menubar item an item is under (itself, for a menubar item). */
  private topItemOf(item: MinnowMenuItem): MinnowMenuItem {
    let current = item;
    for (let container = this.containerOf(current); container instanceof MinnowMenu;) {
      const trigger = container.previousElementSibling;
      if (!(trigger instanceof MinnowMenuItem)) break;
      current = trigger;
      container = this.containerOf(current);
    }
    return current;
  }

  /** The item an event is aimed at, if it's one of this menubar's items. */
  private itemFromEvent(event: Event): MinnowMenuItem | null {
    for (const node of event.composedPath()) {
      if (node === this) return null;
      if (node instanceof MinnowMenuItem)
        return node.closest('minnow-menubar') === this ? node : null;
    }
    return null;
  }

  /** The open menus, outermost first. */
  private get openMenus(): MinnowMenu[] {
    return [...this.querySelectorAll('minnow-menu')].filter((menu) => menu.open);
  }

  // ---- Opening and closing (user actions) ----

  /** Opens `item`'s menu as a user action; focuses its first or last item, or none. */
  private openMenu(item: MinnowMenuItem, focus: 'first' | 'last' | 'none'): boolean {
    const menu = this.menuOf(item);
    if (!menu || item.disabled) return false;
    if (!menu.open && !menu[menuControl](true)) return false;
    if (focus !== 'none') {
      const items = this.itemsOf(menu);
      items[focus === 'first' ? 0 : items.length - 1]?.focus();
    }
    return true;
  }

  /** Closes every open menu as a user action, deepest first. */
  private closeMenus(options: { cancelable?: boolean; quiet?: boolean } = {}): void {
    for (const menu of this.openMenus.reverse()) menu[menuControl](false, options);
  }

  /** Closes the open submenus of `container` other than `keep`'s. */
  private closeSubmenusOf(container: Element, keep: MinnowMenuItem | null): void {
    for (const other of this.itemsOf(container)) {
      const menu = this.menuOf(other);
      if (menu?.open && other !== keep) menu[menuControl](false);
    }
  }

  /**
   * Moves to the next or previous menubar item from `from`'s menubar item, closing every menu; if a
   * menu was open, opens the new item's menu without moving focus into it (decision E).
   */
  private moveInBar(target: number): void {
    const items = this.items;
    const next = items[target];
    if (!next) return;
    const wasOpen = this.openMenus.length > 0;
    next.focus();
    this.closeMenus();
    if (wasOpen) this.openMenu(next, 'none');
  }

  // ---- Keys ----

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const item = this.itemFromEvent(event);
    const container = item ? this.containerOf(item) : null;
    if (!item || !container) return;
    if (event.key === 'Tab') {
      // Not prevented: focus moves on from the menubar's place in the Tab order. Focusing the
      // menubar item first gives the browser that starting point (Stage 1, measured).
      this.topItemOf(item).focus();
      this.closeMenus({ cancelable: false, quiet: true });
      return;
    }
    if (event.shiftKey) return;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (container === this) this.handleBarKey(event, item, forward);
    else this.handleMenuKey(event, item, container as MinnowMenu, forward, back);
  };

  private handleBarKey(event: KeyboardEvent, item: MinnowMenuItem, forward: string): void {
    const items = this.items;
    const vertical = this.orientation === 'vertical';
    const target = nextRovingIndex(event.key, items.indexOf(item), items.length, {
      orientation: this.orientation,
      rtl: forward === 'ArrowLeft',
    });
    if (target >= 0) {
      event.preventDefault();
      this.moveInBar(target);
      return;
    }
    const parent = this.menuOf(item) !== null;
    const openFirst = vertical ? forward : 'ArrowDown';
    switch (event.key) {
      case openFirst:
        if (!parent) return;
        event.preventDefault();
        this.closeOthers(item);
        this.openMenu(item, 'first');
        return;
      case 'ArrowUp':
        if (vertical || !parent) return;
        event.preventDefault();
        this.closeOthers(item);
        this.openMenu(item, 'last');
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (parent) {
          this.closeOthers(item);
          this.openMenu(item, 'first');
        } else if (!item.disabled) {
          this.activateByKey(item, event.key === ' ');
        }
        return;
      case 'Escape':
        if (this.openMenus.length === 0) return;
        // Consumed, so an enclosing modal <dialog> stays open (section 5, Select row).
        event.preventDefault();
        event.stopPropagation();
        this.closeMenus();
        return;
    }
    this.typeAheadIn(event, this, item);
  }

  /** Closes every open menu except `item`'s own. */
  private closeOthers(item: MinnowMenuItem): void {
    for (const menu of this.openMenus.reverse()) {
      if (menu !== this.menuOf(item)) menu[menuControl](false);
    }
  }

  private handleMenuKey(
    event: KeyboardEvent,
    item: MinnowMenuItem,
    menu: MinnowMenu,
    forward: string,
    back: string,
  ): void {
    const items = this.itemsOf(menu);
    const target = nextRovingIndex(event.key, items.indexOf(item), items.length, {
      orientation: 'vertical',
    });
    if (target >= 0) {
      event.preventDefault();
      items[target].focus();
      return;
    }
    const parent = this.menuOf(item) !== null;
    const horizontalBar = this.orientation === 'horizontal';
    const trigger = menu.previousElementSibling;
    const topLevel = trigger instanceof MinnowMenuItem && this.containerOf(trigger) === this;
    switch (event.key) {
      case forward:
        event.preventDefault();
        if (parent) this.openMenu(item, 'first');
        else if (horizontalBar) this.moveFromMenu(item, 1);
        return;
      case back:
        event.preventDefault();
        if (topLevel && horizontalBar) this.moveFromMenu(item, -1);
        else menu[menuControl](false); // focus returns to its item (the menu's focus rule)
        return;
      case 'Enter':
        event.preventDefault();
        if (parent) this.openMenu(item, 'first');
        else if (!item.disabled) this.activateByKey(item, false);
        return;
      case ' ':
        event.preventDefault();
        if (parent) this.openMenu(item, 'first');
        else if (!item.disabled) this.activateByKey(item, true);
        return;
      case 'Escape':
        // Consumed, so an enclosing modal <dialog> stays open; focus returns to the menu's item.
        event.preventDefault();
        event.stopPropagation();
        menu[menuControl](false);
        return;
    }
    this.typeAheadIn(event, menu, item);
  }

  /** Right / Left out of a menu in a horizontal menubar: the neighboring menubar item. */
  private moveFromMenu(item: MinnowMenuItem, step: 1 | -1): void {
    const items = this.items;
    const top = this.topItemOf(item);
    const index = items.indexOf(top);
    if (index < 0) return;
    this.moveInBar((index + step + items.length) % items.length);
  }

  /** Enter or Space on an item: a `click`, so per-item listeners work (as Menu Button). */
  private activateByKey(item: MinnowMenuItem, space: boolean): void {
    this.keepOpen = space && (item.type === 'checkbox' || item.type === 'radio');
    try {
      item.click();
    } finally {
      this.keepOpen = false;
    }
  }

  private typeAheadIn(event: KeyboardEvent, container: Element, item: MinnowMenuItem): void {
    if (!TypeAhead.isTypeAheadKey(event)) return;
    if (this.typeAheadContainer !== container) {
      this.typeAhead.reset();
      this.typeAheadContainer = container;
    }
    const items = this.itemsOf(container);
    const match = this.typeAhead.type(event.key, items.map(itemLabel), items.indexOf(item));
    if (match >= 0) {
      event.preventDefault();
      if (container === this) this.moveInBar(match);
      else items[match].focus();
    }
  }

  // ---- Activation and pointer ----

  private readonly handleClickCapture = (event: MouseEvent): void => {
    const item = this.itemFromEvent(event);
    if (!item) return;
    if (item.disabled) {
      // Like a disabled native control: no click reaches the page.
      event.stopImmediatePropagation();
      event.preventDefault();
      return;
    }
    const container = this.containerOf(item);
    if (!container) return;
    const menu = this.menuOf(item);
    if (menu) {
      // A parent item only opens its menu (decision H): a click toggles a menubar item's menu,
      // and opens a submenu.
      if (container === this) {
        if (menu.open) {
          item.focus();
          this.closeMenus();
        } else {
          this.closeOthers(item);
          this.openMenu(item, 'none');
        }
      } else if (!menu.open) {
        this.closeSubmenusOf(container, item);
        this.openMenu(item, 'none');
      }
      return;
    }
    toggleItem(item, this.itemsOf(container), container);
    selectAfterClick(this, item, event);
    if (this.keepOpen || container === this) return;
    // Close every menu with focus on the menubar item first, so an action that opens a dialog
    // restores focus to a visible element (decision G; section 5, Menu Button row).
    this.topItemOf(item).focus();
    this.closeMenus({ cancelable: false });
  };

  /**
   * Hover (decision F): while a menu is open, hovering another menubar item moves there and opens
   * its menu; hovering an item in an open menu focuses it and opens its submenu, closing others.
   */
  private readonly handlePointerover = (event: PointerEvent): void => {
    const item = this.itemFromEvent(event);
    const container = item ? this.containerOf(item) : null;
    if (!item || !container) return;
    if (container === this) {
      const open = this.items.find((bar) => this.menuOf(bar)?.open);
      if (!open || open === item) return;
      item.focus();
      this.closeMenus();
      this.openMenu(item, 'none');
      return;
    }
    if (!(container as MinnowMenu).open) return;
    if (deepActiveElement() !== item) item.focus();
    this.closeSubmenusOf(container, item);
    if (this.menuOf(item) && !this.menuOf(item)?.open) this.openMenu(item, 'none');
  };

  /** Pressing a menu's padding, a separator, or a group label doesn't move focus away. */
  private readonly handleMousedown = (event: MouseEvent): void => {
    const path = event.composedPath();
    if (path.some((n) => n instanceof MinnowMenu) && !this.itemFromEvent(event)) {
      event.preventDefault();
    }
  };

  /** A press outside the menubar closes every menu; focus goes where the press puts it. */
  private readonly handleOutsidePointerdown = (event: PointerEvent): void => {
    if (this.openMenus.length === 0 || event.composedPath().includes(this)) return;
    this.closeMenus({ cancelable: false, quiet: true });
  };

  /** Focus entering the menubar: its menubar item holds the Tab stop now (decision K). */
  private readonly handleFocusin = (event: FocusEvent): void => {
    const item = this.itemFromEvent(event);
    if (!item) return;
    const top = this.topItemOf(item);
    if (this.stopItem === top) return;
    this.stopItem = top;
    setRovingStop(this.items, top);
  };

  /** Focus leaving the menubar (to another element) closes every menu, not cancelably. */
  private readonly handleFocusout = (event: FocusEvent): void => {
    const next = event.relatedTarget as Node | null;
    if (next === null || this.contains(next)) return;
    this.closeMenus({ cancelable: false, quiet: true });
  };

  /** Closes every open menu, without events (decision L). */
  closeAll(): void {
    for (const menu of [...this.querySelectorAll('minnow-menu')].reverse()) menu.hide();
  }

  override render() {
    return html`<div part="base"><slot></slot></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-menubar': MinnowMenubar;
  }
}
