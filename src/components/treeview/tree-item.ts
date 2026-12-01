import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { OpenContractMixin } from '../../internal/open-contract.js';
import { itemStyles } from './treeview.styles.js';

/**
 * Sets the host's role. A module function rather than an assignment in the class, which the
 * manifest analyzer would list as a public `role` field (CLAUDE.md section 5).
 */
function setItemRole(internals: ElementInternals): void {
  internals.role = 'treeitem';
}

/** What a tree tells its item (see `treeItemState`). */
export interface TreeItemState {
  /** 1 for root items. */
  level: number;
  /** One-based position among its sibling items. */
  posInSet: number;
  /** The number of its sibling items, itself included. */
  setSize: number;
  /** Whether the tree has selection (`single` or `multiple`), so the item exposes `aria-selected`. */
  selectable: boolean;
}

/**
 * @internal
 * Package-internal hook (not public API) for `<minnow-tree>`, as Carousel's `slideState`: the tree
 * gives each item its declared level, position, and set size (decision D) and whether it is
 * selectable (decision F).
 */
export const treeItemState = Symbol('minnow.treeItemState');

/**
 * @internal
 * Package-internal hook for `<minnow-tree>`: opens or closes the item's branch as a user action,
 * through the open contract's cancelable events (decision E). Returns whether it changed.
 */
export const treeItemRequestOpen = Symbol('minnow.treeItemRequestOpen');

/**
 * @internal
 * Package-internal notification from an item to its tree: its `selected` was set, so a single-
 * selection tree can deselect the others. Not public API; dispatched on the item, bubbling, not
 * composed.
 */
export const TREE_ITEM_SELECT_EVENT = 'minnow-internal-tree-item-select';

/** Tells the tree that `item` was selected. A module function, as the other internal events. */
function notifySelected(item: HTMLElement): void {
  item.dispatchEvent(new Event(TREE_ITEM_SELECT_EVENT, { bubbles: true }));
}

/**
 * One node of a `<minnow-tree>` (treeview.spec.md decisions A–C). Its own content (text, an
 * icon) is its label; its child `minnow-tree-item`s are its children, shown in a group while it is
 * open. Both are assigned to their slots by script (manual slot assignment), so the author writes
 * no `slot` attributes.
 *
 * @summary Tree item. Spec: src/components/treeview/treeview.spec.md
 *
 * @slot - Its label content (text, an icon) and its child `minnow-tree-item`s; the children go to the group, everything else to the label.
 *
 * @attr {boolean} open - Its branch is open. Reflects. Ignored on end nodes.
 * @attr {boolean} selected - Selected, when the tree has `selection`. Reflects. Setting it fires nothing.
 * @attr {boolean} disabled - Focusable, but can't be selected or activated.
 * @attr {boolean} branch - A parent before it has child items (children loaded when it opens).
 * @attr {boolean} busy - Its children are loading.
 * @prop {number} level - Its depth: 1 for root items. Read-only.
 * @prop {MinnowTreeItem[]} items - Its child items. Read-only.
 *
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-open - The user is about to open its branch. Cancelable. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-before-close - The user is about to close its branch. Cancelable. `detail: { open: false }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-open - The user opened its branch. `detail: { open: true }`.
 * @fires {CustomEvent<MinnowOpenEventDetail>} minnow-close - The user closed its branch. `detail: { open: false }`.
 *
 * @csspart row - The visible line: indentation, focus, and selection styling.
 * @csspart chevron - The open / closed indicator (parents only).
 * @csspart spacer - Keeps an end node's label in line with its siblings'.
 * @csspart label - Its label content.
 * @csspart busy - The loading indicator.
 * @csspart group - The container of its child items (parents only).
 *
 * @cssprop --minnow-tree-fg - Row text. Falls back to `--minnow-color-text`.
 * @cssprop --minnow-tree-indent - Indentation per level. Falls back to `--minnow-space-6` (24px).
 * @cssprop --minnow-tree-item-padding-block - Row block padding. Falls back to `--minnow-space-1`.
 * @cssprop --minnow-tree-item-padding-inline - Row inline padding. Falls back to `--minnow-space-2`.
 * @cssprop --minnow-tree-item-min-size - Minimum row height (24 CSS px target). Falls back to `--minnow-target-size-min`.
 * @cssprop --minnow-tree-bg-hover - Row on hover. Falls back to `--minnow-color-surface-hover`.
 * @cssprop --minnow-tree-bg-selected - Selected row; Highlight in forced colors. Falls back to `--minnow-color-selected-bg`.
 * @cssprop --minnow-tree-fg-selected - Selected row text; HighlightText in forced colors. Falls back to `--minnow-color-selected-fg`.
 * @cssprop --minnow-tree-indicator-color - Bar at a selected row's inline-start edge. Falls back to `--minnow-color-action-bg`.
 * @cssprop --minnow-tree-indicator-width - Width of that bar. Falls back to `--minnow-indicator-width`.
 * @cssprop --minnow-tree-fg-disabled - Disabled items; GrayText in forced colors. Falls back to `--minnow-color-disabled-fg`.
 * @cssprop --minnow-tree-chevron-size - The chevron, spacer, and busy indicator. Falls back to `--minnow-control-size`.
 * @cssprop --minnow-tree-radius - Row corners. Falls back to `--minnow-radius-control`.
 * @cssprop --minnow-tree-focus-ring-color - The focused row's outline; CanvasText in forced colors. Falls back to `--minnow-focus-ring-color`.
 * @cssprop --minnow-tree-focus-ring-width - Its width. Falls back to `--minnow-focus-ring-width`.
 * @cssprop --minnow-tree-focus-ring-offset - Its offset. Falls back to `--minnow-focus-ring-offset`.
 */
