import { LitElement, html, nothing, svg } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { menuItemStyles } from './menu-button.styles.js';

/** An item's kind, which decides its role: `menuitem`, `menuitemcheckbox`, or `menuitemradio`. */
export type MinnowMenuItemType = 'normal' | 'checkbox' | 'radio';

const ROLES: Record<MinnowMenuItemType, string> = {
  normal: 'menuitem',
  checkbox: 'menuitemcheckbox',
  radio: 'menuitemradio',
};

/**
 * Sets the host's role and states. A module function rather than assignments in the class,
 * which the manifest analyzer would list as public fields (CLAUDE.md section 5). An unknown
 * `type` is treated as `normal`.
 */
function applyItemSemantics(item: MinnowMenuItem, internals: ElementInternals): void {
  const type = ROLES[item.type] ? item.type : 'normal';
  internals.role = ROLES[type];
  internals.ariaChecked = type === 'normal' ? null : String(item.checked);
  internals.ariaDisabled = item.disabled ? 'true' : null;
  internals.ariaKeyShortcuts = item.keyshortcuts || null;
  // A parent item (menubar.spec.md): it opens the submenu that follows it.
  const submenu = item[submenuState];
  internals.ariaHasPopup = submenu ? 'menu' : null;
  internals.ariaExpanded = submenu ? String(submenu.open) : null;
  internals.ariaControlsElements = submenu ? [submenu.menu] : null;
  if (submenu?.open) internals.states.add('expanded');
  else internals.states.delete('expanded');
}

/**
 * @internal
 * Package-internal hook (not public API) for `<minnow-menubar>`: marks an item as one of the
 * menubar's own items, in a row (`'row'`) or a column (`'column'`), or neither (`null`), for its
 * look (`:state(in-bar)`, `:state(in-row)`): its focus bar under it, its chevron pointing down.
 */
export const barPlacement = Symbol('minnow.barPlacement');

/**
 * @internal
 * Package-internal hook (not public API) for `<minnow-menu>` (menubar.spec.md, decision A): a
 * menu tells the item just before it that it is its parent item, and whether the menu is open, or
 * `null` when it leaves. The item then has `aria-haspopup`, `aria-expanded`, and `aria-controls`,
 * and shows a chevron. As Card's `feedArticle`.
 */
export const submenuLink = Symbol('minnow.submenuLink');

/** The submenu an item opens, and whether it's open. */
export interface SubmenuState {
  menu: HTMLElement;
  open: boolean;
}

const submenuState = Symbol('minnow.submenuState');

/**
 * One item in a `<minnow-menu-button>` menu. Shared with Menubar later, so it has no parent
 * name (menu-button.spec.md decision B). Its role and states are set through `ElementInternals`
 * (Stage 4); the menu button manages its focus.
 *
 * @summary Menu item. Spec: src/components/menu-button/menu-button.spec.md
 *
 * @slot - The item's text. Names the item.
 * @slot start - An icon before the text. Give decorative icons `aria-hidden="true"`. Checkbox and radio items show their check mark here instead.
 * @slot end - A shortcut hint, such as "Ctrl+S". Shown, but left out of the item's name; set `keyshortcuts` to announce a real shortcut. Minnow doesn't bind the key.
 *
 * @csspart base - The row.
 * @csspart check - The check mark of a checkbox or radio item.
 * @csspart end - Wraps the `end` slot; hidden from screen readers.
 * @csspart submenu-indicator - The chevron of an item that opens a submenu (in a `<minnow-menubar>`'s menus); hidden from screen readers.
 */
@customElement('minnow-menu-item')
export class MinnowMenuItem extends LitElement {
  static override styles = menuItemStyles;

  private readonly internals: ElementInternals = this.attachInternals();

  /** The kind of item: `normal` (an action), `checkbox`, or `radio`. Reflects. */
  @property({ reflect: true, useDefault: true }) type: MinnowMenuItemType = 'normal';

  /** Checkbox and radio items: whether it is checked. Setting it in code fires nothing. Reflects. */
  @property({ type: Boolean, reflect: true }) checked = false;

  /** Focusable but can't be activated (APG). Reflects. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** Identifies the item in `minnow-select`'s detail. */
  @property() value = '';

  /**
   * The keyboard shortcut that really runs this item's action, in `aria-keyshortcuts` syntax
   * (for example `Control+R`), so screen readers can announce it. Minnow doesn't bind the key.
   * Leave it empty when the `end` hint is only a reminder (spec, decision L).
   */
  @property() keyshortcuts = '';

  /** @internal The submenu this item opens (see `submenuLink`), or `null`. */
  [submenuState]: SubmenuState | null = null;

  /** @internal Menubar hook (see `barPlacement`). */
  [barPlacement](placement: 'row' | 'column' | null): void {
    const states = this.internals.states;
    if (placement) states.add('in-bar');
    else states.delete('in-bar');
    if (placement === 'row') states.add('in-row');
    else states.delete('in-row');
  }

  /** @internal Menu hook (see `submenuLink`). */
  [submenuLink](state: SubmenuState | null): void {
    const current = this[submenuState];
    if (current?.menu === state?.menu && current?.open === state?.open) return;
    this[submenuState] = state;
    applyItemSemantics(this, this.internals);
    this.requestUpdate();
  }

  constructor() {
    super();
    applyItemSemantics(this, this.internals);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    applyItemSemantics(this, this.internals);
  }

  protected override render() {
    const checkable = this.type === 'checkbox' || this.type === 'radio';
    // The check mark replaces the start slot on checkbox and radio items; it is decoration,
    // since `aria-checked` carries the state.
    return html`
      <div part="base">
        ${
          checkable
            ? html`<span part="check" aria-hidden="true">
                ${
                  this.checked
                    ? html`<svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                      >
                        ${
                          this.type === 'radio'
                            ? svg`<circle cx="8" cy="8" r="3" fill="currentColor" stroke="none" />`
                            : svg`<path
                                d="M3.5 8.5l3 3 6-7"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                              />`
                        }
                      </svg>`
                    : nothing
                }
              </span>`
            : html`<slot name="start"></slot>`
        }
        <slot></slot>
        <span part="end" aria-hidden="true"><slot name="end"></slot></span>
        ${
          this[submenuState]
            ? html`<span part="submenu-indicator" aria-hidden="true"
                ><svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M6 3.5l4.5 4.5L6 12.5" /></svg
              ></span>`
            : nothing
        }
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-menu-item': MinnowMenuItem;
  }
}
