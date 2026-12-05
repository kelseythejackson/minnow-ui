import { LitElement, html } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { deepActiveElement } from '../../internal/roving-tabindex.js';
import { MinnowMenuItem, submenuLink } from '../menu-button/menu-item.js';
import { menuStyles } from './menubar.styles.js';

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setMenuRole(internals: ElementInternals): void {
  internals.role = 'menu';
}

/**
 * @internal
 * Package-internal hook (not public API) for `<minnow-menubar>`: opens or closes the menu as a
 * user action (the open contract's events; `cancelable` false when focus is leaving or an item was
 * activated), or closes it quietly (a click outside: focus stays where the click put it). Returns
 * whether the change happened.
 */
export const menuControl = Symbol('minnow.menuControl');

/** Whether `node` is inside `container`, through shadow roots. */
function composedContains(container: Node, node: Node | null): boolean {
  for (let n = node; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) {
    if (n === container) return true;
  }
  return false;
}

/**
 * A menu that opens from the item just before it: from a `<minnow-menubar>` item, or from an item
 * in another menu (a submenu). The submenu is its parent item's next sibling, as APG describes
 * (menubar.spec.md, decision A). Shared later with Menu Button and context menus, so it has no
 * parent name (decision B). Follows the open contract (CLAUDE.md section 6, decision L).
 *
 * @summary Menu (a menubar's submenu). Spec: src/components/menubar/menubar.spec.md
 *
 * @slot - `minnow-menu-item`, `minnow-menu-group`, `<hr>`, and nested `minnow-menu` elements.
 *
 * @attr {boolean} open - Whether the menu shows. Opening it also opens the menus it sits in; closing it closes its submenus.
 * @attr {string} label - The menu's name when its parent item's text isn't enough (it is named by that item otherwise).
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - The user is opening the menu. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened the menu. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is closing the menu. Cancelable, except when focus is leaving or an item was activated. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed the menu. `detail: { open: false }`.
 *
 * @csspart base - The menu panel.
 *
 * Menu Button's menu tokens, shared (decision M):
 *
 * @cssprop --minnow-menu-bg - Menu background. Falls back to `--minnow-color-surface`.
 * @cssprop --minnow-menu-fg - Item text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-menu-border-color - Menu edge. Falls back to `--minnow-color-border-subtle`; `CanvasText` in forced colors.
 * @cssprop --minnow-menu-radius - Menu corners. Falls back to `--minnow-radius-popup`.
 * @cssprop --minnow-menu-shadow - An optional elevation shadow. None by default, and always none in forced colors.
 * @cssprop --minnow-menu-padding - Space around the items. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-menu-offset - Gap between the item and the menu. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-menu-max-block-size - Tallest the menu gets before it scrolls. Defaults to the space available.
 * @cssprop --minnow-menu-separator-color - The `<hr>` line. Falls back to `--minnow-color-border-subtle`.
 */
@customElement('minnow-menu')
export class MinnowMenu extends OpenContractMixin(LitElement) {
  static override styles = menuStyles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The menu's name when its parent item's text isn't enough (decision A). */
  @property() label?: string;

  /** The item this menu opens from: the item just before it (decision A), or `null`. */
  private parentItem: MinnowMenuItem | null = null;

  constructor() {
    super();
    setMenuRole(this.internals);
  }

  /** Set while a click outside closes the menu: focus stays where the click put it. */
  private quiet = false;

  /** Set in `willUpdate` when the menu closes with focus inside it: focus moves to its item. */
  private restoreFocus = false;

  /** @internal Menubar hook (see `menuControl`). */
  [menuControl](next: boolean, options: { cancelable?: boolean; quiet?: boolean } = {}): boolean {
    if (this.open === next) return false;
    this.quiet = options.quiet ?? false;
    try {
      return this.requestOpen(next, options.cancelable ?? true);
    } finally {
      this.quiet = false;
    }
  }

  /** The item this menu opens from (its previous sibling, when that is a `minnow-menu-item`). */
  private get trigger(): MinnowMenuItem | null {
    const before = this.previousElementSibling;
    return before instanceof MinnowMenuItem ? before : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A manual popover: shown and hidden by the menu itself, never light-dismissed by the browser.
    if (!this.hasAttribute('popover')) this.setAttribute('popover', 'manual');
    // Moved: the item before it may be a different one now.
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.parentItem?.[submenuLink](null);
    this.parentItem = null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    // Focus rule (CLAUDE.md 3.5): closing with focus inside moves it to the menu's item, unless a
    // click outside is moving it somewhere else. Detected before the popover hides.
    if (changed.has('open') && !this.open && changed.get('open') === true) {
      this.restoreFocus = !this.quiet && composedContains(this, deepActiveElement());
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.syncParent();
    if (changed.has('open')) this.syncOpen();
    if (this.restoreFocus) {
      this.restoreFocus = false;
      this.trigger?.focus();
    }
  }

  /**
   * Names the menu after its parent item (or `label`) and tells the item it opens this menu, with
   * its open state (`aria-haspopup`, `aria-expanded`, `aria-controls` on the item).
   */
  private syncParent(): void {
    const parent = this.trigger;
    if (this.parentItem && this.parentItem !== parent) this.parentItem[submenuLink](null);
    this.parentItem = parent;
    parent?.[submenuLink]({ menu: this, open: this.open });
    this.internals.ariaLabelledByElements = parent && !this.label ? [parent] : null;
    this.internals.ariaLabel = this.label || null;
  }

  /**
   * Shows or hides the popover. Opening opens the menus it sits in first (so it stacks above
   * them); closing closes its submenus first (a hidden popover leaves its submenus showing,
   * measured) (decision L).
   */
  private syncOpen(): void {
    if (!this.isConnected) return;
    if (this.open) {
      const outer = this.parentElement?.closest('minnow-menu');
      if (outer && !outer.open) {
        outer.open = true;
        // The outer menu shows first, so this one stacks above it in the top layer.
        void outer.updateComplete.then(() => this.showSelf());
        return;
      }
      this.showSelf();
    } else {
      // Deepest first, at once: a hidden popover leaves its submenus showing (Stage 1).
      for (const inner of [...this.querySelectorAll('minnow-menu')].reverse()) {
        inner.open = false;
        if (inner.matches(':popover-open')) inner.hidePopover();
      }
      if (this.matches(':popover-open')) this.hidePopover();
    }
  }

  /**
   * Shows the popover anchored to its item (decision C): below a horizontal menubar's item,
   * aligned to its start; to the inline end of an item in a menu or a vertical menubar.
   */
  private showSelf(): void {
    if (!this.open || !this.isConnected || this.matches(':popover-open')) return;
    const trigger = this.trigger;
    const container = trigger?.parentElement?.closest('minnow-menu, minnow-menubar');
    const side =
      container?.localName === 'minnow-menu' ||
      container?.getAttribute('orientation') === 'vertical';
    if (side) this.internals.states.add('side');
    else this.internals.states.delete('side');
    if (trigger) this.showPopover({ source: trigger });
    else this.showPopover();
  }

  override render() {
    return html`<div part="base"><slot></slot></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-menu': MinnowMenu;
  }
}