@customElement('minnow-tree-item')
export class MinnowTreeItem extends OpenContractMixin(LitElement) {
  static override styles = itemStyles;

  /** Label content and child items are assigned to their slots by script (decision B). */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    slotAssignment: 'manual',
  };

  /** Selected, when the tree has `selection` (decision F). Setting it fires nothing. */
  @property({ type: Boolean, reflect: true }) selected = false;

  /** Focusable, but can't be selected or activated (decision H). */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** A parent before it has child items (decision I). */
  @property({ type: Boolean, reflect: true }) branch = false;

  /** Its children are loading (decision I). */
  @property({ type: Boolean, reflect: true }) busy = false;

  /** The item's role and states (decision C). */
  private readonly internals: ElementInternals = this.attachInternals();

  /** Whether the tree has selection (set through `treeItemState`). */
  private selectable = false;

  /** Levels below the root, for the row's indentation (set through `treeItemState`). */
  private depth = 0;

  /** @internal Tree hook: level, position, set size, and whether items are selectable (D, F). */
  [treeItemState](state: TreeItemState): void {
    const internals = this.internals;
    const level = String(state.level);
    const pos = String(state.posInSet);
    const size = String(state.setSize);
    if (internals.ariaLevel !== level) internals.ariaLevel = level;
    if (internals.ariaPosInSet !== pos) internals.ariaPosInSet = pos;
    if (internals.ariaSetSize !== size) internals.ariaSetSize = size;
    if (this.selectable !== state.selectable) {
      this.selectable = state.selectable;
      // A custom state, so selection is styled only while the tree has selection (decision L).
      if (state.selectable) internals.states.add('selectable');
      else internals.states.delete('selectable');
      this.requestUpdate();
    }
    if (this.depth !== state.level - 1) {
      this.depth = state.level - 1;
      this.requestUpdate();
    }
  }

  constructor() {
    super();
    setItemRole(this.internals);
  }

  /** @internal Tree hook: a user open or close (decision E). Returns whether it changed. */
  [treeItemRequestOpen](next: boolean): boolean {
    if (!this.isParent) return false;
    return this.requestOpen(next);
  }

  /** @internal Its own label text (not its children's), for type-ahead. */
  get labelText(): string {
    return [...this.childNodes]
      .filter((n) => !(n instanceof MinnowTreeItem))
      .map((n) => n.textContent ?? '')
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Its child items. */
  get items(): MinnowTreeItem[] {
    return [...this.children].filter((c): c is MinnowTreeItem => c instanceof MinnowTreeItem);
  }

  /** Its depth: 1 for root items. */
  get level(): number {
    let level = 1;
    for (let p = this.parentElement; p instanceof MinnowTreeItem; p = p.parentElement) level++;
    return level;
  }

  /** @internal Whether it is a parent: it has child items, or is marked `branch`. */
  get isParent(): boolean {
    return this.branch || this.items.length > 0;
  }

  /** Assigns label content and child items to their slots (decision B). */
  private assignSlots(): void {
    const root = this.shadowRoot;
    if (!root) return;
    const label = root.querySelector<HTMLSlotElement>('slot[name="label"]');
    const group = root.querySelector<HTMLSlotElement>('slot[name="items"]');
    const children = [...this.childNodes];
    label?.assign(
      ...children.filter(
        (n): n is Element | Text =>
          n instanceof Text || (n instanceof Element && !(n instanceof MinnowTreeItem)),
      ),
    );
    group?.assign(...this.items);
  }

  /** Children added or removed: re-assign and re-render. */
  private readonly observer = new MutationObserver(() => {
    this.assignSlots();
    this.requestUpdate();
  });

  override connectedCallback(): void {
    super.connectedCallback();
    this.observer.observe(this, { childList: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer.disconnect();
  }

  /** Set in `willUpdate` when the branch closes with focus on a descendant item. */
  private focusInsideClosing = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (changed.has('open') && !this.open && changed.get('open') === true) {
      const active = document.activeElement;
      this.focusInsideClosing = active !== null && active !== this && this.contains(active);
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    this.assignSlots();
    // States on the host (decision C): expanded on parents only, never on end nodes; selected
    // only while the tree has selection.
    const internals = this.internals;
    internals.ariaExpanded = this.isParent ? String(this.open) : null;
    internals.ariaSelected = this.selectable ? String(this.selected) : null;
    internals.ariaDisabled = this.disabled ? 'true' : null;
    internals.ariaBusy = this.busy ? 'true' : null;
    if (changed.has('selected') && this.selected && changed.get('selected') === false) {
      notifySelected(this);
    }
    // Focus is never lost (CLAUDE.md 3.5): a branch that closed around the focused item gives
    // focus to this item (decision E; detected in willUpdate, before the group was hidden).
    if (this.focusInsideClosing) {
      this.focusInsideClosing = false;
      this.focus();
    }
  }

  override render() {
    const parent = this.isParent;
    return html`<div part="row" style="--_depth: ${this.depth}">
        ${
          parent
            ? html`<span part="chevron" aria-hidden="true"
                ><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M6 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" /></svg
              ></span>`
            : html`<span part="spacer" aria-hidden="true"></span>`
        }
        <span part="label"><slot name="label"></slot></span>
        ${
          this.busy
            ? html`<span part="busy" aria-hidden="true"
                ><svg viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="3" cy="8" r="1.5" />
                  <circle cx="8" cy="8" r="1.5" />
                  <circle cx="13" cy="8" r="1.5" /></svg
              ></span>`
            : nothing
        }
      </div>
      ${
        parent
          ? html`<div part="group" role="group" ?hidden=${!this.open}>
              <slot name="items"></slot>
            </div>`
          : nothing
      }`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'minnow-tree-item': MinnowTreeItem;
  }
}
